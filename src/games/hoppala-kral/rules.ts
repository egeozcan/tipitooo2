/** The rules of the corridor, without pictures: shared by the ride, the hints and the choice of rooms. */
export type Size = 0 | 1 | 2 | 3 | 4
export type Trouble = 'arch' | 'step' | 'crown'
export interface Plan {
  /** A board that hangs from the ceiling before stop `gap`. */
  arch?: { gap: number; high: boolean }
  /** 1 step, 2 double step, 3 stairs (always before stop 3, and they lead right to the door). */
  step?: { gap: number; rise: 1 | 2 | 3 }
  /** Stop on which the crown stands. */
  crown?: number
}
export interface State {
  pos: number
  misses: Record<Trouble, number>
  /** Stop on which the crown stands now; 0: nobody has to fetch it. */
  crown: number
}
export const DOOR = 4
/** The third miss at the same thing gets him through. */
export const ENOUGH = 3
export const start = (plan: Plan): State => ({ pos: 0, misses: { arch: 0, step: 0, crown: 0 }, crown: plan.crown ?? 0 })
const copy = (s: State): State => ({ ...s, misses: { ...s.misses } })

/** The thing that stands before a stop, if there is one. */
export const troubleAt = (plan: Plan, gap: number): 'arch' | 'step' | null => (plan.arch?.gap === gap ? 'arch' : plan.step?.gap === gap ? 'step' : null)
/** Does a hump of this size carry him past it, without help? */
export const passes = (plan: Plan, what: 'arch' | 'step', size: number): boolean =>
  what === 'arch' ? size <= (plan.arch!.high ? 2 : 1) : size > plan.step!.rise
export const isStairs = (plan: Plan): boolean => plan.step?.rise === 3

export interface Outcome { state: State; missed: Trouble[]; through: Trouble | null }
/** One ride from where he sits. */
export function ride(plan: Plan, before: State, size: number): Outcome {
  const s = copy(before), from = s.pos, goal = Math.min(DOOR, from + size), missed: Trouble[] = []
  let through: Trouble | null = null, over = false
  for (let gap = from + 1; gap <= goal; gap++) {
    const what = troubleAt(plan, gap)
    if (what && !passes(plan, what, size)) {
      missed.push(what)
      if (++s.misses[what] < ENOUGH) break
      through = what
      // The turning frame lets him out just behind it, and there his ride ends.
      if (what === 'arch') { s.pos = gap; break }
    }
    if (what === 'step' && isStairs(plan)) { s.pos = DOOR; break }
    s.pos = gap
    if (gap === s.crown && gap < goal) over = true
  }
  if (s.crown && s.pos === s.crown) { s.crown = 0; over = false }
  if (over) {
    missed.push('crown')
    if (++s.misses.crown < ENOUGH) s.pos = from
    else { s.crown = 0; through = 'crown' }
  }
  return { state: s, missed, through }
}
export const arrived = (s: State): boolean => s.pos === DOOR && !s.crown

const key = (s: State) => `${s.pos}${s.crown}${Math.min(3, s.misses.arch)}${Math.min(3, s.misses.step)}${Math.min(3, s.misses.crown)}`
export interface Way { sizes: Size[]; lifts: number; misses: number }
/**
 * All shortest ways to the door, by breadth-first search. A super wave takes two lifts and only matters for stairs;
 * otherwise merging does not count.
 */
export function shortestWays(plan: Plan, from: State): Way[] {
  const options: [Size, number][] = isStairs(plan) ? [[1, 1], [2, 1], [3, 1], [4, 2]] : [[1, 1], [2, 1], [3, 1]]
  const found: Way[] = [], seen = new Map<string, number>([[key(from), 0]])
  let front = [{ state: from, way: { sizes: [], lifts: 0, misses: 0 } as Way }]
  for (let lifts = 1; lifts <= 12 && !found.length; lifts++) {
    for (const n of [...front]) for (const [size, cost] of options) {
      if (n.way.lifts + cost !== lifts) continue
      const r = ride(plan, n.state, size), way = { sizes: [...n.way.sizes, size], lifts, misses: n.way.misses + r.missed.length }
      if (arrived(r.state)) { found.push(way); continue }
      const k = key(r.state)
      if ((seen.get(k) ?? 99) < lifts) continue
      seen.set(k, lifts); front.push({ state: r.state, way })
    }
    front = front.filter(n => n.way.lifts >= lifts - 1)
  }
  return found
}
/** The lift that starts a shortest way, if possible without a miss; of several, the biggest. */
export function rightLift(plan: Plan, s: State): Size {
  const ways = shortestWays(plan, s), clean = Math.min(...ways.map(w => w.misses))
  return Math.max(1, ...ways.filter(w => w.misses === clean).map(w => w.sizes[0])) as Size
}
export const liftsNeeded = (plan: Plan): number => shortestWays(plan, start(plan))[0]?.lifts ?? 3

// ------------------------------------------------------------------ all rooms there are

const GAPS = [1, 2, 3, 4]
const HANGING = [false, true], STEPS = [1, 2] as const
export const ARCHES: Plan[] = HANGING.flatMap(high => GAPS.map(gap => ({ arch: { gap, high } })))
export const STEPPED: Plan[] = STEPS.flatMap(rise => GAPS.map(gap => ({ step: { gap, rise } })))
export const STAIRS: Plan = { step: { gap: 3, rise: 3 } }
/** A low board goes with either step, a high one only with the double step: otherwise one size would do for both. */
export const PAIRS: Plan[] = HANGING.flatMap(high => GAPS.flatMap(a => GAPS.filter(b => b !== a).flatMap(b => (high ? [2] as const : STEPS).map(rise => ({ arch: { gap: a, high }, step: { gap: b, rise } })))))

/** How many rides the same size again and again would take. */
function stubborn(plan: Plan, size: Size): number {
  let s = start(plan), n = 0
  while (!arrived(s) && n < 20) { s = ride(plan, s, size).state; n++ }
  return n
}
/** Rooms worth a thought: two or three rides in at least two sizes, and no single size is as quick. */
const worthwhile = (plan: Plan): boolean => {
  const ways = shortestWays(plan, start(plan)), n = ways[0]?.lifts ?? 99
  return n >= 2 && n <= 3 && ways.every(w => new Set(w.sizes).size > 1) && ([1, 2, 3] as const).every(size => stubborn(plan, size) > n)
}
const crowned = (plans: Plan[]) => plans.flatMap(p => [1, 2, 3].map(crown => ({ ...p, crown }))).filter(worthwhile)
export const CROWN_SINGLES: Plan[] = crowned([...ARCHES, ...STEPPED])
export const CROWN_PAIRS: Plan[] = crowned(PAIRS)
/** The very first crown: small to it, big to the door, and nothing goes wrong on the way. */
export const FIRST_CROWN: Plan = { arch: { gap: 1, high: false }, crown: 1 }
