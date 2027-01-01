import { C, cut, star } from '../../kit'
import { rustemHead, cat } from './people'
import { glow, P, put, shade } from './palette'
import type { Load, VehicleId } from './vehicles'

// ---------------------------------------------------------------- the workshop's tools

/** The mirror seen from its edge: a slim striped pole from y = 0 down to y = h. Slim, because a Rüstem or a ladder may sit exactly behind it. */
export function post(h: number, id: string): string {
  let bands = ''
  for (let y = -40; y < h + 20; y += 40) bands += `<path d="M-12 ${y + 20}L12 ${y}V${y + 20}L-12 ${y + 40}Z" fill="${P.overalls}"/>`
  return `<clipPath id="${id}"><rect x="-9" y="0" width="18" height="${h}" rx="6"/></clipPath>` +
    `<path d="M-30 ${h - 10}H30" stroke="${P.dark}" stroke-width="14" stroke-linecap="round"/>${[-32, 32].map(x => cut.circle(x, h - 2, 13, P.tyre, { sh: 3 }) + `<circle cx="${x}" cy="${h - 2}" r="5" fill="${P.steel}"/>`).join('')}` +
    cut.rect(-9, 0, 18, h, 6, C.snow, { sh: 4 }) + `<g clip-path="url(#${id})">${bands}<rect x="-9" y="0" width="4" height="${h}" fill="#fff" opacity=".7"/></g>`
}
/** The yellow grip: a fat handle with two arrows, 120 × 110. */
export const grip = (): string =>
  cut.rect(-58, -44, 116, 88, 40, P.grip, { sh: 7 }) + `<rect x="-46" y="-36" width="92" height="22" rx="11" fill="#FFE08A"/>` +
  `<path d="M-22 -18L-42 2L-22 22M22 -18L42 2L22 22" stroke="#9A5B00" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M-8 -14V18M8 -14V18" stroke="#DB9A10" stroke-width="8" stroke-linecap="round"/>`
export const crank = (): string =>
  cut.circle(0, 0, 47, P.crank, { sh: 5 }) + `<circle r="33" fill="${C.snow}"/>` + [0, 120, 240].map(a => `<path d="M0 0V-36" stroke="${P.crank}" stroke-width="13" transform="rotate(${a})"/>`).join('') +
  `<circle r="15" fill="${shade(P.crank)}"/><circle cx="-4" cy="-4" r="4.500" fill="#9CC6FF"/><path d="M-32 -24A40 40 0 0 1 -6 -40" stroke="#9CC6FF" stroke-width="6" fill="none" stroke-linecap="round"/>` +
  cut.circle(27, -33, 17, P.lorry, { sh: 3 }) + `<circle cx="22" cy="-39" r="5" fill="#FF9A8C"/>`
/** A fat brass desk bell; the dome is one group so that it can be struck. 116 wide. */
export const bell = (): string =>
  cut.path('M-60 46Q-60 30 -44 30H44Q60 30 60 46V50Q60 56 52 56H-52Q-60 56 -60 50Z', P.dark, { sh: 5 }) + `<path d="M-46 38H30" stroke="#7B6C93" stroke-width="5" stroke-linecap="round"/>` +
  `<g class="dome">${cut.rect(-9, -52, 18, 24, 6, '#D98F12', { sh: 2 })}${cut.circle(0, -52, 13, P.lorry, { sh: 3 })}<circle cx="-4" cy="-56" r="4" fill="#FF9A8C"/>` +
  cut.path('M-54 30C-54 -18 -28 -38 0 -38C28 -38 54 -18 54 30Z', P.brass, { sh: 4 }) + `<path d="M54 30C54 -18 28 -38 0 -38C26 -28 34 0 32 30Z" fill="#E59B17"/><path d="M-40 16C-38 -8 -28 -20 -14 -26" stroke="#FFF0BD" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M-54 30H54V22H-54Z" fill="#D98F12"/></g>`
export const tyres = (): string => {
  const one = (y: number, dx: number, c: string) => cut.path(`M${-52 + dx} ${y}Q${-54 + dx} ${y - 19} ${-36 + dx} ${y - 19}H${36 + dx}Q${54 + dx} ${y - 19} ${52 + dx} ${y}Q${54 + dx} ${y + 19} ${36 + dx} ${y + 19}H${-36 + dx}Q${-54 + dx} ${y + 19} ${-52 + dx} ${y}Z`, P.tyre, { sh: 3 }) +
    [-34, -17, 0, 17, 34].map(x => `<path d="M${x + dx - 4} ${y - 15}l7 9M${x + dx - 4} ${y + 15}l7 -9" stroke="#6A6385" stroke-width="5" stroke-linecap="round"/>`).join('') + `<path d="M${-46 + dx} ${y}H${46 + dx}" stroke="${c}" stroke-width="7" stroke-linecap="round"/>`
  return one(38, 0, P.lorry) + one(1, 4, P.grip) + one(-36, -3, P.tractor)
}
/** A hammock between two ropes, 115 wide, hanging from the ceiling. 0,0 is the middle of the cloth. */
export const hammockBack = (): string => `<path d="M-54 -36L-44 -330M54 -36L44 -330" stroke="#B99A6B" stroke-width="7" stroke-linecap="round"/><circle cx="-54" cy="-36" r="8" fill="${P.brass}"/><circle cx="54" cy="-36" r="8" fill="${P.brass}"/>`
export const hammockFront = (sag = 0): string => {
  const d = `M-56 -38Q-48 ${22 + sag} 0 ${26 + sag}Q48 ${22 + sag} 56 -38Q40 ${-2 + sag} 0 ${2 + sag}Q-40 ${-2 + sag} -56 -38Z`
  return cut.path(d, '#FF8A70', { sh: 4 }) + `<path d="M-44 -14Q-36 ${10 + sag} -20 ${22 + sag}M-14 ${2 + sag}L-12 ${25 + sag}M16 ${2 + sag}L14 ${25 + sag}M44 -14Q36 ${10 + sag} 22 ${22 + sag}" stroke="#FFF3D9" stroke-width="7" stroke-linecap="round"/>` +
    [-44, -30, -14, 0, 14, 30, 44].map((x, i) => `<path d="M${x} ${[-2, 16, 25, 27, 25, 16, -2][i] + sag * 0.9}v13" stroke="${P.grip}" stroke-width="5" stroke-linecap="round"/>`).join('')
}
/** The hoist: a chain with a hook, hanging from the ceiling. */
export const hoist = (): string => {
  let c = ''
  for (let i = 0, y = 2; y > -330; i++, y -= 21) c += i % 2 ? `<path d="M0 ${y}V${y - 20}" stroke="#77738F" stroke-width="9" stroke-linecap="round"/>` : `<rect x="-9" y="${y - 24}" width="18" height="28" rx="9" fill="none" stroke="#9A97B0" stroke-width="6.500"/>`
  return c + cut.path('M-16 4H16V28Q16 34 10 34H-10Q-16 34 -16 28Z', P.grip, { sh: 2 }) + cut.stroke('M0 34V44Q24 50 21 68Q16 84 -3 80Q-17 76 -17 62', P.dark, 12, { sh: 3 })
}
/** The dust sheet: hangs from y = 0 down to h, w wide, 0,0 is its upper left corner. */
export function dustSheet(w: number, h: number): string {
  const folds = Math.max(3, Math.round(w / 90)), f = w / folds
  let d = `M0 14Q0 0 16 2`
  for (let i = 0; i < folds; i++) d += `Q${i * f + f / 2} ${i % 2 ? -12 : 20} ${(i + 1) * f} ${i % 2 ? 4 : -4}`
  d += `V${h}`
  for (let i = folds; i > 0; i--) d += `Q${i * f - f / 2} ${h + (i % 2 ? 20 : -14)} ${(i - 1) * f} ${h}`
  let lines = ''
  for (let i = 1; i < folds; i++) lines += `<path d="M${i * f} 22Q${i * f - 14} ${h / 2} ${i * f + 4} ${h - 20}" stroke="#D9CBB2" stroke-width="7" fill="none" stroke-linecap="round"/>`
  const spots: [number, number, number, string][] = [[0.16, 0.3, 24, P.overalls], [0.4, 0.68, 30, P.lorry], [0.62, 0.24, 20, P.grip], [0.82, 0.56, 26, P.crank], [0.28, 0.86, 15, P.tractor], [0.55, 0.45, 12, C.pink], [0.92, 0.2, 14, C.pink], [0.08, 0.62, 12, P.grip]]
  return cut.path(d + 'Z', '#F7EFDF', { sh: 7 }) + lines + spots.map(([x, y, r, c]) => `<circle cx="${x * w}" cy="${y * h}" r="${r}" fill="${c}"/><circle cx="${x * w + r * 1.1}" cy="${y * h + r * 0.9}" r="${r * 0.3}" fill="${c}"/><path d="M${x * w - r * 0.5} ${y * h + r * 0.6}v${r}" stroke="${c}" stroke-width="${r * 0.4}" stroke-linecap="round"/>`).join('')
}

// ---------------------------------------------------------------- outside

/** A customer seen from the front, 150 × 115, standing on 0,57: Rüstem in the windscreen, asleep until he is called. */
export function customer(id: VehicleId, awake: boolean, load: Load = 'melons'): string {
  const c = id === 'lorry' ? P.lorry : id === 'fire' ? P.fire : P.tractor, hat = id === 'lorry' ? 'cap' : id === 'fire' ? 'helmet' : 'straw'
  const head = put(0, -14, rustemHead({ hat, mood: awake ? 'happy' : 'sleepy' }), { s: 0.78, rot: awake ? 0 : 9 })
  const lamp = (x: number) => `<circle cx="${x}" cy="26" r="12" fill="${C.snow}"/><circle cx="${x}" cy="26" r="8" fill="${awake ? '#FFE27A' : '#B9B3C6'}"/>`
  const wheels = id === 'tractor' ? `${cut.rect(-74, -10, 30, 67, 13, P.tyre, { sh: 3 })}${cut.rect(44, -10, 30, 67, 13, P.tyre, { sh: 3 })}${[0, 14, 28, 42].map(y => `<path d="M-70 ${y}l20 6M70 ${y}l-20 6" stroke="#6A6385" stroke-width="5" stroke-linecap="round"/>`).join('')}`
    : cut.rect(-54, 24, 24, 33, 8, P.tyre, { sh: 3 }) + cut.rect(30, 24, 24, 33, 8, P.tyre, { sh: 3 })
  const top = id === 'lorry' ? (load === 'melons' ? cut.circle(-34, -52, 17, '#2F8F4E', { sh: 2 }) + cut.circle(34, -52, 17, '#2F8F4E', { sh: 2 }) : '') + cut.path('M-58 -48Q-30 -72 0 -72Q30 -72 58 -48Z', P.grip, { sh: 2 }) + `<circle cx="0" cy="-60" r="7" fill="#F0233F"/><circle cx="0" cy="-60" r="2.600" fill="#fff"/>`
    : id === 'fire' ? cut.rect(-52, -60, 22, 16, 6, P.crank, { sh: 2 }) + cut.rect(30, -60, 22, 16, 6, P.crank, { sh: 2 }) + `<path d="M-18 -50V-76M18 -50V-76M-18 -60H18M-18 -71H18" stroke="${P.gold}" stroke-width="6" stroke-linecap="round"/>` : ''
  const cab = id === 'tractor'
    ? cut.path('M-34 22Q-34 -2 0 -2Q34 -2 34 22V48H-34Z', c, { sh: 4 }) + put(0, -24, rustemHead({ hat, mood: awake ? 'happy' : 'sleepy' }), { s: 0.82, rot: awake ? 0 : 9 }) + cut.path('M-38 24Q-38 8 0 8Q38 8 38 24V50H-38Z', c, { sh: 3 }) + `<path d="M-8 30V46M8 30V46M0 30V46" stroke="${shade(shade(c))}" stroke-width="5" stroke-linecap="round"/>${lamp(-25)}${lamp(25)}`
    : cut.path('M-62 46V-34Q-62 -50 -46 -50H46Q62 -50 62 -34V46Z', c, { sh: 4 }) + `<path d="M-50 10V-30Q-50 -40 -40 -40H40Q50 -40 50 -30V10Z" fill="${P.dark}"/>${head}<path d="M-62 8H62V42Q62 48 54 48H-54Q-62 48 -62 42Z" fill="${c}"/><path d="M-62 8H62V13H-62Z" fill="${glow(c)}"/>${lamp(-43)}${lamp(43)}<path d="M-20 22H20M-20 32H20" stroke="${shade(shade(c))}" stroke-width="6" stroke-linecap="round"/>` + cut.rect(-58, 40, 116, 11, 5, P.steel, { sh: 1 })
  return `<ellipse cx="0" cy="57" rx="72" ry="9" fill="${C.ink}" opacity=".16"/>${wheels}${top}${cab}`
}
/** The cats' drum cart, 120 × 115, standing on 0,57. */
export const drumCart = (awake: boolean): string =>
  `<ellipse cx="0" cy="57" rx="62" ry="9" fill="${C.ink}" opacity=".16"/><path d="M40 30L70 6" stroke="${P.wood}" stroke-width="9" stroke-linecap="round"/>${cut.rect(-52, 22, 104, 15, 7, P.wood, { sh: 3 })}` +
  `${cut.circle(-30, 43, 15, P.tyre, { sh: 2 })}<circle cx="-30" cy="43" r="7" fill="${P.grip}"/>${cut.circle(30, 43, 15, P.tyre, { sh: 2 })}<circle cx="30" cy="43" r="7" fill="${P.grip}"/>` +
  cut.path('M-42 -16H42V20Q0 34 -42 20Z', P.lorry, { sh: 3 }) + `<path d="M-42 -12L-28 22L-14 -10L0 25L14 -10L28 22L42 -12" stroke="${P.grip}" stroke-width="5" fill="none" stroke-linejoin="round"/>` + cut.ellipse(0, -16, 43, 12, P.cream, { sh: 1 }) +
  put(awake ? -2 : 0, awake ? -46 : -36, cat(0, awake ? 'glad' : 'asleep'), { s: 0.62, rot: awake ? -4 : 12 })
export const lamppost = (h: number): string => `${cut.rect(-7, 0, 14, h, 6, P.dark, { sh: 3 })}<rect x="-16" y="${h - 14}" width="32" height="14" rx="5" fill="${P.dark}"/>${cut.path('M-26 -4H26L18 34H-18Z', '#FFE9A0', { sh: 2 })}<path d="M-26 -4H26L24 6H-24Z" fill="${P.dark}"/><path d="M-20 30H20" stroke="${P.dark}" stroke-width="7" stroke-linecap="round"/>`
/** A small parked car, 130 × 85, wheels on y = 0, nose to the right. */
export function smallCar(colour: string, mood: 'calm' | 'wow' | 'glad' = 'calm'): string {
  const eye = mood === 'glad' ? `<path d="M34 -40Q42 -52 50 -40" stroke="${C.ink}" stroke-width="5" fill="none" stroke-linecap="round"/>` : `<circle cx="42" cy="-43" r="${mood === 'wow' ? 12 : 10}" fill="#fff"/><circle cx="45" cy="-43" r="${mood === 'wow' ? 4.5 : 5.5}" fill="${C.ink}"/>`
  return `<ellipse cx="0" cy="1" rx="66" ry="8" fill="${C.ink}" opacity=".16"/>${cut.path('M-64 -18C-66 -50 -48 -52 -38 -54C-34 -80 -18 -86 4 -86C26 -86 34 -70 38 -58C58 -56 66 -46 65 -18Q64 -10 56 -10H-56Q-63 -10 -64 -18Z', colour, { sh: 4 })}
    <path d="M-27 -54Q-24 -75 -6 -76V-54ZM4 -54V-76Q22 -76 27 -56Z" fill="#DFF5FF"/><path d="M-60 -24H62" stroke="${glow(colour)}" stroke-width="7" stroke-linecap="round"/>${eye}
    <path d="M${mood === 'wow' ? '56 -26' : '50 -28'}q6 ${mood === 'wow' ? 0 : 6} 11 -1" stroke="${C.ink}" stroke-width="4" fill="none" stroke-linecap="round"/><g class="wiper"><path d="M30 -60L20 -86" stroke="${C.ink}" stroke-width="4.500" stroke-linecap="round"/></g>
    ${[-36, 36].map(x => cut.circle(x, -14, 16, P.tyre, { sh: 2 }) + `<circle cx="${x}" cy="-14" r="7" fill="${C.snow}"/>`).join('')}`
}
/** What the winner of the parade wears: n flowers on a slack string, w wide. */
export function garland(w: number): string {
  const n = Math.max(5, Math.round(w / 34)), sag = Math.min(46, w * 0.12)
  let s = `<path d="M${-w / 2} 0Q0 ${sag * 2} ${w / 2} 0" stroke="#2E8B57" stroke-width="9" fill="none" stroke-linecap="round"/>`
  for (let i = 0; i < n; i++) { const t = i / (n - 1); s += put((t - 0.5) * w, 4 * t * (1 - t) * sag, `<path d="${star(19, 6, 0.62, 7)}" fill="${[P.grip, '#FF7FA8', C.snow, '#F0233F'][i % 4]}"/><circle r="6" fill="${i % 4 ? P.grip : P.lorry}"/>`, { rot: i * 23 }) }
  return s
}
/** A floating z, drawn rather than written. */
export const zzz = (s = 1, colour: string = C.snow): string => `<path d="M${-9 * s} ${-10 * s}H${9 * s}L${-9 * s} ${10 * s}H${9 * s}" stroke="${colour}" stroke-width="${6 * s}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`

/** Two things on the floor that only tall phones show. */
export const toolbox = `<ellipse cx="0" cy="62" rx="104" ry="13" fill="#2b2657" opacity=".14"/><path d="M-34 -28V-56H34V-28" stroke="${P.dark}" stroke-width="13" fill="none" stroke-linejoin="round" stroke-linecap="round"/>` + cut.rect(-90, -28, 180, 90, 14, P.lorry, { sh: 5 }) + `<rect x="-90" y="6" width="180" height="12" fill="${shade(P.lorry)}"/>` + cut.rect(-16, -2, 32, 30, 7, P.grip, { sh: 2 }) + `<path d="M-74 -14H-30" stroke="#FF9A8C" stroke-width="8" stroke-linecap="round"/>`
export const cone = `<ellipse cx="0" cy="48" rx="60" ry="11" fill="#2b2657" opacity=".14"/>` + cut.rect(-50, 30, 100, 18, 8, P.dark, { sh: 3 }) + cut.path('M-34 32L-9 -62Q0 -74 9 -62L34 32Z', '#F58A2E', { sh: 4 }) + `<path d="M-20 -20H20L26 4H-26Z" fill="${P.cream}"/>`
