/** The four parts a guest can come down on, in the order in which a guest who looks to the right and rolls to the right does. */
export const PARTS = ['feet', 'face', 'head', 'popo'] as const
export type Part = (typeof PARTS)[number]

/** One colour per part: on the body, for its print on the counter and for the halo of a wish. */
export const PART_COLOR: Record<Part, string> = { head: '#ffc23d', face: '#ff7fa5', popo: '#8e7cc3', feet: '#58b7a6' }
export const PART_DARK: Record<Part, string> = { head: '#d9940f', face: '#d94f7c', popo: '#6a58a3', feet: '#37907f' }

/** The same angle between -180 and 180. */
export const wrap = (deg: number): number => (((deg % 360) + 540) % 360) - 180
const mod4 = (n: number) => ((n % 4) + 4) % 4

/** How a guest rests at the ends of the counter: on which part, and looking right (1) or left (-1). */
export interface Pose { rest: Part; dir: 1 | -1 }

/** Turn of the body (degrees) at `u`, counted in spots from the left end. It follows from the place alone, so a part always meets the same spot. */
export const angleAt = (pose: Pose, u: number): number => 90 * (pose.dir * PARTS.indexOf(pose.rest) + u)
/** The part that comes down on spot `i` (0…4). */
export const partAt = (pose: Pose, i: number): Part => PARTS[mod4(PARTS.indexOf(pose.rest) + pose.dir * i)]
/** The spots on which a part comes down: one in between, or both ends for the part he rests on. */
export const spotsOf = (pose: Pose, part: Part): number[] => [0, 1, 2, 3, 4].filter(i => partAt(pose, i) === part)

/** Direction in which a part points on a standing guest who looks right. */
export const OUTWARD: Record<Part, { x: number; y: number; rot: number }> = {
  head: { x: 0, y: -1, rot: 0 }, face: { x: 1, y: 0, rot: 90 }, feet: { x: 0, y: 1, rot: 180 }, popo: { x: -1, y: 0, rot: -90 },
}
/** Direction in which a part of a guest standing at `u` points on the stage. */
export function pointsTo(pose: Pose, part: Part, u: number): { x: number; y: number } {
  const o = OUTWARD[part], a = (angleAt(pose, u) * Math.PI) / 180, x = o.x * pose.dir
  return { x: x * Math.cos(a) - o.y * Math.sin(a), y: x * Math.sin(a) + o.y * Math.cos(a) }
}
/** How far (degrees, 0…180) a part is from being exactly underneath when the body is turned by `angle`. */
export function awayFromDown(part: Part, dir: 1 | -1, angle: number): number {
  return Math.abs(wrap(angle - 90 * dir * PARTS.indexOf(part)))
}
