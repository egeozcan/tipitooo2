import type { Game } from '../../kit'
import { KINDS, RASCALS, VEGETABLES, isRascal, type Kind, type Rascal } from './ingredient-art'

/** What is remembered from visit to visit. */
export interface Memory {
  /** Soups finished with a lid, ever. */
  sessions: number
  /** 1…5: how mixed up and how blank the recipe of round 3 is. */
  level: number
  /** The rascal that opened the last session. */
  rascal: Rascal | null
  /** The recipe of the last puzzle, so that it does not come twice running. */
  puzzle: string
  /** The child's own soups, oldest first. */
  pots: Kind[][]
}
const TOP_LEVEL = 5, POTS = 12
const key = (r: readonly Kind[]): string => r.join()
const valid = (r: unknown): r is Kind[] => Array.isArray(r) && r.length >= 3 && r.length <= 5 && r.every(k => KINDS.includes(k))

export function loadMemory(g: Game): Memory {
  return {
    sessions: g.load<number>('sessions', 0), level: Math.max(1, Math.min(TOP_LEVEL, g.load<number>('level', 1))),
    rascal: g.load<Rascal | null>('rascal', null), puzzle: g.load<string>('puzzle', ''), pots: g.load<unknown[]>('pots', []).filter(valid),
  }
}
export function keepPot(g: Game, m: Memory, recipe: Kind[]): void {
  m.pots = [...m.pots, recipe].slice(-POTS); m.sessions++
  g.save('pots', m.pots); g.save('sessions', m.sessions)
}
export function setLevel(g: Game, m: Memory, by: number): void { m.level = Math.max(1, Math.min(TOP_LEVEL, m.level + by)); g.save('level', m.level) }

/** Rounds 1 and 2: who is in the pot, in order. The last one is always a vegetable. */
export function deal(g: Game, m: Memory, rascals: 1 | 2): Kind[] {
  const first = m.sessions === 0
  if (rascals === 1) {
    const r = first ? 'trumpet' : g.rnd.pick(RASCALS.filter(k => k !== m.rascal))
    m.rascal = r; g.save('rascal', r)
    return first ? [r, 'carrot', 'tomato'] : [r, ...g.rnd.sample(VEGETABLES, 2)]
  }
  const two = first ? (['top', 'ice'] as const) : g.rnd.sample(RASCALS.filter(k => k !== m.rascal), 2), veg = g.rnd.sample(VEGETABLES, 2)
  return [...g.rnd.shuffle([two[0], two[1], veg[0]]), veg[1]]
}

export interface Puzzle {
  /** The recipe on the line. */
  target: Kind[]
  /** The order it is cooked in at the start. */
  start: Kind[]
  /** Kerchiefs without a picture. */
  blank: boolean[]
  /** One of the child's own pots shows how it goes. */
  baby: boolean
}
export function puzzle(g: Game, m: Memory): Puzzle {
  const { level } = m, first = m.sessions === 0
  let target: Kind[], baby = false
  // A child who always closes the lid at three still gets a real puzzle on the higher levels.
  const own = m.pots.filter(r => key(r) !== m.puzzle), long = own.filter(r => r.length >= 4), from = level >= 4 ? long : own
  if (first) target = ['carrot', 'trumpet', 'balloon']
  else if (from.length) { target = g.rnd.pick(from); baby = true }
  else if (level >= 4) { target = g.rnd.sample(KINDS, g.rnd.int(4, 5)); baby = true }
  else target = mixed(g, 3)
  m.puzzle = key(target); g.save('puzzle', m.puzzle)
  const n = target.length, blanks = baby ? [0, 0, 2, 3, n][level - 1] : 0, hidden = g.rnd.sample(target.map((_, i) => i), Math.min(n, blanks))
  return { target, start: disorder(g, target, level), blank: target.map((_, i) => hidden.includes(i)), baby }
}
/** Three that go together: vegetables and at least one rascal. */
function mixed(g: Game, n: number): Kind[] { for (;;) { const r = g.rnd.sample(KINDS, n); if (r.some(isRascal) && !r.every(isRascal)) return r } }
function disorder(g: Game, target: Kind[], level: number): Kind[] {
  const start = [...target]
  if (level <= 2) {
    const at = g.rnd.sample(start.map((_, i) => i), level === 1 ? 2 : 3)
    at.forEach((from, i) => { start[at[(i + 1) % at.length]] = target[from] })
    return start
  }
  for (;;) { const s = g.rnd.shuffle(target); if (key(s) !== key(target)) return s }
}

/** Which rounds this session has. Later sessions skip the single rascal; a second puzzle comes only for those who are quick at it. */
export type RoundKind = 'one' | 'two' | 'recipe' | 'invent'
export const plan = (m: Memory): RoundKind[] => (m.sessions < 3 ? ['one', 'two', 'recipe', 'invent'] : m.level >= 3 ? ['two', 'recipe', 'recipe', 'invent'] : ['two', 'recipe', 'invent'])
