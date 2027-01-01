import { el, type Sprite } from '../../kit'

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** Small steps keep stiff springs calm on slow screens. */
export function steps(dt: number, fn: (dt: number) => void): void {
  const n = Math.max(1, Math.ceil(dt * 90))
  for (let i = 0; i < n; i++) fn(dt / n)
}
/** A value on a spring. */
export class Spring {
  v = 0
  constructor(public x: number, private k: number, private c: number) {}
  to(goal: number, dt: number): number {
    steps(dt, h => { this.v += ((goal - this.x) * this.k - this.v * this.c) * h; this.x += this.v * h })
    return this.x
  }
}

/** Lets the eyes of a house face wander: they get a group of their own, because their blinking needs the transform. */
export class Gaze {
  private g: SVGGElement | null = null
  private x = 0; private y = 0
  constructor(private sprite: Sprite, private reach = 4) { this.find() }
  /** Call after the face was redrawn. */
  find(): void {
    const eyes = this.sprite.$('.eyes')
    if (!eyes) { this.g = null; return }
    this.g = el('g')
    eyes.replaceWith(this.g); this.g.append(eyes)
    this.apply()
  }
  /** Each −1…1. */
  look(x: number, y: number, dt: number): void {
    const k = 1 - Math.exp(-dt * 12), nx = lerp(this.x, clamp(x, -1, 1), k), ny = lerp(this.y, clamp(y, -1, 1), k)
    if (Math.abs(nx - this.x) + Math.abs(ny - this.y) < 0.004) return
    this.x = nx; this.y = ny; this.apply()
  }
  private apply(): void { this.g?.setAttribute('transform', `translate(${(this.x * this.reach).toFixed(1)} ${(this.y * this.reach).toFixed(1)})`) }
}
