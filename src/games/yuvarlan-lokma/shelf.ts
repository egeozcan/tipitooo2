import { cut, type Game, type Sprite } from '../../kit'
import { type Layout, layoutOf } from './layout'
import { P } from './palette'

/** The glass shelf that comes down from the window sill on two golden cords. */
export class Shelf {
  /** 0: up behind the sill, 1: down. */
  private drop = { v: 0 }
  private cords: Sprite
  private board: Sprite
  private n = 3
  down = false

  constructor(private g: Game) {
    this.cords = g.add('', { inert: true, layer: 'back' })
    this.board = g.add('', { inert: true, layer: 'back' })
    g.onLayout(() => { this.draw(); this.place() })
  }
  private draw(): void {
    const l = layoutOf(this.g), xs = l.shelf.slots(this.n), half = (xs[this.n - 1] - xs[0]) / 2 + 66 * l.k, mid = (xs[0] + xs[this.n - 1]) / 2
    const doily = (x: number) => `<ellipse cx="${x - mid}" cy="-1" rx="${46 * l.k + 6}" ry="7" fill="#fff"/><path d="M${x - mid - 42} 3${Array.from({ length: 6 }, () => 'q7 13 14 0').join('')}Z" fill="#fff" opacity=".95"/>`
    this.board.draw(cut.rect(-half, 0, half * 2, 15, 7, '#bfe3f2', { sh: 9 }) + `<rect x="${-half + 8}" y="2.500" width="${half * 2 - 16}" height="4" rx="2" fill="#f2fbff"/>` + xs.map(doily).join('') + [-1, 1].map(s => cut.circle(s * (half - 14), 7, 9, P.gold, { sh: 2 })).join(''))
    this.board.x = mid
    this.board.data.half = half
  }
  private place = (): void => {
    const l = layoutOf(this.g), y = this.y(l), h = this.board.data.half - 14, v = this.drop.v
    this.board.y = y
    const top = l.sill + 18
    this.cords.draw([-1, 1].map(s => `<path d="M${this.board.x + s * h} ${top}V${y + 4}" stroke="${P.gold3}" stroke-width="6"/><path d="M${this.board.x + s * h - 1} ${top}V${y + 4}" stroke="${P.gold2}" stroke-width="2.500"/>`).join(''))
    this.board.alpha = this.cords.alpha = Math.min(1, v * 6)
  }
  private y(l: Layout): number { return l.sill + 20 + (l.shelf.y - l.sill - 20) * this.drop.v }
  /** Standing place of a thing in slot `i`. */
  spot(i: number): { x: number; y: number; scale: number } {
    const l = layoutOf(this.g)
    return { x: l.shelf.slots(this.n)[i], y: this.y(l) - 1, scale: l.k * l.shelf.scale * (0.25 + 0.75 * Math.min(1, this.drop.v)) }
  }
  get slots(): number { return this.n }
  setSlots(n: number): void { this.n = n; this.draw(); this.place() }
  async lower(): Promise<void> { this.down = true; this.g.sfx('slideDown', { vol: 0.5 }); await this.g.tween(this.drop, { v: 1 }, { d: 0.6, ease: 'back', onUpdate: this.place }); this.g.sfx('ding', { pitch: 0.8, vol: 0.6 }) }
  async raise(): Promise<void> { this.down = false; await this.g.tween(this.drop, { v: 0 }, { d: 0.4, ease: 'inBack', onUpdate: this.place }) }
  bump(): void { void this.board.wobble(3) }
}
