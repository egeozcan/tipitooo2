import type { Build, Mood } from './body'

/** Where a wrestler's hands, head and moustache are. The same numbers work for all three builds. */
export interface Pose {
  /** Left and right hand, seen from us. */
  lx: number; ly: number; rx: number; ry: number
  /** How far the elbows stick out, −1…1. */
  lb: number; rb: number
  /** Head: shift and tilt. */
  hx: number; hy: number; hr: number
  /** Whole body: raised (tiptoe) and leaning. */
  by: number; lean: number
  /** Moustache: degrees up. */
  must: number
}
export type PoseName = 'rest' | 'low' | 'high' | 'hush' | 'afraid' | 'hang' | 'grip' | 'rock' | 'duck' | 'fly' | 'reach' | 'umbrella' | 'tidy' | 'cover' | 'point' | 'salute'
  | 'shakeL' | 'shakeR' | 'shrug' | 'sip' | 'sheepish' | 'proud' | 'hangOn'

/** Poses in which both hands are wanted. In all others the hand with the lolly keeps it out of the way. */
const BOTH: readonly PoseName[] = ['high', 'fly', 'shrug', 'shakeL', 'hangOn']

export function pose(name: PoseName, b: Build, lolly = false): Pose {
  const [sx, sy] = b.shoulder, hy = b.headY, r = b.headR
  // Arms folded across the chest: the grave look they think they have.
  const base: Pose = { lx: sx * 0.34, ly: sy + 32, rx: -sx * 0.3, ry: sy + 22, lb: -0.95, rb: 0.95, hx: 0, hy: 0, hr: 0, by: 0, lean: 0, must: 0 }
  const rimL = { lx: -sx * 0.78, ly: 1, lb: -0.35 }, rimR = { rx: sx * 0.78, ry: 1, rb: 0.35 }
  const over: Record<PoseName, Partial<Pose>> = {
    rest: {},
    low: { ...rimL, rx: Math.max(sx * 1.02, r + 10), ry: hy - r - 8, rb: 0.1, hr: -4, hy: -2 },
    high: { lx: -r - 32, ly: hy - r - 18, lb: -0.12, rx: r + 32, ry: hy - r - 18, rb: 0.12, by: -13, hy: -5, must: 6 },
    hush: { ...rimL, rx: r * 0.06, ry: hy + r * 0.72, rb: 0.7, hy: 2, must: -4 },
    afraid: { lx: -sx * 0.5, ly: sy + 34, lb: -0.6, rx: r * 0.5, ry: hy - r * 0.86, rb: 0.5, hy: 13, by: 10, must: -12 },
    hang: { ...rimL, ...rimR, hy: 2 },
    grip: { ...rimL, ...rimR, hy: 6, by: 6, must: 4 },
    rock: { lx: -sx * 0.34, ly: sy + 40, lb: -0.7, rx: r * 0.08, ry: hy + r * 0.66, rb: 0.8, hx: -4, hr: -9, hy: 5, must: -10 },
    duck: { lx: -r * 0.56, ly: hy - r * 0.72 + 12, lb: -0.55, rx: r * 0.56, ry: hy - r * 0.72 + 12, rb: 0.55, hy: 14, by: 8, must: 4 },
    fly: { lx: -sx - 27, ly: Math.min(-118, hy - r * 0.55), lb: -0.2, rx: sx + 27, ry: Math.min(-118, hy - r * 0.55), rb: 0.2, hy: -4, must: 21 },
    reach: { lx: -sx * 0.9, ly: sy + 44, lb: -0.3, rx: r * 0.9, ry: hy - r - 16, rb: 0.02, hy: -3, hr: -5, lean: 3, must: 10 },
    umbrella: { lx: -sx - 16, ly: sy + 34, lb: -0.3, rx: r * 0.95, ry: hy - r - 4, rb: 0.3, must: 3 },
    tidy: { lx: -r * 0.66, ly: hy + r * 0.3, lb: -0.7, rx: r * 0.66, ry: hy + r * 0.3, rb: 0.7, must: 7 },
    cover: { lx: -r * 0.2, ly: hy + r * 0.66, lb: -0.75, rx: r * 0.24, ry: hy + r * 0.56, rb: 0.75, hy: 5, must: 2 },
    point: { lx: -r * 0.1, ly: hy + r * 0.6, lb: -0.75, rx: 46 + sx * 0.53, ry: 30, rb: 0.3, hx: -4, hy: 2, hr: -5, must: 7 },
    salute: { ...rimL, rx: r * 0.72, ry: hy - r * 0.3, rb: 0.75, hy: -6, by: -5, must: 8 },
    shakeL: { lx: -sx - 42, ly: sy + 16, lb: 0.12, ...rimR, lean: -7, hr: -5 },
    shakeR: { ...rimL, rx: sx + 42, ry: sy + 16, rb: -0.12, lean: 7, hr: 5 },
    shrug: { lx: -sx - 24, ly: sy + 14, lb: -0.55, rx: sx + 24, ry: sy + 14, rb: 0.55, hy: 7, hr: 7, must: -5 },
    sip: { lx: -sx * 0.5, ly: sy + 30, lb: -0.6, rx: r * 0.26, ry: hy + r * 0.66, rb: 0.75, hr: -8, hy: -2, must: 6 },
    sheepish: { ...rimL, rx: r * 0.72, ry: hy - r * 0.62, rb: 0.75, hr: 9, hy: 7, must: -8 },
    proud: { lx: -sx * 0.96, ly: sy + 46, lb: -0.95, rx: sx * 0.96, ry: sy + 46, rb: 0.95, hy: -6, by: -5, must: 12 },
    hangOn: { lx: -sx * 0.3, ly: hy - r - 34, lb: -0.05, rx: sx * 0.3, ry: hy - r - 34, rb: 0.05, hy: 2, must: 12 },
  }
  const held: Partial<Pose> = !lolly || BOTH.includes(name) ? {} : name === 'duck' || name === 'afraid' ? { lx: -sx * 0.45, ly: sy + 40, lb: -0.6 } : { lx: -sx - 4, ly: sy + 30, lb: -0.5 }
  return { ...base, ...over[name], ...held }
}

/** Arms that go up in these poses go up behind the head: nothing may cut a moustache in half. */
export const UP_L: readonly PoseName[] = ['high', 'fly', 'hangOn'], UP_R: readonly PoseName[] = [...UP_L, 'low', 'reach', 'umbrella']

/** The look that goes with a pose unless a scene asks for another. */
export const MOOD_OF: Partial<Record<PoseName, Mood>> = {
  hush: 'peek', afraid: 'sorry', grip: 'gulp', rock: 'drowsy', duck: 'peek', fly: 'squeal', reach: 'strain', cover: 'shy', sheepish: 'sorry', proud: 'proud',
  shrug: 'baffled', sip: 'yum', high: 'peek', low: 'solemn', umbrella: 'solemn', tidy: 'solemn', hangOn: 'wide',
}
