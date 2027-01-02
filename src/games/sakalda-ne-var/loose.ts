import type { Control, DragControl, Game, Pt, Sprite } from '../../kit'
import { thingArt, type ThingId } from './things'

/** A thing outside the beard: in the air, with a customer, on the shelf or in Dede's hand. */
export class Loose {
  readonly sprite: Sprite
  place: 'air' | 'customer' | 'shelf' | 'hand' = 'air'
  tap: Control | null = null
  drag: DragControl | null = null
  /** `which` end it showed last, and its old spot in the beard. */
  constructor(private g: Game, readonly id: ThingId, public which: number, public home: Pt) {
    this.sprite = g.add(thingArt(id), { layer: 'front', inert: true })
  }
  /** Flies in an arc between two places that may move when the screen turns. */
  async fly(to: () => Pt, o: { d?: number; height?: number; scale?: number; rot?: number; spin?: number } = {}): Promise<void> {
    const s = this.sprite, d = o.d ?? 0.45, from = { x: s.x, y: s.y }, p = { t: 0 }, height = o.height ?? 120
    this.place = 'air'
    s.stop(); s.toFront()
    void s.to({ scale: o.scale ?? 1, rot: (o.rot ?? 0) + (o.spin ?? 0) }, { d, ease: 'inOut' })
    await this.g.tween(p, { t: 1 }, { d, ease: 'linear', onUpdate: () => { const e = to(); s.at(from.x + (e.x - from.x) * p.t, from.y + (e.y - from.y) * p.t - Math.sin(p.t * Math.PI) * height) } })
    s.rot = o.rot ?? 0
  }
  /** Into another parent without moving on the screen. `x, y, k`: where that parent is and its scale. */
  adopt(parent: Sprite | SVGGElement, x = 0, y = 0, k = 1, was = { x: 0, y: 0, k: 1 }): void {
    const s = this.sprite, sx = was.x + s.x * was.k, sy = was.y + s.y * was.k
    s.stop(); s.moveTo(parent); s.at((sx - x) / k, (sy - y) / k)
    // Whatever somebody turned around looks the right way again.
    const size = (Math.abs(s.sx) * was.k) / k
    s.scale = size
  }
  /** Can it be tapped, and can it be dragged? */
  touch(tap: boolean, drag = tap): void {
    this.sprite.touchable = tap
    if (this.tap) this.tap.enabled = tap
    if (this.drag) this.drag.enabled = drag
  }
  remove(): void { this.sprite.remove() }
}
