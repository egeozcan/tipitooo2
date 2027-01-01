import { cut, darken, smooth } from '../../kit'
import { P } from './palette'
import type { Who } from './rig'

/** What somebody wears. Everything is drawn around the middle of the body or of the head, in the units of `rig.ts`. */
interface Look {
  torso: string
  /** Swimsuit legs: colour and how far down they reach (0…1). */
  legs?: [string, number]
  /** Behind and in front of the head, without the hat. */
  back: string; front: string
  /** Hair, ears and noses that change the outline: bare shapes, coloured by whoever uses them. */
  solid: string
  face: { y: number; size: number; gap: number; x?: number }
  /** Painted over the face: a moustache, a nose. */
  over?: string
}
export interface Hat { art: string; solid: string }

const sh = { sh: 2.5 }
const daisy = (x: number, y: number, r: number, petal: string, mid: string = P.sun) =>
  `<g transform="translate(${x} ${y})"><path d="${smooth([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => { const a = (i / 10) * Math.PI * 2, k = i % 2 ? r * 0.55 : r * 1.1; return [Math.cos(a) * k, Math.sin(a) * k] as const }))}" fill="${petal}"/><circle r="${r * 0.36}" fill="${mid}"/></g>`

const NINE_BODY = 'M-17 -29C-8 -33 8 -33 17 -29C26 -14 29 14 22 27C12 34 -12 34 -22 27C-29 14 -26 -14 -17 -29Z'
const ROUND = 'M0 -41C27 -41 43 -22 43 1C43 27 25 41 0 41C-25 41 -43 27 -43 1C-43 -22 -27 -41 0 -41Z'
const spiral = (() => {
  const pts: [number, number][] = []
  for (let i = 0; i <= 44; i++) { const a = i * 0.36, r = 3 + i * 0.78; pts.push([Math.cos(a) * r, Math.sin(a) * r * 0.95]) }
  return smooth(pts, false)
})()
const bolt = (x: number, y: number, k: number) => `<path transform="translate(${x} ${y}) scale(${k})" d="M4 -14L-9 3H-1L-5 15L9 -3H1Z" fill="${P.sun}" stroke="${P.sun}" stroke-width="2" stroke-linejoin="round"/>`
const stripes = (w: number, h: number, ys: number[], c: string, width: number) =>
  ys.map(y => { const x = w * Math.sqrt(1 - (y / h) ** 2) - 1.5; return `<path d="M${-x} ${y}Q0 ${y + 7} ${x} ${y}" fill="none" stroke="${c}" stroke-width="${width}"/>` }).join('')
const dots = (list: [number, number][], c: string, r = 2.6) => list.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('')

export const LOOKS: Record<Who, Look> = {
  // Lightning Granny: a bolt on her suit, white curls that no cap can hold.
  nine: {
    torso: cut.path(NINE_BODY, '#F9CDAA', sh)
      + `<path d="M-20 -24Q-15 -28 -12 -28Q-10 -12 0 -12Q10 -12 12 -28Q15 -28 20 -24C27 -10 29 14 22 27C12 34 -12 34 -22 27C-29 14 -27 -10 -20 -24Z" fill="${P.navy}"/>`
      + bolt(0, 5, 0.95)
      + `<path d="M-25 17Q-28 28 -25 33Q-18 38 -13 32Q-7 39 0 33Q7 39 13 32Q18 38 25 33Q28 28 25 17Q0 27 -25 17Z" fill="#36578A"/>`,
    back: `<g fill="#FFFDF7"><circle cx="-23" cy="10" r="8"/><circle cx="-25" cy="0" r="7"/><circle cx="23" cy="10" r="8"/><circle cx="25" cy="0" r="7"/></g>`,
    front: '',
    solid: '<circle cx="-23" cy="10" r="8"/><circle cx="-25" cy="0" r="7"/><circle cx="23" cy="10" r="8"/><circle cx="25" cy="0" r="7"/>',
    face: { y: 4, size: 0.62, gap: 17 },
  },
  // Stork Halit: a beak of a nose, and trunks pulled up to his armpits.
  halit: {
    torso: cut.path('M-11 -24C-5 -27 5 -27 11 -24C17 -14 17 12 12 22C6 26 -6 26 -12 22C-17 12 -17 -14 -11 -24Z', '#E3A272', sh)
      + `<path d="M-15 -12Q0 -7 15 -12C17 0 16 14 13 23C6 28 -6 28 -13 23C-16 14 -17 0 -15 -12Z" fill="#FF8A1F"/><path d="M-15 -12Q0 -7 15 -12L15 -6Q0 -1 -15 -6Z" fill="#FFF6E6"/><path d="M-1 -4Q-6 8 -4 12M1 -4Q5 6 5 10" stroke="#FFF6E6" stroke-width="2" fill="none" stroke-linecap="round"/>`,
    legs: ['#FF8A1F', 0.34],
    back: `<ellipse cx="-19" cy="3" rx="5" ry="6" fill="#D48F5F"/><ellipse cx="18" cy="3" rx="5" ry="6" fill="#D48F5F"/>`,
    front: '',
    solid: '<ellipse cx="-19" cy="3" rx="5" ry="6"/><path d="M4 0Q20 -1 33 9Q35 12 31 12Q16 13 4 9Z"/>',
    face: { x: -2, y: 4, size: 0.55, gap: 14 },
    over: cut.path('M3 0Q20 -2 33 8Q36 12 31 12Q16 14 4 10Q-3 5 3 0Z', '#F07F4F', { sh: 2 }) + `<path d="M7 3Q18 2 26 7" stroke="#FFB48A" stroke-width="2.5" fill="none" stroke-linecap="round"/>`,
  },
  // Spinning-top Auntie: a spiral that goes round when she does.
  topac: {
    torso: cut.path(ROUND, P.magenta, sh)
      + `<path d="M-30 -28Q0 -14 30 -28Q20 -41 0 -41Q-20 -41 -30 -28Z" fill="#F4B891"/>`
      + `<path class="spiral" d="${spiral}" transform="translate(0 7)" fill="none" stroke="${P.cream}" stroke-width="5.5" stroke-linecap="round"/>`,
    back: `<g fill="#4A2A3F"><circle cx="-21" cy="6" r="9"/><circle cx="21" cy="6" r="9"/><circle cx="-23" cy="-5" r="8"/><circle cx="23" cy="-5" r="8"/></g>`,
    front: `<circle cx="-22" cy="17" r="4" fill="${P.sun}"/><circle cx="22" cy="17" r="4" fill="${P.sun}"/>`,
    solid: '<circle cx="-21" cy="6" r="9"/><circle cx="21" cy="6" r="9"/><circle cx="-23" cy="-5" r="8"/><circle cx="23" cy="-5" r="8"/>',
    face: { y: 4, size: 0.58, gap: 16 },
  },
  // Uncle with the newspaper: there is more moustache than face.
  amca: {
    torso: cut.path('M0 -35C22 -35 35 -18 35 3C35 25 20 35 0 35C-20 35 -35 25 -35 3C-35 -18 -22 -35 0 -35Z', P.cream, sh)
      + stripes(35, 36, [-15, -1, 13, 26], '#3F6FB5', 7)
      + `<path d="M-19 -29Q0 -20 19 -29Q10 -35 0 -35Q-10 -35 -19 -29Z" fill="#DB9F72"/>`,
    legs: ['#3F6FB5', 0.24],
    back: `<g fill="#8C8698"><circle cx="-22" cy="2" r="8"/><circle cx="22" cy="2" r="8"/></g>`,
    front: '',
    solid: '<circle cx="-22" cy="2" r="8"/><circle cx="22" cy="2" r="8"/><path d="M0 7C7 3 19 4 27 13C17 20 6 19 0 14C-6 19 -17 20 -27 13C-19 4 -7 3 0 7Z"/>',
    face: { y: 1, size: 0.56, gap: 16 },
    over: cut.ellipse(0, 5, 7, 5.5, '#E8895F', { sh: 1.5 }) + cut.path('M0 8C7 4 19 5 27 14C17 21 6 20 0 15C-6 20 -17 21 -27 14C-19 5 -7 4 0 8Z', '#5D5768', { sh: 2 }),
  },
  // Little Defne and her lolly.
  defne: {
    torso: cut.path('M-10 -19C-4 -22 4 -22 10 -19C17 -6 18 12 14 19C7 23 -7 23 -14 19C-18 12 -17 -6 -10 -19Z', '#FAD3B3', sh)
      + `<path d="M-13 -12Q-9 -15 -7 -18Q0 -6 7 -18Q9 -15 13 -12C17 -2 18 12 14 19C7 23 -7 23 -14 19C-18 12 -17 -2 -13 -12Z" fill="#2FB98A"/>`
      + `<path d="M-17 6Q-22 14 -19 18Q-13 23 -9 17Q-4 23 0 18Q4 23 9 17Q13 23 19 18Q22 14 17 6Q0 13 -17 6Z" fill="#7BE0BC"/>` + dots([[-6, 0], [6, 0], [0, 5]], P.cream, 2),
    back: `<g fill="#9A5B33"><path d="M-18 -4C-34 -14 -42 2 -35 16C-31 20 -27 16 -28 11C-26 4 -22 4 -18 6Z"/><path d="M18 -4C34 -14 42 2 35 16C31 20 27 16 28 11C26 4 22 4 18 6Z"/></g>`,
    front: `<path d="M-23 -4C-22 -20 -10 -25 0 -25C10 -25 22 -20 23 -4C14 -6 8 -12 4 -16C-2 -9 -12 -5 -23 -4Z" fill="#9A5B33"/>`,
    solid: '<path d="M-18 -4C-34 -14 -42 2 -35 16C-31 20 -27 16 -28 11C-26 4 -22 4 -18 6Z"/><path d="M18 -4C34 -14 42 2 35 16C31 20 27 16 28 11C26 4 22 4 18 6Z"/>',
    face: { y: 5, size: 0.6, gap: 16 },
  },
  // The lady in the straw hat.
  hanim: {
    torso: cut.path('M-14 -29C-6 -32 6 -32 14 -29C21 -14 24 14 19 27C10 33 -10 33 -19 27C-24 14 -21 -14 -14 -29Z', '#C78B5F', sh)
      + `<path d="M-15 -18Q-8 -12 0 -18Q8 -12 15 -18C22 -4 24 16 19 27C10 33 -10 33 -19 27C-24 16 -22 -4 -15 -18Z" fill="#7C5BD0"/>` + dots([[-9, -6], [8, -7], [0, 4], [-13, 10], [13, 10], [-4, 19], [9, 21]], '#FFE2F0', 2.8),
    back: `<path d="M-25 -6C-34 16 -28 26 -17 24L17 24C28 26 34 16 25 -6Z" fill="#33223F"/>`,
    front: '',
    solid: '<path d="M-25 -6C-34 16 -28 26 -17 24L17 24C28 26 34 16 25 -6Z"/>',
    face: { y: 4, size: 0.58, gap: 16 },
  },
}

/** Hats are drawn for a head of radius 24. In the end everybody wears somebody else's. */
const BRIM = 'M-42 -9C-33 -16 -18 -13 0 -13C18 -13 33 -16 42 -9C26 -4 -26 -4 -42 -9Z'
const CAP = 'M-26 -5C-28 -26 -13 -32 0 -32C13 -32 28 -26 26 -5C14 -11 -14 -11 -26 -5Z'
export const HATS: Record<Who, Hat> = {
  nine: {
    art: cut.path(CAP, P.sun, sh) + `<path d="M-26 -5C-14 -11 14 -11 26 -5L26 -10C14 -16 -14 -16 -26 -10Z" fill="#F0A92E"/>` + daisy(-13, -22, 6.5, P.coral, P.cream) + daisy(1, -26, 7, P.cream, P.coral) + daisy(14, -21, 6.5, P.magenta, P.cream),
    solid: `<path d="${CAP}"/>`,
  },
  halit: {
    art: cut.path('M-21 -4C-21 -20 -14 -32 -2 -42C8 -49 20 -44 21 -37C14 -36 15 -27 18 -19C20 -14 21 -9 21 -4C10 -9 -10 -9 -21 -4Z', P.aqua, sh) + `<path d="M-19 -17C-8 -23 8 -24 18 -19M-11 -32C-3 -36 5 -37 14 -33" fill="none" stroke="${P.cream}" stroke-width="4.500"/><path d="M-21 -4C-10 -9 10 -9 21 -4L21 -9C10 -14 -10 -14 -21 -9Z" fill="${P.deep}"/>`,
    solid: '<path d="M-21 -4C-21 -20 -14 -32 -2 -42C8 -49 20 -44 21 -37C14 -36 15 -27 18 -19C20 -14 21 -9 21 -4C10 -9 -10 -9 -21 -4Z"/>',
  },
  topac: {
    art: cut.path('M-4 -30L-3 -40Q0 -44 3 -40L4 -30Z', P.sun, { sh: 1.5 }) + cut.path('M-25 -5C-26 -22 -12 -32 0 -32C12 -32 26 -22 25 -5C14 -11 -14 -11 -25 -5Z', P.magenta, sh) + `<path d="M-15 -26Q0 -14 17 -25M-24 -14Q0 -3 24 -14" fill="none" stroke="${P.cream}" stroke-width="4.500" stroke-linecap="round"/>`,
    solid: '<path d="M-4 -30L-3 -40Q0 -44 3 -40L4 -30Z"/><path d="M-25 -5C-26 -22 -12 -32 0 -32C12 -32 26 -22 25 -5C14 -11 -14 -11 -25 -5Z"/>',
  },
  amca: {
    art: cut.path('M-31 -8L-17 -17L0 -42L17 -17L31 -8C14 -14 -14 -14 -31 -8Z', '#F3EFE2', sh) + `<path d="M0 -42L17 -17L31 -8Q16 -13 0 -13Z" fill="#D9D3C2"/><path d="M-19 -15L-9 -17M-12 -21L-5 -23M5 -20L12 -17M4 -27L8 -24" stroke="#8C8698" stroke-width="2.500" stroke-linecap="round"/>`,
    solid: '<path d="M-31 -8L-17 -17L0 -42L17 -17L31 -8C14 -14 -14 -14 -31 -8Z"/>',
  },
  defne: {
    art: cut.path('M-18 -12C-18 -28 -10 -33 0 -33C10 -33 18 -28 18 -12Z', P.coral, sh) + cut.path('M-30 -7C-26 -17 -14 -16 0 -16C14 -16 26 -17 30 -7C18 -3 -18 -3 -30 -7Z', '#FF8F7E', { sh: 2 }) + dots([[-9, -23], [1, -28], [10, -22], [0, -20]], P.cream, 2.6),
    solid: '<path d="M-18 -12C-18 -28 -10 -33 0 -33C10 -33 18 -28 18 -12Z"/><path d="M-30 -7C-26 -17 -14 -16 0 -16C14 -16 26 -17 30 -7C18 -3 -18 -3 -30 -7Z"/>',
  },
  hanim: {
    art: `<g transform="translate(0 -6)">` + cut.path('M-19 -10C-19 -28 -10 -34 0 -34C10 -34 19 -28 19 -10Z', '#F2C76B', sh) + `<path d="M-19 -12C-19 -17 -18 -20 -18 -22Q0 -16 18 -22C18 -20 19 -17 19 -12Q0 -7 -19 -12Z" fill="${P.coral}"/>` + cut.path(BRIM, '#FFDB8A', { sh: 2.5 }) + `<path d="M-32 -8C-18 -12 18 -12 32 -8" fill="none" stroke="#E0AE4E" stroke-width="2"/>` + daisy(13, -18, 7, P.cream) + '</g>',
    solid: `<g transform="translate(0 -6)"><path d="M-19 -10C-19 -28 -10 -34 0 -34C10 -34 19 -28 19 -10Z"/><path d="${BRIM}"/></g>`,
  },
}
/** Her swimming goggles; the eyes of the house face look through them. */
export const goggles = (gap: number, r = 11): string =>
  `<path d="M${-gap - 13} ${-2}Q0 ${-10} ${gap + 13} ${-2}" fill="none" stroke="${darken(P.coral, 0.15)}" stroke-width="5"/>`
  + [-gap, gap].map(x => `<circle cx="${x}" cy="0" r="${r}" fill="${P.coral}"/><circle cx="${x}" cy="0" r="${r - 3}" fill="#E4FBFA"/>`).join('')
/** Defne's ice lolly, stick down, with a bite taken. Its stick ends at 0,0. */
export const lolly = (k = 1): string => `<g transform="scale(${k})">${cut.rect(-3, -16, 6, 18, 3, P.wood, { sh: 2 })}${cut.path('M-12 -14V-36C-12 -46 -6 -50 0 -50C3 -50 5 -49 7 -47C4 -44 7 -40 12 -41V-14Q12 -11 9 -11H-9Q-12 -11 -12 -14Z', '#FF5D8F', { sh: 3 })}<path d="M-12 -24H12V-14Q12 -11 9 -11H-9Q-12 -11 -12 -14Z" fill="${P.sun}"/><path d="M-7 -38Q-7 -43 -3 -44" stroke="#FFC2D4" stroke-width="3.500" fill="none" stroke-linecap="round"/></g>`
/** The paper that Amca never gets to read. */
export const newspaper = cut.path('M-46 -26L0 -20L46 -26L48 26L0 32L-48 26Z', '#FBF8EE', { sh: 3 }) + `<path d="M0 -20L46 -26L48 26L0 32Z" fill="#EDE7D6"/><path d="M-38 -15L-8 -11" stroke="${P.navy}" stroke-width="7" stroke-linecap="round"/><path d="M-38 -2L-8 1M-38 7L-8 10M-38 16L-20 18M8 -11L38 -15M30 1L38 0M30 9L38 8M8 20L38 17" stroke="#A9A494" stroke-width="3.500" stroke-linecap="round"/><path d="M8 -3L24 -5V12L8 14Z" fill="${P.aqua}"/><circle cx="16" cy="4" r="4" fill="${P.sun}"/>`
/** One layer of torn paper around the waist. */
export const tutu = (w: number, layer: number): string => {
  const rx = w + 20 + layer * 5, pts: [number, number][] = [], n = 22
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, k = i % 2 ? 1 : 0.8 + ((i * 7 + layer * 5) % 5) * 0.03; pts.push([Math.cos(a) * rx * k, Math.sin(a) * 12 * k]) }
  const d = 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L') + 'Z'
  return cut.path(d, [P.cream, '#FFE3D3', '#DFF6F2', '#FFF0B8'][layer % 4], { sh: 3, attrs: `transform="translate(0 ${-layer * 7}) rotate(${layer % 2 ? 4 : -4})"` })
}
