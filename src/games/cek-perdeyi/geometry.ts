import type { Game } from '../../kit'
import type { Mask } from './light'
import type { Half, Stop } from './logic'

/** Everything about one window, in its own units: origin at the top left corner of the glass. */
export const GLASS = { w: 600, h: 460 }
/** Distance from one window to the next. */
export const PITCH = 760
/** How far a blind travels to its stops: up, at the brass rail, all the way down. */
export const STOP_Y: Record<Stop, number> = { 0: 0, 1: 260, 2: 450 }
export const RAIL = STOP_Y[1], FULL = STOP_Y[2]
export const HEM = 10
/** The three cloths overlap, but each shows a strip of its own at one side; their hems rest on each other. */
const X0 = [0, 40, 80], X1 = [520, 560, 600]
export const hemShift = (blind: number): number => -HEM * blind
export const TASSEL_X = [78, 300, 500], TASSEL_DROP = 55

/** The part of the glass where all blinds of `m` hang side by side. `hems` = bottom edge of each cloth. */
export function region(m: Mask, hems: readonly number[]): { x: number; w: number; h: number } {
  const on = [0, 1, 2].filter(i => m & (1 << i))
  if (!on.length) return { x: 0, w: GLASS.w, h: GLASS.h }
  const x = Math.max(...on.map(i => X0[i]))
  return { x, w: Math.min(...on.map(i => X1[i])) - x, h: Math.max(0, Math.min(GLASS.h, ...on.map(i => hems[i]))) }
}
export const clothSpan = (blind: number): [number, number] => [X0[blind], X1[blind]]

export const PASSENGER = { x: 440, y: 436 }
/** The twins' bunks. */
export const BUNK = { x: 436, y: { up: 246, down: 441 }, s: 0.56 }
export const GUEST_AT = { whole: { x: 270, y: 438, s: 1.1 }, up: { x: 278, y: 246, s: 0.8 }, down: { x: 278, y: 440, s: 0.8 } }
export const PROP_AT: Record<Half, { x: number; y: number }> = { up: { x: 148, y: 232 }, down: { x: 148, y: 436 } }

export interface Frame { x: number; y: number; s: number }
/** Where the window sits on the stage. */
export const windowFrame = (g: Game): Frame => g.pos({ x: 200, y: 100, s: 1 }, { x: 20, y: 180, s: 1.1 })
export const platformY = (g: Game): number => g.pos(652, 815)

/** Where the conductor and the luggage stand: x, y of the feet and size. A tall screen has more platform. */
export const LADY = (g: Game): [number, number, number] => { const more = Math.max(0, g.view.y + g.view.h - 1000); return g.pos([908, 692, 0.88], [590, 988 + more * 0.42, 0.79 + more * 0.0009]) }
export const BAGS = (g: Game): [number, number, number] => { const more = Math.max(0, g.view.y + g.view.h - 1000); return g.pos([88, 696, 1], [150, 984 + more * 0.42, 1.15 + more * 0.0013]) }
