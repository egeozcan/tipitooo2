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

const row = (mid: number, gap: number) => [-2, -1, 0, 1, 2].map(i => mid + i * gap)

const LANDSCAPE: Layout = {
  k: 0.92, ground: 614, spots: row(500, 152), gap: 152, printY: 648, counter: { back: 574, front: 690 },
  shelf: { y: 408, slots: spread(500, 122), scale: 0.88 }, sill: 292,
  stand: { x: 500, y: 232, scale: 0.45 }, catchY: 380, wedding: { x: 500, y: 548, scale: 1, tall: false },
}
// Narrower than a real turn of his: what he wears on his outer side at the ends needs room. For the biggest outfits he comes in a little further by himself (`Guest.keepIn`).
const PORTRAIT: Layout = {
  k: 0.72, ground: 804, spots: row(350, 97), gap: 97, printY: 834, counter: { back: 768, front: 884 },
  shelf: { y: 522, slots: spread(350, 143), scale: 1 }, sill: 396,
  stand: { x: 350, y: 322, scale: 0.55 }, catchY: 560, wedding: { x: 350, y: 742, scale: 0.84, tall: true },
}
/** Whatever somebody wears stays this far away from the edge of the screen. */
const EDGE = 8
export const edges = ({ view }: Game): { left: number; right: number } => ({ left: view.x + EDGE, right: view.x + view.w - EDGE })
export const layoutOf = (g: Game): Layout => g.pos(LANDSCAPE, PORTRAIT)
