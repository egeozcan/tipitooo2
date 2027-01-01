import type { Rnd } from '../../kit'
import { type End, fromOuter, type Half, LEN, vehicle, type VehicleId } from './vehicles'

// Everything the puzzles know about mirrors. `k` is the share of the vehicle that is left of the fold.
export const KMIN = 0.27
export const KMAX = 1
export const VEHICLES: readonly VehicleId[] = ['lorry', 'fire', 'tractor']
const ENDS: readonly End[] = ['nose', 'tail']
export const HALVES: readonly Half[] = VEHICLES.flatMap(id => ENDS.map(end => ({ id, end })))
export const sameHalf = (a: Half | null, b: Half | null): boolean => !!a && !!b && a.id === b.id && a.end === b.end

export type TroubleId = 'door' | 'cats' | 'nap' | 'gap'
/** `n` = how many cats, `k` = the length that fits the gap. Always listed in the order door, cats, nap, gap. */
export interface Trouble { id: TroubleId; n?: 1 | 2; k?: number }
export interface Puzzle { troubles: Trouble[]; start: Half & { k: number }; sheet: boolean }

/** How many Rüstems or ladders the finished vehicle has: none, one on the fold, or two. */
export function count(h: Half, kind: 'driver' | 'ladder', k: number): 0 | 1 | 2 {
  const part = vehicle(h.id).parts.find(p => p.kind === kind)
  if (!part) return 0
  const d = k * LEN - fromOuter(part, h.end)
  return Math.abs(d) <= part.half ? 1 : d > 0 ? 2 : 0
}
/** `slack` is how far off a length may be and still be squeezed into the gap. */
export function suits(t: Trouble, h: Half, k: number, slack: number): boolean {
  switch (t.id) {
    case 'door': return count(h, 'ladder', k) === 0
    case 'cats': return count(h, 'ladder', k) === t.n
    case 'nap': return count(h, 'driver', k) === 0
    case 'gap': return Math.abs(k - t.k!) <= slack
  }
}
export const solves = (h: Half, k: number, ts: readonly Trouble[], slack: number): boolean => ts.every(t => suits(t, h, k, slack))

const STEPS = Array.from({ length: 74 }, (_, i) => +(KMIN + i * 0.01).toFixed(2))
/** The safest length at which this half solves everything, as near as possible to `from`. Null if there is none. */
export function can(h: Half, ts: readonly Trouble[], slack: number, from = 0.6): number | null {
  const ok = STEPS.map(k => solves(h, k, ts, slack))
  let best: number | null = null, score = -Infinity
  STEPS.forEach((k, i) => {
    if (!ok[i]) return
    let room = 0
    while (room < 6 && (ok[i - room - 1] ?? i - room - 1 < 0) && (ok[i + room + 1] ?? i + room + 1 >= STEPS.length)) room++
    const s = room * 10 - Math.abs(k - from)
    if (s > score) { score = s; best = k }
  })
  return best
}

// ---------------------------------------------------------------- the rounds

const nose = (id: VehicleId, k: number) => ({ id, end: 'nose' as End, k })
/** The first five rounds: each one defeats the trick that solved the last. */
const FIXED: Puzzle[] = [
  { troubles: [{ id: 'door' }], start: nose('fire', 0.85), sheet: false },
  { troubles: [{ id: 'gap', k: 0.85 }], start: nose('tractor', 0.4), sheet: false },
  { troubles: [{ id: 'nap' }], start: nose('lorry', 0.6), sheet: false },
  { troubles: [{ id: 'cats', n: 2 }], start: nose('lorry', 0.85), sheet: false },
  { troubles: [{ id: 'cats', n: 1 }], start: nose('fire', 0.85), sheet: false },
]
type Kind = 'door' | 'nap' | 'cat' | 'cats' | 'gap'
const SINGLE: Kind[][] = [['nap'], ['cats'], ['cat']]
const PAIRS: Kind[][] = [['nap', 'door'], ['nap', 'cat'], ['nap', 'cats'], ['nap', 'gap'], ['cat', 'gap'], ['cats', 'gap']]
const TRIPLES: Kind[][] = [...PAIRS, ['nap', 'cat', 'gap'], ['nap', 'cats', 'gap']]
const ORDER: TroubleId[] = ['door', 'cats', 'nap', 'gap']
/** Wider gaps would hide their far car behind the bell. */
const WIDEST = 0.9

const trouble = (k: Kind): Trouble => (k === 'cat' ? { id: 'cats', n: 1 } : k === 'cats' ? { id: 'cats', n: 2 } : { id: k })
/** A length at which a child's finger has room: no Rüstem and no ladder comes or goes within 0.05. */
const roomy = (h: Half, k: number): boolean =>
  (['driver', 'ladder'] as const).every(p => [-0.05, 0.05].every(d => k + d < KMIN || k + d > KMAX || count(h, p, k + d) === count(h, p, k)))

export interface Memory { lastSet: string; lastWin: Half | null }
/** Draws a puzzle that the half that won last cannot solve, and lets it arrive on another half that cannot either, at a length that suits nobody. */
export function drawPuzzle(rnd: Rnd, level: number, seen: Memory, slack: number, sheet: boolean): Puzzle & { set: string } {
  const sets = rnd.shuffle((level < 6 ? SINGLE : level === 6 ? PAIRS : TRIPLES).filter(s => s.join() !== seen.lastSet))
  // "Nap and door" always has the same answer, and it is one of the few left after the commonest win: keep it rarer.
  if (sets[0].includes('door') && rnd.chance(0.3)) sets.push(sets.shift()!)
  for (const kinds of sets) {
    const rest = kinds.filter(k => k !== 'gap').map(trouble), gap = kinds.includes('gap')
    const answers = HALVES.map(h => ({ h, ks: STEPS.filter(k => (!gap || k <= WIDEST) && solves(h, k, rest, slack) && roomy(h, k)) })).filter(a => a.ks.length)
    for (let i = 0; i < 40; i++) {
      const a = rnd.pick(answers), k = rnd.pick(a.ks)
      const troubles = [...rest, ...(gap ? [{ id: 'gap' as const, k }] : [])].sort((x, y) => ORDER.indexOf(x.id) - ORDER.indexOf(y.id))
      if (level >= 6 && seen.lastWin && can(seen.lastWin, troubles, slack) != null) continue
      const arrivals = HALVES.filter(h => can(h, troubles, slack) == null)
      if (!arrivals.length) continue
      // At a length that suits no half at all, tyres and crank alone never do it: the mirror has to move.
      const open = STEPS.filter(x => x > 0.3), awkward = open.filter(x => !HALVES.some(h => solves(h, x, troubles, slack + 0.04)))
      return { troubles, start: { ...rnd.pick(arrivals), k: rnd.pick(awkward.length ? awkward : open) }, sheet, set: kinds.join() }
    }
  }
  return { ...FIXED[4], set: 'cat' }
}
/** Levels 1 to 5 are fixed the first time; a child who comes back down to them gets one of their troubles drawn afresh. */
export function nextPuzzle(rnd: Rnd, level: number, top: number, seen: Memory, slack: number, sheet: boolean): Puzzle & { set: string } {
  if (level <= 5 && top <= 5) return { ...FIXED[level - 1], set: `level${level}` }
  return drawPuzzle(rnd, level, seen, slack, sheet)
}
