import type { Pt } from '../../kit'

/** What the ghost finger draws, in glass units. The first one is a curly line, and by a happy accident a pair of glasses. */
const TAU = Math.PI * 2
const p = (x: number, y: number): Pt => ({ x, y })
const round = (x: number, y: number, r: number, from: number, turn: number, steps = 14): Pt[] =>
  Array.from({ length: steps + 1 }, (_, i) => p(x + Math.cos(from + (turn * i) / steps) * r, y + Math.sin(from + (turn * i) / steps) * r))
const wave = (x0: number, x1: number, y: number, amp: number, n: number): Pt[] =>
  Array.from({ length: n * 6 + 1 }, (_, i) => p(x0 + ((x1 - x0) * i) / (n * 6), y - Math.sin((i / 6) * Math.PI) * amp))

export const CURLS: Pt[] = [p(120, 268), p(170, 252), ...round(270, 262, 64, Math.PI, TAU + Math.PI * 0.96, 20), ...round(424, 262, 64, Math.PI, TAU + Math.PI, 20), p(540, 250), p(588, 268)]
/** One half with its curl; the other is its mirror image. */
const HALF: Pt[] = [...round(214, 356, 26, Math.PI * 0.4, -TAU * 0.72, 8), p(236, 402), p(292, 398), p(347, 364)]
const MOUSTACHE: Pt[] = [...HALF, ...HALF.slice(0, -1).reverse().map(q => p(694 - q.x, q.y))]
const CROWN: Pt[] = [p(226, 178), p(216, 82), p(282, 138), p(347, 52), p(412, 138), p(478, 82), p(468, 178)]
const RING: Pt[] = round(360, 280, 178, -Math.PI / 2, TAU * 1.02, 30)
const BEARD: Pt[] = wave(240, 480, 420, 46, 6)
const HEART: Pt[] = Array.from({ length: 29 }, (_, i) => { const t = (i / 28) * TAU; return p(360 + 10.5 * 16 * Math.sin(t) ** 3, 262 - 10.5 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))) })
const WAVES: Pt[] = wave(110, 610, 470, 42, 6), HILL: Pt[] = wave(130, 590, 100, 34, 5)
export const WIPE: Pt[] = [p(560, 130), p(420, 120), p(300, 180), p(420, 230), p(540, 280), p(400, 330)]

/** Sets of strokes, one set per window; together they always dress a face. */
export const SETS: readonly (readonly Pt[][])[] = [[CURLS, MOUSTACHE, CROWN], [MOUSTACHE, CROWN, CURLS], [RING, CURLS, BEARD], [HEART, WAVES, HILL]]
/** A bare spot on a face: a little hat line, a moustache or a ring round one eye. */
export const onFace = (at: (x: number, y: number) => Pt, i: number): Pt[] => {
  const spots: Pt[][] = [wave(-78, 78, 58, 22, 2), wave(-110, 110, -112, 34, 3), round(62, -20, 58, 0, TAU, 14)]
  return spots[i % 3].map(q => at(q.x, q.y))
}
