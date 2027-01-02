import { el, type Game } from '../../kit'
import { HEIGHT, places } from './layout'
import { clamp } from './motion'
import { P } from './palette'
import type { Size } from './rules'

/** A wave that rolls along under the carpet. */
export interface Hump {
  x: number
  size: Size
  /** Height now, and the height it grows to. */
  h: number; goal: number
  age: number
  /** A later wave that hurries after an earlier one, to be swallowed. */
  after: Hump | null
  /** It has done what it could for the king: carried him and set him down, or rolled on without him. */
  spent: boolean
  slow: number
  /** Height of the ground at its left foot, at its right foot, and under its top. */
  feet: [number, number, number]
}
/** What failed waves leave before a step: one fold, or two that make a ramp. */
interface Folds { x: number; rise: number; n: number; h: number }

const DEPTH = 25
/** Seen a little from the left: what lies nearer is drawn further right. */
const SKEW = 0.48

/** The endless carpet: it knows its ground, its humps and the end that the child holds, and is redrawn on every frame on which it moves. */
export class Carpet {
  humps: Hump[] = []
  folds: Folds | null = null
  /** Height of the end in the child's hand. */
  held = 0
  /** Ground height over the line at a stage x, and the corners of that ground. */
  rise: (x: number) => number = () => 0
  corners: () => number[] = () => []
  /** Stage x of gold medallions, and where the pattern starts when the view moves. */
  medallions: () => { x: number; glow: number }[] = () => []
  shift = () => 0
  /** An earlier wave has swallowed a later one. */
  onMerge: (big: Hump, small: Hump) => void = () => {}
  private paths: SVGPathElement[]
  private medals: SVGGElement
  private was = ''

  constructor(private g: Game) {
    const s = g.add('', { inert: true }), add = (fill: string, more: Record<string, string | number> = {}) => el('path', { fill, ...more }, s.art)
    const edge = { 'stroke-width': 5.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }
    this.paths = [
      add('#2b2657', { opacity: 0.15, transform: 'translate(4 9)' }), add(P.hollow), add(P.ruby),
      add(P.rubyLight, { opacity: 0.75 }), add(P.rubyDark, { opacity: 0.8 }),
      add(P.gold, { opacity: 0.85 }), add('none', { stroke: P.gold, ...edge }), add('none', { stroke: P.goldDark, ...edge }),
    ]
    this.medals = el('g', {}, s.art)
    g.tick(dt => { this.roll(dt); this.draw() })
  }

  // ------------------------------------------------------------------ shape

  halfWidth(h: number): number { return (90 + 0.4 * h) * places(this.g).slim }
  private bump(x: number, at: number, h: number): number {
    const d = Math.abs(x - at) / this.halfWidth(h)
    return d < 1 ? h * Math.cos((d * Math.PI) / 2) ** 2 : 0
  }
  /** A wave climbs a step with one foot after the other. */
  private stand(h: Hump): void {
    const w = this.halfWidth(h.h)
    let under = 0
    for (const d of [-60, -30, 0, 30, 60]) under += this.rise(h.x + d * places(this.g).slim) / 5
    h.feet = [this.rise(h.x - w), this.rise(h.x + w), under]
  }
  /** Height of the carpet over its ground. */
  lift(x: number): number {
    let y = this.held > 0.5 ? this.bump(Math.max(x, places(this.g).end), places(this.g).end, this.held) : 0
    for (const h of this.humps) {
      const d = Math.abs(x - h.x) / this.halfWidth(h.h)
      if (d >= 1) continue
      const foot = h.feet[x < h.x ? 0 : 1], top = h.feet[2] + h.h
      y = Math.max(y, foot + (top - foot) * Math.cos((d * Math.PI) / 2) ** 2 - this.rise(x))
    }
    return Math.max(y, this.foldAt(x))
  }
  private foldAt(x: number): number {
    const f = this.folds
    if (!f || f.h < 1) return 0
    // The pile begins before the lowest edge; at a double step that comes earlier and leaves less room behind the king's medallion.
    const { slim: k, stairs } = places(this.g), early = f.rise === 135, d = f.x - (early ? 18 * k : 0) - x
    if (f.n === 1) { if (d < 0) return 0; const u = Math.abs(d - (early ? 19 : 24) * k) / ((early ? 25 : 30) * k); return u < 1 ? f.h * Math.cos((u * Math.PI) / 2) : 0 }
    // Two folds pile up to a crumpled ramp. It leans onto the lower edges and ends just under the last one, at the stairs under the second.
    const [over, top] = f.rise > 135 ? [(stairs[1] - stairs[0]) / 4, 86] : f.rise > 90 ? [46 * k, 121] : [2, 81]
    const u = clamp((112 * k - d) / (112 * k + over), 0, 1)
    return Math.max(0, top * u ** 1.25 + Math.abs(Math.sin(u * 9.4)) * 11 * u - this.rise(x)) * (f.h / 60)
  }
  /** Stage y of the middle of the carpet. */
  top(x: number): number { return places(this.g).line - this.rise(x) - this.lift(x) }
  /** In degrees, uphill to the right is negative. */
  slope(x: number): number { return (Math.atan2(this.top(x + 12) - this.top(x - 12), 24) * 180) / Math.PI }
  /** The nearest hump on its way, for everybody's eyes. */
  get busiest(): Hump | null { return this.humps.reduce<Hump | null>((a, h) => (!a || h.h > a.h ? h : a), null) }

  // ------------------------------------------------------------------ waves

  send(size: Size, from: number, goal: number = HEIGHT[size]): Hump {
    const h: Hump = { x: places(this.g).end + 4, size, h: from, goal, age: 0, after: null, spent: false, slow: 1, feet: [0, 0, 0] }
    this.stand(h)
    this.humps.push(h)
    return h
  }
  clear(): void { this.humps = []; this.held = 0 }
  /** The view moves on by `by`: waves stay behind with their room. They sink at the wall where it ends, and where the carpet does. */
  drift(by: number, wall: number): void {
    const { end } = places(this.g)
    for (const h of this.humps) {
      // Somebody else moves this one.
      if (!h.slow) continue
      h.x -= by
      if (h.x > wall || h.x < end) h.goal = 0
    }
  }
  /** Waves that have left the picture on the right are gone. */
  tidy(): void { const right = this.g.view.x + this.g.view.w; this.humps = this.humps.filter(h => !h.slow || h.x - this.halfWidth(h.h) < right) }

  private roll(dt: number): void {
    const { speed } = places(this.g), right = this.g.view.x + this.g.view.w
    for (const h of [...this.humps]) {
      h.age += dt
      h.h += (h.goal - h.h) * (1 - Math.exp(-dt * 14))
      // FIRT! It jumps out of the hand and settles into its pace.
      h.x += speed * (1 + 1.3 * Math.exp(-h.age * 7)) * h.slow * dt
      const big = h.after
      if (big) {
        if (big.spent || !this.humps.includes(big)) { h.after = null; continue }
        h.x += (big.x - h.x) * (1 - Math.exp(-dt * 7))
        if (big.x - h.x < 55) {
          this.humps.splice(this.humps.indexOf(h), 1)
          big.size = Math.min(4, big.size + h.size) as Size; big.goal = HEIGHT[big.size]
          this.onMerge(big, h)
        }
      }
      this.stand(h)
      if (h.x > right + 260 || (!h.goal && h.h < 1)) this.humps.splice(this.humps.indexOf(h), 1)
    }
  }

  // ------------------------------------------------------------------ drawing

  private draw(): void {
    const { g } = this, { end } = places(g), right = g.view.x + g.view.w + 40, shift = this.shift()
    const state = `${end}|${right}|${shift.toFixed(1)}|${this.held.toFixed(1)}|${this.folds ? this.folds.x + this.folds.h * 7 + this.folds.n : ''}|${this.humps.map(h => h.x.toFixed(1) + h.h.toFixed(1)).join()}|${this.medallions().map(m => m.glow.toFixed(2)).join()}`
    if (state === this.was) return
    this.was = state
    const xs: number[] = []
    for (let x = end; x < right; x += 8) xs.push(x)
    xs.push(right, ...this.corners().filter(x => x > end && x < right))
    xs.sort((a, b) => a - b)
    const ys = xs.map(x => this.top(x)), ground = xs.map(x => places(g).line - this.rise(x))
    const at = (x: number, y: number) => `${x.toFixed(1)} ${y.toFixed(1)}`
    const edge = (depth: number, y: number[], a = 0, b = xs.length) => xs.slice(a, b).map((x, i) => at(x + depth * SKEW, y[a + i] + depth))
    const band = (d0: number, d1: number, a = 0, b = xs.length) => b - a < 2 ? '' : `M${edge(d0, ys, a, b).join('L')}L${edge(d1, ys, a, b).reverse().join('L')}Z`
    const whole = band(-DEPTH, DEPTH)
    // Light on the side that rises towards the hand, shadow behind the top.
    let light = '', dark = ''
    const index = (x: number) => { const i = xs.findIndex(v => v >= x); return i < 0 ? xs.length : i }
    const peaks = [...this.humps.map(h => ({ x: h.x, h: h.h })), ...(this.held > 8 ? [{ x: end, h: this.held }] : [])]
    for (const p of peaks) {
      if (p.h < 8) continue
      const w = this.halfWidth(p.h)
      light += band(-DEPTH + 7, DEPTH - 7, index(p.x - w * 0.62), index(p.x - w * 0.1))
      dark += band(-DEPTH, DEPTH, index(p.x + w * 0.16), index(p.x + w * 0.78))
    }
    let pattern = ''
    const first = Math.ceil((end - shift) / 35) * 35 + shift
    for (let x = first + 17.5; x < right; x += 35) if (x > end + 14) {
      const y = this.top(x), m = (this.top(x + 6) - this.top(x - 6)) / 12
      if (Math.abs(m) > 3) continue
      pattern += `M${at(x - 5, y - 10)}L${at(x + 9, y + 9 * m)}L${at(x + 5, y + 10)}L${at(x - 9, y - 9 * m)}Z`
    }
    // Under the lifted end one sees air, not a wall.
    const open = ground[0] - ys[0], mouth = open > 6 ? `Q${at(end + DEPTH * SKEW + open * 0.5, ground[0] + DEPTH - open * 0.25)} ${edge(DEPTH, ys)[0]}` : 'Z'
    const under = ground.map((y, i) => (xs[i] < end + open * 0.55 ? null : at(xs[i] + DEPTH * SKEW, y + DEPTH))).filter(v => v !== null)
    const d = [whole, `M${edge(DEPTH, ys).join('L')}L${under.reverse().join('L')}${mouth}`, whole, light, dark, pattern, `M${edge(-DEPTH + 5, ys).join('L')}`, `M${edge(DEPTH - 4, ys).join('L')}`]
    d.forEach((v, i) => this.paths[i].setAttribute('d', v))
    this.drawMedallions()
  }
  private drawMedallions(): void {
    const list = this.medallions(), { end } = places(this.g)
    while (this.medals.children.length < list.length) {
      const m = el('g', {}, this.medals)
      el('ellipse', { rx: 34, ry: 19, fill: '#FFE9A0', opacity: 0 }, m)
      el('ellipse', { rx: 27, ry: 15, fill: P.gold }, m)
      el('ellipse', { rx: 21, ry: 11, fill: P.ruby }, m)
      el('path', { d: 'M0 -9L4 -3L13 0L4 3L0 9L-4 3L-13 0L-4 -3Z', fill: P.goldLight }, m)
    }
    while (this.medals.children.length > list.length) this.medals.lastChild!.remove()
    list.forEach(({ x, glow }, i) => {
      const m = this.medals.children[i], y = this.top(x), s = clamp((this.top(x + 8) - this.top(x - 8)) / 16, -2, 2)
      m.setAttribute('transform', `matrix(1 ${s.toFixed(3)} ${SKEW} 1 ${x.toFixed(1)} ${y.toFixed(1)})`)
      // While the view moves they leave with the carpet, whose end stays where it is.
      m.setAttribute('opacity', clamp((x - end - 12) / 24, 0, 1).toFixed(2))
      m.firstElementChild!.setAttribute('opacity', glow.toFixed(2))
    })
  }
}
