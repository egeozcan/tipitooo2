import type { Rnd } from '../../kit'
import { BENDERS, PEOPLE, THINGS, type Kind } from './guest'

/** Who waits where. The first ride introduces people and things, the second one rule-bender, and from the third on they mix. */
export function lineup(ride: number, seen: readonly Kind[], rnd: Rnd): [Kind[], Kind[], Kind[]] {
  if (ride === 0) return [['uncle'], ['hood'], ['auntie', 'cat', 'simit', 'melon']]
  // Strangers first.
  const fresh = <T extends Kind>(list: readonly T[]): T[] => { const l = rnd.shuffle(list); return [...l.filter(k => !seen.includes(k)), ...l.filter(k => seen.includes(k))] }
  const people = rnd.shuffle(PEOPLE), benders = fresh(BENDERS), things = fresh(THINGS)
  if (ride === 1) return [[people[0]], [benders[0]], [people[1], 'cat', ...things.slice(0, 2).reverse()]]
  const first: Kind[][] = rnd.shuffle([[people[0]], [benders[0]]])
  return [first[0], first[1], [benders[1], rnd.pick([people[1], 'cat'] as const), benders[2], things[0]]]
}
