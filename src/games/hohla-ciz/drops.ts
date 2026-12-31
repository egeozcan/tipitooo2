import type { Game, Pt } from '../../kit'
import { GH, GW, type Glass } from './glass'
import { circle, oval, paint, path } from './shapes'

/** Water that has gathered under a rubbing finger: it swells, wriggles down and draws a line of its own. */
interface Drop { x: number; y: number; t: number; to: number; r: number; phase: number; side: number }
interface Bead { x: number; y: number; r: number; v: number; rest: number }
const WIDTH = 26

export class Drops {
  private list: Drop[] = []
  private rain: Bead[]
  private last = -9
  onDrip: (split: boolean) => void = () => {}
  constructor(private g: Game, private glass: Glass) {
    this.rain = Array.from({ length: 11 }, () => ({ x: g.rnd.float(20, GW - 20), y: g.rnd.float(10, GH), r: g.rnd.float(4, 7), v: 0, rest: g.rnd.float(0, 9) }))
  }
  get any(): boolean { return this.list.length > 0 }
  /** One drop every second and a half at most. */
  add(p: Pt): boolean {
    if (this.g.clock.now - this.last < 1.5 || p.y > GH - 60) return false
    this.last = this.g.clock.now
    this.list.push({ x: p.x, y: p.y, t: 0, to: Math.min(GH + 30, p.y + this.g.rnd.float(90, 260)), r: 19, phase: this.g.rnd.float(0, 6), side: 0 })
    return true
  }
  /** A touch on a moving drop makes two of it. */
  split(p: Pt): boolean {
    const d = this.list.find(d => d.t > 0.5 && !d.side && Math.hypot(d.x - p.x, d.y - p.y) < 62)
    if (!d) return false
    const to = Math.min(GH + 30, d.y + this.g.rnd.float(100, 200))
    d.side = -1; d.to = to; d.r = 15
    this.list.push({ ...d, side: 1, to: to + this.g.rnd.float(-50, 50), phase: d.phase + 2 })
    this.onDrip(true)
    return true
  }
  clear(): void { this.list = [] }
  tick(dt: number): void {
    for (const d of this.list) {
      const before = d.t
      d.t += dt
      if (d.t < 0.5) continue
      if (before < 0.5) this.onDrip(false)
      // It hesitates and runs on, as drops do.
      const v = 150 + Math.sin(d.t * 5 + d.phase) * 95, from = { x: d.x, y: d.y }
      d.y += v * dt
      d.x += (Math.sin(d.t * 6 + d.phase) * 46 + d.side * 70 * Math.max(0, 1.6 - (d.t % 9))) * dt
      this.glass.line(from, d, WIDTH)
    }
    this.list = this.list.filter(d => d.y < d.to)
    for (const b of this.rain) {
      if ((b.rest -= dt) > 0) continue
      b.y += (60 + b.r * 9) * dt
      if (this.g.rnd.chance(dt * 1.2)) b.rest = this.g.rnd.float(1, 6)
      if (b.y > GH + 10) { b.y = -10; b.x = this.g.rnd.float(20, GW - 20) }
    }
  }
  paint(c: CanvasRenderingContext2D): void {
    for (const b of this.rain) paint(c, [oval(b.x, b.y, b.r * 0.8, b.r, '#E9F3F8', { alpha: 0.5 }), circle(b.x - b.r * 0.25, b.y - b.r * 0.35, b.r * 0.28, '#FFFFFF', { alpha: 0.8 })])
    for (const d of this.list) {
      const k = Math.min(1, d.t / 0.5), r = d.r * (0.3 + 0.7 * k)
      paint(c, [path(`M${d.x} ${d.y - r * 1.9}C${d.x + r * 0.5} ${d.y - r} ${d.x + r} ${d.y - r * 0.4} ${d.x + r} ${d.y + r * 0.2}A${r} ${r} 0 0 1 ${d.x - r} ${d.y + r * 0.2}C${d.x - r} ${d.y - r * 0.4} ${d.x - r * 0.5} ${d.y - r} ${d.x} ${d.y - r * 1.9}Z`, '#BFE9F7', { alpha: 0.92 }), oval(d.x - r * 0.35, d.y - r * 0.1, r * 0.24, r * 0.38, '#FFFFFF')])
    }
  }
}
