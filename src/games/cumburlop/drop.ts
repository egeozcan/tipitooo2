import { C, cut, darken, lighten, setMarkup, smooth, type Game, type Pt, type Sprite } from '../../kit'
import { dropSpot } from './layout'
import { duckArt } from './water'

/** All the water of the pool as one enormous trembling drop, with the rubber duck in it. Hangs where the bathers can admire it. */
export class Drop {
  readonly sprite: Sprite
  hanging = false
  private when: 'puzzle' | 'show' | 'party' = 'puzzle'
  private readonly now = { size: 0, fall: 0 }
  private wob = 0
  private below: () => Pt = () => ({ x: 200, y: 640 })
  private painted = ''
  constructor(private g: Game, parent: Sprite, private tint: () => string, private poked: () => void) {
    this.sprite = g.add('', { parent })
    this.sprite.setHit([-120, -130, 240, 262])
    this.sprite.visible = false
    g.tap(this.sprite, () => { if (this.hanging) this.poked() })
  }
  /** Touched before it may fall: it only trembles. */
  tremble(): void { this.wob = 2.4; this.g.sfx('bubble', { pitch: 0.8, vol: 0.6 }) }
  get target(): Pt { return this.below() }
  get spot(): Pt { return dropSpot(this.g.portrait, this.when) }
  /** `below`: what it will fall on. */
  appear(when: 'puzzle' | 'show' | 'party', below: () => Pt): void {
    this.when = when; this.below = below; this.hanging = true; this.now.fall = 0; this.now.size = 0.35; this.wob = 1
    this.sprite.visible = true
    this.sprite.at(this.spot.x, this.spot.y); this.sprite.scale = this.now.size
    void this.g.tween(this.now, { size: 1 }, { d: 0.7, ease: 'elastic' })
  }
  /** It lets go: a stretch, then down on everybody. Resolves when it hits them. */
  async release(): Promise<void> {
    this.hanging = false
    this.wob = 2
    await this.g.wait(0.1)
    await this.g.tween(this.now, { fall: 1 }, { d: 0.34, ease: 'in' })
    this.sprite.visible = false
  }
  tick(now: number): void {
    if (!this.sprite.visible) return
    const { now: { fall: f, size: k } } = this, { x, y } = this.spot, to = this.below()
    this.sprite.at(x + (to.x - x) * f, y + (to.y - y) * f); this.sprite.scale = k
    this.sprite.sx = k * (1 + f * 0.55); this.sprite.sy = k * (1 + Math.sin(f * Math.PI) * 0.5)
    this.wob += (1 - this.wob) * 0.04
    const a = 5 * this.wob, pts: [number, number][] = [[4, -132], [22, -88], [66, -44], [108, 18], [104, 76], [58, 118], [0, 128], [-58, 118], [-104, 76], [-108, 18], [-66, -44], [-16, -88]]
    const body = smooth(pts.map(([px, py], i) => [px * (1 - Math.sin(now * 3) * 0.02) + Math.sin(now * 7 + i * 1.9) * a, py + Math.cos(now * 6.1 + i * 2.3) * a] as const)), sway = Math.sin(now * 2.2) * 5
    this.paint(this.tint())
    const [skin, shine, duck] = this.sprite.art.children
    for (const p of skin.querySelectorAll('path')) p.setAttribute('d', body)
    shine.setAttribute('transform', `translate(${sway.toFixed(1)} 0)`)
    duck.setAttribute('transform', `translate(${(16 + Math.sin(now * 2.2) * 8).toFixed(1)} ${(8 + Math.cos(now * 1.7) * 6).toFixed(1)}) rotate(${(166 + Math.sin(now * 1.9) * 14).toFixed(0)}) scale(1.15)`)
  }
  /** Skin, shine and duck. They are made once; only their shape and place change all the time. */
  private paint(c: string): void {
    if (c === this.painted) return
    this.painted = c
    setMarkup(this.sprite.art, `<g>${cut.path('M0 0', c, { sh: 12 })}</g><g><path d="M86 20C96 76 44 112 -18 110C36 92 62 64 62 12Q76 4 86 20Z" fill="${darken(c, 0.2)}" opacity=".5"/><path d="M-78 34C-82 4 -58 -18 -38 -34C-46 -8 -56 10 -54 42C-54 58 -74 56 -78 34Z" fill="${lighten(c, 0.6)}"/><circle cx="-48" cy="74" r="12" fill="${lighten(c, 0.6)}"/><path d="M-30 30q16 -12 32 0t32 0M-22 58q13 -10 26 0t26 0" stroke="${lighten(c, 0.4)}" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="26" cy="-36" r="7" fill="${C.snow}" opacity=".8"/></g><g opacity=".92">${duckArt}</g>`)
  }
}
