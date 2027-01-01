import type { Pt, Rnd } from '../../kit'

/**
 * Reads the drawing: how much glass is clear where, which holes the lines enclose, and where a head
 * has to go to wear it. Works on a coarse picture of the pane, one byte (0 fog … 255 clear) per cell.
 */
export const CELL = 8, COLS = 90, ROWS = 70
export type Field = Uint8Array
/** Where a head is: centre in glass units, degrees, size, half the distance between its eyes. */
export interface Place { x: number; y: number; rot: number; scale: number; gap: number }
export interface Hole { x: number; y: number; cells: number; w: number; h: number }

const N = COLS * ROWS
const clampTo = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const cx = (i: number) => ((i % COLS) + 0.5) * CELL
const cy = (i: number) => (Math.floor(i / COLS) + 0.5) * CELL

export const clearShare = (f: Field): number => f.reduce((s, v) => s + v, 0) / (255 * N)

/** How many cells of a rectangle of the pane are clear. */
export function clearIn(f: Field, x: number, y: number, w: number, h: number): number {
  let clear = 0
  for (let i = 0; i < N; i++) if (cx(i) > x && cx(i) < x + w && cy(i) > y && cy(i) < y + h) clear += f[i]
  return clear / 255
}

/** How clear the glass is over a head, and how much of that lies on its hair and on its chin. */
export function onHead(f: Field, p: Place): { share: number; hair: number; chin: number } {
  const r = 165 * p.scale, a = (-p.rot * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a)
  let all = 0, clear = 0, hair = 0, chin = 0
  for (let i = 0; i < N; i++) {
    const dx = cx(i) - p.x, dy = cy(i) - p.y
    if (dx * dx + dy * dy > r * r) continue
    all++
    if (!f[i]) continue
    const y = (dx * sin + dy * cos) / p.scale
    clear += f[i]
    if (y < -45) hair += f[i]
    if (y > 45) chin += f[i]
  }
  // What hangs over the edge of the pane counts as fog.
  all = Math.max(all, (Math.PI * r * r) / (CELL * CELL))
  return { share: clear / (255 * all), hair: clear ? hair / clear : 0, chin: clear ? chin / clear : 0 }
}

/** Somebody wears something. On a big head a short line is a small share, and still a moustache. */
export const dressed = (f: Field, p: Place): boolean => onHead(f, p).share >= 0.03 / Math.max(1, p.scale) ** 2

const lines = (f: Field): Uint8Array => f.map(v => (v > 90 ? 1 : 0))
function thicken(m: Uint8Array, times: number): Uint8Array {
  let a = m
  for (let t = 0; t < times; t++) {
    const b = a.slice()
    for (let i = 0; i < N; i++) if (a[i]) {
      const x = i % COLS
      if (x) b[i - 1] = 1
      if (x < COLS - 1) b[i + 1] = 1
      if (i >= COLS) b[i - COLS] = 1
      if (i < N - COLS) b[i + COLS] = 1
    }
    a = b
  }
  return a
}
/** Connected cells for which `inside` holds, starting at `start`; marks them in `seen`. */
function flood(start: number, seen: Uint8Array, inside: (i: number) => boolean, diagonal = false): number[] {
  const out = [start]
  seen[start] = 1
  for (let k = 0; k < out.length; k++) {
    const i = out[k], x = i % COLS
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if ((!dx && !dy) || (!diagonal && dx && dy) || x + dx < 0 || x + dx >= COLS) continue
      const j = i + dy * COLS + dx
      if (j < 0 || j >= N || seen[j] || !inside(j)) continue
      seen[j] = 1; out.push(j)
    }
  }
  return out
}
const edgeCells = Array.from({ length: N }, (_, i) => i).filter(i => i < COLS || i >= N - COLS || i % COLS === 0 || i % COLS === COLS - 1)
/** Everything that can be reached from the edge of the pane without crossing `wall`. */
function outside(wall: Uint8Array): Uint8Array {
  const seen = new Uint8Array(N)
  for (const e of edgeCells) if (!seen[e] && !wall[e]) flood(e, seen, i => !wall[i])
  return seen
}
const describe = (cells: number[]): Hole => {
  const xs = cells.map(cx), ys = cells.map(cy), n = cells.length
  return { x: xs.reduce((a, b) => a + b, 0) / n, y: ys.reduce((a, b) => a + b, 0) / n, cells: n, w: Math.max(...xs) - Math.min(...xs) + CELL, h: Math.max(...ys) - Math.min(...ys) + CELL }
}

/** Fog enclosed by lines. Loops that small hands did not quite close count, too. */
export function holes(f: Field): Hole[] {
  const thin = lines(f), taken = new Uint8Array(N), out: Hole[] = []
  for (const grow of [0, 1, 2, 3]) {
    const wall = thicken(thin, grow), seen = outside(wall)
    for (let i = 0; i < N; i++) {
      if (seen[i] || wall[i]) continue
      const cells = flood(i, seen, j => !wall[j])
      if (cells.length < (grow > 1 ? 9 : 5) || cells.some(j => taken[j])) continue
      for (const j of cells) taken[j] = 1
      out.push(describe(cells))
    }
  }
  const big = Math.max(0, ...out.map(h => h.cells))
  return out.filter(h => h.cells > big * 0.12)
}
/** The best two holes for a face to look through: side by side, alike, and as large as possible. */
export function glasses(hs: Hole[]): [Hole, Hole] | null {
  const small = hs.filter(h => h.w < 230 && h.h < 230).sort((p, q) => p.x - q.x)
  let best: [Hole, Hole] | null = null, score = 0
  for (const [i, a] of small.entries()) for (const b of small.slice(i + 1)) {
    const d = b.x - a.x, little = Math.min(a.cells, b.cells), alike = little / Math.max(a.cells, b.cells)
    if (d < 70 || d > 260 || Math.abs(a.y - b.y) > 60 || alike < 0.35 || little * alike <= score) continue
    best = [a, b]; score = little * alike
  }
  return best
}
/**
 * The largest ring, as the circle that fits into it. Marks inside are ignored: a ring with two dots and
 * a mouth is the first thing most children draw.
 */
export function frame(f: Field): { x: number; y: number; r: number } | null { return ring(f, 2) ?? ring(f, 5) }
/** `grow`: how far lines are thickened first, so that a gap closes. */
function ring(f: Field, grow: number): { x: number; y: number; r: number } | null {
  const wall = thicken(lines(f), grow), seen = new Uint8Array(N)
  let best: { x: number; y: number; r: number } | null = null
  for (let i = 0; i < N; i++) {
    if (!wall[i] || seen[i]) continue
    const own = flood(i, seen, j => !!wall[j], true), box = describe(own)
    if (box.w < 230 || box.h < 230) continue
    const only = new Uint8Array(N)
    for (const j of own) only[j] = 1
    const out = outside(only), far = new Float32Array(N)
    // Distance to the nearest cell outside, in two sweeps.
    const pull = (j: number, k: number, d: number) => { if (k >= 0 && k < N && far[k] + d < far[j]) far[j] = far[k] + d }
    for (let j = 0; j < N; j++) far[j] = out[j] ? 0 : 1e6
    for (let j = 0; j < N; j++) { const x = j % COLS; if (x) { pull(j, j - 1, 1); pull(j, j - COLS - 1, 1.41) } pull(j, j - COLS, 1); if (x < COLS - 1) pull(j, j - COLS + 1, 1.41) }
    for (let j = N - 1; j >= 0; j--) { const x = j % COLS; if (x < COLS - 1) { pull(j, j + 1, 1); pull(j, j + COLS + 1, 1.41) } pull(j, j + COLS, 1); if (x) pull(j, j + COLS - 1, 1.41) }
    let at = -1
    for (let j = 0; j < N; j++) if (far[j] < 1e6 && (at < 0 || far[j] > far[at])) at = j
    if (at < 0) continue
    const r = (far[at] - grow) * CELL - 38, ring = { x: cx(at), y: cy(at), r }
    if (r < 84 || (best && best.r >= r)) continue
    // A scribbled disc is no ring.
    if (onHead(f, { ...ring, rot: 0, scale: r / 165, gap: 62 }).share < 0.42) best = ring
  }
  return best
}

/** The circle of radius `r` that holds the most line, and the middle of that line. */
function densest(f: Field, r: number, range: readonly [number, number, number, number], most: number): Pt | null {
  const R = Math.ceil(r / CELL), disc: [number, number][] = []
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) if (x * x + y * y <= (r / CELL) ** 2) disc.push([x, y])
  let best = 0, at: Pt | null = null
  for (let y = range[2]; y <= range[3]; y += 20) for (let x = range[0]; x <= range[1]; x += 20) {
    const mx = Math.floor(x / CELL), my = Math.floor(y / CELL)
    let s = 0, sx = 0, sy = 0
    for (const [dx, dy] of disc) {
      const i = mx + dx, j = my + dy
      if (i < 0 || j < 0 || i >= COLS || j >= ROWS) continue
      const v = f[j * COLS + i]
      if (v) { s += v; sx += v * i; sy += v * j }
    }
    if (s > best && s < most * 255 * disc.length) { best = s; at = { x: (sx / s + 0.5) * CELL, y: (sy / s + 0.5) * CELL } }
  }
  return at
}

/** What a head does with the line it finds. */
const HAIR: Pt = { x: 0, y: -95 }, EYES: Pt = { x: 0, y: -20 }, CHIN: Pt = { x: 0, y: 100 }
const MIDDLE: Pt = { x: 360, y: 290 }
/** Half the usual distance between two eyes. */
export const MIDDLE_GAP = 62
/** Puts a point of the face on a point of the pane. */
const wear = (at: Pt, spot: Pt, scale: number, rot: number, gap = 62): Place => {
  const a = (rot * Math.PI) / 180
  return { x: at.x - (spot.x * Math.cos(a) - spot.y * Math.sin(a)) * scale, y: at.y - (spot.x * Math.sin(a) + spot.y * Math.cos(a)) * scale, rot, scale, gap }
}
const keep = (p: Place, x0: number, x1: number, y0: number, y1: number): Place => ({ ...p, x: clampTo(p.x, x0, x1), y: clampTo(p.y, y0, y1) })

/** Where an ordinary head finds the drawing. `rot` 180 for somebody who hangs upside down. */
export function findDrawing(f: Field, rnd: Rnd, rot = 0): Place {
  const pair = glasses(holes(f))
  if (pair) {
    const [a, b] = pair, d = Math.hypot(b.x - a.x, b.y - a.y), scale = clampTo(d / 124, 0.8, 1.35), tilt = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
    return keep(wear({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, EYES, scale, rot + tilt, d / 2 / scale), 90, 630, 110, 450)
  }
  const ring = frame(f)
  if (ring) return { x: ring.x, y: ring.y, rot, scale: clampTo((ring.r + 14) / 165, 0.62, 1.3), gap: 62 }
  const line = densest(f, 165, [200, 520, 190, 370], 0.5)
  if (!line) return { ...MIDDLE, rot, scale: 1, gap: 62 }
  return keep(wear(line, rnd.pick([HAIR, EYES, CHIN]), 1, rot), 180, 540, 175, 385)
}
export function findForTwins(f: Field): Place {
  const line = densest(f, 190, [230, 490, 190, 370], 0.6) ?? MIDDLE
  return keep(wear(line, { x: 0, y: -30 }, 0.62, 0), 230, 490, 170, 380)
}
/** A whole drawing is only just enough for the giant's moustache. */
export function findForGiant(f: Field): Place {
  const line = densest(f, 190, [230, 490, 170, 390], 0.6) ?? MIDDLE
  return keep(wear(line, { x: 0, y: 65 }, 1.9, 0), 270, 450, 110, 330)
}
/** The mouse looks for one little loop or dot. */
export function findForMouse(f: Field, rnd: Rnd, scale: number): Place {
  const wall = lines(f), seen = new Uint8Array(N), parts: Hole[] = []
  for (let i = 0; i < N; i++) if (wall[i] && !seen[i]) parts.push(describe(flood(i, seen, j => !!wall[j], true)))
  const small = parts.filter(p => p.cells > 6 && p.w <= 210 && p.h <= 170).sort((a, b) => Math.abs(a.w - 120) - Math.abs(b.w - 120))[0]
  const loop = holes(f).sort((a, b) => Math.abs(a.w - 90) - Math.abs(b.w - 90))[0]
  const p = small ? wear(small, small.w > small.h * 1.6 ? EYES : HAIR, scale, 0)
    : loop && loop.w < 150 ? wear(loop, { x: 0, y: 0 }, scale, 0)
      : wear(densest(f, 165 * scale, [140, 580, 150, 400], 0.6) ?? MIDDLE, rnd.pick([HAIR, EYES]), scale, 0)
  return keep(p, 110, 610, 150, 440)
}

export type Reaction = 'oh' | 'frame' | 'bare' | 'rainbow' | 'hair' | 'beard' | 'who'
/** What a head thinks of the glass in front of it: the first match wins. */
export function react(f: Field, p: Place): Reaction {
  const a = (p.rot * Math.PI) / 180, on = onHead(f, p), hs = holes(f)
  const eye = (s: number) => ({ x: p.x + (s * p.gap * Math.cos(a) + 20 * Math.sin(a)) * p.scale, y: p.y + (s * p.gap * Math.sin(a) - 20 * Math.cos(a)) * p.scale })
  const [l, r] = [eye(-1), eye(1)], near = (e: Pt) => hs.find(h => Math.hypot(h.x - e.x, h.y - e.y) < 45 && h.w < 260 * p.scale)
  const hl = near(l), hr = near(r)
  if (hl && hr && hl !== hr) return 'oh'
  const ring = frame(f)
  if (ring && Math.hypot(ring.x - p.x, ring.y - p.y) < 60 && ring.r > 100 * p.scale) return 'frame'
  if (!dressed(f, p)) return 'bare'
  if (on.share >= 0.35) return 'rainbow'
  if (on.hair >= 0.55) return 'hair'
  if (on.chin >= 0.55) return 'beard'
  return 'who'
}
