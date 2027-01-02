import type { Game } from '../../kit'

/** One mouth for the whole fair: small talk never interrupts anybody and never repeats itself within a few seconds. */
export class Talk {
  private last = new Map<string, number>()
  constructor(private g: Game) {}
  /** Something worth hearing now: cuts off whoever speaks. `key`: what the pause is for, when each of them has his own words for the same thing. */
  say(line: string, pause = 6, key = line): boolean {
    if (this.g.clock.now - (this.last.get(key) ?? -99) < pause) return false
    this.last.set(key, this.g.clock.now)
    void this.g.say(line)
    return true
  }
  /** Small talk: only if nobody is speaking. */
  chat(line: string, pause = 6, key = line): boolean { return !this.g.isTalking && this.say(line, pause, key) }
}
