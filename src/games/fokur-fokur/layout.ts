import type { Game, Pt } from '../../kit'

/** Every position of the meadow, for one orientation. */
export interface Layout {
  portrait: boolean; W: number; H: number
  /** Foot of the cauldron. Its mouth lies 255 higher. */
  pot: Pt
  /** Where whoever bobs in the soup stands, seen from the pot's foot. */
  bob: Pt
  /** Döndü's feet, her size and the way she faces. */
  dondu: Pt & { k: number; side: 1 | -1 }
  /** Middle of the circle that the ghost hand draws. */
  grip: Pt
  /** Where the spoon goes round in the soup, seen from the pot's foot. */
  swirl: Pt & { rx: number; ry: number }
  /** The five places on the line: middle of whatever hangs there. The line runs LINE above them. */
  pegs: Pt[]
  /** Where the line comes from and goes to. */
  line: { from: Pt; to: Pt; pole: number }
  lid: Pt
  sheep: Pt; offstage: number
  baby: Pt
  cloth: { at: Pt; w: number; h: number; places: Pt[] }
  table: { at: Pt; w: number; legs: number; pots: Pt[] }
  horizon: number; sun: Pt & { r: number }; feast: Pt & { w: number }
  daisies: [number, number, number][]; tufts: [number, number, number][]
}
/** The line runs this much above the middle of what hangs from it, and a kerchief hangs in between. */
export const LINE = 130, KERCHIEF = 88
export const GHOST_R = 85

const row = (x0: number, x1: number, y0: number, y1: number): Pt[] => [0, 1, 2, 3, 4].map(i => ({ x: x0 + ((x1 - x0) * i) / 4, y: y0 + ((y1 - y0) * i) / 4 }))
const LANDSCAPE: Layout = {
  portrait: false, W: 1000, H: 700,
  pot: { x: 300, y: 678 }, bob: { x: 98, y: -256 },
  dondu: { x: 98, y: 556, k: 0.94, side: 1 }, grip: { x: 225, y: 355 }, swirl: { x: 24, y: -258, rx: 74, ry: 26 },
  pegs: row(494, 942, 300, 260), line: { from: { x: 432, y: 168 }, to: { x: 1900, y: -10 }, pole: 420 },
  lid: { x: 588, y: 640 }, sheep: { x: 800, y: 648 }, offstage: 1420, baby: { x: 790, y: 632 },
  cloth: { at: { x: 834, y: 528 }, w: 322, h: 306, places: [{ x: 755, y: 450 }, { x: 910, y: 450 }, { x: 755, y: 605 }, { x: 910, y: 605 }] },
  table: { at: { x: 786, y: 560 }, w: 424, legs: 112, pots: [{ x: 640, y: 546 }, { x: 783, y: 546 }, { x: 926, y: 546 }] },
  horizon: 330, sun: { x: 640, y: 96, r: 62 }, feast: { x: 274, y: 322, w: 176 },
  daisies: [[592, 486, 0.9], [628, 502, 0.7], [956, 690, 1.1], [-120, 610, 1.1], [-60, 560, 0.8], [1090, 560, 1]], tufts: [[566, 470, 1], [690, 690, 1.1], [985, 480, 0.9], [1150, 640, 1.2], [-180, 500, 1], [-20, 655, 1.2]],
}
const PORTRAIT: Layout = {
  portrait: true, W: 700, H: 1000,
  pot: { x: 270, y: 858 }, bob: { x: -105, y: -256 },
  dondu: { x: 612, y: 742, k: 0.86, side: -1 }, grip: { x: 430, y: 520 }, swirl: { x: 20, y: -258, rx: 70, ry: 26 },
  pegs: row(110, 582, 460, 280), line: { from: { x: 30, y: 362 }, to: { x: 1000, y: 0 }, pole: 420 },
  lid: { x: 604, y: 800 }, sheep: { x: 560, y: 982 }, offstage: 960, baby: { x: 552, y: 975 },
  cloth: { at: { x: 350, y: 940 }, w: 690, h: 128, places: [{ x: 95, y: 932 }, { x: 265, y: 932 }, { x: 435, y: 932 }, { x: 605, y: 932 }] },
  table: { at: { x: 290, y: 968 }, w: 540, legs: 130, pots: [{ x: 120, y: 956 }, { x: 290, y: 956 }, { x: 460, y: 956 }] },
  horizon: 470, sun: { x: 210, y: 190, r: 74 }, feast: { x: 420, y: 462, w: 180 },
  daisies: [[46, 640, 0.9], [668, 820, 0.8], [30, 930, 1], [690, 600, 0.9]], tufts: [[24, 560, 1], [664, 640, 1], [540, 850, 1], [60, 900, 1.1]],
}
export const layoutOf = (g: Game): Layout => (g.portrait ? PORTRAIT : LANDSCAPE)
