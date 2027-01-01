import { blob, C, cut, darken, lighten, mix, smooth, star } from '../../kit'
import { K } from './palette'
import { HEIGHT, profile, type Shape } from './shapes'

const P = (deg: number, r: number) => `${(Math.sin((deg * Math.PI) / 180) * r).toFixed(1)} ${(-Math.cos((deg * Math.PI) / 180) * r).toFixed(1)}`
/** Outline of a dough wheel whose rim is raised by `height(degrees)`. */
export function rimPath(r: number, height: (deg: number) => number, step = 3): string {
  const n = Math.round(360 / step), at = (i: number) => r + height(i * step)
  // Curves through the middles of neighbouring samples are smooth without any more points.
  let d = ''
  for (let i = 0; i <= n; i++) {
    const mid = P((i + 0.5) * step, (at(i) + at((i + 1) % n)) / 2)
    d += i ? `Q${P(i * step, at(i % n))} ${mid}` : `M${mid}`
  }
  return d + 'Z'
}
/** The red swirl of a cinnamon bun, from the middle outwards. */
export function swirlPath(r: number, turns = 2.35): string {
  const pts: [number, number][] = [], n = Math.round(turns * 14)
  for (let i = 0; i <= n; i++) { const a = (i / 14) * Math.PI * 2, k = r * (0.1 + 0.9 * (i / n)); pts.push([Math.cos(a) * k, Math.sin(a) * k]) }
  return smooth(pts, false)
}
/** One of the eight red buttons. */
export const buttonArt = (r = 25): string =>
  `<ellipse cx="0" cy="${r * 0.24}" rx="${r * 1.2}" ry="${r * 1.12}" fill="${K.crust}" opacity=".55"/>` + cut.circle(0, 0, r, K.red, { sh: 4 }) +
  `<circle r="${r * 0.68}" fill="${lighten(K.red, 0.16)}"/><path d="M${-r * 0.5} ${-r * 0.2}Q${-r * 0.4} ${-r * 0.62} ${r * 0.05} ${-r * 0.62}" fill="none" stroke="#fff" stroke-width="${r * 0.2}" stroke-linecap="round" opacity=".85"/>`

/** A whole small wheel, baked golden. */
export function bakedWheel(shapes: readonly (Shape | null)[], r: number): string {
  const k = r / 320, h = (deg: number) => shapes.reduce((sum, s, i) => { const off = ((deg - i * 45 + 540) % 360) - 180; return sum + (s ? profile(off, HEIGHT[s]) * k * 1.5 : 0) }, 0)
  const buttons = shapes.map((s, i) => `<g transform="rotate(${i * 45}) translate(0 ${-r - (s ? HEIGHT[s] * k * 1.25 : 0) + r * 0.13})"><circle r="${r * 0.095}" fill="${darken(K.red, 0.1)}"/></g>`).join('')
  return cut.path(rimPath(r, h, 5), '#A85F2A', { sh: 5 }) + `<path d="${rimPath(r * 0.93, d => h(d) * 0.94, 5)}" fill="#EDB050"/><path d="${swirlPath(r * 0.72)}" fill="none" stroke="#B8432B" stroke-width="${r * 0.13}" stroke-linecap="round"/>` +
    `<path d="M${-r * 0.62} ${-r * 0.5}Q${-r * 0.36} ${-r * 0.8} ${r * 0.06} ${-r * 0.82}" fill="none" stroke="#FFE3A0" stroke-width="${r * 0.07}" stroke-linecap="round"/>` + buttons
}

// ------------------------------------------------------------------------------------------- goals

const socket = (x: number, y: number, r: number) =>
  `<g class="bulb" transform="translate(${x} ${y})"><circle r="${r * 1.32}" fill="#4A3558"/><circle class="glass" r="${r}" fill="#8C86A8"/><path d="M${-r * 0.5} ${-r * 0.1}Q${-r * 0.42} ${-r * 0.56} ${r * 0.06} ${-r * 0.58}" fill="none" stroke="#fff" stroke-width="${r * 0.24}" stroke-linecap="round" opacity=".8"/></g>`
export const halo = (r: number): string => `<path d="${star(r, 14, 0.8)}" fill="#FFE182" opacity=".75"/><circle r="${r * 0.72}" fill="#FFF6CF" opacity=".85"/>`

/** Hangs from 0,0, the knot of its rope; the lower rim is at y = 88. */
export const bellArt = (): string =>
  `<g class="halo" opacity="0" transform="translate(0 50)">${halo(82)}</g>` +
  `<path d="M0 -12V12" stroke="${darken(K.wood, 0.3)}" stroke-width="8" stroke-linecap="round"/><g class="clapper">${cut.circle(0, 88, 11, darken(K.brass, 0.35), { sh: 3 })}</g>` +
  cut.path('M0 6C28 6 31 28 33 50C34 64 40 70 47 78Q49 86 41 86H-41Q-49 86 -47 78C-40 70 -34 64 -33 50C-31 28 -28 6 0 6Z', K.brass) +
  `<path d="M-38 70H38" stroke="${K.red}" stroke-width="9" stroke-linecap="round"/><path d="M-20 26Q-16 14 -4 13" fill="none" stroke="#FFF0B8" stroke-width="6" stroke-linecap="round"/>` + socket(0, 42, 14)

/** Gull's swing: the bar is at y = 0, `bulbs` tell how often he has to miss. */
export function swingArt(bulbs: number): string {
  const xs = bulbs === 1 ? [0] : [-30, 30]
  return cut.rect(-66, -8, 132, 20, 10, K.wood, { sh: 4 }) + `<path d="M-56 -3H40" stroke="${lighten(K.wood, 0.3)}" stroke-width="4" stroke-linecap="round"/>` + xs.slice(0, bulbs).map(x => socket(x, 2, 11)).join('')
}
/** The gull stands on 0,0. He has brought his own napkin. Parts are moved by `Gull`. */
export const gullArt = (): string => {
  const wing = (s: number) => `<g class="wing${s < 0 ? 'L' : 'R'}"><g transform="scale(${s} 1)">${cut.path('M0 0C18 -6 34 6 40 26C44 42 34 54 22 56C12 44 -2 24 0 0Z', '#A9B4C6', { sh: 3 })}<path d="M22 56C34 54 44 42 40 26L30 40Z" fill="#4D4A66"/></g></g>`
  return `<path class="feet" d="M-13 -14V0M-13 0h-9M-13 0h7M13 -14V0M13 0h-7M13 0h9" stroke="#F08A2C" stroke-width="6" stroke-linecap="round"/><g class="tilt">` +
    cut.path('M0 -96C26 -96 34 -76 36 -56C42 -30 30 -8 0 -8C-30 -8 -42 -30 -36 -56C-34 -76 -26 -96 0 -96Z', K.gull, { sh: 5 }) +
    `<path d="M-32 -46C-20 -30 20 -30 32 -46L22 -14Q0 -2 -22 -14Z" fill="${K.red}"/><path d="M-20 -32l8 18M0 -30v20M20 -32l-8 18M-27 -24Q0 -14 27 -24" stroke="#fff" stroke-width="4" fill="none" opacity=".85"/>` +
    `<path d="M-32 -46C-20 -33 20 -33 32 -46" fill="none" stroke="${darken(K.red, 0.2)}" stroke-width="6" stroke-linecap="round"/>` + wing(-1).replace('<g class="wingL">', '<g class="wingL" transform="translate(-32 -60)">') + wing(1).replace('<g class="wingR">', '<g class="wingR" transform="translate(32 -60)">') +
    `<path d="M-6 -94q-8 -12 -2 -18M2 -95q0 -12 8 -15" fill="none" stroke="${K.gull}" stroke-width="6" stroke-linecap="round"/><g class="face"></g><g class="beak" transform="translate(0 -60)"><g class="lower"><path d="M-9 2Q0 22 9 2Z" fill="#D96A1E"/><path class="tongue" d="M-4 6V6" stroke="#ff8fa3" stroke-width="8" stroke-linecap="round"/></g>${cut.path('M-14 2C-14 -12 14 -12 14 2C12 14 6 18 0 26C-6 18 -12 14 -14 2Z', '#F59B35', { sh: 2 })}<path d="M-6 -3Q0 -7 6 -3" stroke="#FFD08A" stroke-width="4" fill="none" stroke-linecap="round"/></g></g>`
}

/** A little waisted tea glass on its saucer, standing on y = 0, about 62 high. */
export const teaGlass = (): string =>
  `<ellipse cx="0" cy="-3" rx="23" ry="6" fill="${K.red}"/><ellipse cx="0" cy="-5" rx="17" ry="3.500" fill="#fff"/><g class="tea"><circle class="shine" cx="0" cy="-32" r="34" fill="${K.bulb}" opacity="0"/>` +
  `<path class="fill" d="M-14 -50C-12 -38 -9 -34 -10 -27C-15 -18 -13 -8 -8 -7H8C13 -8 15 -18 10 -27C9 -34 12 -38 14 -50Z" fill="${K.teaPale}"/></g>` +
  `<path d="M-17 -61C-14 -42 -9 -36 -10 -28C-16 -18 -14 -6 -8 -5H8C14 -6 16 -18 10 -28C9 -36 14 -42 17 -61Z" fill="#fff" opacity=".38"/><path d="M-17 -61H17" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".9"/><path d="M-9 -52C-8 -42 -5 -36 -6 -28" stroke="#fff" stroke-width="3.500" fill="none" stroke-linecap="round" opacity=".9"/>`
/** A big lump of sugar, centred. */
export const sugarArt = (s = 13): string =>
  cut.rect(-s, -s, s * 2, s * 2, s * 0.35, '#FFFFFF', { sh: 3 }) + `<path d="M${s * 0.35} ${-s}H${s * 0.65}Q${s} ${-s} ${s} ${-s * 0.65}V${s * 0.65}Q${s} ${s} ${s * 0.65} ${s}H${s * 0.35}Z" fill="#D9E4F2"/><path d="M${-s * 0.55} ${-s * 0.5}h${s * 0.5}" stroke="#E9EFF8" stroke-width="3" stroke-linecap="round"/>`
/** The copper tray, its rim at y = 0. */
export function trayArt(half: number, bulbs: readonly number[]): string {
  return cut.path(`M${-half} -6Q${-half - 6} 10 ${-half + 16} 14H${half - 16}Q${half + 6} 10 ${half} -6Z`, '#C9743F', { sh: 5 }) + `<ellipse cx="0" cy="-5" rx="${half}" ry="9" fill="#E59A62"/><ellipse cx="0" cy="-5" rx="${half - 10}" ry="5.500" fill="#F2B784"/>` + bulbs.map(x => socket(x, 6, 7.5)).join('')
}

// ------------------------------------------------------------------------------------------- machine and booth

/** The rolling pin, lying across the rim. `.grain` is shifted to make it roll. */
export const pinArt = (): string =>
  cut.rect(-78, -8, 156, 16, 8, K.red, { sh: 4 }) + cut.rect(-55, -20, 110, 40, 13, '#E2B06C', { sh: 5 }) +
  `<g clip-path="url(#zipla-pehlivan-pin)"><g class="grain">${[-40, 0, 40].map(y => `<path d="M-38 ${y - 8}H-8M6 ${y + 4}H40M-22 ${y + 14}H22" stroke="#B97F3F" stroke-width="4" stroke-linecap="round"/>`).join('')}</g></g><path d="M-46 -13H30" stroke="#F6D9A6" stroke-width="5" stroke-linecap="round"/>`
export const pinDefs = (): string => `<clipPath id="zipla-pehlivan-pin"><rect x="-55" y="-20" width="110" height="40" rx="13"/></clipPath>`

/** The baker's peel, blade up, about 110 × 170, centred. */
export const paddleArt = (): string =>
  cut.path('M-9 86Q0 92 9 86L10 24C46 20 58 -6 54 -38C50 -72 26 -88 0 -88C-26 -88 -50 -72 -54 -38C-58 -6 -46 20 -10 24Z', '#D9A05B') +
  `<path d="M-40 -34C-38 -58 -20 -74 2 -75" fill="none" stroke="#F3CE95" stroke-width="8" stroke-linecap="round"/><path d="M-26 -8C-14 -20 14 -20 26 -8M-16 6C-8 -2 8 -2 16 6" fill="none" stroke="#A9622B" stroke-width="6" stroke-linecap="round" opacity=".55"/>` +
  `<path d="${blob(24, 15, 7, 0.16, 5)}" transform="translate(12 -42)" fill="${K.cream}" opacity=".75"/><circle cx="0" cy="74" r="4.500" fill="#7C4A22"/>`

/** The hook for the finished wheel. Empty, it only shows where one belongs. */
export const hookArt = (): string =>
  cut.circle(0, 0, 60, '#7A3350', { sh: 0 }) + `<circle r="50" fill="none" stroke="#9C4C66" stroke-width="5" stroke-dasharray="3 15" stroke-linecap="round"/>` +
  `<path d="M0 -34V-8M0 -8a13 13 0 1 0 13 13" fill="none" stroke="#3E2036" stroke-width="10" stroke-linecap="round" transform="translate(2 5)" opacity=".5"/><path d="M0 -34V-8M0 -8a13 13 0 1 0 13 13" fill="none" stroke="${K.brass}" stroke-width="10" stroke-linecap="round"/>`

/** The barrel organ, 150 × 260, centred. The crank hangs at (52, 30) and is a sprite of its own. */
export function organArt(): string {
  const pipe = (x: number, h: number, c: string) => cut.path(`M${x - 11} -40V${-40 - h}Q${x} ${-48 - h} ${x + 11} ${-40 - h}V-40Z`, c, { sh: 4 }) + `<path d="M${x - 7} -62h14l-4 9h-6Z" fill="${darken(c, 0.5)}"/><path d="M${x - 6} ${-44 - h + 8}V-72" stroke="${lighten(c, 0.5)}" stroke-width="4" stroke-linecap="round"/>`
  return `<ellipse cx="0" cy="130" rx="86" ry="12" fill="${C.ink}" opacity=".2"/>` +
    [-44, 44].map(x => cut.circle(x, 108, 24, K.red, { sh: 4 }) + `<circle cx="${x}" cy="108" r="15" fill="${K.cream}"/><path d="M${x - 14} 108h28M${x} 94v28" stroke="${K.red}" stroke-width="4"/><circle cx="${x}" cy="108" r="5" fill="${K.brass}"/>`).join('') +
    `<g class="pipes">${pipe(-48, 42, K.brass)}${pipe(-24, 64, mix(K.brass, '#FFE9B0', 0.3))}${pipe(0, 84, K.brass)}${pipe(24, 64, mix(K.brass, '#FFE9B0', 0.3))}${pipe(48, 42, K.brass)}</g>` +
    cut.rect(-74, -44, 148, 140, 16, '#2D8C88') + `<rect x="-74" y="-44" width="148" height="24" rx="12" fill="${K.red}"/><path d="M-66 -38H40" stroke="#FF8A7A" stroke-width="5" stroke-linecap="round"/>` +
    `<rect x="-60" y="-8" width="88" height="90" rx="12" fill="${K.cream}"/><rect x="-52" y="0" width="72" height="44" rx="8" fill="#4A2A3C"/><g class="card">${[0, 1, 2, 3].map(i => `<rect x="${-46 + i * 17}" y="${8 + (i % 2) * 14}" width="10" height="10" rx="3" fill="${K.dough}"/>`).join('')}</g>` +
    `<g class="mouth"><path d="M-40 58Q-16 72 8 58" fill="none" stroke="${K.red}" stroke-width="6" stroke-linecap="round"/></g>` +
    [-64, -32, 0, 32, 64].map(x => `<circle cx="${x}" cy="-32" r="6" fill="${K.bulb}"/>`).join('')
}
/** The crank turns around 0,0; its knob hangs at (0, 46). */
export const crankArt = (): string =>
  `<g class="halo" opacity="0" transform="translate(0 30)">${halo(54)}</g>` + cut.line([[0, 0], [0, 44]], '#5A4568', 12, { sh: 3 }) + cut.circle(0, 0, 15, K.brass, { sh: 3 }) + `<circle r="6" fill="#5A4568"/>` + cut.circle(0, 46, 19, K.red, { sh: 4 }) + `<path d="M-10 42Q-8 33 2 33" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>`

// ------------------------------------------------------------------------------------------- Şaziye

const inkLine = (d: string, w = 5, c: string = C.ink) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
export type SaziyeMood = 'poker' | 'down' | 'snort' | 'laugh' | 'talk' | 'side'
export function saziyeFace(m: SaziyeMood): string {
  const lip = '#D32F4B', lids = inkLine('M-31 -7H-12M31 -7H12', 5, '#7E4FA8')
  const half = (dx: number) => [-21, 21].map(x => `<path d="M${x - 7 + dx} -5H${x + 7 + dx}A7 9 0 0 1 ${x - 7 + dx} -5Z" fill="${C.ink}"/>`).join('') + lids
  const arcs = inkLine('M-30 -3Q-21 -15 -12 -3M12 -3Q21 -15 30 -3')
  switch (m) {
    case 'poker': return half(0) + inkLine('M-9 17H9', 6, lip)
    case 'side': return half(4) + inkLine('M-9 17H9', 6, lip)
    case 'talk': return half(0) + `<ellipse cx="0" cy="18" rx="9" ry="6" fill="#8c2f45" stroke="${lip}" stroke-width="5"/>`
    case 'down': return half(0) + inkLine('M-10 21Q0 12 10 21', 6, lip) + inkLine('M-32 -20L-14 -16M32 -20L14 -16', 5, '#A8481C')
    case 'snort': return inkLine('M-30 -9L-14 -5L-30 -1M30 -9L14 -5L30 -1') + inkLine('M-12 17Q-6 12 0 17T12 17', 6, lip)
    case 'laugh': return arcs + `<path d="M-18 8Q0 4 18 8Q20 36 0 36Q-20 36 -18 8Z" fill="#8c2f45" stroke="${lip}" stroke-width="5"/><ellipse cx="0" cy="30" rx="9" ry="5" fill="#ff8fa3"/>`
  }
}
/** Bust for the ticket window, chin at about y = 20, bun up to −78; the counter covers her from y = 62. */
export const saziyeArt = (): string =>
  cut.path('M-52 60C-52 42 -34 34 0 34C34 34 52 42 52 60Z', '#7E4FA8', { sh: 4 }) + [[-32, 52], [32, 53], [-12, 46], [16, 47]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#C9A3E8"/>`).join('') +
  `<g class="head"><g class="bun">${cut.path(blob(30, 24, 7, 0.06, 2), '#E8722C', { sh: 4, attrs: 'transform="translate(0 -44)"' })}${cut.path(blob(24, 19, 7, 0.06, 3), '#F28A3C', { sh: 3, attrs: 'transform="translate(2 -66)"' })}${cut.path(blob(16, 13, 7, 0.05, 4), '#E8722C', { sh: 2, attrs: 'transform="translate(-1 -84)"' })}<path d="M-14 -46Q0 -36 16 -48M-10 -68Q2 -60 14 -70" fill="none" stroke="#FFC08A" stroke-width="4" stroke-linecap="round"/><g class="curl"></g></g>` +
  cut.path('M-44 4C-48 -40 48 -40 44 4C50 14 44 24 38 22C40 -6 20 -18 0 -18C-20 -18 -40 -6 -38 22C-44 24 -50 14 -44 4Z', '#E8722C', { sh: 0 }) +
  cut.path('M-38 -4C-38 -30 38 -30 38 -4C38 24 22 38 0 38C-22 38 -38 24 -38 -4Z', '#FBD3B4', { sh: 4 }) +
  `<path d="M-38 -8C-34 -28 -14 -32 0 -24C14 -32 34 -28 38 -8C24 -20 8 -20 0 -18C-8 -20 -24 -20 -38 -8Z" fill="#F28A3C"/><ellipse cx="-27" cy="12" rx="8" ry="5.500" fill="${C.pink}" opacity=".75"/><ellipse cx="27" cy="12" rx="8" ry="5.500" fill="${C.pink}" opacity=".75"/><circle cx="18" cy="21" r="2.600" fill="#7A3B2A"/>` +
  `<circle cx="-40" cy="22" r="6" fill="${K.bulb}"/><circle cx="40" cy="22" r="6" fill="${K.bulb}"/><g class="face">${saziyeFace('poker')}</g></g>` +
  `<g class="tickets">${[[-35, 42, -38], [-20, 50, -20], [0, 53, 0], [20, 50, 20], [35, 42, 38]].map(([x, y, r], i) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-9" y="-6" width="18" height="12" rx="2.500" fill="${i % 2 ? K.umbrella : K.bulb}"/><path d="M0 -4V4" stroke="#fff" stroke-width="2" stroke-dasharray="2 2"/></g>`).join('')}</g>`
/**
 * The curl that springs out of her bun, drawn to a length of 0…1. `sideways`: out of the window and past its frame, because in
 * landscape the awning and the peel hide everything above her head.
 */
export function curlArt(len: number, sideways: boolean): string {
  const pts: [number, number][] = [], [x, y, dx, dy, r] = sideways ? [30, -30, 2.8, 0.1, 13] : [16, -74, 1.9, -0.5, 9]
  for (let i = 0; i <= 30; i++) { const a = (i / 30) * Math.PI * 7; pts.push([x + (i * dx + Math.cos(a) * r) * len, y + (i * dy + Math.sin(a) * r) * len]) }
  return inkLine(smooth(pts, false), sideways ? 6.5 : 5.5, '#E8722C')
}
