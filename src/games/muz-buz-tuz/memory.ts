import type { Game } from '../../kit'
import type { Poster } from './curtain'
import { allActs, allLetters, FIRST_SESSIONS, realLetters, spell, WISHERS, WISHES, type ActPlan, type Ending, type Letter, type Lump, type Who, type Wish, wordOf } from './words'

/** What the theatre remembers from one evening to the next. */
interface Saved {
  /** Evenings that came as far as the eyebrow. */
  sessions: number
  /** Later evenings in which at most one block had to be turned round: two of them open the riddles. */
  easy: number
  /** Riddles solved, and whether the last evening needed no help: then a riddle may show two marks. */
  solved: number; sure: boolean
  met: Ending[]
  /** The last ten acts. */
  acts: string[]
  posters: Poster[]
}
const fresh = (): Saved => ({ sessions: 0, easy: 0, solved: 0, sure: false, met: [], acts: [], posters: [] })

/** One guest and what he needs. */
export interface RoundPlan {
  who: Who
  act: ActPlan
  letters: (e: Ending) => readonly Letter[]
  /** A letter that stands in the gap when the round begins. */
  open?: Letter
  /** Nobody has asked for anything yet: the letters may be tried first. */
  play?: boolean
  /** The bubble shows dots at first, so that the ears come before the eyes. */
  dots?: boolean
  lump?: Lump
}
const wishRound = (wish: Wish, ending: Ending, letters: readonly Letter[], more: Partial<RoundPlan> = {}): RoundPlan => ({ who: WISHERS[wish], act: { star: wish, helpers: [], endings: [ending], riddle: false }, letters: () => letters, ...more })

export class Memory {
  readonly data: Saved
  /** Blocks that had to be turned round this evening. */
  turned = 0
  private counted = false
  constructor(private g: Game) { this.data = { ...fresh(), ...g.load<Partial<Saved>>('theatre', {}) } }
  get first(): boolean { return this.data.sessions === 0 }
  /** From the third evening on everybody knows the eyebrow. */
  get knowsBrow(): boolean { return this.data.sessions >= 2 }
  private store(): void { this.g.save('theatre', this.data) }

  meet(e: Ending): void { if (!this.data.met.includes(e)) { this.data.met.push(e); this.store() } }
  /** The eyebrow has landed, so the evening counts, even if the child goes home now. */
  count(): void {
    if (this.counted) return
    this.counted = true
    const d = this.data
    if (d.sessions >= FIRST_SESSIONS.length) { if (this.turned <= 1) d.easy++; d.sure = this.turned === 0 }
    d.sessions++
    d.posters.unshift({ star: null, joins: [], wearer: 'zuhtu' })
    d.posters.length = Math.min(5, d.posters.length)
    this.store()
  }
  /** Tonight's poster, as it would look now. */
  poster(p: Poster): void { if (!this.counted) return; this.data.posters[0] = p; this.store() }
  solved(): void { this.data.solved++; this.store() }

  /** Tonight's three rounds. */
  plan(): RoundPlan[] {
    const { rnd } = this.g, d = this.data
    if (d.sessions < FIRST_SESSIONS.length) return FIRST_SESSIONS[d.sessions].map((w, i) => wishRound(w.wish, w.ending, w.letters, { open: w.open, play: i === 0, lump: w.lump ? (wordOf(w.lump, w.ending) as Lump) : undefined }))
    const wish = rnd.pick(WISHES), { ending } = spell(wish)
    const first = wishRound(wish, ending, realLetters(ending), { dots: true, open: wish === 'ay' ? 'T' : undefined })
    const riddle = d.easy >= 2, marks = riddle && d.solved >= 8 && d.sure ? 2 : 1, out = [first], guests = rnd.shuffle([...new Set(Object.values(WISHERS))].filter(w => w !== first.who))
    // Nothing comes twice in one evening, not even with its parts swapped. Yesterday's acts and the wish only come back if nothing else is left.
    let pool = allActs(riddle, marks)
    for (let i = 0; i < 2; i++) {
      const fresh = pool.filter(a => !d.acts.includes(name(a)) && ![a.star, ...a.helpers].includes(wish)), a = rnd.pick(fresh.length ? fresh : pool), need = [a.star, ...a.helpers].map(t => spell(t).ending), rest = (['UZ', 'AL', 'İL', 'AY'] as const).filter(e => !need.includes(e))
      const endings = rnd.shuffle(riddle && marks === 1 ? [...need, rnd.pick(rest)] : need)
      out.push({ who: guests[i], act: { ...a, endings, riddle }, letters: allLetters })
      pool = pool.filter(b => [b.star, ...b.helpers].every(t => t !== a.star && !a.helpers.includes(t)))
      d.acts.unshift(name(a))
    }
    d.acts.length = Math.min(10, d.acts.length)
    this.store()
    return out
  }
}
const name = (a: { star: string; helpers: readonly string[] }): string => [a.star, ...a.helpers].join('+')
