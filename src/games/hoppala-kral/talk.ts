import type { Game } from '../../kit'
import { L } from './lines'

/** Chatter never cuts an instruction; everything else is cut by what is newer. */
export class Talk {
  private important = false
  private said = new Map<string, number>()
  private speaker: 'kral' | 'other' = 'other'
  constructor(private g: Game) {}
  /** Something the child should hear. */
  instruct(line: string, o: { queue?: boolean } = {}): void {
    void this.g.instruct(line, o)
    this.important = true; this.speaker = 'other'
  }
  /** Somebody is telling the child what to do. */
  get teaching(): boolean { return this.g.isTalking && this.important }
  /** The child has done it: whatever is still being said may be cut. */
  obeyed(): void { this.important = false }
  /** What Tipi says when tapped, without saying it now. */
  prepare(line: string): void { void this.g.instruct(line, { silent: true }) }
  /** A remark of somebody in the palace. Not again within `rest` seconds. `queue`: after what is being said. */
  remark(line: string, rest = 9, queue = false): boolean {
    const { g } = this, last = this.said.get(line) ?? -99
    if ((this.teaching && !queue) || g.clock.now - last < rest) return false
    this.important = false; this.said.set(line, g.clock.now)
    this.speaker = Object.values(L.kral).some(v => v === line) || Object.values(L.kral.wears).some(v => v === line) ? 'kral' : 'other'
    void g.say(line, { queue })
    return true
  }
  get kingTalks(): boolean { return this.g.isTalking && this.speaker === 'kral' }
}
