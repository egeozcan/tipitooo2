import type { Game } from '../../kit'

/**
 * One mouth for the whole theatre. New words cut in, with one exception: a wish that nobody has heard to its end yet
 * is finished first. A wish that was cut off comes again as soon as it is quiet.
 */
export class Speech {
  private current: { text: string; task: boolean } | null = null
  /** The task that has not been heard to the end. */
  private owed: string | null = null
  private next: { text: string; until: number; still?: () => boolean } | null = null
  private last = { text: '', at: -99 }
  /** What Tipi repeats. */
  task = ''
  constructor(private g: Game) { g.tick((_dt, now) => this.flush(now)) }

  /** Cuts in. */
  now(text: string): void { this.next = null; this.speak(text) }
  /** A word that has just popped up. `still`: whether it stands there even now. */
  word(text: string, still: () => boolean): void {
    if (this.current?.task && this.owed === this.current.text) { this.soon(text, 3.5, still); return }
    this.now(text)
  }
  /** As soon as it is quiet, or never. */
  soon(text: string, within = 3, still?: () => boolean): void { this.next = { text, until: this.g.clock.now + within, still } }
  /** What has to be done now. */
  want(text: string): void { this.set(text); this.owed = text }
  /** The same without insisting: the first word of the child may cut it off. */
  invite(text: string): void { this.set(text); this.now(text) }
  private set(text: string): void { this.task = text; void this.g.instruct(text, { silent: true }) }
  /** A wish that was talked over the first time comes once more when it is quiet. */
  owe(): void { if (this.task) this.owed = this.task }
  repeat(): void { if (this.task) this.speak(this.task, true) }
  forget(): void { this.owed = null; this.next = null }
  get quiet(): boolean { return !this.g.isTalking && !this.current && !this.next && !this.owed }
  /** Just heard to its end: no need to say it again. */
  fresh(text: string): boolean { return this.last.text === text && this.g.clock.now - this.last.at < 5 }
  /** For lines that the kit speaks by itself. */
  async cheer(text?: string): Promise<void> { this.owed = this.next = null; this.current = null; await this.g.cheer(text) }

  private speak(text: string, task = text === this.owed): void {
    const mine = (this.current = { text, task })
    void this.g.say(text).then(() => {
      if (this.current !== mine) return
      this.current = null; this.last = { text, at: this.g.clock.now }
      if (this.owed === text) this.owed = null
    })
  }
  private flush(now: number): void {
    if (this.g.isTalking || this.current) return
    const n = this.next
    if (n) {
      this.next = null
      if (now <= n.until && (!n.still || n.still())) { this.speak(n.text); return }
    }
    if (this.owed) this.speak(this.owed, true)
  }
}
