import { C, cut, darken, el, fromMarkup, lighten, type Game, type Pt, type Sprite } from '../../kit'
import { P, RAINBOW } from './palette'
import { clamp, type Track } from './paths'

const WIDE = 50, CHUNK = 96, DASH = 50
const pathOf = (pts: readonly Pt[]) => 'M' + pts.map(p => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')
/** Strokes on top of each other make the edges: [width, colour]. */
const PLAIN: [number, string][] = [[WIDE, P.cherry], [WIDE - 13, P.vanilla]]
const OWN: [number, string][] = [...RAINBOW.map((c, i) => [WIDE + 4 - i * 5.4, c] as [number, string]), [WIDE - 25, P.vanilla]]

const jingle = cut.circle(0, 13, 14, P.brass, { sh: 3 }) + `<path d="M-12 14H12" stroke="${darken(P.brass, 0.3)}" stroke-width="4"/><circle cx="0" cy="20" r="3.500" fill="${darken(P.brass, 0.45)}"/><circle cx="-5" cy="6" r="4" fill="${lighten(P.brass, 0.55)}"/><circle cx="0" cy="-2" r="4" fill="none" stroke="${P.brass}" stroke-width="3.500"/>`
/** The rolled-up part, seen from the edge: a paper snail. */
const snail = (own: boolean) => cut.circle(0, 0, 25, own ? RAINBOW[0] : P.cherry, { sh: 5 }) + `<circle r="19" fill="${P.vanilla}"/>` +
  `<path d="M0 0C5 -3 9 3 4 7C-3 12 -12 5 -10 -4C-7 -14 8 -15 14 -5" stroke="${own ? RAINBOW[3] : P.cherry}" stroke-width="4.500" fill="none" stroke-linecap="round"/>`

interface Chunk { from: number; to: number; paths: SVGPathElement[]; shown: string }
interface Jingle { s: number; note: string; el: Element; rung: boolean; hop: { y: number; a: number; r: number } }

/** A belled ribbon along a track. Everything before `rolled` lies in the curl; everything after `shown` is not unrolled yet. */
export class Ribbon {
  rolled = 0
  shown = 0
  readonly bells: Jingle[]
  private readonly root: Sprite
  private readonly chunks: Chunk[] = []
  private readonly shadow: SVGPathElement
  private readonly dashes: { s: number; el: Element }[] = []
  private readonly dashHolder: SVGGElement
  private readonly curl: Element; private readonly tail: Element
  private spin = 0
  private lightFor = 0
  private jiggle = 0
  private lastRolled = 0
  private readonly offTick: () => void

  constructor(private readonly g: Game, parent: Sprite, readonly track: Track, private readonly o: { own?: boolean; notes?: readonly string[]; /** Just hangs there: both ends stay curled up. */ onShow?: boolean }) {
    const own = !!o.own
    this.root = g.add('', { parent, inert: true })
    const host = this.root.art, line = (width: number, stroke: string, to: Element) => el('path', { fill: 'none', stroke, 'stroke-width': width, 'stroke-linejoin': 'round' }, to)
    this.shadow = line(WIDE, C.ink, host); this.shadow.setAttribute('opacity', '.16'); this.shadow.setAttribute('transform', 'translate(3 9)')
    const holder = el('g', {}, host)
    for (let from = 0; from < track.length; from += CHUNK) this.chunks.push({ from, to: Math.min(track.length, from + CHUNK), paths: (own ? OWN : PLAIN).map(([w, c]) => line(w, c, holder)), shown: '' })
    this.dashHolder = el('g', {}, host)
    for (let s = DASH * 0.8; s < track.length - 30; s += DASH) this.dashes.push({ s, el: el('path', { d: 'M-6 -8L5 0L-6 8', fill: 'none', stroke: own ? '#F0A03C' : '#E8808B', 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, this.dashHolder) })
    const notes = o.notes ?? []
    this.bells = notes.map((note, i) => { const e = fromMarkup(jingle); host.appendChild(e); return { s: (track.length * (i + 0.75)) / (notes.length + 0.35), note, el: e, rung: false, hop: { y: 0, a: 1, r: 0 } } })
    this.tail = fromMarkup(snail(own)); this.curl = fromMarkup(snail(own)); host.append(this.tail, this.curl)
    this.offTick = g.tick(dt => this.draw(dt))
    this.draw(0)
  }
  /** Bells that lie before `s` have rung already: for a ribbon that is laid again after the screen has turned. */
  skip(s: number): void { for (const b of this.bells) if (b.s < s) { b.rung = true; b.hop.a = 0 } }
  /** Unrolls up to `s` with a rattle. */
  unroll(s: number, d: number): Promise<void> { return this.g.tween(this as Ribbon, { shown: Math.min(s, this.track.length) }, { d, ease: 'inOut' }) }
  /** Dashes run ahead of the curl: this way. */
  light(sec: number): void { this.lightFor = Math.max(this.lightFor, sec) }
  jingleCurl(): void { this.jiggle = 0.5 }
  /** After an oval has been turned round. */
  refresh(): void { for (const c of this.chunks) c.shown = '' }
  /** The curl has just passed this bell, forwards or backwards. */
  ring(i: number, back: boolean): void {
    const b = this.bells[i], h = b.hop
    b.rung = !back
    if (back) { h.a = 1; h.y = -30; void this.g.tween(h, { y: 0, r: 0 }, { d: 0.4, ease: 'bounce' }) } else {
      h.r = 26
      void this.g.tween(h, { y: -58, r: -40 }, { d: 0.22 }).then(() => { if (b.rung) void this.g.tween(h, { y: 34, a: 0 }, { d: 0.3, ease: 'in' }) })
    }
  }
  private draw(dt: number): void {
    const { track } = this, lo = clamp(this.rolled, 0, track.length), hi = clamp(this.shown, lo, track.length)
    let changed = false
    for (const c of this.chunks) {
      const a = Math.max(lo, c.from), b = Math.min(hi, c.to + (c.to < track.length ? 1.5 : 0)), key = a < b ? `${a.toFixed(1)} ${b.toFixed(1)}` : 'none'
      if (key === c.shown) continue
      c.shown = key; changed = true
      // The inside starts a little earlier, so that no seam shows between two pieces.
      c.paths.forEach((p, i) => p.setAttribute('d', a < b ? pathOf(track.slice(i === c.paths.length - 1 ? Math.max(lo, a - 2) : a, b)) : ''))
    }
    if (changed) {
      this.shadow.setAttribute('d', hi - lo > 1 ? pathOf(track.slice(lo, hi)) : '')
      for (const { s, el } of this.dashes) {
        const on = s > lo + 26 && s < hi - 8, p = track.at(s)
        el.setAttribute('visibility', on ? 'visible' : 'hidden')
        if (on) el.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${track.angle(s).toFixed(0)})`)
      }
    }
    const now = this.g.clock.now
    if (this.lightFor > 0) {
      this.lightFor -= dt
      for (const { s, el } of this.dashes) {
        const wave = this.lightFor > 0 ? Math.max(0, Math.sin((s - lo) / 62 - now * 9)) ** 2 : 0
        el.setAttribute('stroke-width', (6 + wave * 6).toFixed(1)); el.setAttribute('stroke', wave > 0.45 ? '#FF9F1C' : '#E8808B')
      }
    }
    for (const b of this.bells) {
      const p = track.at(b.s), on = b.s < hi && b.hop.a > 0.02
      b.el.setAttribute('visibility', on ? 'visible' : 'hidden')
      if (on) { b.el.setAttribute('transform', `translate(${p.x.toFixed(1)} ${(p.y + 14 + b.hop.y).toFixed(1)}) rotate(${(b.hop.r + Math.sin(now * 2.2 + b.s) * 5).toFixed(1)})`); b.el.setAttribute('opacity', b.hop.a.toFixed(2)) }
    }
    this.spin += (lo - this.lastRolled) * 2.1; this.lastRolled = lo
    this.jiggle = Math.max(0, this.jiggle - dt)
    const at = track.at(lo), end = track.at(hi), size = 0.8 + 0.55 * Math.sqrt(lo / track.length), left = track.length - hi > 2
    this.curl.setAttribute('transform', `translate(${(at.x + Math.sin(now * 40) * this.jiggle * 14).toFixed(1)} ${(at.y + 4).toFixed(1)}) rotate(${this.spin.toFixed(0)}) scale(${size.toFixed(2)})`)
    this.curl.setAttribute('visibility', lo > 12 || this.o.onShow ? 'visible' : 'hidden')
    this.tail.setAttribute('transform', `translate(${end.x.toFixed(1)} ${end.y.toFixed(1)}) rotate(${(-hi * 2.1).toFixed(0)}) scale(${(0.8 + 0.5 * Math.sqrt(1 - hi / track.length)).toFixed(2)})`)
    this.tail.setAttribute('visibility', left || this.o.onShow ? 'visible' : 'hidden')
  }
  fade(to: number, d: number): Promise<void> { return this.root.to({ alpha: to }, { d }) }
  moveTo(parent: Sprite): void { this.root.moveTo(parent) }
  remove(): void { this.offTick(); this.root.remove() }
}
