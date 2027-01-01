/** Which letter makes which word. Pure data and rules, without drawing. */
export type Letter = 'M' | 'B' | 'T' | 'F' | 'S' | 'Ş' | 'Z' | 'P' | 'V' | 'Ç' | 'Y' | 'D' | 'K'
export type Ending = 'UZ' | 'AL' | 'İL' | 'AY' | 'AŞ'
export type Lump = 'fuz' | 'vil' | 'zal' | 'day'
/** The twelve that can be wished for, the two that only turn up, and the boulder of the free stage. */
export type Thing = 'muz' | 'buz' | 'tuz' | 'fil' | 'zil' | 'pil' | 'bal' | 'sal' | 'şal' | 'ay' | 'tay' | 'çay' | 'yay' | 'taş'
export type Word = Thing | Lump | 'kaş'

/** The whitelist. Nothing else may ever stand on the sign. AY is a word without any letter, too. */
const WORDS: Record<Ending, Partial<Record<Letter | '', Word>>> = {
  UZ: { M: 'muz', B: 'buz', T: 'tuz', F: 'fuz' },
  AL: { B: 'bal', S: 'sal', Ş: 'şal', Z: 'zal' },
  İL: { F: 'fil', Z: 'zil', P: 'pil', V: 'vil' },
  AY: { '': 'ay', T: 'tay', Ç: 'çay', Y: 'yay', D: 'day' },
  AŞ: { T: 'taş', K: 'kaş' },
}
export const wordOf = (letter: Letter | null, ending: Ending): Word | null => WORDS[ending][letter ?? ''] ?? null
export const isLump = (w: Word): w is Lump => w === 'fuz' || w === 'vil' || w === 'zal' || w === 'day'
export const isThing = (w: Word | null): w is Thing => !!w && w !== 'kaş' && !isLump(w)

/** Letter and ending that make a word. */
export function spell(word: Word): { letter: Letter | null; ending: Ending } {
  for (const ending of Object.keys(WORDS) as Ending[])
    for (const [letter, w] of Object.entries(WORDS[ending])) if (w === word) return { letter: (letter || null) as Letter | null, ending }
  throw new Error(`no such word: ${word}`)
}
const LETTERS: Record<Ending, { real: readonly Letter[]; lump: Letter | null }> = {
  UZ: { real: ['M', 'B', 'T'], lump: 'F' },
  AL: { real: ['B', 'S', 'Ş'], lump: 'Z' },
  İL: { real: ['F', 'Z', 'P'], lump: 'V' },
  AY: { real: ['T', 'Ç', 'Y'], lump: 'D' },
  AŞ: { real: ['T', 'K'], lump: null },
}
export const realLetters = (e: Ending): readonly Letter[] => LETTERS[e].real
export const allLetters = (e: Ending): readonly Letter[] => (LETTERS[e].lump ? [...LETTERS[e].real, LETTERS[e].lump] : LETTERS[e].real)

/** Who wants what. One guest may come back with another trouble. */
export type Who = 'maymun' | 'kardan' | 'aşçı' | 'fare' | 'kaplumbağa' | 'robot' | 'kurbağa' | 'ördek'
export type Wish = Exclude<Thing, 'tay' | 'taş'>
export const WISHERS: Record<Wish, Who> = {
  muz: 'maymun', buz: 'kardan', tuz: 'aşçı', fil: 'fare', zil: 'kaplumbağa', pil: 'robot',
  çay: 'aşçı', yay: 'kurbağa', ay: 'fare', bal: 'kurbağa', sal: 'ördek', şal: 'kardan',
}
export const WISHES = Object.keys(WISHERS) as Wish[]

/** One wish round: the ending, the letters on the shelf and what the guest needs. `open`: the letter that is in the gap when it starts. */
export interface WishPlan { ending: Ending; letters: readonly Letter[]; wish: Wish; open?: Letter; lump?: Letter }
/** The first four sessions follow a fixed path, so that every child has met every word before the riddles start. */
export const FIRST_SESSIONS: readonly (readonly [WishPlan, WishPlan, WishPlan])[] = [
  [{ ending: 'UZ', letters: ['M', 'B'], wish: 'muz' }, { ending: 'UZ', letters: ['M', 'B', 'T', 'F'], wish: 'tuz', lump: 'F' }, { ending: 'İL', letters: ['F', 'Z', 'P'], wish: 'fil' }],
  [{ ending: 'AY', letters: ['T', 'Ç'], wish: 'çay' }, { ending: 'AY', letters: ['T', 'Ç', 'Y', 'D'], wish: 'yay', lump: 'D' }, { ending: 'AL', letters: ['B', 'S', 'Ş'], wish: 'sal' }],
  [{ ending: 'İL', letters: ['F', 'Z'], wish: 'zil' }, { ending: 'İL', letters: ['F', 'Z', 'P', 'V'], wish: 'pil', lump: 'V' }, { ending: 'UZ', letters: ['M', 'B', 'T'], wish: 'buz' }],
  [{ ending: 'AL', letters: ['B', 'S'], wish: 'bal' }, { ending: 'AL', letters: ['B', 'S', 'Ş', 'Z'], wish: 'şal', lump: 'Z' }, { ending: 'AY', letters: ['T', 'Ç', 'Y'], wish: 'ay', open: 'T' }],
]

/** Two or three things that have to stand together: the first is the star, the others do their tricks on it. */
export interface ActPlan { star: Thing; helpers: readonly Thing[]; endings: readonly Ending[]; riddle: boolean }
/** These six leave a mark that can be recognised without seeing the thing itself. */
export const MARKED = ['yay', 'ay', 'tuz', 'bal', 'zil', 'pil'] as const satisfies readonly Thing[]
/** Every thing that may be the star of an act. The boulder belongs to the free stage. */
const STARS: readonly Thing[] = ['muz', 'buz', 'tuz', 'fil', 'zil', 'pil', 'bal', 'sal', 'şal', 'ay', 'tay', 'çay', 'yay']

/** All acts with one helper (`marks` = 1) or two. Star and helpers come from different endings. */
export function allActs(riddle: boolean, marks: 1 | 2): { star: Thing; helpers: Thing[] }[] {
  const helpers = riddle ? MARKED : STARS, out: { star: Thing; helpers: Thing[] }[] = []
  const end = (t: Thing) => spell(t).ending
  for (const star of STARS) for (const a of helpers) {
    if (end(a) === end(star)) continue
    if (marks === 1) out.push({ star, helpers: [a] })
    else for (const b of helpers) if (b > a && end(b) !== end(a) && end(b) !== end(star)) out.push({ star, helpers: [a, b] })
  }
  return out
}
