import { C, cut, smooth } from '../../kit'
import { P } from './palette'

/**
 * Tellak Havuç, the bath attendant: a carrot who has seen it all. He stands on 0,0, about 150 high plus leaves.
 * Moving parts are marked `data-p`; `tellak.ts` moves them.
 */
const dot = (x: number, y: number, r: number, c: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const line = (d: string, c: string, w: number) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const part = (name: string, art = '', more = '') => `<g data-p="${name}" ${more}>${art}</g>`

const BODY = 'M-45 -122C-50 -148 -26 -155 0 -155C26 -155 50 -148 45 -122C41 -86 30 -46 15 -20Q0 -4 -15 -20C-30 -46 -41 -86 -45 -122Z'
const leafShape = (d: string, vein: string) => cut.path(d, P.leaf, { sh: 3 }) + line(vein, P.leaf2, 4)
const LEAVES: readonly [string, string][] = [
  ['M-2 0C-30 -8 -44 -26 -40 -46C-20 -44 -4 -26 -2 0Z', 'M-6 -6Q-20 -20 -32 -37'],
  ['M2 0C30 -8 46 -24 44 -42C22 -42 6 -26 2 0Z', 'M6 -6Q20 -18 35 -35'],
  ['M0 2C-16 -18 -18 -44 0 -62C18 -44 16 -18 0 2Z', 'M0 -4V-48'],
]

export type TellakLook = 'bored' | 'side' | 'down' | 'smile'
/** Heavy eyelids that never blink. Only the pupils move; clean, he allows himself the corner of a smile. */
export function tellakFace(look: TellakLook): string {
  const [dx, dy] = { bored: [0, 1], side: [-5, 1], down: [0, 5], smile: [0, 0] }[look]
  const eye = (x: number) => `${dot(x, 0, 11.5, '#fff')}${dot(x + dx, 2 + dy, 6.2, C.ink)}${dot(x + dx + 2, dy, 2, '#fff')}<path d="M${x - 13} ${look === 'smile' ? -2 : 0.5}A13 13 0 0 1 ${x + 13} ${look === 'smile' ? -2 : 0.5}Z" fill="${P.carrot2}"/>${line(`M${x - 13} ${look === 'smile' ? -2 : 0.5}H${x + 13}`, C.ink, 3.4)}`
  return [-1, 1].map(s => `<ellipse cx="${s * 31}" cy="15" rx="7.5" ry="5" fill="#ff9d86" opacity=".9"/>`).join('') + eye(-16) + eye(16) +
    line('M-27 -17L-9 -15M27 -17L9 -15', C.ink, 4) + (look === 'smile' ? line('M-10 21Q0 29 11 19', C.ink, 4.5) : line('M-9 23H9', C.ink, 4.5))
}
const splat = (x: number, y: number, k: number) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="${smooth([[-18, -2], [-11, -10], [-9, -18], [0, -11], [11, -17], [12, -6], [20, 1], [11, 6], [9, 20], [2, 10], [-7, 14], [-10, 5]])}" fill="${P.mud}"/><ellipse cx="-3" cy="-3" rx="5" ry="3" fill="${P.mud2}"/></g>`
const towel = ((): string => {
  const band = (y0: number, y1: number, w0: number, w1: number) => `<path d="M${-w0} ${y0}Q0 ${y0 + 14} ${w0} ${y0}L${w1} ${y1}Q0 ${y1 + 14} ${-w1} ${y1}Z" fill="${P.hat}"/>`
  const fringe = Array.from({ length: 11 }, (_, i) => { const t = i / 10 - 0.5; return `M${(t * 44).toFixed(1)} ${(-31 - t * t * 24).toFixed(1)}v6` }).join('')
  return line(fringe, P.cream, 3.4) + cut.path('M-41 -80Q0 -66 41 -80L25 -37Q0 -24 -25 -37Z', P.cream, { sh: 4 }) +
    band(-66, -60, 36, 34) + band(-53, -50, 31, 30) + line('M-41 -80Q0 -66 41 -80', '#fff', 5) +
    `<g transform="translate(20 -70) rotate(8)">${cut.path('M-10 -5H9L13 26H-7Z', P.cream, { sh: 2 })}<path d="M-8.500 8L10.300 8L11 14H-8Z" fill="${P.hat}"/>${line('M-4 27v5M3 27v5M10 27v5', P.cream, 3)}</g>`
})()
const arm = (side: 1 | -1) => cut.stroke(`M0 0Q${12 * side} 14 ${9 * side} 34`, P.carrot2, 14, { sh: 3 })
/** The scrubbing mitt, twice as big as his hand has any right to need. */
const mitt = cut.path('M-15 -8Q-26 4 -26 24Q-26 48 -2 49Q22 48 22 24Q22 6 12 -8Z', P.mitt, { sh: 4 }) +
  `<path d="M-15 -8Q-25 -2 -34 6Q-42 16 -34 23Q-26 26 -22 16Z" fill="${P.mitt}"/><rect x="-19" y="-13" width="35" height="12" rx="6" fill="${P.cream}"/>` +
  line('M-14 12L10 36M-15 27L-4 38M2 9L13 20', P.mitt2, 4)

export const tellakArt = (): string => part('spin', part('body',
  part('legL', cut.path('M-10 2Q-13 -10 -2 -11Q7 -11 10 -7Q12 1 9 2Z', P.carrot2, { sh: 3 })) + part('legR', cut.path('M10 2Q13 -10 2 -11Q-7 -11 -10 -7Q-12 1 -9 2Z', P.carrot2, { sh: 3 })) +
  LEAVES.map(([d, v], i) => part(`leaf${i}`, leafShape(d, v))).join('') +
  part('armR', arm(1) + cut.circle(9, 38, 9, P.carrot2, { sh: 0 })) +
  cut.path(BODY, P.carrot) +
  `<path d="M12 -154C40 -152 48 -140 45 -122C41 -86 30 -46 15 -20Q8 -13 2 -12C24 -50 36 -110 12 -154Z" fill="${P.carrot2}" opacity=".55"/><ellipse cx="-22" cy="-143" rx="15" ry="5.5" fill="${P.carrotLight}" transform="rotate(-14 -22 -143)"/>` +
  line('M-44 -108Q-36 -105 -29 -107M43 -100Q36 -97 31 -99M-15 -26Q-9 -24 -4 -26', P.carrot2, 4) +
  towel + part('face', '', 'transform="translate(0 -122)"') +
  part('splat2', splat(30, -103, 0.72)) + part('splat1', splat(-8, -58, 0.8)) + part('beard') + part('wear') +
  part('armL', arm(-1) + part('mitt', mitt + part('splat0', splat(-4, 24, 0.75)) + part('picture'), 'transform="translate(-9 40)"'))))

/** Where the foam copy of a gang's accessory sits on him. */
export const TELLAK_WORN = {
  bow: [0, -87, 0], moustache: [0, -106, 0], glasses: [0, -122, 0], flower: [47, -153, 12], hat: [0, -160, -5],
} as const

/** The low wooden stool. Its seat is at y = -40; he stands behind it, so that he seems to sit. */
export const stoolArt = (): string =>
  cut.line([[-27, -30], [-34, -2]], P.wood3, 11, { sh: 3 }) + cut.line([[27, -30], [34, -2]], P.wood3, 11, { sh: 3 }) +
  cut.rect(-42, -42, 84, 17, 8, P.wood) + `<rect x="-36" y="-39" width="52" height="4.500" rx="2.200" fill="#e2ab74"/>` + line('M-24 -15H24', P.wood2, 7)
