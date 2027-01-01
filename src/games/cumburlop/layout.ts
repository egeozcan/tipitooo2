import type { Pt } from '../../kit'

/**
 * The tower, the sheets and the pool are one tall column with its own units: the fall line is x = 0 and the board y = 0.
 * Every 200 units hangs a sheet, below the last one is the water. A camera says where and how big the column is.
 */
export interface Cam { x: number; y: number; s: number }
export const TOWER = -315, TOWER_L = -390, TOWER_R = -240, POLE = 250
export const SHEET_W = 480, SHEET_H = 184
/** Size of a falling diver and of her holes: even hands stretched overhead leave a strip of paper above and below. */
export const FIT = 0.94
/** Distance between two sheets while planning and while somebody falls. */
export const GAP = 200, GAP_RUN = 340
/** Water depth, and how far beside the fall line somebody tears her own hole. */
export const DEPTH = 120, ASIDE = 155
/** The middle of a diver who stands on the board. */
export const STANDING = -80

export type Scene = 1 | 2 | 3 | 4 | 'show'
const REST: Record<'land' | 'port', Record<Scene, Cam>> = {
  land: { 1: { x: 400, s: 1, y: 370 }, 2: { x: 400, s: 0.91, y: 218 }, 3: { x: 400, s: 0.71, y: 182 }, 4: { x: 400, s: 0.585, y: 156 }, show: { x: 450, s: 0.66, y: 190 } },
  port: { 1: { x: 415, s: 1, y: 520 }, 2: { x: 415, s: 1, y: 320 }, 3: { x: 415, s: 0.83, y: 244 }, 4: { x: 415, s: 0.68, y: 218 }, show: { x: 380, s: 0.68, y: 330 } },
}
export const sheetsIn = (scene: Scene): number => (scene === 'show' ? 3 : scene)
export const restCam = (portrait: boolean, scene: Scene): Cam => REST[portrait ? 'port' : 'land'][scene]
export const runCam = (portrait: boolean): { x: number; s: number } => (portrait ? { x: 392, s: 1.1 } : { x: 500, s: 1.15 })
export const mixCam = (a: Cam, b: Cam, t: number): Cam => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, s: a.s + (b.s - a.s) * t })
/** Close-up of a part of the planning view: `l`…`r` fills the width `w`, and `b` comes to rest at the height `bottom`. */
export const closeUp = (rest: Cam, l: number, r: number, b: number, w: number, bottom: number): Cam => {
  const k = (w - 24) / (r - l)
  return { x: w / 2 + (rest.x - (l + r) / 2) * k, y: bottom + (rest.y - b) * k, s: rest.s * k }
}
/** Left and right wall of the pool: as wide as the rack and the bathers allow. */
export const basin = (portrait: boolean, scene: Scene): [number, number] => {
  const c = restCam(portrait, scene)
  return [Math.max(-235, (248 - c.x) / c.s), portrait ? 285 : Math.min(290, (716 - c.x) / c.s)]
}
/** Diameter of a hanging picture on the glass: never smaller than a small finger needs. */
export const pictureSize = (s: number): number => 113 + ((Math.min(1, Math.max(0.585, s)) - 0.585) / 0.415) * 17

export const RACK_PICTURE = 120
export function rackCells(portrait: boolean, n: number): Pt[] {
  if (portrait) { const d = n <= 3 ? 150 : 130; return Array.from({ length: n }, (_, i) => ({ x: 350 + (i - (n - 1) / 2) * d, y: 926 })) }
  if (n <= 3) return Array.from({ length: n }, (_, i) => ({ x: 860, y: 424 + (i - (n - 1) / 2) * (n === 3 ? 168 : 190) }))
  const rows = Math.ceil(n / 2)
  return Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / 2), alone = i === n - 1 && n % 2 === 1
    return { x: alone ? 860 : 797 + (i % 2) * 126, y: 424 + (row - (rows - 1) / 2) * (rows === 3 ? 168 : 190) }
  })
}
/** The feet of the bathers, and how big they are on the glass. */
export const deckSpots = (portrait: boolean): Pt[] => (portrait ? [{ x: 56, y: 852 }, { x: 212, y: 850 }, { x: 138, y: 846 }] : [{ x: 52, y: 694 }, { x: 208, y: 694 }, { x: 132, y: 690 }])
export const BATHER_SIZE = 0.76
/** The ring of the parasol: where it rests and where the parasol is shut. */
export const ring = (portrait: boolean): { x: number; top: number; bottom: number } => (portrait ? { x: 640, top: 400, bottom: 540 } : { x: 65, top: 330, bottom: 470 })
/** Where all the water of the pool hangs: in a puzzle, in the show and when everybody has jumped. */
export const dropSpot = (portrait: boolean, when: 'puzzle' | 'show' | 'party'): Pt =>
  ({ puzzle: portrait ? { x: 262, y: 400 } : { x: 300, y: 250 }, show: portrait ? { x: 262, y: 480 } : { x: 300, y: 345 }, party: portrait ? { x: 350, y: 520 } : { x: 500, y: 352 } })[when]
/** Two ends of the string with the paper dolls, and how far it hangs through. */
export const garlandLine = (portrait: boolean): { a: Pt; b: Pt; sag: number } =>
  portrait ? { a: { x: -20, y: 128 }, b: { x: 720, y: 128 }, sag: 46 } : { a: { x: 120, y: 34 }, b: { x: 880, y: 34 }, sag: 46 }
