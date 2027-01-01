import type { Rnd } from '../../kit'
import { L } from './lines'
import { OLD, WET } from './layout'
import type { Kind, Load } from './objects'

/** What repeats on a road. `null` is a hop: nothing is printed there but a dome. */
export type Unit = readonly (Kind | null)[]
export interface Task { step: number; slots: number; unit: Unit; /** First time this child meets the step. */ fresh: boolean; tray: Kind[] }

const mod = (a: number, n: number) => ((a % n) + n) % n
/** What belongs on a cell, counted from the first old print. */
export const unitAt = (unit: Unit, i: number): Kind | null => unit[mod(i, unit.length)]
/** What belongs on wet cell 0 … 5. */
export const expected = (unit: Unit, cell: number): Kind | null => unitAt(unit, OLD + cell)

// ------------------------------------------------------------------ which patterns

const T: Kind = 'terlik', S: Kind = 'simit', B: Kind = 'balik', E: Kind = 'el'
const c = L.cocuk
/** Patterns the boy has a rhyme for. */
const CHANTS: [Unit, string][] = [
  [[T], c.A], [[T, S], c.AB], [[B, E], c.CD], [[T, T, S], c.AAB], [[S, S, B], c.BBC], [[B, E, E], c.CDD],
  [[T, S, B], c.ABC], [[E, B, T], c.DCA], [[T, null, T], c.A_A], [[S, null, B], c.B_C],
]
export const keyOf = (unit: Unit): string => unit.map(k => k ?? 'hop').join(' ')
export const chantFor = (unit: Unit): string => CHANTS.find(([u]) => keyOf(u) === keyOf(unit))?.[1] ?? L.tipi.joined

/** The shape of the patterns of each step, with letters for the objects and _ for a hop. */
const SHAPES: Record<number, string[]> = { 1: ['A'], 2: ['AB'], 3: ['AAB', 'ABB'], 4: ['ABC'], 5: ['A_B'], 6: ['AAB', 'ABB', 'ABC'] }
export const SLOTS: Record<number, number> = { 1: 3, 2: 2, 3: 3, 4: 3, 5: 3, 6: 2 }
const shapeOf = (u: Unit): string => { const seen: Kind[] = []; return u.map(k => { if (!k) return '_'; if (!seen.includes(k)) seen.push(k); return 'ABC'[seen.indexOf(k)] }).join('') }

/** A pattern for a step: never the one from last time, and with a rhyme while the child is new here. */
export function makeTask(step: number, o: { kinds: Kind[]; rhymed: boolean; fresh: boolean; last?: string; rnd: Rnd }): Task {
  let unit: Unit
  if (step === 1) unit = [T]
  else if (step === 5 && o.fresh) unit = [T, null, T]
  else {
    const shapes = step === 6 && o.fresh ? ['AAB'] : SHAPES[step]
    const draw = (): Unit => {
      if (o.rhymed) return o.rnd.pick(CHANTS.filter(([u]) => shapes.includes(shapeOf(u))))[0]
      const abc = o.rnd.sample(o.kinds, 3)
      return [...o.rnd.pick(shapes)].map(l => (l === '_' ? null : abc['ABC'.indexOf(l)]))
    }
    do unit = draw(); while (keyOf(unit) === o.last)
  }
  const used = [...new Set(unit.filter(k => k !== null))], others = o.rnd.shuffle(o.kinds.filter(k => !used.includes(k)))
  return { step, slots: SLOTS[step], unit, fresh: o.fresh, tray: o.rnd.shuffle([...used, ...others].slice(0, step < 4 ? 3 : 4)) }
}
/** Steps on each level, one level per session. From the fifth on: two of the middle steps, then the small drum. */
export const stepsFor = (level: number, rnd: Rnd): number[] =>
  level <= 4 ? [level, level + 1, level + 2] : [...rnd.sample([3, 4, 5], 2).sort(), 6]

// ------------------------------------------------------------------ the drum

/** Which object a drum prints on wet cell `cell` when slot `offset` prints the first one. */
const printed = (loads: (Load | null)[], offset: number, cell: number): Load | null => loads[mod(cell + offset, loads.length)]
/**
 * The best way to turn the drum before it starts: most slots right, then the longest correct run, then as little
 * turning as possible. So the child is never judged for the slot an object happens to sit in.
 */
export function bestOffset(unit: Unit, loads: (Load | null)[], now: number): number {
  const n = loads.length
  const score = (o: number) => {
    let hits = 0, run = 0
    for (let i = 0; i < n; i++) if (loads[mod(i + o, n)] === expected(unit, i)) hits += loads[mod(i + o, n)] ? 2 : 1
    while (run < WET && printed(loads, o, run) === expected(unit, run)) run++
    return hits * 100 + run * 10 + (mod(o, n) === mod(now, n) ? 1 : 0)
  }
  let best = now
  for (let i = 0; i < n; i++) if (score(i) > score(best)) best = i
  return best
}
/** How many cells from `from` on the drum prints right, at most to the end of the stretch. */
export function goodCells(unit: Unit, loads: (Load | null)[], offset: number, from: number): number {
  let i = from
  while (i < WET && printed(loads, offset, i) === expected(unit, i)) i++
  return i - from
}
/** An empty slot that needs an object, and the cell it prints next. */
export interface Need { slot: number; kind: Kind; cell: number }
/**
 * What the child should plug in next, if anything. With a drum as long as the pattern only empty slots count: a wrong
 * object is for the child to find out. With the small drum the slot that prints next has to be right.
 */
export function needOf(unit: Unit, loads: (Load | null)[], offset: number, from: number): Need | null {
  const n = loads.length, small = n < unit.length
  for (let i = from; i < Math.min(WET, from + (small ? 1 : n)); i++) {
    const slot = mod(i + offset, n), kind = expected(unit, i)
    if (kind && (loads[slot] === null || (small && loads[slot] !== kind))) return { slot, kind, cell: i }
  }
  return null
}
/** Slots whose object would misprint next. With the small drum only the very next one: the others will be swapped anyway. */
export function misfits(unit: Unit, loads: (Load | null)[], offset: number, from: number): number[] {
  const n = loads.length, out: number[] = []
  for (let i = from; i < from + (n < unit.length ? 1 : n); i++) { const slot = mod(i + offset, n); if (loads[slot] !== null && loads[slot] !== expected(unit, i)) out.push(slot) }
  return out
}
/** Could a drum have printed this stretch? Otherwise somebody has been swapping on the way. */
export const handMade = (marks: readonly (string | null)[]): boolean => marks.slice(0, 3).some((m, i) => m !== marks[i + 3])
