import type { Game, Pt } from '../../kit'

/** Where everything stands, in stage units, for the current orientation. Nothing else knows numbers like these. */
export interface Places {
  /** Size of the king and of everybody else. */
  king: number; cast: number
  /** The middle of the carpet, where feet and bottoms are. */
  line: number
  /** Left end of the carpet, and where the knot of the tassel lies. */
  end: number; knot: Pt
  /** Stops 0 (start) to 4 (door), and the gaps 1 to 4 before the stops of the same number. */
  med: readonly number[]; gap: readonly number[]
  door: { x: number; w: number; h: number }
  /** A finger that lands left of `x` and below `y` lifts the carpet. */
  zone: { x: number; y: number }
  /** Height of the opening under a hanging board, and the size of its picture frame. */
  low: number; high: number; frame: number
  chandelier: Pt
  /** Humps are narrower and slower in portrait, because the stops are closer together. */
  slim: number; speed: number
  stairs: readonly [number, number]
  /** Breakfast: where king, guard, table and throne stand, how high they fly, and how high the things over them float. */
  feast: { x: readonly number[]; up: readonly number[]; dish: readonly number[]; rifki: { x: number; up: number }; crown: Pt }
}
const gaps = (med: readonly number[]) => med.map((x, i) => (i ? (med[i - 1] + x) / 2 : x))
const LAND = [290, 430, 570, 710, 850], TALL = [205, 305, 405, 505, 605]
const landscape: Places = {
  king: 0.83, cast: 0.8, line: 580, end: 112, knot: { x: 104, y: 586 }, med: LAND, gap: gaps(LAND), door: { x: 930, w: 130, h: 232 }, zone: { x: 215, y: 330 },
  low: 240, high: 285, frame: 122, chandelier: { x: 710, y: 232 }, slim: 1, speed: 220, stairs: [630, 830],
  feast: { x: [290, 460, 610, 760], up: [96, 62, 128, 36], dish: [300, 226, 236, 222], rifki: { x: 872, up: 150 }, crown: { x: 372, y: 168 } },
}
const tall: Places = {
  king: 0.71, cast: 0.72, line: 800, end: 86, knot: { x: 79, y: 806 }, med: TALL, gap: gaps(TALL), door: { x: 645, w: 110, h: 212 }, zone: { x: 140, y: 560 },
  low: 215, high: 260, frame: 112, chandelier: { x: 505, y: 482 }, slim: 0.7, speed: 155, stairs: [450, 600],
  feast: { x: [205, 325, 435, 545], up: [110, 196, 118, 176], dish: [490, 340, 490, 340], rifki: { x: 622, up: 46 }, crown: { x: 205, y: 440 } },
}
export const places = (g: Game): Places => (g.portrait ? tall : landscape)

/** Height of a hump by size: a tap, small, medium, big, super. */
export const HEIGHT = [15, 45, 90, 135, 180] as const
/** The one for the breakfast table. */
export const HUGE = 290
