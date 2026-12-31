import { C, cloud, cut, darken, face, hills, lighten, mix, type Game, type Mood } from '../../kit'
import { FLOOR, PIPE_W, type Lay } from './layout'
import { at, bar, dot, fill, line, oval, P } from './palette'
import { print, WALL, type Theme } from './prints'

const f1 = (n: number) => +n.toFixed(1)
const steps = (n: number) => Array.from({ length: n }, (_, i) => i)

// ------------------------------------------------------------------ inside a room, centred on 0,0

/** Wall and floor. The pattern stays a breath away from the wall colour: the way out and the people matter more. */
export function roomWall(t: Theme, w: number, h: number): string {
  const wall = WALL[t], soft = mix(wall, '#FFFFFF', 0.42), deep = darken(wall, 0.08), x = -w / 2, y = -h / 2, fl = h / 2 - FLOOR
  const pattern: Record<Theme, () => string> = {
    cay: () => steps(4).flatMap(r => steps(8).map(i => { const px = x + 18 + i * 37 + (r % 2) * 18, py = y + 22 + r * 34; return fill(`M${px} ${py - 7}L${px + 6} ${py}L${px} ${py + 7}L${px - 6} ${py}Z`, soft) })).join(''),
    salon: () => steps(7).map(i => bar(x + 12 + i * 42, y, 20, h, 0, soft)).join('') + bar(x, fl - 54, w, 54, 0, deep) + bar(x, fl - 57, w, 5, 0, soft),
    makine: () => steps(4).map(i => line(`M${x + (i * w) / 4} ${y}V${fl}`, deep, 3) + [18, 60, 102, 144].map(d => dot(f1(x + (i * w) / 4 + 9), y + d, 2.4, deep)).join('')).join('') + bar(x, y + 10, w, 15, 0, '#B9C2D0') + bar(x, y + 13, w, 4, 0, '#D9E0E8') + [-90, 90].map(px => bar(px - 6, y + 6, 12, 23, 3, '#A3AEBF')).join(''),
    hamam: () => steps(8).map(i => line(`M${x + 18 + i * 36} ${y}V${fl}`, soft, 3)).join('') + steps(6).map(i => line(`M${x} ${y + 24 + i * 34}H${-x}`, soft, 3)).join('') + bar(x, y, w, 12, 0, mix(wall, '#2E8FE0', 0.35)),
    depo: () => steps(5).map(i => line(`M${x} ${y + 20 + i * 38}H${-x}`, deep, 3)).join('') + [[-90, 40], [30, 78], [100, 2], [-30, 116]].map(([px, d]) => line(`M${px} ${y + 20 + d}v36`, deep, 3)).join(''),
    koro: () => [0, 1, 2, 3].map(i => line(`M${x} ${y + 24 + i * 11}Q${x / 2} ${y + 10 + i * 11} 0 ${y + 26 + i * 11}T${-x} ${y + 22 + i * 11}`, soft, 3)).join('') + bar(x, fl - 30, w, 30, 0, deep),
  }
  return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}">` + bar(x, y, w, h, 0, wall) + pattern[t]() + bar(x, fl - 4, w, 5, 0, mix(wall, P.teak, 0.35)) + bar(x, fl, w, FLOOR, 0, mix(wall, P.teak, 0.62)) + '</svg>'
}
/** One thing per room that says where we are. Stands on 0,0, about 80 wide. */
export const FURNITURE: Record<Theme, string> = {
  cay: cut.rect(-40, -44, 80, 8, 4, P.teak, { sh: 3 }) + bar(-34, -38, 8, 38, 2, darken(P.teak, 0.2)) + bar(26, -38, 8, 38, 2, darken(P.teak, 0.2)) +
    cut.path('M-24 -46C-30 -62 -24 -76 0 -76C24 -76 30 -62 24 -46Z', '#D8452F', { sh: 3 }) + line('M23 -62Q40 -66 36 -78', '#D8452F', 7) + line('M-24 -66Q-40 -64 -34 -50', '#8E2A20', 5) + dot(-9, -62, 4, '#fff') + dot(6, -57, 4, '#fff') + dot(12, -68, 3, '#fff') +
    cut.path('M-15 -78C-19 -90 -14 -100 0 -100C14 -100 19 -90 15 -78Z', P.gold, { sh: 3 }) + line('M14 -88Q26 -91 24 -99', P.gold, 5) + dot(0, -103, 4.5, '#8E2A20') + line('M30 -108Q24 -118 32 -126Q38 -134 30 -142', '#fff', 5, 'opacity=".8"'),
  salon: cut.rect(-42, -150, 84, 66, 18, '#fff', { sh: 3 }) + bar(-34, -142, 68, 50, 12, P.sky) + fill('M-34 -112Q-17 -119 0 -112T34 -112V-100Q34 -92 26 -92H-26Q-34 -92 -34 -100Z', '#2C6CA8') + bar(-3, -142, 6, 50, 0, '#fff') +
    bar(-4, -76, 8, 72, 3, darken(P.teak, 0.15)) + bar(-26, -6, 52, 7, 3, darken(P.teak, 0.15)) + [0, 1, 2, 3].map(i => cut.path(`M-24 ${-16 - i * 13}Q-24 ${-24 - i * 13} 0 ${-24 - i * 13}Q24 ${-24 - i * 13} 24 ${-16 - i * 13}Q24 ${-9 - i * 13} 0 ${-9 - i * 13}Q-24 ${-9 - i * 13} -24 ${-16 - i * 13}Z`, i % 2 ? '#E59A36' : '#D1832A', { sh: 2 }) + [-13, 0, 13].map(x => oval(x, -18 - i * 13, 2.4, 1.5, '#FFF0C0')).join('')).join(''),
  makine: cut.rect(-30, -70, 60, 70, 12, '#C9784A', { sh: 4 }) + bar(-30, -56, 60, 6, 0, '#A85C34') + bar(-30, -20, 60, 6, 0, '#A85C34') + bar(-7, -92, 14, 24, 0, '#A85C34') + cut.circle(0, -108, 27, '#fff', { sh: 3 }) + `<circle cx="0" cy="-108" r="24" fill="none" stroke="#8593A6" stroke-width="6"/>` +
    fill('M8 -120A15 15 0 0 1 14 -103L0 -108Z', C.tomato) + line('M0 -108L-9 -118', C.ink, 4) + dot(0, -108, 4, C.ink) + `<circle cx="0" cy="-36" r="13" fill="none" stroke="${C.tomato}" stroke-width="6"/>` + line('M-10 -36H10M0 -46V-26', C.tomato, 4),
  hamam: cut.rect(-36, -84, 72, 84, 10, '#fff', { sh: 4 }) + bar(-36, -84, 72, 17, 8, '#D5E3EC') + dot(22, -75, 4.5, C.tomato) + dot(9, -75, 4.5, P.gold) + cut.circle(0, -34, 26, '#9FB4C4', { sh: 0 }) + dot(0, -34, 20, '#4F9BD3') + fill('M-19 -38Q-9 -46 0 -39T19 -38A20 20 0 0 1 -19 -38Z', '#fff') + oval(4, -26, 9, 5, C.pink, 'transform="rotate(-24 4 -26)"') +
    line('M-46 -132Q0 -118 46 -134', '#8FA6B7', 3) + cut.path('M-32 -128h15v20q0 5 8 6q6 1 6 6q0 6 -8 6q-21 0 -21 -16Z', C.tomato, { sh: 2 }) + cut.path('M10 -128h15v20q0 5 8 6q6 1 6 6q0 6 -8 6q-21 0 -21 -16Z', C.lemon, { sh: 2 }) + bar(-32, -119, 15, 5, 0, '#fff') + bar(10, -119, 15, 5, 0, C.teal),
  depo: cut.rect(-40, -52, 66, 52, 4, '#C08A4E', { sh: 4 }) + bar(-40, -52, 66, 9, 3, '#D7A768') + bar(-40, -11, 66, 9, 3, '#D7A768') + line('M-34 -40L20 -14M20 -40L-34 -14', '#A67238', 5) + cut.rect(-22, -96, 50, 42, 4, '#D39B5A', { sh: 4 }) + bar(-22, -96, 50, 8, 3, '#E5B87C') + bar(-22, -64, 50, 8, 3, '#E5B87C') +
    cut.ellipse(36, -8, 15, 6, '#E9D3A2', { sh: 2 }) + cut.ellipse(36, -16, 15, 6, '#DDC088', { sh: 0 }) + oval(36, -17, 7, 2.6, '#B99A5E'),
  koro: cut.rect(-32, -40, 64, 40, 6, P.teak, { sh: 4 }) + bar(-32, -26, 64, 6, 0, darken(P.teak, 0.2)) + oval(0, -42, 28, 6, C.ink) + oval(0, -43, 10, 2.4, C.tomato) + line('M18 -46Q34 -58 16 -78', P.gold, 9) + cut.path('M20 -76L-38 -84Q-46 -112 -28 -136Z', P.gold, { sh: 4 }) + oval(-34, -110, 11, 27, darken(P.gold, 0.35), 'transform="rotate(12 -34 -110)"') + oval(-35, -110, 6, 18, darken(P.gold, 0.6), 'transform="rotate(12 -35 -110)"'),
}

// ------------------------------------------------------------------ ways out

const inkless = (c: string) => ({ base: c, edge: darken(c, 0.16), light: lighten(c, 0.3) })
const YES = inkless(P.open), NO = inkless(P.shut)
/** Bulkhead door in the wall between two rooms, standing on 0,0. */
export function doorway(open: boolean): string {
  const k = open ? YES : NO
  return cut.path('M-28 0V-122Q-28 -150 0 -150Q28 -150 28 -122V0Z', k.base, { sh: 4 }) + bar(-31, -4, 62, 7, 3, k.edge) + line('M-20 -118Q-20 -141 0 -142', k.light, 4) +
    (open ? fill('M-16 -4V-121Q-16 -137 0 -137Q16 -137 16 -121V-4Z', '#7C4A18') + bar(-16, -30, 32, 26, 0, '#99602A') + line('M-11 -98V-40', '#99602A', 5)
      : fill('M-17 -4V-121Q-17 -138 0 -138Q17 -138 17 -121V-4Z', '#B7C1CB') + line('M-10 -118V-28', '#C9D2DA', 5) + `<circle cx="0" cy="-74" r="12" fill="none" stroke="#6C7A87" stroke-width="5"/>` + line('M-12 -74H12M0 -86V-62', '#6C7A87', 4) + [-122, -24].map(y => dot(0, y, 3.4, '#8493A0')).join(''))
}
/** Hatch in the floor at 0,0 with its ladder hanging `drop` deep into the room below. A shut one has pulled its ladder up. */
export function hatchway(open: boolean, drop: number, gap: number): string {
  const k = open ? YES : NO, deep = open ? drop : 34
  const rungs = steps(Math.floor((deep - 10) / 25)).map(i => cut.line([[-31, gap + 20 + i * 25], [31, gap + 20 + i * 25]], k.base, 9, { sh: 3 })).join('')
  return rungs + [-34, 34].map(x => cut.rect(x - 6, 0, 12, gap + deep, 5, k.edge, { sh: 3 }) + bar(x - 5, 2, 5, gap + deep - 4, 2, k.base)).join('') +
    cut.rect(-64, -7, 128, gap + 12, 8, k.base, { sh: 3 }) + (open ? bar(-48, -2, 96, gap + 2, 5, '#7C4A18') : bar(-52, -3, 104, gap + 4, 5, '#B7C1CB') + [-40, 40].map(x => dot(x, gap / 2, 3, '#6C7A87')).join('') + bar(-9, gap / 2 - 3.5, 18, 7, 3, '#6C7A87'))
}

/** An occupied cabin shows only its white front. The doors beside it stay open; that is the joke. */
export const cabinFront = (w: number, h: number): string => {
  const a = w - 62, b = h - 14
  return cut.rect(-a / 2, -b / 2, a, b, 20, P.ferry, { sh: 5 }) + bar(-a / 2 + 7, -b / 2 + 7, a - 14, b - 14, 15, P.ferryShade) + bar(-a / 2 + 11, -b / 2 + 11, a - 22, b - 22, 12, P.ferry) +
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => dot(x * (a / 2 - 24), y * (b / 2 - 24), 4, '#B4C0CA')).join('') + cut.circle(0, -12, 60, P.gold, { sh: 4 }) + dot(0, -12, 50, P.glow) +
    bar(-32, b / 2 - 30, 64, 17, 8.5, '#B4C0CA') + bar(-28, b / 2 - 27, 56, 11, 5.5, C.tomato) + bar(-5, b / 2 - 25, 10, 7, 3, '#fff')
}
/** Toilet door for the feast, standing on 0,0. The leaf is drawn separately so that it can fly open. */
export const stallFrame = (): string => cut.rect(-46, -150, 92, 152, 12, '#fff', { sh: 5 }) + bar(-38, -142, 76, 144, 6, '#39598F') + oval(0, -14, 24, 8, '#2A4474') + cut.path('M-20 -52H20Q22 -22 10 -16V-4H-10V-16Q-22 -22 -20 -52Z', '#F4F8FA', { sh: 0 }) + bar(-24, -58, 48, 9, 4, '#D5E3EC')
/** Hinged at x = 0. */
export const toiletDoor = (w: number, h: number): string =>
  cut.rect(0, -h, w, h, 7, P.open, { sh: 4 }) + bar(6, -h + 7, w - 12, h - 14, 5, lighten(P.open, 0.22)) + at(w / 2, -h * 0.7, fill('M0 14C-24 -2 -16 -20 0 -9C16 -20 24 -2 0 14Z', '#8A5A12')) + bar(w * 0.18, -h * 0.4, w * 0.64, 6, 3, darken(P.open, 0.1)) + bar(w * 0.18, -h * 0.25, w * 0.64, 6, 3, darken(P.open, 0.1)) + dot(w - 13, -h * 0.47, 6, '#A96F12')

// ------------------------------------------------------------------ the ship

const wave = (x: number, w: number, y: number, amp: number, len: number, depth: number): string => {
  let d = `M${x} ${y + depth}V${y}`
  for (let px = x; px < x + w; px += len) d += `q${len / 4} ${-amp} ${len / 2} 0t${len / 2} 0`
  return d + `V${y + depth}Z`
}
/** Hull, white superstructure and railings. Rooms, loo and wheelhouse are put on top of it. */
export function hullArt(l: Lay): string {
  const { x, y, w, h } = l.hull, b = y + h, r = x + w, tall = l.portrait
  const keel = tall ? `M${x - 34} ${b - 34}L${r + 44} ${b - 40}Q${r + 30} ${b + 60} ${r - 40} ${b + 90}H${x + 30}Q${x - 24} ${b + 50} ${x - 34} ${b - 34}Z` : `M${x - 62} ${b - 32}L${r + 96} ${b - 62}Q${r + 60} ${b + 50} ${r - 10} ${b + 110}H${x + 40}Q${x - 44} ${b + 60} ${x - 62} ${b - 32}Z`
  const rail = (x0: number, x1: number) => { const n = Math.max(1, Math.round((x1 - x0) / 34)); return steps(n + 1).map(i => line(`M${f1(x0 + ((x1 - x0) * i) / n)} ${y - 26}V${y + 4}`, '#fff', 5)).join('') + line(`M${x0} ${y - 27}H${x1}`, P.coat, 6) + line(`M${x0} ${y - 13}H${x1}`, '#fff', 4) }
  return cut.path(keel, P.keel, { sh: 8 }) + line(tall ? `M${x - 30} ${b - 27}L${r + 40} ${b - 33}` : `M${x - 57} ${b - 24}L${r + 90} ${b - 54}`, '#fff', 9) +
    rail(x + 8, l.loo.x - 6) + rail(l.funnel.x + l.funnel.w + 4, r - 8) + rail(l.loo.x + l.loo.w, l.wheelhouse.x) + rail(l.wheelhouse.x + l.wheelhouse.w, l.funnel.x) +
    cut.rect(x, y, w, h, 16, P.ferry, { sh: 8 }) + bar(x - 10, y - 3, w + 20, 12, 6, P.ferry) + bar(x - 10, y + 4, w + 20, 5, 2, P.ferryShade)
}
/** Everything of the loo that stays put. Door, arm and shadow are drawn on top. */
export function looArt(l: Lay): string {
  const { x, y, w, h } = l.loo, d = l.door, v = l.window, roof = y + 16
  const scallops = steps(Math.round(w / 25)).map(i => { const q = w + 16, n = Math.round(w / 25), sw = q / n; return fill(`M${f1(x - 8 + i * sw)} ${roof - 2}h${f1(sw + 0.4)}v9a${f1(sw / 2)} ${f1(sw / 2.4)} 0 0 1 ${f1(-sw - 0.4)} 0Z`, i % 2 ? '#fff' : '#39598F') }).join('')
  return cut.rect(x, y + 10, w, h - 10, 8, '#D9EBF2', { sh: 6 }) + steps(5).map(i => bar(x + 6, y + 42 + i * 28, w - 12, 3, 1, '#C5DDE7')).join('') + bar(x, y + h - 14, w, 14, 0, '#A9C9D8') +
    bar(d.x - 5, d.y - 6, d.w + 10, d.h + 4, 8, '#fff') + bar(d.x, d.y, d.w, d.h - 4, 4, '#39598F') + bar(d.x + 14, d.y + 82, d.w - 28, 34, 8, '#EEF4F8') + bar(d.x + 9, d.y + 74, d.w - 18, 10, 5, '#fff') + bar(d.x + 20, d.y + 32, d.w - 40, 30, 5, '#EEF4F8') +
    cut.rect(v.x - 8, v.y - 8, v.w + 16, v.h + 16, 14, '#fff', { sh: 4 }) + cut.path(`M${x - 12} ${roof}L${x + 14} ${y - 8}H${x + w - 14}L${x + w + 12} ${roof}Z`, '#2F4A7A', { sh: 4 }) + scallops
}
/** Frosted glass, with a streak or two. Drawn over the shadow's pane at 0,0. */
export const pane = (w: number, h: number): string => bar(0, 0, w, h, 8, P.glow) + fill(`M${w * 0.62} 0H${w * 0.8}L${w * 0.3} ${h}H${w * 0.12}Z`, '#fff', 'opacity=".5"')
export function wheelhouseArt(l: Lay): string {
  const { x, y, w, h } = l.wheelhouse
  return cut.rect(x, y, w, h, 10, P.teak, { sh: 6 }) + steps(Math.round(w / 44)).map(i => line(`M${x + 22 + i * 44} ${y + 14}V${y + h - 4}`, darken(P.teak, 0.1), 3)).join('') +
    cut.path(`M${x - 12} ${y + 4}Q${x - 12} ${y - 14} ${x + 14} ${y - 14}H${x + w - 14}Q${x + w + 12} ${y - 14} ${x + w + 12} ${y + 4}Z`, '#fff', { sh: 4 }) + bar(x - 12, y - 1, w + 24, 6, 2, P.coat)
}
export const RINGS = 5
/** The funnel with its rings of honour: after the fifth the red ones turn gold, from the bottom up. Bottom middle at 0,0. */
export function funnelArt(w: number, h: number, rings: number): string {
  const top = w * 0.42, foot = w * 0.5, wide = (y: number) => foot + (top - foot) * (-y / h), slot = (h - 84) / RINGS
  const ring = steps(Math.min(RINGS, rings)).map(i => { const y = -22 - i * slot, a = wide(y), b = wide(y - slot * 0.62); return fill(`M${f1(-a)} ${f1(y)}Q0 ${f1(y + 7)} ${f1(a)} ${f1(y)}L${f1(b)} ${f1(y - slot * 0.62)}Q0 ${f1(y - slot * 0.62 + 7)} ${f1(-b)} ${f1(y - slot * 0.62)}Z`, rings - RINGS > i ? '#FFF3B8' : C.tomato, `class="ring${i}"`) }).join('')
  return cut.path(`M${-foot} 0L${-top} ${-h}H${top}L${foot} 0Q0 10 ${-foot} 0Z`, P.open, { sh: 6 }) + fill(`M${-foot + 9} -4L${-top + 9} ${-h}H${-top + 24}L${-foot + 26} -1Z`, lighten(P.open, 0.35)) + ring +
    cut.path(`M${-top - 4} ${-h + 34}L${-top - 1} ${-h}H${top + 1}L${top + 4} ${-h + 34}Q0 ${-h + 42} ${-top - 4} ${-h + 34}Z`, P.coat, { sh: 0 }) + oval(0, -h, top + 1, 8, '#1B2B63') + oval(0, -h + 1, top - 8, 5, '#0F1A40')
}

const rounded = (pts: readonly { x: number; y: number }[], r: number): string => pts.map((p, i) => {
  const a = pts[i - 1], b = pts[i + 1]
  if (!a) return `M${p.x} ${p.y}`
  if (!b) return `L${p.x} ${p.y}`
  const u = Math.hypot(p.x - a.x, p.y - a.y), v = Math.hypot(b.x - p.x, b.y - p.y), q = Math.min(r, u / 2, v / 2)
  return `L${f1(p.x + ((a.x - p.x) / u) * q)} ${f1(p.y + ((a.y - p.y) / u) * q)}Q${p.x} ${p.y} ${f1(p.x + ((b.x - p.x) / v) * q)} ${f1(p.y + ((b.y - p.y) / v) * q)}`
}).join('')
export const pipePath = (l: Lay): string => rounded(l.pipe, 24)
/** Yellow and gaping when it can be used, grey and plugged when not. */
export function pipeArt(l: Lay, open: boolean): string {
  const d = pipePath(l), k = open ? YES : NO, [a, , c, e] = l.pipe, W = PIPE_W
  const s = (color: string, w: number, more = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" ${more}/>`
  const ring = (x: number, y: number, up: boolean) => up ? cut.rect(x - 28, y - 7, 56, 14, 5, k.edge, { sh: 3 }) : cut.rect(x - 7, y - 28, 14, 56, 5, k.edge, { sh: 3 })
  return s(C.ink, W, 'opacity=".16" transform="translate(3 7)"') + s(k.edge, W) + s(k.base, W - 9, 'transform="translate(-1 -3)"') + s(k.light, 6, 'transform="translate(-8 -9)"') + ring(c.x, c.y + 74, true) + ring(c.x, (a.y + c.y) / 2 + 60, true) + ring(c.x - 60, c.y, false) + ring(e.x + 9, e.y, false)
}
/** Trumpet at the end of the pipe, middle of its rim at 0,0, opening to the left. */
export function mouthArt(open: boolean): string {
  const k = open ? YES : NO
  return cut.path('M0 -60C6 -40 14 -24 44 -23V23C14 24 6 40 0 60Z', k.base, { sh: 4 }) + line('M8 -40Q16 -22 38 -17', k.light, 5) + cut.ellipse(0, 0, 13, 61, k.edge, { sh: 0 }) +
    (open ? oval(-1, 0, 8.5, 53, '#5A3510') : oval(-3, 0, 11, 56, '#B7C1CB') + line('M-6 -34V34', '#D3DAE1', 4) + bar(-14, -9, 13, 18, 4, '#6C7A87'))
}
/** Flap over the open pipe. It claps like a mouth that wants to be fed. Hinge at 0,0. */
export const flapArt = (): string => cut.path('M-6 0Q-10 -8 4 -10Q14 -8 12 2Q6 10 -6 0Z', YES.edge, { sh: 0 }) + cut.path('M-9 -2C-14 34 -14 76 -6 112Q4 122 10 112C4 76 4 34 8 -2Z', YES.light, { sh: 4 })

// ------------------------------------------------------------------ sea and sky

export function skyArt(g: Game, l: Lay): string {
  const v = g.view, x = Math.min(-700, v.x - 60), w = Math.max(2400, v.w + 120), hor = l.portrait ? 760 : 520
  const house = (hx: number, hy: number, c: string, s = 1) => at(hx, hy, bar(-14, -24, 28, 26, 2, c) + fill('M-18 -23L0 -38L18 -23Z', mix('#D97A5E', P.sky, 0.45)) + bar(-7, -17, 5, 7, 1, mix(C.ink, P.sky, 0.6)) + bar(3, -17, 5, 7, 1, mix(C.ink, P.sky, 0.6)), `scale(${s})`)
  return bar(x, Math.min(-700, v.y), w, 2600, 0, P.sky) + `<circle cx="${l.portrait ? 560 : 60}" cy="${l.portrait ? 30 : 150}" r="150" fill="#D6EDF6"/><circle cx="${l.portrait ? 560 : 60}" cy="${l.portrait ? 30 : 150}" r="92" fill="#EAF6FA"/>` +
    hills(x, w, hor - 92, 40, 5, 900, mix('#9CCFC0', P.sky, 0.45)) + hills(x, w, hor - 40, 26, 7, 900, mix('#6FB59B', P.sky, 0.35), 1) +
    [[-330, -96, '#F6E3C8'], [-296, -92, '#F3C9B8'], [-190, -58, '#F7EBD2'], [-60, -50, '#F3C9B8'], [-24, -52, '#F7EBD2'], [1040, -62, '#F6E3C8'], [1076, -66, '#F3C9B8'], [1180, -88, '#F7EBD2'], [1216, -90, '#F6E3C8']].map(([hx, dy, c], i) => house(+hx, hor + +dy, String(c), 0.9 + (i % 3) * 0.15)).join('') +
    bar(x, hor, w, 1700, 0, '#5FA3C8') + `<path d="${wave(x, w, hor + 34, 7, 130, 1500)}" fill="#3C7FAE"/><path d="${wave(x + 40, w, hor + 78, 8, 160, 1500)}" fill="#2A639A"/>`
}
/** The sea in front of the ship: two bands that drift. Drawn from x = 0. */
export const seaBand = (w: number, y: number, amp: number, len: number, depth: number, c: string, crest: string): string =>
  `<path d="${wave(0, w, y, amp, len, depth)}" fill="${c}"/>` + steps(Math.round(w / len)).map(i => line(`M${f1(i * len + len * 0.1)} ${f1(y + 15)}q${f1(len * 0.14)} -9 ${f1(len * 0.3)} -4`, crest, 5)).join('')
/** Life below, for screens that show it: a school of small fish and one that has seen everything. */
export const deepSea = (w: number, y: number): string => {
  const fish = (x: number, fy: number, c: string, s: number) => at(x, fy, fill('M-24 0C-14 -17 12 -17 24 0C12 17 -14 17 -24 0ZM-20 0L-40 -14Q-34 0 -40 14Z', c) + dot(12, -4, 3.4, '#fff') + dot(13, -4, 1.8, C.ink), `scale(${s})`)
  return bar(0, y, w, 1500, 0, '#122849') + [0, 1, 2, 3].map(i => { const x = 180 + i * 700; return fish(x, y + 74, '#E98A5C', 1) + fish(x + 82, y + 96, '#F0B65A', 0.7) + fish(x - 70, y + 112, '#F0B65A', 0.62) + fish(x + 360, y + 60, '#4F86C6', 1.5) + dot(x + 420, y + 24, 6, '#4F86C6') + dot(x + 434, y + 2, 4, '#4F86C6') }).join('')
}
/** The lighthouse has seen this ship before. Its rock lies on 0,0 and its gallery is `tall` above it, so that it can look over the roof deck. */
export const lighthouse = (mood: Mood, tall: number): string => {
  const wide = (y: number) => 52 + (22 * y) / tall, band = (y0: number, y1: number) => fill(`M${f1(-wide(y0))} ${f1(y0)}L${f1(-wide(y1))} ${f1(y1)}H${f1(wide(y1))}L${f1(wide(y0))} ${f1(y0)}Z`, C.tomato)
  return fill('M-104 50Q-86 -14 -40 -18Q0 -34 44 -16Q92 -10 106 50Z', '#5C6F8F') + cut.path(`M-52 -8L-30 ${-tall}H30L52 -8Z`, '#fff', { sh: 6 }) + band(-tall + 34, -tall + 6) + steps(Math.floor((tall - 170) / 110)).map(i => band(-tall + 176 + i * 110, -tall + 126 + i * 110)).join('') +
    cut.rect(-42, -tall - 12, 84, 15, 6, P.coat, { sh: 3 }) + bar(-26, -tall - 54, 52, 43, 4, '#FFE58A') + fill(`M-35 ${-tall - 52}Q0 ${-tall - 100} 35 ${-tall - 52}Z`, C.tomato) + dot(0, -tall - 80, 6, P.gold) + at(0, -tall + 74, face(mood, 0.92, { gap: 17 }))
}
export const puff = (s: number): string => cloud(200 * s, '#F7FBFD', { sh: 0 })

/** The quay, about 130 wide, top at y = 0, with a neighbour who has the rope ready. */
/** A bit of harbour with a bollard; the harbour gull stands behind it. */
export const quayArt = (): string =>
  cut.path('M-62 4H230V190H-54Z', '#B9A58A', { sh: 6 }) + bar(-72, -8, 310, 20, 6, '#DCCBB0') + [[-44, 34, 40], [10, 34, 48], [-52, 66, 50], [14, 66, 44], [-46, 98, 60]].map(([x, y, w]) => bar(x, y, w, 24, 6, '#A79276')).join('') +
  cut.path('M-58 -6V-26Q-62 -36 -50 -38H-40Q-28 -36 -32 -26V-6Z', '#3A3557', { sh: 3 }) + line('M-59 -18Q-45 -10 -31 -18M-59 -13Q-45 -5 -31 -13', '#E9D3A2', 6)
/** She has seen many ships and wears a rope as a scarf. Feet on 0,0. */
export const gullArt = (mood: Mood): string =>
  line('M-10 -4V-22M10 -4V-22', C.marigold, 6) + cut.path('M-38 -60Q-40 -128 0 -130Q40 -128 40 -62Q58 -44 64 -28Q36 -14 0 -14Q-36 -14 -38 -60Z', '#fff', { sh: 4 }) + fill('M22 -72Q46 -58 64 -28Q34 -26 20 -40Z', '#9FB2C6') +
  at(-4, -98, face(mood, 0.62, { gap: 15 })) + fill('M-16 -90Q-4 -98 10 -90L-3 -76Z', C.marigold) + line('M-37 -68Q0 -54 39 -68', '#E9D3A2', 11) + line('M-30 -65L-24 -59M-14 -61L-8 -55M4 -60L10 -55M22 -63L28 -58', '#C9AE76', 3)
export const gullWing = (): string => fill('M0 -8Q-30 -30 -52 -62Q-20 -54 6 -26Q14 -6 0 -8Z', '#C9D6E2')
/** Clouds of loo paper for a whole ship: the crown of an unbroken feast. `w` wide, standing on y = 0. */
export function shipWig(w: number, h: number): string {
  const balls: [number, number, number][] = []
  for (const [row, n] of [[0, 9], [1, 8], [2, 6], [3, 4]] as const) for (const i of steps(n)) balls.push([((i + 0.5) / n - 0.5) * w * (1 - row * 0.13), -h * (0.1 + row * 0.25) - (row ? Math.sin(((i + 0.5) / n) * Math.PI) * h * 0.1 : 0), (w / n) * 0.62 * (1 - row * 0.08)])
  const c = (x: number, y: number, r: number, i: number) => dot(f1(x), f1(y), f1(r), i % 3 === 1 ? '#F1F6FA' : P.paper) + line(`M${f1(x - r * 0.55)} ${f1(y + r * 0.3)}A${f1(r * 0.66)} ${f1(r * 0.66)} 0 1 1 ${f1(x + r * 0.44)} ${f1(y + r * 0.26)}A${f1(r * 0.36)} ${f1(r * 0.36)} 0 1 1 ${f1(x - r * 0.12)} ${f1(y - r * 0.1)}`, P.crease, f1(r * 0.11))
  return `<g opacity=".16" transform="translate(4 9)">${balls.map(([x, y, r]) => dot(f1(x), f1(y), f1(r), C.ink)).join('')}</g>` + balls.map(([x, y, r], i) => c(x, y, r, i)).join('')
}
export const flag = (t: Theme): string => fill('M-17 0H17V30L0 40L-17 30Z', '#fff') + line('M-17 0H17', P.crease, 3) + at(0, 18, print(t, 24))
