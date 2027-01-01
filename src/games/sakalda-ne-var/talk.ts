import type { Game } from '../../kit'

/** One voice at a time: whoever speaks finishes. A line comes at once, waits its turn for a moment, or not at all. */
export class Talk {
  private line: { text: string; until: number }[] = []
  constructor(private g: Game) { g.tick((_dt, now) => this.next(now)) }
  /** Small remarks: dropped when somebody is speaking. */
  say(text: string): void { if (!this.g.isTalking && !this.line.length) void this.g.say(text) }
  /** May wait up to `patience` seconds for its turn. */
  wait(text: string, patience = 1.6): void {
    if (this.g.isTalking || this.line.length) this.line.push({ text, until: this.g.clock.now + patience })
    else void this.g.say(text)
  }
  /** The task: Tipi says it when it is his turn and repeats it when he is tapped. */
  task(text: string, patience = 8): void { void this.g.instruct(text, { silent: true }); this.wait(text, patience) }
  /** The moment has passed for everything that still waits. */
  clear(): void { this.line = [] }
  private next(now: number): void {
    while (this.line.length && this.line[0].until < now) this.line.shift()
    if (this.line.length && !this.g.isTalking) void this.g.say(this.line.shift()!.text)
  }
}
