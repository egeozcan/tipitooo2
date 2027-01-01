import { el, setMarkup, type Game, type Sprite } from '../../kit'
import { booth } from './scenery'
import { K } from './palette'
import { curlArt, saziyeArt, saziyeFace, type SaziyeMood } from './props'
import { layoutFor } from './layout'

/** Ticket seller Şaziye, who never laughs. Nearly. */
export class Saziye {
  readonly sprite: Sprite
  private readonly back: SVGGElement; private readonly front: SVGGElement
  private readonly stamp: Sprite
  private busy = 0

  constructor(private g: Game) {
    this.back = el('g', { 'pointer-events': 'none' }, g.layers.main)
    this.sprite = g.add(saziyeArt(), { hitRect: [-66, -100, 132, 178] }).idle('breathe', 0.6, 3.4)
    this.front = el('g', { 'pointer-events': 'none' }, g.layers.main)
    this.stamp = g.add('', { inert: true, alpha: 0 })
  }
  place(): void {
    const { saziye: s } = layoutFor(this.g.portrait), b = booth(this.g)
    setMarkup(this.back, b.back); setMarkup(this.front, b.front)
    this.sprite.at(s.x, s.y + 15 * s.scale); this.sprite.scale = s.scale * 0.9
  }
  private face(m: SaziyeMood): void { const f = this.sprite.$('.face'); if (f) setMarkup(f, saziyeFace(m)) }
  /** Puts on a face for a while; a newer one wins. */
  show(m: SaziyeMood, sec: number): void {
    const mine = ++this.busy
    this.face(m)
    this.g.after(sec, () => { if (mine === this.busy) this.face('poker') })
  }
  /** Something went wrong up there. */
  mess(): void { this.show('down', 2.2); void this.sprite.squash(0.1) }
  /** A ticket, stamped: şak! */
  ticket(): void {
    const { g, stamp } = this, { x, y, scale } = this.sprite
    g.sfx('thud', { pitch: 1.7, vol: 0.8 }); g.sfx('snap', { vol: 0.5 })
    this.show('talk', 1.6); void this.sprite.squash(0.12)
    stamp.draw(`<rect x="-24" y="-14" width="48" height="28" rx="5" fill="${K.bulb}"/><path d="M10 -12V12" stroke="#fff" stroke-width="3" stroke-dasharray="4 4"/><circle cx="-7" cy="0" r="8" fill="none" stroke="${K.red}" stroke-width="4"/>`)
    stamp.stop(); stamp.at(x, y + 48 * scale); stamp.alpha = 1; stamp.rot = 0; stamp.scale = 1
    void stamp.to({ x: x + 70, y: y - 30, rot: 200 }, { d: 0.7 })
    void stamp.to({ alpha: 0 }, { d: 0.3, delay: 0.45, ease: 'linear' })
  }
  /** The better the evening, the harder it gets to keep a straight face: 1 a snort, 2 a curl jumps out, 3 a belly laugh. */
  async crack(level: number): Promise<void> {
    const { g, sprite } = this, mine = ++this.busy, size = sprite.scale
    // She leans out of her window, or nobody would notice.
    void sprite.to({ scale: size * 1.28, y: sprite.y - 20 * size }, { d: 0.35, ease: 'back' })
    const shaking = g.every(0.07, () => { void sprite.shake(3) })
    this.face('snort')
    await g.wait(0.45)
    shaking()
    const curl = sprite.$('.curl')
    if (level === 1) { g.sfx('pufkur'); void sprite.squash(0.16); g.burst(sprite.x, sprite.y + 14, { n: 6, shape: 'dot', colors: ['#fff'], power: 190, size: 12, angle: 20, spread: 60 }) }
    else if (level === 2) {
      g.sfx('pufkur', { pitch: 0.8 }); g.sfx('boing', { pitch: 1.5 })
      const k = { n: 0 }
      if (curl) void g.tween(k, { n: 1 }, { d: 0.5, ease: 'elastic', onUpdate: () => setMarkup(curl, curlArt(k.n, !g.portrait)) })
    } else {
      g.sfx('kahkaha'); this.face('laugh')
      for (let i = 0; i < 5; i++) { void sprite.hop(14, 0.2); g.burst(sprite.x, sprite.y - 60, { n: 7, shape: 'dot', colors: ['#fff', K.cream], power: 240, size: 18, angle: -90, spread: 120, gravity: 260 }); await g.wait(0.24) }
    }
    await g.wait(level === 3 ? 0.3 : 0.9)
    if (curl) setMarkup(curl, '')
    if (mine === this.busy) this.face('poker')
    this.place()
  }
}
