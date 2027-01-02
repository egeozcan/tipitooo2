import type { Game, Sprite } from '../../kit'
import { geo } from './layout'
import { GRIMACE_LOOKS, mayorArt, type MayorPose } from './people'

/** Başkan Bey on his own feet. `pose` is what he does by himself; a touched print interrupts it for a moment. */
export class Mayor {
  readonly art: Sprite
  private pose: MayorPose = 'stroll'
  private turn = 0
  private stride = 0
  private where: 'arrive' | 'land'
  constructor(private g: Game, layer: Sprite, where: 'arrive' | 'land', pose: MayorPose) {
    this.where = where; this.pose = pose
    this.art = g.add(mayorArt(pose), { parent: layer, hitRect: [-65, -220, 130, 228] }).idle('breathe', 1, 2.6)
    g.onLayout(() => { const m = geo(g).mayor; this.art.stop(); this.art.y = m.feet; this.art.x = this.spot; this.art.scale = m.scale; this.art.draw(mayorArt(this.pose, undefined, g.portrait)) })
  }
  /** Where he stands now that he stands still. */
  get spot(): number { return geo(this.g).mayor[this.where] }
  /** The next pose, with a little swing. */
  act(pose: MayorPose, swing = 0.14): void { this.pose = pose; this.turn++; this.art.draw(mayorArt(pose, undefined, this.g.portrait)); void this.art.squash(-swing) }
  /** The face of a touched print. */
  imitate(look: number): void {
    const mine = ++this.turn
    this.art.draw(mayorArt('wonder', GRIMACE_LOOKS[look % GRIMACE_LOOKS.length])); void this.art.squash(0.16)
    this.g.after(0.9, () => { if (mine === this.turn) { this.art.draw(mayorArt(this.pose, undefined, this.g.portrait)); void this.art.squash(-0.08) } })
  }
  /** He waddles; an egg can't do otherwise. */
  async walk(fromX: number, toX: number, d: number): Promise<void> {
    this.art.x = fromX
    const stop = this.g.tick(dt => {
      const step = Math.floor((this.stride += dt) / 0.24)
      this.art.rot = Math.sin((this.stride / 0.24) * Math.PI) * 6
      if (step !== Math.floor((this.stride - dt) / 0.24)) { this.g.sfx('thud', { vol: 0.25, pitch: 1.7 }); void this.art.squash(0.06) }
    })
    await this.art.to({ x: toX }, { d, ease: 'linear' })
    stop(); this.art.rot = 0
  }
}
