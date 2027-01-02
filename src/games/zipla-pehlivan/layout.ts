import type { Pt, Rect } from '../../kit'

/** Everything that depends on how the screen is held. Centres, in stage units. */
export interface Layout {
  portrait: boolean
  hub: Pt; R: number
  /** Resting places of the three buckets. */
  seatX: readonly [number, number, number]
  /** Riders and buckets are drawn for the tablet and shrink a little in portrait. */
  size: number
  /**
   * Lower rims of the two kinds of bells. They follow the heads below them, so no seat is harder than another. Both keep their bulbs
   * out from behind the progress beads (top middle) and the speech bubble (top right): the bulb is what a child plays for.
   */
  low: readonly [number, number, number]
  high: readonly [number, number, number]
  /** The rolling pin, on the side where the lumps come out. Mirrored when the wheel runs backwards. */
  pinAngle: number
  paddle: Pt & { rot: number }
  saziye: Pt & { scale: number }
  hook: Pt
  organ: Pt & { scale: number }
  /** Finger travel → height of the dough. */
  pull: number
  /** Rim of a bucket that stands on the boards in front of the wheel's place. */
  boards: number
}
const LAND: Layout = {
  portrait: false, hub: { x: 500, y: 840 }, R: 320, seatX: [310, 500, 690], size: 1,
  low: [238, 178, 238], high: [172, 117, 172], pinAngle: 58,
  paddle: { x: 90, y: 200, rot: 90 }, saziye: { x: 90, y: 335, scale: 1 }, hook: { x: 90, y: 490 }, organ: { x: 905, y: 470, scale: 1 }, pull: 0.6, boards: 592,
}
const PORT: Layout = {
  portrait: true, hub: { x: 350, y: 870 }, R: 260, seatX: [185, 350, 515], size: 0.94,
  low: [270, 240, 270], high: [180, 170, 180], pinAngle: 50,
  paddle: { x: 405, y: 905, rot: 0 }, saziye: { x: 95, y: 870, scale: 1.3 }, hook: { x: 245, y: 870 }, organ: { x: 595, y: 870, scale: 0.78 }, pull: 0.7, boards: 640,
}
export const layoutFor = (portrait: boolean): Layout => (portrait ? PORT : LAND)
/** Tall phones and 4:3 tablets have room above the stage: the bells may hang a little higher there. */
export function tall(l: Layout, view: Rect): Layout {
  const up = Math.max(0, l.portrait ? Math.min(70, -view.y * 0.42) : Math.min(40, -view.y))
  const lift = ([a, b, c]: Layout['low']): Layout['low'] => [a - up, b - up, c - up]
  return up ? { ...l, low: lift(l.low), high: lift(l.high) } : l
}
/** How far above the rim of a low bell a good toss carries a head: it takes the bell along for a moment. */
export const KNOCK = 66

/** Height of a bucket, and of the spring below it. */
export const BUCKET = 80, SPRING = 24
/** In portrait a striped counter covers the wheel from here down. */
export const COUNTER = 730

const DEG = Math.PI / 180
/** Angles on the wheel are in degrees, 0 at the top, growing clockwise. */
export const onWheel = (l: Layout, deg: number, r = l.R): Pt => ({ x: l.hub.x + Math.sin(deg * DEG) * r, y: l.hub.y - Math.cos(deg * DEG) * r })
export const angleOf = (l: Layout, p: Pt): number => Math.atan2(p.x - l.hub.x, l.hub.y - p.y) / DEG
export const radiusOf = (l: Layout, p: Pt): number => Math.hypot(p.x - l.hub.x, p.y - l.hub.y)
/** The shortest way from one angle to another, −180…180. */
export const turnTo = (from: number, to: number): number => ((((to - from) % 360) + 540) % 360) - 180

/** Where a lump of height `d` has to be for its top to be right below this bucket. Riders go straight up, so high lumps get there nearer to the middle. */
export const seatAngle = (l: Layout, seat: number, d = 0): number => Math.asin((l.seatX[seat] - l.hub.x) / (l.R + Math.max(0, d))) / DEG
/** Where the rim of a bucket is while the dough below it is smooth. */
export const seatY = (l: Layout, seat: number): number => l.hub.y - Math.sqrt(l.R ** 2 - (l.seatX[seat] - l.hub.x) ** 2) - SPRING - BUCKET * l.size
