import { cut, face, mix, type Mood } from '../../kit'

/** A set of blinds, one bit each. The light of a room is the set of blinds that hang in front of it. */
export type Mask = number
export const RED = 1, YELLOW = 2, BLUE = 4, ALL = 7

/** The few colours of a room seen through coloured cloth. */
export interface Tint {
  light: string
  /** Scenery: one step darker than the light. */
  decor: string
  /** People and guests are paper silhouettes in this colour … */
  fig: string
  /** … with details in this one, and faces and lent things in the pale one. */
  soft: string
  pale: string
  /** Lighter patch on the light. */
  hi: string
}
const tint = (light: string, decor: string, fig: string, pale = mix(light, '#ffffff', 0.75)): Tint =>
  ({ light, decor, fig, pale, soft: mix(fig, decor, 0.5), hi: mix(light, '#ffffff', 0.2) })

/** Real mixing colours, not multiplied ones: yellow in front of red has to look orange. */
export const TINT: Record<Mask, Tint> = {
  [RED]: tint('#E9282D', '#B5141F', '#3A0410'),
  [YELLOW]: tint('#FFD21F', '#F0A81B', '#5A3300'),
  [BLUE]: tint('#2A78F0', '#1B57BE', '#071C4D'),
  [RED | YELLOW]: tint('#FF7F1E', '#DB5A0E', '#4F1802'),
  [YELLOW | BLUE]: tint('#22A94E', '#157F3A', '#042A15'),
  [RED | BLUE]: tint('#8A35CC', '#6A1FA6', '#210540'),
  [ALL]: { light: '#1D1B40', decor: '#2A2858', fig: '#0B0A1E', soft: '#191737', pale: '#8C89B8', hi: '#34326A' },
}
export const LAMP = '#FFF1CF'
export const lightOf = (m: Mask): string => (m ? TINT[m].light : LAMP)
/** What falls out of the window into the night: cream would look grey there, so lamplight is warmer. */
export const glowOf = (m: Mask): string => (m ? TINT[m].light : '#FFD27A')

export const NAVY = { sky: '#0B1030', wagon: '#1B2350', panel: '#26306A', dark: '#131A3E', stripe: '#F6E7C4', platform: '#2A2F5E', brass: '#E0B15A' }

/** 0 = dark figure, 1 = softer detail, 2 = pale. Only matters when tinted. */
export type Tone = 0 | 1 | 2

/**
 * The brush everybody is painted with. Without a tint a shape has its own colour and a paper shadow; behind
 * coloured cloth the very same shape becomes a silhouette with a rim of light.
 */
export class Ink {
  constructor(readonly tint: Tint | null, private rimWidth = 5) {}

  col(own: string, tone: Tone = 0): string {
    const t = this.tint
    return t ? (tone === 2 ? t.pale : tone ? t.soft : t.fig) : own
  }
  /** A shape of its own. */
  cut(d: string, own: string, tone: Tone = 0): string {
    return this.tint ? `<path d="${d}" fill="${this.col(own, tone)}" ${this.rim}/>` : cut.path(d, own, { sh: 4 })
  }
  /** A detail that lies on another shape. */
  on(d: string, own: string, tone: Tone = 1): string { return `<path d="${d}" fill="${this.col(own, tone)}"/>` }
  oval(x: number, y: number, rx: number, ry: number, own: string, tone: Tone = 1): string {
    return `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${this.col(own, tone)}"/>`
  }
  /** Arms, legs, tails, pipes. */
  limb(d: string, own: string, width: number, tone: Tone = 0): string {
    const stroke = (c: string, w: number) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
    return this.tint ? stroke(this.tint.light, width + this.rimWidth * 2) + stroke(this.col(own, tone), width) : cut.stroke(d, own, width, { sh: 4 })
  }
  line(d: string, own: string, width: number, tone: Tone = 1): string {
    return `<path d="${d}" fill="none" stroke="${this.col(own, tone)}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`
  }
  /** The house face, dyed when tinted. */
  face(mood: Mood, size = 1, o: { gap?: number; cheeks?: string } = {}): string {
    const t = this.tint
    if (!t) return face(mood, size, o)
    return face(mood, size, { ...o, ink: t.fig, cheeks: mix(t.pale, t.light, 0.55) }).replaceAll('#8c2f45', t.fig).replaceAll('#ff8fa3', t.light)
  }
  private get rim(): string { return `stroke="${this.tint!.light}" stroke-width="${this.rimWidth * 2}" stroke-linejoin="round" paint-order="stroke"` }
}
export const inkOf = (m: Mask): Ink => new Ink(m ? TINT[m] : null)
/** Wish props: somebody whose light has not been found yet. */
export const SHADE = new Ink({ light: NAVY.stripe, decor: '#7C8098', fig: '#777B95', soft: '#A3A7BC', pale: '#C3C6D4', hi: '#D8DAE4' }, 0)

export const at = (x: number, y: number, art: string, o: { s?: number; r?: number; cls?: string; flip?: boolean } = {}): string => {
  const s = o.s ?? 1
  return `<g ${o.cls ? `class="${o.cls}" ` : ''}transform="translate(${x} ${y})${o.r ? ` rotate(${o.r})` : ''}${s !== 1 || o.flip ? ` scale(${o.flip ? -s : s} ${s})` : ''}">${art}</g>`
}
export const CREAM = NAVY.stripe
export const circle = (x: number, y: number, r: number): string => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`
