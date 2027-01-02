import type { Move } from '../../kit'
import { geo, OLD, SPAN, WET } from './layout'
import { L } from './lines'
import type { Saved } from './memory'
import { Rope } from './props'
import { handMade } from './rules'
import { CAT_CELL, flood, layOwn, liftCat, makeWay, nextCat, Show, travel } from './show'
import type { Scene, World } from './world'

/** Painted stretches before the rope comes down, before Tipi first says what it is for, and between two times she says it. */
const ROPE_AFTER = 2, ROPE_SAID = 3, ROPE_AGAIN = 3
/** After so many the child has seen it all: the first help, not only the second, shows the rope. */
const ROPE_FIRST = 6

/** The child's own road: whatever the drum prints is right, as long as the child likes. Only the rope ends it. */
export class OwnRoad implements Scene {
  private painting = false
  private painted = 0
  private show: Show
  private rope: Rope | null = null
  private sayAt = ROPE_SAID
  private marvelled = false
  private ended: () => void = () => {}
  private over = false

  constructor(private w: World, private base: number) { this.show = new Show(w.g) }

  /** Resolves with the base of the road after the last stretch. */
  async play(): Promise<number> {
    const done = new Promise<void>(r => { this.ended = r })
    void this.w.g.instruct(L.tipi.own, { queue: true })
    await done
    return this.base + SPAN
  }

  // ------------------------------------------------------------------ touches

  move(): Move | null {
    const { w } = this, { roller } = w
    if (this.painting || this.over || roller.parked) return null
    if (!roller.atRest) return w.pushMove(WET - roller.pos)
    // While nobody needs help nobody sees this, so the test robot may leave.
    if (this.rope && (w.asked ? this.wayOut : this.painted > ROPE_AFTER)) {
      const h = this.rope.handle
      return { drag: [h, { x: h.x, y: geo(w.g).rope.y + 95 }] }
    }
    const first = w.tray.kinds[0]
    return roller.loads.every(l => !l) && first ? w.plugMove(roller.slotFor(roller.done), first) : w.pushMove(WET - roller.done)
  }
  grabbed(): boolean { if (!this.painting) return true; this.show.skip(); return false }
  open(): boolean { return !this.over }
  pushed(): boolean { return !this.painting && !this.over }
  /** Help shows more road and the way out in turns. Later on it begins with the way out. */
  private get wayOut(): boolean { return !!this.rope && (this.w.asked + (this.painted >= ROPE_FIRST ? 1 : 0)) % 2 === 0 }
  point(waiting: boolean): void {
    const { w } = this, rope = this.wayOut
    if (rope) this.rope!.sway()
    void w.g.instruct(rope ? L.tipi.rope : L.tipi.own, { silent: !rope || !waiting || w.g.isTalking })
    if (!rope && w.roller.loads.every(l => !l)) w.glow.show(w.roller.slotFor(w.roller.done), w.roller.origin + w.roller.done)
  }

  printed(cell: number): void {
    const { w } = this
    makeWay(w, cell)
    // Every second stretch one of the objects offers itself, for those who would never think of changing.
    if (cell === 2 && this.painted % 2 === 1) {
      const idle = w.tray.kinds.filter(k => !w.roller.loads.includes(k))
      if (idle.length) void w.tray.volunteer(w.g.rnd.pick(idle))
    }
  }
  arrived(): void { void this.paint(WET) }

  // ------------------------------------------------------------------ paint and on

  private marks(n: number): Saved[] { return Array.from({ length: WET }, (_, i) => (i < n ? this.w.street.at(this.base + OLD + i).mark ?? null : null)) }
  private async paint(cells: number): Promise<void> {
    const { w } = this, { g } = w, from = this.base + OLD
    this.painting = true
    const show = (this.show = new Show(g)), marks = this.marks(cells)
    w.letGo(); w.barrier.open(); w.street.mood('joy', 2, true); g.sfx('splash', { vol: 0.7 })
    if (handMade(marks) && !this.marvelled && cells === WET && !g.isTalking) {
      this.marvelled = true
      w.dudu.show({ mouth: 'twitch' }, 3.2); void w.dudu.art.hop(12)
      void g.say(L.dudu.never)
    }
    await flood(w, from, from + cells - 1, show)
    w.memory.addOwn(marks)
    this.painted++
    if (this.over) return
    if (this.painted === ROPE_AFTER) g.earn()
    // Nobody tears the rope out of a hand that is still pulling.
    if (this.rope?.held) { await g.until(() => !this.rope!.held); if (this.over) return }
    this.base += WET
    layOwn(w, this.base)
    // As long as she can still be seen on the kerb, she can't be lying further on, too.
    if (w.cats.every(c => c.riding) && g.rnd.chance(0.5)) nextCat(w, this.base + OLD + CAT_CELL)
    g.after(0.3, () => w.tray.set(g.rnd.shuffle(w.tray.kinds)))
    void this.rope?.ride(this.base)
    await travel(w, this.base, 0.9)
    if (this.over) return
    void w.barrier.close(this.base + OLD + WET)
    if (this.painted === ROPE_AFTER) this.letDown()
    w.roller.parked = false; this.painting = false
    if (this.painted >= this.sayAt) { this.sayAt = this.painted + ROPE_AGAIN; void this.remind() }
  }
  /** What the rope is for. Waits until nobody is talking, so that it is never lost. */
  private async remind(): Promise<void> {
    const { g } = this.w
    await g.until(() => this.over || (!g.isTalking && !this.painting))
    if (this.over) return
    this.rope?.sway()
    void g.say(L.tipi.rope)
  }
  private letDown(): void {
    const { w } = this
    w.g.sfx('slideDown', { pitch: 1.4, vol: 0.5 })
    this.rope = new Rope(w.g, w.street, w.layers.rope, this.base, () => void this.leave(), () => w.touch())
    w.rope = this.rope
  }
  /** DÜÜÜT! What is printed is painted and kept, and the mayor comes. */
  private async leave(): Promise<void> {
    if (this.over) return
    const { w } = this, n = w.roller.done, painting = this.painting
    this.over = true
    w.letGo(); w.roller.settle(); w.roller.parked = true; w.roller.steam(14, 220); w.roller.jolt(18)
    w.street.mood('wow', 1.6); w.barrier.open()
    for (const c of w.cats) liftCat(w, c)
    void this.rope?.away().then(() => { w.rope = null })
    this.show.skip()
    if (n > 0 && !painting) { await w.g.wait(0.25); this.painting = false; await this.paint(n) } else await w.g.wait(0.6)
    this.ended()
  }
}
