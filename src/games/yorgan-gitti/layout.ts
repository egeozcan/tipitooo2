import type { Rect } from '../../kit'

/** Where everything stands, in stage units. `floor` is where the wall meets the floor. */
export interface Layout {
  portrait: boolean
  ceiling: number; floor: number
  /** Centre line of the tower, size of a quilt, how far a gentle pull can drag it, how far lumps may shove. */
  cx: number; quiltW: number; quiltH: number; lean: number; glide: number
  bed: { left: number; right: number; top: number; bottom: number }
  /** Where the safety pin's clasp sits, and the middle of its touch zone. */
  pin: { x: number; y: number }
  pinZone: { x: number; y: number; r: number }
  her: number
  pamuk: { x: number; y: number; s: number }
  shelf: { x: number; y: number; cols: number; rows: number; cw: number; ch: number }
  bubble: { x: number; y: number; w: number; h: number }
}
const LANDSCAPE: Layout = {
  portrait: false, ceiling: 58, floor: 600, cx: 500, quiltW: 460, quiltH: 110, lean: 150, glide: 45,
  bed: { left: 250, right: 790, top: 640, bottom: 692 }, pin: { x: 794, y: 594 }, pinZone: { x: 798, y: 658, r: 57 },
  her: 1, pamuk: { x: 912, y: 690, s: 1 }, shelf: { x: 10, y: 346, cols: 2, rows: 3, cw: 115, ch: 115 }, bubble: { x: 16, y: 136, w: 226, h: 186 },
}
const PORTRAIT: Layout = {
  portrait: true, ceiling: 84, floor: 732, cx: 320, quiltW: 400, quiltH: 130, lean: 90, glide: 30,
  bed: { left: 100, right: 530, top: 770, bottom: 836 }, pin: { x: 522, y: 728 }, pinZone: { x: 520, y: 788, r: 57 },
  her: 0.92, pamuk: { x: 628, y: 846, s: 0.94 }, shelf: { x: 20, y: 880, cols: 6, rows: 1, cw: 110, ch: 112 }, bubble: { x: 556, y: 156, w: 138, h: 250 },
}
/** A phone lying down has room beside the home button: there the dream is a third larger. */
const WIDE: Layout = { ...LANDSCAPE, bubble: { x: -64, y: 76, w: 306, h: 248 } }
export const layoutFor = (portrait: boolean, view: Rect): Layout => (portrait ? PORTRAIT : view.x < -205 ? WIDE : LANDSCAPE)

/** Bottom centre of place `i` on the shelf. */
export function place(l: Layout, i: number): { x: number; y: number } {
  const s = l.shelf
  return { x: s.x + (i % s.cols + 0.5) * s.cw, y: s.y + (Math.floor(i / s.cols) + 1) * s.ch - 9 }
}
