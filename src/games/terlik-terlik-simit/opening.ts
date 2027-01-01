import type { Move } from '../../kit'
import { GAP, geo, OLD, SPAN, WET } from './layout'
import { L } from './lines'
import type { Saved } from './memory'
import { Show, travel } from './show'
import type { Scene, World } from './world'

/** Seconds without a touch before the machine drives on to work. */
const STAY = 8
/** The session in which the ghost hand shows that one can drive back. */
const SHOW_BACK = 3

/**
 * The child's own street: everything printed on earlier days, still painted and playable, left of today's works.
 * Pulling the machine back shows older stretches; pushing it on leads to the works.
 */
export class OwnStreet implements Scene {
  private readonly last: number
  private readonly first: number
  private busy = false
  private quiet = 0
  private leave: () => void = () => {}
  private left: Show

  constructor(private w: World, private home: number) {
    const { memory, street } = w, end = home - GAP
    const row: Saved[] = [...memory.own.flat(), ...memory.finale, ...(memory.cat ? ['kedi' as const] : [])]
    row.forEach((mark, i) => street.set(end - row.length + i, mark ? { mark, paint: true, look: i } : {}))
    this.last = end - SPAN
    this.first = Math.min(this.last, end - row.length)
    this.left = new Show(w.g)
  }
  static exists(w: World): boolean { return w.memory.own.length > 0 }

  /** Stand on the newest stretch before the session begins. */
  open(): boolean { return false }
  start(): void { const { street, roller } = this.w; street.scroll = this.last; roller.begin(this.home + OLD, this.home - this.last) }
  /** Come back from the works. */
  async back(): Promise<void> { this.busy = true; await this.slideTo(this.last); this.busy = false }
  /** Resolves when the child, or the clock, wants to go on. */
  async visit(): Promise<void> {
    const { w } = this, { g } = w
    this.quiet = 0
    const go = new Promise<void>(r => { this.leave = r }), off = g.tick(dt => { if (w.still < this.quietSeen) this.quiet = 0; this.quietSeen = w.still; if (!g.input.busy && !this.busy && (this.quiet += dt) > STAY) this.leave() })
    void g.instruct(L.tipi.street)
    await go
    off(); this.busy = true
  }
  private quietSeen = 0

  move(): Move | null {
    const { w } = this
    if (this.busy) return null
    const x = w.roller.x, y = geo(w.g).hub
    if (this.teach) return { drag: [{ x, y }, { x: x - geo(w.g).cell * 2, y }] }
    return w.pushMove(3)
  }
  /** Once in a lifetime the hand shows the way back. */
  get teach(): boolean { const m = this.w.memory; return m.session >= SHOW_BACK && !m.shownBack && this.w.street.scroll > this.first }
  grabbed(): boolean { return !this.busy }
  pushed(): boolean { if (!this.busy) this.leave(); return false }
  pulledBack(): void { if (!this.busy) void this.further() }
  private async further(): Promise<void> {
    const { w } = this, to = Math.max(this.first, w.street.scroll - WET)
    w.memory.backShown()
    if (to >= w.street.scroll) return
    this.busy = true; w.letGo()
    await this.slideTo(to)
    this.busy = false; this.quiet = 0
  }
  private async slideTo(to: number): Promise<void> {
    const { street, roller } = this.w, d = 0.9
    void street.slide(to, d)
    await roller.driveTo(to - this.home, d)
  }
  sang(): void { this.quiet = 0 }
  /** On to today's works. */
  async toWork(): Promise<void> { await travel(this.w, this.home, this.left.skipped ? 0.8 : 1.4) }
}
