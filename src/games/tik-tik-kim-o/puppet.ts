import { C, el, setMarkup, type Game, type Sprite } from '../../kit'

/** Offsets from a joint's resting place. `r` in degrees. */
export interface Goal { x?: number; y?: number; r?: number; sx?: number; sy?: number }
export type Pose = Record<string, Goal>
export interface JointSpec {
  /** Resting place: in the puppet, or in the joint it hangs in (`in`). */
  at: readonly [number, number]
  in?: string
  /** Loose things (caps, buns, pans) lag behind and wobble longer. */
  soft?: boolean
}
type End = readonly [joint: string, x: number, y: number]
/** A rubber-hose arm or leg between two joints; with `rule`, a carpenter's folding rule of that many sections. */
export interface LimbSpec {
  from: End; to: End; w: number; color: string; bend: number
  /** Colour and share (0–1) of the sleeve, and an optional stripe on it. */
  sleeve?: readonly [string, number]; stripe?: string
  rule?: { parts: number; length: number }
}
export interface PuppetSpec {
  /** Drawing order counts. `<g data-j="name">` holds the art of a joint, `<g data-l="name"/>` is where a limb goes. */
  art: string
  joints: Record<string, JointSpec>
  limbs: Record<string, LimbSpec>
}

const KEYS = ['x', 'y', 'r', 'sx', 'sy'] as const
const REST = [0, 0, 0, 1, 1]
/** Below this a joint counts as still, per key of `KEYS`. */
const STILL = [0.05, 0.05, 0.05, 0.001, 0.001]
interface Joint { spec: JointSpec; el: Element; v: number[]; d: number[]; goal: number[]; k: number; c: number; moving: boolean }
interface Limb { spec: LimbSpec; paths: Element[]; pins: Element[]; shoulder: Element | null }

const f1 = (v: number) => v.toFixed(1)

/** A jointed paper puppet. Every joint hangs on a spring, so a new pose snaps in, overshoots and settles by itself. */
export class Puppet {
  readonly sprite: Sprite
  private joints = new Map<string, Joint>()
  private limbs: Limb[] = []
  private root: Element
  /** Whole-body hop and squash. */
  private hop = { y: 0, vy: 0, s: 0, vs: 0 }
  private stop: () => void

  constructor(g: Game, parent: Sprite, private spec: PuppetSpec) {
    this.sprite = g.add(`<g data-root="">${spec.art}</g>`, { parent, inert: true })
    this.root = this.sprite.$('[data-root]')!
    for (const [name, s] of Object.entries(spec.joints)) {
      const e = this.sprite.$(`[data-j="${name}"]`)!
      this.joints.set(name, { spec: s, el: e, v: [...REST], d: [0, 0, 0, 0, 0], goal: [...REST], k: s.soft ? 190 : 560, c: s.soft ? 9 : 25, moving: true })
    }
    for (const [name, s] of Object.entries(spec.limbs)) this.limbs.push(this.limb(this.sprite.$(`[data-l="${name}"]`)!, s))
    this.step(0.001)
    this.stop = g.tick(dt => { if (!this.sprite.removed) this.step(dt) })
  }
  private limb(host: Element, s: LimbSpec): Limb {
    const path = (stroke: string, w: number, extra: Record<string, string | number> = {}) =>
      el('path', { fill: 'none', stroke, 'stroke-width': w, 'stroke-linecap': s.rule ? 'butt' : 'round', 'stroke-linejoin': 'round', ...extra }, host)
    const paths: Element[] = [path(C.ink, s.w, { opacity: 0.16, transform: 'translate(2 5)' }), path(s.color, s.w)]
    if (s.sleeve) {
      const part = { pathLength: 100, 'stroke-dasharray': `${s.sleeve[1] * 100} 200` }
      paths.push(path(s.sleeve[0], s.w + 7, { ...part, 'stroke-linecap': 'butt' }))
      if (s.stripe) paths.push(path(s.stripe, 6, { ...part, 'stroke-linecap': 'butt' }))
    }
    const shoulder = s.sleeve ? el('circle', { r: (s.w + 7) / 2, fill: s.sleeve[0] }) : null
    if (shoulder) host.insertBefore(shoulder, paths[2])
    if (s.rule) paths.push(path('#8a5a1e', s.w * 0.5, { 'stroke-dasharray': '3 11', opacity: 0.75, transform: `translate(${s.w * 0.24} 0)` }))
    const pins = Array.from({ length: s.rule?.parts ?? 0 }, () => {
      const pin = el('g', {}, host)
      el('circle', { r: s.w * 0.6, fill: s.color }, pin); el('circle', { r: s.w * 0.25, fill: '#8a5a1e' }, pin)
      return pin
    })
    return { spec: s, paths, pins, shoulder }
  }

  private step(dt: number): void {
    let any = false
    for (const j of this.joints.values()) {
      if (!j.moving) continue
      any = true
      const n = Math.max(1, Math.ceil(dt / 0.017)), h = dt / n
      let still = true
      for (let i = 0; i < 5; i++) {
        for (let s = 0; s < n; s++) {
          j.d[i] += ((j.goal[i] - j.v[i]) * j.k - j.d[i] * j.c) * h
          j.v[i] += j.d[i] * h
        }
        if (Math.abs(j.goal[i] - j.v[i]) > STILL[i] || Math.abs(j.d[i]) > STILL[i] * 20) still = false
      }
      if (still) { j.v = [...j.goal]; j.d = [0, 0, 0, 0, 0]; j.moving = false }
      const [x, y, r, sx, sy] = j.v, [ax, ay] = j.spec.at
      j.el.setAttribute('transform', `translate(${f1(ax + x)} ${f1(ay + y)}) rotate(${f1(r)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)})`)
    }
    if (any) for (const l of this.limbs) this.bendLimb(l)
    this.fall(dt)
  }
  private fall(dt: number): void {
    const h = this.hop
    if (!h.y && !h.vy && Math.abs(h.s) < 0.002 && Math.abs(h.vs) < 0.02) return
    if (h.y < 0 || h.vy < 0) {
      h.vy += 3000 * dt; h.y += h.vy * dt
      if (h.y >= 0) { h.vs += Math.min(4, h.vy / 170); h.y = 0; h.vy = 0 }
    }
    h.vs += (-h.s * 420 - h.vs * 17) * dt; h.s += h.vs * dt
    if (!h.y && Math.abs(h.s) < 0.002 && Math.abs(h.vs) < 0.02) h.s = h.vs = 0
    this.root.setAttribute('transform', `translate(0 ${f1(h.y)}) scale(${(1 + h.s * 0.7).toFixed(3)} ${(1 - h.s).toFixed(3)})`)
  }
  /** A point of a joint, in puppet units. */
  private point([name, x, y]: End): [number, number] {
    for (let j = this.joints.get(name); j; j = j.spec.in ? this.joints.get(j.spec.in) : undefined) {
      const [tx, ty, r, sx, sy] = j.v, a = (r * Math.PI) / 180, lx = x * sx, ly = y * sy
      x = j.spec.at[0] + tx + lx * Math.cos(a) - ly * Math.sin(a)
      y = j.spec.at[1] + ty + lx * Math.sin(a) + ly * Math.cos(a)
    }
    return [x, y]
  }
  private bendLimb(l: Limb): void {
    const [ax, ay] = this.point(l.spec.from), [bx, by] = this.point(l.spec.to)
    const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len
    let d: string
    if (l.spec.rule) {
      const { parts, length } = l.spec.rule, run = len / parts
      const out = (Math.sqrt(Math.max(0, length ** 2 - run ** 2)) / 2) * Math.sign(l.spec.bend)
      const pts: [number, number][] = [[ax, ay]]
      for (let i = 1; i < parts; i++) {
        const t = i / parts, side = i % 2 ? out : -out
        pts.push([ax + dx * t + nx * side, ay + dy * t + ny * side])
      }
      pts.push([bx, by])
      d = 'M' + pts.map(p => `${f1(p[0])} ${f1(p[1])}`).join('L')
      l.pins.forEach((pin, i) => pin.setAttribute('transform', `translate(${f1(pts[i][0])} ${f1(pts[i][1])})`))
    } else {
      d = `M${f1(ax)} ${f1(ay)}Q${f1((ax + bx) / 2 + nx * l.spec.bend)} ${f1((ay + by) / 2 + ny * l.spec.bend)} ${f1(bx)} ${f1(by)}`
    }
    for (const p of l.paths) p.setAttribute('d', d)
    l.shoulder?.setAttribute('transform', `translate(${f1(ax)} ${f1(ay)})`)
  }

  /** Snap into a pose. Joints that are not mentioned go back to rest; `amp` exaggerates it. */
  pose(p: Pose, amp = 1): void {
    for (const [name, j] of this.joints) {
      const goal = p[name] ?? {}
      KEYS.forEach((k, i) => { j.goal[i] = REST[i] + ((goal[k] ?? REST[i]) - REST[i]) * amp })
      j.moving = true
    }
  }
  /** Push one joint: speed in units (or degrees) per second. It swings back. */
  kick(name: string, speed: Goal): void {
    const j = this.joints.get(name)
    if (!j) return
    KEYS.forEach((k, i) => { j.d[i] += speed[k] ?? 0 })
    j.moving = true
  }
  /** Leave the ground; lands with a squash. */
  jump(height = 40): void { if (this.hop.y > -4) this.hop.vy = -Math.sqrt(2 * 3000 * height) }
  /** Flatten and spring back. */
  squash(amount = 0.12): void { this.hop.vs += amount * 34 }
  /** Replace the art of a part, e.g. a face or a pile of foam. */
  draw(part: string, markup: string): void {
    this.sprite.art.querySelectorAll(`[data-part="${part}"]`).forEach(e => setMarkup(e, markup))
  }
  remove(): void { this.stop(); this.sprite.remove() }
}
