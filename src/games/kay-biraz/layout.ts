import type { Rect } from '../../kit'

export type Level = 1 | 2 | 3
/** Where everything stands. The only source of positions: nothing on the stage remembers its own place. */
export interface Lay {
  portrait: boolean
  W: number; H: number
  /** Lower edge of the ceiling moulding; the highest hats brush it. */
  ceiling: number
  /** Where the wall meets the floor. */
  floor: number
  /** Sofa: top of the back, top of the seat, the line it stands on, and where hips rest. */
  back: number; seat: number; feet: number; hips: number
  /** Left edge of cushion 0, left edge of the fixed arm. */
  left: number; armLeft0: number
  /** Cushion width, finger travel per click, size of the relatives. */
  P: number; S: number; scale: number
  /** The longest the sofa gets at this size. */
  max: number
  arm: { w: number; h: number }
  door: Rect; glass: Rect
  handle: { x: number; y: number }; bell: { x: number; y: number }
  cabinet: Rect; shelf: Rect
  baba: { x: number; y: number; s: number }
  clock: { x: number; y: number }
  /** Camera when it has grown for the photo. */
  photo: { x: number; y: number; s: number }
  pouf: number; lamp: number
}
export const POUF_W = 118, LAMP_W = 62

const MAX = { 1: 7, 2: 9, 3: 10 } as const

export function layout(portrait: boolean, level: Level): Lay {
  const max = MAX[level]
  if (portrait) {
    const P = { 1: 74, 2: 58, 3: 52 }[level]
    return {
      portrait, W: 700, H: 1000, ceiling: 34, floor: 640, back: 670, seat: 800, feet: 910, hips: 812,
      left: 50, armLeft0: 14, P, S: Math.max(P, 56), scale: { 1: 1.3, 2: 1, 3: 0.9 }[level], max,
      arm: { w: 120, h: 200 },
      door: { x: 322, y: 134, w: 256, h: 506 }, glass: { x: 345, y: 175, w: 210, h: 240 },
      handle: { x: 387, y: 520 }, bell: { x: 638, y: 330 },
      cabinet: { x: 40, y: 250, w: 150, h: 390 }, shelf: { x: 205, y: 200, w: 115, h: 120 },
      baba: { x: 252, y: 570, s: 1.75 }, clock: { x: 262, y: 118 }, photo: { x: 265, y: 290, s: 1.5 }, pouf: 330, lamp: 452,
    }
  }
  const P = { 1: 100, 2: 78, 3: 70 }[level]
  return {
    portrait, W: 1000, H: 700, ceiling: 16, floor: 450, back: 430, seat: 560, feet: 660, hips: 574,
    left: 100, armLeft0: 24, P, S: Math.max(P, 70), scale: { 1: 1.4, 2: 1.1, 3: 1 }[level], max,
    arm: { w: 130, h: 180 },
    door: { x: 612, y: 100, w: 256, h: 350 }, glass: { x: 640, y: 140, w: 200, h: 180 },
    handle: { x: 672, y: 388 }, bell: { x: 937, y: 258 },
    cabinet: { x: 150, y: 170, w: 180, h: 280 }, shelf: { x: 345, y: 200, w: 110, h: 110 },
    baba: { x: 528, y: 384, s: 1.55 }, clock: { x: 400, y: 92 }, photo: { x: 400, y: 216, s: 1.4 }, pouf: 470, lamp: 624,
  }
}
/**
 * Space between two layers of people sitting on each other: as roomy as the ceiling allows. The higher room in
 * portrait lets a tall tower stretch, so that ten storeys reach the ceiling there, too.
 */
export const layerHeight = (l: Lay, layers: number): number =>
  Math.min(Math.max(60 * l.scale, l.portrait ? 88 - 5 * Math.max(0, 8 - layers) : 0), (l.hips - l.ceiling - 108 * l.scale) / Math.max(1, layers))
/** Lower part of the door, below the glass, and all of it with its frame. */
export const leafOf = ({ door: d, glass: g }: Lay): Rect => ({ x: d.x, y: g.y + g.h + 6, w: d.w, h: d.y + d.h - g.y - g.h - 6 })
export const frameOf = ({ door: d }: Lay): Rect => ({ x: d.x - 18, y: d.y - 18, w: d.w + 36, h: d.h + 18 })
