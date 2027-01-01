import type { Game, Pt } from '../../kit'

/** Everything that depends on the orientation, in stage units. Art is drawn for landscape and scaled by `k`. */
export interface Layout {
  k: number
  /** Where guests and things touch the counter. */
  ground: number
  /** The five spots, left to right, and the distance between two of them. */
  spots: readonly number[]
  gap: number
  /** Middle of the prints, in front of the line on which he rolls. */
  printY: number
  counter: { back: number; front: number }
  shelf: { y: number; slots: (n: number) => number[]; scale: number }
  sill: number
  stand: Pt & { scale: number }
  /** A guest who is let go above this line goes to the wedding. */
  catchY: number
  wedding: Pt & { scale: number; tall: boolean }
}
const spread = (mid: number, step: number) => (n: number) => Array.from({ length: n }, (_, i) => mid + (i - (n - 1) / 2) * step)

const LANDSCAPE: Layout = {
  k: 1, ground: 612, spots: [170, 335, 500, 665, 830], gap: 165, printY: 646, counter: { back: 574, front: 690 },
  shelf: { y: 408, slots: spread(500, 122), scale: 0.82 }, sill: 292,
  stand: { x: 500, y: 248, scale: 0.45 }, catchY: 380, wedding: { x: 500, y: 540, scale: 1, tall: false },
}
const PORTRAIT: Layout = {
  k: 0.8, ground: 804, spots: [115, 232.5, 350, 467.5, 585], gap: 117.5, printY: 836, counter: { back: 768, front: 884 },
  shelf: { y: 522, slots: spread(350, 143), scale: 0.84 }, sill: 396,
  stand: { x: 350, y: 346, scale: 0.55 }, catchY: 560, wedding: { x: 350, y: 760, scale: 0.78, tall: true },
}
export const layoutOf = (g: Game): Layout => g.pos(LANDSCAPE, PORTRAIT)
