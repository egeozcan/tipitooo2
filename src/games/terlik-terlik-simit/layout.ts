import type { Game } from '../../kit'

/** Cells of road that fit on the stage: three old ones, six wet ones, three old ones. */
export const OLD = 3, WET = 6, SPAN = 12
/** Cells between two stretches, so that nobody reads two patterns as one. */
export const GAP = 6

/** Every measure that depends on how the tablet is held, in stage units. */
export interface Geo {
  /** Width of a cell, scale of what is printed there. */
  cell: number; print: number
  /** Road surface, its front edge, the pavement behind it. */
  top: number; bottom: number; front: number; far: number; mid: number
  /** Height of the drum's hub; width of the engine behind the drum. */
  hub: number; engine: number
  /** Houses: width, first window's centre, window from–to, roof line. */
  house: number; houseX: number; winTop: number; winBottom: number; roof: number
  /** The barrier's front, measured from where the drum stops. */
  board: number
  tray: { y: number; scale: number; three: number[]; four: number[] }
  /** Lamp post; the lamp on its arm, and below it the middle of the rope's knot. Both stand clear of the windows. */
  lamp: number; rope: { x: number; y: number; from: number }
  /** What is chalked on the pavement, measured from a lamp post. */
  chalk: number
  mayor: { feet: number; scale: number; arrive: number; land: number }
  ribbon: number
}
const LANDSCAPE: Geo = {
  cell: 84, print: 1, top: 425, bottom: 575, front: 592, far: 396, mid: 500, hub: 315, engine: 75,
  house: 300, houseX: 240, winTop: 130, winBottom: 260, roof: 66, board: 134,
  tray: { y: 639, scale: 0.8, three: [330, 500, 670], four: [245, 415, 585, 755] },
  lamp: 972, rope: { x: 930, y: 298, from: 148 }, chalk: -252, mayor: { feet: 436, scale: 1, arrive: 470, land: 760 }, ribbon: 944,
}
// Twelve cells of 62 would push the last print off the glass, so they are 58 wide here.
const PORTRAIT: Geo = {
  cell: 58, print: 0.74, top: 715, bottom: 845, front: 862, far: 684, mid: 780, hub: 605, engine: 55,
  house: 240, houseX: 84, winTop: 180, winBottom: 320, roof: 104, board: 118,
  tray: { y: 926, scale: 0.88, three: [170, 350, 530], four: [95, 265, 435, 605] },
  lamp: 490, rope: { x: 448, y: 298, from: 148 }, chalk: 0, mayor: { feet: 727, scale: 1, arrive: 372, land: 528 }, ribbon: 650,
}
export const geo = (g: Game): Geo => g.pos(LANDSCAPE, PORTRAIT)
