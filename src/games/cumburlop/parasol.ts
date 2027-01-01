import { C, cut, lighten, setMarkup, smooth, type DragControl, type Game, type Sprite } from '../../kit'
import { ring } from './layout'
import { P } from './palette'

/**
 * The way out of the show: a parasol that stands apart. Its ring is stuck until everybody has jumped once; afterwards
 * pulling it all the way down folds the canopy, and the pool closes. Anything less springs open again.
 */
export class Parasol {
  /** 0 = open, 1 = shut. */
  fold = 0
  private stuck = true
  private shut = false
  private readonly root: Sprite; private readonly canopy: SVGGElement; private readonly handle: Sprite
  private readonly drag: DragControl
  private shiver = 0
  /** The markup on the screen; redrawn only when something about it has changed. */
  private drawn = ''
  /** 0…1: how far it has stepped out from behind the tower, which comes closer at closing time. Only upright, where there is no room between them. */
  out = 0
  /** Water on top after many drenchings. */
  private readonly puddle = { left: 1 }

  constructor(private g: Game, parent: Sprite, private on: { refused: () => void; grabbed: () => void; closed: () => void }) {
    this.root = g.add('', { parent })
    const pole = g.add('', { parent: this.root, inert: true })
    this.canopy = pole.art
    this.handle = g.add(`${cut.circle(0, 0, 40, P.sun, { sh: 5 })}<circle r="33" fill="${lighten(P.sun, 0.3)}"/><circle r="21" fill="${P.navy}"/><circle r="14" fill="#36578A"/><path d="M-26 -20A33 33 0 0 1 -4 -32" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>`, { parent: this.root, hit: 58 })
    this.root.visible = false; this.root.alpha = 0
    this.drag = g.drag(this.handle, {
      home: false, keep: true, lift: 1.06, front: false,
      limit: p => { const r = ring(g.portrait); return { x: r.x, y: this.stuck ? r.top + Math.max(0, Math.min(10, p.y - r.top)) : Math.max(r.top, Math.min(r.bottom, p.y)) } },
      onGrab: () => { if (this.stuck) { this.rattle(); this.on.refused() } else this.on.grabbed() },
      onMove: () => { if (!this.stuck) { this.fold = this.pulled; if (this.fold >= 0.995) this.close() } },
      onEnd: () => { if (!this.shut) this.spring() },
    })
  }
  private get pulled(): number { const r = ring(this.g.portrait); return (this.handle.y - r.top) / (r.bottom - r.top) }
  private there = false
  show(on: boolean): void {
    this.there = on; this.root.visible = true
    void this.root.to({ alpha: on ? 1 : 0 }, { d: 0.4 }).then(() => { this.root.visible = this.there })
  }
  free(): void { this.stuck = false }
  /** Out of reach while everybody jumps. */
  set reachable(v: boolean) { this.drag.enabled = v; this.handle.touchable = v }
  get isFree(): boolean { return !this.stuck && !this.shut }
  rattle(): void { this.shiver = 1; this.g.sfx('click', { pitch: 0.7 }); this.g.sfx('creak', { pitch: 1.3, vol: 0.7 }) }
  get path(): { x: number; y: number }[] { const r = ring(this.g.portrait); return [{ x: r.x, y: r.top }, { x: r.x, y: r.bottom + 30 }] }
  private spring(): void {
    if (this.fold > 0.08) { this.g.sfx('pop', { pitch: 0.6 }); this.g.sfx('whoosh') }
    void this.g.tween<Parasol>(this, { fold: 0 }, { d: 0.5, ease: 'elastic' })
  }
  private close(): void {
    if (this.shut) return
    this.shut = true; this.drag.enabled = false; this.g.input.release()
    this.g.sfx('thud', { pitch: 1.4 }); void this.handle.squash(0.2)
    this.on.closed()
  }
  stepOut(): void { void this.g.tween<Parasol>(this, { out: 1 }, { d: 0.8, ease: 'inOut' }) }
  private get middle(): number {
    const { portrait, view } = this.g, { x } = ring(portrait)
    return x + (portrait ? Math.max(0, Math.min(46, view.x + view.w - 32 - x)) : 0) * this.out
  }
  /** The last water slides off the folded canopy. */
  async pour(): Promise<void> { await this.g.tween(this.puddle, { left: 0 }, { d: 0.35, ease: 'in' }) }
  get top(): { x: number; y: number } { const r = ring(this.g.portrait); return { x: this.middle, y: r.top - 120 } }

  tick(dt: number, now: number): void {
    if (!this.root.visible) return
    const r = ring(this.g.portrait), f = Math.max(-0.12, this.fold), foot = this.g.pos(598, 748)
    if (!this.handle.held) this.handle.at(this.middle, r.top + (r.bottom - r.top) * Math.max(0, this.fold))
    this.shiver = this.shiver < 0.01 ? 0 : this.shiver * Math.exp(-dt * 4)
    const sh = Math.sin(now * 50) * this.shiver * 5, w = 118 - 92 * f, rim = r.top - 62 + 74 * f, tip = r.top - 168, x = this.middle
    // Five gores between the tip and the scalloped rim; they close up as the ring comes down.
    const gores = Array.from({ length: 5 }, (_, i) => {
      const x0 = x - w + (i * 2 * w) / 5, x1 = x0 + (2 * w) / 5, dome = (1 - f) * 0.9
      const edge = (px: number) => { const k = (px - x) / w; return `C${(x + k * w * (0.55 + 0.35 * dome) + sh).toFixed(1)} ${(tip + 22 + Math.abs(k) * 18).toFixed(1)} ${px.toFixed(1)} ${(rim - 52 + 20 * f).toFixed(1)} ${px.toFixed(1)} ${rim.toFixed(1)}` }
      const back = (px: number) => { const k = (px - x) / w; return `C${px.toFixed(1)} ${(rim - 52 + 20 * f).toFixed(1)} ${(x + k * w * (0.55 + 0.35 * dome) + sh).toFixed(1)} ${(tip + 22 + Math.abs(k) * 18).toFixed(1)} ${x + sh} ${tip}` }
      return `<path d="M${x + sh} ${tip}${edge(x0)}Q${((x0 + x1) / 2).toFixed(1)} ${(rim + 26).toFixed(1)} ${x1.toFixed(1)} ${rim.toFixed(1)}${back(x1)}Z" fill="${i % 2 ? P.cream : P.magenta}"/>`
    }).join('')
    const puddle = this.puddle.left > 0.05 && f > 0.5 ? `<path d="${smooth([[x - 16, tip + 34], [x + 2, tip + 10], [x + 18, tip + 36], [x + 20, tip + 66], [x, tip + 80], [x - 19, tip + 62]])}" fill="${P.aqua}" opacity="${this.puddle.left}"/>` : ''
    const art = `<path d="M${x} ${tip}V${foot}" stroke="${C.ink}" stroke-width="13" opacity=".14" transform="translate(4 4)"/><path d="M${x} ${tip - 10}V${foot}" stroke="${P.cream}" stroke-width="13" stroke-linecap="round"/><path d="M${x + 3} ${tip}V${foot}" stroke="#E3CFA8" stroke-width="4"/>${cut.path(`M${x - 46} ${foot + 8}Q${x - 40} ${foot - 22} ${x} ${foot - 22}Q${x + 40} ${foot - 22} ${x + 46} ${foot + 8}Z`, P.deep, { sh: 5 })}
      <g opacity=".14" transform="translate(5 9)"><path d="M${x} ${tip}L${x - w} ${rim}H${x + w}Z" fill="${C.ink}"/></g>${gores}${puddle}<circle cx="${x + sh}" cy="${tip - 8}" r="10" fill="${P.sun}"/>`
    if (art !== this.drawn) { this.drawn = art; setMarkup(this.canopy, art) }
  }
}
