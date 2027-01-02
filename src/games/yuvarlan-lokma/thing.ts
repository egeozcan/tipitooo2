import { type Game, Sprite } from '../../kit'
import type { Wearable } from './guest'
import { type Part } from './parts'
import { haloArt, haloSign, THING_SIZE, thingArt, type ThingId } from './things'

/** Where a thing is at home right now. Positions always follow from this, never the other way round. */
export type Place = { at: 'shelf'; slot: number } | { at: 'spot'; i: number } | { at: 'worn'; part: Part } | { at: 'hand' }

/** Something to wear, with the halo of a wish around it. */
export class Thing implements Wearable {
  readonly sprite: Sprite
  place: Place
  /** Flying to its place: leave it alone. */
  flying = 0
  granted = false
  private ring: Sprite | null = null
  private sign: Sprite | null = null

  constructor(private g: Game, readonly id: ThingId, place: Place, readonly wish: Part | null = null) {
    this.place = place
    this.sprite = g.add(thingArt(id), { inert: true })
    if (!wish) return
    const { mid } = THING_SIZE[id]
    this.ring = new Sprite(g.clock, this.sprite.el, haloArt(wish), { back: true, y: mid, inert: true }).idle('pulse', 0.6, 2.2)
    this.sign = new Sprite(g.clock, this.sprite.el, haloSign(wish), { x: 50, y: mid + 46, inert: true })
  }
  get size() { return THING_SIZE[this.id] }
  get wished(): boolean { return !!this.wish && !this.granted }
  /** The ring would hide whoever wears the thing; the sign stays as long as the wish is open. */
  showHalo(on: boolean): void { if (this.ring) this.ring.visible = on && !this.granted; if (this.sign) this.sign.visible = !this.granted }
  grant(): void { this.granted = true; this.showHalo(false) }
  /** He leaves the counter: whatever he was wishing for, now it is right as it is. True if there was a sign to take off. */
  forgetWish(): boolean {
    const s = this.sign
    if (!s?.visible) return false
    this.sign = null
    void s.to({ scale: 1.3 }, { d: 0.08 }).then(() => s.to({ scale: 0 }, { d: 0.12, ease: 'in' })).then(() => s.remove())
    return true
  }
  /** "Here I am": for a wish, or under a finger. */
  hop(): void { void this.sprite.hop(26, 0.36); if (this.ring) void this.ring.pop(1.16) }
  /** Jump to a new place in an arc. Resolves when it has landed; a newer flight or a grab ends this one. */
  async fly(to: Place, home: () => { x: number; y: number; scale: number }, o: { d?: number; height?: number; spin?: number } = {}): Promise<void> {
    this.place = to
    const mine = (this.flying = this.g.clock.now + 0.001), h = home(), s = this.sprite, d = o.d ?? 0.5
    s.sy = s.sx
    s.toFront()
    s.rot = o.spin ?? 0
    void s.to({ rot: 0, scale: h.scale }, { d })
    await s.leap(h.x, h.y, { d, height: o.height ?? 110 })
    if (this.flying === mine) this.flying = 0
    else await new Promise(() => {})
  }
  /** Stop flying or hanging and be exactly at home. */
  rest(h: { x: number; y: number; scale: number }): void {
    this.flying = 0
    this.sprite.stop().at(h.x, h.y); this.sprite.rot = 0; this.sprite.scale = h.scale
  }
  remove(): void { this.sprite.remove() }
}
