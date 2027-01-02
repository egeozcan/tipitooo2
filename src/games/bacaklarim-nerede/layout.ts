import type { Game } from '../../kit'
import { W } from './palette'
import type { Spot } from './wall'

/*
 * Every place in the game, for both ways of holding the tablet. A wall of `n` columns of two sets
 * is given by its middle and the width of one set.
 */
const wall = (g: Game, l: [number, number, number], p: [number, number, number]): Spot => { const [x, y, w] = g.pos(l, p); return { x, y, s: w / W } }
export const wallFor = (g: Game, n: number): Spot =>
  n <= 2 ? wall(g, [500, 350, 250], [350, 470, 268]) : n === 3 ? wall(g, [500, 400, 208], [350, 540, 208]) : wall(g, [426, 400, 208], [350, 584, 170])
/** Small, above the two pictures. */
export const wallAway = (g: Game): Spot => wall(g, [500, 292, 208], [350, 330, 208])
export const wallWindow = (g: Game): Spot => wall(g, [500, 310, 186], [350, 580, 208])
/** Lower edge of the sets: here stands the bench. */
export const benchY = (g: Game): number => g.pos(640, 780)
export const BENCH_FRONT = 982

export interface UstaSpot { x: number; y: number; s: number }
/** Nuri Usta, by the middle of his head. He is as big as the wall allows. */
export const ustaAt = (g: Game, n: number): UstaSpot =>
  g.portrait ? { x: 580, y: 884, s: 0.86 } : n <= 2 ? { x: 882, y: 420, s: 1.2 } : n === 3 ? { x: 903, y: 432, s: 1.05 } : { x: 919, y: 440, s: 0.9 }
export const ustaInWindow = (g: Game): UstaSpot => { const [x, y, s] = g.pos([888, 408, 0.98], [454, 232, 0.82]); return { x, y, s } }
/** `map`: the sheet is taller, with a map of the wall below the portrait. */
export const drawingAt = (g: Game, n: number, map: boolean): UstaSpot => {
  const [x, y, s] = g.pos(n <= 3 ? [903, 236, 1.05] : [919, 246, 1], map ? [384, 904, 1.02] : [384, 884, 1.12])
  return { x, y, s }
}
export const drawingInWindow = (g: Game): UstaSpot => { const [x, y, s] = g.pos([888, 222, 0.96], [245, 226, 0.9]); return { x, y, s } }
export const choiceAt = (g: Game, i: number): { x: number; y: number } => { const [x, y] = g.pos([[330, 572], [690, 572]], [[190, 640], [510, 640]])[i]; return { x, y } }

/** The strap of the shutter: from here to the foot of the sets. */
export const strapAt = (g: Game): { x: number; from: number; to: number } => g.pos({ x: 110, from: 215, to: 525 }, { x: 110, from: 235, to: 820 })
export const windowRect = (g: Game): { x: number; y: number; w: number; h: number } => g.pos({ x: 200, y: 84, w: 790, h: 452 }, { x: 14, y: 116, w: 672, h: 716 })
export const passerAt = (g: Game, col: number): { x: number; y: number } => { const [x0, w, y] = g.pos([500, 186, 622], [350, 208, 920]); return { x: x0 + (col - 1) * w, y } }
