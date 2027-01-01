import type { Who } from './people'

/*
 * How everybody moves. Every pose is a pure function of `b`, the beat of the music, so that both
 * halves of a person keep the same time wherever they are: that shared movement is the clue.
 */

/** The whole figure: `r` turns around the ground at x `px`, `sx` mirrors for spins. */
export interface Root { x: number; y: number; r: number; px: number; sx: number }
/** Body on its hips. Hands (`l`, `r`) are points, the elbows follow. */
export interface Body { x: number; y: number; r: number; hx: number; hy: number; hr: number; lx: number; ly: number; rx: number; ry: number; tail: number; prop: number }
/** Feet, and `turn` for cranks and wheels. */
export interface Legs { hip: number; lx: number; ly: number; lr: number; rx: number; ry: number; rr: number; turn: number }

const { sin, cos, PI, abs, max, exp, floor } = Math
export const root = (o: Partial<Root> = {}): Root => ({ x: 0, y: 0, r: 0, px: 0, sx: 1, ...o })
export const mixPose = <T extends object>(a: T, b: T, t: number): T => {
  if (t <= 0) return a
  if (t >= 1) return b
  const o = { ...a } as Record<string, number>, q = b as Record<string, number>
  for (const k in o) o[k] += (q[k] - o[k]) * t
  return o as T
}

/** Ece takes short quick strokes, Can long lazy ones: the only difference that black and white leaves. */
const GLIDE = { ece: { amp: 14, beats: 2, push: 0.5, lean: 3 }, can: { amp: 28, beats: 4, push: 1, lean: 9 } }
const skates = (w: Who): w is 'ece' | 'can' => w === 'ece' || w === 'can'
const wave = (b: number, beats: number) => (b / beats) * PI * 2
/** One çuf: a sudden jolt that dies away until the next beat. */
const jolt = (b: number) => { const f = b - floor(b); return f < 0.12 ? f / 0.12 : exp(-5 * (f - 0.12)) }
const hipsAt = (b: number) => 11 * sin(PI * b)

export function ownRoot(w: Who, b: number): Root {
  if (skates(w)) { const g = GLIDE[w], a = wave(b, g.beats); return root({ x: g.amp * sin(a), r: g.lean * cos(a), y: w === 'ece' ? -4 * abs(sin(a * 2)) : 0 }) }
  if (w === 'suna') return root({ x: 3 * sin(PI * b), y: -3 * abs(sin(PI * b)), r: 1.4 * sin(PI * b) })
  if (w === 'riza') { const j = jolt(b); return root({ x: 10 * j - 4, y: -4 * j }) }
  return root()
}

export function ownLegs(w: Who, b: number): Legs {
  const o: Legs = { hip: 0, lx: -27, ly: 163, lr: 0, rx: 27, ry: 163, rr: 0, turn: 0 }
  if (skates(w)) {
    const g = GLIDE[w], v = cos(wave(b, g.beats)), left = max(0, v) * g.push, right = max(0, -v) * g.push
    return { ...o, lx: -27 - 34 * left + 8 * right, ly: 163 - 34 * left, lr: 26 * left, rx: 27 + 34 * right - 8 * left, ry: 163 - 34 * right, rr: -26 * right }
  }
  if (w === 'suna') {
    const a = PI * b, px = 25 * cos(a), py = 25 * sin(a)
    return { ...o, turn: a, lx: 4 + px, ly: 152 + py - 11, lr: 12 * sin(a), rx: 4 - px, ry: 152 - py - 11, rr: -12 * sin(a) }
  }
  if (w === 'riza') return { ...o, turn: PI * b }
  const f = b - floor(b), up = f < 0.5 ? sin(f * 2 * PI) : 0, left = floor(b) % 2 === 0
  return { ...o, hip: hipsAt(b), lx: -38, ly: 182 - (left ? 14 * up : 0), lr: left ? 14 * up : 0, rx: 38, ry: 182 - (left ? 0 : 14 * up), rr: left ? 0 : -14 * up }
}

const body = (o: Partial<Body>): Body => ({ x: 0, y: 0, r: 0, hx: 0, hy: 0, hr: 0, lx: -60, ly: -40, rx: 60, ry: -40, tail: 0, prop: 0, ...o })

export function ownBody(w: Who, b: number): Body {
  const s = sin(PI * b)
  if (skates(w)) {
    const g = GLIDE[w], a = wave(b, g.beats), v = cos(a), q = g.push
    return body({ lx: -70 - 8 * v * q, ly: -66 - 26 * v * q, rx: 70 - 8 * v * q, ry: -66 + 26 * v * q, hr: -g.lean * 0.7 * v, tail: w === 'ece' ? -16 * v : 14 + 22 * v })
  }
  if (w === 'suna') return body({ y: -2 * abs(s), hr: 3 * s, hy: -3 * abs(s), lx: 19, ly: -28, rx: 74, ry: -38, tail: 9 * sin(PI * 2 * b) })
  if (w === 'riza') { const j = jolt(b); return body({ hy: -5 * j, hr: -3 * j, lx: -62, ly: -46, rx: 4, ry: -48 }) }
  return body({ x: hipsAt(b), r: -2.5 * s, hr: 5 * s, lx: -50, ly: -18, rx: 14, ry: -42 - 4 * abs(s), prop: -4 * s })
}

/** With the pan held up Naciye pushes her hip out to the other side, so that it fits beside her head. Hips and body always go together. */
export const panHip = (b: number): number => -13 + 0.3 * hipsAt(b)

/** What somebody's legs do to a stranger on top of them. The body rides on the root of those legs. */
export function caughtBody(w: Who, legs: Who, b: number): { root: Root; body: Body } {
  const s = sin(PI * b), under = ownRoot(legs, b)
  // The other skater's halves drift apart until the body has to run after its legs.
  if (skates(w) && skates(legs)) {
    const f = (b / 4) % 1, away = f < 0.72 ? (f / 0.72) ** 1.6 : 1 - (f - 0.72) / 0.28
    return { root: root({ x: -52 * away, r: -7 * away }), body: body({ lx: -40 + 60 * away, ly: -14, rx: 62 + 14 * away, ry: -20, hx: 10 * away, hr: 12 * away, tail: -20 * away }) }
  }
  if (skates(legs)) {
    const a = PI * b * 1.6
    return { root: { ...under, r: under.r + 11 * sin(a * 0.75) }, body: body({ lx: -36 + 48 * cos(a), ly: -74 + 48 * sin(a), rx: 36 + 48 * cos(a + PI), ry: -74 + 48 * sin(a + PI), hr: -9 * sin(a * 0.75), tail: 20 * sin(a), prop: 25 * sin(a) }) }
  }
  if (legs === 'suna') return { root: under, body: body({ y: -9 * abs(s), r: 5 * s, lx: 18, ly: -34 - 4 * s, rx: 72, ry: -44 + 4 * s, hr: -7 * s, hy: -3, tail: 14 * s, prop: -30 }) }
  if (legs === 'riza') {
    const j = jolt(b), q = sin(b * 41)
    return { root: { ...under, x: under.x * 1.5 }, body: body({ x: 4 * q, y: -12 * j, hy: -9 * j, hx: 4 * sin(b * 47), hr: 7 * q * j, lx: -44, ly: -36 - 12 * j, rx: 44, ry: -36 - 12 * j, tail: 26 * q, prop: 12 * q }) }
  }
  const up = abs(sin(PI * b))
  return { root: root(), body: body({ x: hipsAt(b), y: -13 * up, r: -7 * s, hy: 9 * up, hr: 9 * s, lx: -58, ly: -30 - 34 * max(0, s), rx: 58, ry: -30 - 34 * max(0, -s), tail: 24 * s, prop: -8 }) }
}
/** Under somebody's feet: duck on every step, hands over the head. */
export function duckingBody(b: number): Body {
  const f = b - floor(b), d = f < 0.18 ? f / 0.18 : max(0, 1 - (f - 0.18) * 1.5)
  return body({ y: 12 * d, hy: 26 * d, hr: 7 * (floor(b) % 2 ? 1 : -1) * d, lx: -58 + 22 * d, ly: -96 - 42 * d, rx: 58 - 22 * d, ry: -96 - 42 * d, tail: 18 * d, prop: -60 * d })
}
/** Two neighbours on two floors. */
export function wavingBody(b: number): Body {
  const s = sin(PI * 2 * b)
  return body({ hr: 5 * sin(PI * b), y: -3 * abs(s), lx: -46, ly: -20, rx: 70 + 8 * s, ry: -118, tail: 10 * s, prop: 24 * s })
}
/** In the air under a finger: holding on to the edge and looking down. */
export const heldBody = (b: number): Body => body({ y: 6, hy: 10, hr: 4 * sin(PI * 2 * b), lx: -56, ly: -26, rx: 56, ry: -26, tail: 24 * sin(PI * 2 * b), prop: 20 })
/** Two pairs of legs tap-dance for each other. */
export const tapRoot = (b: number): Root => root({ y: -13 * abs(sin(PI * 2 * b)), r: 6 * sin(PI * b), x: 8 * sin(PI * b) })

/** Showing off, for a whole person that is touched. `t` runs from 0 to 1. */
export function trick(w: Who, t: number): { root: Root; body?: Partial<Body>; spin: number } {
  const up = sin(PI * t), late = t < 0.5 ? 0 : 1
  if (w === 'suna') return { root: root({ r: -24 * up, px: -53, y: -3 * up }), spin: t * 14, body: { hr: 14 * up, tail: 30 * up } }
  if (w === 'riza') return { root: root({ x: 12 * sin(t * 40) * (1 - t), y: -10 * up }), spin: t * 10, body: { rx: 40, ry: -120, hr: 8 * sin(t * 30) * (1 - t) } }
  if (w === 'naciye') return { root: root({ sx: cos(PI * 2 * t), y: -22 * up }), spin: 0, body: { lx: -70, ly: -110 } }
  if (w === 'ece') return { root: root({ sx: cos(PI * 4 * t), y: -26 * up }), spin: 0, body: { lx: -20, ly: -128, rx: 20, ry: -128 } }
  return { root: root({ y: -46 * abs(sin(PI * 2 * t)) * (late ? 0.6 : 1), r: 16 * sin(PI * 2 * t) }), spin: 0, body: { lx: -76, ly: -112, rx: 76, ry: -112, tail: 60 * up } }
}
