import type { Pose } from './plan'

/** Divers first, then the bathers who end up jumping, too. */
export type Who = 'nine' | 'halit' | 'topac' | 'amca' | 'defne' | 'hanim'
export const DIVERS = ['nine', 'halit', 'topac'] as const satisfies readonly Who[]
export const BATHERS = ['amca', 'defne', 'hanim'] as const satisfies readonly Who[]
export type Act = Pose | 'stand' | 'sit' | 'bow' | 'cheer' | 'hold' | 'flail'

/**
 * A figure is a flat list of numbers, so that two poses can be mixed. Units: the middle of the figure is 0,0, the soles
 * of somebody who stands are at y = 80. Head and body: x, y, turn. Arms and legs: start, bend, end. Feet: turn.
 */
export type Joints = readonly number[]
export const J = { head: 0, body: 3, armL: 6, armR: 12, legL: 18, legR: 24, footL: 30, footR: 31 } as const
type Six = readonly [number, number, number, number, number, number]

interface Sym { head: readonly [number, number]; body: number; arm: Six; leg: Six; foot?: number }
const mirror = (s: Six): number[] => [-s[0], s[1], -s[2], s[3], -s[4], s[5]]
/** A pose with two equal halves. Arm, leg and foot are those on the right side. */
const even = ({ head, body, arm, leg, foot = 0 }: Sym): Joints => [...head, 0, 0, body, 0, ...mirror(arm), ...arm, ...mirror(leg), ...leg, -foot, foot]
/** Hand on the hip (the handle) on the left, the other arm a spout. */
const teapot = (head: number, body: number, handle: Six, spout: Six, leg: Six): Joints => [5, head, 9, 0, body, 3, ...handle, ...spout, ...mirror(leg), ...leg, 0, 0]

export interface Body {
  /** Head radius, half width and height of the body, thickness of arms and legs, length of a foot. */
  r: number; w: number; h: number; arm: number; leg: number; foot: number
  skin: string
  poses: Record<Act, Joints>
}

const nine: Body['poses'] = {
  stand: even({ head: [0, -45], body: 4, arm: [20, -12, 36, 8, 31, 30], leg: [11, 28, 13, 50, 13, 71] }),
  star: even({ head: [0, -36], body: 6, arm: [19, -12, 38, -38, 51, -69], leg: [13, 26, 36, 42, 59, 60], foot: -34 }),
  ball: even({ head: [0, -22], body: 12, arm: [21, -4, 47, 8, 9, 26], leg: [13, 36, 44, 30, 6, 50] }),
  pencil: even({ head: [0, -25], body: 14, arm: [19, -4, 29, -42, 3, -72], leg: [9, 38, 9, 56, 9, 71] }),
  teapot: teapot(-34, 10, [-20, -8, -62, 8, -22, 26], [20, -6, 50, 12, 64, -32], [9, 36, 10, 54, 10, 71]),
  sit: even({ head: [0, -11], body: 36, arm: [20, 20, 38, 42, 34, 66], leg: [12, 60, 32, 60, 50, 72], foot: -62 }),
  bow: even({ head: [0, -22], body: 16, arm: [20, -2, 46, 20, 62, -2], leg: [12, 38, 31, 52, 16, 71] }),
  cheer: even({ head: [0, -45], body: 4, arm: [20, -12, 46, -24, 58, -58], leg: [11, 28, 13, 50, 13, 71] }),
  hold: even({ head: [0, -45], body: 4, arm: [20, -12, 40, 14, 15, 2], leg: [11, 28, 13, 50, 13, 71] }),
  flail: even({ head: [0, -40], body: 6, arm: [20, -12, 50, -14, 62, -46], leg: [12, 30, 36, 40, 26, 66], foot: 24 }),
}
const halit: Body['poses'] = {
  stand: even({ head: [0, -51], body: -14, arm: [12, -26, 24, 0, 18, 24], leg: [7, 2, 10, 36, 9, 72] }),
  star: even({ head: [0, -33], body: 2, arm: [12, -12, 30, -42, 40, -73], leg: [7, 18, 36, 38, 62, 62], foot: -36 }),
  ball: even({ head: [0, -22], body: 18, arm: [13, 4, 44, 8, 8, 30], leg: [8, 36, 44, 26, 5, 55] }),
  pencil: even({ head: [0, -30], body: 4, arm: [11, -12, 23, -46, 3, -75], leg: [6, 20, 7, 46, 7, 72] }),
  teapot: teapot(-34, 2, [-12, -10, -58, 2, -13, 20], [12, -8, 46, 12, 62, -36], [6, 18, 7, 44, 7, 72]),
  sit: even({ head: [0, -2], body: 36, arm: [12, 22, 30, 44, 28, 72], leg: [7, 56, 46, 48, 72, 73], foot: -58 }),
  bow: even({ head: [0, -26], body: 8, arm: [12, -6, 42, 16, 62, -6], leg: [7, 24, 38, 46, 12, 72] }),
  cheer: even({ head: [0, -51], body: -14, arm: [12, -26, 42, -34, 52, -74], leg: [7, 2, 10, 36, 9, 72] }),
  hold: even({ head: [0, -51], body: -14, arm: [12, -26, 32, 0, 12, -4], leg: [7, 2, 10, 36, 9, 72] }),
  flail: even({ head: [0, -38], body: -2, arm: [12, -16, 46, -20, 62, -52], leg: [7, 14, 44, 26, 26, 66], foot: 20 }),
}
const topac: Body['poses'] = {
  stand: even({ head: [0, -47], body: 10, arm: [35, -8, 54, 8, 54, 28], leg: [17, 46, 18, 58, 18, 71] }),
  star: even({ head: [0, -41], body: 8, arm: [31, -12, 50, -38, 60, -69], leg: [24, 36, 44, 48, 60, 58], foot: -36 }),
  ball: even({ head: [0, -36], body: 12, arm: [34, -4, 56, 8, 12, 28], leg: [20, 44, 52, 32, 6, 54] }),
  pencil: even({ head: [0, -32], body: 16, arm: [31, -6, 35, -46, 3, -73], leg: [13, 46, 13, 58, 13, 71] }),
  teapot: teapot(-41, 12, [-33, -8, -78, 12, -36, 34], [34, 0, 62, 14, 74, -32], [11, 46, 12, 58, 12, 71]),
  sit: even({ head: [0, -22], body: 32, arm: [34, 14, 56, 36, 50, 62], leg: [20, 62, 40, 64, 56, 72], foot: -62 }),
  bow: even({ head: [0, -32], body: 17, arm: [33, 0, 56, 18, 72, -6], leg: [17, 48, 30, 58, 18, 71] }),
  cheer: even({ head: [0, -47], body: 10, arm: [34, -10, 58, -22, 68, -52], leg: [17, 46, 18, 58, 18, 71] }),
  hold: even({ head: [0, -47], body: 10, arm: [34, -8, 56, 14, 26, 4], leg: [17, 46, 18, 58, 18, 71] }),
  flail: even({ head: [0, -43], body: 10, arm: [34, -8, 60, -14, 70, -40], leg: [18, 44, 38, 50, 30, 66], foot: 22 }),
}
const amca: Body['poses'] = {
  stand: even({ head: [0, -45], body: 6, arm: [30, -12, 46, 6, 40, 28], leg: [14, 38, 15, 54, 15, 71] }),
  star: even({ head: [0, -36], body: 8, arm: [27, -12, 44, -38, 55, -69], leg: [18, 34, 40, 46, 60, 59], foot: -34 }),
  ball: even({ head: [0, -29], body: 12, arm: [29, -4, 52, 8, 10, 28], leg: [15, 42, 48, 32, 5, 53] }),
  pencil: even({ head: [0, -25], body: 15, arm: [27, -4, 31, -44, 3, -72], leg: [11, 44, 11, 57, 11, 71] }),
  teapot: teapot(-34, 10, [-28, -8, -68, 10, -29, 30], [29, -4, 56, 12, 68, -32], [10, 42, 11, 56, 11, 71]),
  sit: even({ head: [0, -16], body: 33, arm: [29, 16, 48, 38, 42, 64], leg: [15, 62, 36, 62, 54, 72], foot: -62 }),
  bow: even({ head: [0, -24], body: 16, arm: [28, -2, 52, 18, 66, -4], leg: [14, 44, 32, 54, 17, 71] }),
  cheer: even({ head: [0, -45], body: 6, arm: [29, -14, 54, -24, 64, -56], leg: [14, 38, 15, 54, 15, 71] }),
  hold: even({ head: [0, -45], body: 6, arm: [30, -12, 50, 14, 33, 6], leg: [14, 38, 15, 54, 15, 71] }),
  flail: even({ head: [0, -40], body: 8, arm: [29, -10, 56, -14, 66, -44], leg: [14, 38, 38, 46, 28, 66], foot: 22 }),
}
const defne: Body['poses'] = {
  stand: even({ head: [0, -12], body: 30, arm: [13, 18, 25, 32, 22, 46], leg: [7, 46, 8, 58, 8, 73] }),
  star: even({ head: [0, -18], body: 18, arm: [13, 6, 32, -16, 42, -42], leg: [8, 32, 26, 42, 42, 54], foot: -34 }),
  ball: even({ head: [0, -13], body: 20, arm: [14, 8, 34, 14, 7, 30], leg: [8, 36, 32, 32, 4, 46] }),
  pencil: even({ head: [0, -4], body: 30, arm: [12, 18, 27, -14, 3, -44], leg: [6, 46, 6, 58, 6, 73] }),
  teapot: teapot(-10, 28, [-13, 18, -44, 28, -15, 42], [14, 18, 36, 30, 46, -2], [6, 46, 7, 58, 7, 73]),
  sit: even({ head: [0, 14], body: 50, arm: [13, 42, 27, 54, 24, 70], leg: [8, 64, 24, 64, 36, 75], foot: -62 }),
  bow: even({ head: [0, 4], body: 36, arm: [13, 26, 34, 38, 46, 20], leg: [8, 50, 22, 60, 11, 73] }),
  cheer: even({ head: [0, -12], body: 30, arm: [13, 18, 32, 8, 42, -18], leg: [7, 46, 8, 58, 8, 73] }),
  hold: even({ head: [0, -12], body: 30, arm: [13, 18, 30, 34, 20, 26], leg: [7, 46, 8, 58, 8, 73] }),
  flail: even({ head: [0, -12], body: 28, arm: [13, 16, 34, 12, 44, -10], leg: [8, 44, 26, 50, 18, 68], foot: 22 }),
}
const hanim: Body['poses'] = {
  stand: even({ head: [0, -44], body: 4, arm: [17, -14, 32, 8, 27, 30], leg: [9, 28, 11, 50, 10, 72] }),
  star: even({ head: [0, -35], body: 6, arm: [16, -10, 38, -38, 50, -70], leg: [10, 26, 34, 42, 58, 61], foot: -34 }),
  ball: even({ head: [0, -25], body: 12, arm: [18, -4, 45, 8, 8, 26], leg: [11, 36, 42, 30, 5, 50] }),
  pencil: even({ head: [0, -24], body: 14, arm: [16, -4, 28, -42, 3, -74], leg: [7, 38, 8, 56, 8, 72] }),
  teapot: teapot(-34, 10, [-17, -8, -60, 8, -19, 28], [17, -6, 48, 12, 62, -34], [7, 34, 8, 54, 8, 72]),
  sit: even({ head: [0, -11], body: 36, arm: [17, 20, 35, 42, 32, 68], leg: [10, 60, 32, 58, 50, 73], foot: -62 }),
  bow: even({ head: [0, -22], body: 16, arm: [17, -2, 44, 20, 60, -2], leg: [10, 38, 30, 52, 14, 72] }),
  cheer: even({ head: [0, -44], body: 4, arm: [17, -14, 44, -24, 56, -58], leg: [9, 28, 11, 50, 10, 72] }),
  hold: even({ head: [0, -44], body: 4, arm: [17, -14, 37, 14, 14, 2], leg: [9, 28, 11, 50, 10, 72] }),
  flail: even({ head: [0, -40], body: 6, arm: [17, -12, 48, -14, 60, -46], leg: [10, 30, 36, 40, 24, 66], foot: 22 }),
}

export const BODIES: Record<Who, Body> = {
  nine: { r: 25, w: 25, h: 30, arm: 15, leg: 17, foot: 34, skin: '#F9CDAA', poses: nine },
  halit: { r: 19, w: 15, h: 23, arm: 11, leg: 12, foot: 40, skin: '#E3A272', poses: halit },
  topac: { r: 23, w: 42, h: 40, arm: 18, leg: 20, foot: 36, skin: '#F4B891', poses: topac },
  amca: { r: 24, w: 35, h: 35, arm: 15, leg: 17, foot: 36, skin: '#DB9F72', poses: amca },
  defne: { r: 23, w: 16, h: 20, arm: 11, leg: 12, foot: 24, skin: '#FAD3B3', poses: defne },
  hanim: { r: 23, w: 21, h: 30, arm: 12, leg: 14, foot: 32, skin: '#C78B5F', poses: hanim },
}
export const mixJoints = (a: Joints, b: Joints, t: number): number[] => a.map((v, i) => v + (b[i] - v) * t)

const f = (v: number) => v.toFixed(1)
/** An arm or leg as one soft curve that passes through its bend. */
export const limbPath = (j: Joints, at: number): string => {
  const [ax, ay, bx, by, cx, cy] = j.slice(at, at + 6)
  return `M${f(ax)} ${f(ay)}Q${f(2 * bx - (ax + cx) / 2)} ${f(2 * by - (ay + cy) / 2)} ${f(cx)} ${f(cy)}`
}
/** A big flat foot, ankle at 0,0, toes to the right. */
export const footPath = (len: number): string => `M-8 -6Q${f(len * 0.4)} -8 ${f(len * 0.72)} 1Q${f(len * 0.8)} 9 ${f(len * 0.66)} 9H-6Q-13 8 -12 1Q-12 -5 -8 -6Z`
export const placeFoot = (j: Joints, side: -1 | 1): string => {
  const at = side < 0 ? J.legL : J.legR, turn = j[side < 0 ? J.footL : J.footR]
  return `translate(${f(j[at + 4])} ${f(j[at + 5])}) rotate(${f(turn)}) scale(${side} 1)`
}
