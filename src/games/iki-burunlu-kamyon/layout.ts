import type { Game } from '../../kit'
import { LEN } from './vehicles'

const LAND = {
  S: 1, ox: 80, gy: 560, door: { x0: 170, x1: 830, y0: 80, y1: 450 }, stuck: 325, yard: 440,
  customer: { x: 590, y: 148 }, drum: { x: 760, y: 148 }, cats: [330, 670], cat: 500, catY: 150,
  chalk: [565, 610], car: { s: 1, y: 595 }, post: [275, 590], crank: 265, grip: 625, band: [320, 695],
  bell: { x: 930, y: 640, s: 1, r: 62 }, tyres: { x: 72, y: 640 }, hang: { x: 84, y: 215 }, usta: { x: 890, y: 520 },
  parade: [180, 500, 820].flatMap(x => [{ x, y: 276 }, { x, y: 452 }]), handle: { x: 500, y: 130 },
}
const PORT: typeof LAND = {
  S: 0.75, ox: 35, gy: 690, door: { x0: 120, x1: 580, y0: 150, y1: 610 }, stuck: 512, yard: 600,
  customer: { x: 230, y: 322 }, drum: { x: 470, y: 322 }, cats: [230, 470], cat: 350, catY: 330,
  chalk: [695, 735], car: { s: 0.754, y: 722 }, post: [480, 725], crank: 445, grip: 770, band: [500, 845],
  bell: { x: 590, y: 905, s: 1.2, r: 72 }, tyres: { x: 90, y: 905 }, hang: { x: 84, y: 235 }, usta: { x: 642, y: 640 },
  parade: [300, 480, 660].flatMap(y => [{ x: 185, y }, { x: 515, y }]), handle: { x: 350, y: 130 },
}
/** Where everything stands, for the way the tablet is held right now. Never stored: always asked for. */
export type Layout = typeof LAND
export const layout = (g: Game): Layout => (g.portrait ? PORT : LAND)
/** Stage x of the fold for a length k. */
export const foldX = (L: Layout, k: number): number => L.ox + k * LEN * L.S
export const midDoor = (L: Layout): number => (L.door.x0 + L.door.x1) / 2

export interface Place { x: number; y: number; scale: number }
/** Where something between workshop floor and yard belongs after the screen has turned. */
export const turned = (from: Layout, to: Layout) => (p: Place): Place => {
  const f = to.S / from.S, u = Math.min(1, Math.max(0, (p.y - from.yard) / (from.gy - from.yard)))
  const inYard = { x: midDoor(to) + (p.x - midDoor(from)) * f, y: to.yard + (p.y - from.yard) * f }, inside = { x: to.ox + (p.x - from.ox) * f, y: to.gy + (p.y - from.gy) * f }
  return { x: inYard.x + (inside.x - inYard.x) * u, y: inYard.y + (inside.y - inYard.y) * u, scale: p.scale * f }
}
