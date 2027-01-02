import { C, hexToRgb, mix } from '../../kit'

export const P = {
  wall: '#DCE4EA', bay: '#A9BCCF', cream: '#FBF3E0', floorA: '#F0ECE2', floorB: '#C9D3DC', plinth: '#AEB9C6',
  slate: '#6C7C94', cheek: '#EFC4BC', red: '#D93A4A', gold: '#FFC84A', wood: '#A9805C', uniform: '#3D5A80', skin: '#F2BE96',
  night: '#2A1248', violet: '#6A2BD9', magenta: '#FF2E93', silhouette: '#1B0B33', rim: '#FF6FB5', glow: '#FFF6C9',
} as const

/** How a figure is lit. Everything drawn with a `Paint` changes its colours with it. */
export type Light = 'day' | 'lit' | 'dark' | 'after'
interface Skin {
  tint: (c: string) => string
  ink: string
  cheeks: string | false
  /** The second sheet of paper that peeps out below a shape: a soft shadow by day, a pink rim in the dark. */
  under: { dx: number; dy: number; fill: string; op: number } | null
}
const brightness = (c: string) => { const [r, g, b] = hexToRgb(c); return (r * 0.3 + g * 0.59 + b * 0.11) / 255 }
/** Lantern light: grey stone turns to honey and cream, real colours stay what they are. */
function warm(c: string): string {
  const rgb = hexToRgb(c), grey = 1 - Math.min(1, (Math.max(...rgb) - Math.min(...rgb)) / 95), b = brightness(c)
  return mix(c, b < 0.6 ? mix('#80552F', '#D9A650', b / 0.6) : mix('#D9A650', '#FFFCF0', (b - 0.6) / 0.36), 0.08 + 0.85 * grey * Math.min(1, b + 0.1))
}
const shadow = { dx: 2, dy: 6, fill: C.ink, op: 0.17 }
const SKINS: Record<Light, Skin> = {
  day: { tint: c => c, ink: C.ink, cheeks: P.cheek, under: shadow },
  lit: { tint: warm, ink: C.ink, cheeks: '#F6B79A', under: shadow },
  dark: { tint: c => mix(P.silhouette, '#55299A', (1 - brightness(c)) * 0.9), ink: P.glow, cheeks: false, under: { dx: -5, dy: -4, fill: P.rim, op: 1 } },
  after: { tint: c => mix(P.glow, '#E3B457', Math.min(1, (1 - brightness(c)) * 1.6)), ink: '#C98A2E', cheeks: false, under: null },
}

const n = (v: number) => +v.toFixed(1)
/** Draws paper shapes in the colours of one light. `cut` has a second sheet below it, everything else lies flat. */
export class Paint {
  readonly skin: Skin
  constructor(readonly light: Light) { this.skin = SKINS[light] }
  c(colour: string): string { return this.skin.tint(colour) }
  /** The same shape again, shifted, in shadow or rim colour. `$` stands for the fill. */
  under(shape: string): string {
    const u = this.skin.under
    return u ? `<g transform="translate(${u.dx} ${u.dy})" opacity="${u.op}">${shape.replaceAll('$', u.fill)}</g>` : ''
  }
  private sheet(shape: string, colour: string): string { return this.under(shape) + shape.replaceAll('$', this.c(colour)) }
  cut(d: string, colour: string): string { return this.sheet(`<path d="${d}" fill="$"/>`, colour) }
  cutOval(x: number, y: number, rx: number, ry: number, colour: string): string { return this.sheet(`<ellipse cx="${n(x)}" cy="${n(y)}" rx="${rx}" ry="${ry}" fill="$"/>`, colour) }
  cutLine(d: string, colour: string, w: number): string { return this.sheet(`<path d="${d}" fill="none" stroke="$" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, colour) }
  flat(d: string, colour: string): string { return `<path d="${d}" fill="${this.c(colour)}"/>` }
  oval(x: number, y: number, rx: number, ry: number, colour: string): string { return `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${rx}" ry="${ry}" fill="${this.c(colour)}"/>` }
  line(d: string, colour: string, w: number): string { return `<path d="${d}" fill="none" stroke="${this.c(colour)}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>` }
}

/** How a dusty outline is drawn: where something used to be. */
export const DUSTY = 'fill="#FFFDF7" fill-opacity=".34" stroke="#FFFDF7" stroke-width="6" stroke-dasharray="3 13" stroke-linecap="round" stroke-linejoin="round"'
const DOTS = 'fill="none" stroke="#FFFDF7" stroke-width="15" stroke-dasharray="2 17" stroke-linecap="round"'
/** Leaves only dots round the outer shapes of a thing. */
class Dots extends Paint {
  constructor() { super('day') }
  cut(d: string): string { return `<path d="${d}" ${DOTS}/>` }
  cutOval(x: number, y: number, rx: number, ry: number): string { return `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${rx}" ry="${ry}" ${DOTS}/>` }
  cutLine(): string { return '' }
  flat(): string { return '' }
  oval(): string { return '' }
  line(): string { return '' }
}
/** A thing one can see through, with dusty dots all round: what belongs here. */
export const ghostly = (art: (p: Paint) => string): string => `<g opacity=".62">${art(new Dots())}${art(new Paint('day'))}</g>`
