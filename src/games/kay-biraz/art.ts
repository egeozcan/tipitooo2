import { C, cut, darken, lighten, mix, roundPoly, type Rect } from '../../kit'
import type { Lay } from './layout'
import { BRASS, LACE } from './people'

export const VELVET = '#12606B', PIPING = '#2C8C92', PLEAT = '#0B444D', WALL = '#E8B23A', STRIPE = '#F2C65C',
  RUG = '#C4513A', DOOR = '#7A4328', FROST = '#CFE6E4', SHAPE = '#5E8A8F', FLOOR = '#CF9465'
export const LACE_DARK = '#E6D3B3'
const WOOD = '#9C6238'

const flat = { sh: 0 }
const line = (d: string, c: string, w: number, extra = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`
const rect = (x: number, y: number, w: number, h: number, r: number, c: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`

// ------------------------------------------------------------------------------------------ lace

/** Any number of circles [x, y, r] in a single path. Lace has hundreds of them, and every element costs time. */
const dots = (list: number[][], c: string, extra = ''): string =>
  `<path d="${list.map(([x, y, r]) => { const k = +r.toFixed(1); return `M${(x - k).toFixed(1)} ${y.toFixed(1)}a${k} ${k} 0 1 0 ${2 * k} 0a${k} ${k} 0 1 0 ${-2 * k} 0Z` }).join('')}" fill="${c}" ${extra}/>`
/** `n` circles of radius `size` on a ring of radius `r`. */
const ring = (n: number, r: number, size: number): number[][] =>
  Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [Math.sin(a) * r, -Math.cos(a) * r, size] })

/** Six petals around a middle: the flower on every cushion front and on the door lace. */
export const laceFlower = (r: number, petals = LACE, middle = LACE_DARK): string =>
  dots(ring(6, r * 0.6, r * 0.38), petals) + dots([[0, 0, r * 0.36]], middle)
/** Round doily with a scalloped edge and holes. */
export const doily = (r: number): string =>
  dots([...ring(12, r * 0.84, r * 0.23), [0, 0, r * 0.86]], LACE) + dots([...ring(12, r * 0.8, r * 0.075), [0, 0, r * 0.56]], LACE_DARK) + laceFlower(r * 0.54, LACE, LACE_DARK)
/** The way out of the album: a cross on a doily, about 124 wide. */
export const closeTag = (): string =>
  cut.circle(0, 0, 52, mix(LACE, LACE_DARK, 0.35), { sh: 5 }) + doily(57) + cut.circle(0, 0, 41, C.tomato, { sh: 3 }) + line('M-14 -14L14 14M14 -14L-14 14', '#fff', 12)
/** Lace that hangs over an edge: straight at the top (y 0), scalloped below. Centred on x 0. */
export const drape = (w: number, h: number): string => {
  const n = Math.max(3, Math.round(w / 17)), r = w / n / 2
  const scallops = (size: number) => Array.from({ length: n }, (_, i) => [-w / 2 + r + i * r * 2, h - r, size])
  return `<g><path d="M${-w / 2} 0H${w / 2}V${h - r}H${-w / 2}Z" fill="${LACE}"/>${dots(scallops(r), LACE)}${dots(scallops(r * 0.38), LACE_DARK)}${line(`M${-w / 2 + 5} ${h * 0.3}H${w / 2 - 5}`, LACE_DARK, 2.5, 'stroke-dasharray="1 7"')}</g>`
}
/** A doily that hangs over the back or the arm of the sofa. */
const doilyOver = (w: number, h: number): string => {
  const edge = (size: number, k = 1) => Array.from({ length: 7 }, (_, i) => {
    const a = ((i + 0.5) / 7) * Math.PI
    return [Math.cos(a) * w * 0.46 * k, (h * 0.42 + Math.sin(a) * h * 0.46) * (1 - (1 - k) * 0.7), size]
  })
  return `<path d="M${-w / 2} 3H${w / 2}V${h * 0.5}Q${w / 2} ${h + 5} 0 ${h + 5}Q${-w / 2} ${h + 5} ${-w / 2} ${h * 0.5}Z" fill="${C.ink}" opacity=".14"/>` +
    `<path d="M${-w / 2} 0H${w / 2}V${h * 0.45}Q${w / 2 - 2} ${h * 0.86} 0 ${h * 0.88}Q${-w / 2 + 2} ${h * 0.86} ${-w / 2} ${h * 0.45}Z" fill="${LACE}"/>` +
    dots(edge(w * 0.082), LACE) + dots(edge(w * 0.028, 0.94), LACE_DARK) +
    `<g transform="translate(0 ${h * 0.42})">${dots([[0, 0, h * 0.31]], LACE_DARK)}${laceFlower(h * 0.29)}</g>`
}

const DIGITS = [
  'M20 4C2 4 2 56 20 56C38 56 38 4 20 4Z', 'M10 17L23 5V56', 'M6 19C5 -1 35 -1 34 18C33 33 9 43 6 56H36', 'M7 9C15 -1 34 2 32 16C31 26 21 28 16 28C26 28 36 32 34 43C31 60 10 59 5 49',
  'M27 56V5L5 40H37', 'M33 5H12L9 27C19 20 35 24 35 40C35 59 12 60 5 50', 'M29 5C13 11 5 26 6 40C7 61 35 61 35 41C35 23 11 23 6 40', 'M6 5H35C25 22 18 38 16 56',
  'M20 28C4 24 5 4 20 4C35 4 36 24 20 28C1 32 2 56 20 56C38 56 39 32 20 28Z', 'M34 20C33 1 6 1 6 20C6 38 31 37 34 20C36 36 28 50 14 56',
] as const
/** A numeral crocheted from thick thread, centred, `h` units high. */
export function numeral(n: number, h = 90, thread: string = LACE, stitch: string = PIPING): string {
  const ds = [...String(n)].map(Number), k = h / 74, w = ds.length === 1 ? 40 : 72
  return `<g transform="scale(${k.toFixed(3)}) translate(${-w / 2} -30)">${ds.map((d, i) => {
    const x = i * 36 - (ds.length > 1 && i === 0 ? 6 : 0), t = `transform="translate(${x} 0)"`
    return line(DIGITS[d], C.ink, 17, `transform="translate(${x + 2} 5)" opacity=".18"`) + line(DIGITS[d], thread, 17, t) + line(DIGITS[d], stitch, 3.2, `${t} stroke-dasharray="0.5 8"`)
  }).join('')}</g>`
}
/** The same on a rug-red round of radius `r`, so that it stands out from aprons and doilies as well. */
export const medal = (n: number, r: number, sh = 0): string => cut.circle(0, 0, r, RUG, { sh }) + numeral(n, n > 9 ? r * 1.25 : r * 1.56, LACE, LACE_DARK)

// ------------------------------------------------------------------------------------------ sofa

/** Heights of the sofa, measured from the line it stands on. */
export interface SofaSize { P: number; back: number; seat: number }
export const sofaSize = (l: Lay): SofaSize => ({ P: l.P, back: l.feet - l.back, seat: l.feet - l.seat })

/** Accordion folds between two panels, from y0 down to y1. */
const folds = (x: number, y0: number, y1: number, w: number) => {
  const n = Math.max(3, Math.round((y1 - y0) / 17)), step = (y1 - y0) / n
  let a = `M${x - w} ${y0}`, b = ''
  for (let i = 0; i < n; i++) a += `L${x + w} ${(y0 + step * (i + 0.5)).toFixed(1)}L${x - w} ${(y0 + step * (i + 1)).toFixed(1)}`
  for (let i = 0; i < n; i++) b += `M${x - w} ${(y0 + step * i).toFixed(1)}L${x + w} ${(y0 + step * (i + 0.5)).toFixed(1)}`
  return rect(x - w - 2, y0 - 4, w * 2 + 4, y1 - y0 + 8, 4, PLEAT) + line(a, mix(PLEAT, VELVET, 0.55), 4) + line(b, PIPING, 2.4)
}
/**
 * The flower on the front of a cushion: its size and how high above the floor its middle is. The numeral of the finale
 * stands there on a round that is a little bigger, between the seat above it and the plinth below.
 */
export const flowerAt = ({ P, seat }: SofaSize): { r: number; up: number } => ({ r: Math.min(P * 0.27, seat * 0.24), up: (seat - 21) / 2 })
/** One section of the sofa: back with doily (unless `bare`), seat, front with a lace flower. x 0…P, standing on y 0. */
export function cushion({ P, back, seat }: SofaSize, bare = false): string {
  const w = P - 6, f = flowerAt({ P, back, seat })
  return folds(P, -back + 20, -14, 6) +
    cut.rect(3, -back, w, back - seat + 34, Math.min(26, P * 0.3), VELVET, { sh: 5 }) +
    `<path d="M${10} ${-back + 26}Q${10} ${-back + 8} ${27} ${-back + 8}H${P - 27}Q${P - 10} ${-back + 8} ${P - 10} ${-back + 26}" fill="none" stroke="${PIPING}" stroke-width="4.500" stroke-linecap="round"/>` +
    (bare ? '' : `<g class="doily" transform="translate(${P / 2} ${-back - 2})">${doilyOver(P * 0.58, Math.min(58, P * 0.62))}</g>`) +
    cut.rect(4, -seat + 26, P - 8, seat - 44, 15, darken(VELVET, 0.16), { sh: 4 }) + rect(8, -20, P - 16, 8, 4, PLEAT) +
    `<g class="front"><g class="flower" transform="translate(${P / 2} ${-f.up})">${laceFlower(f.r)}</g></g>` +
    cut.rect(1, -seat - 3, P - 2, 36, 16, lighten(VELVET, 0.13), { sh: 4 }) + line(`M${15} ${-seat + 6}H${P - 22}`, lighten(PIPING, 0.22), 4) + line(`M10 ${-seat + 29}H${P - 10}`, PIPING, 3)
}
const scroll = (r: number, cx: number, cy: number, dir: 1 | -1) => {
  let d = ''
  for (let i = 0; i <= 26; i++) {
    const t = i / 26, a = t * Math.PI * 3.1 - Math.PI * 0.35, k = r * (0.62 - 0.52 * t)
    d += `${i ? 'L' : 'M'}${(cx + dir * Math.cos(a) * k).toFixed(1)} ${(cy + Math.sin(a) * k).toFixed(1)}`
  }
  return cut.circle(cx, cy, r, lighten(VELVET, 0.12), { sh: 5 }) + `<circle cx="${cx}" cy="${cy}" r="${r * 0.82}" fill="${VELVET}"/>` + line(d, PIPING, r * 0.13)
}
const studs = (x: number, y0: number, y1: number, n: number) => Array.from({ length: n }, (_, i) => {
  const y = y0 + ((y1 - y0) * i) / (n - 1)
  return `<circle cx="${x}" cy="${y + 1.5}" r="5.500" fill="${darken(BRASS, 0.35)}"/><circle cx="${x}" cy="${y}" r="5" fill="${BRASS}"/><circle cx="${x - 1.5}" cy="${y - 1.7}" r="1.600" fill="#fff" opacity=".8"/>`
}).join('')
const foot = (x: number) => cut.path(`M${x - 11} -14H${x + 11}L${x + 6} 0H${x - 6}Z`, WOOD, { sh: 2 })
/** The arm that is pulled: a fat scroll with a brass grip. Left edge at x 0, standing on y 0. */
export function pullArm(w: number, h: number): string {
  const r = w * 0.44
  return foot(24) + foot(w - 24) + cut.rect(10, -h + r, w - 20, h - r - 12, 20, darken(VELVET, 0.06), { sh: 6 }) +
    rect(10, -h + r, 16, h - r - 14, 8, PLEAT) + studs(w - 25, -h + r * 2 + 14, -28, 4) +
    scroll(r, w / 2, -h + r, 1) +
    `<g transform="translate(${w / 2} ${-h + 2})">${doilyOver(w * 0.5, 30)}</g>` +
    // Brass grip: a ring on a plate, where the hand goes.
    `<g transform="translate(${w / 2 - 8} ${-h * 0.31})">${cut.rect(-19, -12, 38, 24, 10, BRASS, { sh: 3 })}${line('M-11 4C-13 28 13 28 11 4', darken(BRASS, 0.3), 10)}${line('M-11 3C-13 26 13 26 11 3', lighten(BRASS, 0.22), 7)}</g>`
}
/** The arm at the other end, screwed to the wall. Right edge at x 0. */
export function fixedArm(w: number, h: number): string {
  const r = Math.min(w * 0.5, 38)
  return foot(-w + 18) + cut.rect(-w + 4, -h + r, w, h - r - 12, 16, darken(VELVET, 0.06), { sh: 6 }) + studs(-w + 17, -h + r * 2 + 12, -28, 4) + scroll(r, -w + r + 2, -h + r, -1)
}

// ------------------------------------------------------------------------------------------ furniture

/** Pouf standing on y 0, centred. */
export const pouf = (w: number, h: number): string =>
  cut.path(`M${-w / 2 + 6} ${-h + 10}Q0 ${-h - 10} ${w / 2 - 6} ${-h + 10}Q${w / 2 + 7} ${-h / 2} ${w / 2 - 8} -4Q0 6 ${-w / 2 + 8} -4Q${-w / 2 - 7} ${-h / 2} ${-w / 2 + 6} ${-h + 10}Z`, '#8D4B8A', { sh: 5 }) +
  line(`M${-w * 0.2} ${-h + 5}Q${-w * 0.27} ${-h / 2} ${-w * 0.2} -4M${w * 0.2} ${-h + 5}Q${w * 0.27} ${-h / 2} ${w * 0.2} -4M0 ${-h + 3}V-3`, darken('#8D4B8A', 0.25), 3.5) +
  `<ellipse cx="0" cy="${-h + 8}" rx="${w / 2 - 9}" ry="9" fill="${lighten('#8D4B8A', 0.16)}"/>`
/** Little standard lamp with a doily for a hat. Centred on x 0, standing on y 0, `h` high. */
export const lamp = (h: number): string =>
  `<g class="glow"><circle cx="0" cy="${-h + 44}" r="66" fill="#FFF6CF" opacity=".16"/><circle cx="0" cy="${-h + 44}" r="50" fill="#FFF6CF" opacity=".22"/><circle cx="0" cy="${-h + 44}" r="36" fill="#FFF6CF" opacity=".3"/></g>` +
  cut.ellipse(0, -5, 21, 7, WOOD, { sh: 3 }) + cut.stroke(`M0 -8V${-h + 60}`, WOOD, 9, { sh: 3 }) + `<circle cx="0" cy="${-h * 0.42}" r="9" fill="${lighten(WOOD, 0.15)}"/>` +
  cut.path(roundPoly([[-15, -h + 6], [15, -h + 6], [31, -h + 64], [-31, -h + 64]], 7), '#E86A5A', { sh: 5 }) + line(`M-7 ${-h + 14}L-14 ${-h + 56}M7 ${-h + 14}L14 ${-h + 56}`, '#F59A85', 4) +
  `<g transform="translate(0 ${-h + 2})">${drape(40, 21)}</g>`

export function cabinet(b: Rect): string {
  const { w, h } = b, glassH = h * 0.6, rows = 2
  let shelves = ''
  for (let r = 0; r < rows; r++) {
    const y = 26 + (glassH - 34) * ((r + 1) / rows), n = w > 160 ? 4 : 3, step = (w - 56) / n
    shelves += rect(20, y, w - 40, 6, 3, lighten(WOOD, 0.25)) + `<g transform="translate(${w / 2} ${y + 3})">${drape(w - 44, 13)}</g>`
    for (let i = 0; i < n; i++) {
      const x = 28 + step * (i + 0.5)
      shelves += r === 0
        ? `<g class="cup" transform="translate(${x} ${y})"><path d="M-9 -34C-9 -24 -5 -23 -5 -17C-5 -11 -8 -9 -7 0H7C8 -9 5 -11 5 -17C5 -23 9 -24 9 -34Z" fill="#E6F4F1"/><path d="M-6 -30C-6 -23 -3 -22 -3 -17" fill="none" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/></g>`
        : `<g class="cup" transform="translate(${x} ${y})"><circle cx="0" cy="-19" r="19" fill="${LACE}"/><circle cx="0" cy="-19" r="12" fill="none" stroke="${[C.tomato, C.ocean, C.grass, C.grape][i % 4]}" stroke-width="3.500" stroke-dasharray="4 5"/></g>`
    }
  }
  const drawer = (y: number, dh: number) => rect(16, y, w - 32, dh, 8, lighten(WOOD, 0.1)) + `<circle cx="${w / 2}" cy="${y + dh / 2 + 1}" r="7" fill="${darken(BRASS, 0.3)}"/><circle cx="${w / 2}" cy="${y + dh / 2}" r="6" fill="${BRASS}"/>`
  const top = 20 + glassH + 12, dh = (h - top - 24) / 2
  return rect(14, h - 14, 18, 14, 4, darken(WOOD, 0.3)) + rect(w - 32, h - 14, 18, 14, 4, darken(WOOD, 0.3)) +
    cut.rect(0, 0, w, h - 9, 14, WOOD) + rect(14, 18, w - 28, glassH, 8, darken(WOOD, 0.45)) + shelves +
    line(`M${w / 2} 18V${18 + glassH}`, WOOD, 7) + drawer(top, dh) + drawer(top + dh + 8, dh) +
    cut.rect(-7, -8, w + 14, 17, 8, lighten(WOOD, 0.12), { sh: 3 }) + `<g transform="translate(${w / 2} -8)">${drape(w * 0.62, 30)}</g>`
}
/** The plank under album and camera. */
export const plank = (b: Rect): string =>
  rect(b.w * 0.16, b.h - 16, 10, 22, 4, darken(WOOD, 0.2)) + rect(b.w * 0.84 - 10, b.h - 16, 10, 22, 4, darken(WOOD, 0.2)) +
  cut.rect(-4, b.h - 24, b.w + 8, 13, 6, lighten(WOOD, 0.1), { sh: 4 }) + `<g transform="translate(${b.w / 2} ${b.h - 22})">${drape(b.w * 0.72, 24)}</g>`
/** Photo album standing on y 0, centred. */
export const album = (): string =>
  `<g transform="rotate(-7)">${cut.rect(-19, -62, 38, 60, 5, RUG, { sh: 4 })}${rect(-19, -62, 9, 60, 4, darken(RUG, 0.25))}<rect x="-5" y="-51" width="19" height="17" rx="3" fill="${LACE}"/><path d="M4.500 -39C0 -42 -1 -47 2 -47.500C4 -47.800 4.500 -45.500 4.500 -45.500C4.500 -45.500 5 -47.800 7 -47.500C10 -47 9 -42 4.500 -39Z" fill="${C.rose}"/></g>`
/** Old camera standing on y 0, centred, about 62 wide. */
export const camera = (): string =>
  cut.rect(-31, -42, 62, 42, 9, '#3E3A5C', { sh: 4 }) + rect(-31, -27, 62, 20, 0, '#C98B5E') + rect(-15, -51, 26, 12, 5, '#3E3A5C') + rect(15, -48, 12, 7, 3, C.tomato) +
  `<circle cx="0" cy="-20" r="17" fill="${LACE}"/><circle cx="0" cy="-20" r="13" fill="#3E3A5C"/><circle cx="0" cy="-20" r="8" fill="#6CB8C9"/><circle cx="-3" cy="-23" r="3" fill="#fff"/>` + rect(-26, -38, 11, 7, 3, '#FFF2B8')

/** Wall clock, centred on its dial. The pendulum hangs from 0,0 and is drawn separately. */
export const clockFace = (): string =>
  cut.rect(-27, 10, 54, 62, 10, darken(WOOD, 0.25), { sh: 4 }) + rect(-20, 24, 40, 42, 6, darken(WOOD, 0.5)) + cut.path('M-34 -26L0 -52L34 -26V26H-34Z', WOOD, { sh: 4 }) +
  `<circle r="27" cy="-4" fill="${LACE}"/><circle r="22" cy="-4" fill="none" stroke="${LACE_DARK}" stroke-width="3" stroke-dasharray="2 9.500"/>` + line('M0 -4V-20M0 -4L11 3', C.ink, 4) + `<circle cy="-4" r="3.500" fill="${BRASS}"/>`
export const pendulum = (): string => line('M0 14V44', BRASS, 3.5) + `<circle cy="49" r="8.500" fill="${BRASS}"/><circle cx="-2.500" cy="46.500" r="2.500" fill="#FFE7A8"/>`

// ------------------------------------------------------------------------------------------ door

/** The wing of the door, hinged at x 0 on its right; the glass is drawn separately. */
export function doorLeaf(l: Lay): string {
  const { w, h } = l.door, gx = l.glass.x - l.door.x - w, gy = l.glass.y - l.door.y, low = gy + l.glass.h + (l.portrait ? 74 : 32)
  return cut.rect(-w, 0, w, h, 8, DOOR, flat) + rect(-w + 9, 9, w - 18, h - 18, 7, lighten(DOOR, 0.1)) +
    rect(gx - 12, gy - 12, l.glass.w + 24, l.glass.h + 24, 16, darken(DOOR, 0.28)) +
    (h - low > 60 ? rect(-w * 0.62, low + 6, w * 0.52, h - low - 28, 10, darken(DOOR, 0.12)) + rect(-w * 0.62 + 8, low + 14, w * 0.52 - 16, h - low - 44, 7, lighten(DOOR, 0.16)) : '')
}
/** Handle with its plate, centred. */
export const doorHandle = (): string =>
  cut.rect(-15, -38, 30, 76, 15, BRASS, { sh: 4 }) + `<circle cx="0" cy="24" r="5" fill="${darken(BRASS, 0.5)}"/>` +
  `<g class="lever">${cut.stroke('M0 -10H36', lighten(BRASS, 0.1), 17, { sh: 4 })}${cut.circle(0, -10, 14, lighten(BRASS, 0.18), { sh: 2 })}${line('M4 -14H32', '#FFF0C2', 3.5)}</g>`
/** What is behind the door: the stairs' landing with a doormat. */
export function hallway(l: Lay): string {
  const { x, y, w, h } = l.door
  return rect(x, y, w, h, 6, '#4A2B45') + `<path d="M${x} ${y + h}V${y + h - 60}L${x + 44} ${y + h - 96}H${x + w - 44}L${x + w} ${y + h - 60}V${y + h}Z" fill="#6B4460"/>` + rect(x + 44, y + 26, w - 88, h - 122, 4, '#5C3853') + coats(x + w / 2, y + h - 208, Math.min(1, w / 250)) +
    `<circle cx="${x + w / 2}" cy="${y + 70}" r="46" fill="#FFE2A0" opacity=".18"/><circle cx="${x + w / 2}" cy="${y + 70}" r="21" fill="#FFE9B5"/>` +
    `<g transform="translate(${x + w / 2} ${y + h - 26})">${cut.ellipse(0, 0, 76, 17, RUG, { sh: 3 })}<ellipse rx="60" ry="11" fill="none" stroke="${LACE}" stroke-width="3" stroke-dasharray="3 8"/></g>`
}
/** Whoever has come has hung up a coat. Hooks at y 0. */
function coats(x: number, y: number, k: number): string {
  const coat = (cx: number, c: string, len: number) => `<g transform="translate(${cx} 6)">${cut.path(`M-8 0Q0 -8 8 0L24 16L27 ${len}Q0 ${len + 9} -27 ${len}L-24 16Z`, c, { sh: 4 })}${line(`M0 4V${len + 2}`, darken(c, 0.22), 3)}<circle cx="6" cy="${len * 0.42}" r="2.600" fill="${LACE}"/><circle cx="6" cy="${len * 0.68}" r="2.600" fill="${LACE}"/></g>`
  const umbrella = `<g transform="translate(66 6)">${line('M0 82V96Q0 106 9 104', '#8A5A74', 5)}${cut.path('M0 -4C5 20 13 58 11 84H-11C-13 58 -5 20 0 -4Z', '#B5546A', { sh: 3 })}${line('M0 6V82', '#8E3D52', 2.5)}</g>`
  return `<g transform="translate(${x} ${y}) scale(${k})">${rect(-84, -8, 168, 12, 6, '#8A5A74')}${[-52, 4, 66].map(h => `<circle cx="${h}" cy="6" r="6" fill="${BRASS}"/>`).join('')}${coat(-50, '#7F6BA8', 88)}${coat(6, '#5E8A8F', 74)}${umbrella}</g>`
}
export function doorFrame(l: Lay): string {
  const { x, y, w, h } = l.door, t = 18
  const d = `M${x - t} ${y + h}V${y - t + 10}Q${x - t} ${y - t} ${x - t + 10} ${y - t}H${x + w + t - 10}Q${x + w + t} ${y - t} ${x + w + t} ${y - t + 10}V${y + h}H${x + w}V${y}H${x}V${y + h}Z`
  return cut.path(d, darken(DOOR, 0.22), { sh: 6 })
}
/** Brass bell on a bracket, hanging from y 0. */
export const bell = (): string =>
  `<g class="clapper"><circle cx="0" cy="58" r="10" fill="${darken(BRASS, 0.35)}"/></g>` +
  cut.path('M-9 0C-9 -9 9 -9 9 0C26 6 28 26 31 42C32 48 39 50 39 55C39 60 -39 60 -39 55C-39 50 -32 48 -31 42C-28 26 -26 6 -9 0Z', BRASS, { sh: 5 }) +
  `<path d="M-21 44C-20 28 -17 17 -9 11" fill="none" stroke="#FFE7A8" stroke-width="7" stroke-linecap="round"/>` + line('M-31 45H31', darken(BRASS, 0.18), 4)
export const bellBracket = (): string => cut.stroke('M44 -34H8Q0 -34 0 -24V-8', '#5B4A56', 9, { sh: 4 }) + cut.rect(38, -54, 15, 42, 7, '#5B4A56', { sh: 3 })

// ------------------------------------------------------------------------------------------ scenery

/** Wallpaper, ceiling, kitchen doorway, floor and rug. */
export function scenery(view: Rect, l: Lay): string {
  const x0 = Math.min(view.x, -40) - 40, x1 = Math.max(view.x + view.w, l.W + 40) + 40, y0 = view.y - 40, y1 = view.y + view.h + 40, w = x1 - x0
  let stripes = ''
  const petals: number[][] = [], hearts: number[][] = []
  for (let x = Math.floor(x0 / 80) * 80; x < x1; x += 80) {
    stripes += `<rect x="${x}" y="${y0}" width="40" height="${l.floor - y0}" fill="${STRIPE}"/>`
    for (let y = l.floor - 60, k = 0; y > y0; y -= 74, k++) if ((x / 80 + k) % 2 === 0) {
      hearts.push([x + 60, y, 3.2])
      petals.push([x + 53.6, y - 4, 3.6], [x + 66.4, y - 4, 3.6], [x + 60, y + 7.2, 3.6])
    }
  }
  let boards = ''
  for (let y = l.floor + 34, k = 0; y < y1; y += 42 + k * 8, k++) boards += line(`M${x0} ${y}H${x1}`, darken(FLOOR, 0.09), 3)
  const rug = { cx: l.W / 2, y: l.feet + 4, rx: l.W * 0.5 + 30, ry: l.portrait ? 74 : 44 }
  const fringe = Array.from({ length: 41 }, (_, i) => { const a = Math.PI * (i / 40); return [rug.cx + Math.cos(a) * rug.rx, rug.y + Math.sin(a) * rug.ry, 9] })
  return `<rect x="${x0}" y="${y0}" width="${w}" height="${y1 - y0}" fill="${WALL}"/>${stripes}${dots(hearts, '#fff', 'opacity=".5"')}${dots(petals, STRIPE, 'opacity=".5"')}
    <rect x="${x0}" y="${y0}" width="${w}" height="${l.ceiling - y0}" fill="#F7E3B4"/><rect x="${x0}" y="${l.ceiling - 13}" width="${w}" height="15" fill="${LACE}"/>
    ${kitchenDoor(l)}${wallExtras(x0, x1, l)}
    <rect x="${x0}" y="${l.floor}" width="${w}" height="${y1 - l.floor}" fill="${FLOOR}"/>${boards}
    <rect x="${x0}" y="${l.floor - 17}" width="${w}" height="19" fill="${LACE}"/><rect x="${x0}" y="${l.floor + 2}" width="${w}" height="6" fill="${darken(FLOOR, 0.2)}"/>
    <ellipse cx="${rug.cx}" cy="${rug.y + 7}" rx="${rug.rx + 8}" ry="${rug.ry + 9}" fill="${C.ink}" opacity=".12"/>${dots(fringe, LACE)}
    <ellipse cx="${rug.cx}" cy="${rug.y}" rx="${rug.rx}" ry="${rug.ry}" fill="${RUG}"/><ellipse cx="${rug.cx}" cy="${rug.y}" rx="${rug.rx - 26}" ry="${rug.ry - 15}" fill="none" stroke="#E8936F" stroke-width="5" stroke-dasharray="16 15" stroke-linecap="round"/>
    ${l.portrait ? slippers(l) : ''}`
}
/** The way to the börek, at the far left: behind a curtain of beads. */
function kitchenDoor(l: Lay): string {
  if (l.portrait) return ''
  const x = 6, w = 122, y = 176, h = l.floor - y, colors = [C.tomato, C.teal, LACE, C.grass]
  const strings = Array.from({ length: 7 }, (_, i) => `M${x + 16 + i * 15} ${y + 14}V${y + h - 34 - (i % 2) * 12}`).join('')
  const beads = colors.map((c, n) => dots(Array.from({ length: 63 }, (_, j) => j).filter(j => ((j % 7) + Math.floor(j / 7)) % 4 === n)
    .map(j => [x + 16 + (j % 7) * 15, y + 26 + Math.floor(j / 7) * 25 + ((j % 7) % 2) * 12, 5.5]), c)).join('')
  return cut.rect(x - 11, y - 11, w + 22, h + 11, 12, '#B97A48', { sh: 5 }) + rect(x, y, w, h, 6, '#FFDF9E') + rect(x, y + h - 80, w, 80, 0, '#F7C878') + line(strings, '#C98B5E', 1.5) + beads
}
/** Only seen on screens wider or taller than the stage. */
function wallExtras(x0: number, x1: number, l: Lay): string {
  if (l.portrait) return ''
  const frame = (x: number, y: number, w: number, h: number, inner: string) => `<g transform="translate(${x} ${y})">${cut.rect(-w / 2, -h / 2, w, h, 10, WOOD, { sh: 5 })}${rect(-w / 2 + 11, -h / 2 + 11, w - 22, h - 22, 5, '#FBEFD5')}${inner}</g>`
  const ferry = `<path d="M-38 14H38L28 30H-28Z" fill="${C.snow}"/><rect x="-22" y="-2" width="44" height="16" rx="3" fill="${C.snow}"/><rect x="-5" y="-22" width="13" height="20" rx="3" fill="${C.tomato}"/><path d="M-50 30H50V36H-50Z" fill="#7FC4CF"/>`
  return (x1 > 1130 ? frame(1118, 235, 130, 104, rect(-54, -41, 108, 82, 5, '#BFE3E6') + ferry) + `<g transform="translate(1128 ${l.floor + 40})">${cut.path('M-34 -52H34L25 0H-25Z', RUG, { sh: 4 })}${[-50, -22, 8, 34, 60].map(r => `<path d="M0 -50C-22 -90 -14 -140 0 -170C14 -140 22 -90 0 -50Z" fill="${r % 4 ? '#4E8F4F' : '#66A657'}" transform="rotate(${r} 0 -50)"/>`).join('')}</g>` : '') +
    (x0 < -130 ? frame(-122, 250, 118, 150, `<g transform="translate(0 6)">${doily(38)}</g>`) : '')
}
/** Everybody's shoes stay by the door. */
function slippers(l: Lay): string {
  const one = (x: number, y: number, c: string, r: number) => `<g transform="translate(${x} ${y}) rotate(${r})">${cut.path('M-13 -26Q0 -34 13 -26L15 14Q14 28 0 28Q-14 28 -15 14Z', c, { sh: 3 })}<path d="M-13 -4Q0 -14 13 -4L15 14Q14 28 0 28Q-14 28 -15 14Z" fill="${lighten(c, 0.22)}"/></g>`
  const y = l.feet + 150
  return one(120, y, C.ocean, -8) + one(156, y + 4, C.ocean, 6) + one(520, y + 10, '#8D4B8A', -5) + one(556, y + 6, '#8D4B8A', 12)
}

// ------------------------------------------------------------------------------------------ Babaanne's tea

/** Round-bellied pot, spout to the left, handle at 0,0. */
export const teapot = (): string =>
  line('M2 -16C24 -20 24 18 2 14', darken(C.tomato, 0.3), 8) + cut.path('M-52 -6C-66 -10 -66 -26 -76 -30L-68 -37C-54 -32 -52 -20 -42 -18Z', C.tomato, { sh: 3 }) +
  cut.ellipse(-22, 0, 29, 24, C.tomato, { sh: 4 }) + `<ellipse cx="-22" cy="-21" rx="15" ry="5" fill="${darken(C.tomato, 0.22)}"/><circle cx="-22" cy="-29" r="6" fill="${BRASS}"/>` +
  [-38, -22, -6].map(x => `<circle cx="${x}" cy="3" r="4" fill="${LACE}"/>`).join('')
