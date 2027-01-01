import type { Game, Pt } from '../../kit'
import { layout } from './layout'
import type { Loose } from './loose'

const SMALL = 0.41

/** Three places for things that nobody wants just now. */
export class Shelf {
  readonly slots: (Loose | null)[] = [null, null, null]
  private order: Loose[] = []
  /** Nothing here can be touched at the moment. */
  private resting = false
  onTap: (t: Loose) => void = () => {}
  /** A place that is taken by something else, like Dede's comb. */
  reserved = -1
  /** Called for everything that lands here. */
  onLand: (t: Loose) => void = () => {}
  /** No room: the one that has waited longest goes home. */
  onEvict: (t: Loose) => void = () => {}
  constructor(private g: Game) {
    g.onLayout(() => this.slots.forEach((t, i) => { if (t?.place === 'shelf' && !t.sprite.held) { t.sprite.stop(); const p = this.spot(i); t.sprite.at(p.x, p.y); t.sprite.scale = SMALL } }))
  }
  get things(): Loose[] { return this.slots.filter(t => !!t) }
  find(id: string): Loose | undefined { return this.things.find(t => t.id === id) }
  spot(i: number): Pt { const p = layout(this.g).shelf[i]; return { x: p.x, y: p.y + 4 } }
  /** Somewhere for a while: takes the place at once, flies there, and can be touched on arrival. */
  async put(t: Loose, o: { d?: number; height?: number } = {}): Promise<void> {
    let i = this.slots.findIndex((x, k) => !x && k !== this.reserved)
    if (i < 0) { const old = this.order[0]; i = this.slots.indexOf(old); this.take(old); this.onEvict(old) }
    this.slots[i] = t; this.order.push(t)
    const s = t.sprite
    await t.fly(() => this.spot(i), { d: o.d ?? 0.5, height: o.height ?? 140, scale: SMALL })
    if (this.slots[i] !== t || s.removed) return
    t.place = 'shelf'
    s.moveTo(this.g.layers.main)
    const at = this.spot(i); s.at(at.x, at.y); s.scale = SMALL
    s.setHit([-155, -160, 310, 320])
    void s.squash(0.22); this.g.sfx('drop', { pitch: 0.9 + i * 0.12 })
    t.tap ??= this.g.tap(s, () => this.onTap(t))
    this.onLand(t)
    t.touch(!this.resting)
  }
  /** Touches pass through everything that lies here, also through what lands later. */
  rest(on: boolean): void {
    this.resting = on
    for (const t of this.things) if (t.place === 'shelf') t.touch(!on)
  }
  /** Off the shelf. */
  take(t: Loose): void {
    const i = this.slots.indexOf(t)
    if (i >= 0) this.slots[i] = null
    this.order = this.order.filter(x => x !== t)
    t.touch(false); t.sprite.setHit(null)
    t.sprite.moveTo(this.g.layers.front)
  }
}
