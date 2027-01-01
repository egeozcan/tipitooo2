import type { Game } from '../../kit'
import type { Kind } from './nut-art'

/** One mouth for everybody: a task is always heard, a reaction only when nobody is talking. Nothing ever queues up. */
export class Talk {
  private last = new Map<string, number>()
  /** Set by the board: whoever is named in a line hops. */
  named: (kinds: Kind[]) => void = () => {}
  constructor(readonly g: Game) {}

  /** What the child should do now; Tipi repeats it when tapped. `after`: wait for the line that is being said. */
  task(line: string, kinds: Kind[] = [], o: { after?: boolean } = {}): void {
    void this.g.instruct(line, { queue: o.after })
    this.last.set(line, this.g.clock.now)
    if (kinds.length) this.g.after(0.5, () => this.named(kinds))
  }
  /** Change what Tipi repeats without saying it now. */
  remember(line: string): void { void this.g.instruct(line, { silent: true }) }
  /** A line that belongs to the moment, whoever is talking. */
  tell(line: string): void { this.last.set(line, this.g.clock.now); void this.g.say(line) }
  /** A small remark: left out while somebody talks or when it was said less than `every` seconds ago. */
  remark(line: string, every = 14): boolean {
    const now = this.g.clock.now
    if (this.g.isTalking || now - (this.last.get(line) ?? -Infinity) < every) return false
    this.tell(line)
    return true
  }
  /** Two stubborn ones answering each other. */
  quarrel(a: string, b: string): boolean {
    if (!this.remark(a, 20)) return false
    void this.g.say(b, { queue: true })
    return true
  }
}
