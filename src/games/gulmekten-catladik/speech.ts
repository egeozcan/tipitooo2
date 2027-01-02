import type { Game } from '../../kit'
import type { Kind } from './nut-art'

/** One mouth for everybody: a task is heard as long as it is true, a reaction only when nobody is talking. Nothing ever queues up. */
export class Talk {
  private last = new Map<string, number>()
  /** Counts tasks and lines that belong to a moment; a task that still waits for its turn gives way to the next one. */
  private turn = 0
  /** Set by the board: whoever is named in a line hops. */
  named: (kinds: Kind[]) => void = () => {}
  constructor(readonly g: Game) {}

  /**
   * What the child should do now; Tipi repeats it when tapped. `after`: wait for the line that is being said.
   * `still`: is it (still) true? Asked at the moment of speaking, because a quick child may have done it by then.
   */
  task(line: string, kinds: Kind[] = [], o: { after?: boolean; still?: () => boolean } = {}): void {
    const { g } = this, holds = () => !o.still || o.still()
    if (!holds()) return
    const mine = ++this.turn
    this.remember(line)
    const speak = () => {
      void g.say(line)
      this.last.set(line, g.clock.now)
      if (kinds.length) g.after(0.5, () => this.named(kinds))
    }
    if (!o.after || !g.isTalking) return speak()
    void g.until(() => !g.isTalking || mine !== this.turn).then(() => { if (mine === this.turn && holds()) speak() })
  }
  /** Change what Tipi repeats without saying it now. */
  remember(line: string): void { void this.g.instruct(line, { silent: true }) }
  /** A line that belongs to the moment, whoever is talking. */
  tell(line: string): void { this.turn++; this.say(line) }
  private say(line: string): void { this.last.set(line, this.g.clock.now); void this.g.say(line) }
  /** A small remark: left out while somebody talks or when it was said less than `every` seconds ago. */
  remark(line: string, every = 14): boolean {
    const now = this.g.clock.now
    if (this.g.isTalking || now - (this.last.get(line) ?? -Infinity) < every) return false
    this.say(line)
    return true
  }
  private pending = 0
  /** A remark about something that lasts: while somebody is still talking it waits its turn, as long as it is true, but not for ever. */
  soon(line: string, still: () => boolean, every = 14): void {
    const { g } = this, mine = ++this.pending, latest = g.clock.now + 6, over = () => mine !== this.pending || !still() || g.clock.now > latest
    if (!g.isTalking) { this.remark(line, every); return }
    void g.until(() => !g.isTalking || over()).then(() => g.wait(0.2)).then(() => { if (!over()) this.remark(line, every) })
  }
  /** Two stubborn ones answering each other. */
  quarrel(a: string, b: string): boolean {
    if (!this.remark(a, 20)) return false
    this.pending++
    void this.g.say(b, { queue: true })
    return true
  }
}
