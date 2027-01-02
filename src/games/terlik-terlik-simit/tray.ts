import { type DragControl, type Game, type Pt, type Sprite } from '../../kit'
import { geo } from './layout'
import { objectArt, type Kind } from './objects'
import { bowArt, trayArt } from './scenery'
import { markSound } from './sound'
import type { Place } from './roller'

interface Item { kind: Kind; art: Sprite; drag: DragControl; lean: number; /** It is brand-new. */ bow?: Sprite }
/** Handlers return false if the object can't be used now. */
export interface TrayEvents { tapped(kind: Kind, from: Place): boolean; dropped(kind: Kind, at: Pt, from: Place): boolean; touched(): void }

/** The crate with the objects. There is always another one where the last one came from. */
export class Tray {
  private board: Sprite; private layer: Sprite
  items: Item[] = []
  events: TrayEvents = { tapped: () => false, dropped: () => false, touched() {} }
  /** Where the drum is, for dropping. */
  hub: () => Pt = () => ({ x: 0, y: 0 })
  /** Objects that jiggle because one of them would be right. */
  wanted = new Set<Kind>()

  constructor(private g: Game, below: Sprite, above: Sprite) {
    this.board = g.add('', { parent: below, inert: true })
    this.layer = g.add('', { parent: above })
    g.onLayout(() => this.layout())
    g.every(1.5, () => { for (const i of this.items) if (this.wanted.has(i.kind) && !i.art.held) { void i.art.hop(26, 0.4); void i.art.wobble(16) } })
  }
  get kinds(): Kind[] { return this.items.map(i => i.kind) }
  item(kind: Kind): Item | undefined { return this.items.find(i => i.kind === kind) }
  /** Out of sight below the crate: where objects come from and go to that are not in it. */
  get below(): Pt { const { view, W } = this.g; return { x: W / 2, y: view.y + view.h + 90 } }

  /**
   * Fill the crate anew. What is in it already only hops to its new place, and nothing is ever taken out of a hand:
   * a held object that does not belong here any more hops away when the finger lets go. `gift`: this one is new and wears a bow.
   */
  set(kinds: Kind[], gift?: Kind): void {
    if (kinds.join() === this.kinds.join()) return
    const before = this.items.map(i => ({ i, x: i.art.x, y: i.art.y }))
    this.wanted.clear()
    this.items = kinds.map((kind, n) => this.item(kind) ?? this.make(kind, n, kind === gift))
    this.layout()
    this.items.forEach((i, n) => {
      const old = before.find(b => b.i === i), to = this.spot(n)
      if (!old) { this.arrive(i, 30 + n * 14); return }
      if (i.kind !== gift) i.bow?.remove()
      if (!i.art.held) { i.art.at(old.x, old.y); void i.art.leap(to.x, to.y, { d: 0.34 + n * 0.04, height: 44 + n * 14 }) }
    })
    for (const { i } of before) if (!this.items.includes(i)) this.discard(i)
  }
  private discard(i: Item): void {
    if (i.art.held) { i.drag.home = false; return }
    i.drag.off(); i.art.touchable = false
    void i.art.to({ scale: 0 }, { d: 0.15 }).then(() => i.art.remove())
  }
  /** It has been carried on to a road that does without it. */
  private hopOff(i: Item): void {
    i.drag.off(); i.art.touchable = false
    this.g.sfx('boing', { pitch: 1.5, vol: 0.6 })
    void i.art.leap(i.art.x, this.below.y, { d: 0.55, height: 110 }).then(() => i.art.remove())
  }
  private make(kind: Kind, n: number, gift: boolean): Item {
    const { g } = this, art = g.add(objectArt(kind), { parent: this.layer, hitRect: [-81, -69, 162, 138] })
    const bow = gift ? g.add(bowArt(), { parent: art, y: -42, x: 20, rot: 14, inert: true }) : undefined
    const here = () => this.items.includes(item)
    const from = (): Place => ({ x: art.x, y: art.y, rot: art.rot, scale: art.scale })
    const drag = g.drag(art, {
      keep: true, lift: 1.18, targets: () => [{ ...this.hub(), r: 200 }],
      onGrab: () => { this.events.touched(); void art.squash(-0.15) },
      onEnd: () => { if (!here()) this.hopOff(item) },
      onDrop: () => { if (!here() || !this.events.dropped(kind, { x: art.x, y: art.y }, from())) return false; this.another(item); return true },
      onMiss: () => { if (here()) g.after(0.3, () => { void art.squash(0.3); g.sfx('drop', { pitch: 1.5, vol: 0.5 }) }) },
    })
    g.tap(art, () => { if (!here()) return; if (this.events.tapped(kind, from())) this.another(item); else { void art.squash(0.3); markSound(g, kind, 0.5) } })
    const item: Item = { kind, art, drag, lean: [-9, 6, -5, 8][n % 4], bow }
    return item
  }
  /** The next one of the same kind pops up. */
  private another(i: Item): void {
    const h = this.spot(this.items.indexOf(i))
    i.art.stop().at(h.x, h.y); i.art.scale = geo(this.g).tray.scale
    this.arrive(i, 0)
  }
  /** At full size from the start: a finger that grabs it at once must neither miss it nor keep it small. */
  private arrive(i: Item, height: number): void {
    void i.art.squash(0.55)
    if (height) void i.art.hop(height, 0.4)
  }
  private spot(n: number): Pt { const t = geo(this.g).tray; return { x: (this.items.length > 3 ? t.four : t.three)[n], y: t.y } }
  private layout(): void {
    const t = geo(this.g).tray
    if (!this.items.length) { this.board.draw(''); return }
    this.board.draw(trayArt(geo(this.g), this.items.length > 3 ? t.four : t.three))
    this.items.forEach((i, n) => {
      const h = this.spot(n); i.drag.home = h; i.art.rot = i.lean
      if (!i.art.held) { i.art.stop().at(h.x, h.y); i.art.scale = t.scale }
    })
  }
  /** An object that came out of the drum hops back into the crate. */
  async takeHome(art: Sprite, kind: Kind): Promise<void> {
    const n = this.items.findIndex(i => i.kind === kind), q = geo(this.g)
    art.touchable = false
    const h = n < 0 ? this.below : this.spot(n)
    void art.to({ scale: q.tray.scale * 0.9, rot: art.rot + 360 - ((art.rot % 360) + 360) % 360 }, { d: 0.45 })
    await art.leap(h.x, h.y, { d: 0.45, height: 90 })
    art.remove()
    if (n >= 0) { void this.item(kind)?.art.squash(0.35); markSound(this.g, kind, 0.4) }
  }
  /** One of them leaps up: take me! */
  async volunteer(kind: Kind): Promise<void> {
    const i = this.item(kind); if (!i || i.art.held) return
    i.art.toFront(); this.g.sfx('boing', { pitch: 1.3, vol: 0.7 })
    void i.art.wobble(18); await i.art.hop(70, 0.55); await i.art.hop(34, 0.35)
  }
}
