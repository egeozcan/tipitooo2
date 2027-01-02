import type { Game } from '../../kit'

/**
 * One voice at a time. A line that answers a touch interrupts; everything else needs silence:
 * the line of the round waits for it, small remarks are dropped.
 */
export class Speech {
  private waiting: { text: string; until: number } | null = null
  private current = ''
  constructor(private g: Game) { g.tick((_dt, now) => this.flush(now)) }

  answer(text: string): void {
    if (this.g.isTalking && this.current === text) return
    this.current = text
    void this.g.say(text)
  }
  aside(text: string): void { if (!this.g.isTalking && !this.waiting) this.answer(text) }
  /** Say it as soon as it is quiet, but no later than in `sec` seconds. */
  soon(text: string, sec = 4): void { this.waiting = { text, until: this.g.clock.now + sec } }
  /** The line of the round: what Tipi repeats when asked. */
  round(text: string): void { void this.g.instruct(text, { silent: true }); this.soon(text, 9) }
  drop(): void { this.waiting = null }

  private flush(now: number): void {
    const w = this.waiting
    if (!w) return
    if (now > w.until) this.waiting = null
    else if (!this.g.isTalking) { this.waiting = null; this.answer(w.text) }
  }
}
