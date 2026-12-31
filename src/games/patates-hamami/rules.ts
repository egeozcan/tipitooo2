import type { Rnd } from '../../kit'
import { WEARS, type Wear } from './wear'

/** What a rope says: wears it, wears both, or does not wear it. */
export type RopeKind = { kind: 'plain' | 'not'; a: Wear } | { kind: 'pair'; a: Wear; b: Wear }
export interface Outfit { muddy: boolean; wears: Wear[] }
export interface Gift { who: number; what: Wear }
export interface Plan { gifts: Gift[]; rope: number }
export interface Puzzle {
  /** The potatoes from left to right, and the door each of them stands on. */
  crew: Outfit[]; doors: number[]
  ropes: { rule: RopeKind; hook: number }[]
  spares: Wear[]
  /** Index of the rope that earns the star, once the gifts of `plan` are given. */
  plan: Plan
}
export const MAX_WEARS = 2

export const plain = (a: Wear): RopeKind => ({ kind: 'plain', a })
export const obeys = (wears: readonly Wear[], r: RopeKind): boolean =>
  r.kind === 'pair' ? wears.includes(r.a) && wears.includes(r.b) : wears.includes(r.a) === (r.kind === 'plain')
export const picturesOf = (r: RopeKind): Wear[] => (r.kind === 'pair' ? [r.a, r.b] : [r.a])
const keyOf = (r: RopeKind) => r.kind + picturesOf(r).sort().join('+')
/** Does one pull of this rope take every muddy potato and no clean one? */
export const isStar = (crew: readonly Outfit[], r: RopeKind): boolean => crew.some(p => p.muddy) && crew.every(p => obeys(p.wears, r) === p.muddy)

/** Fewest gifts (0, 1 or 2) after which one rope earns the star, with nothing knocked off anybody. */
export function starPlan(crew: readonly Outfit[], ropes: readonly RopeKind[], spares: readonly Wear[]): Plan | null {
  const now = ropes.findIndex(r => isStar(crew, r))
  if (now >= 0) return { gifts: [], rope: now }
  const gifts: Gift[] = crew.flatMap((p, who) => (p.wears.length < MAX_WEARS ? spares.filter(w => !p.wears.includes(w)).map(what => ({ who, what })) : []))
  const after = (list: Gift[]) => crew.map((p, i) => ({ ...p, wears: [...p.wears, ...list.filter(x => x.who === i).map(x => x.what)] }))
  const works = (list: Gift[]): Plan | null => {
    const c = after(list)
    if (c.some(p => p.wears.length > MAX_WEARS)) return null
    const rope = ropes.findIndex(r => isStar(c, r))
    return rope < 0 ? null : { gifts: list, rope }
  }
  for (const a of gifts) { const p = works([a]); if (p) return p }
  for (let i = 0; i < gifts.length; i++) for (let j = i + 1; j < gifts.length; j++) { const p = works([gifts[i], gifts[j]]); if (p) return p }
  return null
}

// ------------------------------------------------------------------ drawing puzzles

/** The star rope moves to another picture and another hook in every round. */
export interface Last { key: string; hook: number }
const spread = (crew: readonly Outfit[]) => {
  const at = crew.map((p, i) => (p.muddy ? i : -1)).filter(i => i >= 0)
  return at[at.length - 1] - at[0] >= at.length
}
const outfits = (pics: readonly Wear[]): Wear[][] => [...pics.map(p => [p]), ...pics.flatMap((p, i) => pics.slice(i + 1).map(q => [p, q]))]
const fresh = (r: RopeKind, hook: number, last: Last[]) => {
  const l = last[last.length - 1]
  return !l || (l.key !== keyOf(r) && l.hook !== hook)
}
const mark = (p: Puzzle, last: Last[]): Puzzle => { const s = p.ropes[p.plan.rope]; last.push({ key: keyOf(s.rule), hook: s.hook }); return p }
/** Drawing at random until everything fits takes tens of tries; the limit only guards against a slip in the rules. */
function draw(attempt: () => Puzzle | null): Puzzle {
  for (let i = 0; i < 20000; i++) { const p = attempt(); if (p) return p }
  throw new Error('no puzzle found')
}

/** Round 1: four potatoes, two ropes, and the new kind of rope of this level. */
export function firstRound(rnd: Rnd, level: number, last: Last[], veryFirst: boolean): Puzzle {
  const twist = level === 4 ? rnd.pick(['pair', 'not'] as const) : level === 3 ? 'not' : level === 2 ? 'pair' : 'plain'
  const [p, q, r] = veryFirst ? (['hat', 'glasses', 'bow'] as const) : rnd.sample(WEARS, 3)
  const order = veryFirst ? [true, false, true, false] : rnd.pick([[true, false, true, false], [false, true, false, true], [true, false, false, true]])
  const wear = (muddy: boolean, n: number): Wear[] =>
    twist === 'pair' ? (muddy ? [p, q] : [p, r]) : twist === 'not' ? (muddy ? (n % 2 ? [q] : []) : n % 2 ? [p] : [p, q]) : [muddy ? p : q]
  let m = 0, c = 0
  const crew = order.map(muddy => ({ muddy, wears: wear(muddy, muddy ? m++ : c++) }))
  const star: RopeKind = twist === 'pair' ? { kind: 'pair', a: p, b: q } : twist === 'not' ? { kind: 'not', a: p } : plain(p)
  const other = plain(twist === 'pair' ? r : twist === 'not' ? p : q)
  const first = veryFirst || rnd.chance(0.5)
  const ropes = first ? [{ rule: star, hook: 0 }, { rule: other, hook: 2 }] : [{ rule: other, hook: 0 }, { rule: star, hook: 2 }]
  return mark({ crew, doors: [1, 2, 3, 4], ropes, spares: [], plan: { gifts: [], rope: first ? 0 : 1 } }, last)
}

const kindsFor = (rnd: Rnd, level: number, pics: readonly Wear[]): RopeKind[] => {
  const [p, q, r] = pics
  const plains = pics.map(plain), nots = pics.map(a => ({ kind: 'not', a }) as RopeKind)
  const pairs: RopeKind[] = [{ kind: 'pair', a: p, b: q }, { kind: 'pair', a: q, b: r }, { kind: 'pair', a: p, b: r }]
  if (level === 1) return plains
  const pool = level === 2 ? [...plains, ...pairs] : level === 3 ? [...plains, ...nots] : [...plains, ...pairs, ...nots]
  return rnd.sample(pool, 3)
}
const mixed = (rules: readonly RopeKind[], level: number) => level === 1 || new Set(rules.map(r => r.kind)).size >= 2
const everyoneWashable = (crew: readonly Outfit[], rules: readonly RopeKind[]) => crew.every(p => p.muddy || rules.some(r => obeys(p.wears, r)))

/** Round 2: exactly one rope earns the star; every other one brings a mixed gang down. */
export const secondRound = (rnd: Rnd, level: number, last: Last[]): Puzzle => mark(draw(() => {
  const pics = rnd.sample(WEARS, 3), rules = kindsFor(rnd, level, pics), hooks = [0, 1, 2]
  if (!mixed(rules, level)) return null
  const star = rnd.int(0, 2), some = outfits(pics), dirty = level === 4 && rnd.chance(0.5) ? 4 : 3
  if (!fresh(rules[star], hooks[star], last)) return null
  const yes = some.filter(w => obeys(w, rules[star])), no = some.filter(w => !obeys(w, rules[star]))
  if (!yes.length || !no.length) return null
  const crew = rnd.shuffle(Array.from({ length: 6 }, (_, i) => ({ muddy: i < dirty, wears: [...rnd.pick(i < dirty ? yes : no)] })))
  const gangs = rules.map(r => crew.filter(p => obeys(p.wears, r)))
  const others = gangs.filter((_, i) => i !== star)
  if (!spread(crew) || !everyoneWashable(crew, rules)) return null
  if (!others.every(gang => gang.length >= 2 && gang.some(p => !p.muddy)) || !others.some(gang => gang.some(p => p.muddy))) return null
  return { crew, doors: [0, 1, 2, 3, 4, 5], ropes: rules.map((rule, i) => ({ rule, hook: hooks[i] })), spares: [], plan: { gifts: [], rope: star } }
}), last)

/** Round 3: no rope earns the star yet, but a gift or two make one that does. */
export function thirdRound(rnd: Rnd, level: number, last: Last[]): Puzzle {
  if (level === 1) return mark(draw(() => {
    const [p, q] = rnd.sample(WEARS, 2), hook = rnd.pick([0, 2])
    if (!fresh(plain(p), hook, last)) return null
    const crew = rnd.shuffle([[p], [p], [], [q], [q], [q]].map((wears, i) => ({ muddy: i < 3, wears: wears as Wear[] })))
    if (!spread(crew)) return null
    const ropes = [{ rule: plain(p), hook }, { rule: plain(q), hook: 2 - hook }]
    return { crew, doors: [0, 1, 2, 3, 4, 5], ropes, spares: [p, q], plan: starPlan(crew, ropes.map(r => r.rule), [p, q])! }
  }), last)
  const trick = level === 2 ? 'bare' : level === 3 ? 'not' : rnd.pick(['bare', 'not'] as const)
  return mark(draw(() => {
    const pics = rnd.sample(WEARS, 3), rules = kindsFor(rnd, level, pics), star = rnd.int(0, 2), rule = rules[star]
    if (!mixed(rules, level) || rules.every(r => r.kind === 'not') || !fresh(rule, star, last)) return null
    if ((rule.kind === 'not') !== (trick === 'not')) return null
    const some = outfits(pics), yes = some.filter(w => obeys(w, rule)), no = some.filter(w => !obeys(w, rule))
    const crew = rnd.shuffle(Array.from({ length: 6 }, (_, i) => {
      const muddy = i < 3
      if (trick === 'bare') return { muddy, wears: i === 0 ? [] : [...rnd.pick(muddy ? yes : no)] }
      // One or two clean ones would fall too: they need the crossed-out thing to stay up.
      return { muddy, wears: [...rnd.pick(muddy || i === 3 || (i === 4 && rnd.chance(0.4)) ? yes : no)] }
    }))
    if (!spread(crew) || !everyoneWashable(crew, rules)) return null
    if (trick === 'bare' && rules.some(r => obeys([], r))) return null
    const plan = starPlan(crew, rules, pics)
    if (!plan?.gifts.length || plan.rope !== star) return null
    return { crew, doors: [0, 1, 2, 3, 4, 5], ropes: rules.map((r, i) => ({ rule: r, hook: i })), spares: [...pics], plan }
  }), last)
}
