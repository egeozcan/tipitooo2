import { ease, type EaseName, type Game, type Sprite } from '../../kit'
import { Figure } from './figure'
import { START, type State } from './plan'
import type { Act, Who } from './rig'
import type { World } from './world'

/** Where somebody is right now, in column units: middle of the figure and size. Asked anew on every frame, so turning the screen or moving the camera never breaks anything. */
export type Spot = () => { x: number; y: number; s: number }

/** Somebody made of paper: a figure, its sprite and the place it is at or on its way to. */
export class Actor {
  readonly fig: Figure
  readonly sprite: Sprite
  state: State = START
  /** Turned over (degrees, tweened) and a passing lean. */
  turn = 0; tilt = 0
  /** Height of a little jump. */
  up = 0
  /** Turning round the long axis, for somebody who spins: 1 = facing us, -1 = the back. */
  whirl = 1
  private thin = '1.000'
  /** Goes up with every entrance, so that somebody on the way out notices being called back. */
  entrances = 0
  private spot: Spot
  private way: { from: Spot; t: number; arc: number; ease: (t: number) => number } | null = null

  constructor(private g: Game, private world: World, readonly who: Who, slot: Sprite, spot: Spot) {
    this.fig = new Figure(who)
    this.sprite = g.add('', { parent: slot })
    this.sprite.art.appendChild(this.fig.el)
    this.spot = spot
  }
  show(on: boolean): this { if (on) this.entrances++; this.sprite.visible = on; return this }
  /** Be there at once. */
  put(spot: Spot): void { this.way = null; this.spot = spot; this.place() }
  /** Go there; resolves on arrival or when another way begins. */
  async go(spot: Spot, o: { d?: number; arc?: number; ease?: EaseName } = {}): Promise<void> {
    const from = this.now(), start: Spot = this.way ? () => from : this.spot, way = (this.way = { from: start, t: 0, arc: o.arc ?? 0, ease: ease[o.ease ?? 'inOut'] })
    this.spot = spot
    await this.g.tween(way, { t: 1 }, { d: o.d ?? 0.4, ease: 'linear' })
    if (this.way === way) { this.way = null; if (o.arc) void this.sprite.squash(0.2) }
  }
  private now(): { x: number; y: number; s: number } {
    const to = this.spot(), w = this.way
    if (!w) return to
    const a = w.from(), t = w.ease(w.t)
    return { x: a.x + (to.x - a.x) * t, y: a.y + (to.y - a.y) * t - Math.sin(w.t * Math.PI) * w.arc, s: a.s + (to.s - a.s) * t }
  }
  get at(): { x: number; y: number; s: number } { return this.now() }
  private place(): void {
    const p = this.now(), s = this.sprite
    s.at(p.x, p.y - this.up); s.rot = this.turn + this.tilt; s.scale = p.s
    // Only the figure gets thin while it spins, not the area that can be touched.
    const k = (Math.abs(this.whirl) < 0.08 ? 0.08 : this.whirl).toFixed(3)
    if (k !== this.thin) { this.thin = k; this.fig.el.setAttribute('transform', `scale(${k} 1)`) }
  }
  tick(): void { if (this.sprite.visible) this.place() }

  /** Change pose and way up, with a little overshoot. */
  strike(s: State, d = 0.24): void {
    this.fig.pose(s.pose, this.g, d)
    if (s.flip !== this.state.flip) void this.g.tween<Actor>(this, { turn: s.flip ? 180 : 360 }, { d: d * 1.5, ease: 'back' }).then(() => { if (this.turn >= 359.9) this.turn = 0 })
    this.state = s
  }
  act(act: Act, d = 0.24): void { this.fig.pose(act, this.g, d) }
  /** Back on both feet. */
  upright(d = 0.24, act: Act = 'stand'): void {
    if (this.state.flip) void this.g.tween<Actor>(this, { turn: 360 }, { d: d * 1.5, ease: 'back' }).then(() => { if (this.turn >= 359.9) this.turn = 0 })
    this.state = START
    this.fig.pose(act, this.g, d)
  }
  in(slot: Sprite): this { this.sprite.moveTo(slot); return this }
  /** Centre on the glass. */
  glass(): { x: number; y: number } { const p = this.now(); return this.world.toGlass({ x: p.x, y: p.y - this.up }) }
}
