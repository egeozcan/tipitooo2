import { C, cut, face, type Mood } from '../../kit'
import { uprightLodger } from './poke'

const FUR = '#9C93B8', FUR_DARK = '#7F769E'
/** A mouse from the waist up, about 84 wide and 100 high, standing on y = 0. */
export const mouseArt = (mood: Mood = 'smile', look: [number, number] = [0, 0], hat = ''): string => `${[-1, 1].map(s => `${cut.circle(s * 27, -74, 22, FUR, { sh: 3 })}<circle cx="${s * 27}" cy="-73" r="13" fill="${C.pink}"/>`).join('')}
  ${cut.path('M-30 0C-36 -28 -32 -42 0 -44S36 -28 30 0Z', FUR_DARK, { sh: 3 })}${cut.ellipse(0, -44, 34, 31, FUR, { sh: 3 })}${hat}
  <g transform="translate(0 -46)">${face(mood, 0.72, { look, gap: 19 })}<ellipse cy="2" rx="5" ry="4" fill="${C.rose}"/></g><path d="M-22 -40L-42 -44M-22 -36L-42 -33M22 -40L42 -44M22 -36L42 -33" stroke="${FUR_DARK}" stroke-width="2.5" stroke-linecap="round"/>`
const teaGlass = (x: number, y: number) => `<g transform="translate(${x} ${y})"><path d="M-8 -24C-6 -14 -9 -10 -8 -4Q0 0 8 -4C9 -10 6 -14 8 -24Z" fill="#fff" opacity=".75"/><path d="M-7 -18C-6 -13 -8 -9 -7 -5Q0 -2 7 -5C8 -9 6 -13 7 -18Z" fill="#C4472B"/><ellipse cy="-1" rx="12" ry="3.5" fill="${C.snow}"/></g>`
const scarf = `<path d="M-32 -58C-26 -84 26 -84 32 -58C16 -68 -16 -68 -32 -58Z" fill="${C.tomato}"/><circle cx="-12" cy="-71" r="3.5" fill="${C.lemon}"/><circle cx="10" cy="-72" r="3.5" fill="${C.lemon}"/>`

/** The family at tea, deep in the beard. */
const family = (mother: string, child: string) => `<g transform="translate(0 -22)"><g transform="translate(-42 4)">${mother}</g><g transform="translate(44 4) scale(.84)">${child}</g>
  ${cut.ellipse(0, -8, 62, 17, C.snow, { sh: 3 })}<path d="M-62 -8V50H62V-8Q0 16 -62 -8Z" fill="${C.snow}"/><path d="M-50 -2V50M-24 4V50M0 6V50M24 4V50M50 -2V50" stroke="${C.coral}" stroke-width="9"/>${teaGlass(-24, -6)}${teaGlass(22, -5)}<path d="M-9 -12C-10 -22 8 -22 8 -12Q0 -8 -9 -12Z" fill="${C.lemon}"/><circle cx="-3" cy="-15" r="2" fill="${C.marigold}"/><circle cx="3" cy="-13" r="1.8" fill="${C.marigold}"/></g>`
export const miceLodger = uprightLodger(family(mouseArt('grumpy', [0.4, 0], scarf), mouseArt('wow', [-0.5, -0.3])), 'mice', 120)
/** Somebody has touched them. */
export const miceStartled = family(mouseArt('wow', [0, -0.4], scarf), mouseArt('grumpy', [0, -0.4]))
