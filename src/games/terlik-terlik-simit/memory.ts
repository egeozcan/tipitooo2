import type { Game } from '../../kit'
import type { Kind, Mark } from './objects'
import { stepsFor } from './rules'

/** One print of a saved road; `null` stayed smooth. */
export type Saved = Mark | null
interface Book {
  /** Sessions whose three rounds are done, and how many of them moved the steps on. */
  done: number; level: number
  /** Steps of the next session, if it repeats. */
  again: number[] | null
  /** Steps this child has met, and the last pattern of each. */
  met: number[]; last: Record<string, string>
  /** The last own stretches, newest last, the finale's prints, and whether the cat has signed. */
  own: Saved[][]; finale: Saved[]; cat: boolean
  /** The ghost hand has shown once how to drive back along the own street. */
  shownBack: boolean
}
const empty = (): Book => ({ done: 0, level: 0, again: null, met: [], last: {}, own: [], finale: [], cat: false, shownBack: false })
/** Stretches of own road that are kept. */
const KEEP = 6

export class Memory {
  private book: Book
  /** This session's number, from 1. */
  readonly session: number
  readonly steps: number[]
  /** Objects this child has, in the order of their arrival, and the one that arrives today. */
  readonly kinds: Kind[]; readonly gift: Kind | undefined
  constructor(private g: Game) {
    this.book = { ...empty(), ...g.load<Partial<Book>>('yol', {}) }
    this.session = this.book.done + 1
    this.steps = this.book.again ?? stepsFor(this.book.level + 1, g.rnd)
    this.kinds = ['terlik', 'simit', 'balik', 'el']
    if (this.session > 5) this.kinds.push('tava')
    if (this.session > 8) this.kinds.push('tarak')
    this.gift = this.session === 5 ? 'tava' : this.session === 8 ? 'tarak' : undefined
  }
  get own(): Saved[][] { return this.book.own }
  get finale(): Saved[] { return this.book.finale }
  get cat(): boolean { return this.book.cat }
  get shownBack(): boolean { return this.book.shownBack }
  isFresh(step: number): boolean { return !this.book.met.includes(step) }
  lastUnit(step: number): string | undefined { return this.book.last[step] }

  played(step: number, unit: string): void { this.book.met = [...new Set([...this.book.met, step])]; this.book.last[step] = unit; this.write() }
  /** Three rounds are over. When help had to jump in twice, the same steps come once more, but only once. */
  roundsDone(helped: number): void {
    const repeat = helped >= 2 && !this.book.again
    this.book.again = repeat ? this.steps : null
    this.book.done++
    if (!repeat) this.book.level++
    this.write()
  }
  addOwn(marks: Saved[]): void { this.book.own = [...this.book.own, marks].slice(-KEEP); this.write() }
  addFinale(marks: Saved[]): void { this.book.finale = marks; this.book.cat = true; this.write() }
  backShown(): void { this.book.shownBack = true; this.write() }
  private write(): void { this.g.save('yol', this.book) }
}
