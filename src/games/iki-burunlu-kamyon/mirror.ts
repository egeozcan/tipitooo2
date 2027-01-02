import { type Game, type Sprite } from '../../kit'
import { layout, type Layout } from './layout'
import { ID } from './palette'
import { crank, dustSheet, grip, post } from './props'

/** The mirror on its castors: pole, blue crank, yellow grip, and sometimes a dust sheet over its glass. It only follows; the length lives in the rig. */
export class Mirror {
  readonly post: Sprite
  readonly crank: Sprite
  readonly grip: Sprite
  readonly sheet: Sprite
  hasCrank = false
  covered = false
  /** Height above the floor: it flies up when the picture turns real. */
  private air = { y: 0, x: 0, rot: 0 }
  x = 0

  constructor(private g: Game) {
    this.sheet = g.add('', { inert: true })
    this.post = g.add('', { inert: true })
    this.crank = g.add(crank(), { hit: 62 })
    this.grip = g.add(grip(), { hitRect: [-64, -58, 128, 116] })
    this.crank.visible = this.sheet.visible = false
    g.onLayout(() => this.draw())
  }
  get L(): Layout { return layout(this.g) }
  /** On its castors, not in the air. */
  get stands(): boolean { return !this.air.y }
  private draw(): void {
    const L = this.L
    this.post.draw(post(L.post[1] - L.post[0], `${ID}-post`))
    this.sheet.draw(dustSheet(this.g.W - L.ox * 0.4 - L.ox, L.post[1] - L.post[0] - 40 * L.S))
    this.place(this.x)
  }
  /** `x` = the fold, `nudge` = how far it is pressed against an end stop. */
  place(x: number, nudge = 0): void {
    this.x = x
    const L = this.L, a = this.air, px = x + nudge + a.x
    this.post.at(px, L.post[0] + a.y); this.post.rot = a.rot
    this.grip.at(px, L.grip + a.y)
    this.crank.at(px, L.crank + a.y)
    this.sheet.at(px + 4, L.post[0] + 12 + a.y * 0.2)
    const w = this.g.W - L.ox * 0.4 - L.ox
    this.sheet.sx = Math.max(0.1, (this.g.W - 12 - px) / w)
  }
  /** Up and away, with a twirl. */
  async fly(): Promise<void> {
    this.grip.touchable = this.crank.touchable = false
    await this.g.tween(this.air, { y: -1100, rot: -24 }, { d: 0.42, ease: 'in', onUpdate: () => this.place(this.x) })
  }
  /** Comes down on its castors. */
  async land(d = 0.3): Promise<void> {
    this.air.rot = 0; this.air.x = 0
    if (this.air.y > -700) this.air.y = -700
    this.grip.touchable = this.crank.touchable = true
    await this.g.tween(this.air, { y: 0 }, { d, ease: 'in', onUpdate: () => this.place(this.x) })
    this.g.sfx('thud', { pitch: 1.5, vol: 0.6 })
    void this.grip.squash(0.25); void this.crank.squash(0.2)
  }
  /** The crank comes from above and lands on the pole, for good. */
  async dropCrank(quiet = false): Promise<void> {
    this.hasCrank = true; this.crank.visible = true
    if (quiet) return
    const a = { y: -560 }
    await this.g.tween(a, { y: 0 }, { d: 0.5, ease: 'bounce', onUpdate: () => { this.place(this.x); this.crank.y += a.y } })
  }
  cover(on: boolean): void {
    this.covered = on
    if (on) { this.sheet.visible = true; this.sheet.alpha = 1; this.sheet.rot = 0; void this.sheet.squash(0.1); this.g.sfx('rustle', { pitch: 0.6 }); return }
    if (!this.sheet.visible) return
    this.g.sfx('whoosh')
    const s = this.sheet
    void s.to({ x: s.x + 260, y: s.y - 620, rot: 34, alpha: 0 }, { d: 0.5, ease: 'out' }).then(() => { s.visible = this.covered })
  }
  remove(): void { for (const s of [this.sheet, this.post, this.crank, this.grip]) s.remove() }
}
