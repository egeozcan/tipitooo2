import type { Game } from '../../kit'

/**
 * One speaker at a time. A line that matters now cuts the others off; everything else waits for its turn
 * and is dropped when that would come too late to fit the picture. Every line has a budget: once per window or once per ride.
 */
export class Speech {
  private used = new Map<string, number>()
  private perWindow = new Set<string>()
  private waiting: { text: string; until: number } | null = null
  constructor(private g: Game) { g.tick(() => this.look()) }

  newWindow(): void { for (const t of this.perWindow) this.used.delete(t); this.perWindow.clear(); this.waiting = null }
  said(text: string): boolean { return !!this.used.get(text) }
  /** Returns whether the line still had a turn left. */
  say(text: string, o: { now?: boolean; times?: number; ride?: boolean; instruct?: boolean } = {}): boolean {
    if (o.instruct) void this.g.instruct(text, { silent: true })
    const n = this.used.get(text) ?? 0
    if (n >= (o.times ?? 1)) return false
    this.used.set(text, n + 1)
    if (!o.ride) this.perWindow.add(text)
    if (o.now || !this.g.isTalking) { this.waiting = null; void this.g.say(text) } else this.waiting = { text, until: this.g.clock.now + 1.5 }
    return true
  }
  private look(): void {
    const w = this.waiting
    if (!w) return
    if (this.g.clock.now > w.until) this.waiting = null
    else if (!this.g.isTalking) { this.waiting = null; void this.g.say(w.text) }
  }
}
