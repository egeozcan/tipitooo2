import { C, cut, darken, lighten } from '../../kit'
import { P } from './palette'
import { PART_COLOR, PART_DARK, type Part } from './parts'

export const THINGS = ['hat', 'bow', 'shoes', 'moustache', 'glasses'] as const
export type ThingId = (typeof THINGS)[number]

const dot = (x: number, y: number, r: number, fill: string, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`
const line = (d: string, color: string, w: number, more = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`

/** A huge cherry on a brim of whipped cream. */
const hat = (): string => {
  const swirl = (y: number, w: number, h: number, fill: string) => {
    const n = 5, step = (w * 2) / n
    let d = `M${-w} ${y}`
    for (let i = 0; i < n; i++) d += `Q${-w + step * (i + 0.5)} ${y + h} ${-w + step * (i + 1)} ${y}`
    return cut.path(`${d}C${w + 16} ${y - h} ${w - 12} ${y - h * 1.5} 0 ${y - h * 1.5}C${-w + 12} ${y - h * 1.5} ${-w - 16} ${y - h} ${-w} ${y}Z`, fill, { sh: 4 })
  }
  return swirl(-11, 64, 15, P.cream) + line('M-50 -18Q-30 -8 -8 -14M10 -14Q34 -6 54 -18', P.cream2, 5) +
    swirl(-26, 46, 13, P.cream) + line('M-32 -32Q-12 -23 6 -28', P.cream2, 5) +
    line('M2 -80C5 -92 14 -98 26 -98', '#5f7d2e', 7) + cut.path('M18 -97C28 -114 50 -112 58 -100C46 -88 28 -87 18 -97Z', C.grass, { sh: 3 }) +
    cut.path('M0 -78C14 -90 40 -82 40 -54C40 -32 22 -24 0 -24C-22 -24 -40 -32 -40 -54C-40 -82 -14 -90 0 -78Z', P.cherry, { sh: 4 }) +
    `<path d="M0 -24C22 -24 40 -32 40 -54C40 -60 39 -65 37 -69C36 -46 18 -36 -36 -42C-28 -28 -16 -24 0 -24Z" fill="${darken(P.cherry, 0.2)}"/>` +
    `<ellipse cx="-18" cy="-63" rx="9" ry="13" fill="#fff" opacity=".75" transform="rotate(28 -18 -63)"/>` + dot(-5, -75, 4, '#fff', 'opacity=".75"')
}
/** Two fat loops of liquorice and a raspberry knot. */
const bow = (): string => {
  const loop = (s: number) => `<g transform="scale(${s} 1)">${cut.path('M8 -36C24 -62 48 -74 62 -66C72 -58 72 -14 62 -6C48 2 24 -10 8 -36Z', P.liquorice, { sh: 4 })}
    <path d="M20 -38C32 -52 46 -58 57 -56M20 -34C32 -20 46 -14 57 -16M26 -36H62" fill="none" stroke="${P.liquorice2}" stroke-width="6" stroke-linecap="round"/></g>`
  return `<g class="all">${loop(-1)}${loop(1)}${cut.circle(0, -36, 18, PART_DARK.face, { sh: 3 })}${[[-7, -42], [5, -44], [-9, -31], [2, -33], [10, -35], [-2, -24], [7, -26]].map(([x, y]) => dot(x, y, 5.4, lighten(PART_DARK.face, 0.28))).join('')}</g>`
}
/** A pair of almond slippers: thick chocolate soles and a raspberry on each turned-up toe. */
const shoes = (): string => {
  const one = (cls: string, x: number, y: number, fill: string) => `<g transform="translate(${x} ${y})"><g class="${cls}">
    ${cut.path('M-34 -6C-38 -26 -38 -46 -32 -54C-22 -60 -8 -58 -2 -52C4 -40 16 -36 30 -35C48 -33 58 -22 58 -6Z', fill, { sh: 4 })}
    <path d="M-36 -24C-36 -38 -35 -50 -32 -54C-28 -44 -20 -20 2 -6H-34Z" fill="${darken(fill, 0.1)}"/>
    <ellipse cx="-17" cy="-53" rx="16" ry="6.500" fill="${darken(P.chocolate, 0.25)}"/>
    ${line('M14 -28L9 -18M27 -28L24 -17M39 -25L38 -15', '#d3a364', 4.5)}
    <path d="M-38 -9H59C62 -2 58 1 52 1H10L4 -3H-8L-12 1H-32C-38 1 -40 -4 -38 -9Z" fill="${P.chocolate}"/>
    ${cut.circle(53, -34, 11, PART_COLOR.face, { sh: 2 })}${dot(49, -38, 3.6, '#fff', 'opacity=".75"')}</g></g>`
  return one('s2', -27, -10, '#eccf9c') + one('s1', 14, 0, '#fbe6bd')
}
/** Pistachio paste, twirled at the ends. */
const moustache = (): string => {
  const wing = (cls: string, s: number) => `<g class="${cls}"><g transform="scale(${s} 1)">
    ${cut.path('M-4 -38C10 -52 30 -46 40 -30C46 -20 56 -22 54 -32C53 -38 47 -38 46 -34C40 -42 52 -54 62 -46C76 -34 66 -6 40 -5C20 -4 4 -12 -4 -22Z', P.pistachio, { sh: 4 })}
    <path d="M-4 -22C4 -12 20 -4 40 -5C56 -6 66 -16 69 -27C60 -14 30 -10 -4 -28Z" fill="${P.pistachio3}" opacity=".75"/>
    ${line('M8 -38C18 -40 26 -34 32 -26', P.pistachio2, 6)}${[[14, -24], [30, -14], [56, -42], [44, -14]].map(([x, y]) => dot(x, y, 3, P.pistachio3)).join('')}</g></g>`
  return wing('m1', -1) + wing('m2', 1)
}
/** Two ring biscuits with panes of blue sugar. `wide` opens the eyes that live in them. */
const glasses = (): string => {
  const lens = (x: number, cls: string) => `<g transform="translate(${x} -34)">${cut.circle(0, 0, 32, P.biscuit, { sh: 4 })}
    <path d="M-31 6A32 32 0 0 0 31 6A33 24 0 0 1 -31 6Z" fill="${P.biscuit3}"/>
    ${[20, 75, 130, 185, 240, 295, 345].map(a => dot(+(26 * Math.cos(a / 57.3)).toFixed(1), +(26 * Math.sin(a / 57.3)).toFixed(1), 2.6, P.cream)).join('')}
    ${dot(0, 0, 19, '#d8f2fb')}<path d="M-15 11A19 19 0 0 0 18 -6L-15 11Z" fill="#b6e2f4"/>
    <g class="${cls}" visibility="hidden">${dot(0, 0, 18, '#fff')}<g class="pupil">${dot(0, 1, 9.5, C.ink)}${dot(3.4, -3, 3.3, '#fff')}</g></g>
    ${line('M-10 -8L-3 -14', '#fff', 5, 'opacity=".9"')}</g>`
  return line('M-12 -38Q0 -50 12 -38', P.liquorice, 9) + line('M-62 -40Q-70 -46 -74 -38M62 -40Q70 -46 74 -38', P.liquorice, 7) + lens(-35, 'eye1') + lens(35, 'eye2')
}

/** Every thing stands on 0,0 and grows upwards; about 130 wide. */
export const thingArt = (id: ThingId): string => ({ hat, bow, shoes, moustache, glasses })[id]()
/** Height of the art, the middle that a finger aims at, and how much of it is left when somebody sits on it. */
export const THING_SIZE: Record<ThingId, { h: number; mid: number; flat: number }> = {
  hat: { h: 98, mid: -48, flat: 28 }, bow: { h: 72, mid: -36, flat: 22 }, shoes: { h: 70, mid: -30, flat: 26 },
  moustache: { h: 54, mid: -28, flat: 18 }, glasses: { h: 68, mid: -34, flat: 20 },
}
/** The outermost points of the art, to know how much room a thing needs. */
export const THING_HULL: Record<ThingId, readonly (readonly [number, number])[]> = {
  hat: [[-68, 2], [68, 2], [-50, -48], [-40, -80], [26, -101], [58, -108], [60, -94]], bow: [[-70, -4], [70, -4], [-70, -70], [70, -70]], shoes: [[-66, 2], [74, 2], [-62, -65], [70, -48]],
  moustache: [[-71, -6], [71, -6], [-71, -50], [71, -50]], glasses: [[-74, -4], [74, -4], [-74, -66], [74, -66]],
}

/** What a part leaves on the counter; centred, about 110 × 80. Also the sign inside the halo of a wish. */
export function printArt(part: Part, color: string = PART_COLOR[part]): string {
  const dark = PART_DARK[part]
  if (part === 'popo') return `<ellipse cx="-25" rx="28" ry="33" fill="${color}"/><ellipse cx="25" rx="28" ry="33" fill="${color}"/>${line('M0 -22Q-5 0 0 22', dark, 5)}`
  if (part === 'head') return line('M-34 24C-54 -4 -32 -36 2 -34C34 -32 42 2 20 16C2 26 -18 12 -12 -4C-8 -14 6 -14 8 -4', color, 16)
  if (part === 'feet') return [-28, 28].map(x => `<ellipse cx="${x}" cy="10" rx="19" ry="25" fill="${color}"/>${[-15, 0, 15].map((t, i) => dot(x + t, i === 1 ? -25 : -20, 7.5, color)).join('')}`).join('')
  return dot(0, 2, 20, color) + dot(-36, -16, 9, color) + dot(36, -16, 9, color) + line('M-28 26Q0 46 28 26', color, 9)
}

/** The ring a wished thing wears: a pale disc, the colour of the part, and the sign of the part. */
export const haloArt = (part: Part): string => `<g class="ring">${cut.circle(0, 0, 71, PART_COLOR[part], { sh: 4 })}${dot(0, 0, 60, '#fffaf0')}
  ${[0, 45, 90, 135, 180, 225, 270, 315].map(a => dot(+(65.5 * Math.cos(a / 57.3)).toFixed(1), +(65.5 * Math.sin(a / 57.3)).toFixed(1), 3.6, '#fff')).join('')}</g>`
export const haloSign = (part: Part): string => `${cut.circle(0, 0, 31, '#fffaf0', { sh: 4 })}<circle r="28" fill="none" stroke="${PART_COLOR[part]}" stroke-width="6"/><g transform="scale(.42)">${printArt(part, PART_COLOR[part])}</g>`

/** A sprinkle on the counter. */
export const SPRINKLES = [C.tomato, C.marigold, C.teal, C.grape, C.rose, C.ocean, C.grass]
export const sprinkleArt = (color: string): string => cut.rect(-11, -4.500, 22, 9, 4.500, color, { sh: 3 }) + `<rect x="-7" y="-2.500" width="9" height="2.600" rx="1.300" fill="#fff" opacity=".6"/>`
