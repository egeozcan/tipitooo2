import type { Pt } from '../../kit'

/**
 * One skeleton for the statues and the guard. Units: scale 1, feet at 0,0, y upwards is negative.
 * Offsets run from a joint, x outwards, so both arms share one table.
 */
export type Part = 'armL' | 'armR' | 'leg' | 'head'
export type Notch = 0 | 1 | 2
/** arms: on the hip, out, up · leg: knee up, planted, kicked out · head: left, straight, right. */
export type Pose = Record<Part, Notch>
export const PARTS: readonly Part[] = ['armL', 'armR', 'leg', 'head']

export const SHOULDER = { x: 62, y: -300 }, HIP = { x: 35, y: -190 }, NECK = { x: 0, y: -335 }
export const ARM_BONE = 85, LEG_BONE = 96
export const FEET: readonly Pt[] = [{ x: -25, y: 105 }, { x: 15, y: 190 }, { x: 150, y: 110 }]
export const HEAD_TILT = 25
const DEG = Math.PI / 180
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
/** Distance from `q` to the line between `u` and `v`. */
export function toLine(q: Pt, u: Pt, v: Pt): number {
  const dx = v.x - u.x, dy = v.y - u.y, t = clamp(((q.x - u.x) * dx + (q.y - u.y) * dy) / (dx * dx + dy * dy || 1), 0, 1)
  return Math.hypot(q.x - u.x - dx * t, q.y - u.y - dy * t)
}

/** Hand and elbow for any place on the way from hip (0) over straight out (1) to up (2). Both lie on circles, so the arm never kinks. */
export function armAt(t: number): { hand: Pt; elbow: Pt } {
  const angle = (t < 1 ? 92.5 * (1 - t) : -71 * (t - 1)) * DEG
  const bend = t < 1 ? 62.6 * (1 - t) : -8.2 * (t - 1)
  const r = 2 * Math.sqrt(Math.max(0, ARM_BONE ** 2 - bend ** 2)), x = Math.cos(angle), y = Math.sin(angle)
  return { hand: { x: x * r, y: y * r }, elbow: { x: (x * r) / 2 + y * bend, y: (y * r) / 2 - x * bend } }
}
/** Knee between hip (0,0) and a foot, bending outwards. A foot out of reach stretches the leg a little. */
export function kneeOf(foot: Pt): Pt {
  const d = Math.max(1, Math.hypot(foot.x, foot.y)), k = Math.sqrt(Math.max(0, LEG_BONE ** 2 - (d / 2) ** 2))
  return { x: foot.x / 2 + (foot.y / d) * k, y: foot.y / 2 - (foot.x / d) * k }
}

/** Where a finger wants the hand, 0…2. `p` runs from the shoulder, x outwards. */
export function armFromFinger(p: Pt): number {
  const angle = Math.atan2(p.y, Math.max(0.01, p.x)) / DEG
  const round = angle > 0 ? 1 - angle / 92.5 : 1 - angle / 71
  // Close to the body the angle spins wildly, so there the height alone counts. The two blend without a jump.
  const height = p.y > 0 ? 1 - p.y / 115 : 1 - p.y / 160
  const w = clamp((Math.hypot(p.x, p.y) - 50) / 80, 0, 1) * clamp(p.x / 70, 0, 1)
  return clamp(lerp(clamp(height, 0, 2), clamp(round, 0, 2), w), 0, 2)
}
/** The foot may go anywhere in the triangle between its three notches. */
export function footFromFinger(p: Pt): Pt {
  const [a, b, c] = FEET
  const side = (u: Pt, v: Pt) => (v.x - u.x) * (p.y - u.y) - (v.y - u.y) * (p.x - u.x)
  const s = [side(a, b), side(b, c), side(c, a)]
  if (s.every(v => v <= 0) || s.every(v => v >= 0)) return p
  const onto = (u: Pt, v: Pt): Pt => {
    const dx = v.x - u.x, dy = v.y - u.y, t = clamp(((p.x - u.x) * dx + (p.y - u.y) * dy) / (dx * dx + dy * dy), 0, 1)
    return { x: u.x + dx * t, y: u.y + dy * t }
  }
  const far = (q: Pt) => Math.hypot(q.x - p.x, q.y - p.y)
  return [onto(a, b), onto(b, c), onto(c, a)].sort((u, v) => far(u) - far(v))[0]
}
/** Head tilt from a finger relative to the neck. */
export const headFromFinger = (p: Pt): number => clamp(1 + Math.atan2(p.x, Math.max(20, -p.y)) / DEG / HEAD_TILT, 0, 2)

/** 40% of the way to a notch counts. */
export function notchFrom(start: number, t: number): Notch {
  const d = t - start
  return clamp(Math.round(start) + Math.sign(d) * Math.floor(Math.abs(d) + 0.6), 0, 2) as Notch
}
export function footNotchFrom(start: Notch, p: Pt): Notch {
  const d = (n: number) => Math.hypot(FEET[n].x - p.x, FEET[n].y - p.y) * (n === start ? 1.5 : 1)
  return ([0, 1, 2] as Notch[]).sort((a, b) => d(a) - d(b))[0]
}

/** Outline of a bent capsule, for the dusty mark a limb leaves behind. Goes down one side and back up the other. */
export function capsule(a: Pt, b: Pt, c: Pt, r: number): string {
  const dir = (u: Pt, v: Pt): Pt => { const d = Math.hypot(v.x - u.x, v.y - u.y) || 1; return { x: (v.x - u.x) / d, y: (v.y - u.y) / d } }
  const u = dir(a, b), v = dir(b, c), turn = u.x * v.y - u.y * v.x, f = (q: Pt) => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`
  const off = (p: Pt, d: Pt, s: number) => f({ x: p.x - d.y * r * s, y: p.y + d.x * r * s })
  const mid = dir({ x: 0, y: 0 }, { x: -(u.y + v.y), y: u.x + v.x }), reach = r / Math.max(0.45, Math.sqrt((1 + u.x * v.x + u.y * v.y) / 2))
  // A corner on the inner side of the bend, a round elbow on the outer one.
  const bend = (s: number, first: Pt, second: Pt) =>
    turn * s > 0 ? `L${f({ x: b.x + mid.x * reach * s, y: b.y + mid.y * reach * s })}` : `L${off(b, first, s)}A${r} ${r} 0 0 0 ${off(b, second, s)}`
  return `M${off(a, u, 1)}${bend(1, u, v)}L${off(c, v, 1)}A${r} ${r} 0 0 0 ${off(c, v, -1)}${bend(-1, v, u)}L${off(a, u, -1)}A${r} ${r} 0 0 0 ${off(a, u, 1)}Z`
}
