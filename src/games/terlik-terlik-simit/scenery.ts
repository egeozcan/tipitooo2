import { blob, C, cloud, cut, darken, flower, hills, lighten, roundPoly, type Game } from '../../kit'
import type { Geo } from './layout'
import { P } from './palette'

/** Sky, clouds and the pale town behind the houses. Everything else moves with the street. */
export function skyArt(g: Game, q: Geo): string {
  const { x, y, w, h } = g.view, base = q.far
  let town = ''
  for (let i = Math.floor((x - 80) / 110); i * 110 < x + w; i++) {
    const t = q.roof + 30 + (((i * 7) % 5 + 5) % 5) * 16
    town += `<rect x="${i * 110}" y="${t}" width="104" height="${base - t}" rx="8" fill="#B9D6E6"/>`
  }
  const clouds = ([[0.2, 0.1, 190], [0.66, 0.04, 150], [1.02, 0.14, 210]] as const).map(([cx, cy, cw]) => `<g transform="translate(${g.W * cx} ${y + (q.far - y) * cy + 40})">${cloud(cw, '#F4FBFD', { sh: 0 })}</g>`).join('')
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${P.sky}"/>${clouds}${hills(x, w, q.roof + 120, 26, 3, 700, '#C2DEE9')}${town}`
}

const pane = (x: number, y: number, w: number, h: number) => cut.rect(x, y, w, h, 8, P.frame, { sh: 4 }) + `<rect x="${x + 7}" y="${y + 7}" width="${w - 14}" height="${h - 14}" rx="4" fill="${P.window}"/><path d="M${x + 12} ${y + h * 0.5}L${x + w * 0.55} ${y + 12}H${x + w * 0.8}L${x + 12} ${y + h * 0.84}Z" fill="#fff" opacity=".13"/>`
const pots = (x: number, y: number, petal: string) => `<g transform="translate(${x} ${y - 12})">${flower(38, petal, 6)}</g>` + cut.path(`M${x - 13} ${y - 18}H${x + 13}L${x + 9} ${y}H${x - 9}Z`, '#D9764A', { sh: 2 })
const awning = (x: number, y: number, w: number, a: string) => {
  const n = Math.round(w / 24), s = w / n
  let d = cut.path(`M${x + 8} ${y}H${x + w - 8}L${x + w} ${y + 30}H${x}Z`, C.snow, { sh: 5 })
  for (let i = 0; i < n; i++) d += `<path d="M${x + 8 + (i * (w - 16)) / n} ${y}h${(w - 16) / n}L${x + (i + 1) * s} ${y + 30}a${s / 2} 9 0 0 1 ${-s} 0Z" fill="${i % 2 ? C.snow : a}"/>`
  return d
}

/** Half a window: what lies behind a neighbour. The house is drawn around x = 0, the middle of that window. */
export function houseArt(q: Geo, k: number): string {
  const n = ((k % 3) + 3) % 3, c = P.houses[n], w = q.house - 14, x = -w / 2, top = q.roof + [0, 26, 10][n], deep = darken(c, 0.09), base = q.far + 6, tall = q.far > 500
  const roof = [
    cut.path(roundPoly([[x - 10, top + 12], [x + 26, top - 30], [-x - 26, top - 30], [-x + 10, top + 12]], 8), '#D9764A', { sh: 5 }),
    cut.rect(x - 7, top - 10, w + 14, 22, 8, darken(c, 0.22), { sh: 5 }) + cut.rect(-x - 62, top - 42, 26, 36, 4, '#D9764A', { sh: 0 }),
    cut.path(`M${x - 8} ${top + 12}V${top}C${x + 40} ${top} ${x + 50} ${top - 42} 0 ${top - 42}C${-x - 50} ${top - 42} ${-x - 40} ${top} ${-x + 8} ${top}V${top + 12}Z`, darken(c, 0.16), { sh: 5 }) + `<circle cy="${top - 14}" r="11" fill="${P.window}"/>`,
  ][n]
  const wall = cut.rect(x, top, w, base - top, 6, c, { sh: 6 }) + `<rect x="${x}" y="${base - 26}" width="${w}" height="26" fill="${deep}"/>` +
    [[x + 12, top + 44], [-x - 44, q.winBottom + 20], [x + 20, q.winBottom + 46]].map(([bx, by]) => `<path d="M${bx} ${by}h24M${bx + 10} ${by + 10}h24" stroke="${deep}" stroke-width="6" stroke-linecap="round"/>`).join('')
  const shop = (y: number) => [
    cut.rect(-44, y + 6, 54, base - y - 6, 8, '#7A9CC6', { sh: 3 }) + `<circle cx="0" cy="${(y + base) / 2 + 8}" r="4" fill="${C.marigold}"/>` + pane(24, y + 12, 62, 52),
    awning(x + 22, y - 4, w - 44, C.coral) + `<rect x="${x + 34}" y="${y + 38}" width="${w - 68}" height="${base - y - 38}" rx="4" fill="${darken(P.window, 0.1)}"/>`,
    cut.rect(-10, y + 6, 56, base - y - 6, 26, '#C9705A', { sh: 3 }) + `<circle cx="36" cy="${(y + base) / 2 + 10}" r="4" fill="${C.marigold}"/>` + pane(x + 22, y + 12, 58, 50),
  ][n]
  const floors = tall ? pane(x + 24, 388, 72, 88) + pane(-x - 96, 388, 72, 88) + pots(x + 46, 478, C.rose) + pots(-x - 60, 478, C.marigold) + cut.rect(x + 18, 476, w - 36, 9, 4, P.frame, { sh: 3 }) : ''
  return roof + wall + shop(tall ? 546 : q.winBottom + 44) + floors + cut.rect(-62, q.winTop, 124, q.winBottom - q.winTop, 10, P.frame, { sh: 5 }) + `<rect x="-54" y="${q.winTop + 8}" width="108" height="${q.winBottom - q.winTop - 8}" rx="5" fill="${P.window}"/>`
}
/** Curtains and sill: what lies in front of a neighbour. */
export function sillArt(q: Geo, k: number): string {
  const n = ((k % 3) + 3) % 3, a = [C.coral, C.lemon, C.teal][n]
  return `<path d="M-54 ${q.winTop + 8}H54V${q.winTop + 20}Q40 ${q.winTop + 32} 27 ${q.winTop + 20}Q13 ${q.winTop + 32} 0 ${q.winTop + 20}Q-13 ${q.winTop + 32} -27 ${q.winTop + 20}Q-40 ${q.winTop + 32} -54 ${q.winTop + 20}Z" fill="${a}"/>` +
    cut.rect(-70, q.winBottom - 6, 140, 14, 6, P.frame, { sh: 5 })
}

/** One cell of street from the far pavement down to the tray, left edge on x = 0. */
export function slabArt(q: Geo, wet: boolean, i: number): string {
  const c = q.cell, r = Math.abs(Math.sin(i * 12.9898) * 43758.5) % 1, r2 = Math.abs(Math.sin(i * 78.233) * 12345.7) % 1
  const surface = wet
    ? `<path d="${blob(c * 0.24, 7 + r * 5, 6, 0.2, i)}" fill="${P.sheen}" opacity=".7" transform="translate(${c * (0.3 + r * 0.4)} ${q.top + 15 + r2 * 9}) rotate(-6)"/><path d="${blob(c * 0.2, 5, 6, 0.2, i + 5)}" fill="${P.wetDeep}" transform="translate(${c * (0.3 + r2 * 0.4)} ${q.bottom - 11})"/>`
    : `<path d="M0 ${q.top + 5}V${q.bottom}" stroke="${P.seam}" stroke-width="3"/><circle cx="${c * (0.15 + r * 0.7)}" cy="${q.top + 11}" r="2.4" fill="${P.seam}"/><circle cx="${c * (0.15 + r2 * 0.7)}" cy="${q.bottom - 9}" r="3" fill="${P.seam}"/>`
  return `<rect x="-.5" y="${q.far}" width="${c + 1}" height="${q.top - q.far + 1}" fill="${P.kerb}"/><path d="M0 ${q.far}V${q.top}" stroke="${P.kerbSeam}" stroke-width="3"/><rect x="-.5" y="${q.top - 9}" width="${c + 1}" height="9" fill="${P.kerbSeam}"/>` +
    `<rect x="-.5" y="${q.top}" width="${c + 1}" height="${q.bottom - q.top}" fill="${wet ? P.wet : P.dry}"/><rect x="-.5" y="${q.top}" width="${c + 1}" height="5" fill="${wet ? P.shade : P.edge}" opacity=".45"/>${surface}` +
    `<rect x="-.5" y="${q.bottom}" width="${c + 1}" height="${q.front - q.bottom}" fill="${wet ? P.shade : P.edge}"/>` +
    `<rect x="-.5" y="${q.front}" width="${c + 1}" height="900" fill="${P.kerb}"/><rect x="-.5" y="${q.front}" width="${c + 1}" height="10" fill="${C.ink}" opacity=".13"/>` +
    `<path d="M${i % 2 ? 0 : c / 2} ${q.front + 10}v46M${i % 2 ? c / 2 : 0} ${q.front + 56}v70M0 ${q.front + 56}H${c}M0 ${q.front + 126}H${c}" stroke="${P.kerbSeam}" stroke-width="3"/>`
}

/** A street lamp, foot on y = 0, the lamp `h` above it on an arm to the left. */
export function lampArt(h: number, arm: number): string {
  const post = '#4F6B7D'
  return `<ellipse cy="2" rx="24" ry="6" fill="${C.ink}" opacity=".16"/>` + cut.path(`M-8 0L-5 ${-h + 16}H5L8 0Z`, post, { sh: 4 }) + cut.rect(-14, -12, 28, 14, 5, darken(post, 0.15), { sh: 2 }) +
    cut.stroke(`M0 ${-h + 24}C0 ${-h - 4} -10 ${-h} ${-arm} ${-h}`, post, 9, { sh: 3 }) + cut.path(`M${-arm - 20} ${-h + 16}C${-arm - 18} ${-h - 10} ${-arm + 18} ${-h - 10} ${-arm + 20} ${-h + 16}Z`, darken(post, 0.15), { sh: 3 }) + `<ellipse cx="${-arm}" cy="${-h + 17}" rx="15" ry="7" fill="${C.lemon}"/>`
}
/**
 * A thick twisted rope hanging down `len` from 0,0. The twist is counted from below, so that it comes along when
 * somebody pulls.
 */
export function cordArt(len: number): string {
  let twist = ''
  for (let y = len - 4; y > 8; y -= 14) twist += `M-4.5 ${y.toFixed(1)}C-1 ${(y - 1).toFixed(1)} 1 ${(y - 8).toFixed(1)} 4.5 ${(y - 9).toFixed(1)}`
  return cut.line([[0, 0], [0, +len.toFixed(1)]], P.ropeDark, 14, { sh: 4 }) + `<path d="${twist}" fill="none" stroke="${P.rope}" stroke-width="7.5" stroke-linecap="round"/>`
}
/** What one pulls it by: a knot as big as a ball, middle on 0,0. Never a loop: a loop on a lamp post means something else. */
export function knotArt(): string {
  const lay = (d: string) => `<path d="${d}" fill="none" stroke="${P.rope}" stroke-width="9" stroke-linecap="round"/>`
  return cut.line([[0, 20], [0, 36]], P.ropeDark, 15, { sh: 3 }) + `<path d="M-4.5 37C-1 36 1 32 4.5 31" fill="none" stroke="${P.rope}" stroke-width="7.5" stroke-linecap="round"/>` +
    cut.circle(0, 0, 27, P.ropeDark, { sh: 5 }) + lay('M-17 -12Q-24 0 -17 12') + lay('M17 -12Q24 0 17 12') + lay('M-8 -20Q0 -23 8 -20') + lay('M-8 20Q0 23 8 20') +
    lay('M-7 -9Q0 -12 7 -9') + lay('M-8 1H8') + lay('M-7 11Q0 14 7 11') + `<path d="M-19 -9Q-14 -19 -5 -22" fill="none" stroke="${lighten(P.rope, 0.45)}" stroke-width="3.5" stroke-linecap="round"/>`
}

/** What the children have chalked on the pavement: a hopscotch, or the cat. Middle on 0,0. */
export function chalkArt(hopscotch: boolean): string {
  const line = (d: string) => `<path d="${d}" fill="none" stroke="#FFFDF7" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" opacity=".85"/>`
  if (!hopscotch) return line('M-52 30C-66 -2 -44 -28 -14 -24L-6 -42L8 -26C30 -30 34 -30 44 -42L50 -20C66 4 54 34 28 38C0 42 -30 42 -52 30ZM10 -4q6 7 12 0M36 -4q6 7 12 0M24 10q5 7 10 0M-50 26C-88 30 -92 -4 -74 -10') + line('M84 -30v26M71 -17h26M75 -26l18 18M93 -26l-18 18')
  const box = (x: number, y: number) => `M${x + 2} ${y - 22}L${x + 45} ${y - 24}L${x + 43} ${y + 23}L${x} ${y + 21}Z`
  return line(box(-158, 0) + box(-112, 0) + box(-66, -25) + box(-66, 24) + box(-20, 0) + box(26, -25) + box(26, 24) + 'M76 -26C118 -40 142 -18 136 6C130 34 104 34 76 24Z') + cut.path('M-102 2C-102 -12 -80 -12 -78 0C-78 12 -100 14 -102 2Z', '#9C94B3', { sh: 3 })
}

/** The crate of spare parts, with a dent for each of them. */
export function trayArt(q: Geo, xs: number[]): string {
  const step = xs[1] - xs[0], x0 = xs[0] - step / 2 + 6, w = xs[xs.length - 1] - xs[0] + step - 12, top = q.tray.y - 47, h = 100
  return cut.rect(x0, top, w, h + 26, 20, P.wood, { sh: 7 }) + `<rect x="${x0}" y="${top + h - 2}" width="${w}" height="28" rx="14" fill="${darken(P.wood, 0.07)}"/>` +
    `<rect x="${x0 + 9}" y="${top + 9}" width="${w - 18}" height="${h - 14}" rx="14" fill="${P.woodDark}"/>` +
    `<path d="M${x0 + 24} ${top + 5}H${x0 + w * 0.6}" stroke="${lighten(P.wood, 0.3)}" stroke-width="5" stroke-linecap="round"/>` +
    xs.map(x => `<ellipse cx="${x}" cy="${q.tray.y + 3}" rx="${step * 0.4}" ry="37" fill="${P.woodDeep}" opacity=".55"/>`).join('')
}
/** The bow on a brand-new object. */
export const bowArt = (): string => cut.path('M0 0C-10 -18 -30 -18 -27 0C-30 16 -10 14 0 0C10 14 30 16 27 0C30 -18 10 -18 0 0Z', C.rose, { sh: 3 }) + cut.circle(0, 0, 7, lighten(C.rose, 0.3), { sh: 0 })

/** One half of the opening ribbon, from its post on y = 0 down (or up, `s` = −1) to the bow. `h` is the height of the road. */
export const ribbonHalf = (h: number, s: 1 | -1): string => `<path d="M-9 0H9V${s * h * 0.5}L0 ${s * (h * 0.5 - 9)}L-9 ${s * h * 0.5}Z" fill="${P.ribbon}"/><path d="M-4 0V${s * (h * 0.5 - 14)}" stroke="${lighten(P.ribbon, 0.35)}" stroke-width="3"/>`
export const ribbonPost = (): string => cut.rect(-7, -50, 14, 56, 6, C.marigold, { sh: 3 }) + cut.circle(0, -52, 9, C.lemon, { sh: 2 })
export const ribbonBow = (): string => `<g transform="scale(1.5)">${cut.path('M0 0C-10 -20 -34 -20 -30 0C-34 18 -10 16 0 0C10 16 34 18 30 0C34 -20 10 -20 0 0Z', P.ribbon, { sh: 4 })}${cut.path('M-3 4L-16 32L-6 28L0 36L3 6ZM3 4L16 32L6 28L0 36L-3 6Z', darken(P.ribbon, 0.1), { sh: 2 })}<circle r="8" fill="${lighten(P.ribbon, 0.3)}"/></g>`
