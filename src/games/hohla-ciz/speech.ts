import type { Game } from '../../kit'

/**
 * One speaker at a time. A line that matters now cuts the others off; everything else waits for its turn
 * and is dropped when that would come too late to fit the picture. Every line has a budget: once per window or once per ride.
 */
export class Speech {
  private used = new Map<string, number>()
  private perWindow = new Set<string>()
  private waiting: { text: string; until: number } | null = null
  private last = { text: '', at: -9 }
  constructor(private g: Game) { g.tick(() => this.look()) }

  newWindow(): void { for (const t of this.perWindow) this.used.delete(t); this.perWindow.clear(); this.waiting = null }
  private speak(text: string): void { this.waiting = null; this.last = { text, at: this.g.clock.now }; void this.g.say(text) }
  /** Returns whether the line still had a turn left. `asked`: the child wants to hear it, so no budget counts. */
  say(text: string, o: { now?: boolean; times?: number; ride?: boolean; instruct?: boolean; asked?: boolean } = {}): boolean {
    if (o.instruct) void this.g.instruct(text, { silent: true })
    // Drumming on Tipi does not chop the sentence up.
    if (o.asked) { if (!this.g.isTalking || this.last.text !== text || this.g.clock.now - this.last.at > 1.5) this.speak(text); return true }
    const n = this.used.get(text) ?? 0
    if (n >= (o.times ?? 1)) return false
    this.used.set(text, n + 1)
    if (!o.ride) this.perWindow.add(text)
    if (o.now || !this.g.isTalking) this.speak(text); else this.waiting = { text, until: this.g.clock.now + 1.5 }
    return true
  }
  private look(): void {
    const w = this.waiting
    if (!w) return
    if (this.g.clock.now > w.until) this.waiting = null
    else if (!this.g.isTalking) this.speak(w.text)
  }
}
