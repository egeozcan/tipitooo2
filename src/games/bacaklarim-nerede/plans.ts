import { C, cut, type Game, type Move, type Sprite } from '../../kit'
import { crumb, shapeOf, type Shape } from './dough'
import type { UstaSpot } from './layout'
import { P } from './palette'
import type { Wall } from './wall'
import { pencil, portrait } from './ustaArt'

/** What a throw will do: the shape it ends in and how many sets the gözleme touches, Naciye's own included. */
export interface Plan { shape: Shape; touches: number }

/** What would happen if Naciye threw now. She throws to the right along her own row. */
export function outcome(wall: Wall): Plan {
  const n = wall.find('naciye', 'body'), last = n && wall.at(wall.cols - 1, n.row)
  if (!last) return { shape: 'flat', touches: 1 }
  return { shape: shapeOf(last.who, last.part), touches: wall.cols - n.col }
}
export const same = (a: Plan, b: Plan): boolean => a.shape === b.shape && a.touches === b.touches

/** Every plan that the people on the wall can carry out. The second moustache needs loose legs, and stays a secret until it was seen. */
export function possible(wall: Wall, moustache: boolean): Plan[] {
  const out: Plan[] = [{ shape: 'flat', touches: 1 }]
  const others = new Set(wall.pieces.filter(p => p.part !== 'legs' && p.who !== 'naciye').map(p => shapeOf(p.who)))
  if (moustache && wall.free) others.add('tache')
  for (const shape of others) for (let touches = 2; touches <= wall.cols; touches++) out.push({ shape, touches })
  return out
}
/** The next thing to put somewhere else so that the gözleme ends in this shape, or null when Naciye may throw. */
export function towards(plan: Plan, wall: Wall): Move | null {
  const n = wall.find('naciye', 'body')!, there = wall.at(wall.cols - 1, n.row)!
  if (plan.shape === 'flat') return n === there ? null : { drag: [n.s.sprite, there.s.sprite] }
  if (n !== there && shapeOf(there.who, there.part) === plan.shape) return null
  const able = wall.pieces.filter(p => p !== n && shapeOf(p.who, p.part) === plan.shape), want = able.find(p => p.row === n.row) ?? able[0]
  if (!want) return null
  // Changing places with somebody of the other row would take Naciye there, too: first she makes room in her own.
  if (n === there && want.row !== n.row) return { drag: [n.s.sprite, wall.at(wall.cols - plan.touches, n.row)!.s.sprite] }
  return { drag: [want.s.sprite, there.s.sprite] }
}

const PENCIL = '#8A5A3C'
/** Size and height of the portrait, alone on its sheet and above the map. */
const ALONE: Record<Shape, readonly [number, number]> = { flat: [0.7, 0], beret: [0.7, 12], spin: [0.7, 18], scarf: [0.62, -13], chimney: [0.62, 18], tache: [0.7, -2] }
const ABOVE: Record<Shape, readonly [number, number]> = { flat: [0.64, -40], beret: [0.64, -28], spin: [0.62, -25], scarf: [0.62, -46], chimney: [0.57, -20], tache: [0.64, -40] }

/**
 * Naciye's drawing of what she is up to, pinned up behind Nuri Usta's back. When the gözleme on his head
 * looks like this, it turns into a photo. Below the portrait there may be a map of the wall, one little set
 * for each column, that says where Naciye herself stood: whoever gets that right as well wins a golden frame.
 */
export class Drawing {
  readonly s: Sprite
  plan: Plan
  done = false
  private golden = false
  /** Also Naciye's own place was right: the golden frame comes, or is there. */
  perfect = false
  private sheet: Sprite
  private sets: Sprite[] = []
  private crumb: Sprite | null = null
  /** Sets on the map that the gözleme has touched in this throw. */
  private lit = new Set<number>()

  /** `cols`: columns of the map, 0 for a drawing without one. `asked`: somebody touches the map and wants to know who that is. */
  constructor(private g: Game, plan: Plan, readonly cols: number, private spot: () => UstaSpot, asked: () => void) {
    this.plan = plan
    this.s = g.add('', { layer: 'back', hitRect: cols ? [-64, -98, 128, 170] : [-64, -72, 128, 144] })
    this.sheet = g.add('', { parent: this.s, inert: true })
    for (let c = 0; c < cols; c++) this.sets.push(g.add('', { parent: this.s, inert: true, x: this.x(c), y: 52 }))
    if (cols) this.crumb = g.add(crumb(8.5), { parent: this.s, inert: true })
    g.onLayout(() => { if (!this.s.removed) { const p = this.spot(); this.s.stop(); this.s.at(p.x, p.y); this.s.rot = -4; this.s.scale = p.s } })
    this.draw()
    g.tap(this.s, () => { this.flutter(); if (cols) asked() })
    void this.appear()
  }
  private async appear(): Promise<void> {
    const { s, g } = this, y = s.y, k = s.scale
    s.scale = 0.2 * k; s.y = y + 60; s.rot = 40
    g.sfx('rustle')
    await s.to({ scale: k, y, rot: -4 }, { d: 0.45, ease: 'back' })
  }
  redraw(plan: Plan): void {
    if (this.done || same(plan, this.plan)) return
    this.plan = plan
    this.draw()
    this.g.sfx('rustle', { vol: 0.6 }); void this.s.squash(0.12)
  }
  /** Column on the map where Naciye stands. */
  private get start(): number { return this.cols - this.plan.touches }
  private x(col: number): number { return ((col + 0.5) / this.cols - 0.5) * 108 }
  private draw(): void {
    const { plan: { shape }, done: photo, cols, golden } = this, top = cols ? -96 : -70, [k, y] = (cols ? ABOVE : ALONE)[shape]
    let way = ''
    if (cols) for (let c = this.start; c < cols - 1; c++) for (let i = 0; i <= 4; i++) {
      const t = (i + 0.5) / 5
      way += `<circle cx="${(this.x(c) + t * (108 / cols)).toFixed(1)}" cy="${(38 - Math.sin(Math.PI * t) * 15).toFixed(1)}" r="3.6" fill="${golden ? P.doughEdge : P.doughSpot}"/>`
    }
    this.sheet.draw(
      (golden ? cut.rect(-71, top - 9, 142, 88 - top, 9, C.marigold, { sh: 6 }) + `<rect x="-67" y="${top - 5}" width="134" height="${80 - top}" rx="7" fill="none" stroke="${C.lemon}" stroke-width="4"/>` : '') +
      cut.rect(-62, top, 124, 70 - top, 5, photo ? C.snow : '#FFF3D6', { sh: golden ? 0 : 6 }) +
      (photo ? `<rect x="-54" y="${top + 8}" width="108" height="${(cols ? 20 : 62) - top - 8}" fill="${P.sky}"/>` : `<path d="M-52 ${top + 12}H40M-52 ${cols ? 66 : 60}H30" stroke="#F0DFBC" stroke-width="3" stroke-linecap="round"/>`) +
      `<g transform="translate(0 ${y}) scale(${k})">${portrait(shape, photo ? undefined : pencil, cols ? 0.42 : 1)}</g>${way}` +
      // Taped at the corner, clear of whatever he wears.
      `<g transform="translate(-50 ${top + 10}) rotate(-44)"><rect x="-22" y="-9" width="44" height="18" fill="${C.marigold}" opacity=".85"/></g>`)
    this.map()
  }
  /** Little sets in a row. Naciye's is as red as her bandana; those that were touched shine. */
  private map(): void {
    const { cols } = this, w = 108 / cols - 4
    this.sets.forEach((s, c) => {
      const on = this.lit.has(c), hers = c === this.start
      s.draw(`<rect x="${-w / 2}" y="-12" width="${w}" height="25" rx="5" fill="${on ? C.marigold : PENCIL}"/><rect x="${-w / 2 + 3.5}" y="-8.500" width="${w - 7}" height="16" rx="3.500" fill="${hers ? C.tomato : on ? C.lemon : '#F3DFBB'}"/>` +
        (hers ? `<path d="M${-w / 6} -8.500V7.500M${w / 6} -8.500V7.500M${-w / 2 + 3.5} -0.500H${w / 2 - 3.5}" stroke="#FFF6E2" stroke-width="2.200" opacity=".75"/>` : ''))
    })
    this.crumb?.at(this.x(cols - 1), 34)
  }
  flutter(): void {
    this.g.sfx('rustle'); void this.s.wobble(14); void this.s.pop(1.12)
    if (!this.done) void this.sets[this.start]?.pop(1.5)
  }
  /** A throw begins: nothing is touched yet. */
  watch(): void { if (this.done) return; this.lit.clear(); this.map() }
  /** The gözleme touches somebody in this column, and so it does on the map. */
  touch(col: number): void {
    if (this.done || !this.cols) return
    this.lit.add(col)
    this.map()
    void this.sets[col]?.pop(1.45)
  }
  /** It has landed like this. True if he looks as he does in the drawing: şak!, a photo. */
  landed(got: Plan): boolean {
    if (this.done || got.shape !== this.plan.shape) return false
    this.done = true
    this.perfect = this.cols > 0 && got.touches === this.plan.touches
    this.g.after(0.25, () => this.develop(this.perfect))
    return true
  }
  private develop(perfect: boolean): void {
    const { g, s } = this
    if (s.removed) return
    g.sfx('click'); g.sfx('sparkle'); g.sfx('snap', { pitch: 0.8 })
    g.fx.ring(s.x, s.y, 170, C.snow, 0.5)
    this.draw()
    void s.pop(1.35); void s.wobble(10)
    g.burst(s.x, s.y, { n: 16, shape: ['star', 'paper'], power: 340 })
    if (perfect) g.after(0.5, () => this.gild())
  }
  /** Naciye stood where the map shows her: set after set rings out, and the photo gets a golden frame. */
  private gild(): void {
    const { g, s } = this, way = this.sets.slice(this.start)
    way.forEach((q, i) => g.after(i * 0.13, () => { if (s.removed) return; void q.hop(16, 0.3); g.note('kalimba', 76 + i * 4, { vol: 0.5 }) }))
    g.after(way.length * 0.13 + 0.05, () => {
      if (s.removed) return
      this.golden = true
      this.draw()
      g.sfx('sparkle', { pitch: 1.3 }); g.note('bell', 88, { vol: 0.4 })
      void s.pop(1.22)
      g.burst(s.x, s.y, { n: 18, shape: 'star', colors: [C.lemon, C.marigold, C.snow], power: 420 })
    })
  }
  /** Gone at once, for when something covers the screen; `leave` is for when everybody can see it. */
  remove(): void { this.s.remove() }
  async leave(): Promise<void> {
    await this.s.to({ y: this.s.y + 40, rot: 30, alpha: 0 }, { d: 0.3, ease: 'in' })
    this.s.remove()
  }
}
