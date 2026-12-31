import { C, cut, darken } from '../../kit'
import { P } from './palette'

const rect = (x: number, y: number, w: number, h: number, c: string, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
const ln = (d: string, c: string, w: number) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const frame = (art: string) => cut.rect(-120, -110, 240, 220, 22, C.snow, { sh: 9 }) + `<svg x="-108" y="-98" width="216" height="196" viewBox="-108 -98 216 196">${art}</svg>`

/** A little set with a leg or an eye in it. */
const mini = (inside: string) => cut.rect(-46, -42, 92, 84, 13, P.walnut, { sh: 4 }) + rect(-37, -34, 74, 62, P.lip, 13) + `<svg x="-33" y="-30" width="66" height="54" viewBox="-33 -30 66 54">${rect(-40, -40, 80, 80, P.sky) + inside}</svg>` + `<circle cx="22" cy="35" r="4" fill="${P.brass}"/><circle cx="34" cy="35" r="4" fill="${P.brass}"/>`
const skateLeg = (x: number, c: string, r: number) => `<g transform="translate(${x} -34) rotate(${r})">${ln('M0 0V34', c, 13) + rect(-7, 32, 20, 13, '#FFF6E4', 5) + ln('M-9 49H16', '#DCE6EC', 3.5)}</g>`

/** Two more sets are coming on their cart. */
export const moreSets = (c1: string, c2: string, hair: string): string => frame(
  rect(-120, -110, 240, 230, P.wall) + `<circle cx="0" cy="-10" r="86" fill="#A98578" opacity=".6"/>` + rect(-120, 72, 240, 60, P.shelf) + rect(-120, 72, 240, 7, '#C28A60') +
  `<g transform="translate(6 -44) rotate(4)">${ln('M-8 -42L-22 -60M8 -42L20 -62', '#B9B4BE', 4)}${mini(`<circle cx="0" cy="2" r="21" fill="#F8CDA8"/><path d="M-23 -4C-24 -30 24 -30 23 -4Q0 -14 -23 -4Z" fill="${hair}"/><circle cx="-8" cy="4" r="3.500" fill="${C.ink}"/><circle cx="8" cy="4" r="3.500" fill="${C.ink}"/><ellipse cy="14" rx="4" ry="5" fill="#8c2f45"/>${ln('M-22 28Q0 16 22 28', c1, 16)}`)}</g>` +
  `<g transform="translate(0 32)">${mini(skateLeg(-9, c1, 10) + skateLeg(11, c2, -14))}</g>` + rect(-66, 74, 132, 9, '#A9764A', 4) + `<circle cx="-42" cy="87" r="10" fill="${C.ink}"/><circle cx="42" cy="87" r="10" fill="${C.ink}"/><circle cx="-42" cy="87" r="4" fill="#B9B4BE"/><circle cx="42" cy="87" r="4" fill="#B9B4BE"/>` +
  ln('M-104 -20H-74M-100 4H-66M-104 28H-76', '#E8D3C0', 6))

/** The shop from outside, with somebody's nose at the window. */
export const shopFront = (): string => {
  let stripes = ''
  for (let i = 0; i < 7; i++) stripes += `<path d="M${-98 + i * 28} -84H${-70 + i * 28}V-50Q${-84 + i * 28} -34 ${-98 + i * 28} -50Z" fill="${i % 2 ? '#F0DDBE' : C.tomato}"/>`
  const set = (x: number, y: number, art: string) => rect(x - 25, y - 24, 50, 47, P.walnut, 8) + `<svg x="${x - 19}" y="${y - 18}" width="38" height="33" viewBox="-19 -18 38 33">${rect(-20, -20, 40, 40, P.sky) + art}</svg>`
  const head = (hat: string, skin: string) => `<circle cx="0" cy="2" r="13" fill="${skin}"/>${hat}<circle cx="-5" cy="3" r="2" fill="${C.ink}"/><circle cx="5" cy="3" r="2" fill="${C.ink}"/>`
  return frame(
    rect(-120, -110, 240, 230, '#B79C94') + rect(-102, -80, 204, 136, '#6F4A50', 6) + rect(-88, -58, 176, 104, '#4A3340', 5) +
    set(-54, -14, head(`<path d="M-14 0C-15 -18 15 -18 14 0Z" fill="${C.tomato}"/>`, '#F4BE95')) + set(0, -14, head('<path d="M-14 0C-15 -18 15 -18 14 0Z" fill="#FF7FA6"/>', '#F8CDA8')) + set(54, -14, head('<path d="M-14 0C-15 -18 15 -18 14 0Z" fill="#F4836B"/>', '#EBAA7E')) +
    set(-54, 34, ln('M-7 -20V6M7 -20V6', '#E9503A', 9)) + set(0, 34, ln('M-7 -20L-2 6M7 -20L4 6', '#FFC93C', 9)) + set(54, 34, ln('M-7 -20L-12 4M7 -20V6', '#FF7FA6', 9)) + stripes +
    rect(-120, 60, 240, 60, '#9A8F9E') + rect(-120, 60, 240, 5, '#C5BCC8') +
    // Two baffled people from behind.
    [['#4E7CA8', C.tomato, -34], ['#D98C3F', '#CFC6D2', 32]].map(([coat, hat, x]) => `<g transform="translate(${x} 76)">${cut.path('M-20 26C-22 2 -14 -6 0 -6C14 -6 22 2 20 26Z', coat as string, { sh: 3 })}${ln('M14 2Q30 -8 12 -30', coat as string, 9)}<circle cx="0" cy="-20" r="16" fill="${darken('#EDB893', 0.02)}"/><path d="M-17 -20C-18 -42 18 -42 17 -20Q0 -14 -17 -20Z" fill="${hat}"/><circle cx="12" cy="-31" r="5" fill="#EDB893"/></g>`).join(''))
}
