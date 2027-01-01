import type { Rnd } from '../../kit'

/** The ferry as a graph: which rooms hang together, what a round deals out, and what the paper left makes of the captain. */
export const ROOMS = ['A1', 'A2', 'A3', 'B1', 'B2', 'B3'] as const
export type RoomId = (typeof ROOMS)[number]
/** The loo hangs on A1 by a ladder and, when the pipe is open, on B3. */
export type Place = RoomId | 'loo'

export const linkKey = (a: RoomId, b: RoomId): string => (a < b ? `${a}-${b}` : `${b}-${a}`)
export const LINKS: readonly (readonly [RoomId, RoomId])[] = [['A1', 'A2'], ['A2', 'A3'], ['B1', 'B2'], ['B2', 'B3'], ['A1', 'B1'], ['A2', 'B2'], ['A3', 'B3']]

export interface Deal {
  /** Lengths of paper on the roll. */
  size: number
  start: RoomId
  /** Link keys that are shut. */
  shut: readonly string[]
  occupied: RoomId | null
  pipe: boolean
  /** Round 5: everybody needs paper, and the roll never gets smaller. */
  feast: boolean
  /** The captain has had his paper already. */
  looShut?: boolean
}

export type Costume = 'wig' | 'curls' | 'square' | 'tube'
export const COSTUMES: readonly Costume[] = ['wig', 'curls', 'square', 'tube']
export const costumeOf = (left: number): Costume => (left >= 3 ? 'wig' : left === 2 ? 'curls' : left === 1 ? 'square' : 'tube')

/** Open links only. An occupied cabin counts: its doors are open, it just doesn't let anybody through. */
const neighbours = (d: Deal, r: RoomId): RoomId[] =>
  LINKS.filter(l => l.includes(r) && !d.shut.includes(linkKey(...l))).map(([a, b]) => (a === r ? b : a))
export const exits = (d: Deal, r: RoomId): Place[] =>
  !d.looShut && (r === 'A1' || (r === 'B3' && d.pipe)) ? [...neighbours(d, r), 'loo'] : neighbours(d, r)

/** First step of the shortest way from `from` to the nearest `goal`, and how long that way is. Never through the pipe. */
export function wayTo(d: Deal, from: RoomId, goal: (r: RoomId) => boolean): { step: RoomId; links: number } | null {
  const seen = new Set([from])
  let front = neighbours(d, from).filter(r => r !== d.occupied).map(r => ({ step: r, at: r }))
  for (let links = 1; front.length; links++) {
    const hit = front.find(f => goal(f.at))
    if (hit) return { step: hit.step, links }
    front.forEach(f => seen.add(f.at))
    front = front.flatMap(f => neighbours(d, f.at).filter(r => r !== d.occupied && !seen.has(r)).map(r => ({ step: f.step, at: r })))
  }
  return null
}
/** Links of the direct way: the shortest one without the pipe. */
const direct = (d: Deal): number => wayTo(d, d.start, r => r === 'A1')?.links ?? Infinity

const FAR = 7
/** Every captain that can be made with at most seven links. A step straight back winds the paper up, so it is never part of a way. */
export function captains(d: Deal): Set<Costume> {
  const found = new Set<Costume>()
  const walk = (at: RoomId, from: RoomId | null, links: number): void => {
    if (at === 'A1' || (at === 'B3' && d.pipe)) found.add(costumeOf(d.size - links))
    if (links < FAR) for (const n of neighbours(d, at)) if (n !== from && n !== d.occupied) walk(n, at, links + 1)
  }
  walk(d.start, null, 0)
  return found
}

/** The five rounds of the very first session. */
const FIRST: readonly Deal[] = [
  { size: 5, start: 'A3', shut: ['B1-B2', 'B2-B3', 'A1-B1', 'A2-B2', 'A3-B3'], occupied: null, pipe: false, feast: false },
  { size: 5, start: 'B3', shut: [], occupied: null, pipe: false, feast: false },
  { size: 5, start: 'A3', shut: [], occupied: 'A2', pipe: false, feast: false },
  { size: 5, start: 'B1', shut: ['A1-B1', 'A2-B2'], occupied: null, pipe: true, feast: false },
  { size: 8, start: 'B3', shut: [], occupied: null, pipe: true, feast: true },
]

interface Past {
  /** Sessions finished before this one. */
  sessions: number
  /** Captains whose photo already hangs in the wheelhouse. */
  frames: readonly Costume[]
  /** The captain of the round before. */
  last: Costume | null
}

/** What round 0…4 deals out. Later sessions draw from every deal that leaves the child a choice between captains. */
export function makeDeal(round: number, past: Past, rnd: Rnd): Deal {
  if (!past.sessions) return FIRST[round]
  if (round === 4) return makeFeast(past.sessions, rnd)
  const all = candidates(round, past.sessions).filter(d => {
    const can = captains(d)
    return can.size >= 2 && [...can].some(c => !past.frames.includes(c))
  })
  const isNew = (d: Deal) => !past.frames.includes(costumeOf(d.size - direct(d)))
  const repeats = (d: Deal) => costumeOf(d.size - direct(d)) === past.last
  // From round 2 on, the missing captain should need a detour. In round 2 of the first two later sessions the direct way still does.
  const wishes: ((d: Deal) => boolean)[] = round === 0 || (round === 1 && past.sessions < 2)
    ? [d => !repeats(d)]
    : [d => !isNew(d) && !repeats(d), d => !isNew(d), d => !repeats(d)]
  for (const wish of wishes) {
    const fit = all.filter(wish)
    if (fit.length) return rnd.pick(fit)
  }
  return rnd.pick(all)
}
/** Round 1: one link shut. Rounds 2 and 3: one cabin occupied, in round 3 of later sessions a link shut as well. Round 4: the pipe on top. */
function candidates(round: number, sessions: number): Deal[] {
  const out: Deal[] = [], keys = LINKS.map(l => linkKey(...l)), pipe = round === 3
  const cabins: (RoomId | null)[] = round === 0 ? [null] : ['A2', 'A3', 'B1', 'B2', 'B3']
  const shuts: string[][] = round === 0 ? keys.map(k => [k]) : round === 2 && sessions >= 2 ? [[], ...keys.map(k => [k])] : [[]]
  for (const start of ['A3', 'B2', 'B3'] as const) for (const occupied of cabins) for (const shut of shuts) {
    if (occupied === start || (pipe && occupied === 'B3')) continue
    for (let size = 4; size <= 7; size++) {
      const d: Deal = { size, start, shut, occupied, pipe, feast: false }
      if (direct(d) < Infinity) out.push(d)
    }
  }
  return out
}

/** In how many ways everybody can be served without entering any room twice. */
export function unbroken(d: Deal): number {
  const all = ROOMS.length - 1
  const walk = (at: RoomId, entered: ReadonlySet<RoomId>, loo: boolean): number => {
    const served = [...entered].filter(r => r !== 'A1').length
    if (loo && served === all) return 1
    let n = 0
    // The loo hands the roll back into A1; that does not count as entering it.
    if (!loo && (at === 'A1' || (at === 'B3' && d.pipe))) n += walk('A1', entered, true)
    for (const r of neighbours(d, at)) if (!entered.has(r)) n += walk(r, new Set([...entered, r]), loo)
    return n
  }
  return walk(d.start, new Set([d.start]), false)
}
function makeFeast(sessions: number, rnd: Rnd): Deal {
  const keys = LINKS.map(l => linkKey(...l)), two = sessions >= 4 && rnd.chance(0.5)
  const shuts = two ? keys.flatMap((a, i) => keys.slice(i + 1).map(b => [a, b])) : keys.map(k => [k])
  const deals = (['A2', 'A3', 'B1', 'B2', 'B3'] as const).flatMap(start => shuts.map((shut): Deal => ({ size: 8, start, shut, occupied: null, pipe: true, feast: true })))
  // Everybody must stay within reach without the pipe, which shuts after use. And from session 5 on, when two links may be shut, there is
  // only one try and no way to wind back, so a single unbroken way would be too stern.
  const whole = (d: Deal) => ROOMS.every(r => r === 'A1' || wayTo(d, r, to => to === 'A1'))
  return rnd.pick(deals.filter(d => whole(d) && unbroken(d) >= (sessions >= 4 ? 2 : 1)))
}
