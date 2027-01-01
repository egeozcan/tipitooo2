import { C, cut } from '../../kit'
import { P } from './palette'
import type { Part, Who } from './people'

/** The shapes a gözleme can take. Whoever touches it last decides. */
export type Shape = 'flat' | 'beret' | 'spin' | 'scarf' | 'chimney' | 'tache'
export const shapeOf = (who: Who, part: Part | 'whole' = 'body'): Shape =>
  part === 'legs' ? 'tache' : ({ naciye: 'flat', suna: 'beret', ece: 'spin', can: 'scarf', riza: 'chimney' } as const)[who]

const p = (d: string, fill: string, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`
const ln = (d: string, c: string, w: number) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const spots = (list: readonly (readonly [number, number, number])[], flat = 0.6) =>
  list.map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * flat}" fill="${P.doughSpot}" opacity=".85"/>`).join('')
const LIGHT = '#FADF9C'

/** Seen from above, as it lies in the pan or on a face. */
const disc = (r: number) => cut.path(`M${-r} 4C${-r * 1.03} ${-r * 0.6} ${-r * 0.5} ${-r} 2 ${-r}C${r * 0.6} ${-r * 0.98} ${r * 1.02} ${-r * 0.5} ${r} 3C${r * 0.98} ${r * 0.6} ${r * 0.5} ${r} -2 ${r}C${-r * 0.6} ${r * 0.98} ${-r * 0.97} ${r * 0.55} ${-r} 4Z`, P.doughEdge, { sh: 5 }) +
  `<circle r="${r * 0.86}" fill="${P.dough}"/><path d="M${-r * 0.6} ${-r * 0.2}Q${-r * 0.45} ${-r * 0.66} ${r * 0.05} ${-r * 0.68}" fill="none" stroke="${LIGHT}" stroke-width="${r * 0.13}" stroke-linecap="round"/>` +
  spots([[r * 0.35, -r * 0.35, r * 0.13], [-r * 0.3, r * 0.05, r * 0.16], [r * 0.2, r * 0.25, r * 0.12], [-r * 0.12, r * 0.55, r * 0.13], [r * 0.58, r * 0.12, r * 0.09], [-r * 0.6, r * 0.35, r * 0.08]], 0.8)

const beret = `${cut.path('M-62 -2C-84 -8 -88 -34 -58 -46C-30 -60 34 -62 56 -40C72 -24 66 -4 48 0Q0 -12 -62 -2Z', P.doughEdge, { sh: 5 })}${p('M-60 -10C-76 -18 -72 -34 -52 -42C-26 -54 30 -54 50 -36C60 -24 58 -12 46 -8Q0 -20 -60 -10Z', P.dough)}` +
  `${ln('M-50 -34Q-24 -46 6 -46', LIGHT, 6)}${spots([[-34, -24, 7], [2, -30, 6], [34, -26, 7], [-58, -22, 4], [14, -40, 4]])}${ln('M-2 -54Q-2 -64 6 -66', P.doughEdge, 7)}${ln('M-60 -3Q0 -14 48 -1', P.doughSpot, 5)}`
/** On edge, whirling: `.whirl` holds the spots that run around. */
const whirl = `<g>${cut.ellipse(0, 0, 58, 17, P.doughEdge, { sh: 5 })}<ellipse cy="-4" rx="55" ry="14" fill="${P.dough}"/><g class="whirl">${ln('M-40 -4Q-28 -13 -8 -14M40 -4Q28 5 8 6', LIGHT, 5)}${ln('M-22 -4Q-14 -9 0 -9M22 -4Q14 1 0 1', P.doughSpot, 4)}</g></g>`
/** `tail`: how much of the loose end hangs down. */
const scarf = (tail = 1) => `${cut.path('M-52 -14Q0 10 52 -14Q64 4 52 20Q0 42 -52 20Q-64 4 -52 -14Z', P.doughEdge, { sh: 5 })}${p('M-50 -8Q0 14 50 -8Q57 2 50 11Q0 32 -50 11Q-57 2 -50 -8Z', P.dough)}` +
  `<g transform="translate(0 ${12 - 12 * tail}) scale(1 ${tail})">${cut.path('M20 12Q40 8 48 12L58 84Q42 94 26 86Z', P.doughEdge, { sh: 5 })}${p('M26 18Q38 15 43 18L51 78Q42 84 32 79Z', P.dough)}${ln('M30 88V97M41 90V100M52 87V96', P.doughEdge, 5)}${spots(tail < 1 ? [] : [[38, 34, 5], [42, 60, 6]])}</g>${ln('M-38 0Q-16 9 4 10', LIGHT, 5)}${spots([[-28, 12, 5], [6, 20, 6], [28, 4, 4]])}`
const chimney = `${cut.path('M-24 0L-20 -70H20L24 0Q0 9 -24 0Z', P.doughEdge, { sh: 5 })}${p('M-16 -2L-13 -66H8L12 1Q0 5 -16 -2Z', P.dough)}<ellipse cy="-70" rx="24" ry="9" fill="${P.doughEdge}"/><ellipse cy="-71" rx="18" ry="6" fill="#8A4F1C"/>` +
  `${ln('M-9 -58V-24', LIGHT, 5)}${spots([[4, -48, 5], [-4, -14, 6], [10, -24, 4]], 1)}${ln('M22 -60Q30 -30 26 -4', P.doughSpot, 4)}`
const tache = `${cut.path('M0 -4C-14 -22 -40 -20 -50 -4C-58 8 -72 6 -76 -6C-82 18 -58 30 -38 24C-20 20 -8 12 0 6C8 12 20 20 38 24C58 30 82 18 76 -6C72 6 58 8 50 -4C40 -20 14 -22 0 -4Z', P.doughEdge, { sh: 5 })}` +
  `${p('M0 0C-14 -14 -36 -14 -46 -1C-50 8 -60 14 -70 10C-64 20 -52 22 -38 18C-22 14 -8 8 0 1C8 8 22 14 38 18C52 22 64 20 70 10C60 14 50 8 46 -1C36 -14 14 -14 0 0Z', P.dough)}${spots([[-30, 3, 5], [28, 4, 6], [52, 10, 4], [-52, 11, 4]])}`

/** On Nuri Usta's head, whose middle is at 0,0. `tail` shortens a scarf where there is little room. */
export const worn = (s: Shape, tail = 1): string => ({
  flat: `<g transform="translate(0 46)">${disc(37)}</g>`,
  beret: `<g transform="translate(-4 -34) rotate(-6)">${beret}</g>`,
  spin: `<g transform="translate(37 -91) rotate(-7) scale(.9)">${whirl}</g>`,
  scarf: `<g transform="translate(0 62)">${scarf(tail)}</g>`,
  chimney: `<g transform="translate(-6 -48) rotate(-5)">${chimney}</g>`,
  tache: `<g transform="translate(0 52) scale(.92)">${tache}</g>`,
}[s])
/** Slapped flat over the whole face, before it slides down to the moustache. */
export const plastered = (): string => disc(56)

/** In the air, middle at 0,0. */
export const flying = (s: Shape | 'raw'): string => ({
  raw: `<g transform="scale(1 .5)">${disc(40)}</g>`,
  flat: `<g transform="scale(1 .62)">${disc(42)}</g>`,
  beret: `<g transform="scale(.72) translate(4 30)">${beret}</g>`,
  spin: `<g transform="scale(.8)">${whirl}${ln('M-74 -10Q-84 4 -70 14M74 -10Q84 4 70 14', C.snow, 5)}</g>`,
  scarf: `<g transform="scale(.62) translate(-6 -30)">${scarf()}</g>`,
  chimney: `<g transform="rotate(62) scale(.66) translate(0 34)">${chimney}</g>`,
  tache: `<g transform="scale(.6)">${tache}</g>`,
}[s])

/** Folded on a plate, with or without a bite. */
export const folded = (bites = 0): string =>
  `<ellipse cx="0" cy="16" rx="46" ry="9" fill="#EFE6D6"/><ellipse cx="0" cy="13" rx="40" ry="6" fill="#fff"/>` + slice(bites)
export const slice = (bites = 0): string => {
  const d = ['M-36 12Q-34 -14 -4 -22Q30 -18 38 10Q0 20 -36 12Z', 'M-36 12Q-34 -14 -4 -22Q6 -21 14 -17Q8 -10 16 -6Q14 2 24 3Q20 10 24 14Q-10 18 -36 12Z'][Math.min(1, bites)]
  return `${cut.path(d, P.doughEdge, { sh: 3 })}<path d="M-27 6Q-22 -10 -4 -15Q0 -14 4 -13" fill="none" stroke="${LIGHT}" stroke-width="7" stroke-linecap="round"/>${spots([[-14, 4, 5], [0, -3, 4], [-4, 9, 4]])}`
}
/** The little disc in Naciye's pan and on the dotted path of the drawings. */
export const crumb = (r: number): string => disc(r)
