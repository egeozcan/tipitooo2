import { C, cut, darken, lighten, star } from '../../kit'
import { P } from './palette'
import type { RopeKind } from './rules'
import { bar, wearColour, wearIcon, type Wear } from './wear'

const dot = (x: number, y: number, r: number, c: string, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${more}/>`
const line = (d: string, c: string, w: number, more = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`

// ------------------------------------------------------------------ ropes

const disc = (rim: string, light: string, dark: string, face: string) =>
  cut.circle(0, 0, 65, dark, { sh: 7 }) + dot(0, -1.5, 63, rim) + line('M-49 -28A57 57 0 0 1 -8 -56', light, 6) + dot(0, 0, 53, dark) + dot(0, 1.5, 51.5, face)
const eyelet = (rim: string, dark: string) => dot(0, -70, 12, dark) + dot(0, -71, 11, rim) + dot(0, -71, 4.5, darken(dark, 0.35))
/** The handle below the picture: this is what says "pull me". */
const tassel = (c: string) => cut.path('M-9 0H9L15 27Q0 34 -15 27Z', c, { sh: 3 }) + line('M-7 10L-9 27M0 10V29M7 10L9 27', darken(c, 0.25), 3) + `<rect x="-11" y="-6" width="22" height="11" rx="5.500" fill="${lighten(c, 0.35)}"/>`

/** The picture disc of one rope, 130 across, centred on 0,0. `gold`: everybody wears it at the moment. */
export function medallion(k: RopeKind, gold = false): string {
  const colour = wearColour(k.a)
  const picture = k.kind === 'pair'
    ? `<g transform="translate(-22 -11) rotate(-6)">${wearIcon(k.a, 56)}</g><g transform="translate(22 14) rotate(5)">${wearIcon(k.b, 56)}</g>`
    : k.kind === 'not' ? `<g opacity=".45">${wearIcon(k.a, 82)}</g>${bar(37)}` : wearIcon(k.a, 86)
  return `<g transform="translate(0 66)">${tassel(k.kind === 'not' ? P.bar : colour)}</g>` +
    (gold ? eyelet(P.gold, P.brassDark) + disc(P.gold, '#fff', '#dd9a1f', '#fff3c4') : eyelet(P.brass, P.brassDark) + disc(P.brass, P.brassLight, P.brassDark, P.cream)) + picture
}
const mini = (x: number, y: number, r: number, c: string, dark: string) =>
  `<g transform="translate(${x} ${y})"><ellipse rx="${r}" ry="${r * 1.08}" fill="${c}"/><path d="M${r * 0.2} ${-r}Q${r * 1.3} 0 ${r * 0.1} ${r}Q${r} ${r} ${r} 0Q${r} ${-r} ${r * 0.2} ${-r}Z" fill="${dark}" opacity=".6"/>${dot(-r * 0.36, -r * 0.1, r * 0.15, C.ink)}${dot(r * 0.36, -r * 0.1, r * 0.15, C.ink)}${line(`M${-r * 0.25} ${r * 0.32}Q0 ${r * 0.62} ${r * 0.25} ${r * 0.32}`, C.ink, r * 0.15)}</g>`
/** Everybody: six potatoes round a carrot. 150 across. */
export const goldenMedallion = (): string => {
  const ring = Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * Math.PI * 2 - Math.PI / 6; return mini(Math.cos(a) * 36, Math.sin(a) * 36 + 1, 15, P.potato, P.potato2) }).join('')
  return `<g transform="scale(1.154)"><g transform="translate(0 66)">${tassel(P.gold)}</g>${eyelet(P.gold, P.brassDark)}${disc(P.gold, '#fff', '#dd9a1f', '#fff3c4')}${ring}` +
    `<g transform="translate(0 2)"><path d="M0 -15Q-12 -20 -11 -31Q-3 -28 0 -18Q3 -28 11 -31Q12 -20 0 -15Z" fill="${P.leaf}"/>${mini(0, 0, 17, P.carrot, P.carrot2)}</g></g>`
}
/** The golden rope while it is still wound up: a coil with the disc peeping out. */
export const coil = (): string => [0, 1, 2, 3].map(i => cut.ellipse(0, -62 - i * 9, 31 - i * 2, 8, i % 2 ? P.gold : '#e6a92c', { sh: i ? 0 : 4 })).join('')

// ------------------------------------------------------------------ fittings

/** One leaf of a trapdoor, hinged at 0,0 and lying to the right (`side` 1) or left. */
export const flapArt = (side: 1 | -1): string => {
  const x = side > 0 ? 0 : -51
  return `<rect x="${x}" y="0" width="51" height="17" rx="5" fill="${P.wood2}"/><rect x="${x}" y="0" width="51" height="12" rx="5" fill="${P.wood}"/><path d="M${x + 8} 6H${x + 43}" stroke="#e2ab74" stroke-width="3" stroke-linecap="round"/>${dot(side * 5, 8, 6.5, P.brassDark)}${dot(side * 5, 7, 5, P.brass)}`
}
/** A small sun of light that runs through the pipes. */
export const sparkArt = (): string => dot(0, 0, 20, P.light, 'opacity=".6"') + `<path d="${star(18, 4, 0.45, 2)}" fill="#fff" stroke="${P.gold}" stroke-width="4" stroke-linejoin="round"/>` + dot(0, 0, 6, P.gold)

/** A star window in the dome, radius 40, seen from inside. `.lid` slides. */
export const starWindow = (): string =>
  dot(0, 0, 38, '#17454a') + `<path d="${star(33, 5, 0.52, 5)}" fill="${P.light}"/><path d="${star(20, 5, 0.52, 3)}" fill="#fff" opacity=".7"/>`
/** Its brass ring, above all lids: an open lid disappears behind the next ring. */
export const windowRim = (): string => {
  const ring = (y: number, c: string, w: number, more = '') => `<circle cy="${y}" r="${40}" fill="none" stroke="${c}" stroke-width="${w}" ${more}/>`
  return ring(5, C.ink, 7, 'opacity=".16"') + ring(0.5, P.brassDark, 9) + ring(-0.5, P.brass, 6) + `<path d="M-34 -21A40 40 0 0 1 -16 -36.500" fill="none" stroke="${P.brassLight}" stroke-width="3.500" stroke-linecap="round"/>`
}
export const lidArt = (): string => dot(1, 4, 37, C.ink, 'opacity=".2"') + dot(0, 0, 36.500, P.marble2) + dot(0, -1.5, 34, P.marble) + line('M-22 -13A26 26 0 0 1 -4 -25', '#fff', 5) + dot(0, 0, 7, P.brassDark) + dot(0, -1, 6, P.brass)

/** The plain way out: planks, one brass ring, a round window. The leaf hinges at its left edge, x = -50. */
export const doorFrame = (): string => {
  const arch = (w: number, h: number, y: number) => `M${-w} ${y}V${y - h + w}A${w} ${w} 0 0 1 ${w} ${y - h + w}V${y}Z`
  return cut.path(arch(63, 154, 70), P.marble3) + `<path d="${arch(59, 149, 70)}" fill="${P.white}"/><path d="${arch(50, 138, 70)}" fill="#a9ddf0"/>` +
    `<g><path d="M-50 40Q-20 20 10 34T50 28V70H-50Z" fill="#8ccb6b"/><path d="M-12 70Q-2 48 14 38L22 40Q14 54 20 70Z" fill="#f4d9a6"/>${dot(-22, -18, 11, '#fff')}${dot(-11, -22, 13, '#fff')}${dot(2, -17, 9, '#fff')}</g>`
}
export const doorLeaf = (): string => {
  const d = 'M0 70V-18A50 50 0 0 1 100 -18V70Z'
  return `<path d="${d}" fill="${P.wood2}"/><path d="M4 70V-18A46 46 0 0 1 96 -18V70Z" fill="${P.wood}"/>` +
    line('M27 -56V68M50 -62V68M73 -56V68', P.wood2, 4) + `<path d="M4 -4H96V9H4ZM4 40H96V53H4Z" fill="${P.wood3}"/>` + [14, 50, 86].map(x => dot(x, 2.500, 3, P.brass) + dot(x, 46.500, 3, P.brass)).join('') +
    dot(50, -30, 16, P.wood3) + dot(50, -30, 12, '#a9ddf0') + line('M42 -32Q45 -39 51 -39', '#fff', 3.5) +
    `<circle cx="82" cy="24" r="8.500" fill="none" stroke="${P.brassDark}" stroke-width="5"/><circle cx="82" cy="23" r="8.500" fill="none" stroke="${P.brass}" stroke-width="4"/>`
}
/** An arched marble niche, 116 wide, for one spare. */
export const nicheArt = (): string =>
  cut.path('M-57 58V-2A57 57 0 0 1 57 -2V58Z', P.white, { sh: 5 }) + `<path d="M-46 50V-2A46 46 0 0 1 46 -2V50Z" fill="${P.marble3}"/><path d="M-46 50V-2A46 46 0 0 1 -30 -34Q-34 -6 -30 50Z" fill="${darken(P.marble3, 0.14)}"/>` +
  cut.rect(-61, 48, 122, 14, 7, P.white, { sh: 4 })
/** The little towel that hangs in front of a niche until there are spares. */
export const curtainArt = (): string => cut.path('M-45 -30H45V38Q34 46 23 38T0 38T-23 38T-45 38Z', P.cream, { sh: 4 }) +
  [-34, -11, 12, 34].map(x => `<rect x="${x - 5}" y="-30" width="10" height="70" fill="${P.hat}" opacity=".82"/>`).join('') + line('M-52 -30H52', P.brass, 7)

export const wearSpare = (w: Wear): string => wearIcon(w, 88)

// ------------------------------------------------------------------ foam

/** One big puff, 200 across. `tone` 0…2 makes a wall of them look deep. */
export const puffArt = (r: number, tone: number): string => {
  const [base, top, curl] = [[P.foam3, '#ffffff', P.foam2], ['#cde6ee', '#f1f9fc', '#d3e9f0'], ['#c6e2eb', '#fbfeff', '#dceef4']][tone % 3]
  const cloud = (k: number, turn: number) => {
    const n = 9, p = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + turn, q = k * (i % 2 ? 0.93 : 0.88); return `${(Math.cos(a) * q).toFixed(1)} ${(Math.sin(a) * q).toFixed(1)}` })
    return `M${p[n - 1]}${p.map(xy => `A${(k * 0.36).toFixed(1)} ${(k * 0.36).toFixed(1)} 0 0 1 ${xy}`).join('')}Z`
  }
  const c = r * 0.01, turn = tone * 1.3
  return `<path d="${cloud(r, turn)}" fill="${base}"/><path d="${cloud(r * 0.93, turn)}" transform="translate(${-r * 0.05} ${-r * 0.07})" fill="${top}"/>` +
    `<path d="M${-52 * c} ${8 * c}C${-54 * c} ${-34 * c} ${-6 * c} ${-46 * c} ${4 * c} ${-14 * c}C${8 * c} ${8 * c} ${-22 * c} ${12 * c} ${-22 * c} ${-6 * c}" transform="rotate(${tone * 130})" fill="none" stroke="${curl}" stroke-width="${9 * c}" stroke-linecap="round"/>`
}
/** Things left behind in the bath: a copper bowl and a cake of soap. They drift in front of everything. */
export const bowlArt = (): string => cut.path('M-62 -34H62Q58 26 26 30H-26Q-58 26 -62 -34Z', '#d8743c') + `<path d="M-50 -22Q-46 14 -22 22" fill="none" stroke="#f0a06a" stroke-width="7" stroke-linecap="round"/><path d="M-59 -10Q0 6 59 -10L57 0Q0 16 -57 0Z" fill="#a94f22" opacity=".55"/><ellipse cy="-34" rx="62" ry="12" fill="#a94f22"/><ellipse cy="-32" rx="52" ry="8" fill="${P.foam3}"/>` +
  dot(-24, -38, 14, '#fff') + dot(-4, -44, 17, '#fff') + dot(18, -38, 13, '#fff')
export const soapArt = (): string => cut.rect(-58, -26, 116, 58, 26, '#f7a8bf') + `<rect x="-44" y="-16" width="88" height="34" rx="17" fill="#fbc6d5"/><path d="${star(13, 8, 0.7, 1)}" fill="#f7a8bf"/>` + line('M-40 -17Q-34 -20 -24 -20', '#fff', 5) + dot(38, -30, 11, '#fff') + dot(52, -22, 8, '#fff') + dot(48, -36, 6, '#fff')
/** Path data of a long ridge of foam whose hollows lie at y = 0, filled down to `depth`. */
export function ridge(x0: number, x1: number, r: number, depth: number, seed: number): string {
  let d = `M${x0} ${depth}V0`
  for (let x = x0, i = seed; x < x1; i++) {
    const w = r * (0.75 + 0.5 * Math.abs(Math.sin(i * 12.9 + seed)))
    d += `a${w.toFixed(1)} ${(w * 0.9).toFixed(1)} 0 0 1 ${(w * 1.72).toFixed(1)} 0`
    x += w * 1.72
  }
  return `${d}V${depth}Z`
}
/** The same ridge as cut paper: a shaded edge above, light foam inside. */
export const foamBand = (x0: number, x1: number, r: number, depth: number, edge: string, fill: string, seed = 1): string => {
  const d = ridge(x0, x1, r, depth, seed)
  return `<path d="${d}" fill="${C.ink}" opacity=".08" transform="translate(0 -6)"/><path d="${d}" fill="${edge}"/><path d="${d}" fill="${fill}" transform="translate(-5 9)"/>`
}
