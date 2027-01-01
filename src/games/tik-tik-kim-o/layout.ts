import type { Game } from '../../kit'

/** Where things are, in stage units, for the current orientation. `Box` is given by its top left corner. */
export interface Spot { x: number; y: number }
export interface Box { x: number; y: number; w: number; h: number }
/** What a knock needs to know about a door, on a landing or in the party room. */
export interface DoorPlan {
  door: Box
  /** Touch area of the door: generously larger than what is drawn. */
  hit: Box
  fist: Spot
  /** Floor line: the door stands on it. */
  floor: number
}
export interface LandingPlan extends DoorPlan {
  /** The same while the door is open: whoever dances there is drummed on from head to foot, also in front of the tiny door. */
  reach: Box
  peep: Spot & { r: number }
  slot: Box
  row: Spot & { w: number }
  mat: Spot
  feet: Spot & { scale: number }
  /** Beside whoever is dancing, on the edge of the doorway. */
  drum: Spot
  /** The ball's way up the rail. */
  low: Spot; high: Spot
  hatch: Box
  bell: Spot
  basket: Spot
}
export interface PartyPlan extends DoorPlan {
  gold: Spot; guest: Spot
  handle: Spot
  window: Box
  basket: Spot
  mat: Spot
  /** Where the neighbours stand, in the order they come in, and where the chick goes. */
  spots: readonly Spot[]
  small: number
  /** Where there is little room, the twins stand a little smaller and so much further in. */
  twins: { scale: number; inwards: number }
  /** In front of the door, big. */
  stage: Spot & { scale: number }
  chick: Spot
  lantern: Spot & { drop: number }
}

const grow = (b: Box, by: number): Box => ({ x: b.x - by, y: b.y - by, w: b.w + by * 2, h: b.h + by * 2 })
const around = (x: number, y: number, w: number, h: number): Box => ({ x: x - w / 2, y: y - h / 2, w, h })

export function landingPlan(g: Game, tiny: boolean): LandingPlan {
  const p = g.portrait
  const big = p ? around(350, 540, 450, 720) : around(500, 350, 440, 580), reach = grow(big, 40)
  const common = p
    ? { reach, floor: 900, mat: { x: 350, y: 945 }, feet: { x: 350, y: 936, scale: 1.38 }, drum: { x: 560, y: 640 }, low: { x: 600, y: 908 }, high: { x: 676, y: 775 }, hatch: around(350, 84, 176, 106), bell: { x: 62, y: 560 }, basket: { x: 200, y: 300 } }
    : { reach, floor: 640, mat: { x: 500, y: 668 }, feet: { x: 500, y: 664, scale: 1.1 }, drum: { x: 708, y: 440 }, low: { x: 805, y: 610 }, high: { x: 920, y: 480 }, hatch: around(850, 330, 150, 150), bell: { x: 190, y: 400 }, basket: { x: 205, y: 250 } }
  if (tiny) {
    return p
      ? { ...common, door: around(350, 765, 300, 270), peep: { x: 350, y: 690, r: 35 }, slot: around(350, 812, 160, 45), row: { x: 350, y: 560, w: 400 }, fist: { x: 420, y: 760 }, hit: around(350, 700, 420, 420) }
      : { ...common, door: around(500, 505, 300, 270), peep: { x: 500, y: 430, r: 35 }, slot: around(500, 552, 160, 45), row: { x: 500, y: 300, w: 400 }, fist: { x: 570, y: 500 }, hit: around(500, 450, 420, 400) }
  }
  return p
    ? { ...common, door: big, peep: { x: 350, y: 300, r: 45 }, slot: around(350, 790, 200, 50), row: { x: 350, y: 440, w: 400 }, fist: { x: 410, y: 640 }, hit: reach }
    : { ...common, door: big, peep: { x: 500, y: 150, r: 45 }, slot: around(500, 540, 200, 50), row: { x: 500, y: 265, w: 400 }, fist: { x: 560, y: 420 }, hit: reach }
}

export function partyPlan(g: Game): PartyPlan {
  if (g.portrait) {
    const door = around(350, 430, 300, 400), front = Math.min(994, g.view.y + g.view.h - 27)
    return {
      door, floor: 630, hit: { x: 160, y: 130, w: 380, h: 540 }, fist: { x: 400, y: 480 }, gold: { x: 350, y: 185 }, guest: { x: 350, y: 295 }, handle: { x: 470, y: 450 },
      window: around(94, 330, 150, 190), basket: { x: 105, y: 390 }, mat: { x: 350, y: 700 },
      // The front row stands as low as the screen allows, so that the legs behind it can be seen.
      spots: [{ x: 126, y: 788 }, { x: 574, y: 788 }, { x: 222, y: front }, { x: 478, y: front }], small: 0.62, twins: { scale: 0.88, inwards: 16 }, stage: { x: 350, y: 712, scale: 1.05 }, chick: { x: 350, y: 800 }, lantern: { x: 600, y: -60, drop: 270 },
    }
  }
  // On a squarish screen nothing is left beside the design area, and in the end everybody slides 30 units to one side.
  const door = around(500, 370, 320, 400), tight = g.view.w < 1100, side = tight ? 126 : 112, near = tight ? 296 : 284
  return {
    door, floor: 570, hit: { x: 300, y: 80, w: 400, h: 530 }, fist: { x: 560, y: 420 }, gold: { x: 500, y: 125 }, guest: { x: 500, y: 235 }, handle: { x: 630, y: 390 },
    window: around(190, 270, 170, 190), basket: { x: 190, y: 330 }, mat: { x: 500, y: 640 },
    spots: [{ x: near, y: 682 }, { x: 1000 - near, y: 682 }, { x: side, y: 646 }, { x: 1000 - side, y: 646 }], small: 0.61, twins: tight ? { scale: 0.88, inwards: 14 } : { scale: 1, inwards: 0 }, stage: { x: 500, y: 655, scale: 1.05 }, chick: { x: 500, y: 680 }, lantern: { x: 762, y: -60, drop: 165 },
  }
}
