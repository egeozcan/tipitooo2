import type { Game } from '../../kit'

/** Who may interrupt whom. */
export const RANK = { sleep: 1, lump: 2, tipi: 3 } as const
export type Rank = (typeof RANK)[keyof typeof RANK]

/** One mouth for everybody: a line is only heard if nobody of the same rank or higher is talking. */
export class Speech {
  private rank: number = 0
  private last = new Map<string, number>()
  constructor(private g: Game) {}

  /** Say a line unless somebody more important is talking. `every`: not again within that many seconds. */
  say(rank: Rank, line: string, o: { every?: number; force?: boolean } = {}): boolean {
    const now = this.g.clock.now
    if (now - (this.last.get(line) ?? -Infinity) < (o.every ?? 0)) return false
    if (this.g.isTalking && !o.force && rank <= this.rank) return false
    this.last.set(line, now)
    this.speak(rank, line)
    return true
  }
  /** A new task: always heard, and what Tipi repeats when tapped. */
  task(line: string, o: { silent?: boolean } = {}): void {
    void this.g.instruct(line, { silent: true })
    if (!o.silent) this.say(RANK.tipi, line, { force: true })
  }
  /** Two people answering each other. */
  quarrel(a: string, b: string): void {
    if (this.g.isTalking && this.rank >= RANK.lump) return
    this.speak(RANK.lump, a)
    void this.g.say(b, { queue: true })
  }
  /** Seconds since a line was last heard. */
  since(line: string): number { return this.g.clock.now - (this.last.get(line) ?? -Infinity) }
  /** Tipi's praise at the end of a round, with the kit's jingle. */
  async cheer(line?: string): Promise<void> {
    this.rank = RANK.tipi
    await this.g.cheer(line)
  }
  private speak(rank: Rank, line: string): void {
    this.rank = rank
    void this.g.say(line)
  }
}
