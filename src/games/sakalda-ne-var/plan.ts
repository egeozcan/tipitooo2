import type { Game, Pt } from '../../kit'
import type { Nibbled } from './card'
import type { Hairstyle } from './hair'
import { inBeard, tipY } from './hair'
import { SPOTS } from './layout'
import { PEOPLE, type PersonId } from './people'
import { ENDS, THINGS, type ThingId } from './things'

export interface Place { id: ThingId; which: number; x: number; y: number }
/** What the shop remembers from one visit to the next. */
export interface Memory {
  /** Sessions in which somebody has got off the dolmuş. */
  visits: number
  style: Hairstyle | null
  curls: number
  passenger: PersonId | null
  /** What the child has hidden, and what was left sticking out. */
  hidden: Place[]; shown: Place[]
  /** Both picture riddles were solved at the first try last time: the mice may eat more. */
  sharp: boolean
}
export const remember = (g: Game): Memory => ({ visits: 0, style: null, curls: 0, passenger: null, hidden: [], shown: [], sharp: false, ...g.load<Partial<Memory>>('memory', {}) })
export const keep = (g: Game, m: Memory): void => g.save('memory', m)

export interface Wish { who: PersonId; want: ThingId; which: number; nibbled: Nibbled; yours: boolean }
export interface Visit { wishes: Wish[]; passenger: PersonId; items: Place[]; mice: Pt | null; phone: Pt | null; fast: boolean; first: boolean }

const far = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y)
/** From here to the nearest of `taken`. */
const space = (p: Pt, taken: readonly Pt[]) => Math.min(1e4, ...taken.map(t => far(p, t)))
const best = <T>(list: readonly T[], score: (t: T) => number): T => list.map(t => ({ t, v: score(t) })).reduce((a, b) => (b.v > a.v ? b : a)).t
/** What the child hides lies at least this far apart; the telephone is wide. */
const APART = { things: 110, phone: 145 }
/** Well inside the beard, and clear of Dede's chin. */
const fits = (p: Pt) => p.y >= 95 && p.y <= tipY(p.x) - 75 && inBeard(p, -70)
/** Every place where something could hide, ten units apart. */
const ROOM: readonly Pt[] = Array.from({ length: 49 * 31 }, (_, i) => ({ x: (i % 49) * 10 - 240, y: 95 + Math.floor(i / 49) * 10 })).filter(fits)

/** The tidy place that is farthest from everything in `taken`; or, when what the child has hidden leaves none of those free, wherever there is most room. */
function freeSpot(g: Game, taken: readonly Pt[]): Pt {
  const gap = (p: Pt) => space(p, taken), s = best(g.rnd.shuffle(SPOTS), gap)
  return gap(s) < 130 ? { ...best(ROOM, gap) } : { x: s.x + g.rnd.float(-20, 20), y: s.y + g.rnd.float(-20, 20) }
}
/** Keeps a hiding place inside the beard and away from the others: the newer one slides over, as little as it can. */
export function roomFor(id: string, p: Pt, others: readonly (Pt & { id: string })[]): Pt {
  const apart = id === 'phone' || others.some(o => o.id === 'phone') ? APART.phone : APART.things
  if (fits(p) && space(p, others) >= apart) return { ...p }
  return { ...best(ROOM, q => -far(q, p) - 1e3 * Math.max(0, apart - space(q, others))) }
}
const shapes = (id: ThingId) => ENDS[id].map(e => e.shape)

/** Who comes, what they want, and where everything lies. */
export function planVisit(g: Game, m: Memory): Visit {
  const { rnd } = g, first = !m.visits && !m.passenger
  if (first) {
    const wheel = { ...SPOTS[3] }, items: Place[] = [{ id: 'bike', which: 0, ...wheel }]
    for (const [id, which] of [['pin', rnd.int(0, 1)], ['anchor', 1], ['umbrella', 0]] as const) items.push({ id, which, ...freeSpot(g, items) })
    const wish = (who: PersonId, want: ThingId): Wish => ({ who, want, which: items.find(i => i.id === want)!.which, nibbled: 0, yours: false })
    return { wishes: [wish('tarik', 'bike'), wish('hamdi', 'pin'), wish('teyze', 'anchor')], passenger: 'melahat', items, mice: null, phone: null, fast: false, first }
  }
  const mine = m.hidden.filter(h => h.id !== 'phone').map(h => ({ ...h }))
  const others = rnd.shuffle(THINGS.filter(t => !mine.some(h => h.id === t)))
  // The second visit should not begin with the bicycle like the first.
  const one = mine.length ? rnd.pick(mine).id : others[m.visits === 1 && others[0] === 'bike' ? 1 : 0]
  // The third wish needs a lookalike that nobody wants.
  let two = one, three = one
  const ends = new Map<ThingId, number>(mine.map(h => [h.id, h.which]))
  const end = (id: ThingId) => { if (!ends.has(id)) ends.set(id, rnd.int(0, 1)); return ends.get(id)! }
  search: for (const a of rnd.shuffle(THINGS.filter(t => t !== one))) for (const b of rnd.shuffle(THINGS.filter(t => t !== one && t !== a))) for (const i of ends.has(a) ? [end(a)] : [0, 1]) {
    const j = shapes(b).indexOf(ENDS[a][i].shape)
    if (j < 0 || (ends.has(b) && ends.get(b) !== j)) continue
    three = a; ends.set(a, i); ends.set(b, j)
    two = rnd.pick(THINGS.filter(t => t !== one && t !== a && t !== b))
    break search
  }
  const items: Place[] = mine, phone = m.hidden.find(h => h.id === 'phone') ?? null, ringing = phone ? [phone] : []
  const put = (ids: readonly ThingId[], taken: readonly Pt[]) => { for (const id of rnd.shuffle(ids.filter(t => !items.some(i => i.id === t)))) items.push({ id, which: end(id), ...freeSpot(g, [...items, ...taken]) }) }
  // The telephone comes back to where the child has hidden it. By then the wanted things are gone for certain; everybody else keeps away from it.
  const asked = [one, two, three]
  put(THINGS.filter(t => !asked.includes(t)), ringing)
  const mice = freeSpot(g, [...items, ...ringing])
  put(asked, [mice])
  const people = m.passenger ? [m.passenger, ...rnd.shuffle(PEOPLE.filter(p => p !== m.passenger))] : rnd.shuffle(PEOPLE)
  const visit = m.visits + 1, bite: Nibbled = visit < 2 ? 0 : visit >= 4 && m.sharp ? 2 : 1
  const wish = (i: number, want: ThingId, nibbled: Nibbled): Wish => ({ who: people[i], want, which: end(want), nibbled, yours: m.hidden.some(h => h.id === want) })
  return {
    wishes: [wish(0, one, 0), wish(1, two, bite), wish(2, three, visit >= 7 && m.sharp && rnd.chance(0.4) ? 3 : bite)],
    passenger: people[3], items, mice, phone, fast: visit >= 3, first,
  }
}
