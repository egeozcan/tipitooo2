import type { Move } from '../../kit'
import { GAP, geo, OLD, WET } from './layout'
import { L } from './lines'
import type { Saved } from './memory'
import type { Kind } from './objects'
import { Rope } from './props'
import { handMade } from './rules'
import { CAT_AHEAD, CAT_CELL } from './round'
import { addCat, flood, layOwn, Show, travel } from './show'
import type { Scene, World } from './world'

/** Painted stretches before the rope comes down; stretches before Tipi says what it is for. */
const ROPE_AFTER = 2, ROPE_SAID = 4

/** The child's own road: whatever the drum prints is right, as long as the child likes. Only the rope ends it. */
export class OwnRoad implements Scene {
  private painting = false
  private painted = 0
  private show: Show
  private rope: Rope | null = null
  private marvelled = false
  private ended: () => void = () => {}
  private over = false

  constructor(private w: World, private base: number) { this.show = new Show(w.g) }

  /** Resolves with the base of the road after the last stretch. */
  async play(kinds: Kind[]): Promise<number> {
    const { w } = this, { g } = w
    const done = new Promise<void>(r => { this.ended = r })
    this.kinds = kinds
    void g.instruct(L.tipi.own, { queue: true })
    await done
    return this.base + WET + GAP + OLD
  }
  private kinds: Kind[] = []

  // ------------------------------------------------------------------ touches

  move(): Move | null {
    const { w } = this, { roller } = w
    if (this.painting || this.over || roller.parked || !roller.atRest) return null
    // First more road, then the way out, in turns. While nobody needs help nobody sees this, so the test robot may leave.
    if (this.rope && (w.asked ? w.asked % 2 === 0 : this.painted > ROPE_AFTER)) {
      const h = this.rope.handle
      return { drag: [h, { x: h.x, y: geo(w.g).rope.y + 95 }] }
    }
    const first = w.tray.kinds[0]
    return roller.loads.every(l => !l) && first ? w.plugMove(roller.slotFor(roller.done), first) : w.pushMove(WET - roller.done)
  }
  grabbed(): boolean { if (!this.painting) return true; this.show.skip(); return false }
  open(): boolean { return !this.over }
  pushed(): boolean { return !this.painting && !this.over }
  point(): void {
    const { w } = this, rope = !!this.rope && w.asked % 2 === 0
    void w.g.instruct(rope ? L.tipi.rope : L.tipi.own, { silent: true })
    if (!rope && w.roller.loads.every(l => !l)) w.glow.show(w.roller.slotFor(w.roller.done), w.roller.origin + w.roller.done)
  }

  printed(cell: number): void {
    const { w } = this, cat = w.cats.find(c => c.onRoad && c.at === w.roller.origin + CAT_CELL)
    if (cat && cell + 1 >= CAT_CELL - CAT_AHEAD) cat.lift()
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
    const { w } = this, { g, street } = w, from = this.base + OLD
    this.painting = true
    const show = (this.show = new Show(g)), marks = this.marks(cells)
    w.letGo(); w.barrier.open(); w.street.mood('joy', 2, true); g.sfx('splash', { vol: 0.7 })
    if (handMade(marks) && !this.marvelled && cells === WET) {
      this.marvelled = true
      w.dudu.show({ mouth: 'twitch' }, 3.2); void w.dudu.art.hop(12)
      void g.say(L.dudu.never)
    }
    await flood(w, from, from + cells - 1, show)
    w.memory.addOwn(marks)
    this.painted++
    if (this.over) return
    if (this.painted === ROPE_AFTER) g.earn()
    this.base += WET
    layOwn(w, this.base)
    if (g.rnd.chance(0.5)) addCat(w, this.base + OLD + CAT_CELL)
    g.after(0.3, () => w.tray.set(g.rnd.shuffle(w.tray.kinds.length ? w.tray.kinds : this.kinds)))
    await travel(w, this.base, 0.9)
    if (this.over) return
    void w.barrier.close(this.base + OLD + WET)
    if (this.painted === ROPE_AFTER) this.letDown()
    if (this.painted === ROPE_SAID && !g.isTalking) void g.say(L.tipi.rope)
    w.roller.parked = false; this.painting = false
  }
  private letDown(): void {
    const { w } = this
    w.g.sfx('slideDown', { pitch: 1.4, vol: 0.5 })
    this.rope = new Rope(w.g, w.layers.rope, () => void this.leave(), () => w.touch())
    w.ropes.push(this.rope)
  }
  /** DÜÜÜT! What is printed is painted and kept, and the mayor comes. */
  private async leave(): Promise<void> {
    if (this.over) return
    const { w } = this, n = w.roller.done, painting = this.painting
    this.over = true
    w.letGo(); w.roller.settle(); w.roller.parked = true; w.roller.steam(14, 220); w.roller.jolt(18)
    w.street.mood('wow', 1.6)
    void this.rope?.away()
    this.show.skip()
    if (n > 0 && !painting) { await w.g.wait(0.25); this.painting = false; await this.paint(n) } else await w.g.wait(0.6)
    this.ended()
  }
}
