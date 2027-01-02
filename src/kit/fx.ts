import type { Clock } from './clock'
import { C } from './color'
import type { Rect } from './types'

export type Shape = 'paper' | 'dot' | 'star' | 'heart' | 'drop' | 'bubble' | 'leaf' | 'note'
export interface BurstOpts {
  n?: number
  colors?: readonly string[]
  shape?: Shape | readonly Shape[]
  /** Start speed in units per second. */
  power?: number
  /** Units per second². Negative floats up. */
  gravity?: number
  /** Seconds. */
  life?: number
  size?: number
  /** Direction in degrees (0 = right, -90 = up) and spread around it. Default: all round. */
  angle?: number; spread?: number
}
interface P { x: number; y: number; vx: number; vy: number; r: number; vr: number; s: number; t: number; life: number; g: number; c: string; k: Shape; wob: number }
export const PARTY = [C.tomato, C.marigold, C.lemon, C.grass, C.sky, C.grape, C.pink]

/** Particles on one canvas above everything. Never takes touches. */
export class Fx {
  readonly el = document.createElement('canvas')
  private c = this.el.getContext('2d')!
  private ps: P[] = []
  private rings: { x: number; y: number; t: number; life: number; r: number; c: string }[] = []
  private view: Rect = { x: 0, y: 0, w: 1, h: 1 }
  private k = 1
  private dirty = false

  constructor(clock: Clock) {
    this.el.className = 'layer fx'
    clock.tick(dt => this.frame(dt))
  }
  resize(view: Rect, pxW: number, pxH: number): void {
    const dpr = Math.min(1.5, devicePixelRatio || 1)
    this.view = view
    this.el.width = Math.round(pxW * dpr); this.el.height = Math.round(pxH * dpr)
    this.k = this.el.width / view.w
  }
  burst(x: number, y: number, o: BurstOpts = {}): void {
    const n = Math.min(o.n ?? 14, 220 - this.ps.length), colors = o.colors ?? PARTY
    const shapes = typeof o.shape === 'string' ? [o.shape] : o.shape ?? ['paper']
    for (let i = 0; i < n; i++) {
      const a = o.angle == null ? Math.random() * Math.PI * 2 : ((o.angle + (Math.random() - 0.5) * (o.spread ?? 60)) * Math.PI) / 180
      const v = (o.power ?? 420) * (0.45 + Math.random() * 0.75)
      this.ps.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6.3, vr: (Math.random() - 0.5) * 10,
        s: (o.size ?? 16) * (0.65 + Math.random() * 0.7), t: 0, life: (o.life ?? 0.9) * (0.7 + Math.random() * 0.6),
        g: o.gravity ?? 700, c: colors[i % colors.length], k: shapes[i % shapes.length], wob: Math.random() * 6,
      })
    }
  }
  /** Confetti raining over the whole screen. */
  confetti(n = 110): void {
    for (let i = 0; i < n; i++) {
      this.ps.push({
        x: this.view.x + Math.random() * this.view.w, y: this.view.y - 30 - Math.random() * this.view.h * 0.5,
        vx: (Math.random() - 0.5) * 80, vy: 160 + Math.random() * 160, r: Math.random() * 6, vr: (Math.random() - 0.5) * 8,
        s: 16 + Math.random() * 14, t: 0, life: 4 + Math.random() * 1.6, g: 40, c: PARTY[i % PARTY.length], k: i % 5 ? 'paper' : 'star', wob: Math.random() * 6,
      })
    }
  }
  ring(x: number, y: number, r = 70, color: string = C.snow, life = 0.4): void {
    if (this.rings.length < 24) this.rings.push({ x, y, r, c: color, t: 0, life })
  }
  private frame(dt: number): void {
    if (!this.ps.length && !this.rings.length && !this.dirty) return
    const c = this.c
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.clearRect(0, 0, this.el.width, this.el.height)
    c.setTransform(this.k, 0, 0, this.k, -this.view.x * this.k, -this.view.y * this.k)
    this.dirty = this.ps.length + this.rings.length > 0
    for (const r of this.rings) {
      r.t += dt / r.life
      if (r.t >= 1) continue
      c.globalAlpha = (1 - r.t) * 0.7; c.strokeStyle = r.c; c.lineWidth = 9 * (1 - r.t) + 1
      c.beginPath(); c.arc(r.x, r.y, r.r * (0.35 + 0.65 * (1 - (1 - r.t) ** 3)), 0, 7); c.stroke()
    }
    this.rings = this.rings.filter(r => r.t < 1)
    for (const p of this.ps) {
      p.t += dt
      const drag = Math.exp(-1.6 * dt)
      p.vx *= drag; p.vy = p.vy * drag + p.g * dt
      p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt
      const left = 1 - p.t / p.life
      if (left <= 0) continue
      c.globalAlpha = Math.min(1, left * 3)
      c.save(); c.translate(p.x, p.y); c.rotate(p.k === 'drop' || p.k === 'bubble' || p.k === 'note' ? 0 : p.r)
      this.shape(p, left)
      c.restore()
    }
    this.ps = this.ps.filter(p => p.t < p.life)
    c.globalAlpha = 1
  }
  private shape(p: P, left: number): void {
    const c = this.c, s = p.s
    c.fillStyle = p.c; c.beginPath()
    switch (p.k) {
      case 'paper': c.scale(1, Math.cos(p.t * 7 + p.wob)); c.rect(-s / 2, -s * 0.32, s, s * 0.64); break
      case 'dot': c.arc(0, 0, (s / 2) * Math.min(1, left * 2), 0, 7); break
      case 'star': for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, r = i % 2 ? s * 0.32 : s * 0.7; c.lineTo(Math.cos(a) * r, Math.sin(a) * r) } c.closePath(); break
      case 'heart': c.moveTo(0, s * 0.5); c.bezierCurveTo(-s, -s * 0.1, -s * 0.5, -s * 0.8, 0, -s * 0.25); c.bezierCurveTo(s * 0.5, -s * 0.8, s, -s * 0.1, 0, s * 0.5); break
      case 'drop': c.moveTo(0, -s * 0.7); c.quadraticCurveTo(s * 0.6, s * 0.2, 0, s * 0.5); c.quadraticCurveTo(-s * 0.6, s * 0.2, 0, -s * 0.7); break
      case 'leaf': c.moveTo(-s * 0.7, 0); c.quadraticCurveTo(0, -s * 0.6, s * 0.7, 0); c.quadraticCurveTo(0, s * 0.6, -s * 0.7, 0); break
      case 'bubble': c.arc(0, 0, s / 2, 0, 7); c.strokeStyle = p.c; c.lineWidth = s * 0.12; c.stroke(); c.globalAlpha *= 0.25; break
      case 'note': c.ellipse(0, s * 0.4, s * 0.3, s * 0.22, -0.4, 0, 7); c.rect(s * 0.2, -s * 0.6, s * 0.09, s); break
    }
    c.fill()
  }
}
