import type { Rnd } from '../../kit'
import { ALL, BLUE, RED, YELLOW, type Mask } from './light'
import type { Who } from './passengers'

/*
 * The puzzle without any pictures. Blinds are numbered 0 red, 1 yellow, 2 blue; a stop is how far one hangs:
 * up, at the brass rail (only in windows that have one), or all the way down.
 */
export type Stop = 0 | 1 | 2
export type Stops = [Stop, Stop, Stop]
export type Half = 'up' | 'down'

export interface Wish { half: Half; light: Mask; secret: boolean }
export interface Plan {
  who: 'nuri' | 'mujgan' | 'fikret' | 'twins'
  rail: boolean
  /** Which blinds this window has. */
  blinds: number[]
  start: Stops
  /** One wish for a whole window, two (upstairs first) with a rail, none for free play. */
  wishes: Wish[]
  /** Where every blind has to hang, or null for free play. */
  target: Stops | null
}
export const dolls = (p: Pick<Plan, 'who'>): Who[] => (p.who === 'twins' ? ['lale', 'jale'] : [p.who])

export const bit = (blind: number): Mask => 1 << blind
const has = (m: Mask, blind: number) => (m & bit(blind)) > 0
/** The light in the upper and the lower half. Without a rail both are the same. */
export const lightIn = (s: Stops, half: Half): Mask => s.reduce<number>((m, stop, i) => (stop >= (half === 'up' ? 1 : 2) ? m | bit(i) : m), 0)
export const MIXES: Mask[] = [RED | YELLOW, YELLOW | BLUE, RED | BLUE]
const SINGLES: Mask[] = [RED, YELLOW, BLUE]

const full = (m: Mask): Stops => [0, 1, 2].map(i => (has(m, i) ? 2 : 0)) as Stops
const both = (up: Mask, down: Mask): Stops => [0, 1, 2].map(i => (has(down, i) ? 2 : has(up, i) ? 1 : 0)) as Stops

/** Two guests can only share a window when the lower light is part of the upper one. */
export const PAIRS: [Mask, Mask][] = [...MIXES, ALL].flatMap(up => [...SINGLES, ...MIXES].filter(d => d !== up && (d & up) === d).map(d => [up, d] as [Mask, Mask]))

/** Moves still needed; every blind can reach any stop in one. */
export const distance = (s: Stops, target: Stops): number => s.filter((v, i) => v !== target[i]).length

/** A move is a mistake only if its own blind now hangs lower than wished and is no nearer than before. */
export const isWrong = (target: Stops, blind: number, from: Stop, to: Stop): boolean =>
  to > target[blind] && Math.abs(to - target[blind]) >= Math.abs(from - target[blind])

/** The blind to put right next: too low ones first. */
export function nextFix(s: Stops, target: Stops, blinds: readonly number[]): { blind: number; to: Stop } | null {
  const off = blinds.filter(i => s[i] !== target[i])
  const blind = off.find(i => s[i] > target[i]) ?? off[0]
  return blind == null ? null : { blind, to: target[blind] }
}
/** Which half looks wrong because of this blind. The upper one if both do. */
export const halfOf = (s: Stops, target: Stops, blind: number): Half => ((s[blind] >= 1) !== (target[blind] >= 1) ? 'up' : 'down')

/** How happy a wish may look: 0 nothing right, 0.5 part of its light is there and nothing too much, 1 granted. */
export function happiness(s: Stops, w: Wish): number {
  const light = lightIn(s, w.half)
  if (light === w.light) return 1
  return light && (light & w.light) === light ? 0.5 : 0
}

/** A hand that lets go of a blind. */
export interface LetGo {
  rail: boolean
  from: Stop
  /** Travel of the hem now and at the rail, and which way it moved last. */
  pos: number; railAt: number; down: boolean
  /** Units per second. */
  speed: number
  /** Pulled down on its own tassel although it was all the way down already. */
  tugged: boolean
}
const FLING = 1400
/** Which stop a released blind runs to: the next one the way it last moved, further only with a good reason. */
export function stopAfter(o: LetGo): Stop {
  if (o.tugged) return 0
  if (o.from === 0 && o.pos < 60) return 0
  if (!o.rail) return o.down ? 2 : 0
  if (o.down) return o.pos > 355 || o.speed > FLING || (o.pos >= o.railAt && o.from === 1) ? 2 : 1
  return o.pos < 130 || o.speed < -FLING || (o.pos <= o.railAt && o.from !== 2) ? 0 : 1
}

// ------------------------------------------------------------------ four windows for one session

const SOLO = ['nuri', 'mujgan', 'fikret'] as const
export interface Session { step: number; first: boolean; lastPassenger: string }

export function makeSession(rnd: Rnd, o: Session): Plan[] {
  const order = o.first ? [...SOLO] : rnd.shuffle(SOLO.filter(w => w !== o.lastPassenger))
  if (!o.first) order.splice(rnd.int(1, order.length), 0, ...SOLO.filter(w => w === o.lastPassenger))
  const wish = (light: Mask, half: Half = 'down', secret = false): Wish => ({ half, light, secret })
  const every = [0, 1, 2], who = (i: number) => (i < 3 ? order[i] : 'twins')

  if (o.step === 1) {
    const [a, b, c] = o.first ? [1, 2, 0] : rnd.shuffle(every), other = o.first ? b : rnd.pick([a, b]), third = other === a ? b : a
    const half: Stops = [0, 0, 0]; half[rnd.int(0, 2)] = 1
    return [
      { who: who(0), rail: false, blinds: [a, b].sort(), start: [0, 0, 0], wishes: [wish(bit(a) | bit(b))], target: full(bit(a) | bit(b)) },
      { who: who(1), rail: false, blinds: [c, other].sort(), start: full(bit(c) | bit(other)), wishes: [wish(bit(c))], target: full(bit(c)) },
      { who: who(2), rail: false, blinds: every, start: [0, 0, 0], wishes: [wish(bit(c) | bit(third))], target: full(bit(c) | bit(third)) },
      { who: 'twins', rail: true, blinds: every, start: half, wishes: [], target: null },
    ]
  }
  if (o.step === 2 || o.step === 3) {
    const secret = o.step === 3, pool = rnd.shuffle(secret ? [...SINGLES, ...MIXES, ALL] : [...MIXES])
    // The first window: any mix, or any guest at all. The second starts dark. The third starts with a wrong mix.
    const w1 = pool[0], w2 = secret ? pool.find(m => m !== w1 && m !== ALL)! : rnd.pick([...SINGLES, pool[1]])
    const w3 = pool.find(m => m !== w1 && m !== w2)!
    const wrong = rnd.pick(MIXES.filter(m => m !== w3)), up = rnd.pick(MIXES), down = rnd.pick(SINGLES.filter(m => m & up))
    const single = (i: number, m: Mask, start: Stops): Plan => ({ who: who(i), rail: false, blinds: every, start, wishes: [wish(m, 'down', secret)], target: full(m) })
    return [single(0, w1, [0, 0, 0]), single(1, w2, [2, 2, 2]), single(2, w3, full(wrong)),
      { who: 'twins', rail: true, blinds: every, start: [0, 0, 0], wishes: [wish(up, 'up', secret), wish(down, 'down', secret)], target: both(up, down) }]
  }
  // Step 4: two guests everywhere. At most one of the pairs has the cat, or half of all guests would be cats.
  const cat = rnd.pick(PAIRS.filter(p => p[0] === ALL)), rest = rnd.sample(PAIRS.filter(p => p[0] !== ALL), rnd.chance(0.6) ? 3 : 4)
  const pairs = rnd.shuffle(rest.length === 4 ? rest : [...rest, cat])
  return pairs.map(([up, down], i): Plan => {
    const target = both(up, down)
    let start: Stops
    do start = every.map(() => rnd.int(0, 2)) as Stops
    while (distance(start, target) < 2 || lightIn(start, 'up') === up || lightIn(start, 'down') === down)
    return { who: who(i), rail: true, blinds: every, start, wishes: [wish(up, 'up', true), wish(down, 'down', true)], target }
  })
}

/**
 * The next session's step. `unaided` counts wishes granted without a lean or a ghost hand; the very first
 * window, where nothing can go wrong, does not count. Step 1 has only two that do, so one is enough there.
 */
export const nextStep = (step: number, unaided: number): number => Math.max(1, Math.min(4, unaided >= (step === 1 ? 1 : 2) ? step + 1 : unaided ? step : step - 1))
