import type { Game } from '../../kit'

/** What matters more: success, instructions, wishes, rooms, passengers. */
export const PRIO = { success: 5, task: 4, wish: 3, room: 2, chat: 1 } as const

interface Line { text: string; prio: number; valid?: () => boolean }
/**
 * One mouth for the whole train. Success cuts everybody off; tasks and wishes wait for their turn (only the most
 * important one is kept); remarks about rooms and by passengers are dropped unless it has been quiet for a while.
 * Only Tipi's answer to a tap comes from the kit.
 */
export class Speech {
  private now: Line | null = null
  private next: Line | null = null
  private turn = 0
  private quietSince = -9
  constructor(private g: Game) {}

  say(text: string, prio: number, valid?: () => boolean): boolean {
    const line = { text, prio, valid }
    if (prio <= PRIO.room) {
      if (this.now || this.next || this.g.isTalking || this.g.clock.now - this.quietSince < (prio === PRIO.room ? 2 : 1)) return false
    } else if (this.now && prio < PRIO.success && this.now.prio > PRIO.room) {
      if (!this.next || this.next.prio <= prio) this.next = line
      return true
    }
    if (prio === PRIO.success) this.next = null
    this.speak(line)
    return true
  }
  /** Forget what has not been said yet: the situation is over. */
  drop(): void { this.next = null }
  get talking(): boolean { return !!this.now }

  private speak(line: Line): void {
    const mine = ++this.turn
    this.now = line
    void this.g.say(line.text).then(() => {
      if (mine !== this.turn) return
      this.now = null; this.quietSince = this.g.clock.now
      const next = this.next
      this.next = null
      if (next) this.g.after(0.35, () => { if (mine === this.turn && (next.valid?.() ?? true)) this.speak(next) })
    })
  }
}
