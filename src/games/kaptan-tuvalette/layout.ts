import type { Pt, Rect } from '../../kit'
import { type Place, type RoomId } from './deck'

/** Everything about where things are, per orientation, in ship units: the same as stage units while the camera is at rest. */
export interface Lay {
  portrait: boolean
  room: { w: number; h: number }
  at: Record<RoomId, Pt>
  /** The roof deck, on which the loo, the wheelhouse and the captain stand. */
  deck: number
  loo: Rect; door: Rect; window: Rect; wheelhouse: Rect; funnel: Rect
  /** Four frames, side by side. In landscape on a phone the progress beads reach down to y = 46. */
  frame: { x: number; y: number; w: number; h: number; step: number }
  /** Middle of the pipe, from B3's outer wall to the loo. */
  pipe: readonly Pt[]
  /** Outline of the white superstructure. */
  hull: Rect
  sea: number
  /** The ship turns and jumps about this point. */
  pivot: Pt
  /** Camera for the close-up: ship point (x, y) appears at (x·s + dx, y·s + dy). */
  close: { s: number; dx: number; dy: number }
  /** Where the captain stands for his show, and how big he is then in ship units (1 = 250 high). */
  stand: Pt; size: number
}
export const FLOOR = 11
export const PIPE_W = 44

const LANDSCAPE: Lay = {
  portrait: false,
  room: { w: 286, h: 200 },
  at: { A1: { x: 192, y: 305 }, A2: { x: 484, y: 305 }, A3: { x: 776, y: 305 }, B1: { x: 192, y: 515 }, B2: { x: 484, y: 515 }, B3: { x: 776, y: 515 } },
  deck: 198,
  loo: { x: 156, y: 20, w: 222, h: 175 }, door: { x: 157, y: 56, w: 70, h: 140 }, window: { x: 268, y: 42, w: 104, h: 122 },
  wheelhouse: { x: 396, y: 25, w: 260, h: 172 }, frame: { x: 403, y: 52, w: 58, h: 98, step: 63 }, funnel: { x: 690, y: 35, w: 116, h: 162 },
  pipe: [{ x: 919, y: 545 }, { x: 955, y: 545 }, { x: 955, y: 176 }, { x: 378, y: 176 }],
  hull: { x: 36, y: 196, w: 896, h: 436 }, sea: 632, pivot: { x: 484, y: 600 },
  close: { s: 2, dx: -312, dy: 195 }, stand: { x: 330, y: 199 }, size: 0.5,
}
const PORTRAIT: Lay = {
  portrait: true,
  room: { w: 300, h: 214 },
  at: { A1: { x: 176, y: 369 }, A2: { x: 176, y: 593 }, A3: { x: 176, y: 817 }, B1: { x: 482, y: 369 }, B2: { x: 482, y: 593 }, B3: { x: 482, y: 817 } },
  deck: 255,
  loo: { x: 142, y: 75, w: 200, h: 177 }, door: { x: 143, y: 112, w: 66, h: 141 }, window: { x: 238, y: 98, w: 98, h: 122 },
  wheelhouse: { x: 350, y: 75, w: 180, h: 178 }, frame: { x: 354, y: 84, w: 41, h: 120, step: 43.4 }, funnel: { x: 535, y: 130, w: 110, h: 124 },
  pipe: [{ x: 632, y: 850 }, { x: 662, y: 850 }, { x: 662, y: 232 }, { x: 342, y: 232 }],
  hull: { x: 14, y: 253, w: 630, h: 682 }, sea: 934, pivot: { x: 329, y: 900 },
  close: { s: 1.7, dx: -221, dy: 416 }, stand: { x: 288, y: 256 }, size: 0.588,
}
export const layout = (portrait: boolean): Lay => (portrait ? PORTRAIT : LANDSCAPE)

export type Dir = 'left' | 'right' | 'up' | 'down'
export const ARROW: Record<Dir, Pt> = { left: { x: -1, y: 0 }, right: { x: 1, y: 0 }, up: { x: 0, y: -1 }, down: { x: 0, y: 1 } }
/** Which way one leaves `from` to get to `to`. */
export function dirOf(l: Lay, from: RoomId, to: Place): Dir {
  if (to === 'loo') return from === 'A1' ? 'up' : 'right'
  const a = l.at[from], b = l.at[to]
  return Math.abs(b.x - a.x) > 10 ? (b.x > a.x ? 'right' : 'left') : b.y > a.y ? 'down' : 'up'
}
export const floorOf = (l: Lay, r: RoomId): number => l.at[r].y + l.room.h / 2 - FLOOR
export const roomRect = (l: Lay, r: RoomId): Rect => ({ x: l.at[r].x - l.room.w / 2, y: l.at[r].y - l.room.h / 2, w: l.room.w, h: l.room.h })
export const inside = (p: Pt, r: Rect, by = 0): boolean => p.x >= r.x - by && p.x <= r.x + r.w + by && p.y >= r.y - by && p.y <= r.y + r.h + by

/** How far `p` is from the middle of the pipe, and how far along the pipe that is, counted from its mouth. */
export function nearPipe(l: Lay, p: Pt): { far: number; along: number } {
  let best = { far: Infinity, along: 0 }, before = 0
  for (const [i, b] of l.pipe.slice(1).entries()) {
    const a = l.pipe[i], dx = b.x - a.x, dy = b.y - a.y, long = Math.hypot(dx, dy)
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / long ** 2)), far = Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t)
    if (far < best.far) best = { far, along: before + long * t }
    before += long
  }
  return best
}
/** The point of the pipe that lies so far from its mouth. */
export function alongPipe(l: Lay, along: number): Pt {
  for (const [i, b] of l.pipe.slice(1).entries()) {
    const a = l.pipe[i], long = Math.hypot(b.x - a.x, b.y - a.y), t = Math.min(1, along / long)
    if (t < 1 || i === l.pipe.length - 2) return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
    along -= long
  }
  return l.pipe[0]
}
/** Middle of the trumpet's rim at the lower end of the pipe. */
export const pipeMouth = (l: Lay): Pt => ({ x: l.at.B3.x + l.room.w / 2 - 38, y: l.pipe[0].y })

/** Where a finger finds the exit from `from` to `to`, and where a guide points. */
export function exitSpot(l: Lay, from: RoomId, to: Place): Rect {
  const c = l.at[from], { w, h } = l.room, fl = floorOf(l, from)
  if (to === 'loo' && from === 'B3') return { x: c.x + w / 2 - 34, y: fl - 130, w: 120, h: 140 }
  switch (dirOf(l, from, to)) {
    case 'left': return { x: c.x - w / 2 - 45, y: fl - 155, w: 90, h: 165 }
    case 'right': return { x: c.x + w / 2 - 45, y: fl - 155, w: 90, h: 165 }
    case 'up': return { x: c.x - 62, y: c.y - h / 2 - 20, w: 124, h: 90 }
    case 'down': return { x: c.x - 75, y: fl - 8, w: 150, h: 50 }
  }
}
