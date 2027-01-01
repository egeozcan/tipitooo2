import { blob, C, cut, darken, lighten, mix } from '../../kit'
import { P } from './palette'

/** Things that can be plugged into the drum. */
export type Kind = 'terlik' | 'simit' | 'balik' | 'el' | 'tava' | 'tarak'
/** What a drum can carry: an object, or the mayor. */
export type Load = Kind | 'baskan'
/** What can be left on the road. `hop` is the dome of an empty slot, `kedi` the cat's own signature. */
export type Mark = Load | 'hop' | 'kedi'

/** How far the machine is thrown up when it prints this. */
export const LURCH: Record<Load | 'hop', number> = { terlik: 10, simit: 16, balik: 14, el: 8, tava: 24, tarak: 6, baskan: 30, hop: 20 }
export const PAINT: Record<Load | 'kedi', string> = {
  terlik: '#E2426D', simit: '#E6A21F', balik: '#2E86C9', el: '#3FA66B', tava: '#C8452E', tarak: '#FFF1CC', baskan: '#7B4FB0', kedi: '#FBEFD9',
}

// ------------------------------------------------------------------ silhouettes
// Path data inside 76 × 126 units, centred on 0,0. Overlapping parts turn the same way round, so they melt into one shape.

const disc = (x: number, y: number, rx: number, ry = rx) => `M${x - rx} ${y}A${rx} ${ry} 0 1 1 ${x + rx} ${y}A${rx} ${ry} 0 1 1 ${x - rx} ${y}Z`
const hole = (x: number, y: number, r: number) => `M${x - r} ${y}A${r} ${r} 0 1 0 ${x + r} ${y}A${r} ${r} 0 1 0 ${x - r} ${y}Z`
/** A thick rounded bar from a to b. */
function bar(ax: number, ay: number, bx: number, by: number, r: number, r2 = r): string {
  const l = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / l, ny = (bx - ax) / l, f = (v: number) => v.toFixed(1)
  return `M${f(ax + nx * r)} ${f(ay + ny * r)}A${r} ${r} 0 0 1 ${f(ax - nx * r)} ${f(ay - ny * r)}L${f(bx - nx * r2)} ${f(by - ny * r2)}A${r2} ${r2} 0 0 1 ${f(bx + nx * r2)} ${f(by + ny * r2)}Z`
}
const SOLE = 'M0 -61C21 -61 32 -46 31 -25C30 -8 25 3 25 20C25 45 16 61 0 61C-16 61 -25 45 -25 20C-25 3 -30 -8 -31 -25C-32 -46 -21 -61 0 -61Z'
const STRAP = 'M-38 -33C-28 -49 28 -49 38 -33C42 -20 42 -6 38 7C26 -5 -26 -5 -38 7C-42 -6 -42 -20 -38 -33Z'
const FISH = 'M0 -62C17 -54 32 -30 31 -3C30 16 20 29 11 37C20 41 33 51 36 62C21 63 9 59 0 53C-9 59 -21 63 -36 62C-33 51 -20 41 -11 37C-20 29 -30 16 -31 -3C-32 -30 -17 -54 0 -62Z'
const FINS = 'M-20 -18L-20 14L-41 10ZM20 -18L41 10L20 14Z'
const GLOVE = [[-22, -37], [-6, -53], [12, -51], [29, -34]].map(([x, y], i) => bar(x, y, [-14, -4, 6, 15][i], 8, 7.5, 8)).join('') +
  bar(-31, 0, -12, 24, 8.5, 12) + 'M-22 4C-20 -4 20 -4 23 4L22 42H-22Z' + bar(-19, 50, 19, 50, 11)
const PAN = disc(0, -24, 38) + bar(0, 10, 0, 52, 9.5, 9.5) + hole(0, 53, 4)
const COMB = bar(-26, -40, 26, -40, 13) + 'M-38 -40H38V-14H-38Z' + [0, 1, 2, 3, 4, 5, 6].map(i => bar(-33.6 + i * 11.2, -18, -33.6 + i * 11.2, 44 - Math.abs(i - 3) * 2, 4.4, 3)).join('')
const MAYOR = 'M-23 -62H23L26 -26H-26Z' + bar(-35, -26, 35, -26, 6.5) + disc(0, 14, 34, 39)
const MOUSTACHE = 'M0 11C8 2 20 2 27 9C33 14 39 12 42 5C46 20 36 33 21 32C11 31 4 26 0 21C-4 26 -11 31 -21 32C-36 33 -46 20 -42 5C-39 12 -33 14 -27 9C-20 2 -8 2 0 11Z'
const CAT = 'M0 -20C24 -20 37 -4 36 20C35 44 22 58 9 58C4 58 2 56 0 53C-2 56 -4 58 -9 58C-22 58 -35 44 -36 20C-37 -4 -24 -20 0 -20Z' +
  bar(4, -12, 17, -30, 8, 7.5) + bar(17, -30, 17, -43, 7.5, 7) + bar(17, -43, 4, -54, 7, 6) + bar(4, -54, -10, -50, 6, 5)

const SHAPE: Record<Load | 'kedi', string> = {
  terlik: SOLE + STRAP, simit: disc(0, 0, 39) + hole(0, 0, 15), balik: FISH + FINS,
  el: GLOVE, tava: PAN, tarak: COMB, baskan: MAYOR + MOUSTACHE, kedi: CAT,
}

const line = (d: string, c: string, w: number, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`
const fill = (d: string, c: string, x = '') => `<path d="${d}" fill="${c}" ${x}/>`
const dot = (x: number, y: number, r: number, c: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`

/** The eight turns of a simit's twist. */
const TWIST = Array.from({ length: 8 }, (_, i) => `<path d="M-3 -16C6 -20 9 -30 3 -37" transform="rotate(${i * 45})"/>`).join('')
const SESAME = Array.from({ length: 26 }, (_, i) => {
  const a = i * 137.5, r = 20 + ((i * 7.3) % 15)
  return [Math.cos(a) * r, Math.sin(a) * r, i * 47] as const
})
const sesame = (c: string, s = 1) => SESAME.map(([x, y, r]) => `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${2.9 * s}" ry="${1.7 * s}" fill="${c}" transform="rotate(${r} ${x.toFixed(1)} ${y.toFixed(1)})"/>`).join('')
const SCALES = 'M-15 -8Q-8 0 0 -8Q8 0 15 -8M-21 8Q-14 16 -7 8Q0 16 7 8Q14 16 21 8M-9 24Q0 32 9 24'

// ------------------------------------------------------------------ prints

/** The mayor pulls a different face every time he hits the cement. */
export const GRIMACES = 4
const grimace = (n: number, dark: string, tongue: string) => {
  const eye = (x: number, r: number) => dot(x, -3, r, dark), squint = (x: number) => line(`M${x - 8} -3Q${x} -11 ${x + 8} -3`, dark, 4.5)
  return [
    () => eye(-13, 6.5) + eye(13, 6.5) + `<ellipse cy="42" rx="7.5" ry="8" fill="${dark}"/>`,
    () => squint(-13) + squint(13) + `<path d="M-12 37H12Q11 50 0 50Q-11 50 -12 37Z" fill="${dark}"/>`,
    () => eye(-13, 6.5) + squint(13) + `<path d="M-10 38H10V42H-10Z" fill="${dark}"/><path d="M-5 41H9V49Q2 57 -5 49Z" fill="${tongue}"/>`,
    () => line('M-19 -8L-8 -2L-19 4M19 -8L8 -2L19 4', dark, 4.5) + line('M-10 44Q-5 38 0 44Q5 50 10 44', dark, 4.5),
  ][n % GRIMACES]()
}
/** Lines and ridges inside a print. */
function relief(m: Load | 'kedi', up: string, dark: string, look: number): string {
  switch (m) {
    case 'terlik': return fill(STRAP, up) + line('M-26 -24Q0 -35 26 -24M-26 -12Q0 -22 26 -12', dark, 3.5) + line('M-10 26H10M-11 36H11M-9 46H9', dark, 3.5)
    case 'simit': return `<g fill="none" stroke="${dark}" stroke-width="3.4" stroke-linecap="round">${TWIST}</g>` + sesame(up)
    case 'balik': return line(SCALES, dark, 3.4) + dot(-11, -28, 6, dark) + dot(11, -28, 6, dark)
    case 'el': return line('M-16 39H16M-12 24Q0 32 12 24', dark, 3.4) + dot(0, 10, 5, up)
    case 'tava': return dot(0, -24, 29, up) + dot(0, -24, 24, dark)
    case 'tarak': return line('M-28 -40H28', dark, 3.4)
    case 'baskan': return line('M-25 -36H25', dark, 7) + fill(MOUSTACHE, up) + grimace(look, dark, up)
    case 'kedi': return line('M0 34V53', dark, 4.5)
  }
}
/**
 * A print in the cement, or the same print full of paint. Three copies of the silhouette make the hollow:
 * a lit lower edge, a dark upper edge, the floor.
 */
export function printArt(m: Mark, painted: boolean, look = 0): string {
  if (m === 'hop') return domeArt()
  const d = SHAPE[m]
  if (!painted) return fill(d, P.sheen, 'transform="translate(2.5 4)"') + fill(d, P.shade) + fill(d, P.hollow, 'transform="translate(1.3 2.6)"') + relief(m, P.ridge, P.shade, look)
  const c = PAINT[m]
  return fill(d, lighten(P.sheen, 0.3), 'transform="translate(2.5 4)"') + fill(d, darken(c, 0.3)) + fill(d, c, 'transform="translate(1.3 2.6)"') +
    relief(m, lighten(c, m === 'tarak' || m === 'kedi' ? 0.6 : 0.26), darken(c, 0.28), look)
}
/** The dome an empty slot leaves behind, lit from the top left. */
export function domeArt(): string {
  return `<ellipse cx="4" cy="8" rx="39" ry="37" fill="${P.shade}" opacity=".55"/>` + dot(0, 0, 37, P.domeShade) + dot(-2.5, -3, 33.5, P.dome) +
    `<ellipse cx="-13" cy="-15" rx="12" ry="8" fill="#fff" transform="rotate(-38 -13 -15)"/>`
}

// ------------------------------------------------------------------ the things themselves

const daisy = (x: number, y: number, r: number) => `<g transform="translate(${x} ${y})">${[0, 1, 2, 3, 4, 5].map(i => `<ellipse cy="${-r * 0.62}" rx="${r * 0.3}" ry="${r * 0.46}" fill="#fff" transform="rotate(${i * 60})"/>`).join('')}<circle r="${r * 0.3}" fill="${C.marigold}"/></g>`
const base = (d: string, c: string) => cut.path(d, c, { sh: 5 })

/** The object in full colour, in the same outline as its print. Toes, noses and fingertips point up. */
export function objectArt(k: Load): string {
  const c = PAINT[k]
  switch (k) {
    case 'terlik': return base(SOLE, '#B52C57') +
      fill('M0 -52C15 -52 24 -41 23 -23C22 -8 18 4 18 20C18 41 11 53 0 53C-11 53 -18 41 -18 20C-18 4 -22 -8 -23 -23C-24 -41 -15 -52 0 -52Z', '#F9AFC6') +
      [[0, 18], [-7, 27], [7, 27], [0, 36], [-5, 45], [5, 45]].map(([x, y]) => dot(x, y, 2.3, '#E97F9F')).join('') +
      cut.path(STRAP, c, { sh: 4 }) + fill('M-33 -30C-25 -42 24 -42 33 -31C18 -38 -18 -38 -33 -30Z', lighten(c, 0.35)) + daisy(0, -20, 15)
    case 'simit': return base(SHAPE.simit, c) + `<path d="M-33 -6A33 33 0 0 1 6 -33" fill="none" stroke="${lighten(c, 0.35)}" stroke-width="9" stroke-linecap="round"/>` +
      `<g fill="none" stroke="${darken('#C97F12', 0.12)}" stroke-width="3.6" stroke-linecap="round">${TWIST}</g>` + sesame('#FFF2CF', 1.15)
    case 'balik': return base(FINS, darken(c, 0.18)) + base(FISH, c) +
      fill('M0 -44C12 -40 20 -22 19 -3C18 12 9 22 0 28C-9 22 -18 12 -19 -3C-20 -22 -12 -40 0 -44Z', lighten(c, 0.3)) + line(SCALES, c, 3.6) +
      dot(-13, -30, 8.5, '#fff') + dot(13, -30, 8.5, '#fff') + dot(-11.5, -31, 4.4, C.ink) + dot(11.5, -31, 4.4, C.ink) +
      `<ellipse cy="-55" rx="9" ry="5.5" fill="${C.pink}"/><ellipse cy="-55" rx="4" ry="1.9" fill="#B03A5E"/>` + line('M-20 54L-10 49M20 54L10 49', lighten(c, 0.35), 3.4)
    case 'el': return base(GLOVE, c) + fill('M-20 12C-20 4 20 4 20 12L17 33H-17Z', lighten(c, 0.16)) + cut.path(bar(-20, 50, 20, 50, 11), C.lemon, { sh: 0 }) +
      line('M-14 45V55M-5 45V55M5 45V55M14 45V55', darken('#FFE066', 0.16), 3.4) + line('M-6 -54L-5 -40M12 -52L10 -38M-22 -38L-19 -27M29 -35L25 -24', lighten(c, 0.38), 4) + heartPatch(0, 20)
    case 'tava': return base(bar(0, 10, 0, 52, 9.5) + hole(0, 53, 4), C.ink) + base(disc(0, -24, 38), c) + dot(0, -24, 30, '#7E2A24') +
      `<path d="M-33 -36A35 35 0 0 1 -12 -57" fill="none" stroke="${lighten(c, 0.4)}" stroke-width="5" stroke-linecap="round"/><g transform="translate(-1 -23)">${fill(blob(23, 20, 7, 0.16, 4), C.snow)}${dot(3, -1, 9.5, C.marigold)}${dot(0, -4, 3, '#FFE9A8')}</g>`
    case 'tarak': return base(COMB, c) + line('M-30 -40H30', '#F0D79B', 6) + line('M10 -20C26 -8 4 4 18 14C30 22 12 34 24 40', '#9A5B3A', 3)
    case 'baskan': return stuckMayor()
  }
}
const heartPatch = (x: number, y: number) => `<path d="M${x} ${y + 7}C${x - 12} ${y - 2} ${x - 6} ${y - 10} ${x} ${y - 4}C${x + 6} ${y - 10} ${x + 12} ${y - 2} ${x} ${y + 7}Z" fill="${C.pink}"/>`

/** The mayor in the drum: brim, face and moustache; the shoes waggle behind him. */
function stuckMayor(): string {
  const shoe = (s: number) => `<g transform="scale(${s} 1) translate(8 40)"><g class="shoe">${cut.path('M0 4H14V12C24 11 33 15 33 24H0Z', '#9A3F35', { sh: 3 })}<path d="M-1 22H34V27H-1Z" fill="${C.ink}"/><path d="M1 0H13V9H1Z" fill="${C.snow}"/></g></g>`
  return shoe(-1) + shoe(1) + base(MAYOR, lighten(P.navy, 0.14)) + fill('M-25 -40H25.5L26 -30H-26Z', lighten(P.sash, 0.15)) +
    cut.ellipse(0, 14, 34, 39, P.skin, { sh: 0 }) + cut.path(bar(-35, -26, 35, -26, 6.5), P.navyDark, { sh: 3 }) +
    `<circle cx="-24" cy="6" r="7" fill="${C.pink}" opacity=".8"/><circle cx="24" cy="6" r="7" fill="${C.pink}" opacity=".8"/>` +
    dot(-13, -3, 7.5, C.ink) + dot(13, -3, 7.5, C.ink) + dot(-10.5, -6, 2.5, '#fff') + dot(15.5, -6, 2.5, '#fff') +
    `<ellipse cy="42" rx="7.5" ry="8" fill="#8c2f45"/>` + cut.path(MOUSTACHE, '#5A3527', { sh: 3 }) + line('M-30 15Q-20 10 -8 17M30 15Q20 10 8 17', mix('#5A3527', '#ffffff', 0.25), 3)
}
