import type { Game } from '../../kit'
import type { Cone } from './cone'
import { clamp, dist } from './paths'
import type { Person } from './person'
import type { Steer } from './steer'

const NEAR = 90, GONE = 118
const SLOWEST = 0.7, QUICKEST = 0.4
/** On the way over the tip of the nose ribbon a mouth opens within this distance along the ribbon. */
const TIP = 95
/** Even on the ribbon, nobody can resist a cone that rests on the own nose for this long. */
const TOO_LONG = 2.2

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
  private t = 0
  private calmUntil = 0
  private readonly haps = new Map<Person, number>()

  constructor(private readonly g: Game, private readonly cone: Cone, private readonly steer: Steer,
    private readonly o: { hungry: () => readonly Person[]; hap: (p: Person) => void; eaten: (p: Person) => void }) {
    g.tick(dt => this.step(dt))
  }
  private bite(p: Person): number { return Math.max(QUICKEST, SLOWEST - 0.1 * (this.haps.get(p) ?? 0)) }

  private step(dt: number): void {
    const { cone, steer, who } = this
    if (!steer.live || !cone.visible) { this.who = null; return }
    const scoop = cone.scoop, away = (p: Person) => dist(scoop, { x: p.headAt.x, y: p.headAt.y + 12 * p.scale }), safe = steer.ribbon && (steer.on || steer.returning)
    if (this.passTips(dt, away)) return
    if (safe && who) { this.who = null; who.chase() }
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
      this.tempted.chase(); this.tempted = null
    } else if (pulled > 20) {
      this.tempted = this.o.hungry().find(p => !p.busy && away(p) < NEAR) ?? null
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
    this.haps.delete(p)
    this.o.eaten(p)
  }
  /** True once a cone has rested on a nose for too long. */
  private passTips(dt: number, away: (p: Person) => number): boolean {
    const { steer } = this
    for (const tip of this.tips) {
      const d = Math.abs(steer.progress - tip.s), near = steer.on && d < TIP
      if (near) {
        tip.who.gape(0.3 + 0.7 * (1 - d / TIP))
        tip.rest = away(tip.who) < NEAR && this.cone.still > 0 ? tip.rest + dt : 0
        if (tip.rest > TOO_LONG) { tip.near = false; tip.rest = 0; this.swallow(tip.who); return true }
      } else if (tip.near) this.snap(tip.who)
      tip.near = near
    }
    return false
  }
}
