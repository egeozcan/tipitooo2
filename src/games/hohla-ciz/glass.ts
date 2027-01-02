import type { Pt } from '../../kit'
import { P } from './palette'
import { COLS, ROWS, clearShare, type Field } from './reading'
import { fine, circle, oval, paint, path, sheet, type Shape } from './shapes'

export const GW = 720, GH = 560
const RES = 1.5
/** A line has to be this long before the bell counts it as a drawing; a dot counts 30. */
export const ENOUGH = 120
export const FINGER = 38, MITTEN = 120
const TAU = Math.PI * 2

/** One drawing: where the glass is clear, a pale rim along the lines, and a coarse copy to read from. */
class Page {
  readonly mask = sheet(GW, GH, RES * fine.share)
  readonly rim = sheet(GW, GH, 0.75 * fine.share)
  private coarse = sheet(COLS, ROWS, 1, true)
  ink = 0
  /** The mitten has been over it: breath covers it for good instead of keeping it. */
  wiped = false
  get drawn(): boolean { return this.ink >= 60 && !this.wiped }

  line(a: Pt, b: Pt, w: number): void {
    this.each((c, k) => {
      c.lineWidth = (w + (c === this.rim ? 11 : 0)) * k; c.beginPath()
      c.moveTo(a.x * k, a.y * k); c.lineTo(b.x * k + 0.01, b.y * k); c.stroke()
    })
  }
  private each(fn: (c: CanvasRenderingContext2D, k: number) => void): void {
    for (const [c, k, ink] of [[this.mask, 1, '#000'], [this.rim, 1, '#E3ECF1'], [this.coarse, 1 / 8, '#000']] as const) { c.strokeStyle = ink; c.lineCap = 'round'; fn(c, k) }
  }
  read(): Field {
    const d = this.coarse.getImageData(0, 0, COLS, ROWS).data, f = new Uint8Array(COLS * ROWS)
    for (let i = 0; i < f.length; i++) f[i] = d[i * 4 + 3]
    return f
  }
  clear(): void {
    this.mask.clearRect(0, 0, GW, GH); this.rim.clearRect(0, 0, GW, GH); this.coarse.clearRect(0, 0, COLS, ROWS)
    this.ink = 0; this.wiped = false
  }
  copy(from: Page): void {
    this.clear()
    this.mask.drawImage(from.mask.canvas, 0, 0, GW, GH); this.rim.drawImage(from.rim.canvas, 0, 0, GW, GH); this.coarse.drawImage(from.coarse.canvas, 0, 0)
    this.ink = from.ink; this.wiped = from.wiped
  }
}

/** Breath rolling over the pane: it covers the old drawing, waits a moment, and the new one melts through. */
interface Breath { from: Pt[]; t: number; old: Page | null; fresh: Page; seed: number }
const ROLL = 1.1, HOLD = 0.3, MELT = 0.45
interface Disc { x: number; y: number; r: number; t: number }
interface Ghost { pts: Pt[]; t: number; speed: number; len: number }

/** The steamed-up pane: the child's drawings, the breath, and everything that is cut by the lines. */
export class Glass {
  /** Fog, shadow and misty heads with the lines cut out; and the same in one dark colour, as the shadow it casts. */
  private comp = sheet(GW, GH, RES * fine.share)
  private shade = sheet(GW, GH, 0.75 * fine.share)
  private fog = sheet(GW, GH, 0.75 * fine.share)
  private pages: Page[] = [new Page()]
  private at = 0
  private spare: Page[] = []
  private breath: Breath | null = null
  /** Until the first breath the pane is clear. */
  private fogged = false
  private flips = 0
  private discs: Disc[] = []
  private ghost: Ghost | null = null
  /** Dots under fingers that have not moved yet; a palm's dot fogs over again. */
  dots: { x: number; y: number; r: number }[] = []
  /** Painted into the fog before the lines are cut out. */
  misty: ((c: CanvasRenderingContext2D) => void) | null = null
  opacity = 0.84
  /** 0…1: how dark it is behind the fog, so that only the lines let light through. For the last picture. */
  night = 0
  /** 0…1: how clearly the hidden drawing shows. */
  shimmer = 0
  dirty = true

  constructor() {
    const lumps: Shape[] = [
      path(`M0 0H${GW}V${GH}H0Z`, P.fog), oval(150, 110, 210, 96, '#A9BBCA', { alpha: 0.35 }), oval(560, 70, 240, 74, '#A9BBCA', { alpha: 0.3 }), oval(600, 380, 190, 110, '#A9BBCA', { alpha: 0.32 }), oval(230, 420, 250, 90, '#A9BBCA', { alpha: 0.28 }),
      oval(380, 250, 200, 80, '#86A0B4', { alpha: 0.22 }), oval(60, 300, 90, 150, '#86A0B4', { alpha: 0.2 }), oval(700, 230, 80, 120, '#86A0B4', { alpha: 0.2 }),
      // It is thickest along the rubber.
      { d: `M0 0H${GW}V${GH}H0Z`, stroke: '#C9D5DE', w: 34, alpha: 0.35 }, { d: `M0 0H${GW}V${GH}H0Z`, stroke: '#C9D5DE', w: 16, alpha: 0.4 },
    ]
    paint(this.fog, lumps)
  }

  get page(): Page { return this.pages[this.at] }
  get ink(): number { return this.page.ink }
  /** True while the pale cloud still covers part of the pane. */
  get rolling(): boolean { return !!this.breath && this.breath.t < ROLL + HOLD }
  /** The drawing that the next breath would bring back. */
  get hidden(): Page | null {
    const next = this.pages[(this.at + 1) % this.pages.length]
    return next !== this.page && next.drawn ? next : null
  }
  get wipedShare(): number { return clearShare(this.read()) }
  read(): Field { return this.page.read() }

  // ------------------------------------------------------------------ drawing
  line(a: Pt, b: Pt, w = FINGER): void {
    this.page.line(a, b, w); this.breath?.fresh.line(a, b, w)
    this.page.ink += Math.hypot(b.x - a.x, b.y - a.y)
    this.flips = 0
    this.discs = this.discs.filter(d => Math.hypot(d.x - b.x, d.y - b.y) > d.r + w / 2)
    this.dirty = true
  }
  dot(p: Pt, w: number): void {
    this.line(p, p, w)
    this.page.ink += 30
  }
  /** The mitten's first stroke keeps what was there in the fog, once per breath. */
  startWiping(): void {
    if (this.page.wiped) return
    if (this.page.drawn) {
      const kept = this.page, copy = this.blank()
      copy.copy(kept)
      // At most three sheets: the oldest hidden one makes room.
      if (this.pages.length > 2) this.drop((this.at + 1) % this.pages.length)
      this.pages.splice(this.pages.indexOf(kept), 1, copy, kept)
      this.at = this.pages.indexOf(copy)
    }
    this.page.wiped = true
    this.dirty = true
  }
  /** Whatever gets rubbed from here on: the next breath brings back what is on the pane now. */
  keep(): void { this.page.wiped = false; this.startWiping() }
  /** A small round of fog over a line, for a few seconds. */
  puff(p: Pt, r = 50): void { this.discs.push({ ...p, r, t: 0 }); this.dirty = true }

  // ------------------------------------------------------------------ breath
  private blank(): Page { const p = this.spare.pop() ?? new Page(); p.clear(); return p }
  private drop(i: number): void {
    const [p] = this.pages.splice(i, 1)
    this.spare.push(p)
    if (i < this.at) this.at--
  }
  /** Swap the drawing with the hidden one (or with empty fog). `fresh`: forget everything, a new window. */
  breathe(from: Pt[], fresh = false): void {
    const old = this.page, had = this.pages.length > 1, first = !this.fogged
    this.fogged = true
    // What an eager finger has drawn on the clear pane appears with the first fog.
    if (first) this.flips = 0
    else if (fresh) {
      this.pages = [this.blank()]; this.at = 0; this.flips = 0
    } else if (old.wiped || old.ink < 60) {
      // Wiped or empty glass is not worth keeping.
      if (had) { this.pages.splice(this.at, 1); this.at %= this.pages.length } else this.pages = [this.blank()]
    } else if (!had || (this.flips >= 2 && this.pages.length === 2)) {
      // Whoever turns the same two pictures round and round is looking for an empty page.
      this.pages.splice(this.at + 1, 0, this.blank()); this.at++; this.flips = 0
    } else { this.at = (this.at + 1) % this.pages.length; this.flips++ }
    const last = this.breath
    if (last) this.spare.push(last.fresh)
    this.breath = { from, t: 0, old: first ? null : old, fresh: this.blank(), seed: from[0].x }
    this.dirty = true
  }
  /** Lines glow up along `pts` for a moment and fog over again: what the ghost finger draws. */
  showGhost(pts: Pt[], speed: number, delay: number): void {
    let len = 0
    for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)
    this.ghost = { pts, t: -delay, speed, len }
  }
  hideGhost(): void { if (this.ghost) { this.ghost = null; this.dirty = true } }

  tick(dt: number): void {
    const b = this.breath
    if (b) {
      b.t += dt; this.dirty = true
      if (b.t > ROLL + HOLD + MELT) {
        this.breath = null
        this.spare.push(b.fresh)
        if (b.old && !this.pages.includes(b.old) && !this.spare.includes(b.old)) this.spare.push(b.old)
      }
    }
    for (const d of this.discs) { d.t += dt; if (d.t < 0.3 || d.t > 3) this.dirty = true }
    this.discs = this.discs.filter(d => d.t < 3.5)
    const g = this.ghost
    if (g) { g.t += dt; this.dirty = true; if (g.t > g.len / g.speed + 0.9) this.ghost = null }
    if (this.dots.length) this.dirty = true
  }

  // ------------------------------------------------------------------ picture
  private cloud(b: Breath, grow: number): Path2D {
    const p = new Path2D(), far = 1000 * grow
    for (const s of b.from) for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + b.seed, k = 0.5 + 0.14 * Math.sin(i * 5.1 + b.seed), x = s.x + Math.cos(a) * far * k, y = s.y + Math.sin(a) * far * k * 0.9, r = far * (0.4 + 0.08 * Math.sin(i * 2.7))
      p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU)
      if (!i) { p.moveTo(s.x + far * 0.55, s.y); p.arc(s.x, s.y, far * 0.55, 0, TAU) }
    }
    return p
  }
  private cut(page: Page): void { this.comp.globalCompositeOperation = 'destination-out'; this.comp.drawImage(page.mask.canvas, 0, 0, GW, GH); this.comp.globalCompositeOperation = 'source-over' }

  private compose(): void {
    const c = this.comp, b = this.breath, rolling = !!b && b.t < ROLL, shown = rolling ? b.old : this.fogged ? this.page : null
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'
    c.clearRect(0, 0, GW, GH)
    if (shown) {
      c.drawImage(this.fog.canvas, 0, 0, GW, GH)
      this.misty?.(c)
      const hidden = rolling ? null : this.hidden
      if (hidden) {
        c.globalAlpha = 0.24 + this.shimmer * 0.5; c.drawImage(hidden.rim.canvas, 0, 0, GW, GH)
        c.globalAlpha = 0.16 + this.shimmer * 0.3; this.cut(hidden); c.globalAlpha = 1
      }
      c.drawImage(shown.rim.canvas, 0, 0, GW, GH)
      this.cut(shown)
    }
    if (this.ghost) this.cutGhost(this.ghost)
    if (b) {
      const grow = Math.min(1, b.t / ROLL), melt = Math.max(0, (b.t - ROLL - HOLD) / MELT)
      const near = this.cloud(b, 1 - (1 - grow) ** 1.6), front = this.cloud(b, Math.max(0, 1 - (1 - grow) ** 1.6 - 0.05 * (1 - grow)))
      c.globalAlpha = 0.7 * (1 - melt); c.fillStyle = P.breath; c.fill(near)
      c.globalAlpha = 1 - melt; c.fillStyle = '#DCE5EB'; c.fill(front)
      c.globalAlpha = 1
      this.cut(b.fresh)
    }
    if (this.dots.length) {
      c.fillStyle = '#E3ECF1'
      for (const d of this.dots) { c.beginPath(); c.arc(d.x, d.y, d.r + 5, 0, TAU); c.fill() }
      c.globalCompositeOperation = 'destination-out'
      for (const d of this.dots) { c.beginPath(); c.arc(d.x, d.y, d.r, 0, TAU); c.fill() }
      c.globalCompositeOperation = 'source-over'
    }
    for (const d of this.discs) {
      const k = Math.min(1, d.t / 0.25), out = Math.max(0, (d.t - 3) / 0.5)
      c.globalAlpha = 1 - out
      paint(c, [circle(d.x, d.y, d.r * (0.6 + 0.4 * k), P.breath), oval(d.x - d.r * 0.25, d.y - d.r * 0.3, d.r * 0.4, d.r * 0.26, '#E3ECF1')], 1 - out)
    }
    c.globalAlpha = 1
    const s = this.shade
    s.globalCompositeOperation = 'source-over'; s.clearRect(0, 0, GW, GH)
    s.drawImage(c.canvas, 0, 0, GW, GH)
    s.globalCompositeOperation = 'source-in'; s.fillStyle = this.night ? '#1A2266' : '#141A3C'; s.fillRect(0, 0, GW, GH)
  }
  private cutGhost(g: Ghost): void {
    if (g.t <= 0) return
    const c = this.comp, want = Math.min(g.len, g.t * g.speed), fade = Math.min(1, Math.max(0, (g.len / g.speed + 0.9 - g.t) / 0.6))
    let left = want
    c.beginPath(); c.moveTo(g.pts[0].x, g.pts[0].y)
    for (let i = 1; i < g.pts.length && left > 0; i++) {
      const a = g.pts[i - 1], b = g.pts[i], d = Math.hypot(b.x - a.x, b.y - a.y), k = Math.min(1, left / (d || 1))
      c.lineTo(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k)
      left -= d
    }
    c.lineCap = c.lineJoin = 'round'; c.lineWidth = FINGER - 4
    c.globalCompositeOperation = 'destination-out'; c.globalAlpha = 0.5 * fade; c.stroke()
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'
  }

  /** Lay the fog over whatever has been painted on `c`. */
  paint(c: CanvasRenderingContext2D): void {
    if (this.dirty || this.misty) { this.dirty = false; this.compose() }
    c.globalAlpha = 0.34; c.drawImage(this.shade.canvas, 3, 6, GW, GH)
    if (this.night) { c.globalAlpha = this.night; c.drawImage(this.shade.canvas, 0, 0, GW, GH) }
    c.globalAlpha = this.opacity; c.drawImage(this.comp.canvas, 0, 0, GW, GH)
    c.globalAlpha = 1
  }
}
