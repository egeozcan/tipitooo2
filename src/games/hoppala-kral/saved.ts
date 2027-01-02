import type { Game } from '../../kit'
import { ARCHES, CROWN_PAIRS, CROWN_SINGLES, FIRST_CROWN, PAIRS, STAIRS, STEPPED, type Plan } from './rules'

export type Dish = 'teapot' | 'egg' | 'simit' | 'cloth'
export const DISHES: readonly Dish[] = ['teapot', 'egg', 'simit', 'cloth']
/** What stays on this device. */
export interface Saved {
  /** Sessions that came as far as the first crash of the breakfast. */
  sessions: number
  /** An arch was passed without the help of the turning frame. */
  arch: boolean
  /** A crown was fetched. */
  crown: boolean
  /** Something was moved through the air at breakfast. */
  moved: boolean
  /** Who wore what after the last crash: king, guard, table, throne. */
  muddle: Dish[] | null
}
export const load = (g: Game): Saved => ({ sessions: 0, arch: false, crown: false, moved: false, muddle: null, ...g.load<Partial<Saved>>('saved', {}) })
export const store = (g: Game, s: Saved): void => g.save('saved', s)

/** The four rooms of a session. Each session adds one small idea. */
export function rooms(g: Game, saved: Saved): Plan[] {
  const { rnd } = g, nr = saved.sessions + 1, hall: Plan = {}, one = rnd.pick([...ARCHES, ...STEPPED])
  if (nr === 1) return [hall, { arch: { gap: 1, high: false } }, { step: { gap: 2, rise: 1 } }, { arch: { gap: 1, high: false }, step: { gap: 3, rise: 1 } }]
  if (nr === 2) return [hall, rnd.pick([...ARCHES.filter(p => p.arch!.high), ...STEPPED.filter(p => p.step!.rise === 2)]), STAIRS, rnd.pick(PAIRS.filter(p => !p.arch!.high && p.step!.rise === 1 && p.step!.gap < p.arch!.gap))]
  if (nr === 3 || !saved.arch) return [hall, one, ...rnd.sample(PAIRS, 2)]
  return [hall, saved.crown ? rnd.pick(CROWN_SINGLES) : FIRST_CROWN, nr % 2 ? rnd.pick(PAIRS) : STAIRS, rnd.pick(CROWN_PAIRS)]
}
