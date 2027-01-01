import type { Game } from '../../kit'

/** One voice at a time: whoever speaks finishes. A line comes at once, waits its turn for a moment, or not at all. */
export class Talk {
  private line: { text: string; until: number }[] = []
  private last = ''
  constructor(private g: Game) { g.tick((_dt, now) => this.next(now)) }
  /** Small remarks: dropped when somebody is speaking. */
  say(text: string): void { if (this.quiet) this.speak(text) }
  /** May wait up to `patience` seconds for its turn. */
  wait(text: string, patience = 1.6): void {
    if (this.g.isTalking || this.line.length) this.line.push({ text, until: this.g.clock.now + patience })
    else this.speak(text)
  }
  /** The task: Tipi says it when it is his turn and repeats it when he is tapped. */
  task(text: string, patience = 8): void { void this.g.instruct(text, { silent: true }); this.wait(text, patience) }
  /** Takes back what is still waiting to be said. Returns whether it was. */
  unsay(text: string): boolean { const n = this.line.length; this.line = this.line.filter(l => l.text !== text); return this.line.length < n }
  /** Is this being said just now? */
  saying(text: string): boolean { return this.g.isTalking && this.last === text }
  /** Nobody speaks, and nobody is waiting to. */
  get quiet(): boolean { return !this.g.isTalking && !this.line.length }
  /** The moment has passed for everything that still waits. */
  clear(): void { this.line = [] }
  private speak(text: string): void { this.last = text; void this.g.say(text) }
  private next(now: number): void {
    while (this.line.length && this.line[0].until < now) this.line.shift()
    if (this.line.length && !this.g.isTalking) this.speak(this.line.shift()!.text)
  }
}
