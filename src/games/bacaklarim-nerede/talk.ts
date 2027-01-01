import type { Game } from '../../kit'
import { L } from './lines'
import type { Still } from './still'
import type { Piece } from './wall'
import type { Who } from './people'

/** Who says what, and when to keep quiet: remarks keep four seconds apart, never talk over anybody, and stop when nobody plays. */
export class Talk {
  private last = -9
  private heard = new Map<string, number>()
  constructor(private g: Game, private still: Still) {}
  /** A line that belongs to the story. */
  now(text: string): Promise<void> { this.last = this.g.clock.now; return this.g.say(text) }
  /** A line of the story that lets whoever is speaking finish. Left out if it is no longer true by then; `begins` runs if it had to wait and its turn has come. */
  after(text: string, still: () => boolean = () => true, begins?: () => void): void {
    this.last = this.g.clock.now
    void this.g.say(text, { queue: true, still: () => { if (!still()) return false; this.last = this.g.clock.now; begins?.(); return true } })
  }
  /** A remark in passing. */
  comment(text: string, gap = 4): void {
    const now = this.g.clock.now
    if (this.g.isTalking || now - this.last < gap || this.still.sec > 15) return
    // The same joke only comes back after a while.
    if (now - (this.heard.get(text) ?? -99) < 16) return
    this.heard.set(text, now)
    void this.now(text)
  }
  /** A body complains about its neighbour, if the line is theirs to say. */
  stack(body: Piece, other: Piece): void {
    const kid = (w: Who) => w === 'suna' || w === 'ece' || w === 'can'
    if (other.part === 'body') { if (kid(body.who) || kid(other.who)) this.comment(L.cocuk.hello) }
    else if (body.row === 1) { if (body.who === 'naciye') this.comment(L.naciye.head) }
    else if (body.who === 'can' && other.who === 'riza') this.comment(L.can.train)
    else if (body.who === 'naciye' && other.who === 'suna') this.comment(L.naciye.bike)
    else if (body.who === 'naciye' && (other.who === 'ece' || other.who === 'can')) this.comment(L.naciye.skate)
  }
}
