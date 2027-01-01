import type { Pt } from '../../kit'

export const dist = (a: Pt, b: Pt): number => Math.hypot(a.x - b.x, a.y - b.y)
export const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v))
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t

const STEP = 6

/** Points about every `STEP` units along straight pieces. */
function dense(corners: readonly Pt[], step = STEP): Pt[] {
  const out: Pt[] = []
  for (let i = 0; i < corners.length - 1; i++) {
    const a = corners[i], b = corners[i + 1], n = Math.max(1, Math.ceil(dist(a, b) / step))
    for (let k = 0; k < n; k++) out.push({ x: lerp(a.x, b.x, k / n), y: lerp(a.y, b.y, k / n) })
  }
  out.push(corners[corners.length - 1])
  return out
}
/** A corner rounder than this folds a wide ribbon over itself on the inside of the bend. */
const BEND = 32
/** Straight pieces with arcs of radius `BEND` at the corners, so that a ribbon can lie on it without a fold. */
function rounded(corners: readonly Pt[]): Pt[] {
  const out: Pt[] = [corners[0]]
  for (let i = 1; i < corners.length - 1; i++) {
    const [a, b, c] = corners.slice(i - 1, i + 2), la = dist(a, b), lc = dist(b, c), u = { x: (a.x - b.x) / la, y: (a.y - b.y) / la }, v = { x: (c.x - b.x) / lc, y: (c.y - b.y) / lc }
    const half = Math.acos(clamp(u.x * v.x + u.y * v.y, -1, 1)) / 2, off = Math.min(BEND / Math.tan(half), la * 0.48, lc * 0.48), r = off * Math.tan(half)
    const mid = { x: u.x + v.x, y: u.y + v.y }, l = Math.hypot(mid.x, mid.y), to = r / Math.sin(half) / l, m = { x: b.x + mid.x * to, y: b.y + mid.y * to }
    const a0 = Math.atan2(b.y + u.y * off - m.y, b.x + u.x * off - m.x), a1 = Math.atan2(b.y + v.y * off - m.y, b.x + v.x * off - m.x), turn = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)), n = Math.max(2, Math.ceil((Math.abs(turn) * r) / STEP))
    for (let k = 0; k <= n; k++) out.push({ x: m.x + Math.cos(a0 + (turn * k) / n) * r, y: m.y + Math.sin(a0 + (turn * k) / n) * r })
  }
  out.push(corners[corners.length - 1])
  return dense(out)
}
/** How much lower than its corner such a bend stays, between two legs that lean by `da` and `db` units over a height of `h`. */
const cutOff = (da: number, db: number, h: number): number => BEND / Math.sin((Math.atan(da / h) + Math.atan(db / h)) / 2) - BEND
/** Rounds corners by averaging every point with its neighbours; the ends stay where they are. */
export function soften(pts: readonly Pt[], reach: number, times = 1): Pt[] {
  let now = [...pts]
  for (let t = 0; t < times; t++) {
    now = now.map((p, i) => {
      const r = Math.min(reach, i, now.length - 1 - i)
      let x = 0, y = 0
      for (let k = i - r; k <= i + r; k++) { x += now[k].x; y += now[k].y }
      return r ? { x: x / (2 * r + 1), y: y / (2 * r + 1) } : p
    })
  }
  return now
}
/** Evenly spaced points along a line. */
export function resample(pts: readonly Pt[], step = STEP): Pt[] {
  const t = new Track([...pts]), n = Math.max(1, Math.round(t.length / step))
  return Array.from({ length: n + 1 }, (_, i) => t.at((t.length * i) / n))
}
const oval = (cx: number, cy: number, rx: number, ry: number, from: number, to: number): Pt[] => {
  const n = Math.ceil((Math.abs(to - from) * Math.max(rx, ry)) / STEP)
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = lerp(from, to, i / n)
    return { x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry }
  })
}

/** A line with a length: everything on a ribbon is addressed by its distance `s` from the start. */
export class Track {
  readonly cum: number[] = [0]
  /** Ovals that are being run the other way round. */
  readonly flipped = new Set<number>()
  /** Ovals as ranges of points. They can be run either way round. */
  constructor(public pts: Pt[], readonly loops: readonly (readonly [number, number])[] = [], readonly tips: readonly number[] = []) { this.measure() }
  private measure(): void {
    this.cum.length = 1
    for (let i = 1; i < this.pts.length; i++) this.cum.push(this.cum[i - 1] + dist(this.pts[i - 1], this.pts[i]))
  }
  get length(): number { return this.cum[this.cum.length - 1] }
  /** Index of the last point at or before `s`. */
  private index(s: number): number {
    let lo = 0, hi = this.cum.length - 1
    while (lo < hi) { const m = (lo + hi + 1) >> 1; if (this.cum[m] <= s) lo = m; else hi = m - 1 }
    return lo
  }
  at(s: number): Pt {
    const w = clamp(s, 0, this.length), i = Math.min(this.index(w), this.pts.length - 2), a = this.pts[i], b = this.pts[i + 1]
    const t = (w - this.cum[i]) / (this.cum[i + 1] - this.cum[i] || 1)
    return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) }
  }
  /** Direction in degrees, looking a little ahead and behind. */
  angle(s: number): number {
    const a = this.at(s - 7), b = this.at(s + 7)
    return (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
  }
  nearest(p: Pt, from: number, to: number): { s: number; d: number } {
    let best = { s: clamp(from, 0, this.length), d: Infinity }
    const n = Math.max(1, Math.ceil((Math.min(to, this.length) - best.s) / STEP)), step = (Math.min(to, this.length) - best.s) / n, s0 = best.s
    for (let i = 0; i <= n; i++) {
      const s = s0 + step * i, d = dist(p, this.at(s))
      if (d < best.d) best = { s, d }
    }
    return best
  }
  /** Points from `a` to `b`, both included. */
  slice(a: number, b: number): Pt[] {
    const lo = clamp(a, 0, this.length), hi = clamp(b, lo, this.length)
    return [this.at(lo), ...this.pts.slice(this.index(lo) + 1, this.index(hi) + 1), this.at(hi)]
  }
  loopAt(i: number): { from: number; to: number } { return { from: this.cum[this.loops[i][0]], to: this.cum[this.loops[i][1]] } }
  /** Run one oval the other way round. */
  flip(i: number): void {
    const [a, b] = this.loops[i]
    if (!this.flipped.delete(i)) this.flipped.add(i)
    this.pts = [...this.pts.slice(0, a), ...this.pts.slice(a, b + 1).reverse(), ...this.pts.slice(b + 1)]
    this.measure()
  }
}

// ------------------------------------------------------------------ the strokes

export type Stroke = 'under' | 'nose' | 'over' | 'round' | 'zigzag'
/** Where one stroke runs: around one head, from `x0` to `x1`, between `top` and `bottom`; an oval round the head is `half` wide to either side. */
export interface Span { x0: number; x1: number; top: number; bottom: number; head: number; half: number }

/** How far the nose stroke's feet stand on either side: wide enough to be climbed rather than jerked. */
const FOOT = 86

function strokePoints(kind: Stroke, s: Span): { pts: Pt[]; loops: [number, number][]; tips: number[] } {
  const { x0, x1, top, bottom: y, head } = s, h = y - top, mid = (x0 + x1) / 2, start = { x: x0, y }, end = { x: x1, y }
  switch (kind) {
    case 'under': return { pts: dense([start, end]), loops: [], tips: [] }
    case 'nose': {
      const pts = rounded([start, { x: head - FOOT, y }, { x: head, y: top + h * 0.65 - cutOff(FOOT, FOOT, h * 0.35 + 22) }, { x: head + FOOT, y }, end])
      const tip = pts.reduce((best, p, i) => (p.y < pts[best].y ? i : best), 0)
      return { pts, loops: [], tips: [tip] }
    }
    case 'over': {
      // Not quite from edge to edge, so that two of them in a row stand on separate feet.
      const gap = Math.min(26, Math.max(0, 420 - (x1 - x0)))
      return { pts: soften([start, ...oval(mid, y, (x1 - x0) / 2 - gap, h, Math.PI, Math.PI * 2), end], 3), loops: [], tips: [] }
    }
    case 'round': {
      const before = dense([start, { x: head, y }]), ring = oval(head, y - h / 2, s.half, h / 2, Math.PI / 2, -Math.PI * 1.5), after = dense([{ x: head, y }, end])
      const from = before.length - 1, to = from + ring.length - 1
      return { pts: [...before, ...ring.slice(1), ...after.slice(1)], loops: [[from, to]], tips: [] }
    }
    case 'zigzag': {
      const w = x1 - x0, peak = top + 23 - cutOff(w * 0.1, w * 0.4, h), low = y - 20 + cutOff(w * 0.4, w * 0.4, h)
      return { pts: rounded([start, { x: x0 + w * 0.1, y: peak }, { x: mid, y: low }, { x: x1 - w * 0.1, y: peak }, end]), loops: [], tips: [] }
    }
  }
}
/** One ribbon from strokes that follow each other. */
export function trackOf(parts: readonly { kind: Stroke; span: Span }[]): Track {
  const pts: Pt[] = [], loops: [number, number][] = [], tips: number[] = []
  for (const { kind, span } of parts) {
    const p = strokePoints(kind, span), shift = pts.length ? pts.length - 1 : 0
    pts.push(...(pts.length ? p.pts.slice(1) : p.pts))
    loops.push(...p.loops.map(([a, b]) => [a + shift, b + shift] as [number, number]))
    tips.push(...p.tips.map(t => t + shift))
  }
  return new Track(pts, loops, tips)
}
