import { hand, type Move, type Pt, type Sprite } from '../../kit'
import { onWheel, radiusOf } from './layout'
import type { Goal } from './goals'
import type { Rider } from './rider'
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

/** Does this shape make a mess below somebody with this wish? A bell flies off, tea is spilled, the lolly gets licked, even when his bulb is lit. */
export const harms = (goal: Goal | null, shape: Shape): boolean =>
  goal?.wish === 'tray' ? shape === 'bump' || shape === 'spike' : goal?.wish === 'gull' ? shape !== 'dip' : goal?.wish === 'low' && shape === 'spike'

/** The best thing to do in a round. Whoever does just what the hand shows makes every wish come true, and no mess. */
export class Helper {
  private hand: Sprite | null = null
  private running = 0
  constructor(private show: Show) {}

  /** The lump already on its way that will make this wish come true. */
  private served(goal: Goal): Lump | undefined {
    const { show } = this, seat = show.forward(show.seatAngle(goal.rider.seat, goal.wants))
    return show.wheel.lumps.find(l => { const at = show.forward(show.wheel.angle(l)); return l.shape === goal.wants && !l.served.has(goal.rider.seat) && at < seat + 1 && at > -130 })
  }
  /** Which dough to turn into what. */
  private next(): { deg: number; shape: Shape } | null {
    const { show } = this, { wheel } = show, n = show.upcoming(), meets = n && show.goalOf(n.rider)
    // The lump that gets to somebody next is wrong for him: it can be given another shape while it rolls on, so that one lump serves everybody.
    if (n && meets && n.lump.shape !== meets.wants && show.forward(wheel.angle(n.lump)) > FIRST_DEG - 3 && (harms(meets, n.lump.shape!) || (!meets.lit && n.deg < 40))) return { deg: wheel.angle(n.lump), shape: meets.wants }
    const row = show.row, open = row.map(r => show.goalOf(r)).filter((x): x is Goal => !!x && !x.lit), free = open.filter(x => !this.served(x))
    if (!free.length) {
      // While one fitting lump rolls on, a second one is all there is to wish for, and only where it can do no harm.
      if (!open.length || show.eta < 1.3 || show.visit > 0 || wheel.lumps.filter(l => l.shape).length > 1) return null
      const deg = this.spot(open[0])
      return wheel.nearest(deg).shape ? null : { deg, shape: open[0].wants }
    }
    // First the wishes whose lump does no mischief further on, for a child who copies the hand once and then only watches.
    const goal = free.find(x => !row.slice(row.indexOf(x.rider) + 1).some(r => harms(show.goalOf(r), x.wants))) ?? free[0]
    // That button may be on its way to somebody else just now: wait until it has gone by.
    const deg = this.spot(goal), there = wheel.nearest(deg)
    return open.some(x => x !== goal && this.served(x) === there) ? null : { deg, shape: goal.wants }
  }
  /** The finger's way for it. */
  private path(): Pt[] | null {
    const { show } = this
    if (!show.live || show.open) return null
    const held = show.waiting
    if (held) { const goal = show.goalOf(held.rider); return goal && pullPath(show, show.wheel.angle(held.lump), goal.wants) }
    const next = this.next()
    return next && pullPath(show, next.deg, next.shape)
  }
  move(): Move | null { const drag = this.path(); return drag && { drag } }
  /** Where to take smooth dough for this wish: half-way between him and whoever sits before him, so that it gets to him first. */
  private spot(goal: Goal): number {
    // The very first sugar: from the far end, so that the same hill rocks the two giants to sleep.
    if (this.show.lullaby && goal.wish === 'tray' && goal.done === 0 && !this.show.wheel.lumps.some(l => l.shape)) return this.show.dir * FIRST_DEG
    const { show } = this, { row } = show, at = (r: Rider) => show.forward(show.seatAngle(r.seat, goal.wants)), seat = at(goal.rider), before = row[row.indexOf(goal.rider) - 1]
    return show.dir * (before ? (at(before) + seat) / 2 : Math.max(FIRST_DEG, seat > -20 ? seat - 40 : seat - 20))
  }
  /** The ghost hand does it itself: takes the dough and shapes it. The child can take over at any moment. */
  async demonstrate(): Promise<void> {
    const { show } = this, { g, wheel } = show, first = this.running || wheel.hold ? null : this.path()?.[0]
    if (!first) return
    const run = (this.running = g.clock.now + 0.001), alive = () => this.running === run
    const h = (this.hand ??= g.add(hand(), { layer: 'front', inert: true, alpha: 0 }))
    h.at(first.x + 40, first.y + 80); h.scale = 1.12
    void h.to({ alpha: 0.95 }, { d: 0.2 })
    await h.to(first, { d: 0.4, ease: 'inOut' })
    // The wheel has gone on: what is best now?
    const now = alive() && !wheel.hold ? this.path() : null
    if (!now) return this.stop()
    const [a, b] = now, t = { n: 0 }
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
