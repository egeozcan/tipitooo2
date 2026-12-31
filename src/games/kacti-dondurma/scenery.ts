import { C, cut, darken, lighten, mix, smooth, type Game } from '../../kit'
import { Face } from './face'
import type { Stage } from './layout'
import { P } from './palette'

const rect = (x: number, y: number, w: number, h: number, fill: string, r = 0, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`

// ------------------------------------------------------------------ the white-hot street

const SHUTTERS = ['#A9D8D0', '#F3C2A6', '#C6D9A8', '#BFD0E6']
function window(x: number, y: number, color: string, flowers: boolean): string {
  return rect(x - 27, y - 40, 54, 80, '#BFDDE0', 5) + `<path d="M${x - 27} ${y - 4}L${x + 27} ${y - 34}V${y - 40}H${x - 27}Z" fill="#DDF0EF"/>` + rect(x - 3, y - 40, 6, 80, C.snow) +
    [-1, 1].map(s => rect(x + s * 42 - 15, y - 44, 30, 88, color, 5) + [-26, -10, 6, 22].map(d => rect(x + s * 42 - 9, y + d, 18, 6, darken(color, 0.09), 3)).join('')).join('') +
    rect(x - 36, y + 40, 72, 10, C.snow, 4) + (flowers ? [-24, -8, 9, 25].map((d, i) => `<circle cx="${x + d}" cy="${y + 34 - (i % 2) * 6}" r="11" fill="${i % 2 ? '#F3A9B8' : '#A8CE8E'}"/>`).join('') : '')
}
function house(x: number, w: number, top: number, ground: number, wall: string, seed: number): string {
  const shut = SHUTTERS[seed % 4], mid = x + w / 2, doorTop = ground - 148
  let art = rect(x, top, w, ground - top, wall) + rect(x - 8, top - 12, w + 16, 20, darken(wall, 0.09), 6) + rect(x, ground - 22, w, 22, darken(wall, 0.07))
  for (let y = doorTop - 70; y > top + 60; y -= 150) art += window(mid - w * 0.24, y, shut, seed % 2 === 0) + window(mid + w * 0.24, y, shut, seed % 3 === 0)
  const door = mix(shut, darken(shut, 0.3), 0.55), dx = seed % 2 ? mid + w * 0.22 : mid - w * 0.22
  art += `<path d="M${dx - 40} ${ground}V${doorTop + 34}A40 40 0 0 1 ${dx + 40} ${doorTop + 34}V${ground}Z" fill="${C.snow}"/><path d="M${dx - 31} ${ground}V${doorTop + 38}A31 31 0 0 1 ${dx + 31} ${doorTop + 38}V${ground}Z" fill="${door}"/><circle cx="${dx + 18}" cy="${ground - 56}" r="5" fill="${P.lemon}"/>`
  return art + window(seed % 2 ? mid - w * 0.2 : mid + w * 0.24, ground - 92, shut, true)
}

export function street(g: Game, s: Stage): string {
  const { ground } = s, v = g.view, top = v.y - 10, walls = ['#FFF3D6', '#FCE6CF', '#F4F0DC', '#FFF0C4', '#FBE8DC'], stops = [-720, -450, -150, 130, 420, 700, 960, 1240, 1500, 1760]
  let art = rect(v.x - 10, top, v.w + 20, v.h + 20, '#CDEBEF')
  for (let i = 0; i < stops.length - 1; i++) art += house(stops[i], stops[i + 1] - stops[i] - 8, top + 20 + ((i * 47) % 90), ground, walls[i % 5], i + 1)
  art += rect(v.x - 10, ground, v.w + 20, 900, '#F7E3B6') + rect(v.x - 10, ground, v.w + 20, 14, '#EBD19A')
  // Paving that runs towards us, bleached by the sun.
  for (let i = -9; i <= 9; i++) art += `<path d="M${g.W / 2 + i * 80} ${ground + 14}L${g.W / 2 + i * 210} ${ground + 420}" stroke="#EFD7A3" stroke-width="5"/>`
  for (const [i, y] of [48, 104, 184, 290].entries()) art += rect(v.x - 10, ground + y, v.w + 20, 4 + i, '#EFD7A3')
  return art
}
/** The cart's striped awning, all along the top. */
export function awning(g: Game): string {
  const v = g.view, w = 78, from = Math.floor(v.x / w) - 1, n = Math.ceil(v.w / w) + 3, edge = 44, top = v.y - 20
  let shade = '', cloth = ''
  for (let i = 0; i < n; i++) {
    const x = (from + i) * w, red = (from + i) % 2 === 0, c = red ? P.cherry : P.vanilla
    const flap = `M${x} ${edge - 14}H${x + w}V${edge + 8}A${w / 2} 25 0 0 1 ${x} ${edge + 8}Z`
    shade += `<path d="${flap}" transform="translate(3 12)" fill="${C.ink}" opacity=".12"/>`
    cloth += rect(x, top, w + 0.6, edge - top - 12, c) + `<path d="${flap}" fill="${red ? darken(c, 0.1) : darken(c, 0.05)}"/>`
  }
  return shade + cloth + rect(v.x - 10, edge - 20, v.w + 20, 7, P.brass)
}

// ------------------------------------------------------------------ the counter and what stands on it

export const TUBS = ['#F6A5BE', '#FFF3CF', '#B9DB8A'] as const
/** One tub of ice cream sunk into the counter; `data-mound` is the ice cream. */
export const tub = (color: string): string =>
  `<ellipse cx="0" cy="3" rx="62" ry="25" fill="${darken(P.brass, 0.2)}"/><ellipse cx="0" cy="0" rx="61" ry="23" fill="${P.brass}"/><ellipse cx="0" cy="0" rx="51" ry="18" fill="#6E5233"/>
  <g data-mound="">${cut.path('M-49 1C-52 -14 -34 -16 -28 -24C-18 -36 -2 -28 6 -34C20 -40 26 -24 34 -20C48 -16 52 -6 49 1C44 15 24 18 0 18C-24 18 -44 15 -49 1Z', color, { sh: 0 })}<path d="M-32 -12C-26 -20 -14 -26 -4 -22M8 -26C18 -28 24 -20 30 -14" stroke="${lighten(color, 0.55)}" stroke-width="6" fill="none" stroke-linecap="round"/></g>`

export function counter(g: Game, s: Stage): string {
  const v = g.view, x = v.x - 10, w = v.w + 20, { top, deep } = s.counter, front = top + deep, teal = P.turquoise
  let art = rect(x, top - 7, w, 14, C.ink, 0, 'opacity=".12"') + rect(x, top, w, deep + 4, P.vanilla) + rect(x, top, w, 8, C.snow)
  art += rect(x, front, w, 700, teal) + rect(x, front, w, 15, P.brass) + rect(x, front, w, 5, lighten(P.brass, 0.4)) + rect(x, front + 15, w, 8, darken(teal, 0.22))
  // A row of paper tulips on the front of the cart.
  const step = 116, first = Math.floor(v.x / step) * step
  for (let i = 0; i * step < v.w + step * 2; i++) {
    const cx = first + i * step, cy = front + 82
    art += `<path d="M${cx - step / 2} ${front + 26}Q${cx} ${front + 62} ${cx + step / 2} ${front + 26}" stroke="${lighten(teal, 0.28)}" stroke-width="7" fill="none"/>` +
      `<path d="M${cx} ${cy + 26}C${cx - 22} ${cy + 20} ${cx - 24} ${cy - 4} ${cx - 17} ${cy - 20}L${cx - 7} ${cy - 6}L${cx} ${cy - 26}L${cx + 7} ${cy - 6}L${cx + 17} ${cy - 20}C${cx + 24} ${cy - 4} ${cx + 22} ${cy + 20} ${cx} ${cy + 26}Z" fill="${i % 2 ? P.lemon : P.vanilla}"/><path d="M${cx} ${cy + 24}V${cy + 70}M${cx} ${cy + 60}Q${cx - 26} ${cy + 54} ${cx - 28} ${cy + 32}M${cx} ${cy + 60}Q${cx + 26} ${cy + 54} ${cx + 28} ${cy + 32}" stroke="${lighten(teal, 0.42)}" stroke-width="7" fill="none" stroke-linecap="round"/>`
  }
  return art
}

/** Post and hook the bell hangs from; `foot` is where the counter starts below the bell's middle. */
export const bellPost = (foot: number): string =>
  cut.path(`M-9 ${foot}V-66Q-9 -98 22 -98Q50 -98 48 -72Q46 -56 32 -58Q22 -60 26 -70Q34 -66 35 -74Q36 -84 22 -84Q9 -84 9 -64V${foot}Z`, darken(P.brass, 0.28), { sh: 4 }) + cut.rect(-38, foot - 12, 76, 22, 9, darken(P.brass, 0.28), { sh: 4 })
/** The big brass bell. It swings around 0,−70 (that is where 0,0 of this drawing hangs). */
export const bell = (): string => `<g data-clapper="">${cut.circle(0, 124, 14, darken(P.brass, 0.35), { sh: 3 })}</g>` +
  cut.path('M-13 6Q-13 -6 0 -6Q13 -6 13 6L18 14C48 20 50 60 54 88C56 100 66 106 66 116Q0 134 -66 116C-66 106 -56 100 -54 88C-50 60 -48 20 -18 14Z', P.brass) +
  `<path d="M-40 90C-38 58 -34 34 -18 26C-24 44 -24 70 -24 92Z" fill="${lighten(P.brass, 0.5)}"/><path d="M-55 88Q0 104 55 88L58 99Q0 116 -58 99Z" fill="${darken(P.brass, 0.2)}"/><circle cx="24" cy="52" r="6" fill="${lighten(P.brass, 0.3)}"/>`

/** A wooden block with a hole for one cone. Nothing about it shines. */
export const coneStand = (): string => cut.path('M-66 34L-54 -8H54L66 34Q66 42 56 42H-56Q-66 42 -66 34Z', P.wood) + `<ellipse cx="0" cy="-8" rx="54" ry="14" fill="${lighten(P.wood, 0.24)}"/><ellipse cx="0" cy="-8" rx="24" ry="7" fill="${darken(P.wood, 0.45)}"/>` +
  `<path d="M-44 20Q-10 12 20 20T52 18" stroke="${darken(P.wood, 0.14)}" stroke-width="4" fill="none" stroke-linecap="round"/>`

// ------------------------------------------------------------------ Ponçik Bebek

export const BABY_SKIN = '#FBD0AE'
const wheel = (x: number) => cut.circle(x, 74, 27, P.navy, { sh: 4 }) + `<g data-wheel="" transform="translate(${x} 74)"><circle r="18" fill="${P.vanilla}"/><path d="M-17 0H17M0 -17V17" stroke="${P.navy}" stroke-width="5"/><circle r="6" fill="${P.cherry}"/></g>`
/** Behind the baby: the hood. */
export const pramBack = (): string => cut.path('M-86 18C-96 -56 -52 -98 6 -98C60 -98 92 -62 90 -10L84 18Z', darken(P.lemon, 0.16)) + `<path d="M-60 14C-68 -42 -34 -78 6 -78C48 -78 72 -48 70 -8" stroke="${darken(P.lemon, 0.3)}" stroke-width="6" fill="none"/>`
/** In front of the baby: the basket, wheels and handle. */
export const pramFront = (): string => cut.path('M88 6L118 -36', 'none', { sh: 0 }) + `<path d="M84 18L116 -34Q120 -42 108 -44" stroke="${P.navy}" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` + wheel(-48) + wheel(50) +
  cut.path('M-94 8H96C96 46 66 66 40 66H-40C-68 66 -94 46 -94 8Z', P.lemon) + `<path d="M-94 8H96L94 24Q0 36 -92 24Z" fill="${C.snow}"/>` + smile
const smile = [-58, -20, 20, 58].map(x => `<circle cx="${x}" cy="44" r="6" fill="${darken(P.lemon, 0.16)}"/>`).join('')
/** Ponçik's head (radius 66, like everybody's): one curl, and a dummy that is a separate piece. */
export const babyHead = (): string => [-1, 1].map(s => cut.circle(s * 68, 8, 13, BABY_SKIN, { sh: 3 })).join('') + cut.path(smooth([[-70, 6], [-52, -50], [0, -68], [52, -50], [70, 6], [58, 44], [0, 64], [-58, 44]]), BABY_SKIN) +
  `<ellipse cx="-16" cy="-40" rx="32" ry="15" fill="${lighten(BABY_SKIN, 0.35)}" opacity=".8"/><path d="M-2 -64C-12 -92 26 -98 24 -78C23 -66 6 -68 8 -78" stroke="#8A5236" stroke-width="9" fill="none" stroke-linecap="round"/>` + Face.markup
export const dummy = (): string => cut.path('M-30 0C-30 -16 -14 -18 0 -14C14 -18 30 -16 30 0C30 16 14 18 0 14C-14 18 -30 16 -30 0Z', P.turquoise, { sh: 3 }) + `<circle cx="0" cy="13" r="12" fill="none" stroke="${P.orange}" stroke-width="7"/><circle cx="0" cy="0" r="8" fill="${lighten(P.turquoise, 0.45)}"/>`
