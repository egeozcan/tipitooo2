import type { Pt } from '../../kit'
import { clamp, dist, resample, soften, Track } from './paths'

/**
 * The child's own trick: the curliest 500–900 units of a free stroke, smoothed until a wide ribbon can lie on it.
 * It may cross itself, but never runs along itself.
 */
export interface Trick { pts: Pt[]; turn: number; /** Drawn larger than it was: see that it stays on the stage. */ grown?: boolean }

/** A plain drag is no trick; about three quarters of a circle is. */
const ENOUGH_TURN = 270
const GRID = 15, SHORTEST = 500, LONGEST = 900
/** Tightest bend in units: smaller curls are drawn larger, up to `GROW` times. */
const TIGHTEST = 50, GROW = 1.4
const DEG = 180 / Math.PI

const heading = (pts: readonly Pt[], i: number) => Math.atan2(pts[i + 1].y - pts[i].y, pts[i + 1].x - pts[i].x)
const bend = (a: number, b: number) => { const d = b - a; return Math.atan2(Math.sin(d), Math.cos(d)) }

/** Turning in degrees at every point of an evenly spaced line. */
function bends(pts: readonly Pt[]): number[] {
  return pts.map((_, i) => (i === 0 || i >= pts.length - 1 ? 0 : Math.abs(bend(heading(pts, i - 1), heading(pts, i))) * DEG))
}
/** Radius of the tightest bend, looked at over about 60 units. */
function tightest(pts: readonly Pt[], grid = GRID): number {
  const b = bends(pts), w = Math.max(2, Math.round(60 / grid))
  let most = 0
  for (let i = 0; i + w <= b.length; i++) most = Math.max(most, b.slice(i, i + w).reduce((a, v) => a + v, 0))
  return most ? (w * grid) / (most / DEG) : Infinity
}
/** Where does the line come back to run beside itself (rather than cross)? Index of the first such point after `from`. */
function doublesBack(pts: readonly Pt[], from: number, to: number): number {
  const gap = Math.ceil(130 / GRID)
  for (let j = from + gap; j < to; j++) {
    for (let i = from; i <= j - gap; i++) {
      if (dist(pts[i], pts[j]) < 60 && Math.abs(Math.cos(heading(pts, i) - heading(pts, j))) > 0.8) return j
    }
  }
  return to
}

/** The best trick in what the finger has drawn, or null. `done`: the stroke has come to an end, so a small one is not just the beginning of something bigger. */
export function findTrick(trail: readonly Pt[], done = true): Trick | null {
  return trail.length < 8 ? null : curliest(trail) ?? (done ? opened(trail) : null)
}
/** Small circles and tight zigzags are somebody's trick as well, but a wide ribbon would lie on top of itself: open them up as little as it takes. */
const SMALLEST = 50, TURN_OF_SMALL = 300, LARGER = [1.25, 1.6, 2, 2.6, 3.3], WIDER = [...LARGER, 4.5, 6.5]
/** The end of a trail, `length` units of it. */
function last(trail: readonly Pt[], length: number): Pt[] {
  let from = trail.length - 1, l = 0
  while (from > 0 && l < length) { l += dist(trail[from], trail[from - 1]); from-- }
  return resample(trail.slice(from), GRID / 2)
}
/** The direction (0…180°) in which a line runs to and fro, or null if it runs in every direction, as circles do. */
function strokes(pts: readonly Pt[]): number | null {
  let c = 0, s = 0
  for (let i = 0; i + 1 < pts.length; i++) { const h = 2 * heading(pts, i); c += Math.cos(h); s += Math.sin(h) }
  return Math.hypot(c, s) / pts.length > 0.45 ? Math.atan2(s, c) / 2 : null
}
function opened(trail: readonly Pt[]): Trick | null {
  const much = LONGEST * 1.5, along = strokes(last(trail, much)), ux = Math.cos(along ?? 0), uy = Math.sin(along ?? 0)
  let spare: Trick | null = null
  for (const k of along == null ? LARGER : WIDER) {
    const pts = last(trail, along == null ? much / k : much), xs = pts.map(p => p.x), ys = pts.map(p => p.y)
    // A finger that only trembles draws nothing.
    if (Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) < SMALLEST) continue
    const mx = xs.reduce((a, v) => a + v, 0) / xs.length, my = ys.reduce((a, v) => a + v, 0) / ys.length
    // A zigzag is pulled apart sideways like an accordion; everything else grows evenly.
    const t = curliest(pts.map(({ x, y }) => {
      const dx = x - mx, dy = y - my, a = (dx * ux + dy * uy) * (along == null ? k : 1), b = (dy * ux - dx * uy) * k
      return { x: mx + a * ux - b * uy, y: my + a * uy + b * ux }
    }))
    if (!t || t.turn < TURN_OF_SMALL) continue
    t.grown = true
    if (tightest(resample(t.pts, GRID)) > TIGHTEST * 0.8) return t
    spare ??= t
  }
  return spare
}
function curliest(trail: readonly Pt[]): Trick | null {
  const line = resample(soften(resample(trail, GRID), 2, 2), GRID), b = bends(line)
  const least = Math.round(SHORTEST / GRID), most = Math.round(LONGEST / GRID)
  let best: { from: number; to: number; turn: number } | null = null
  for (let from = 0; from + least < line.length; from += 2) {
    const to = doublesBack(line, from, Math.min(line.length - 1, from + most))
    if (to - from < least) continue
    let turn = 0
    for (let i = from + 1; i < to; i++) turn += b[i]
    if (!best || turn > best.turn) best = { from, to, turn }
  }
  if (!best || best.turn < ENOUGH_TURN) return null
  let pts = line.slice(best.from, best.to + 1)
  for (let i = 0; i < 6 && tightest(pts) * GROW < TIGHTEST; i++) pts = resample(soften(pts, 2), GRID)
  const turn = bends(pts).reduce((a, v) => a + v, 0), k = clamp(TIGHTEST / tightest(pts), 1, GROW)
  if (turn < ENOUGH_TURN) return null
  const cx = pts.reduce((a, p) => a + p.x, 0) / pts.length, cy = pts.reduce((a, p) => a + p.y, 0) / pts.length
  return { pts: pts.map(p => ({ x: cx + (p.x - cx) * k, y: cy + (p.y - cy) * k })), turn }
}

export interface Area { x0: number; x1: number; top: number; bottom: number }
/** The trick as a ribbon from the seller to the bell: scaled evenly into the path area, with a way in and a way out. */
export function trickTrack(trick: readonly Pt[], a: Area): Track {
  const humps = wave(trick, a)
  if (humps) return new Track(humps)
  const xs = trick.map(p => p.x), ys = trick.map(p => p.y)
  const l = Math.min(...xs), r = Math.max(...xs), t = Math.min(...ys), b = Math.max(...ys), w = a.x1 - a.x0, h = a.bottom - a.top
  const k = Math.min(1.5, (w - 150) / Math.max(1, r - l), h / Math.max(1, b - t))
  const cx = (a.x0 + a.x1) / 2, top = a.top + (h - (b - t) * k) / 2
  const pts = trick.map(p => ({ x: cx + (p.x - (l + r) / 2) * k, y: top + (p.y - t) * k }))
  // The ribbon looks the same either way round: run it the way that needs less twisting to join in and to reach the bell.
  const [there, back] = [pts, [...pts].reverse()].map(p => joined(p, a))
  return new Track(twist(there) <= twist(back) ? there : back)
}
/** The widest turn that a ribbon this wide can take without lying on itself. */
const ROUND = 50
/**
 * A wave or a zigzag has bends far too tight for the ribbon, and smoothing would leave a flat line. So it is built anew
 * from its own peaks and dips: fewer of them, if need be, but at their full height. Null for anything that loops.
 */
function wave(trick: readonly Pt[], a: Area): Pt[] | null {
  const from = trick[0], to = trick[trick.length - 1], far = dist(from, to)
  if (far < 120) return null
  let ux = (to.x - from.x) / far, uy = (to.y - from.y) / far
  if (ux < 0) { ux = -ux; uy = -uy }
  const pts = (to.x < from.x ? [...trick].reverse() : trick).map(p => ({ along: p.x * ux + p.y * uy, deep: p.y * ux - p.x * uy }))
  let furthest = -Infinity
  for (const p of pts) { if (p.along < furthest - 40) return null; furthest = Math.max(furthest, p.along) }
  // Heights of start, peaks, dips and end, one after the other.
  const turns = [pts[0].deep]
  let way = 0, last = pts[0].deep
  for (const { deep } of pts) {
    if (way && (deep - last) * way > 0) last = deep
    else if (Math.abs(deep - last) > 30) { if (way) turns.push(last); way = Math.sign(deep - last); last = deep }
  }
  turns.push(last)
  let best: { heights: number[]; much: number } | null = null
  for (const n of [3, 5]) {
    const gap = (a.x1 - a.x0) / (n + 1), highest = Math.min(a.bottom - LOW - a.top, (2 * gap * gap * SNAKE ** 2) / (Math.PI ** 2 * ROUND))
    for (let i = 0; i + n <= turns.length; i++) {
      const some = turns.slice(i, i + n), top = Math.min(...some), size = Math.max(...some) - top
      // It climbs to a peak first, and ends on one.
      if (some[0] > some[1]) continue
      const k = Math.min(1.3, highest / size), heights = some.map(v => (v - top - size) * k)
      const much = heights.slice(1).reduce((sum, v, j) => sum + (v - heights[j]) ** 2, 0)
      if (!best || much > best.much) best = { heights, much }
    }
  }
  if (!best) return null
  const stops = [a.bottom, ...best.heights.map(v => a.bottom - LOW + v), a.bottom], gap = (a.x1 - a.x0) / (stops.length - 1)
  // Round at the peaks and steep between them, like a snake.
  return soften(resample(stops.slice(1).flatMap((y, i) => Array.from({ length: 24 }, (_, j) => {
    const t = (j + (i ? 1 : 0)) / (i ? 24 : 23)
    return { x: a.x0 + gap * (i + t + ((SNAKE - 1) * Math.sin(2 * Math.PI * t)) / (2 * Math.PI)), y: stops[i] + ((y - stops[i]) * (1 - Math.cos(Math.PI * t))) / 2 }
  }))), 2)
}
/** How much faster than evenly the wave runs on at its peaks, and how far above the ends of the ribbon its dips lie. */
const SNAKE = 1.85, LOW = 45
const twist = (line: readonly Pt[]) => bends(resample(line, GRID)).reduce((a, v) => a + v, 0)
function joined(pts: readonly Pt[], a: Area): Pt[] {
  const start = { x: a.x0, y: a.bottom }, end = { x: a.x1, y: a.bottom }
  let line = soften(resample([start, ...link(start, pts[0], pts[2], 1), ...pts, ...link(pts[pts.length - 1], end, pts[pts.length - 3], -1), end]), 6, 2)
  for (let i = 0; i < 5 && tightest(resample(line, GRID)) < 62; i++) line = soften(line, 6)
  return line
}
/** A soft curve that leaves or joins the trick in the trick's own direction. `side` 1: towards `b`, whose line goes on to `next`. */
function link(a: Pt, b: Pt, next: Pt, side: 1 | -1): Pt[] {
  const joint = side === 1 ? b : a, far = side === 1 ? a : b, reach = Math.min(170, dist(a, b) * 0.5)
  const d = dist(joint, next) || 1, near = { x: joint.x + ((joint.x - next.x) / d) * reach, y: joint.y + ((joint.y - next.y) / d) * reach }
  const calm = { x: far.x + side * reach, y: far.y }
  const [c1, c2] = side === 1 ? [calm, near] : [near, calm]
  return Array.from({ length: 13 }, (_, i) => {
    const t = (i + 1) / 14, u = 1 - t
    return {
      x: u ** 3 * a.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t ** 3 * b.x,
      y: u ** 3 * a.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t ** 3 * b.y,
    }
  })
}
