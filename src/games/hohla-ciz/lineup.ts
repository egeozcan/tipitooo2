import type { Rnd } from '../../kit'
import { BENDERS, PEOPLE, THINGS, type Kind } from './guest'

/** Who waits where. The first ride introduces people and things, the second one rule-bender, and from the third on they mix. */
export function lineup(ride: number, seen: readonly Kind[], rnd: Rnd): [Kind[], Kind[], Kind[]] {
  if (ride === 0) return [['uncle'], ['hood'], ['auntie', 'cat', 'simit', 'melon']]
  // Strangers first.
  const fresh = <T extends Kind>(list: readonly T[]): T[] => { const l = rnd.shuffle(list); return [...l.filter(k => !seen.includes(k)), ...l.filter(k => seen.includes(k))] }
  const people = rnd.shuffle(PEOPLE), benders = fresh(BENDERS), things = fresh(THINGS)
  if (ride === 1) return [[people[0]], [benders[0]], [people[1], 'cat', ...things.slice(0, 2).reverse()]]
  const first: Kind[][] = rnd.shuffle([[people[0]], [benders[0]]]), queue = [benders[1], benders[2]]
  // The giant is the uncle and the short one the hooded child, only transformed: no doubles in one queue.
  const others = people.slice(1).filter(k => !(k === 'uncle' && queue.includes('giant')) && !(k === 'hood' && queue.includes('short')))
  return [first[0], first[1], [queue[0], rnd.pick<Kind>(['cat', ...others.slice(0, 1)]), queue[1], things[0]]]
}
