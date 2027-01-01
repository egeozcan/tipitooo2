import type { Rnd } from '../../kit'

/** The rule of the game, without any pictures: hooks are read from top to bottom, and every sheet sees a state. */
export type Pose = 'star' | 'ball' | 'pencil' | 'teapot'
/** What can hang on a hook. A Takla turns the diver over and leaves the pose alone. */
export type Pic = Pose | 'takla'
export type Hook = Pic | null
export interface State { pose: Pose; flip: boolean }
/** What a sheet asks for. `null` is a blank sheet: everything goes through it. */
export type Hole = State | null

/** Every diver jumps off as an upright pencil. */
export const START: State = { pose: 'pencil', flip: false }
export const PICS: readonly Pic[] = ['star', 'ball', 'pencil', 'teapot', 'takla']

export const next = (s: State, hook: Hook): State =>
  hook === null ? s : hook === 'takla' ? { pose: s.pose, flip: !s.flip } : { pose: hook, flip: s.flip }
export function simulate(hooks: readonly Hook[]): State[] {
  let s = START
  return hooks.map(h => (s = next(s, h)))
}
/** A ball looks the same either way up. */
export const same = (a: State, b: State): boolean => a.pose === b.pose && (a.flip === b.flip || a.pose === 'ball')
export const fits = (s: State, hole: Hole): boolean => !hole || same(s, hole)
const solved = (hooks: readonly Hook[], holes: readonly Hole[]): boolean => simulate(hooks).every((s, i) => fits(s, holes[i]))

export interface Puzzle {
  step: number
  holes: Hole[]
  /** What hangs already. */
  hung: Hook[]
  /** Pictures in the rack. `endless`: taking one leaves another. */
  rack: Pic[]
  endless: boolean
}

function plans(rows: number, from: readonly Hook[]): Hook[][] {
  return rows === 0 ? [[]] : plans(rows - 1, from).flatMap(p => from.map(h => [...p, h]))
}
const count = (hooks: readonly Hook[], what: (h: Hook) => boolean) => hooks.filter(what).length
/** A bare hook with a picture somewhere below it: the hook that has to stay bare. */
const gapAbovePicture = (hooks: readonly Hook[]) => hooks.some((h, i) => h === null && hooks.slice(i + 1).some(x => x !== null))
/** No picture is wasted: each one changes her pose. */
const everyPictureCounts = (hooks: readonly Hook[]): boolean => {
  let s = START
  return hooks.every(h => { const n = next(s, h), ok = h === null || h === 'takla' || n.pose !== s.pose; s = n; return ok })
}
// A ball turned over is still a ball, so puzzles with a Takla do without it.
const HARD: readonly Hook[] = ['star', 'pencil', 'teapot', 'takla', null]
let everything: Hook[][] | null = null
let ahead: { hooks: Hook[]; blank: number }[] | null = null

/** Step 8: four sheets, one or two bare hooks, one or two somersaults. */
const everythingPlans = (): Hook[][] => (everything ??= plans(4, HARD).filter(p => {
  const bare = count(p, h => h === null), turns = count(p, h => h === 'takla')
  return bare >= 1 && bare <= 2 && turns >= 1 && turns <= 2 && gapAbovePicture(p) && everyPictureCounts(p)
}))
/** Step 10: between the sheet above the blank and the one below, both the pose and the way up change. One hook can't do that. */
const aheadPlans = (): { hooks: Hook[]; blank: number }[] => (ahead ??= plans(4, HARD).flatMap(p => {
  const bare = count(p, h => h === null)
  if (bare > 1 || (bare && !gapAbovePicture(p)) || !everyPictureCounts(p)) return []
  const s = [START, ...simulate(p)]
  return [0, 1, 2].filter(b => s[b].pose !== s[b + 2].pose && s[b].flip !== s[b + 2].flip).map(blank => ({ hooks: p, blank }))
}))

export const LAST_STEP = 10
const PAPER: readonly Pose[] = ['star', 'ball', 'pencil', 'teapot']
const upright = (...poses: Pose[]): State[] => poses.map(pose => ({ pose, flip: false }))

/** `seenAhead`: how many look-ahead puzzles there have been. From the third on the rack no longer gives the answer away. */
export function makePuzzle(step: number, rnd: Rnd, seenAhead = 0): Puzzle {
  const two = (from: readonly Pose[], firstNot?: Pose): [Pose, Pose] => {
    const a = rnd.pick(from.filter(p => p !== firstNot))
    return [a, rnd.pick(from.filter(p => p !== a))]
  }
  const make = (holes: Hole[], rack: Pic[], endless: boolean, hung?: Hook[]): Puzzle => ({ step, holes, rack, endless, hung: hung ?? holes.map(() => null) })
  const exact = (hooks: Hook[], holes: Hole[] = simulate(hooks)) => make(holes, rnd.shuffle(hooks.filter(h => h !== null)), false)
  switch (step) {
    case 1: return make(upright('star'), ['star', 'ball'], true)
    case 2: return make(upright(...two(['star', 'ball', 'pencil'], 'pencil')), ['star', 'ball', 'pencil'], true)
    case 3: {
      const first = rnd.pick(['star', 'ball', 'teapot'] as const)
      return make(upright(first, ...rnd.sample(PAPER.filter(p => p !== first), 2)), ['star', 'ball', 'pencil', 'teapot'], true)
    }
    case 4: return make(simulate(['teapot', 'takla']), ['teapot', 'pencil', 'takla'], true, ['teapot', null])
    case 5: { const [a, b] = two(PAPER, 'pencil'); return exact([a, b, null]) }
    case 6: { const [a, b] = two(['star', 'teapot', 'pencil'], 'pencil'); return make(simulate([a, 'takla', b]), ['star', 'teapot', 'pencil', 'takla'], true) }
    case 7: {
      if (rnd.chance(0.5)) { const [a, b] = two(PAPER, 'pencil'); return exact([a, null, b]) }
      const [a, b] = rnd.sample(['star', 'ball', 'teapot'] as const, 2)
      return exact([null, a, b])
    }
    case 8: return exact(rnd.pick(everythingPlans()))
    case 9: {
      for (;;) {
        const hooks = rnd.pick(everythingPlans()), holes = simulate(hooks), [a, b] = rnd.sample([0, 1, 2, 3], 2), hung = [...hooks]
        ;[hung[a], hung[b]] = [hung[b], hung[a]]
        if (!solved(hung, holes)) return make(holes, [], false, hung)
      }
    }
    default: {
      const { hooks, blank } = rnd.pick(aheadPlans()), holes: Hole[] = simulate(hooks)
      holes[blank] = null
      return seenAhead < 2 ? exact(hooks, holes) : make(holes, ['star', 'teapot', 'pencil', 'takla'], true)
    }
  }
}

/** The child's own sheets as a puzzle: the holes of an earlier show, its pictures back in the rack. */
export const ownPuzzle = (hooks: Hook[], rnd: Rnd): Puzzle =>
  ({ step: 0, holes: simulate(hooks), hung: hooks.map(() => null), rack: rnd.shuffle(hooks.filter(h => h !== null)), endless: false })
/** Is a show plan worth solving again? Bare sheets leave nothing to hang, and a turned ball looks like any other. */
export function worthKeeping(hooks: readonly Hook[]): boolean {
  return new Set(hooks.filter(h => h !== null)).size >= 2 && !simulate(hooks).some(s => s.pose === 'ball' && s.flip) && !fitsBare(hooks)
}
const fitsBare = (hooks: readonly Hook[]) => solved(hooks.map(() => null), simulate(hooks))
/** Somersaults are taught in step 4, bare hooks in step 5. */
export const isPlain = (hooks: readonly Hook[]): boolean => hooks.every(h => h !== null && h !== 'takla')

export interface Help {
  /** Where the needed picture is now: in the rack, or on another hook. */
  from: 'rack' | number
  pic: Pic
  /** Where it belongs. `rack`: this hook has to be bare. */
  to: 'rack' | number
}
/** The next correction, and the whole plan it leads to. */
export interface Way extends Help { goal: readonly Hook[] }
/**
 * The next correction on the way to the fitting plan that is closest to what hangs: the topmost hook that differs.
 * `all`: every picture there is, hung or not (only matters when they are not endless).
 */
export function needed(hooks: readonly Hook[], holes: readonly Hole[], rack: readonly Pic[], endless: boolean): Way | null {
  const stock = [...rack, ...hooks.filter(h => h !== null)], kinds: Hook[] = [...new Set<Hook>([...stock, null])]
  const enough = (p: readonly Hook[]) => endless || PICS.every(k => count(p, h => h === k) <= count(stock, h => h === k))
  // Without a rack every picture has to find a hook.
  const placed = (p: readonly Hook[]) => endless || rack.length > 0 || count(p, h => h !== null) === stock.length
  let best: Hook[] | null = null, least = Infinity
  for (const p of plans(holes.length, kinds)) {
    if (!enough(p) || !solved(p, holes)) continue
    const d = count(p.map((h, i) => (h === hooks[i] ? null : 'takla')), h => h !== null) + (placed(p) ? 0 : 0.5)
    if (d < least) { least = d; best = p }
  }
  if (!best || least < 1) return null
  const goal = best, i = goal.findIndex((h, k) => h !== hooks[k]), pic = goal[i]
  const strayAt = (kind: Pic) => hooks.findIndex((h, k) => h === kind && goal[k] !== kind)
  if (pic !== null) return { from: endless || rack.includes(pic) ? 'rack' : strayAt(pic), pic, to: i, goal }
  const away = hooks[i] as Pic, k = goal.findIndex((h, n) => h === away && hooks[n] !== away)
  return { from: i, pic: away, to: k >= 0 ? k : 'rack', goal }
}
