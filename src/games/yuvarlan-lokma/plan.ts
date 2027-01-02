import type { Game, Rnd } from '../../kit'
import { L } from './lines'
import { type Part, PARTS, partAt, type Pose, spotsOf } from './parts'
import { PASTRIES, type PastryId } from './pastries'
import { type ThingId, THINGS } from './things'

/** One guest: who comes, how he rests, and what waits for him. */
export interface Serving {
  who: PastryId
  pose: Pose
  enter: 'drop' | 'roll' | 'hop'
  /** The end at which he waits for the child. */
  end: 0 | 4
  hello: string | null
  /** Already lying on the counter when he comes. */
  first?: { id: ThingId; spot: number }
  things: { id: ThingId; slot: number; wish: Part | null }[]
  wishes: number
  /** Do the prints stay where they are? */
  prints: boolean
  /** Tipi explains the golden sieve. */
  explain: boolean
}
const TOP = 4
/** Up to this many wishes the prints stay and show where everything will stick. */
const PRINTS_UNTIL = 2
/** Parts on which a thing looks silly. */
const SILLY: Record<ThingId, readonly Part[]> = { hat: ['popo', 'feet', 'face'], bow: ['popo', 'head'], shoes: ['head', 'popo'], moustache: ['popo', 'head'], glasses: ['popo', 'feet'] }
export const isSilly = (id: ThingId, part: Part): boolean => SILLY[id].includes(part)

/** How many wishes the next guest has. More when the last one was done in one golden roll, fewer when it was not. */
export class Level {
  wishes: number
  constructor(private g: Game) { this.wishes = Math.max(1, Math.min(TOP, g.load('wishes', 1))) }
  after(gold: boolean, granted: number): void {
    // Nothing granted at all: probably somebody smaller has taken over the tablet.
    this.wishes = gold ? Math.min(TOP, this.wishes + 1) : granted ? Math.max(1, this.wishes - 1) : 1
    this.g.save('wishes', this.wishes)
  }
}

export function planGuest(g: Game, turn: number, who: PastryId, wishes: number, veryFirst: boolean): Serving {
  const { rnd } = g
  const pose: Pose = turn === 0 ? { rest: 'feet', dir: 1 } : turn === 1 && veryFirst ? { rest: 'head', dir: 1 } : { rest: rnd.pick(PARTS), dir: rnd.pick([1, -1] as const) }
  const count = turn === 2 ? 4 : 3, prints = wishes <= PRINTS_UNTIL
  const ids = rnd.sample(THINGS, count)
  let first: Serving['first']
  if (turn === 0) {
    const id: ThingId = veryFirst ? 'hat' : ids[0]
    const spots = [1, 2, 3].filter(i => SILLY[id].includes(partAt(pose, i)))
    first = { id, spot: veryFirst ? 3 : rnd.pick(spots) }
    if (!ids.includes(id)) ids[0] = id
    ids.splice(ids.indexOf(id), 1); ids.unshift(id)
  }
  const free = PARTS.filter(p => !first || p !== partAt(pose, first.spot)), waiting = first ? ids.slice(1) : ids
  const wanted = pickWishes(rnd, waiting, free, Math.min(wishes, waiting.length), new Set(g.load<string[]>('seen', [])), turn === 0 && veryFirst)
  const slots = pickSlots(rnd, pose, waiting, wanted, count, !!first)
  const things = ids.map((id, i) => ({ id, slot: first ? (i ? slots[i - 1] : 1) : slots[i], wish: wanted.get(id) ?? null }))
  const enter = turn === 0 ? 'drop' : prints ? 'roll' : 'hop'
  return { who, pose, enter, end: turn === 0 ? 0 : prints ? 4 : rnd.pick([0, 4] as const), hello: who === 'lokma' ? null : L[who].hello, first, things, wishes, prints, explain: turn === 1 && wishes < 3 }
}
/** Which thing should go on which part: jokes this child has not seen yet come first. */
function pickWishes(rnd: Rnd, ids: ThingId[], free: readonly Part[], n: number, seen: Set<string>, gentle: boolean): Map<ThingId, Part> {
  const all = ids.flatMap(id => free.filter(p => !gentle || p === 'face' || p === 'head').map(part => ({ id, part })))
  const order = rnd.shuffle(all).sort((a, b) => +seen.has(`${a.id}-${a.part}`) - +seen.has(`${b.id}-${b.part}`)), out = new Map<ThingId, Part>()
  for (const { id, part } of order) if (out.size < n && !out.has(id) && ![...out.values()].includes(part)) out.set(id, part)
  return out
}
/** Places on the shelf. Nobody hangs right above the spot he is wished for, or dropping everything would do. */
function pickSlots(rnd: Rnd, pose: Pose, ids: ThingId[], wishes: Map<ThingId, Part>, count: number, gap: boolean): number[] {
  const places = gap ? [0, 2] : Array.from({ length: count }, (_, i) => i), below = count === 4 ? [1, 2, 2, 3] : [1, 2, 3]
  const cost = (slots: number[]) => ids.filter((id, i) => { const w = wishes.get(id); return w && spotsOf(pose, w).includes(below[slots[i]]) }).length
  let best = rnd.shuffle(places)
  for (let i = 0; i < 24 && cost(best); i++) { const next = rnd.shuffle(places); if (cost(next) < cost(best)) best = next }
  return best
}
/** Lokma always comes first; the other two differ from the pair of the last time. */
export function pickGuests(g: Game): PastryId[] {
  const others = PASTRIES.filter(p => p !== 'lokma'), last = g.load<PastryId | null>('missing', 'kurabiye'), stay = g.rnd.pick(others.filter(p => p !== last))
  g.save('missing', stay)
  return ['lokma', ...g.rnd.shuffle(others.filter(p => p !== stay))]
}
