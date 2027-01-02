/** Shared gouache palette. Games add their own colours on top, but use these for common things. */
export const C = {
  ink: '#2b2657',
  snow: '#fffdf7',
  tomato: '#f2553d',
  coral: '#ff8a70',
  marigold: '#ffb52e',
  lemon: '#ffe066',
  grass: '#3daa6d',
  lime: '#a5d64c',
  mint: '#a6e3c8',
  teal: '#17a7a5',
  sky: '#6ccbee',
  ocean: '#1f74bd',
  navy: '#23306f',
  grape: '#7a4fbf',
  lilac: '#c3a6f0',
  pink: '#ff8fb1',
  rose: '#e8447c',
  cocoa: '#8a5236',
  sand: '#f4d9a6',
  cloud: '#e6f4fb',
} as const

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))

export function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace('#', '')
  if (h.length === 3) h = [...h].map(c => c + c).join('')
  const n = parseInt(h, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
export const rgbToHex = (r: number, g: number, b: number) =>
  '#' + [r, g, b].map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('')

/** Linear blend between two hex colours. */
export function mix(a: string, b: string, t: number): string {
  const A = hexToRgb(a), B = hexToRgb(b)
  return rgbToHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t)
}
export const darken = (hex: string, t = 0.15) => mix(hex, C.ink, t)
export const lighten = (hex: string, t = 0.2) => mix(hex, '#ffffff', t)
