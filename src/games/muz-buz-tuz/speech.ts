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
  want(text: string, silent = false): void {
    this.task = text
    void this.g.instruct(text, { silent: true })
    this.owed = silent ? null : text
  }
  repeat(): void { if (this.task) this.speak(this.task, true) }
  forget(): void { this.owed = null; this.next = null }
  get quiet(): boolean { return !this.g.isTalking && !this.next && !this.owed }
  /** For lines that the kit speaks by itself. */
  async cheer(text?: string): Promise<void> { this.owed = this.next = null; this.current = { text: text ?? '', task: false }; await this.g.cheer(text) }

  private speak(text: string, task = text === this.owed): void {
    const mine = (this.current = { text, task })
    void this.g.say(text).then(() => {
      if (this.current !== mine) return
      this.current = null
      if (this.owed === text) this.owed = null
    })
  }
  private flush(now: number): void {
    if (this.g.isTalking) return
    const n = this.next
    if (n) {
      this.next = null
      if (now <= n.until && (!n.still || n.still())) { this.speak(n.text); return }
    }
    if (this.owed) this.speak(this.owed, true)
  }
}
