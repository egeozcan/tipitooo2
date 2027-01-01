import type { Game } from '../../kit'
import { L } from './lines'
import type { PastryId } from './pastries'

/** One line at a time: a gag beats a wish, a wish beats Tipi. What loses waits, unless it is stale by then. */
const RANK = { tipi: 1, wish: 2, gag: 3 } as const
type Rank = keyof typeof RANK

export class Talk {
  private now: Rank | null = null
  private waiting: { rank: Rank; text: string } | null = null
  constructor(private g: Game) {}

  say(rank: Rank, text: string): void {
    if (this.g.isTalking && this.now && RANK[this.now] > RANK[rank]) {
      if (!this.waiting || RANK[this.waiting.rank] <= RANK[rank]) this.waiting = { rank, text }
      return
    }
    this.now = rank
    const mine = rank === 'tipi' ? this.g.instruct(text) : this.g.say(text)
    void mine.then(() => {
      if (this.g.isTalking) return
      const next = this.waiting
      this.now = null; this.waiting = null
      if (next) this.say(next.rank, next.text)
    })
  }
  /** The child is doing something: what has not been said yet is old news. */
  drop(): void { this.waiting = null }
  get busy(): boolean { return this.g.isTalking }
}
/** What a guest says, all in one voice: the grown-ups have their own lines, the two small ones share theirs. */
export const linesOf = (who: PastryId) => (who === 'ekler' || who === 'kurabiye' ? L[who] : L.misafir)
/** Roughly how long a line takes, to keep a gag going while it is spoken. */
export const lasts = (text: string): number => Math.min(2.8, 0.4 + text.length * 0.066)
