import type { Game } from '../../kit'
import { L } from './lines'

const DONDU: ReadonlySet<string> = new Set(Object.values(L.dondu))

/** One line per event: tasks cut in, remarks are dropped while somebody talks, and jokes come once a session. */
export class Talk {
  private told = new Set<string>()
  private last = ''
  constructor(private g: Game) {}
  get dondu(): boolean { return this.g.isTalking && DONDU.has(this.last) }
  /** What to do next. `queue`: let the line before it finish. `still`: left out if that is no longer so when its turn comes. */
  task(line: string, queue = false, still?: () => boolean): Promise<void> { this.last = line; return this.g.instruct(line, { queue, still }) }
  /** What Tipi repeats from now on, without saying it now. */
  quietTask(line: string): void { void this.g.instruct(line, { silent: true }) }
  say(line: string, queue = false): void { this.last = line; void this.g.say(line, { queue }) }
  /** Said only if nobody is talking. */
  remark(line: string): boolean {
    if (this.g.isTalking) return false
    this.say(line)
    return true
  }
  /** A remark that is funny once a session. */
  once(line: string): void { if (!this.told.has(line) && this.remark(line)) this.told.add(line) }
  /** Like `once`, but important enough to cut in. */
  onceNow(line: string): void { if (!this.told.has(line)) { this.told.add(line); this.say(line) } }
  /** Praise for a round; the kit says it, so that it can play its jingle with it. */
  cheer(line: string): Promise<void> { this.last = line; return this.g.cheer(line) }
}
