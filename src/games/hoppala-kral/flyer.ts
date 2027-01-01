import type { Pt } from '../../kit'
import type { Actor } from './actors'
import { clamp, Spring } from './motion'
import type { Palace } from './palace'

const rad = (deg: number) => (deg * Math.PI) / 180
/** So far something in the air gives way to a finger that pulls at it. */
const LEASH = 72
/** More than two somersaults are never owed. */
const TURNS = 720

/** Something in the air that a finger pulls at. It comes along a little, like a balloon on a string, and floats back. */
export class Leash {
  pull: Pt | null = null
  private sx = new Spring(0, 95, 7)
  private sy = new Spring(0, 95, 7)
  get x(): number { return this.sx.x }
  get y(): number { return this.sy.x }
  follow(dt: number): void {
    const give = (v = 0) => LEASH * Math.tanh(v / 150)
    this.sx.to(give(this.pull?.x), dt); this.sy.to(give(this.pull?.y), dt)
  }
}

/** Somebody who is thrown up and stays up. */
export class Flyer extends Leash {
  /** 0 on the carpet, 1 in the air. */
  t = 0
  up = false
  /** Where its middle is on the stage. */
  at: Pt = { x: 0, y: 0 }
  private from: number | null = null
  private rock = new Spring(0, 62, 2.4)
  private turn = new Spring(0, 8, 4.3)
  /** Degrees that it still has to turn to. */
  private goal = 0
  /** `middle`: how high its middle is over its feet. `put` gets the whole turn, and what of it is a somersault. */
  constructor(readonly actor: Actor | null, private x0: (t: number) => number, private ground: () => number, private high: () => number, private lean: number, private middle: () => number, private put: (x: number, y: number, rot: number, somersault: number) => void) { super() }
  rise(w: Palace, y: number): void {
    this.up = true; this.from = y; this.t = 0
    this.pull = null; this.turn.x = this.turn.v = this.goal = 0
    if (this.actor) this.actor.free = true
    void w.g.tween(this as Flyer, { t: 1 }, { d: 1.15, ease: 'out' })
  }
  async fall(w: Palace, d: number, soft: boolean): Promise<void> {
    this.from = null; this.pull = null
    // Whatever somersault it is in: the short way round.
    this.goal = 0; this.turn.x -= Math.round(this.turn.x / 360) * 360; this.turn.v = 0
    await w.g.tween(this as Flyer, { t: 0 }, { d, ease: soft ? 'inOut' : 'in' })
    this.up = false
    if (this.actor) { this.actor.free = false; this.actor.z = 0 }
  }
  /** Head over heels, slowly. Another one for every touch. */
  somersault(way: 1 | -1): void { if (Math.abs(this.goal + way * 360 - this.turn.x) <= TURNS) this.goal += way * 360 }
  /** Too heavy for that: it rocks. */
  tip(way: 1 | -1, v = 230): void { this.rock.v = clamp(this.rock.v + way * v, -2 * v, 2 * v) }
  live(dt: number, now: number): void {
    if (!this.up) return
    this.follow(dt)
    const { t } = this, k = this.from === null ? t : 1, ground = this.ground(), base = this.from ?? ground, goal = ground - this.high()
    const kick = this.from === null ? 0 : Math.sin(Math.PI * Math.min(1, t * 1.15)) * 46, bob = Math.sin(now * 1.7 + this.lean) * 7 * t
    this.rock.to(0, dt); this.turn.to(this.goal, dt)
    if (this.goal && Math.abs(this.turn.x - this.goal) < 0.4 && Math.abs(this.turn.v) < 4) { this.turn.x -= this.goal; this.goal = 0 }
    const lean = this.lean * t + Math.sin(now * 1.2 + this.lean) * 2.5 * t + (this.rock.x + this.x * 0.16) * k, turn = this.turn.x * k, m = this.middle(), a = rad(lean), b = rad(lean + turn)
    // It turns round its middle, not round its feet.
    this.at = { x: this.x0(t) + this.x * k + m * Math.sin(a), y: base + (goal - base) * t - kick + bob + this.y * k - m * Math.cos(a) }
    this.put(this.at.x - m * Math.sin(b), this.at.y + m * Math.cos(b), lean + turn, turn)
  }
}
