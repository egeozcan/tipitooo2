import type { Pt } from '../../kit'

/** Where everything stands. The only source of positions: nothing on the stage remembers its own place. */
export interface Lay {
  portrait: boolean
  W: number; H: number
  /** Back edge of the boards, front edge of the boards, upper edge of the shelf with the blocks. */
  back: number; front: number; shelf: number
  /** Top of the podium, where things and piles stand, and the frame they are fitted into. */
  podium: Pt; pile: { w: number; h: number }
  zuhtu: Pt & { s: number }
  /** His feet when he has slid off the ice and lies there, head to the left: hat and all he is about 290 long. */
  fall: Pt
  guest: Pt & { s: number }
  /** `tail`: the two dots that lead to the guest, beside his head and never on it. */
  bubble: Pt & { w: number; h: number; wide: number; tail: readonly [Pt, Pt] }
  sign: Pt; gap: Pt; ending: Pt
  /** Blocks: middle of their row, and the distance between two of them. */
  row: Pt; pitch: (n: number) => number
  side: Pt & { w: number; h: number }
  cord: Pt
  curtain: number
  poster: Pt & { w: number; h: number }
  old: readonly Pt[]
  /** The eyebrow, poking out between the two halves of the curtain. */
  peep: Pt
  /** How wide the eyebrow is on somebody who is not on the podium. */
  browOff: number
}
export const SIGN = { w: 430, h: 140 }, BLOCK = 130
export const GAP_DX = -140, END_DX = 65

const LANDSCAPE: Lay = {
  portrait: false, W: 1000, H: 700, back: 318, front: 456, shelf: 688,
  podium: { x: 540, y: 350 }, pile: { w: 290, h: 284 }, zuhtu: { x: 296, y: 388, s: 0.76 }, fall: { x: 290, y: 396 }, guest: { x: 862, y: 448, s: 1 },
  bubble: { x: 762, y: 146, w: 156, h: 136, wide: 196, tail: [{ x: 768, y: 235 }, { x: 780, y: 257 }] },
  sign: { x: 500, y: 472 }, gap: { x: 500 + GAP_DX, y: 472 }, ending: { x: 500 + END_DX, y: 472 },
  row: { x: 500, y: 624 }, pitch: () => 160, side: { x: 110, y: 386, w: 190, h: 226 }, cord: { x: 75, y: 530 }, curtain: 400,
  poster: { x: 500, y: 176, w: 190, h: 230 }, old: [{ x: 200, y: 215 }, { x: 335, y: 215 }, { x: 665, y: 215 }, { x: 800, y: 215 }], peep: { x: 500, y: 356 }, browOff: 300,
}
const PORTRAIT: Lay = {
  portrait: true, W: 700, H: 1000, back: 486, front: 640, shelf: 950,
  podium: { x: 336, y: 550 }, pile: { w: 290, h: 284 }, zuhtu: { x: 108, y: 594, s: 0.76 }, fall: { x: 290, y: 598 }, guest: { x: 598, y: 520, s: 0.98 },
  bubble: { x: 572, y: 212, w: 156, h: 136, wide: 196, tail: [{ x: 520, y: 298 }, { x: 530, y: 320 }] },
  sign: { x: 350, y: 692 }, gap: { x: 350 + GAP_DX, y: 692 }, ending: { x: 350 + END_DX, y: 692 },
  row: { x: 350, y: 886 }, pitch: n => (n > 3 ? 165 : 150), side: { x: 104, y: 322, w: 176, h: 174 }, cord: { x: 640, y: 722 }, curtain: 615,
  poster: { x: 350, y: 300, w: 220, h: 270 }, old: [{ x: 110, y: 225 }, { x: 110, y: 395 }, { x: 590, y: 225 }, { x: 590, y: 395 }], peep: { x: 350, y: 520 }, browOff: 204,
}
/** A phone lying down: the bubble is smaller and hangs lower, clear of what Tipi says. */
const PHONE: Lay = { ...LANDSCAPE, bubble: { x: 750, y: 172, w: 138, h: 118, wide: 174, tail: [{ x: 762, y: 249 }, { x: 771, y: 268 }] } }
export const layout = (portrait: boolean, small = false): Lay => (portrait ? PORTRAIT : small ? PHONE : LANDSCAPE)

/** Place of block `i` of `n` on the shelf. */
export const slot = (l: Lay, i: number, n: number): Pt => ({ x: l.row.x + (i - (n - 1) / 2) * l.pitch(n), y: l.row.y })
