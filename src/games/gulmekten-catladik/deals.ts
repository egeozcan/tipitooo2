import type { Rnd } from '../../kit'
import type { Placed } from './board'
import { TOUCHING } from './layout'
import type { Kind } from './nut-art'
import { allContent, dealKey, Solver, WAITING, type Mode } from './rules'

export interface Deal { nuts: Placed[]; solver: Solver }

/**
 * Trays a child can get, by step. Counted on the real rules (trading on a full tray included, half-turns and twins
 * left out, at least one nut waiting), step 1 holds 253 deals of two drops, step 2 561 of three, step 3 952 with all
 * six hollows taken, where some nut has to trade or move, and now and then one of the 37 that take four drops.
 */
const CASTS: Record<number, Kind[][]> = {
  1: [['ceviz', 'ceviz', 'leblebi', 'leblebi'], ['ceviz', 'badem', 'fistik', 'leblebi']],
  2: [['ceviz', 'ceviz', 'badem', 'fistik', 'leblebi'], ['ceviz', 'badem', 'kestane', 'findik', 'leblebi']],
  3: [['ceviz', 'ceviz', 'badem', 'kestane', 'findik', 'leblebi']],
}
const LAST: Record<number, Kind[]> = {
  1: ['ceviz', 'fistik', 'kestane', 'findik', 'leblebi'], 2: ['ceviz', 'badem', 'kestane', 'findik', 'leblebi'], 3: ['ceviz', 'ceviz', 'badem', 'kestane', 'findik', 'leblebi'],
}

/**
 * At night a full tray with two Badem wins whoever sits where, so the later steps have only one of her. Of all ways to
 * seat the two waiting nuts 58, 48 and 36 % win; and from step 3 Kestane wants her Fındık before she can sleep.
 */
const BEDTIME: Record<number, Kind[]> = {
  1: ['leblebi', 'fistik', 'badem', 'badem'], 2: ['leblebi', 'leblebi', 'fistik', 'fistik', 'badem'], 3: ['leblebi', 'leblebi', 'kestane', 'findik', 'badem'],
}

/** Draws deals at random until one is exactly as long as wanted, can go wrong and was not among the last twelve. */
export class Dealer {
  /** `looks`: the pistachios who may come, each of them at most once on a tray. */
  constructor(private rnd: Rnd, private looks: readonly number[], readonly recent: string[]) {}

  private draw(cast: Kind[], mode: Mode, drops: number, waiting: number[], cone = -1): Deal | null {
    const solver = new Solver(cast, mode, cone), others = cast.map((_, i) => i).filter(i => i !== cone)
    for (let i = 0; i < 4000; i++) {
      const wait = this.rnd.sample(others, this.rnd.pick(waiting)), hollows = this.rnd.shuffle([0, 1, 2, 3, 4, 5])
      const at = cast.map((_, k) => (k === cone || wait.includes(k) ? WAITING : hollows.pop()!))
      if (solver.left(at) !== drops || this.foolproof(solver, at)) continue
      const key = `${mode}${cone}:${dealKey(cast, at)}`
      if (this.recent.includes(key) && i < 3000) continue
      this.recent.push(key)
      if (this.recent.length > 12) this.recent.shift()
      return { nuts: this.seat(cast, at, cone), solver }
    }
    return null
  }
  /** Would every way of seating those who wait win? Then there is nothing to think about. */
  private foolproof(solver: Solver, at: number[]): boolean {
    const i = at.findIndex((h, k) => h === WAITING && k !== solver.last)
    return i < 0 ? solver.left(at) === 0 : [0, 1, 2, 3, 4, 5].every(h => at.includes(h) || this.foolproof(solver, at.map((p, k) => (k === i ? h : p))))
  }
  private seat(cast: Kind[], at: number[], cone: number): Placed[] {
    let slot = 0
    const looks = this.rnd.shuffle(this.looks)
    // Leblebi's cone stands in the middle, the two others left and right of it.
    return cast.map((kind, i) => ({
      kind, seat: at[i], ...(kind === 'fistik' && { look: looks.pop() }), ...(i === cone && { cone: true, slot: 1 }),
      ...(cone >= 0 && i !== cone && at[i] === WAITING && { slot: 2 * slot++ }),
    }))
  }
  /** A random seating. The first one a child meets has the cast of round 2, and there is always somebody waiting. */
  dealt(step: number, first: boolean): Deal {
    if (step === 3 && this.rnd.chance(0.25)) { const four = this.draw(CASTS[3][0], 'day', 4, [2]); if (four) return four }
    return this.draw(first ? CASTS[1][0] : this.rnd.pick(CASTS[step]), 'day', step === 1 ? 2 : 3, [1, 2])!
  }
  bedtime(step: number): Deal {
    return this.draw(BEDTIME[step], 'night', 2, step === 1 ? [1, 2] : [2])!
  }
  leblebiLast(step: number): Deal { return this.draw(LAST[step], 'day', step === 3 ? 3 : 2, [2], LAST[step].length - 1)! }
  /** Three shut ones side by side and one free laugh: from step 2 a walnut among them leaves only one good hollow. */
  chain(step: number, looks: [number, number, number]): Deal {
    const cast: Kind[] = ['fistik', 'fistik', step > 1 ? 'ceviz' : 'fistik', 'leblebi'], solver = new Solver(cast, 'day')
    for (;;) {
      const [a, b, c] = this.rnd.sample([0, 1, 2, 3, 4, 5], 3), joined = [a, b, c].filter(h => [a, b, c].some(k => TOUCHING[h].includes(k))).length === 3
      if (!joined) continue
      const wins = [0, 1, 2, 3, 4, 5].filter(h => ![a, b, c].includes(h) && allContent(cast, [a, b, c, h], 'day')).length
      if (step > 1 ? wins !== 1 : wins < 1) continue
      const nuts: Placed[] = [a, b, c].map((seat, i) => ({ kind: cast[i], look: looks[i], seat, guest: i === 0 }))
      return { nuts: [...nuts, { kind: 'leblebi', seat: WAITING }], solver }
    }
  }
}
