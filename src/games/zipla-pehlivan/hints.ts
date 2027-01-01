import { hand, type Move, type Pt, type Sprite } from '../../kit'
import { onWheel, radiusOf } from './layout'
import type { Goal } from './goals'
import type { Shape } from './shapes'
import type { Show } from './show'
import type { Lump } from './wheel'

/** How far to pull for a shape: well inside its band. */
const AIM: Record<Shape, number> = { dip: -48, hill: 25, bump: 84, spike: 136 }

/** The finger's way that turns the dough at `deg` into `shape`. */
export function pullPath(show: Show, deg: number, shape: Shape): Pt[] {
  const { l, wheel } = show, lump = wheel.nearest(deg), rest = lump.shape ? lump.d : 0
  let travel = (AIM[shape] - rest) / l.pull
  if (Math.abs(travel) < 22) travel = 22 * (Math.sign(travel) || 1)
  const a = onWheel(l, deg, l.R + Math.min(rest, wheel.height(deg)) - 22), r = radiusOf(l, a) + travel, dx = a.x - l.hub.x
  if (travel < 0) { const b = onWheel(l, deg, r); return [a, { x: b.x, y: Math.min(b.y, l.portrait ? 960 : 690) }] }
  // Children pull up, not outwards.
  return [a, { x: a.x, y: Math.max(130, l.hub.y - Math.sqrt(Math.max(0, r * r - dx * dx))) }]
}

/** Where the dough comes into sight, in degrees of travel. Before that no finger gets at it. */
const FIRST_DEG = -49

/** The best thing to do in a round: the shape that the first unfulfilled wish wants, right before that seat. */
export class Helper {
  private hand: Sprite | null = null
  private running = 0
  constructor(private show: Show) {}

  /** Seats for which a fitting lump is already on its way need nothing. */
  private needy(): { goal: Goal; served: Lump | null } | null {
    const { show } = this, open = show.row.map(r => show.goalOf(r)).filter((x): x is Goal => !!x && !x.lit)
    let covered: { goal: Goal; served: Lump } | null = null
    for (const goal of open) {
      const seat = show.forward(show.seatAngle(goal.rider.seat, goal.wants))
      const lump = show.wheel.lumps.find(l => { const at = show.forward(show.wheel.angle(l)); return l.shape === goal.wants && !l.served.has(goal.rider.seat) && at < seat + 1 && at > -130 })
      if (!lump) return { goal, served: null }
      covered ??= { goal, served: lump }
    }
    return covered
  }
  move(): Move | null {
    const { show } = this, { wheel } = show
    if (!show.live || show.open) return null
    const held = show.waiting
    if (held) { const goal = show.goalOf(held.rider); return goal ? { drag: pullPath(show, wheel.angle(held.lump), goal.wants) } : null }
    const need = this.needy()
    if (!need) return null
    // While one fitting lump rolls on, a second one is all there is to wish for, and only where it can do no harm.
    if (need.served && (show.eta < 1.3 || show.visit > 0 || wheel.lumps.filter(l => l.shape).length > 1)) return null
    const deg = this.spot(need.goal)
    return wheel.nearest(deg) === need.served ? null : { drag: pullPath(show, deg, need.goal.wants) }
  }
  /** Where to take the dough for this wish. */
  private spot(goal: Goal): number {
    const { show } = this, n = show.upcoming(), seat = show.forward(show.seatAngle(goal.rider.seat, goal.wants))
    // A lump of the wrong shape is about to get there: that one.
    if (n && n.rider === goal.rider && n.lump.shape !== goal.wants && n.deg < 40 && n.deg > 9) return show.wheel.angle(n.lump)
    const first = show.row[0] === goal.rider
    return show.dir * Math.max(FIRST_DEG, first && seat > -20 ? seat - 40 : seat - 20)
  }
  /** The ghost hand does it itself: takes the dough and shapes it. The child can take over at any moment. */
  async demonstrate(): Promise<void> {
    const { show } = this, { g, wheel } = show, need = this.needy()
    if (!need || this.running || wheel.hold || !show.live) return
    const run = (this.running = g.clock.now + 0.001), alive = () => this.running === run
    const h = (this.hand ??= g.add(hand(), { layer: 'front', inert: true, alpha: 0 }))
    const path = () => pullPath(show, this.spot(need.goal), need.goal.wants)
    const first = path()[0]
    h.at(first.x + 40, first.y + 80); h.scale = 1.12
    void h.to({ alpha: 0.95 }, { d: 0.2 })
    await h.to(first, { d: 0.4, ease: 'inOut' })
    if (!alive() || wheel.hold) return this.stop()
    const [a, b] = path(), t = { n: 0 }
    wheel.grab(a); g.sfx('squish')
    void h.to({ scale: 0.98 }, { d: 0.12 })
    await g.tween(t, { n: 1 }, { d: 0.75, ease: 'inOut', delay: 0.15, onUpdate: () => { if (!alive()) return; const p = { x: a.x + (b.x - a.x) * t.n, y: a.y + (b.y - a.y) * t.n }; h.at(p.x, p.y); wheel.drag(p) } })
    if (!alive()) return
    await g.wait(0.2)
    if (!alive()) return
    show.letGo()
    this.stop()
  }
  get busy(): boolean { return this.running > 0 }
  /** The child has touched the dough, or there is nothing left to show. */
  stop(): void { this.running = 0; void this.hand?.to({ alpha: 0 }, { d: 0.15 }) }
}
