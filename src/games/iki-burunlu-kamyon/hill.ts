import { type Game, type Sprite } from '../../kit'
import { layout } from './layout'
import { customer, drumCart, zzz } from './props'
import type { Load, VehicleId } from './vehicles'

type Kind = 'customer' | 'drum'
/** Somebody dozing on the hill outside. One tap wakes them, a second one fetches them; touching the mirror sends them back to sleep. */
export class Sleeper {
  readonly s: Sprite
  awake = false
  /** Parked and ready to be touched. */
  here = false
  private wokeAt = 0
  private eager = false
  private stopZ: (() => void) | null = null
  id: VehicleId = 'fire'
  load: Load = 'melons'

  constructor(private g: Game, private kind: Kind, parent: Sprite, private onFetch: () => void, private onTouch: () => void) {
    this.s = g.add('', { parent, hitRect: kind === 'drum' ? [-62, -66, 126, 128] : [-76, -66, 152, 128] })
    this.s.visible = false
    g.tap(this.s, () => this.tapped())
    g.onLayout(() => { if (this.here) this.s.stop().at(this.spot.x, this.spot.y) })
  }
  get spot(): { x: number; y: number } { const L = layout(this.g); return this.kind === 'drum' ? L.drum : L.customer }
  private redraw(): void { this.s.draw(this.kind === 'drum' ? drumCart(this.awake) : customer(this.id, this.awake, this.load)) }

  /** Coasts down the hill from the right, brakes, and nods off. */
  async come(id: VehicleId = this.id, load: Load = this.load): Promise<void> {
    if (this.here) return
    this.id = id; this.load = load; this.awake = true; this.here = true; this.eager = false
    this.redraw()
    const p = this.spot, d = layout(this.g).door
    this.s.visible = true; this.s.alpha = 1; this.s.scale = 1; this.s.rot = 0; this.s.touchable = false
    this.s.at(d.x1 + 110, p.y)
    this.g.sfx('motor', { pitch: this.kind === 'drum' ? 1.7 : 1.3, vol: 0.5 })
    await this.s.to({ x: p.x }, { d: 1, ease: 'out' })
    void this.s.wobble(5)
    await this.g.wait(0.35)
    this.s.touchable = true
    this.sleep(true)
  }
  sleep(force = false): void {
    if (!this.here || (!force && !(this.awake && this.s.touchable))) return
    this.awake = false; this.eager = false
    this.redraw()
    this.s.idle('breathe', 1.5, 3)
    this.stopZ?.()
    this.stopZ = this.g.every(1.7, () => this.z())
    this.z()
  }
  private z(): void {
    if (!this.here || this.awake || !this.s.visible) return
    const z = this.g.add(zzz(0.8), { parent: this.s, inert: true, x: 34, y: -46, scale: 0.5 })
    void z.to({ x: 62, y: -96, scale: 1.1, rot: 14 }, { d: 1.5, ease: 'linear' })
    void z.to({ alpha: 0 }, { d: 0.5, delay: 1 }).then(() => z.remove())
  }
  private tapped(): void {
    if (!this.here) return
    this.onTouch()
    this.sound()
    if (!this.awake) {
      this.awake = true; this.wokeAt = this.g.clock.now
      this.stopZ?.(); this.stopZ = null
      this.redraw()
      // Wide awake: leaning forward and bouncing, it all but asks for the second tap.
      this.s.idle('bob', 1.1, 0.7)
      void this.s.hop(34); void this.s.squash(-0.2)
      return
    }
    void this.s.pop(1.2)
    if (this.g.clock.now - this.wokeAt >= 0.6) return this.callOver()
    // A fast double tap on a customer is meant: it just starts a moment later. The drum cart ends the free play, so it wants a clear second tap.
    if (this.kind === 'customer' && !this.eager) {
      this.eager = true
      this.g.after(0.6 - (this.g.clock.now - this.wokeAt), () => { if (this.eager && this.awake) this.callOver() })
    }
  }
  private sound(): void {
    if (this.kind === 'drum') { this.g.note('darbuka', 90, { vol: 0.9 }); this.g.note('tom', 41, { vol: 0.9 }) } else this.g.sfx('toot', { pitch: this.id === 'tractor' ? 0.7 : this.id === 'fire' ? 1.2 : 0.9, vol: 0.8 })
  }
  /** Awake, and nobody comes: another toot, leaning forward. */
  call(): void { this.sound(); void this.s.hop(26); void this.s.squash(-0.16) }
  private callOver(): void { if (this.here) { this.eager = false; this.onFetch() } }
  /** Woken by a tap, and not yet fetched by a second one. */
  get waiting(): boolean { return this.here && this.awake && this.s.visible && this.s.touchable }
  get ready(): boolean { return this.here && this.s.visible && this.s.touchable && (!this.awake || this.g.clock.now - this.wokeAt >= 0.62) && !this.g.clock.isTweening(this.s) }
  /** Rolls towards us and out of sight behind the wall. */
  async go(): Promise<void> {
    this.here = false; this.stopZ?.(); this.stopZ = null
    this.s.calm(); this.s.touchable = false
    const d = layout(this.g).door
    await this.s.to({ x: d.x0 - 90, y: d.y1 - 40, scale: 1.9 }, { d: 0.5, ease: 'in' })
    this.s.visible = false
  }
  hide(on: boolean): void { if (this.here) this.s.visible = !on }
}
