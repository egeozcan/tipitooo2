import type { Game, Pt } from '../../kit'

/**
 * Six hollows staggered like bricks: A B C are 0 1 2, D E F are 3 4 5.
 * In portrait the same tray stands upright, so the neighbours stay the same.
 */
export const TOUCHING: readonly (readonly number[])[] = [[1, 3], [0, 2, 3, 4], [1, 4, 5], [0, 1, 4], [1, 2, 3, 5], [2, 4]]
/** Half a turn of the tray puts every nut on its mirror place without changing who touches whom. */
export const MIRROR = [5, 4, 3, 2, 1, 0]

const WIDE: Pt[] = [{ x: 250, y: 278 }, { x: 450, y: 278 }, { x: 650, y: 278 }, { x: 350, y: 452 }, { x: 550, y: 452 }, { x: 750, y: 452 }]
const TALL: Pt[] = [{ x: 263, y: 260 }, { x: 263, y: 460 }, { x: 263, y: 660 }, { x: 437, y: 360 }, { x: 437, y: 560 }, { x: 437, y: 760 }]
/** Radius of a hollow. */
export const HOLLOW = 92
/** How close to a seated nut a nut must be to mean "beside him". */
export const BESIDE = 92
/** A waiting nut stands further back. */
export const WAIT_SCALE = 0.75

export interface Layout {
  tray: Pt & { w: number; h: number }
  hollows: Pt[]
  /** Places on the counter for `n` waiting nuts. */
  waiting: (n: number) => Pt[]
  /** He stands on the shelf; his size keeps his brows below the progress beads. */
  dede: { x: number; scale: number }
  jars: Pt[]; jarScale: number
  /** The board the jars stand on. */
  shelfY: number
  /** The counter's back edge and its front edge. */
  counter: [number, number]
  last: Pt; weight: Pt; hook: Pt; window: Pt
  /** `dancers`: places of the kernels on the tray, `kernels`: later on the empty shelf. */
  finale: { jars: Pt[]; dede: Pt; pans: [Pt, Pt]; nuts: Pt[]; dancers: Pt[]; kernels: Pt[] }
}

const wide: Layout = {
  tray: { x: 500, y: 365, w: 730, h: 390 }, hollows: WIDE,
  waiting: n => (n === 1 ? [500] : n === 2 ? [400, 600] : [300, 500, 700]).map(x => ({ x, y: 630 })),
  dede: { x: 500, scale: 0.56 }, jars: [195, 315, 685, 805].map(x => ({ x, y: 88 })), jarScale: 1, shelfY: 146, counter: [520, 712],
  last: { x: 62, y: 365 }, weight: { x: 932, y: 300 }, hook: { x: 932, y: 186 }, window: { x: 935, y: 345 },
  finale: {
    jars: [200, 400, 600, 800].map(x => ({ x, y: 606 })), dede: { x: 500, y: 285 }, pans: [{ x: 232, y: 420 }, { x: 768, y: 420 }],
    nuts: [0, 1, 2, 3, 4, 5].map(i => ({ x: 175 + i * 130, y: 624 })),
    dancers: [[205, 178], [290, 178], [710, 178], [795, 178], [172, 530], [232, 540], [776, 330], [834, 322]].map(([x, y]) => ({ x, y })),
    kernels: [150, 236, 276, 356, 644, 724, 764, 850].map(x => ({ x, y: 146 })),
  },
}
const tall: Layout = {
  tray: { x: 350, y: 510, w: 390, h: 700 }, hollows: TALL,
  waiting: n => (n === 1 ? [350] : n === 2 ? [240, 460] : [150, 350, 550]).map(x => ({ x, y: 932 })),
  dede: { x: 350, scale: 0.56 }, jars: [168, 242, 458, 532].map(x => ({ x, y: 95 })), jarScale: 0.68, shelfY: 137, counter: [838, 1014],
  last: { x: 75, y: 510 }, weight: { x: 625, y: 300 }, hook: { x: 625, y: 186 }, window: { x: 626, y: 345 },
  finale: {
    jars: [95, 265, 435, 605].map(x => ({ x, y: 905 })), dede: { x: 350, y: 400 }, pans: [{ x: 120, y: 600 }, { x: 580, y: 600 }],
    // Two rows like bricks, so that nobody stands behind anybody.
    nuts: [0, 1, 2, 3, 4, 5].map(i => ({ x: (i < 3 ? 92 : 196) + (i % 3) * 206, y: i < 3 ? 794 : 932 })),
    dancers: [[185, 168], [250, 168], [450, 168], [515, 168], [190, 836], [258, 842], [398, 266], [470, 262]].map(([x, y]) => ({ x, y })),
    kernels: [140, 196, 214, 270, 430, 486, 504, 560].map(x => ({ x, y: 137 })),
  },
}
export const layout = (g: Game): Layout => (g.portrait ? tall : wide)
export const dist = (a: Pt, b: Pt): number => Math.hypot(a.x - b.x, a.y - b.y)
