import type { Game, Sprite } from '../../kit'
import { layout } from './layout'
import { P } from './palette'
import type { Rig } from './rig'
import { LEN, skyOf, type VehicleId } from './vehicles'

const UP = 900
/** The shop's secret: a second mirror, lying flat under the ceiling. The hoist lets it down onto the vehicle, and then there are wheels on top as well. */
export class Ceiling {
  /** The child wants it down. */
  on = false
  private beam: Sprite
  /** `up` = how far above its place, `sky` = that place: on the driver's hat, whichever vehicle stands there. */
  private v = { up: UP, sky: 0 }
  constructor(private g: Game, private rig: Rig) {
    this.beam = g.add(`<path class="chains" stroke="${P.dark}" stroke-width="7" stroke-dasharray="13 7" stroke-linecap="round" opacity=".75"/><rect class="bar" y="-9" height="18" rx="9" fill="${P.grip}"/><rect class="shine" y="-5" height="5" rx="2.5" fill="#fff" opacity=".55"/>`, { inert: true })
    this.beam.visible = false
    g.onLayout(() => this.place())
  }
  /** As long as the vehicle, always. */
  place(): void {
    const { beam, rig, v } = this, down = v.up < UP
    beam.visible = down
    rig.sky = down ? v.sky - v.up : null
    if (!down) return
    const L = layout(this.g), w = 2 * rig.k * LEN
    beam.at(L.ox, L.gy + (v.sky - v.up) * L.S); beam.scale = L.S
    for (const [c, x] of [['.bar', -26], ['.shine', -12]] as const) { const r = beam.$(c)!; r.setAttribute('x', String(x)); r.setAttribute('width', (w - 2 * x).toFixed(1)) }
    beam.$('.chains')!.setAttribute('d', `M0 -12V-900M${w.toFixed(1)} -12V-900`)
  }
  async down(): Promise<void> {
    if (this.v.up >= UP) this.v.sky = skyOf(this.rig.half.id)
    this.g.sfx('zip', { pitch: 0.5 })
    await this.g.tween(this.v, { up: 0 }, { d: 0.5, ease: 'out', onUpdate: () => this.place() })
    this.g.sfx('can', { pitch: 1.9, vol: 0.4 }); this.rig.thump()
  }
  /** Another vehicle bounces in. A taller one needs room above its head before it is there, a lower one gets its hat pressed on afterwards. */
  fit(id: VehicleId): void {
    const { g, v } = this, sky = skyOf(id)
    if (v.up >= UP || sky === v.sky) return
    g.sfx('zip', { pitch: sky < v.sky ? 0.9 : 0.6, vol: 0.5 })
    void g.tween(v, { sky }, { ...(sky < v.sky ? { d: 0.18, ease: 'out' } : { d: 0.32, delay: 0.2, ease: 'bounce' }), onUpdate: () => this.place() })
  }
  async up(): Promise<void> {
    if (this.v.up >= UP) return
    await this.g.tween(this.v, { up: UP }, { d: 0.4, ease: 'in', onUpdate: () => this.place() })
    this.place()
  }
  remove(): void { this.beam.remove() }
}
