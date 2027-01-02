import { C, hand, type Game, type Pt, type Sprite } from '../../kit'

/** The kit's ghost hand shows one gesture and takes its time. This one shows two quick lifts, one right after the other. */
export class TwoLifts {
  private hand: Sprite
  private run = 0
  on = false
  constructor(private g: Game) {
    this.hand = g.add(hand(), { layer: 'front', inert: true, alpha: 0 })
    g.onLayout(() => this.hide())
  }
  hide(): void {
    if (!this.on) return
    this.on = false; this.run++
    void this.hand.to({ alpha: 0 }, { d: 0.15 })
  }
  async show(knot: Pt, top: Pt): Promise<void> {
    if (this.on) return
    const { g, hand: h } = this, run = ++this.run, alive = () => run === this.run
    this.on = true
    for (let i = 0; i < 2; i++) {
      h.stop(); h.at(knot.x + 30, knot.y + 60); h.scale = 1.12
      void h.to({ alpha: 0.95 }, { d: 0.25 })
      await h.to({ x: knot.x, y: knot.y }, { d: 0.45, ease: 'inOut' }); if (!alive()) return
      for (const again of [false, true]) {
        if (again) { await h.to({ x: knot.x, y: knot.y }, { d: 0.3, ease: 'inOut' }); if (!alive()) return }
        g.fx.ring(h.x, h.y, 60, C.marigold, 0.5)
        await h.to({ scale: 0.98 }, { d: 0.1 }); if (!alive()) return
        await h.to({ x: top.x, y: top.y }, { d: 0.36, ease: 'inOut' }); if (!alive()) return
        // Open hand: it lets go up there.
        g.fx.ring(h.x, h.y, 44, C.snow, 0.35)
        await h.to({ scale: 1.16 }, { d: 0.12 }); if (!alive()) return
      }
      await g.wait(0.35); if (!alive()) return
      await h.to({ alpha: 0 }, { d: 0.2 }); if (!alive()) return
      await g.wait(0.5); if (!alive()) return
    }
    this.on = false
  }
}
