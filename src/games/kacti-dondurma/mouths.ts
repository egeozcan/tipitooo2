import type { Game, Pt } from '../../kit'
import { LIFT, type Cone } from './cone'
import { clamp, dist } from './paths'
import type { Person } from './person'
import type { Steer } from './steer'

const NEAR = 90, GONE = 118
const SLOWEST = 0.7, QUICKEST = 0.4
/** On the way over the tip of the nose ribbon a mouth opens within this distance along the ribbon. */
const TIP = 95
/** Even on the ribbon, nobody can resist a cone that rests on the own nose for this long; sooner if the child has let go of it there. */
const TOO_LONG = 2.2, LEFT_THERE = 1.1

/**
 * One mouth at a time goes for the cone. On the ribbon, also when it leans out of it, the cone is safe;
 * away from it a mouth needs a moment to bite, and whisking the cone away in that moment is the whole fun.
 */
export class Mouths {
  /** Noses that the current ribbon passes: they always end in a snap at air. */
  tips: { s: number; who: Person; near: boolean; rest: number }[] = []
  private who: Person | null = null
  /** Opens the mouth for a cone that is pulled towards it but still safe. */
  private tempted: Person | null = null
  /** … and has already been sure of it, out there beside the ribbon: this one will snap at air. */
  private teased = false
  private t = 0
  private calmUntil = 0
  private readonly haps = new Map<Person, number>()

  constructor(private readonly g: Game, private readonly cone: Cone, private readonly steer: Steer,
    private readonly o: { hungry: () => readonly Person[]; hap: (p: Person) => void; eaten: (p: Person) => void }) {
    g.tick(dt => this.step(dt))
  }
  private bite(p: Person): number { return Math.max(QUICKEST, SLOWEST - 0.1 * (this.haps.get(p) ?? 0)) }

  private away(p: Person, scoop: Pt, head: Pt = p.headAt): number { return dist(scoop, { x: head.x, y: head.y + 12 * p.scale }) }
  /** The child has let go of the cone at `to`, away from the ribbon. In front of a face that means: here, it's for you. */
  offer(to: Pt): boolean {
    const scoop = { x: to.x, y: to.y - LIFT }, { who } = this
    // People are always a moment late: a quick child lets go in front of somebody who is still swaying back to his place.
    const reach = (p: Person) => Math.min(this.away(p, scoop), this.away(p, scoop, p)) - (p === who ? GONE - NEAR : 0)
    const [p] = [...this.o.hungry()].sort((a, b) => reach(a) - reach(b))
    if (!p || reach(p) > NEAR) return false
    this.swallow(p)
    return true
  }

  private step(dt: number): void {
    const { cone, steer, who } = this
    if (!steer.live || !cone.visible) { this.who = null; this.teased = false; return }
    const scoop = cone.scoop, away = (p: Person) => this.away(p, scoop), safe = steer.lost || (steer.ribbon && (steer.on || steer.returning))
    if (this.passTips(dt, away)) return
    if (safe && who) {
      this.who = null
      // Pulled back onto the ribbon from right in front of the mouth.
      if (steer.held) { this.tempted = who; this.teased = true } else who.chase()
    }
    this.tempt(safe ? steer.pulled : 0, away)
    if (safe) return
    const reddened = (p: Person) => Number(p.face.nose !== 'pale')
    // Pale noses come first.
    const [next] = this.g.clock.now < this.calmUntil ? [] : this.o.hungry().filter(p => p !== who && away(p) < NEAR && !p.busy).sort((a, b) => reddened(a) - reddened(b) || away(a) - away(b))
    if (who && !(next && reddened(next) < reddened(who))) {
      // A cone in motion is hard to bite: a slow finger gets past as well.
      this.t += dt * clamp(1.3 - cone.speed / 350, 0.15, 1)
      if (away(who) > GONE) return this.snap(who)
      who.gape(this.t / this.bite(who))
      if (this.t >= this.bite(who) || !steer.held) this.swallow(who)
      return
    }
    who?.chase()
    if (next) { this.who = next; this.t = 0; next.gape(0); if (!steer.held) this.swallow(next) }
  }
  private tempt(pulled: number, away: (p: Person) => number): void {
    if (this.tempted) {
      if (pulled > 8 && away(this.tempted) < GONE) return this.tempted.gape(pulled / 70)
      const p = this.tempted
      this.tempted = null
      if (this.teased) this.snap(p); else p.chase()
    } else if (pulled > 20) {
      this.tempted = this.o.hungry().find(p => !p.busy && away(p) < NEAR) ?? null; this.teased = false
    }
  }
  private snap(p: Person): void {
    this.who = null
    this.haps.set(p, (this.haps.get(p) ?? 0) + 1)
    this.calmUntil = this.g.clock.now + 0.35
    this.o.hap(p)
  }
  private swallow(p: Person): void {
    this.who = null
    if (this.tempted === p) this.tempted = null
    for (const tip of this.tips) { tip.near = false; tip.rest = 0 }
    this.haps.delete(p)
    this.o.eaten(p)
  }
  /** True once a cone has rested on a nose for too long. */
  private passTips(dt: number, away: (p: Person) => number): boolean {
    const { steer } = this
    for (const tip of this.tips) {
      const d = Math.abs(steer.progress - tip.s), near = steer.on && d < TIP
      if (near) {
        tip.who.gape(0.3 + 0.7 * (1 - d / TIP), true)
        tip.rest = away(tip.who) < NEAR && this.cone.still > 0 ? tip.rest + dt : 0
        if (tip.rest > (steer.held ? TOO_LONG : LEFT_THERE)) { this.swallow(tip.who); return true }
      } else if (tip.near) this.snap(tip.who)
      tip.near = near
    }
    return false
  }
}
