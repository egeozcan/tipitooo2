import { el, setMarkup, type Game, type Pt, type Sprite } from '../../kit'
import { bucketBack, bucketFront, leafArt, springPath, type Who } from './body'
import { BUCKET, seatY, SPRING, type Layout } from './layout'
import type { PoseName } from './poses'
import type { Shape } from './shapes'
import { Wrestler } from './wrestler'

export type Wish = 'low' | 'high' | 'tray' | 'gull'
/** What a seated wrestler should make a face about. */
interface Situation {
  /** What the dough under the child's finger would become. */
  gauge: Shape | null
  /** The lump that gets to him next: how close it is, 0 (far) … 1 (here). */
  coming: { shape: Shape; near: number } | null
  /** His own wish, as long as it is not fulfilled. */
  wish: Wish | null
  proud: boolean
  gaze: Pt
}
const WISH: Record<Wish, PoseName> = { low: 'low', high: 'high', tray: 'hush', gull: 'afraid' }

/** A striped bucket on a spring, and the wrestler who sits in it. Its place follows from seat, dough and `off` on every frame. */
export class Rider {
  readonly unit: Sprite
  readonly puppet: Wrestler
  /** Shift against its seat, for arriving, leaving and changing places. */
  readonly off = { x: 0, y: 0, rot: 0 }
  /** He is in the middle of something: no mimes, no new ride. */
  busy = false
  /** Out of his bucket, so lumps pass below him. */
  airborne = false
  /** Seconds until he is back in it, roughly. */
  backIn = 0
  asleep = false
  /** How deep he still hides in his bucket (Minik's surprise). */
  depth = 0
  /** 1: the bucket stands on the boards, for the final bow. */
  ground = 0
  private lift = 0; private liftV = 0
  private readonly coil: SVGPathElement
  readonly inside: SVGGElement
  /** Before the bucket: for an arm that hangs out, or for somebody who sits on the rim. */
  readonly outside: SVGGElement
  private readonly front: SVGGElement
  private tugged = { x: 0, y: 0 }

  constructor(private g: Game, readonly who: Who, public seat: number, public l: Layout, parent: Element) {
    const w = who === 'husmen' ? 168 : 146
    this.unit = g.add('', { parent, scale: l.size, hitRect: [-w / 2, who === 'minik' ? -118 : -156, w, (who === 'minik' ? 118 : 156) + BUCKET] })
    this.coil = el('path', { fill: 'none', stroke: '#6B4A63', 'stroke-width': 7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, this.unit.art)
    setMarkup(el('g', {}, this.unit.art), bucketBack())
    this.inside = el('g', { 'clip-path': 'url(#zipla-pehlivan-in)' }, this.unit.art)
    this.front = el('g', {}, this.unit.art)
    setMarkup(this.front, bucketFront(who))
    this.outside = el('g', {}, this.unit.art)
    this.puppet = new Wrestler(g, who, this.inside, this.outside)
  }
  /** Where the rim of his bucket rests when the dough is smooth. */
  get home(): Pt { return { x: this.l.seatX[this.seat], y: seatY(this.l, this.seat) } }
  get raised(): number { return this.lift }
  /** A point of the puppet on the stage. */
  spot(p: Pt): Pt { return { x: this.unit.x + p.x * this.l.size, y: this.unit.y + p.y * this.l.size } }
  get crown(): Pt { return this.spot({ x: this.puppet.at.x, y: this.puppet.at.y - this.puppet.b.top }) }
  get head(): Pt { return this.spot({ x: this.puppet.at.x, y: this.puppet.at.y + this.puppet.b.headY }) }
  /** No mimes for a moment: he keeps the pose he was given. */
  keep(sec: number): void { this.until = this.g.clock.now + sec }
  private until = 0
  /** Push the bucket: + is down. */
  kick(v: number): void { this.liftV -= v }
  tug(x: number, y: number): void { this.tugged = { x, y } }

  /** `floor` is the height of the dough below him, `slope` how much it leans. */
  tick(dt: number, floor: number, slope: number): void {
    const steps = 3, goal = floor
    for (let i = 0; i < steps; i++) { this.liftV += ((goal - this.lift) * 520 - this.liftV * 24) * (dt / steps); this.lift += this.liftV * (dt / steps) }
    this.backIn = Math.max(0, this.backIn - dt)
    const { x, y } = this.home, k = this.l.size
    // Dough pushes, it is never pushed through.
    const gap = Math.max(SPRING * 0.35, SPRING + this.lift - goal)
    this.unit.scale = k
    this.unit.at(x + this.off.x + this.tugged.x, (y - this.lift) * (1 - this.ground) + this.l.boards * this.ground + this.off.y + this.tugged.y)
    this.unit.rot = slope * 9 + this.off.rot
    this.coil.setAttribute('d', springPath(Math.min(60, gap / k + 5)))
    this.coil.setAttribute('transform', `translate(0 ${BUCKET - 2})`)
    this.coil.style.display = this.ground || Math.abs(this.off.y) > 12 || Math.abs(this.off.rot) > 30 ? 'none' : ''
    this.puppet.tick(dt)
  }

  /** Choose face and pose from what is going on. Called on every frame while he is not busy. */
  think(s: Situation, dt: number): void {
    if (this.busy || this.g.clock.now < this.until) return
    const p = this.puppet, near = s.coming && s.coming.near > 0.25 ? s.coming : null, shape = s.gauge ?? near?.shape ?? null
    const head = this.head, ease = Math.min(1, dt * 9)
    const dx = s.gaze.x - head.x, dy = s.gaze.y - head.y, far = Math.hypot(dx, dy) || 1, eager = Math.min(1, far / 90)
    p.look.x += ((dx / far) * eager - p.look.x) * ease; p.look.y += ((dy / far) * eager - p.look.y) * ease
    p.shiver = near ? near.near * (near.shape === 'hill' ? 0 : near.shape === 'dip' ? 0.35 : 1) : s.gauge === 'spike' ? 0.5 : 0
    if (this.asleep) { p.take('rock', 'asleep'); p.shiver = 0; return }
    if (this.depth > 4) { p.take('hang', 'peek'); return }
    if (shape === 'dip') p.take('duck')
    else if (shape === 'hill') p.take('rock')
    else if (shape === 'bump') p.take('grip')
    else if (shape === 'spike') p.take('hang', 'wide')
    else if (s.wish) p.take(WISH[s.wish])
    else p.take(s.proud ? 'proud' : 'rest')
  }
  /** Sit in somebody else's bucket. */
  bucketOf(who: Who): void { setMarkup(this.front, bucketFront(who)) }
  /** Change over to this seat and the bucket that stands there, `raised` as high as the dough holds it just now. */
  moveTo(seat: number, who: Who, raised: number): void { this.seat = seat; this.bucketOf(who); this.lift = raised; this.liftV = 0 }
  /** Bucket upside down, 0…1, with nothing but a moustache looking out. */
  flip(n: number): void {
    const on = n > 0.5
    this.inside.style.display = on ? 'none' : ''
    this.front.setAttribute('transform', n ? `rotate(${(n * 180).toFixed(1)} 0 ${BUCKET / 2})` : '')
    if (on && !this.peeping) { this.peeping = el('g'); this.unit.art.insertBefore(this.peeping, this.front) }
    if (!on && this.peeping) { this.peeping.remove(); this.peeping = null }
    if (this.peeping) { const leaf = leafArt(this.who), w = Math.sin(this.g.clock.now * 9) * 7; setMarkup(this.peeping, [1, -1].map(s => `<g transform="translate(${s * 30} ${BUCKET - 14}) scale(${s} 1) rotate(${(8 + w * s).toFixed(1)})">${leaf}</g>`).join('')) }
  }
  private peeping: SVGGElement | null = null
  remove(): void { this.unit.remove() }
}
