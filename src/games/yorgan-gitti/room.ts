import { fromMarkup, type Game, type Pt, type Sprite } from '../../kit'
import type { Layout } from './layout'
import { P } from './palette'
import { ceiling, rug, shelfArt, shop } from './scenery'
import { land, LOOP, type Land } from './travel'

/** Shop, ceiling and shelf, and whatever landscape the dreaming bed drives through. */
export class Room {
  broken = false
  private readonly hole: Sprite
  private readonly rim: Sprite
  private readonly shelf: Sprite
  private readonly mat: Sprite
  private readonly road: Sprite
  private far: Sprite | null = null
  private near: Sprite | null = null
  private x = 0
  private land: Land | null = null

  constructor(private g: Game, private lay: () => Layout) {
    g.background(g => shop(g.view, g.portrait, this.lay().floor))
    this.road = g.add('', { layer: 'back', inert: true })
    this.mat = g.add('', { layer: 'back', inert: true })
    this.hole = g.add('', { layer: 'back', inert: true })
    this.shelf = g.add('', { layer: 'back', inert: true })
    this.rim = g.add('', { layer: 'front', inert: true })
    g.tick(dt => {
      if (!this.far || !this.near) return
      this.x += dt * 150
      const loop = LOOP * this.near.scale
      this.far.x = this.g.view.x - 60 - (this.x * 0.35) % loop
      this.near.x = this.g.view.x - 60 - this.x % loop
    })
  }
  relayout(): void {
    const l = this.lay(), { g } = this, c = ceiling(g.view, l.ceiling, l.cx, this.broken)
    this.hole.draw(c.behind); this.rim.draw(c.front)
    this.shelf.draw(`<g transform="translate(${l.shelf.x} ${l.shelf.y})">${shelfArt(l.shelf.cols, l.shelf.rows, l.shelf.cw, l.shelf.ch)}</g>`)
    this.mat.draw(l.portrait ? rug(330, 50) : rug(410, 58))
    this.mat.at((l.bed.left + l.bed.right) / 2 - (l.portrait ? -10 : 6), l.bed.bottom - 6)
    if (this.land) this.paint(this.land)
  }
  /** The hole in the ceiling, as if it had always been there. */
  break(): void { this.broken = true; this.relayout() }
  /** Crash: the tower goes through the ceiling. */
  breakThrough(): void {
    if (this.broken) return
    this.break()
    this.g.sfx('thud', { pitch: 0.8 }); this.g.sfx('crunch', { pitch: 0.7 })
    this.crumbs(26, 1)
  }
  /** Plaster trickles out of the hole. */
  crumbs(n: number, power = 0.4): void {
    const l = this.lay()
    for (const x of [-190, -60, 90, 200]) this.g.burst(l.cx + x, l.ceiling + 12, { n: Math.ceil(n / 4), colors: ['#8D5386', '#B98AB3', P.cotton], shape: ['paper', 'dot'], power: 300 * power, angle: 90, spread: 120, size: 13, life: 0.8 })
  }
  /** The wall gives way to a landscape that rolls past from now on. */
  travel(to: Land): void {
    this.land = to
    this.paint(to)
    this.road.y = 0
    for (const s of [this.far, this.near]) if (s) { const y = s.y; s.y = y + 420; void s.to({ y }, { d: 1.1, ease: 'back' }) }
  }
  private paint(to: Land): void {
    const l = this.lay(), v = this.g.view, a = land(to), id = 'yorgan-gitti-out'
    this.road.art.replaceChildren(fromMarkup(
      `<clipPath id="${id}"><rect x="${v.x - 80}" y="${v.y - 80}" width="${v.w + 160}" height="${l.floor - v.y + 60}"/></clipPath>` +
      `<g clip-path="url(#${id})"><rect x="${v.x - 80}" y="${v.y - 80}" width="${v.w + 160}" height="${l.floor - v.y + 80}" fill="${a.sky}"/><g class="land"></g></g><path d="M${v.x - 80} ${l.floor - 10}H${v.x + v.w + 80}" stroke="#8A5AA0" stroke-width="20"/>`))
    this.far?.remove(); this.near?.remove()
    const frame = this.road.$('.land')!, scale = l.portrait ? 1.15 : 1
    this.far = this.g.add(a.far, { parent: frame, x: v.x, y: l.floor - 18, scale })
    this.near = this.g.add(a.near, { parent: frame, x: v.x, y: l.floor - 18, scale })
  }
  /** Any other spot of the shop: a puff of cotton. */
  poke(p: Pt): void {
    this.g.burst(p.x, p.y, { n: 7, colors: [P.cotton, '#E8DDEB'], shape: 'dot', power: 150, gravity: -30, life: 0.7, size: 24 })
    this.g.sfx('pop', { pitch: 0.55, vol: 0.4 })
  }
}
