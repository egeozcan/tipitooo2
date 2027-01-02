import { C, cut, darken, type Game, lighten, mix } from '../../kit'
import { benchY, BENCH_FRONT } from './layout'
import { ID, P, url, W } from './palette'

const rect = (x: number, y: number, w: number, h: number, c: string, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
const ln = (d: string, c: string, w: number) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const p = (d: string, c: string) => `<path d="${d}" fill="${c}"/>`
const at = (x: number, y: number, art: string, s = 1, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${art}</g>`

export const sceneryDefs = (): string =>
  `<pattern id="${ID}-paper" width="92" height="92" patternUnits="userSpaceOnUse"><rect width="92" height="92" fill="${P.wall}"/><path d="M46 6C66 22 66 40 46 54C26 40 26 22 46 6ZM0 52C20 68 20 86 0 100C-20 86 -20 68 0 52ZM92 52C112 68 112 86 92 100C72 86 72 68 92 52ZM0 -40C20 -24 20 -6 0 8C-20 -6 -20 -24 0 -40ZM92 -40C112 -24 112 -6 92 8C72 -6 72 -24 92 -40Z" fill="${P.wallDark}"/><circle cx="46" cy="31" r="6" fill="${P.wall}"/></pattern>`

// ---- things that lie about in a repair shop, all duller than any screen ----
const tube = (c = '#C98B5A') => cut.path('M-13 0V-34C-13 -50 13 -50 13 -34V0Z', mix(c, '#EADCC2', 0.35), { sh: 3 }) + ln('M-6 -8V-26L0 -34L6 -26V-8', darken(c, 0.25), 3) + rect(-16, -6, 32, 12, '#4B3A3A', 4)
const radio = () => cut.rect(-78, -86, 156, 86, 18, '#7A4B34') + rect(-66, -74, 78, 62, '#C9A277', 10) + [0, 1, 2, 3, 4].map(i => ln(`M${-54 + i * 14} -64V-22`, '#8E6B4E', 5)).join('') + `<circle cx="44" cy="-54" r="19" fill="#E4CFA6"/>` + ln('M44 -54L54 -66', '#7A4B34', 4) + `<circle cx="30" cy="-20" r="7" fill="${P.brassDark}"/><circle cx="58" cy="-20" r="7" fill="${P.brassDark}"/>`
const jar = (c: string) => cut.path('M-20 0V-40Q-20 -48 -14 -50V-56H14V-50Q20 -48 20 -40V0Z', '#B9A79A', { sh: 3 }) + rect(-17, -62, 34, 10, '#5B4444', 4) + [[-9, -8], [2, -12], [10, -7], [-4, -20], [8, -22], [-11, -30]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="${c}"/>`).join('')
const deadSet = () => cut.rect(-62, -100, 124, 100, 16, '#5A3B2C') + rect(-50, -88, 82, 70, '#3A3440', 14) + ln('M-36 -70L-20 -78', '#5F5A68', 6) + `<circle cx="46" cy="-70" r="7" fill="${P.brassDark}"/><circle cx="46" cy="-48" r="7" fill="${P.brassDark}"/>` + ln('M-14 -100L-34 -132M4 -100L30 -126', '#8E8890', 5)
const shelf = (w: number) => cut.rect(-w / 2, 0, w, 17, 6, P.shelfDark) + rect(-w / 2 + 4, 1, w - 8, 6, P.shelf, 3) + p(`M${-w / 2 + 30} 17h16v26ZM${w / 2 - 30} 17h-16v26Z`, darken(P.shelfDark, 0.25))
const tools = () => cut.rect(-105, -80, 210, 160, 12, '#6E514E') + [-80, -50, -20, 10, 40, 70].map(x => [-60, -30, 0, 30, 60].map(y => `<circle cx="${x + 5}" cy="${y}" r="2.500" fill="#543C3C"/>`).join('')).join('') +
  at(-70, -52, ln('M0 0V52', '#A9A3AD', 8) + rect(-9, 44, 18, 48, '#B0573F', 8)) + at(-22, -52, ln('M-10 0Q0 30 0 44L-12 92M10 0Q0 30 0 44L12 92', '#8D8893', 9) + `<circle cy="42" r="7" fill="#5B5560"/>`) +
  at(28, -52, rect(-22, -6, 44, 22, '#8D8893', 6) + rect(-5, 12, 10, 80, '#A9764A', 5)) + at(76, -50, `<circle cy="18" r="22" fill="none" stroke="#B48A3E" stroke-width="9"/>` + ln('M0 40Q-14 66 4 88', '#B48A3E', 7))
const lamp = (len: number) => ln(`M0 ${-len}V-30`, '#4B3A3A', 6) + `<path d="M-60 24L-250 620H250L60 24Z" fill="#FFE3A6" opacity=".09"/>` + `<ellipse cy="22" rx="30" ry="13" fill="#FFE9B0"/>` + cut.path('M-20 -38H20L66 22H-66Z', '#A6523E') + ln('M-58 20H58', '#D98A62', 6)
const tea = () => cut.ellipse(0, 0, 26, 7, '#D8CDBE', { sh: 3 }) + p('M-13 -44C-13 -28 -8 -26 -8 -20C-8 -14 -12 -8 -11 -2H11C12 -8 8 -14 8 -20C8 -26 13 -28 13 -44Z', '#A8472A') + p('M-13 -44H13L12 -36H-12Z', '#D8CDBE')
const plank = (x: number, y: number, w: number, h: number, top: string) => rect(x, y, w, h, darken(top, 0.32)) + rect(x, y, w, 20, top) + ln(`M${x} ${y + 21}H${x + w}`, darken(top, 0.45), 4)

/** The repair shop: patterned wallpaper, a lamp, shelves of parts. */
export function shop(g: Game): string {
  const X = -700, w = 2400, land = !g.portrait, by = benchY(g)
  let s = rect(X, -700, w, 2400, url('paper')) + rect(X, by - 150, w, 700, P.panel) + rect(X, by - 158, w, 12, lighten(P.panel, 0.1))
  for (let x = -640; x < 1700; x += 120) s += ln(`M${x} ${by - 138}V${by + 300}`, darken(P.panel, 0.18), 4)
  if (land) {
    s += at(180, 90, lamp(500)) + at(150, 330, shelf(300)) + at(70, 330, radio()) + at(190, 330, tube()) + at(226, 330, tube('#B77A6A')) + at(268, 330, jar('#D09A52')) +
      at(-130, 200, tools()) + at(1150, 250, tools()) + at(1160, 420, shelf(260)) + at(1100, 420, deadSet()) + at(1206, 420, tube()) + at(1240, 420, tube('#B77A6A')) + at(-150, 420, shelf(260)) + at(-170, 420, deadSet()) + at(-70, 420, jar('#8FB09A'))
  } else {
    s += at(220, 60, lamp(500)) + at(140, 884, tools(), 0.92)
    // Only a long phone has room under the corners.
    if (g.view.y < -60) s += at(590, 110, shelf(230)) + at(556, 110, deadSet(), 0.9) + at(654, 110, tube())
  }
  return s
}
/** The bench the sets stand on, and in portrait the lower one that Nuri Usta works at. Four columns leave no room for `clutter`. */
export function bench(g: Game, clutter: boolean): string {
  const X = -700, w = 2400
  if (!g.portrait) return plank(X, 640, w, 1100, P.shelf) + `<rect x="${X}" y="700" width="${w}" height="8" fill="${darken(P.shelfDark, 0.3)}"/>` +
    (clutter ? at(110, 650, tea()) + ln('M196 652L236 646L262 652', '#C2B8B0', 6) + `<circle cx="286" cy="652" r="6" fill="${P.brass}"/><circle cx="304" cy="655" r="5" fill="${P.brassDark}"/>` : '')
  return plank(X, BENCH_FRONT, w, 900, P.shelf) + at(60, BENCH_FRONT + 10, tea()) + ln(`M180 ${BENCH_FRONT + 10}L216 ${BENCH_FRONT + 4}L240 ${BENCH_FRONT + 10}`, '#C2B8B0', 6)
}
/** In portrait the sets stand on a shelf above his head. */
export const ledge = (g: Game): string => (g.portrait ? plank(-700, 780, 2400, 26, P.shelf) + rect(-700, 806, 2400, 12, C.ink).replace('/>', ' opacity=".18"/>') : '')

/** A cart for whoever is new, `n` sets wide: a plank on wheels, top edge at 0 and `CART` high. */
export const CART = 39
export const trolley = (n = 1): string => cut.rect(-n * W / 2 - 14, 0, n * W + 28, 16, 8, '#A9764A', { sh: 4 }) + [-1, 1].map(s => s * (n * W / 2 - 30)).map(x => `<g class="wheel" data-x="${x}"><circle r="17" fill="${C.ink}"/><circle r="10" fill="#8D8893"/><path d="M-10 0H10M0 -10V10" stroke="${C.ink}" stroke-width="3"/></g>`).join('')
