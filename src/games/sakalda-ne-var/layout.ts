import type { Game, Pt } from '../../kit'

export interface Box { x: number; y: number }
export interface Layout {
  /** Chin of Dede; origin of the beard units (b.u.), y down. */
  beard: { x: number; y: number; s: number }
  /** Radius of the mirror behind his head. */
  mirror: number
  comb: Box; cologne: Box; frame: Box
  /** Feet of the customer and how much of the 315-high drawing is used. */
  customer: { x: number; y: number; s: number }
  card: Box
  /** The picture while something is being tried out, and how much larger it is then. */
  cardUp: Box & { k: number }
  shelf: readonly Box[]
  /** Where the dolmuş stops. Upright: on the floor behind the counter, with its door clear of everything that lies there. */
  road: Box
}
const LANDSCAPE: Layout = {
  beard: { x: 510, y: 240, s: 0.9 }, mirror: 138,
  comb: { x: 670, y: 200 }, cologne: { x: 785, y: 185 }, frame: { x: 290, y: 145 },
  customer: { x: 110, y: 685, s: 1 }, card: { x: 112, y: 285 }, cardUp: { x: 112, y: 237, k: 1 },
  shelf: [{ x: 912, y: 265 }, { x: 912, y: 435 }, { x: 912, y: 605 }],
  road: { x: 490, y: 590 },
}
const PORTRAIT: Layout = {
  beard: { x: 350, y: 285, s: 1 }, mirror: 148,
  comb: { x: 200, y: 215 }, cologne: { x: 80, y: 265 }, frame: { x: 600, y: 250 },
  customer: { x: 90, y: 990, s: 0.7 }, card: { x: 225, y: 850 }, cardUp: { x: 322, y: 766, k: 1.1 },
  shelf: [{ x: 365, y: 900 }, { x: 490, y: 900 }, { x: 615, y: 900 }],
  road: { x: 220, y: 785 },
}
export function layout(g: Game): Layout {
  if (!g.portrait) return LANDSCAPE
  // Tall phones show more floor: customers come closer and are larger there.
  const more = Math.max(0, Math.min(160, g.view.y + g.view.h - 1000))
  return more ? { ...PORTRAIT, customer: { x: 92, y: 990 + more * 0.55, s: 0.7 + more * 0.0011 } } : PORTRAIT
}
/** The middle of Dede's head, and of the mirror. */
export const headPoint = (g: Game): Pt => { const b = layout(g).beard; return { x: b.x, y: b.y - 92 * b.s } }
export const toBeard = (g: Game, p: Pt): Pt => { const b = layout(g).beard; return { x: (p.x - b.x) / b.s, y: (p.y - b.y) / b.s } }
export const fromBeard = (g: Game, p: Pt): Pt => { const b = layout(g).beard; return { x: b.x + p.x * b.s, y: b.y + p.y * b.s } }

/** Places deep in the beard, in beard units. */
export const SPOTS: readonly Pt[] = [
  { x: -105, y: 135 }, { x: 105, y: 135 }, { x: -225, y: 255 }, { x: 0, y: 255 }, { x: 225, y: 255 }, { x: -125, y: 390 }, { x: 125, y: 390 },
]
