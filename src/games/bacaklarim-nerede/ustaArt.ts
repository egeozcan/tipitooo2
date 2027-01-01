import { C, cut, darken, hexToRgb, lighten, mix } from '../../kit'
import { type Shape, worn } from './dough'
import { P } from './palette'

const p = (d: string, fill: string) => `<path d="${d}" fill="${fill}"/>`
const ln = (d: string, c: string, w: number) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
type Paint = (c: string) => string
/** Brown pencil on cream paper. */
export const pencil: Paint = c => { const [r, g, b] = hexToRgb(c); return mix('#8A5A3C', '#FFF6E2', Math.min(1, ((r + g + b) / 740) ** 1.5)) }
const plain: Paint = c => c

/** Head and neck, middle of the head at 0,0. Eyes are drawn by `eyes`, so that they alone can move. */
export function headBack(k: Paint = plain): string {
  const skin = k(P.skinUsta), hair = k(P.tache)
  return p('M-22 36H22V74H-22Z', k(darken(P.skinUsta, 0.16))) +
    // The screwdriver behind his ear.
    `<g transform="translate(53 -12) rotate(-12)">${cut.rect(-7, -44, 14, 40, 6, k(C.tomato), { sh: 2 })}${ln('M-2 -38V-12', k(lighten(C.tomato, 0.35)), 3)}${p('M-3 -76H3V-44H-3Z', k('#C9CCD6'))}</g>` +
    `<circle cx="-52" cy="6" r="14" fill="${skin}"/><circle cx="52" cy="6" r="14" fill="${skin}"/><circle cx="-53" cy="7" r="7" fill="${k(darken(P.skinUsta, 0.14))}"/><circle cx="53" cy="7" r="7" fill="${k(darken(P.skinUsta, 0.14))}"/>` +
    cut.path('M-51 0C-53 -38 -32 -58 0 -58C32 -58 53 -38 51 0C51 36 30 54 0 54C-30 54 -51 36 -51 0Z', skin, { sh: 5 }) +
    p('M-52 -2C-62 -18 -54 -34 -46 -34C-42 -26 -40 -16 -42 0ZM52 -2C62 -18 54 -34 46 -34C42 -26 40 -16 42 0Z', hair) +
    // Three hairs, combed with great care.
    ln('M-16 -56Q4 -66 22 -52M-20 -52Q2 -60 24 -46M-12 -60Q8 -72 20 -58', hair, 3.5) + ln('M-30 -38Q-14 -48 6 -48', k(lighten(P.skinUsta, 0.32)), 7)
}
export type UstaMood = 'flat' | 'shut' | 'joy'
export function eyes(mood: UstaMood = 'flat', k: Paint = plain, look: [number, number] = [0, 0]): string {
  const white = (x: number) => `<ellipse cx="${x}" cy="-9" rx="13" ry="12" fill="${k('#FFF9EF')}"/>`
  if (mood === 'joy') return ln('M-30 -5Q-20 -18 -10 -5M10 -5Q20 -18 30 -5', C.ink, 5.5)
  if (mood === 'shut') return ln('M-30 -8H-10M10 -8H30', k('#5A3A34'), 5)
  return white(-20) + white(20) + `<g class="pupils" transform="translate(${look[0] * 6} ${look[1] * 6})"><circle cx="-20" cy="-9" r="6.500" fill="${C.ink}"/><circle cx="20" cy="-9" r="6.500" fill="${C.ink}"/><circle cx="-18" cy="-11.500" r="2" fill="#fff"/><circle cx="22" cy="-11.500" r="2" fill="#fff"/></g>`
}
/** Flat eyebrows, big nose, big moustache. */
export function headFront(k: Paint = plain, mood: UstaMood = 'flat'): string {
  const joy = mood === 'joy', tache = k(P.tache)
  return `<ellipse cx="-34" cy="14" rx="10" ry="6.500" fill="${k(C.pink)}" opacity=".6"/><ellipse cx="34" cy="14" rx="10" ry="6.500" fill="${k(C.pink)}" opacity=".6"/>` +
    ln(joy ? 'M-34 -28Q-22 -34 -8 -28M8 -28Q22 -34 34 -28' : 'M-35 -24H-7M7 -24H35', k('#77737C'), 9) +
    (joy ? p('M-20 32Q0 40 20 32Q18 50 0 50Q-18 50 -20 32Z', '#8c2f45') : '') +
    `<g class="tache">${cut.path(joy ? 'M0 18C-10 10 -30 10 -40 22C-46 28 -54 22 -54 14C-62 34 -42 42 -26 38C-14 36 -6 32 0 28C6 32 14 36 26 38C42 42 62 34 54 14C54 22 46 28 40 22C30 10 10 10 0 18Z'
      : 'M0 18C-10 10 -28 12 -38 26C-42 34 -50 38 -56 34C-54 48 -38 52 -24 46C-12 42 -6 36 0 32C6 36 12 42 24 46C38 52 54 48 56 34C50 38 42 34 38 26C28 12 10 10 0 18Z', tache, { sh: 3 })}${ln(joy ? 'M-14 22Q-26 20 -36 27M14 22Q26 20 36 27' : 'M-14 22Q-26 24 -34 34M14 22Q26 24 34 34', k(lighten(P.tache, 0.4)), 4)}</g>` +
    cut.ellipse(0, 8, 14, 12, k(darken(P.skinUsta, 0.08)), { sh: 2 }) + `<ellipse cx="-4" cy="4" rx="4" ry="3" fill="${k(lighten(P.skinUsta, 0.4))}"/>`
}
/** His face as a picture: on the drawing, on the photo, on the sticker. */
export const portrait = (s: Shape | null, k: Paint = plain, tail = 1, look: [number, number] = [0, -0.6]): string =>
  headBack(k) + eyes('flat', k, look) + headFront(k) + (s ? worn(s, tail) : '')

/** Overall, shirt and a pocket full of tools. Neck at y 56; whatever he stands behind cuts him off at `bottom`. */
export const torso = (bottom: number): string => `<svg x="-90" y="50" width="190" height="${bottom - 50}" viewBox="-90 50 190 ${bottom - 50}">${body()}</svg>`
const body = (): string => {
  const o = P.overall, o2 = lighten(o, 0.13), shirt = '#B9A27C'
  return cut.path('M-30 60Q0 70 30 60Q74 66 80 120V270H-80V120Q-74 66 -30 60Z', shirt, { sh: 6 }) + p('M-28 60Q0 84 28 60L18 88L0 78L-18 88Z', darken(shirt, 0.16)) +
    cut.path('M-46 108Q0 118 46 108L62 150V270H-62V150Z', o, { sh: 0 }) + ln('M-44 112L-52 64M44 112L52 64', o, 17) + `<circle cx="-42" cy="116" r="7" fill="${P.brass}"/><circle cx="42" cy="116" r="7" fill="${P.brass}"/>` +
    cut.rect(-30, 132, 60, 42, 9, o2, { sh: 0 }) + ln('M-26 140H26', lighten(o, 0.3), 3) +
    `<g transform="translate(0 132)">${ln('M-17 2V-14', C.marigold, 8)}${ln('M-17 -14V-20', '#F3D8B0', 5)}${ln('M2 2V-12M-4 -12H8', '#C9CCD6', 6)}${ln('M19 2V-9', C.teal, 9)}</g>`
}
/** A big calm hand, palm down, wrist at 0,0. */
export const handArt = (): string => cut.path('M-17 -14C-8 -22 10 -22 18 -12C28 -4 30 14 22 24C12 34 -12 34 -20 22C-26 12 -26 -4 -17 -14Z', P.skinUsta, { sh: 4 }) + ln('M-9 14V26M1 16V29M11 14V26', darken(P.skinUsta, 0.18), 3)
