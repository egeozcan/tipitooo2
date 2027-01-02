import type { Game, Sprite } from '../../kit'
import { layout } from './layout'
import { usta, type UstaLook } from './people'

const LOOKS: Record<string, [number, number]> = { left: [-1, 0], up: [-0.8, -1], bell: [0.6, 1], front: [0, 0], child: [0, 0.3] }
/** Gülbahar Usta at her post beside the door. Everything about her is slow, and she never blinks. */
export class Usta {
  readonly s: Sprite
  private o: UstaLook = {}
  /** Away from her post on purpose: a turn of the screen must not send her back. */
  private busy = false
  /** Counts her walks: whoever wants to send her home later can see whether she has been called elsewhere meanwhile. */
  errand = 0
  constructor(private g: Game, onTap: () => void) {
    this.s = g.add(usta(), { hitRect: [-60, -300, 120, 300] }).idle('breathe', 0.5, 4.5)
    g.tap(this.s, onTap)
    g.onLayout(() => { this.busy = false; const L = layout(g); this.s.stop().at(L.usta.x, L.usta.y); this.s.scale = 1; this.pose({ arm: 'rest' }) })
  }
  pose(o: UstaLook, sec = 0): void {
    this.o = { ...this.o, ...o }
    this.s.draw(usta(this.o)); this.s.sx = (this.o.arm === 'push' ? -1 : 1) * Math.abs(this.s.sy)
    if (sec) this.g.after(sec, () => this.pose({ look: [0, 0], brow: false, arm: this.busy ? this.o.arm : 'rest' }))
  }
  look(at: keyof typeof LOOKS, sec = 1.6): void { this.pose({ look: LOOKS[at] }, sec) }
  brow(): void { this.pose({ brow: true, look: [0, 0.2] }, 2.2); void this.s.squash(-0.04) }
  /** Walks with two heavy steps. */
  async go(x: number, y: number, d = 0.45, scale = 1): Promise<void> {
    this.busy = true; this.errand++
    void this.s.to({ scale }, { d })
    this.g.note('tom', 38, { vol: 0.5 }); this.g.note('tom', 36, { vol: 0.5, delay: d / 2 })
    await this.s.leap(x, y, { d: d / 2, height: 0 }); await this.s.to({ x, y }, { d: d / 2 })
  }
  async home(d = 0.5): Promise<void> {
    const L = layout(this.g)
    this.pose({ arm: 'rest', look: [0, 0] })
    void this.s.to({ scale: 1 }, { d })
    await this.s.to({ x: L.usta.x, y: L.usta.y }, { d, ease: 'inOut' })
    this.busy = false
  }
}
