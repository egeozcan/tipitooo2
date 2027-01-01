import { C, cut, darken, type Game, lighten, mix } from '../../kit'
import { strapAt, wallWindow, windowRect } from './layout'
import { H, ID, P, url } from './palette'

const rect = (x: number, y: number, w: number, h: number, c: string, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
const ln = (d: string, c: string, w: number) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const at = (x: number, y: number, art: string, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">${art}</g>`
const WOOD = '#6F4A50', STONE = '#9A8F9E', ROOM = '#4A3340'

export const streetDefs = (): string =>
  `<pattern id="${ID}-tiles" width="120" height="56" patternUnits="userSpaceOnUse"><rect width="120" height="56" fill="${STONE}"/><path d="M0 1.500H120M0 29.500H120M20 0V28M80 28V56M140 0V28" stroke="${darken(STONE, 0.14)}" stroke-width="3"/></pattern>` +
  `<pattern id="${ID}-lattice" width="52" height="60" patternUnits="userSpaceOnUse"><path d="M0 0L26 30L52 0M0 60L26 30L52 60" fill="none" stroke="#7E7886" stroke-width="5"/><path d="M0 -2L26 28L52 -2M0 58L26 28L52 58" fill="none" stroke="#B3ADBA" stroke-width="2"/><circle cx="26" cy="30" r="5" fill="#8E8896"/><circle cx="0" cy="0" r="5" fill="#8E8896"/><circle cx="52" cy="0" r="5" fill="#8E8896"/><circle cx="0" cy="60" r="5" fill="#8E8896"/><circle cx="52" cy="60" r="5" fill="#8E8896"/></pattern>`

/** Where the sets stand in the window: the foot of the wall. */
export const sill = (g: Game): number => { const p = wallWindow(g); return p.y + p.s * H }
const pavement = (g: Game): number => g.pos(556, 850)

/** Nuri Usta's shop from the pavement: a painted front with a big window, everything duller than the screens. */
export function street(g: Game): string {
  const w = windowRect(g), py = pavement(g), foot = sill(g), awning = w.y - 6, X = -700, land = !g.portrait
  // The house and its neighbours.
  let s = rect(X, -700, 2400, 2400, '#B79C94')
  for (let y = -690; y < py; y += 44) s += ln(`M${X} ${y}H1700`, '#A98D86', 3)
  const nx = land ? [-330, 1150] : [-420, 860]
  for (const x of nx) s += rect(x, awning - 10, 220, py - awning + 10, '#8C7480', 14) + rect(x + 22, awning + 20, 176, py - awning - 110, '#5D4C5C', 10) + ln(`M${x + 110} ${awning + 26}V${py - 96}`, '#8C7480', 9) + rect(x + 22, py - 76, 176, 54, '#7B6470', 8)
  const x0 = land ? 14 : -26, x1 = land ? 1016 : 726
  s += rect(x0, awning - 60, x1 - x0, py - awning + 60, darken(WOOD, 0.12), 10) + rect(x0 + 10, awning - 50, x1 - x0 - 20, py - awning + 50, WOOD, 8)
  if (land) s += rect(34, 330, 148, 200, darken(WOOD, 0.14), 10) + rect(46, 342, 124, 176, lighten(WOOD, 0.07), 8)
  // Inside: warm and dim, with one shelf for the sets.
  s += rect(w.x - 10, w.y - 10, w.w + 20, w.h + 20, P.lip, 16) + rect(w.x, w.y, w.w, w.h, ROOM, 10)
  s += rect(w.x + 26, w.y + 40, w.w - 52, foot - w.y - 40, '#5B3F48', 26)
  s += rect(w.x, foot, w.w, w.y + w.h - foot, P.shelfDark) + rect(w.x, foot, w.w, 9, P.shelf)
  // Pavement and kerb.
  return s + rect(X, py, 2400, 1000, url('tiles')) + rect(X, py, 2400, 9, lighten(STONE, 0.25)) + rect(X, py + 9, 2400, 12, C.ink).replace('/>', ' opacity=".14"/>')
}
/** Striped awning with a scalloped edge, in front of everything that is in the window. `dark` 0…1: dusk falls on it, too. */
export function awning(g: Game, dark: number): string {
  const shade = (c: string) => mix(c, '#1B1B4B', dark * 0.5)
  const w = windowRect(g), x0 = w.x - (g.portrait ? 60 : 30), x1 = w.x + w.w + (g.portrait ? 60 : 30), n = g.portrait ? 11 : 13, k = (x1 - x0) / n, top = w.y - 92, low = w.y - 4
  let s = ''
  for (let i = 0; i < n; i++) {
    const x = x0 + i * k, c = shade(i % 2 ? '#D9C3A4' : '#A4483F')
    s += `<path d="M${x} ${top}H${x + k + 0.5}V${low}Q${x + k / 2} ${low + 34} ${x} ${low}Z" fill="${c}"/>`
  }
  return `<path d="M${x0} ${low - 4}H${x1}V${low + 26}H${x0}Z" fill="${C.ink}" opacity=".16"/>${s}` + rect(x0 - 8, top - 12, x1 - x0 + 16, 20, shade('#C9B08E'), 10) +
    // The sign is an old set. Only a phone held upright has room for it above the awning.
    (g.view.y > -60 || !g.portrait ? '' : at((x0 + x1) / 2, top - 6, ln('M-10 -20L-30 -52M10 -20L26 -48', '#8E8890', 6) + cut.rect(-46, -28, 92, 60, 14, shade(P.walnut)) + rect(-34, -18, 52, 40, '#2F8F88', 10) + `<circle cx="32" cy="-6" r="6" fill="${P.brass}"/><circle cx="32" cy="12" r="6" fill="${P.brass}"/>`))
}
/** The shutter, `t` of the way down: lattice, so that the screens go on shining behind it. */
export function shutter(g: Game, t: number): string {
  const w = windowRect(g), y0 = w.y - 6, h = (w.h + 8) * t
  if (t <= 0) return ''
  return `<rect x="${w.x - 8}" y="${y0}" width="${w.w + 16}" height="${h}" fill="${url('lattice')}"/>` + cut.rect(w.x - 16, y0 + h - 16, w.w + 32, 24, 8, '#8E8896') + ln(`M${w.x} ${y0 + h - 9}H${w.x + w.w}`, '#C4BECB', 4)
}
/** Dusk falls on the street and the wall, never on the window. */
export function dusk(g: Game): string {
  const w = windowRect(g)
  return `<path fill-rule="evenodd" d="M-700 -700H1700V1700H-700ZM${w.x} ${w.y}V${w.y + w.h}H${w.x + w.w}V${w.y}Z" fill="#1B1B4B"/>`
}
/** A dull iron strap with a moon: it asks for a pull, not for a tap. */
export const strap = (): string => cut.rect(-30, -44, 60, 92, 22, '#7C7484', { sh: 4 }) + rect(-22, -36, 44, 76, '#948C9C', 17) +
  `<path d="M8 -20A19 19 0 1 0 12 12A15 15 0 0 1 8 -20Z" fill="#D8CFBC"/>` + ln('M-10 28H10', '#6A6272', 5)
export const chain = (g: Game, y: number): string => { const s = strapAt(g); return ln(`M${s.x} ${windowRect(g).y - 20}V${y - 40}`, '#6A6272', 7) + ln(`M${s.x} ${windowRect(g).y - 20}V${y - 40}`, '#A29AAA', 2.5) }
