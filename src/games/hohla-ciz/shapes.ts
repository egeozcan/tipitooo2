import { mix } from '../../kit'
import { INK } from './palette'

/**
 * Everything seen through the glass is a list of flat shapes. A list can be painted on a canvas (the live
 * window, photos and postcards) or written as SVG markup (tile and sticker), so nothing is drawn twice.
 */
export interface Shape {
  d: string
  fill?: string
  stroke?: string
  /** Stroke width. */
  w?: number
  alpha?: number
  dx?: number; dy?: number
  path?: Path2D
}
type Fix = Partial<Pick<Shape, 'alpha' | 'dx' | 'dy'>>

const n = (v: number) => +v.toFixed(1)
export const path = (d: string, fill: string, o: Fix = {}): Shape => ({ d, fill, ...o })
export const line = (d: string, stroke: string, w = 10, o: Fix = {}): Shape => ({ d, stroke, w, ...o })
export const oval = (x: number, y: number, rx: number, ry: number, fill: string, o: Fix = {}): Shape =>
  ({ d: `M${n(x - rx)} ${n(y)}a${n(rx)} ${n(ry)} 0 1 0 ${n(2 * rx)} 0a${n(rx)} ${n(ry)} 0 1 0 ${n(-2 * rx)} 0Z`, fill, ...o })
export const circle = (x: number, y: number, r: number, fill: string, o: Fix = {}): Shape => oval(x, y, r, r, fill, o)
export const ring = (x: number, y: number, r: number, stroke: string, w: number, o: Fix = {}): Shape => ({ ...circle(x, y, r, stroke, o), fill: undefined, stroke, w })
export const rect = (x: number, y: number, w: number, h: number, r: number, fill: string, o: Fix = {}): Shape =>
  ({ d: r <= 0 ? `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}Z` : `M${n(x + r)} ${n(y)}h${n(w - 2 * r)}q${r} 0 ${r} ${r}v${n(h - 2 * r)}q0 ${r} ${-r} ${r}h${n(2 * r - w)}q${-r} 0 ${-r} ${-r}v${n(2 * r - h)}q0 ${-r} ${r} ${-r}Z`, fill, ...o })
/** The shape with its paper shadow below it. */
export const cast = (s: Shape, depth = 8): Shape[] =>
  [{ ...s, fill: s.fill && INK, stroke: s.stroke && INK, alpha: 0.18, dx: (s.dx ?? 0) + depth * 0.35, dy: (s.dy ?? 0) + depth }, s]

/** The same picture, pushed towards one colour: things seen through fog. */
export const tint = (list: readonly Shape[], colour: string, t: number): Shape[] =>
  list.map(s => ({ ...s, path: undefined, fill: s.fill && mix(s.fill, colour, t), stroke: s.stroke && mix(s.stroke, colour, t) }))
/** Only the outline of the whole, in one colour. */
export const flat = (list: readonly Shape[], colour: string): Shape[] =>
  list.map(s => ({ ...s, path: undefined, alpha: 1, fill: s.fill && colour, stroke: s.stroke && colour }))

export function paint(c: CanvasRenderingContext2D, list: readonly Shape[], alpha = 1): void {
  c.lineCap = 'round'; c.lineJoin = 'round'
  for (const s of list) {
    const p = (s.path ??= new Path2D(s.d)), dx = s.dx ?? 0, dy = s.dy ?? 0
    c.globalAlpha = alpha * (s.alpha ?? 1)
    if (dx || dy) c.translate(dx, dy)
    if (s.fill) { c.fillStyle = s.fill; c.fill(p) }
    if (s.stroke) { c.strokeStyle = s.stroke; c.lineWidth = s.w ?? 10; c.stroke(p) }
    if (dx || dy) c.translate(-dx, -dy)
  }
  c.globalAlpha = 1
}
export const svg = (list: readonly Shape[]): string => list.map(s =>
  `<path d="${s.d}" fill="${s.fill ?? 'none'}"${s.stroke ? ` stroke="${s.stroke}" stroke-width="${s.w ?? 10}" stroke-linecap="round" stroke-linejoin="round"` : ''}${s.alpha != null ? ` opacity="${s.alpha}"` : ''}${s.dx || s.dy ? ` transform="translate(${s.dx ?? 0} ${s.dy ?? 0})"` : ''}/>`).join('')

/** Share of the full resolution for the layers of the window: less on a device that has been slow (`g.paperShare`). */
export const fine = { share: 1 }
/** An offscreen canvas `w` × `h` units large with `res` pixels per unit. */
export function sheet(w: number, h: number, res = 1, read = false): CanvasRenderingContext2D {
  const el = document.createElement('canvas')
  el.width = Math.round(w * res); el.height = Math.round(h * res)
  const c = el.getContext('2d', { willReadFrequently: read })!
  c.scale(res, res)
  return c
}
