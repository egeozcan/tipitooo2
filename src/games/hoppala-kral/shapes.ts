import { cut } from '../../kit'

/** Plain shapes without a shadow, for details that lie on a cut-out. */
export const rect = (x: number, y: number, w: number, h: number, fill: string, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`
export const oval = (x: number, y: number, rx: number, ry: number, fill: string, more = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`
export const flat = (d: string, fill: string, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`
export const line = (d: string, colour: string, width = 5, more = '') => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`
export const group = (transform: string, art: string) => `<g transform="${transform}">${art}</g>`

const ring = (x: number, y: number, r: number) => `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`
/** Fluff and curls: overlapping puffs as one path. */
export const puffs = (spots: readonly (readonly [number, number, number])[]): string => spots.map(([x, y, r]) => ring(x, y, r)).join('')
/** Puffs along a curve from `a` to `b` that sags by `sag`. */
export function fluff(a: [number, number], b: [number, number], n: number, r: number, sag = 0): string {
  return puffs(Array.from({ length: n }, (_, i) => {
    const t = n > 1 ? i / (n - 1) : 0.5
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * sag, r * (i % 2 ? 0.88 : 1)] as const
  }))
}
/** Puffs on a stretch of an ellipse, angles in degrees, 90 = straight down. */
export function curls(cx: number, cy: number, rx: number, ry: number, from: number, to: number, n: number, r: number): string {
  return puffs(Array.from({ length: n }, (_, i) => {
    const a = ((from + ((to - from) * i) / (n - 1)) * Math.PI) / 180
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, r * (i % 2 ? 0.86 : 1)] as const
  }))
}
export const cutFluff = (d: string, fill: string, sh = 4) => cut.path(d, fill, { sh })
