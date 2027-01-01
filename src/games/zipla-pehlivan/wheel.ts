import { C, cut, el, lighten, setMarkup, type Game, type Pt } from '../../kit'
import { angleOf, onWheel, radiusOf, turnTo, type Layout } from './layout'
import { K } from './palette'
import { buttonArt, rimPath, swirlPath } from './props'
import { HEIGHT, HIGHEST, LOWEST, profile, type Shape } from './shapes'

/** The dough above one red button. */
export interface Lump {
  readonly i: number
  /** Height right now and its speed: dough wobbles after its `shape`. */
  d: number; v: number
  shape: Shape | null
  /** Somebody has been on it, so the rolling pin may press it smooth. */
  ridden: boolean
  /** Seats that have had it since it was shaped or last came round. */
  served: Set<number>
  /** How much of it the rolling pin has left, 0…1. */
  rest: number
  /** Has it made a wish come true since it was shaped? A fresh object for every shape, so that it can still be asked when the pin is through. */
  luck: { lucky: boolean }
}
interface Hold {
  lump: Lump
  from: Pt; at: Pt
  since: number; stillSince: number
  /** Height when it was taken, and where its button belongs. */
  d0: number; angle0: number
  /** Out (+) or in (−) in stage units, sideways already left out. */
  pull: number
  moved: boolean
}
export type Release = { lump: Lump; kind: 'tap' | 'shape' | 'turn' }

const STEP = 45
/** The wheel of dough: shapes, drawing and the finger on it. Who rides on it, and when it turns, is decided by `Show`. */
export class Wheel {
  readonly lumps: Lump[] = Array.from({ length: 8 }, (_, i) => ({ i, d: 0, v: 0, shape: null, ridden: false, served: new Set<number>(), rest: 1, luck: { lucky: false } }))
  /** Degrees; the button of lump i is at `rot + 45 i`. */
  rot = -STEP + 2
  hold: Hold | null = null
  /** Degrees it has turned in the last frame. */
  turned = 0
  private before = this.rot
  /** 0 raw … 1 golden. */
  baked = 0
  /** Shown instead of the real dough while the wheel is taken out of its place, 0…1. */
  readonly look = { scale: 1, x: 0, y: 0 }
  private readonly root: SVGGElement
  private readonly rim: SVGPathElement; private readonly edge: SVGPathElement; private readonly shade: SVGPathElement; private readonly gold: SVGPathElement
  private readonly spin: SVGGElement; private readonly knobs: SVGGElement[]
  private pokes = new Array<number>(8).fill(0)
  private swirlFor = 0

  constructor(private g: Game, public l: Layout) {
    this.root = el('g', { 'pointer-events': 'none' }, g.layers.main)
    this.shade = el('path', { fill: C.ink, opacity: 0.16, transform: 'translate(3 9)' }, this.root)
    this.edge = el('path', { fill: K.crust }, this.root)
    this.rim = el('path', { fill: K.dough }, this.root)
    this.gold = el('path', { fill: '#E9A63F', opacity: 0 }, this.root)
    this.spin = el('g', {}, this.root)
    this.knobs = this.lumps.map(() => { const e = el('g', {}, this.root); setMarkup(e, buttonArt()); return e })
  }
  /** Where lump i is, in degrees from the top. */
  angle(l: Lump): number { return turnTo(0, this.rot + l.i * STEP) }
  /** Height of the dough at an angle. */
  height(deg: number): number {
    let h = 0
    for (const l of this.lumps) if (Math.abs(l.d) > 0.5) h += profile(turnTo(this.angle(l), deg), l.d)
    return h
  }
  /** How much higher than on a smooth wheel the dough is, straight above or below its rim at `x`. */
  risen(x: number): number {
    const { hub, R } = this.l, dx = x - hub.x, rest = Math.sqrt(R ** 2 - dx ** 2), depth = (up: number) => Math.hypot(dx, up) - R - this.height(Math.atan2(dx, up) / (Math.PI / 180))
    let up = rest + 150, out = depth(up)
    while (up > rest - 90) {
      const next = depth(up - 8)
      if (next <= 0) return up - (8 * out) / (out - next) - rest
      up -= 8; out = next
    }
    return -90
  }
  /** The button that a touch at this angle takes. */
  nearest(deg: number): Lump { return this.lumps.reduce((a, b) => (Math.abs(turnTo(this.angle(b), deg)) < Math.abs(turnTo(this.angle(a), deg)) ? b : a)) }
  knob(l: Lump): Pt { return onWheel(this.l, this.angle(l), this.l.R + l.d - 27) }
  get shapes(): (Shape | null)[] { return this.lumps.map(l => l.shape) }

  /** Is this point on the dough itself, or at most `near` outside? */
  inside(p: Pt, near = 4): boolean { return radiusOf(this.l, p) < this.l.R + this.height(angleOf(this.l, p)) + near }
  /** Close enough to the dough for a small finger. */
  owns(p: Pt): boolean { return radiusOf(this.l, p) < this.l.R + Math.max(0, this.height(angleOf(this.l, p))) + 60 }
  grab(p: Pt): Lump {
    const a = angleOf(this.l, p), lump = this.nearest(a), now = this.g.clock.now
    this.hold = { lump, from: p, at: p, since: now, stillSince: now, d0: lump.d, angle0: a, pull: 0, moved: false }
    this.pokes[lump.i] = 1
    return lump
  }
  drag(p: Pt): void {
    const h = this.hold
    if (!h) return
    if (Math.hypot(p.x - h.at.x, p.y - h.at.y) > 2.5) h.stillSince = this.g.clock.now
    h.at = p
    const out = radiusOf(this.l, p) - radiusOf(this.l, h.from), side = (Math.abs(turnTo(h.angle0, angleOf(this.l, p))) * Math.PI * this.l.R) / 180
    // A sweep along the rim always wanders in or out a little; that alone must not shape anything.
    const clean = Math.sign(out) * Math.max(0, Math.abs(out) - Math.max(0, side - Math.abs(out)) * 0.35)
    h.pull = clean
    if (Math.hypot(p.x - h.from.x, p.y - h.from.y) > 15) h.moved = true
  }
  /** Lets go. The caller decides which shape it settles into. */
  release(): (Release & { pull: number }) | null {
    const h = this.hold
    if (!h) return null
    this.hold = null
    const kind = !h.moved ? 'tap' : Math.abs(h.pull) >= 15 ? 'shape' : 'turn'
    // A child pulls upwards, not exactly outwards, so the wheel has turned a little: it swings back below the finger's first place.
    if (kind === 'shape' && Math.abs(h.at.x - h.from.x) < Math.abs(h.at.y - h.from.y) * 1.2) this.swing = turnTo(this.angle(h.lump), h.angle0)
    return { lump: h.lump, kind, pull: h.pull }
  }
  private swing = 0
  /** Still swinging back after a pull. */
  get swinging(): boolean { return Math.abs(this.swing) > 0.3 }
  shape(l: Lump, s: Shape | null): void { l.shape = s; l.ridden = false; l.rest = 1; l.luck = { lucky: false }; l.served.clear() }
  poke(l: Lump, amount = 1): void { this.pokes[l.i] = amount; l.v += amount * 160 }

  tick(dt: number): void {
    const h = this.hold
    if (h) {
      if (h.moved || this.g.clock.now - h.since > 0.15) this.rot += turnTo(this.angle(h.lump), angleOf(this.l, h.at)) * Math.min(1, dt * 22)
    } else if (this.swing) {
      const s = this.swing * Math.min(1, dt * 16)
      this.rot += s; this.swing = Math.abs(this.swing) < 0.3 ? 0 : this.swing - s
    }
    for (const l of this.lumps) {
      if (h?.lump === l) {
        const goal = Math.max(LOWEST, Math.min(HIGHEST, h.d0 + h.pull * this.l.pull))
        l.v = 0; l.d += (goal - l.d) * Math.min(1, dt * 26)
      } else {
        const goal = (l.shape ? HEIGHT[l.shape] : 0) * l.rest
        for (let n = 0; n < 2; n++) { l.v += ((goal - l.d) * 420 - l.v * 15) * (dt / 2); l.d += l.v * (dt / 2) }
      }
    }
    this.turned = this.rot - this.before; this.before = this.rot
    this.draw(dt)
  }
  private draw(dt: number): void {
    const { l, look } = this, R = l.R, at = `translate(${(l.hub.x + look.x).toFixed(1)} ${(l.hub.y + look.y).toFixed(1)}) scale(${look.scale.toFixed(4)})`
    this.root.setAttribute('transform', at)
    const h = (deg: number) => this.height(deg)
    const d = rimPath(R, h)
    this.edge.setAttribute('d', d); this.shade.setAttribute('d', d)
    const inner = rimPath(R - 11, h)
    this.rim.setAttribute('d', inner); this.gold.setAttribute('d', inner)
    this.gold.setAttribute('opacity', String(this.baked)); this.spin.querySelector('.crumb')?.setAttribute('opacity', String(this.baked))
    if (this.swirlFor !== R) { this.swirlFor = R; setMarkup(this.spin, wheelFace(R)) }
    this.spin.setAttribute('transform', `rotate(${this.rot.toFixed(2)})`)
    this.lumps.forEach((lump, i) => {
      this.pokes[i] = Math.max(0, this.pokes[i] - dt * 4)
      const k = 1 - Math.sin(this.pokes[i] * Math.PI) * 0.22 + (this.hold?.lump === lump ? 0.08 : 0)
      this.knobs[i].setAttribute('transform', `rotate(${this.angle(lump).toFixed(2)}) translate(0 ${(-R - lump.d + 27).toFixed(1)}) scale(${k.toFixed(3)})`)
    })
  }
  /** Into another layer, for the flight to the hook. */
  moveTo(layer: Element): void { layer.append(this.root) }
  set visible(v: boolean) { this.root.style.display = v ? '' : 'none' }
}
const wheelFace = (R: number): string => {
  let specks = ''
  for (let i = 0; i < 26; i++) { const a = i * 137.5, r = R * (0.2 + 0.68 * Math.sqrt(i / 26)); specks += `<ellipse cx="${(Math.cos(a) * r).toFixed(0)}" cy="${(Math.sin(a) * r).toFixed(0)}" rx="5" ry="3" fill="#FFF7E6" opacity=".8" transform="rotate(${i * 40} ${(Math.cos(a) * r).toFixed(0)} ${(Math.sin(a) * r).toFixed(0)})"/>` }
  return `<circle r="${R * 0.84}" fill="${lighten(K.dough, 0.25)}"/><circle class="crumb" r="${R * 0.84}" fill="#F5C36E" opacity="0"/><path d="${swirlPath(R * 0.76)}" fill="none" stroke="#C93030" stroke-width="${R * 0.105}" stroke-linecap="round" transform="translate(0 4)" opacity=".35"/><path d="${swirlPath(R * 0.76)}" fill="none" stroke="${K.red}" stroke-width="${R * 0.1}" stroke-linecap="round"/>${specks}` +
    cut.circle(0, 0, R * 0.09, K.brass, { sh: 3 })
}
