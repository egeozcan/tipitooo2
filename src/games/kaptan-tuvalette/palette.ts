import { C } from '../../kit'

/** Yellow is a way that is open, grey one that is shut; paper is the only pure white on board. */
export const P = {
  ferry: '#FBFAF5', ferryShade: '#DCE3E8', keel: '#D8452F', sea: '#16305C', sky: '#BFE3F0', teak: '#A9683F',
  open: '#FFC629', shut: '#9AA7B2', paper: '#FFFFFF', crease: '#C9D7E5', card: '#C49A6C', hole: '#4A3127', glow: '#FFF1C2', shade: '#5B6B8C',
  coat: '#27397F', gold: '#F5B52B', pale: '#FFD6B5', tan: '#E9B183', brown: '#AF7550', enamel: '#F4F8FA',
} as const

export const at = (x: number, y: number, art: string, more = ''): string => `<g transform="translate(${x} ${y}) ${more}">${art}</g>`
export const fill = (d: string, c: string, more = ''): string => `<path d="${d}" fill="${c}" ${more}/>`
export const line = (d: string, c: string, w: number, more = ''): string =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`
export const dot = (x: number, y: number, r: number, c: string): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
export const bar = (x: number, y: number, w: number, h: number, r: number, c: string, more = ''): string =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" ${more}/>`
export const oval = (x: number, y: number, rx: number, ry: number, c: string, more = ''): string =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" ${more}/>`

/** The same picture as one flat colour: shadows in the window, empty frames. */
export const silhouette = (art: string, c: string): string =>
  art.replace(/<(path|circle|ellipse|rect)[^>]*opacity="0?\.\d+"[^>]*\/>/g, '').replace(/(fill|stroke)="#[0-9a-fA-F]{3,6}"/g, `$1="${c}"`)

export const INK = C.ink
