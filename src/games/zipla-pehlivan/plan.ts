import type { Rnd } from '../../kit'
import type { Who } from './body'
import type { Wish } from './rider'
import type { Shape } from './shapes'

export interface Seat { who: Who; wish?: Wish; need?: number }
/** Who sits where (left, centre, right) and wants what. */
export interface Round {
  seats: readonly [Seat | null, Seat | null, Seat | null]
  /** Dough shapes the child knows by the end of this round. */
  met: readonly Shape[]
  /** The wheel runs the other way, from right to left. */
  reversed?: boolean
  /** A bell comes right before a tray or the gull: one lump can serve both, if it is pushed down on the way. */
  crossing?: boolean
}
export const WANTS: Record<Wish, Shape> = { low: 'bump', high: 'spike', tray: 'hill', gull: 'dip' }
const ALL: readonly Shape[] = ['dip', 'hill', 'bump', 'spike']

/** The first visit teaches one shape per round. In round 1, Dursun only joins when the first bell has rung. */
export const FIRST: readonly Round[] = [
  { seats: [null, { who: 'husmen', wish: 'low' }, { who: 'dursun', wish: 'low' }], met: ['bump'] },
  { seats: [null, { who: 'husmen' }, { who: 'dursun', wish: 'gull', need: 2 }], met: ['bump', 'dip'] },
  { seats: [{ who: 'dursun' }, { who: 'husmen' }, { who: 'minik', wish: 'tray', need: 3 }], met: ['bump', 'dip', 'hill'] },
  { seats: [{ who: 'dursun', wish: 'high' }, { who: 'husmen', wish: 'high' }, { who: 'minik', wish: 'high' }], met: ALL },
]

const OWN: Record<Who, readonly Wish[]> = { husmen: ['low', 'high'], dursun: ['low', 'high', 'gull'], minik: ['low', 'high', 'tray'] }
/** The seats in the order in which a lump gets to them. */
export const order = (r: Round): number[] => [0, 1, 2].map(i => (r.reversed ? 2 - i : i)).filter(i => r.seats[i])

/** Every way to seat these wrestlers with wishes that are not all alike. */
function deals(who: readonly Who[], reversed: boolean): Round[] {
  const out: Round[] = []
  const go = (left: readonly Who[], seats: (Seat | null)[]) => {
    if (seats.length === 3) { if (!left.length) out.push({ seats: seats as unknown as Round['seats'], met: ALL, reversed }); return }
    for (const w of left) for (const wish of OWN[w]) go(left.filter(x => x !== w), [...seats, { who: w, wish }])
    if (3 - seats.length > left.length) go(left, [...seats, null])
  }
  go(who, [])
  return out.filter(r => new Set(wishes(r)).size > 1)
}
const wishes = (r: Round): Wish[] => order(r).map(i => r.seats[i]!.wish!)
const isBell = (w: Wish) => w === 'low' || w === 'high'
/** Rounds in which a bell is followed at once by a tray or the gull. */
const crosses = (r: Round): boolean => wishes(r).some((w, i, all) => i > 0 && !isBell(w) && isBell(all[i - 1]))
export const nameOf = (r: Round): string => r.seats.map(s => (s ? `${s.who[0]}:${s.wish}` : '-')).join(' ') + (r.reversed ? ' <' : '')

/** Three rounds for a later visit (`visit` ≥ 1 counts the earlier ones). `last` names the deals of the time before. */
export function deal(rnd: Rnd, visit: number, last: readonly string[]): Round[] {
  const three: readonly Who[] = ['husmen', 'dursun', 'minik']
  const pick = (who: readonly Who[], reversed: boolean, ok: (r: Round) => boolean = () => true) => {
    const all = deals(who, reversed).filter(ok), fresh = all.filter(r => !last.includes(nameOf(r)) && !used.includes(nameOf(r)))
    const r = rnd.pick(fresh.length ? fresh : all)
    used.push(nameOf(r))
    return r
  }
  const used: string[] = []
  const back = () => visit >= 3 && rnd.chance(0.5)
  const pair = () => rnd.sample(three, 2)
  if (visit === 1) {
    const both = (r: Round) => wishes(r).includes('low') && wishes(r).includes('high')
    const withProp: Who = rnd.pick(['dursun', 'minik'])
    return [pick(pair(), false, both), pick(pair(), false), { ...pick(['husmen', withProp], false, crosses), crossing: true }]
  }
  return [pick(pair(), false), pick(three, back()), { ...pick(three, back(), crosses), crossing: true }]
}
