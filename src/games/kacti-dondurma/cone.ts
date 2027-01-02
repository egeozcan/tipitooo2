import { cut, darken, lighten, type Game, type Pt, type Sprite } from '../../kit'
import { FLAVOURS, P } from './palette'
import { clamp } from './paths'

/** The scoop floats this far above the finger, so that the finger never hides it. */
export const LIFT = 60

/** Waffle cone with one round scoop. 0,0 is where the finger is; `paddle` adds the seller's long wooden handle. */
export function coneArt(scoop: string, paddle = true): string {
  const dark = darken(P.waffle, 0.24)
  return (paddle ? cut.path('M-9 10H9L12 128Q12 142 0 142Q-12 142 -12 128Z', P.wood, { sh: 5 }) + `<path d="M-3 46V120" stroke="${lighten(P.wood, 0.3)}" stroke-width="5" stroke-linecap="round"/>` : '') +
    cut.path('M-39 -38H39Q42 -30 38 -22L8 38Q0 48 -8 38L-38 -22Q-42 -30 -39 -38Z', P.waffle, { sh: 5 }) +
    `<path d="M-30 -30L12 28M-6 -36L23 6M20 -36L31 -18M30 -30L-12 28M6 -36L-23 6M-20 -36L-31 -18" stroke="${dark}" stroke-width="4" stroke-linecap="round"/>` +
    (paddle ? cut.path('M-27 -6Q0 6 27 -6L22 7Q0 18 -22 7Z', P.brass, { sh: 2 }) : '') +
    cut.path('M-44 -62C-46 -92 -24 -106 0 -106C24 -106 46 -92 44 -62C52 -54 50 -38 38 -38C32 -28 20 -30 14 -36C6 -26 -8 -26 -14 -36C-22 -28 -34 -30 -38 -38C-50 -40 -52 -54 -44 -62Z', scoop, { sh: 4 }) +
    `<path d="M-30 -74C-28 -90 -14 -96 -2 -96C-14 -88 -20 -80 -21 -66C-22 -58 -31 -62 -30 -74Z" fill="${lighten(scoop, 0.55)}"/><path d="M-34 -48Q-24 -42 -14 -47M4 -45Q16 -40 28 -47" stroke="${darken(scoop, 0.13)}" stroke-width="5" fill="none" stroke-linecap="round"/>`
}

/** The cone on its paddle. `Steer` and scenes say where it is; it leans, swings and hops by itself. */
export class Cone {
  /** Where the finger holds it, in stage units. */
  pos: Pt = { x: 0, y: 0 }
  flavour: string
  readonly sprite: Sprite
  /** Tweened by scenes: size, and an extra hop above `pos`. */
  size = 1
  lift = 0
  lean = 0
  private last: Pt = { x: 0, y: 0 }
  private tilt = { v: 0, d: 0 }
  private memory: { t: number; p: Pt }[] = []
  speed = 0
  /** Seconds it has hardly moved. */
  still = 0

  constructor(private readonly g: Game, parent: Sprite) {
    this.flavour = g.rnd.pick(FLAVOURS)
    this.sprite = g.add(coneArt(this.flavour), { parent, inert: true })
  }
  get scoop(): Pt { return { x: this.pos.x, y: this.pos.y - LIFT + this.lift } }
  get visible(): boolean { return this.sprite.visible && this.size > 0.3 }
  /** Where the scoop was `ago` seconds ago. */
  trail = (ago: number): Pt => {
    const { memory } = this, want = this.g.clock.now - ago
    for (let i = memory.length - 1; i >= 0; i--) if (memory[i].t <= want) return memory[i].p
    return memory[0]?.p ?? this.scoop
  }
  jump(p: Pt): void { this.pos = { ...p }; this.last = { ...p }; this.still = 0 }
  /** Another scoop, popping up at `p`. */
  fresh(p: Pt): Promise<void> {
    const { g } = this, others = FLAVOURS.filter(f => f !== this.flavour)
    this.flavour = g.rnd.pick(others)
    this.sprite.draw(coneArt(this.flavour)); this.sprite.visible = true; this.sprite.alpha = 1
    g.clock.stop(this); this.lift = this.lean = 0
    this.jump(p)
    this.size = 0.2; g.sfx('pop', { pitch: 1.1 })
    return g.tween(this as Cone, { size: 1 }, { d: 0.42, ease: 'back' })
  }
  hide(): void { this.g.clock.stop(this); this.size = 0; this.sprite.visible = false }
  hop(height = 46): void {
    void this.g.tween(this as Cone, { lift: -height }, { d: 0.17 }).then(() => this.g.tween(this as Cone, { lift: 0 }, { d: 0.45, ease: 'bounce' }))
  }
  /** Called by `Steer` once it has moved the cone for this frame. */
  step(dt: number, now: number): void {
    const vx = (this.pos.x - this.last.x) / Math.max(dt, 0.001), vy = (this.pos.y - this.last.y) / Math.max(dt, 0.001)
    this.last = { ...this.pos }
    this.speed = Math.hypot(vx, vy)
    this.still = this.speed < 25 ? this.still + dt : 0
    this.memory.push({ t: now, p: this.scoop })
    while (this.memory.length > 2 && this.memory[1].t < now - 1.6) this.memory.shift()
    // It hangs back a little and swings out when it stops.
    const goal = clamp(vx / 26, -30, 30) + this.lean
    this.tilt.d += ((goal - this.tilt.v) * 190 - this.tilt.d * 13) * Math.min(dt, 0.034); this.tilt.v += this.tilt.d * Math.min(dt, 0.034)
    const bob = this.still > 0.4 ? Math.sin(now * 3.1) * 3 : 0, stretch = clamp(this.speed / 9000, 0, 0.1), s = this.sprite
    s.at(this.pos.x, this.pos.y + this.lift + bob); s.rot = this.tilt.v; s.sx = this.size * (1 - stretch); s.sy = this.size * (1 + stretch)
  }
}
