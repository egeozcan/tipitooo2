import { ALL, BLUE, RED, YELLOW, type Mask } from './light'
import { HIP_X, HIP_Y, SHOULDER_Y } from './passengers'

/** How a doll stands. Angles in degrees; for every limb positive means outwards. */
export interface Pose { y: number; rot: number; sx: number; sy: number; head: number; nod: number; armL: number; armR: number; legL: number; legR: number }
export const REST: Pose = { y: 0, rot: 0, sx: 1, sy: 1, head: 0, nod: 0, armL: 0, armR: 0, legL: 0, legR: 0 }
const KEYS = Object.keys(REST) as (keyof Pose)[]
const { sin, abs, max } = Math

/** Every light has its own way to stand in it. */
function posture(m: Mask, t: number): Partial<Pose> {
  switch (m) {
    case RED: { // hot feet
      const u = sin(t * 10)
      return { y: -abs(u) * 15, rot: u * 4, head: -u * 5, armL: 55 + u * 22, armR: 55 - u * 22, legL: max(0, u) * 26, legR: max(0, -u) * 26 }
    }
    case YELLOW: return { y: -20 + sin(t * 2.6) * 9, rot: sin(t * 1.7) * 5, armL: 72 + sin(t * 26) * 14, armR: 72 - sin(t * 26 + 0.4) * 14, legL: 6 + sin(t * 4) * 7, legR: 6 - sin(t * 4) * 7, head: sin(t * 1.7 + 1) * 4 }
    case BLUE: return { y: -18 + sin(t * 1.6) * 10, rot: sin(t * 1.1) * 6, armL: 60 + sin(t * 2.2) * 32, armR: 60 + sin(t * 2.2) * 32, legL: sin(t * 3.6) * 15, legR: -sin(t * 3.6) * 15, head: sin(t * 1.1 + 0.8) * 5 }
    case RED | YELLOW: return { sy: 0.955 + sin(t * 1.8) * 0.012, sx: 1.03, head: 9 + sin(t * 1.4) * 5, nod: 7, rot: sin(t * 0.9) * 3, armL: -6, armR: -4 }
    case YELLOW | BLUE: return { y: -14 + sin(t * 3.2) * 4, rot: sin(t * 1.6) * 8, armL: 28 + sin(t * 3.2) * 14, armR: 158 + sin(t * 1.6) * 6, legL: 10 + sin(t * 1.6) * 12, legR: 10 - sin(t * 1.6) * 12, head: -sin(t * 1.6) * 6 }
    case RED | BLUE: { // everybody dances
      const u = sin(t * 5.2), up = u > 0
      return { y: -abs(u) * 13, rot: sin(t * 2.6) * 5, armL: up ? 40 + u * 105 : 40, armR: up ? 40 : 40 - u * 105, legL: max(0, -u) * 20, legR: max(0, u) * 20, head: u * 7 }
    }
    case ALL: return { sy: 0.97 + sin(t * 1.5) * 0.022, sx: 1.01 - sin(t * 1.5) * 0.012, head: 13, nod: 8, armL: -5, armR: -5 }
    default: return { sy: 1 + sin(t * 2.4) * 0.013, head: sin(t * 1.2) * 2.5, armL: 4 + sin(t * 2.4) * 2, armR: 4 + sin(t * 2.4) * 2 }
  }
}

/** Glides from one posture to the next. All copies of a doll share it, so its body stays whole across every hem. */
export class Poser {
  private weight = new Map<Mask, number>([[0, 1]])
  /** Added by tricks and reactions. */
  readonly extra: Pose = { ...REST }
  readonly pose: Pose = { ...REST }
  constructor(private phase: number) {}

  update(dt: number, now: number, m: Mask): Pose {
    if (!this.weight.has(m)) this.weight.set(m, 0)
    const out = this.pose, t = now + this.phase
    for (const k of KEYS) out[k] = 0
    let sum = 0
    for (const [key, w] of this.weight) {
      const next = Math.max(0, Math.min(1, w + (key === m ? dt : -dt) * 5))
      if (!next && key !== m) { this.weight.delete(key); continue }
      this.weight.set(key, next); sum += next
      const p = posture(key, t)
      for (const k of KEYS) out[k] += (p[k] ?? REST[k]) * next
    }
    for (const k of KEYS) {
      out[k] /= sum || 1
      if (k === 'sx' || k === 'sy') out[k] *= this.extra[k]
      else out[k] += this.extra[k]
    }
    return out
  }
}

const f1 = (v: number) => v.toFixed(1)
/** The transforms of a doll's parts for a pose. */
export const partsOf = (p: Pose, shoulder: number) => ({
  legL: `rotate(${f1(p.legL)} ${-HIP_X} ${HIP_Y})`, legR: `rotate(${f1(-p.legR)} ${HIP_X} ${HIP_Y})`,
  armL: `rotate(${f1(p.armL)} ${-shoulder} ${SHOULDER_Y + 6})`, armR: `rotate(${f1(-p.armR)} ${shoulder} ${SHOULDER_Y + 6})`,
  head: `translate(0 ${f1(p.nod)}) rotate(${f1(p.head)} 0 ${SHOULDER_Y - 10})`,
})
