import { C, cut, darken, face, lighten, type Mood } from '../../kit'
import { P, put } from './palette'

/** The stork that nested on Nuriye Hanım, 115 high, standing on y = 0. Beak up: it is clattering. */
export function storkArt(clatter = false): string {
  const beak = clatter
    ? cut.path('M-3 -9L6 -62L12 -10Z', '#E8542F', { sh: 2 }) + cut.path('M6 -9L26 -58L17 -4Z', darken('#E8542F', 0.12), { sh: 2 })
    : cut.path('M-8 -9L-66 6Q-68 10 -62 11L-6 7Z', '#E8542F', { sh: 2 }) + `<path d="M-8 1L-62 9" stroke="${darken('#E8542F', 0.3)}" stroke-width="2.500"/>`
  return cut.path('M20 -46C46 -52 66 -40 70 -26C50 -20 30 -22 14 -28Z', C.ink, { sh: 3 }) +
    cut.path('M-34 -34C-34 -58 -8 -66 14 -62C40 -58 46 -38 34 -24C20 -8 -34 -6 -34 -34Z', '#FFFDF7', { sh: 4 }) +
    cut.path('M-6 -46C14 -54 40 -48 54 -30C34 -22 8 -22 -6 -46Z', '#E6E9F2', { sh: 0 }) + `<path d="M14 -34C30 -26 44 -26 56 -30C44 -18 24 -18 14 -34Z" fill="${C.ink}"/>` +
    `<path d="M-22 -34C-34 -58 -10 -70 -18 -92" stroke="#FFFDF7" stroke-width="13" fill="none" stroke-linecap="round"/>` +
    put(-18, -98, beak + cut.circle(2, -2, 17, '#FFFDF7', { sh: 0 }) + `<g class="eyes blink"><circle cx="-3" cy="-5" r="4.500" fill="${C.ink}"/><circle cx="-1.500" cy="-6.500" r="1.500" fill="#fff"/></g><ellipse cx="5" cy="4" rx="5" ry="3.500" fill="${C.pink}" opacity=".8"/>`, 1, clatter ? -24 : 0, 'class="head"') +
    // Twigs, and one of the shop's own ribbons.
    cut.path('M-62 -26C-40 -14 40 -14 64 -26C62 -4 42 4 0 4C-42 4 -60 -4 -62 -26Z', '#9A6B42', { sh: 4 }) +
    `<path d="M-68 -22L-20 -8M-54 -4L10 -14M-10 0L56 -16M22 -4L72 -26M-30 -18L-66 -10" stroke="#C4925F" stroke-width="5" stroke-linecap="round"/><path d="M-48 -12C-20 0 20 0 50 -10" stroke="${P.fuchsia}" stroke-width="5" fill="none" stroke-linecap="round"/>`
}

/** A trembling jelly on a saucer, 90 high, standing on y = 0. `.jelly` wobbles on its own. */
export const jellyArt = (mood: Mood = 'smile'): string => cut.path('M-52 -10H52Q46 2 20 2H-20Q-46 2 -52 -10Z', P.cotton, { sh: 3 }) + `<path d="M-44 -6H44" stroke="${P.emerald}" stroke-width="3" stroke-dasharray="2 8" stroke-linecap="round"/>` +
  `<g class="jelly">${cut.path('M-40 -10C-38 -30 -33 -54 -26 -60Q-20 -66 -13 -60Q-6 -67 0 -61Q7 -67 13 -60Q20 -66 26 -60C33 -54 38 -30 40 -10Q0 -2 -40 -10Z', '#F0476F', { sh: 0 })}` +
  `<path d="M-38 -22Q0 -12 38 -22L40 -10Q0 -2 -40 -10Z" fill="${darken('#F0476F', 0.16)}"/><path d="M-26 -50Q-32 -36 -33 -26" stroke="#FFC2CF" stroke-width="7" stroke-linecap="round" fill="none"/>` + put(1, -32, face(mood, 0.7, { gap: 16, cheeks: '#FFB3C4' })) +
  `${cut.circle(1, -70, 10, C.tomato, { sh: 2 })}<path d="M2 -79Q6 -90 16 -91" stroke="${P.emerald}" stroke-width="4" fill="none" stroke-linecap="round"/></g>`

/** The shop's only needle: a safety pin, 100 long, hanging from its clasp at (0, 0). Open, the needle has sprung out. */
export function pinArt(open = false): string {
  const B = P.brass, D = darken(B, 0.3), S = lighten(B, 0.45)
  const needle = `<path d="M0 0V-62" stroke="${lighten(B, 0.25)}" stroke-width="8" stroke-linecap="round"/><path d="M0 -58V-76" stroke="${S}" stroke-width="4.500" stroke-linecap="round"/>`
  return put(12, 82, needle, 1, open ? 48 : 0) + cut.stroke('M-12 8V84', B, 8, { sh: 4 }) + `<path d="M-13.500 22V70" stroke="${S}" stroke-width="2.500" stroke-linecap="round"/>` +
    `<circle cy="87" r="12" fill="none" stroke="${B}" stroke-width="8"/><path d="M-11 82A12 12 0 0 1 -2 75" stroke="${S}" stroke-width="3" fill="none" stroke-linecap="round"/>` +
    cut.path('M-21 14C-24 -14 24 -14 21 14C21 22 13 22 8 18H-8C-13 22 -21 22 -21 14Z', B, { sh: 4 }) + `<path d="M-14 6C-13 -4 -5 -7 4 -6" stroke="${S}" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M-15 14Q0 8 15 14" stroke="${D}" stroke-width="3.500" fill="none" stroke-linecap="round"/>`
}

/** A tuft of white cotton, about 2r wide, wherever something bursts out of a quilt. */
export function cottonArt(r: number, seed = 1): string {
  const lobes = Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2 + seed, k = 0.5 + 0.12 * Math.sin(seed * 7 + i * 3)
    return [Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.46, r * k]
  })
  const draw = (fill: string, dy: number) => lobes.map(([x, y, s]) => `<circle cx="${x.toFixed(1)}" cy="${(y + dy).toFixed(1)}" r="${s.toFixed(1)}" fill="${fill}"/>`).join('')
  return draw('#EBDDEC', r * 0.1) + draw(P.cotton, 0) + `<path d="M${-r * 0.3} ${r * 0.1}q${r * 0.15} ${r * 0.22} ${r * 0.36} ${r * 0.08}" stroke="#E3D9E6" stroke-width="${r * 0.12}" fill="none" stroke-linecap="round"/>`
}
