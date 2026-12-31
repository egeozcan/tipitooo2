import { C, cut, darken, lighten, mix, type Rect } from '../../kit'
import { cottonArt } from './props'
import { P, put } from './palette'

const DIM = darken(P.plum, 0.25), PALE = lighten(P.plum, 0.09)
const spool = (c: string, h = 34) => cut.rect(-15, -h, 30, 8, 3, '#A9764F', { sh: 2 }) + cut.rect(-12, -h + 7, 24, h - 14, 3, c, { sh: 0 }) + `<path d="M-12 ${-h + 13}H12M-12 ${-h + 19}H12" stroke="${darken(c, 0.2)}" stroke-width="2"/>` + cut.rect(-15, -8, 30, 8, 3, '#A9764F', { sh: 2 })
/** Matt colours only: in here nothing but satin may shine. */
const M = { rose: mix(P.fuchsia, P.plum, 0.55), sun: mix(P.saffron, P.plum, 0.5), leaf: mix(P.emerald, P.plum, 0.45), bone: mix(P.cotton, P.plum, 0.4), wood: mix(P.wood, P.plum, 0.35) }

/** A glass bowl full of buttons, standing on (0, 0). */
export const buttonBowl = (): string => {
  const cs = [M.rose, M.sun, M.leaf, M.bone]
  return cut.path('M-48 -46H48C46 -14 30 0 0 0C-30 0 -46 -14 -48 -46Z', mix(C.sky, P.plum, 0.62), { sh: 4 }) +
    [[-30, -40], [-12, -46], [8, -44], [28, -41], [-22, -26], [-2, -29], [18, -27], [-10, -13], [10, -13]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="11" fill="${cs[i % 4]}"/><path d="M${x - 3} ${y}h.1M${x + 3} ${y}h.1" stroke="${P.plum}" stroke-width="4" stroke-linecap="round"/>`).join('') +
    `<path d="M-52 -48H52" stroke="${mix(C.sky, P.plum, 0.45)}" stroke-width="8" stroke-linecap="round"/>`
}
const button = (c: string, r: number): string => cut.circle(0, 0, r, c, { sh: 4 }) + `<circle r="${r * 0.7}" fill="${darken(c, 0.14)}"/>` + [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => `<circle cx="${x * r * 0.24}" cy="${y * r * 0.24}" r="${r * 0.12}" fill="${P.wood}"/>`).join('')
/** On tall screens there is a lot of floor below the shelf: a spool has rolled away, and nobody has swept up the buttons. */
const lostThings = (): string => {
  const thread = `<path d="M-40 1128C40 1080 120 1150 210 1112S330 1050 372 1100S300 1166 330 1108S470 1090 572 1112" stroke="${M.rose}" stroke-width="6" fill="none" stroke-linecap="round"/>`
  return thread + put(592, 1132, spool(M.rose, 46), 1.9) + put(112, 1064, button(M.sun, 24), 1, 14) + put(456, 1054, button(M.leaf, 19), 1, 50) + put(236, 1148, button(M.bone, 21), 1, -20)
}
/** A sack that overflows with cotton. */
export const cottonSack = (): string => put(-26, -92, cottonArt(30, 3)) + put(22, -96, cottonArt(34, 5)) + put(0, -112, cottonArt(30, 7)) +
  cut.path('M-58 -86Q0 -72 58 -86C70 -50 70 -14 56 0H-56C-70 -14 -70 -50 -58 -86Z', mix('#D9B98A', P.plum, 0.35), { sh: 5 }) + `<path d="M-58 -84Q0 -70 58 -84" stroke="${mix('#D9B98A', P.plum, 0.15)}" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M-12 -44q12 -14 24 0q-12 18 -24 0Z" fill="${M.rose}"/>`

/** Wall, floor and everything that never moves. */
export function shop(v: Rect, portrait: boolean, floor: number): string {
  const l = v.x - 60, r = v.x + v.w + 60, t = v.y - 60, b = v.y + v.h + 60
  let wall = ''
  for (let x = Math.floor(l / 80) * 80, i = 0; x < r; x += 80, i++) wall += `<rect x="${x}" y="${t}" width="40" height="${floor - t}" fill="${PALE}" opacity=".45"/>` +
    Array.from({ length: Math.ceil((floor - t) / 120) }, (_, k) => put(x + 60, t + 60 + k * 120 + (Math.abs(x / 80) % 2) * 60, `<path d="M0 10C-11 10 -11 -4 -9 -14Q-4 -10 0 -17Q4 -10 9 -14C11 -4 11 10 0 10ZM0 10V22" fill="${PALE}" stroke="${PALE}" stroke-width="2"/>`)).join('')
  let planks = ''
  for (let y = floor + 26, k = 0; y < b; y += 44 + k * 10, k++) planks += `<path d="M${l} ${y}H${r}" stroke="${darken(P.wood, 0.28)}" stroke-width="4"/>` + [0.13, 0.42, 0.71].map(f => `<path d="M${l + (r - l) * ((f + k * 0.17) % 1)} ${y}v${44 + k * 10}" stroke="${darken(P.wood, 0.28)}" stroke-width="4"/>`).join('')
  const board = (x: number, y: number, w: number) => cut.rect(x, y, w, 14, 5, M.wood, { sh: 5 }) + `<path d="M${x + 26} ${y + 14}v18M${x + w - 26} ${y + 14}v18" stroke="${darken(M.wood, 0.3)}" stroke-width="10" stroke-linecap="round"/>`
  const goods = portrait
    ? board(-10, 330, 130) + put(28, 330, spool(M.sun, 40)) + put(66, 330, spool(M.leaf, 40)) + put(102, 330, spool(M.rose, 40)) + put(64, 646, buttonBowl(), 0.86) + board(-16, 646, 150)
    : board(826, 268, 170) + put(868, 268, buttonBowl(), 0.72) + put(938, 268, spool(M.sun, 46)) + put(974, 268, spool(M.leaf, 46)) + board(20, 236, 190) + put(66, 236, spool(M.rose, 46)) + put(106, 236, spool(M.bone, 46)) + put(146, 236, spool(M.leaf, 46))
  const wide = v.x < -120 && !portrait
  const extra = wide ? put(-120, floor + 40, cottonSack(), 1.35) + put(1120, floor + 40, cottonSack(), 1.35) + board(-250, 300, 170) + put(-165, 300, buttonBowl(), 0.95) + board(1080, 330, 170) + [1112, 1150, 1188, 1226].map((x, i) => put(x, 330, spool([M.rose, M.sun, M.leaf, M.bone][i], 46))).join('') : ''
  return `<rect x="${l}" y="${t}" width="${r - l}" height="${b - t}" fill="${P.plum}"/>${wall}` +
    `<rect x="${l}" y="${floor - 20}" width="${r - l}" height="20" fill="${DIM}"/><path d="M${l} ${floor - 20}H${r}" stroke="${PALE}" stroke-width="5"/>` +
    `<rect x="${l}" y="${floor}" width="${r - l}" height="${b - floor}" fill="${P.wood}"/>${planks}` + goods + extra + (portrait && v.y + v.h > 1090 ? lostThings() : '')
}
/** A round rug under the mattress keeps the bed in the middle of the picture. */
export const rug = (rx: number, ry: number): string => `<ellipse rx="${rx}" ry="${ry}" fill="${darken(P.fuchsia, 0.5)}"/><ellipse rx="${rx - 14}" ry="${ry - 9}" fill="none" stroke="${mix(P.gold, P.plum, 0.4)}" stroke-width="5" stroke-dasharray="4 16" stroke-linecap="round"/><ellipse rx="${rx - 34}" ry="${ry - 20}" fill="${darken(P.fuchsia, 0.38)}"/>`

/** Shelf with `cols` × `rows` cubbies of 114 × 115; (0, 0) is its upper left corner. */
export function shelfArt(cols: number, rows: number, cw: number, ch: number): string {
  const w = cols * cw, h = rows * ch, W = '#9A6242'
  let cells = ''
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells += `<rect x="${c * cw + 5}" y="${r * ch + 4}" width="${cw - 10}" height="${ch - 12}" rx="10" fill="${darken(P.wood, 0.5)}"/><path d="M${c * cw + 9} ${r * ch + 8}h${cw - 18}" stroke="${darken(P.wood, 0.62)}" stroke-width="9" stroke-linecap="round"/>` +
    // A cushion for whoever comes to sit here.
    `<rect x="${c * cw + 14}" y="${r * ch + ch - 25}" width="${cw - 28}" height="17" rx="8.500" fill="${[M.rose, M.sun, M.leaf][(r + c) % 3]}"/>`
  let lace = ''
  for (let r = 0; r < rows; r++) {
    const y = r * ch + ch - 9
    lace += `<rect x="-4" y="${y}" width="${w + 8}" height="11" rx="4" fill="${lighten(W, 0.18)}"/>`
  }
  return cut.rect(-10, -14, w + 20, h + 20, 14, W, { sh: 8 }) + cells + lace + `<rect x="-14" y="-20" width="${w + 28}" height="16" rx="7" fill="${lighten(W, 0.18)}"/>`
}

/**
 * The ceiling: everything above `y`. The tower disappears behind it. Broken, it has a hole 500 wide around `cx`,
 * whose rim lies in front of the tower; `behind` is the dark inside of that hole.
 */
export function ceiling(v: Rect, y: number, cx: number, broken: boolean): { front: string; behind: string } {
  const l = v.x - 60, r = v.x + v.w + 60, t = Math.min(v.y, 0) - 400, paint = '#6B3868', edge = '#8D5386'
  const rim: [number, number][] = [[-262, 0], [-236, -20], [-206, -8], [-180, -27], [-140, -14], [-104, -31], [-60, -18], [-20, -34], [30, -18], [72, -32], [112, -14], [150, -28], [186, -10], [220, -22], [246, -6], [262, 0]]
  const line = broken ? rim.map(([x, d]) => `L${cx + x} ${y + d}`).join('') : ''
  const crack = (x: number, s: number) => `<path d="M${cx + x} ${y - 8}l${s * 22} -20l${s * 14} 6l${s * 26} -22" stroke="${darken(paint, 0.35)}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
  const beams = Array.from({ length: Math.ceil((r - l) / 150) }, (_, i) => `<rect x="${l + i * 150}" y="${t}" width="46" height="${y - t - 26}" fill="${darken(paint, 0.12)}"/>`).join('')
  return {
    front: `<path d="M${l} ${t}H${r}V${y + 6}H${l}Z" fill="${C.ink}" opacity="${broken ? 0 : 0.16}" transform="translate(0 8)"/>` +
      `<path d="M${l} ${t}V${y}H${cx - 262}${line}H${r}V${t}Z" fill="${paint}"/>` + (broken ? '' : beams) +
      (broken ? `<path d="M${l} ${y}H${cx - 262}${line}H${r}" fill="none" stroke="${edge}" stroke-width="13" stroke-linejoin="round"/>` + crack(-262, -1) + crack(258, 1) + crack(-120, -1) + crack(130, 1)
        : `<rect x="${l}" y="${y - 24}" width="${r - l}" height="26" fill="${edge}"/><path d="M${l} ${y - 24}H${r}" stroke="${lighten(edge, 0.2)}" stroke-width="5"/>`),
    behind: broken ? `<path d="M${cx - 262} ${y - 40}V${y}Q${cx - 200} ${y + 26} ${cx - 130} ${y + 16}T${cx + 20} ${y + 26}T${cx + 170} ${y + 16}T${cx + 262} ${y}V${y - 40}Z" fill="#2A1033"/>` : '',
  }
}
