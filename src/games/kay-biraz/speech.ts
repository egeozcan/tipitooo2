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
  /** A number is being spoken. */
  counting = false
  private next: (() => void)[] = []
  constructor(private g: Game) {}

  line(text: string, o: { queue?: boolean } = {}): void { this.enter(() => this.speak(text, false), !!o.queue) }
  /**
   * Speak a number. `each`: one of a row that is counted aloud, so it waits for the numbers before it and none is
   * skipped. Without it (how long the sofa is now) only the newest matters. `brisk`: it cuts off the number before it,
   * as in a quick count where every number has had its moment.
   */
  count(n: number, o: { queue?: boolean; each?: boolean; brisk?: boolean } = {}): void {
    if (o.brisk) { this.next = []; this.counting = false }
    this.enter(() => this.speak(L.sayan.n[Math.max(1, Math.min(10, n)) - 1], true), !!o.queue || (!!o.each && this.counting))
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
