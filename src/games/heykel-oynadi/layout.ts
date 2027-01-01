import type { Game, Pt } from '../../kit'

export interface Spot extends Pt { s: number }
/** A place on the floor, and how a long thing lies there. */
export interface Rest extends Pt { rot: number }
/** Where everything stands, in stage units. For figures and booths the feet, for everything else the middle. */
export interface Places {
  /** Edge between wall and floor. */
  floor: number
  /** The painted part of the wall behind the statues. */
  bay: [left: number, right: number]
  one: Spot; two: [Spot, Spot]
  frame: (i: number) => Pt
  tassel: Pt; tied: Pt
  booth: Pt; bed: Pt; check: Pt; guard: number
  window: Pt
  /** Where the help card hangs, first on a screen that ends with the stage, then on one with room around it: never in front of what it is about.
   * `one` statue, one while the floor there is taken, `two` statues on a wide card. */
  card: Record<'one' | 'taken' | 'two', readonly [Spot, Spot]>
  loose: [Rest, Rest]
  leader: Spot; band: [Spot, Spot, Spot]
  /** The i-th of n pictures on the floor, and how high they are. */
  picture: (i: number, n: number) => Pt; pictureH: number
  /** Morning: the guard in the middle, the statues beside him; the outer two stand a step further in front. */
  hero: Spot; wings: [Spot, Spot, Spot, Spot]
}
const LANDSCAPE: Places = {
  floor: 560, bay: [158, 806],
  one: { x: 482, y: 600, s: 0.9 }, two: [{ x: 320, y: 600, s: 0.74 }, { x: 628, y: 600, s: 0.74 }],
  frame: i => ({ x: 217 + i * 106, y: 138 }),
  tassel: { x: 78, y: 350 }, tied: { x: 78, y: 280 },
  booth: { x: 898, y: 612 }, bed: { x: 894, y: 606 }, check: { x: 822, y: 622 }, guard: 0.55,
  window: { x: 902, y: 212 }, card: { one: [{ x: 898, y: 218, s: 1.08 }, { x: 912, y: 236, s: 1.05 }], taken: [{ x: 898, y: 218, s: 1.08 }, { x: 912, y: 236, s: 1.05 }], two: [{ x: 882, y: 214, s: 0.78 }, { x: 938, y: 236, s: 1.05 }] },
  loose: [{ x: 246, y: 628, rot: -68 }, { x: 692, y: 628, rot: 68 }],
  leader: { x: 412, y: 556, s: 0.8 }, band: [{ x: 196, y: 404, s: 0.42 }, { x: 690, y: 342, s: 0.42 }, { x: 722, y: 554, s: 0.42 }],
  picture: (i, n) => ({ x: 412 + (i - (n - 1) / 2) * 131, y: 634 }), pictureH: 112, hero: { x: 482, y: 604, s: 0.92 }, wings: [{ x: 166, y: 600, s: 0.46 }, { x: 298, y: 560, s: 0.42 }, { x: 666, y: 560, s: 0.42 }, { x: 798, y: 600, s: 0.46 }],
}
const PORTRAIT: Places = {
  floor: 772, bay: [-900, 1600],
  one: { x: 330, y: 806, s: 1.05 }, two: [{ x: 200, y: 788, s: 0.74 }, { x: 472, y: 788, s: 0.74 }],
  frame: i => ({ x: 154 + i * 97, y: 190 }),
  tassel: { x: 76, y: 325 }, tied: { x: 76, y: 290 },
  booth: { x: 606, y: 978 }, bed: { x: 603, y: 972 }, check: { x: 545, y: 984 }, guard: 0.55,
  window: { x: 612, y: 372 }, card: { one: [{ x: 110, y: 884, s: 0.84 }, { x: 116, y: 938, s: 1.05 }], taken: [{ x: 614, y: 292, s: 0.8 }, { x: 614, y: 292, s: 0.8 }], two: [{ x: 258, y: 924, s: 0.86 }, { x: 258, y: 976, s: 1.3 }] },
  loose: [{ x: 120, y: 916, rot: -68 }, { x: 336, y: 916, rot: 68 }],
  leader: { x: 352, y: 756, s: 0.76 }, band: [{ x: 104, y: 694, s: 0.42 }, { x: 206, y: 438, s: 0.42 }, { x: 364, y: 326, s: 0.42 }],
  picture: i => ({ x: 88 + (i % 3) * 142, y: i < 3 ? 818 : 939 }), pictureH: 100, hero: { x: 350, y: 856, s: 1 }, wings: [{ x: 72, y: 904, s: 0.48 }, { x: 174, y: 792, s: 0.4 }, { x: 526, y: 792, s: 0.4 }, { x: 628, y: 904, s: 0.48 }],
}
export const places = (g: Game): Places => (g.portrait ? PORTRAIT : LANDSCAPE)
