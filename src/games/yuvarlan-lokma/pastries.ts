import { blob, darken, face, lighten, type Mood } from '../../kit'
import { P } from './palette'
import { PART_COLOR, PART_DARK, type Part } from './parts'

export const PASTRIES = ['lokma', 'profiterol', 'ekler', 'kurabiye'] as const
export type PastryId = (typeof PASTRIES)[number]
type XY = readonly [number, number]

/**
 * A guest, drawn standing and looking right, centred on 0,0. What touches the counter is a box with the half sizes `box`,
 * grown by the radius `round` on all sides: a ball, a capsule or a square biscuit.
 */
export interface Pastry {
  box: XY
  round: number
  /** Where a part (and whatever it wears) grows out of the body. */
  anchor: Record<Part, XY>
  face: { x: number; y: number; size: number }
  shoulder: XY
  skin: string
  /** Outline, for the paper shadow. */
  outline: string
  body: string
  /** Round bodies are lit from outside: the light stays where it is while they turn. */
  ball: boolean
  /** Lies over the face, such as pearls. */
  trim?: string
}

const dot = (x: number, y: number, r: number, fill: string, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`
const line = (d: string, color: string, w: number, more = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`
const disc = (r: number) => `M${-r} 0A${r} ${r} 0 1 0 ${r} 0A${r} ${r} 0 1 0 ${-r} 0Z`

/** A glaze that covers the top of a ball and runs down in drips. `drips`: how far each one hangs, from left to right. */
function glaze(r: number, edge: number, drips: readonly number[], fill: string): string {
  const half = Math.sqrt(r * r - edge * edge), step = (half * 2) / drips.length
  let d = `M${-half} ${edge}`
  drips.forEach((len, i) => {
    const x = -half + step * i, w = step
    d += `C${x + w * 0.1} ${edge + len * 0.5} ${x + w * 0.16} ${edge + len} ${x + w * 0.5} ${edge + len}C${x + w * 0.84} ${edge + len} ${x + w * 0.9} ${edge + len * 0.5} ${x + w} ${edge}`
  })
  return `<path d="${d}A${r} ${r} 0 0 0 ${-half} ${edge}Z" fill="${fill}"/>`
}
/** Spotted bloomers on the back of a ball. */
const bloomers = (r: number): string => {
  const x = -r * 0.5, h = Math.sqrt(r * r - x * x)
  return `<path d="M${x} ${-h}A${r} ${r} 0 0 0 ${x} ${h}Q${x + 26} 0 ${x} ${-h}Z" fill="${PART_COLOR.popo}"/>${line(`M${x} ${-h + 4}Q${x + 26} 0 ${x} ${h - 4}`, lighten(PART_COLOR.popo, 0.35), 8)}`
}

const lokma: Pastry = {
  box: [0, 0], round: 105, ball: true, skin: P.caramel2, outline: disc(105),
  anchor: { head: [0, -98], face: [97, 2], feet: [0, 92], popo: [-95, 0] },
  face: { x: 44, y: -6, size: 1.35 }, shoulder: [-14, 42],
  body: `<path d="${disc(105)}" fill="${P.caramel}"/><path d="${blob(78, 70, 7, 0.06, 4)}" transform="translate(18 14)" fill="${P.caramel2}"/>${bloomers(105)}
    ${glaze(105, -52, [16, 46, 22, 36, 10], P.syrup)}${line('M-56 -74Q-30 -94 6 -94', '#f0a552', 9)}${dot(26, -90, 4.5, '#f0a552')}
    ${[[-18, 72], [18, 84], [56, 66], [-30, -18]].map(([x, y]) => dot(x, y, 4, P.caramel)).join('')}`,
}
const profiterol: Pastry = {
  box: [0, 0], round: 92, ball: true, skin: P.choux2, outline: blob(92, 92, 11, 0.018, 3),
  anchor: { head: [0, -86], face: [85, 2], feet: [0, 80], popo: [-83, 0] },
  face: { x: 34, y: 2, size: 1.2 }, shoulder: [-14, 38],
  body: `<path d="${blob(92, 92, 11, 0.018, 3)}" fill="${P.choux}"/><path d="${blob(70, 56, 8, 0.07, 2)}" transform="translate(16 18)" fill="${P.choux2}"/>${bloomers(91)}
    ${line('M-26 60Q-14 52 -4 62T20 66M40 58Q50 50 58 54', P.choux3, 5)}
    ${glaze(92.5, -34, [14, 30, 12, 22, 8, 24], P.chocolate)}${line('M-54 -58Q-28 -82 6 -81', P.choco2, 10)}${dot(28, -77, 5, P.choco2)}`,
}
const capsule = (w: number, h: number) => `M${-w} ${-(h - w)}A${w} ${w} 0 0 1 ${w} ${-(h - w)}V${h - w}A${w} ${w} 0 0 1 ${-w} ${h - w}Z`
const ekler: Pastry = {
  box: [0, 50], round: 70, ball: false, skin: P.choux2, outline: capsule(70, 120),
  anchor: { head: [-6, -114], face: [64, -30], feet: [0, 108], popo: [-61, 42] },
  face: { x: 18, y: -38, size: 1.15 }, shoulder: [-12, 40],
  body: `<path d="${capsule(70, 120)}" fill="${P.choux}"/><path d="${capsule(46, 88)}" transform="translate(12 10)" fill="${P.choux2}"/>
    <path d="M-69 4C-46 2 -30 20 -28 46C-28 74 -40 96 -56 94A70 70 0 0 1 -70 50Z" fill="${PART_COLOR.popo}"/>${line('M-67 6C-46 6 -33 24 -31 46C-31 66 -38 82 -50 90', lighten(PART_COLOR.popo, 0.35), 7)}
    <path d="M${-70} 4V-50A70 70 0 0 1 70 -50C66 -74 48 -76 36 -72C18 -88 -6 -84 -14 -68C-32 -66 -38 -50 -33 -38C-46 -28 -46 -14 -38 -4C-46 8 -60 12 -70 4Z" fill="${P.chocolate}"/>
    ${line('M-52 -14C-58 -52 -46 -88 -12 -102', P.choco2, 10)}${dot(8, -105, 5, P.choco2)}${line('M10 86Q24 78 36 84M-8 100Q4 94 12 100', P.choux3, 5)}`,
  trim: [[-34, 11], [-20, 19], [-4, 24], [13, 26], [30, 24], [46, 18], [60, 10]].map(([x, y]) => dot(x, y, 9, '#d9cbe6') + dot(x - 0.8, y - 1.5, 7.6, '#fffdf8') + dot(x - 3, y - 4, 2.4, '#fff')).join(''),
}
/** The scalloped edge of a butter biscuit, with one corner already bitten off. */
const biscuit = (s: number, bumps: number, bite: boolean): string => {
  const pts: XY[] = [], step = (s * 2) / bumps
  let d = bite ? `M${-s + 40} ${-s}` : `M${-s} ${-s}`
  const side = (x: number, y: number, dx: number, dy: number, from = 0) => {
    for (let i = from; i < bumps; i++) {
      const nx = x + dx * step * (i + 1), ny = y + dy * step * (i + 1)
      d += `Q${(nx - (dx * step) / 2 + dy * 13).toFixed(1)} ${(ny - (dy * step) / 2 - dx * 13).toFixed(1)} ${nx.toFixed(1)} ${ny.toFixed(1)}`
      pts.push([nx, ny])
    }
  }
  const skip = bite ? 1 : 0
  if (bite) d = `M${-s + step} ${-s}`
  side(-s, -s, 1, 0, skip); side(s, -s, 0, 1); side(s, s, -1, 0); side(-s, s, 0, -1)
  if (bite) d = d.replace(/Q[^Q]*$/, `C${-s + 20} ${-s + step + 6} ${-s + 20} ${-s + 26} ${-s + step * 0.55} ${-s + step * 0.5}C${-s + 26} ${-s + 20} ${-s + step + 4} ${-s + 20} ${-s + step} ${-s}`)
  return `${d}Z`
}
const kurabiye: Pastry = {
  box: [62, 62], round: 30, ball: false, skin: P.biscuit2, outline: biscuit(85, 5, true),
  anchor: { head: [4, -84], face: [84, -14], feet: [0, 80], popo: [-82, 16] },
  face: { x: 32, y: -26, size: 1.25 }, shoulder: [-18, 36],
  body: `<path d="${biscuit(85, 5, true)}" fill="${P.biscuit3}"/><path d="${biscuit(76, 5, true)}" fill="${P.biscuit}"/><rect x="-60" y="-62" width="122" height="122" rx="20" fill="${P.biscuit2}"/>
    ${[[-44, -44], [-44, -14], [8, -52], [-16, -52]].map(([x, y]) => dot(x, y, 4, P.biscuit3)).join('')}
    <path d="M-78 -18C-58 -22 -44 -6 -42 16C-42 40 -56 52 -78 52Z" fill="${PART_COLOR.popo}"/>${line('M-76 -16C-58 -18 -46 -4 -45 16C-45 36 -56 48 -76 49', lighten(PART_COLOR.popo, 0.35), 7)}
    <path d="M-40 24L20 84H-44C-66 84 -74 92 -78 104C-84 82 -72 44 -40 24Z" fill="${P.cream2}"/>
    <path d="M-40 20C-46 44 -46 62 -40 80H14C22 74 20 56 4 38C-8 26 -24 20 -40 20ZM84 22C60 20 40 30 32 46C26 60 28 72 34 80H80C84 60 86 40 84 22Z" fill="#fffdf8"/>
    ${line('M-30 30C-10 34 8 50 14 74M74 32C56 34 44 46 40 70', P.cream2, 5)}${dot(24, 58, 6, P.chocolate)}${dot(24, 76, 6, P.chocolate)}`,
}
export const PASTRY: Record<PastryId, Pastry> = { lokma, profiterol, ekler, kurabiye }

/** The coloured part itself, standing on 0,0 and growing upwards (away from the body). */
export function partArt(part: Part, who: PastryId): string {
  const c = PART_COLOR[part], dark = PART_DARK[part]
  if (part === 'head') {
    const d = 'M0 10C-4 -8 -34 -10 -36 -36C-36 -62 4 -72 22 -50C36 -30 14 -8 -4 -20C-16 -30 -4 -46 8 -40'
    return line(d, dark, 19, 'transform="translate(1.500 3)"') + line(d, c, 17) + line('M-28 -38C-26 -54 -8 -60 4 -57', lighten(c, 0.55), 5)
  }
  if (part === 'face') return `<circle cy="-12" cx="2" r="25" fill="${dark}"/>${dot(0, -14, 24, c)}<ellipse cx="-9" cy="-23" rx="7" ry="5" fill="#fff" opacity=".8" transform="rotate(-30 -9 -23)"/>`
  if (part === 'popo') {
    const w = who === 'lokma' ? 1 : 0.88
    return `<g transform="scale(${w})">${dot(-29, -2, 35, dark)}${dot(29, -2, 35, dark)}${dot(-29, -5, 34, c)}${dot(29, -5, 34, c)}${line('M0 -22Q-5 -4 0 14', dark, 5)}
      ${[[-40, -18], [-18, -16], [-44, 4], [18, -18], [42, -14], [24, 4]].map(([x, y]) => dot(x, y, 4, lighten(c, 0.4))).join('')}</g>`
  }
  const gap = who === 'ekler' ? 22 : 31
  const foot = (x: number) => `${line(`M${x} 4V-12`, dark, 13)}<path d="M${x + 14} -10C${x + 18} -26 ${x + 2} -30 ${x - 8} -29C${x - 30} -29 ${x - 36} -22 ${x - 33} -14C${x - 31} -6 ${x + 8} -2 ${x + 14} -10Z" fill="${c}"/>${line(`M${x - 24} -14V-20M${x - 15} -12V-20`, dark, 3.5)}`
  return foot(-gap) + foot(gap)
}

export interface FaceMood { mood: Mood; blush?: boolean; look?: [number, number] }
/** The house face, plus what makes each guest a person: a gap tooth, lashes, eyes like saucers. */
export function guestFace(who: PastryId, { mood, blush, look }: FaceMood): string {
  const g = 22, open = mood !== 'joy' && mood !== 'yum' && mood !== 'sleepy'
  let f = face(mood, 1, { look, gap: g, cheeks: blush ? '#f2385f' : undefined })
  if (who === 'profiterol' && open) f = f.replace(/(<g class="eyes[^>]*>)/, `$1${dot(-g, -7, 17.5, '#fff')}${mood === 'cheeky' ? '' : dot(g, -7, 17.5, '#fff')}`)
  if (who === 'ekler') {
    const y = open ? -12 : -11
    f += line(`M${-g - 9} ${y}L${-g - 16} ${y - 6}M${-g - 5} ${y - 5}L${-g - 9} ${y - 13}M${g + 9} ${y}L${g + 16} ${y - 6}M${g + 5} ${y - 5}L${g + 9} ${y - 13}`, '#2b2657', 3.5)
  }
  if (who === 'lokma' && (mood === 'happy' || mood === 'joy')) f += `<path d="M-9 ${mood === 'joy' ? 7.500 : 9}h7v7q-3.500 2.500 -7 0ZM3 ${mood === 'joy' ? 7.700 : 9.200}h6.500v5q-3 2 -6.500 0Z" fill="#fff"/>`
  if (who === 'kurabiye') f += line(`M${-g - 9} -22Q${-g} -28 ${-g + 8} -23M${g - 8} -25Q${g} -31 ${g + 9} -25`, darken(P.biscuit3, 0.35), 5)
  return f
}

/** The fixed light on a round body. */
export const ballLight = (r: number): string =>
  `<path d="M${r * 0.94} ${r * -0.34}A${r} ${r} 0 0 1 ${r * -0.62} ${r * 0.785}A${r * 1.24} ${r * 1.24} 0 0 0 ${r * 0.94} ${r * -0.34}Z" fill="${P.chocolate}" opacity=".16"/>
   <ellipse cx="${r * -0.5}" cy="${r * -0.56}" rx="${r * 0.2}" ry="${r * 0.11}" fill="#fff" opacity=".6" transform="rotate(-42 ${r * -0.5} ${r * -0.56})"/>`
