import type { Game } from '../../kit'
import { L } from './lines'

/**
 * One mouth for the whole parlour. A new line cuts off the current one and everything that was waiting,
 * but a number is always spoken to its end. The queue is kept here and not in the kit, whose queued
 * lines would still turn up after a newer line has taken their place.
 */
export class Speech {
  private turn = 0
  private busy = false
  private counting = false
  private next: (() => void)[] = []
  constructor(private g: Game) {}

  line(text: string, o: { queue?: boolean } = {}): void { this.enter(() => this.speak(text, false), !!o.queue) }
  /** Say it, and make it what Tipi repeats. */
  task(text: string, o: { queue?: boolean; silent?: boolean } = {}): void {
    void this.g.instruct(text, { silent: true })
    if (!o.silent) this.line(text, o)
  }
  /** Speak a number. When they come too fast, the ones between are skipped, never the last. */
  count(n: number, o: { queue?: boolean } = {}): void {
    this.enter(() => this.speak(L.sayan.n[Math.max(1, Math.min(10, n)) - 1], true), !!o.queue)
  }
  get talking(): boolean { return this.busy }

  private enter(run: () => void, queue: boolean): void {
    if (!this.busy) { run(); return }
    if (!queue) this.next = []
    if (queue || this.counting) this.next.push(run)
    else run()
  }
  private speak(text: string, number: boolean): void {
    const mine = ++this.turn
    this.busy = true; this.counting = number
    void this.g.say(text).then(() => {
      if (mine !== this.turn) return
      this.busy = this.counting = false
      this.next.shift()?.()
    })
  }
}
