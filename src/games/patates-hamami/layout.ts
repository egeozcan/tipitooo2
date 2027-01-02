import type { Game, Pt } from '../../kit'

/** Every position of the bathhouse, for one orientation. Feet points unless something else is said. */
export interface Layout {
  portrait: boolean
  /** Centres of the star windows; they keep clear of the caption beside Tipi. */
  windows: Pt[]; windowSize: number
  /** Which way an open lid slides. */
  lidWay: Pt
  /** Lower edge of the dome. */
  cornice: number
  /** Top of the plank and the middles of the six trapdoors. */
  plank: number; doors: number[]
  /** Left end of the plank. */
  plankFrom: number
  arm: number; hooks: number[]
  /** Centre of a hanging medallion. */
  medal: number
  gold: Pt; goldWound: number
  /** Tellak's stool, and where he falls through. */
  tellak: Pt; tellakFall: number; tellakSize: number
  niches: Pt[]
  /** Centre of the wooden door. */
  exit: Pt
  /** Upper edge of the foam at the back and at the front, and where potatoes in the pool stand. */
  foamBack: number; foamFront: number; pool: number
  /** Where the bowl and the soap float, in front. */
  bowl: Pt; soap: Pt
  /** Middle of the star of light on the foam. */
  glow: Pt
  /** The finale: two rows in the foam and the middle of the group. */
  rows: { back: number; front: number; backStep: number; frontStep: number }
  middle: number
  /** Size of everybody in the finale. */
  big: number
}
const LANDSCAPE: Layout = {
  portrait: false,
  windows: [{ x: 182, y: 60 }, { x: 324, y: 60 }, { x: 466, y: 60 }], windowSize: 1, lidWay: { x: 72, y: 4 }, cornice: 112,
  plank: 270, doors: [205, 325, 445, 565, 685, 805], plankFrom: 138,
  arm: 318, hooks: [245, 410, 575], medal: 422, gold: { x: 757, y: 430 }, goldWound: 402,
  tellak: { x: 940, y: 270 }, tellakFall: 940, tellakSize: 0.9,
  niches: [{ x: 75, y: 205 }, { x: 75, y: 337 }, { x: 75, y: 469 }],
  exit: { x: 925, y: 436 },
  foamBack: 556, foamFront: 656, pool: 668,
  bowl: { x: -140, y: 672 }, soap: { x: 1150, y: 680 },
  glow: { x: 500, y: 592 },
  rows: { back: 420, front: 632, backStep: 236, frontStep: 226 }, middle: 500, big: 1.55,
}
const PORTRAIT: Layout = {
  portrait: true,
  windows: [{ x: 178, y: 68 }, { x: 294, y: 68 }, { x: 410, y: 68 }], windowSize: 1, lidWay: { x: 8, y: -76 }, cornice: 118,
  plank: 450, doors: [65, 179, 293, 407, 521, 635], plankFrom: -700,
  arm: 498, hooks: [90, 260, 430], medal: 606, gold: { x: 607, y: 612 }, goldWound: 584,
  tellak: { x: 490, y: 262 }, tellakFall: 521, tellakSize: 0.9,
  niches: [{ x: 65, y: 200 }, { x: 195, y: 200 }, { x: 325, y: 200 }],
  exit: { x: 628, y: 192 },
  foamBack: 806, foamFront: 912, pool: 926,
  bowl: { x: 150, y: 1060 }, soap: { x: 545, y: 1052 },
  glow: { x: 350, y: 842 },
  rows: { back: 570, front: 860, backStep: 200, frontStep: 168 }, middle: 350, big: 1.5,
}

/** An upright tablet has no room above the stage, so the caption reaches down to the dome: there the star windows stand closer together, on the left. */
const SQUAT: Layout = { ...PORTRAIT, windows: [122, 214, 306].map(x => ({ x, y: 72 })), windowSize: 0.8, lidWay: { x: 6, y: -66 } }
/** On wide screens the beads at the top reach down to the dome, so the star windows move aside by this much. */
const aside = (g: Game): number => Math.round(Math.max(0, Math.min(170, (g.view.w - 1000) / 2)))
let moved = 0, landscape = LANDSCAPE
export function layoutOf(g: Game): Layout {
  if (g.portrait) return g.view.y > -60 ? SQUAT : PORTRAIT
  const by = aside(g)
  if (by !== moved) { moved = by; landscape = { ...LANDSCAPE, windows: LANDSCAPE.windows.map(w => ({ x: w.x - by, y: w.y })) } }
  return landscape
}
/** Half the width of a trapdoor. */
export const HALF_DOOR = 51
