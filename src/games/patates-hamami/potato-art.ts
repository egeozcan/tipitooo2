import { C, cut, face, smooth, star, type Mood, type Pts } from '../../kit'
import { P } from './palette'

/**
 * Six potatoes, each with its own lumps and one odd detail. They stand on 0,0 and are about 100 wide and 115 high.
 * Every moving part is a group marked `data-p`; `potato.ts` moves them.
 */
const RIGHT: Pts[] = [
  [[8, -114], [27, -108], [40, -92], [45, -70], [51, -44], [46, -18], [22, -5]],
  [[16, -118], [34, -108], [42, -88], [51, -66], [50, -38], [40, -14], [18, -5]],
  [[10, -107], [32, -101], [47, -84], [53, -58], [51, -34], [43, -14], [22, -5]],
  [[12, -112], [32, -112], [46, -96], [44, -72], [50, -46], [46, -18], [20, -5]],
  [[2, -113], [24, -110], [42, -94], [50, -72], [46, -46], [42, -18], [18, -5]],
  [[10, -115], [32, -108], [45, -90], [50, -66], [47, -40], [42, -16], [18, -5]],
]
const LEFT: Pts[] = [
  [[-22, -5], [-45, -17], [-52, -42], [-46, -68], [-42, -90], [-29, -107], [-10, -114]],
  [[-18, -5], [-42, -15], [-51, -40], [-46, -66], [-42, -88], [-26, -107], [-4, -117]],
  [[-22, -5], [-44, -14], [-52, -36], [-53, -60], [-46, -84], [-32, -100], [-12, -107]],
  [[-20, -5], [-44, -16], [-52, -42], [-48, -66], [-44, -88], [-30, -105], [-8, -109]],
  [[-20, -5], [-44, -16], [-50, -40], [-50, -64], [-46, -86], [-34, -103], [-16, -112]],
  [[-18, -5], [-41, -14], [-48, -38], [-52, -62], [-45, -88], [-31, -106], [-10, -115]],
]
export const KINDS = RIGHT.length
const outline = (i: number) => smooth([...RIGHT[i], ...LEFT[i]])
const id = (i: number) => `patates-hamami-b${i}`
/** Clip paths of the six outlines, for mud and shading. */
export const potatoDefs = (): string => RIGHT.map((_, i) => `<clipPath id="patates-hamami-b${i}"><path d="${outline(i)}"/></clipPath>`).join('')

const dot = (x: number, y: number, r: number, c: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const line = (d: string, c: string, w: number) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`

/** One odd thing about each of them, so that a child can say "the one with the plaster". */
const ODD: readonly string[] = [
  // a sprout behind the ear
  line('M-40 -96Q-50 -108 -47 -120', P.leaf2, 4) + `<path d="M-47 -118Q-66 -118 -66 -132Q-50 -134 -47 -118ZM-47 -118Q-46 -136 -32 -136Q-32 -122 -47 -118Z" fill="${P.leaf}"/>`,
  // freckles
  [[-31, -58], [-25, -52], [-35, -51], [31, -58], [25, -52], [35, -51]].map(([x, y]) => dot(x, y, 2.4, '#b97f3f')).join(''),
  // a plaster on the forehead
  `<g transform="translate(26 -96) rotate(38)"><rect x="-13" y="-5.5" width="26" height="11" rx="5.5" fill="#ffc7b0"/><rect x="-5" y="-5.5" width="10" height="11" fill="#ffab8f"/></g>`,
  // one curl
  line('M22 -110Q32 -130 44 -122Q50 -112 40 -110Q34 -112 38 -118', '#9a6430', 4.5),
  // lashes
  line('M-28 -84L-34 -89M-22 -87L-25 -94M28 -84L34 -89M22 -87L25 -94', C.ink, 3),
  // bushy eyebrows
  line('M-30 -91Q-22 -99 -12 -93M30 -91Q22 -99 12 -93', '#b5813f', 6.5),
]

export type Look = Mood | 'gulp' | 'dizzy'
/** The face, centred on 0,0. Gulping eyes are twice as big and look down through the floor. */
export function potatoFace(look: Look, dir: [number, number] = [0, 0]): string {
  if (look === 'gulp') {
    const eye = (x: number) => `<circle cx="${x}" cy="-8" r="14" fill="#fff"/><circle cx="${x + dir[0] * 5}" cy="${-8 + dir[1] * 6}" r="6.5" fill="${C.ink}"/><circle cx="${x + dir[0] * 5 + 2}" cy="${-10.5 + dir[1] * 6}" r="2.2" fill="#fff"/>`
    return eye(-17) + eye(17) + line('M-27 -27Q-19 -33 -12 -29M27 -27Q19 -33 12 -29', C.ink, 4) + line('M-8 15Q-4 10 0 15Q4 20 8 15', C.ink, 4.5)
  }
  if (look === 'dizzy') {
    const swirl = (x: number) => line(`M${x} -7q3 -3 4 1q0 5 -5 5q-7 -1 -6 -8q2 -7 9 -6q8 2 7 10`, C.ink, 3.4)
    return swirl(-18) + swirl(18) + `<ellipse cx="0" cy="13" rx="6" ry="7" fill="#8c2f45"/>`
  }
  return face(look, 0.88, { look: dir, cheeks: P.cheek })
}

/** Sat in the mud up to the belly; one splat on the forehead runs down the side, a small one sits on the other. */
const SPLAT = smooth([[-54, -103], [-44, -103], [-39, -113], [-29, -107], [-17, -116], [-12, -105], [2, -106], [0, -96], [-10, -95], [-13, -86], [-18, -86], [-20, -96], [-27, -94], [-32, -90], [-34, -72], [-39, -62], [-44, -72], [-43, -88], [-52, -91]])
const mud = (clip: string): string => `<g clip-path="url(#${clip})">
    <path d="M-64 -47Q-54 -56 -48 -44Q-44 -33 -33 -36Q-23 -42 -15 -33Q-9 -18 -2 -29Q6 -37 14 -31Q22 -25 27 -32Q33 -42 42 -36Q50 -36 64 -50V10H-64Z" fill="${P.mud}"/>
    <path d="${SPLAT}M60 -74Q50 -72 47 -78Q45 -84 38 -85Q31 -90 38 -95Q46 -94 48 -104H60Z" fill="${P.mud}"/>
    <path d="M-42 -102Q-34 -108 -26 -102Q-34 -98 -42 -97ZM-40 -86Q-37 -80 -38 -72Q-42 -78 -42 -86ZM-46 -32Q-38 -23 -26 -25Q-34 -14 -47 -17ZM8 -16Q24 -12 40 -24Q42 -10 24 -7Z" fill="${P.mud2}"/>
  </g>` +
  dot(27, -44, 4.5, P.mud) + dot(38, -47, 3, P.mud) + dot(-16, -45, 3.6, P.mud) + dot(43, -89, 2.4, P.mud2)

/** The bath towel of everybody who is clean: wrapped round the belly, striped along the hem, with a fringe. */
const towel = (): string => {
  const row = (y: number, sag: number, w: number) => `${-w} ${y}Q0 ${y + sag * 2} ${w} ${y}`
  const band = (y0: number, y1: number, w0: number, w1: number, c: string) => `<path d="M${row(y0, 5, w0)}L${w1} ${y1}Q0 ${y1 + 12} ${-w1} ${y1}Z" fill="${c}"/>`
  const fringe = Array.from({ length: 13 }, (_, i) => { const t = i / 12 - 0.5; return `M${(t * 88).toFixed(1)} ${(-3 - t * t * 24).toFixed(1)}v5` }).join('')
  return line(fringe, P.cream, 3.4) + cut.path(`M${row(-34, 5, 52.5)}L47 -9Q0 3 -47 -9Z`, P.towel, { sh: 3 }) +
    band(-26, -21, 51.5, 50.5, P.cream) + band(-17, -14, 49.5, 48.8, P.cream) + line(`M${row(-34, 5, 52.5)}`, '#8fd0d8', 4.5) +
    `<g transform="translate(26 -27) rotate(10)">${cut.path('M-10 -5H8L12 22H-7Z', '#4aa3b3', { sh: 2 })}<path d="M-8.600 6L9.800 6L10.600 11H-8ZM-7.500 15H11.200" fill="${P.cream}"/>${line('M-5 23v4M2 23v4M9 23v4', P.cream, 3)}</g>`
}
/** Seven puffs of foam round the chin. */
const beard = (): string => {
  const puffs = [[-34, -58, 9], [-27, -45, 11], [-14, -37, 12], [1, -33, 13], [16, -37, 12], [28, -45, 11], [35, -58, 9]]
  return `<g opacity=".14" transform="translate(1 4)">${puffs.map(([x, y, r]) => dot(x, y, r, C.ink)).join('')}</g>` +
    puffs.map(([x, y, r]) => dot(x, y, r, P.foam2)).join('') + puffs.map(([x, y, r]) => dot(x - r * 0.15, y - r * 0.18, r * 0.74, '#fff')).join('')
}
const arm = (side: 1 | -1) =>
  cut.stroke(`M0 0Q${9 * side} 9 ${8 * side} 21`, P.potato2, 13, { sh: 3 }) + cut.circle(8 * side, 25, 9, P.potato2, { sh: 0 }) + dot(6.5 * side, 22.5, 4, P.potato)
/** Most of the leg hides behind the body; it only shows when somebody stands on his head. */
const leg = (side: 1 | -1) => line('M0 -9V-36', P.potato2, 14) + cut.path(`M${-9 * side} 1Q${-11 * side} -11 0 -12Q${7 * side} -12 ${11 * side} -8Q${19 * side} -7 ${18 * side} 1Z`, P.potato2, { sh: 3 })

const skin = (kind: number, clip: string): string => cut.path(outline(kind), P.potato) +
  `<g clip-path="url(#${clip})"><path d="M54 -110C50 -62 56 -20 -20 -4L60 10L70 -110Z" fill="${P.potato2}" opacity=".8"/><ellipse cx="-20" cy="-98" rx="19" ry="8" fill="${P.potatoLight}" transform="rotate(-24 -20 -98)"/></g>` +
  dot(-37, -40, 3, P.potato2) + dot(12, -101, 3, P.potato2)
const part = (name: string, art = '', more = '') => `<g data-p="${name}" ${more}>${art}</g>`

/** Where each accessory sits, before anything moves. */
export const WORN = {
  bow: [0, -37, 0], moustache: [0, -57, 0], glasses: [0, -75.5, 0], flower: [37, -101, 12], hat: [0, -117, -5],
} as const

/** Everything of one potato. The parts that depend on its state start out empty. */
export const potatoArt = (kind: number): string =>
  part('spin', part('body',
    part('chosen') +
    part('legL', leg(-1)) + part('legR', leg(1)) +
    skin(kind, id(kind)) +
    part('mud', mud(id(kind))) +
    part('towel', towel()) +
    ODD[kind] +
    part('glow') + part('face') + part('shine', line('M-39 -74Q-38 -92 -25 -101', '#fff', 6) + dot(-40, -63, 3.4, '#fff')) +
    part('wear') +
    part('beard', beard()) +
    part('armL', arm(-1)) + part('armR', arm(1))) +
    part('over'))
/** A picture of a potato that does not move, for the menu. `clip` is the id of a clip path that no other picture uses. */
export function stillPotato(o: { clip: string; muddy?: boolean; bearded?: boolean; arms: number; legs?: number; face: string; worn: string }): string {
  const { arms, legs = 0 } = o
  return `<clipPath id="${o.clip}"><path d="${outline(0)}"/></clipPath>` +
    `<g transform="translate(-19 -12) rotate(${legs}) translate(0 16)">${leg(-1)}</g><g transform="translate(19 -12) rotate(${-legs}) translate(0 16)">${leg(1)}</g>` +
    skin(0, o.clip) + (o.muddy ? mud(o.clip) : towel()) + ODD[0] + `<g transform="translate(0 -70)">${o.face}</g>` +
    (o.muddy ? '' : line('M-39 -74Q-38 -92 -25 -101', '#fff', 6)) + (o.bearded ? beard() : '') + o.worn +
    `<g transform="translate(-45 -52) rotate(${arms}) scale(1 1.45)">${arm(-1)}</g><g transform="translate(45 -52) rotate(${-arms}) scale(1 1.45)">${arm(1)}</g>`
}
/** The four-pointed twinkle of something very clean. */
export const twinkle = (r: number, c: string = '#fff'): string => `<path d="${star(r, 4, 0.34, r * 0.1)}" fill="${c}"/>`
