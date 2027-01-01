import { C, cut, type Rect } from '../../kit'
import { steam } from './cast-art'
import type { Places } from './layout'
import { P, shade, tint, type Wall } from './palette'
import type { Plan } from './rules'
import { flat, fluff, group, line, oval, rect } from './shapes'

/** Wall meets floor so far behind the middle of the carpet. */
const BACK = 44
const FRONT = 25
const SKEW = 0.48

// ------------------------------------------------------------------ ground

export interface Riser { x: number; from: number; to: number }
export function risers(plan: Plan, p: Places): Riser[] {
  const s = plan.step
  if (!s) return []
  const x = p.gap[s.gap], k = p.slim
  if (s.rise === 1) return [{ x, from: 0, to: 90 }]
  if (s.rise === 2) return [{ x: x - 20 * k, from: 0, to: 68 }, { x: x + 26 * k, from: 68, to: 135 }]
  const [a, b] = p.stairs
  return [0, 1, 2, 3].map(i => ({ x: a + ((b - a) * i) / 4, from: i * 45, to: (i + 1) * 45 }))
}
/** Half the width of a riser, so that the carpet has a slope to lie on. */
export const LIP = 3
export const riseAt = (list: readonly Riser[], x: number): number => {
  let y = 0
  for (const r of list) y = x >= r.x + LIP ? r.to : x > r.x - LIP ? r.from + ((r.to - r.from) * (x - r.x + LIP)) / (2 * LIP) : y
  return y
}

// ------------------------------------------------------------------ things on the wall

/** Arched window, standing on 0,0. The morning gets brighter on the way to breakfast: `sun` 0…1. */
function windowArt(w: number, h: number, wall: Wall, sun: number): string {
  const arch = (d: number) => `M${-w / 2 + d} ${-d}V${-h + w / 2}A${w / 2 - d} ${w / 2 - d} 0 0 1 ${w / 2 - d} ${-h + w / 2}V${-d}Z`, y = -h * (0.37 + sun * 0.35), r = w * 0.17
  const hill = (top: number, lean: number) => `M${-w / 2 + 10} -10V${-top}Q${-w * 0.1 + lean} ${-top - 26} ${w / 2 - 10} ${-top + 8}V-10Z`
  return cut.path(arch(0), P.ivory, { sh: 6 }) + flat(arch(10), wall.sky) + oval(-w * 0.1, y, r * 1.5, r * 1.5, '#FFF3C4') + oval(-w * 0.1, y, r, r, C.marigold) +
    group(`translate(${w * 0.17} ${-h * 0.62}) scale(${w / 190})`, flat('M-34 12Q-40 -6 -20 -8Q-12 -26 8 -18Q26 -22 30 -4Q44 -2 38 12Z', '#FFFFFF', 'opacity=".9"')) +
    flat(hill(h * 0.24, 0), '#A9D38E') + [[-0.24, 0.3, 0.16], [0.2, 0.26, 0.2]].map(([x, b, s]) => flat(`M${x * w - 4} ${-h * b + 30}v-30h8v30Z`, '#9A6B45') + oval(x * w, -h * b - h * s * 0.3, w * 0.11, h * s * 0.55, '#6FB56B')).join('') + flat(hill(h * 0.13, 30), '#8CC476') +
    line(`M0 -10V${-h + 10}`, P.ivory, 7) + line(`M${-w / 2 + 8} ${-h * 0.52}H${w / 2 - 8}`, P.ivory, 7) + cut.rect(-w / 2 - 12, -10, w + 24, 15, 5, P.ivory, { sh: 4 })
}
/** Small portraits of ancestors who were lazy, too. */
const ancestor = (i: number): string => cut.ellipse(0, 0, 34, 42, P.gold, { sh: 4 }) + oval(0, 0, 26, 34, ['#8FB7B0', '#C99AA8', '#9CA8CF'][i % 3]) +
  flat('M-22 24C-22 4 22 4 22 24Q12 33 0 33Q-12 33 -22 24Z', ['#7C5AA6', '#2F7F79', '#B5563A'][i % 3]) + oval(0, -6, 12, 13, P.skin) + [flat('M-13 -4C-14 16 14 16 13 -4Q0 8 -13 -4Z', '#F3EFE6'), flat('M-15 -8C-16 -26 16 -26 15 -8Q10 -18 0 -17Q-10 -18 -15 -8Z', P.beard), flat('M-11 0Q0 -4 11 0Q6 5 0 2Q-6 5 -11 0Z', P.rifki)][i % 3] +
  flat('M-10 -18L-13 -28L-6 -23L0 -30L6 -23L13 -28L10 -18Z', P.goldLight) + line('M-7 -6h4M3 -6h4', C.ink, 2.4)

/** The way to breakfast: golden frame, warm light, steam. */
const doorArt = (w: number, h: number): string => {
  const arch = (d: number) => `M${-w / 2 + d} 0V${-h + w / 2}A${w / 2 - d} ${w / 2 - d} 0 0 1 ${w / 2 - d} ${-h + w / 2}V0Z`
  return cut.path(arch(-13), P.gold, { sh: 6 }) + flat(arch(-13), P.gold) + flat(`M${w / 2 + 13} 0V${-h + w / 2}A${w / 2 + 13} ${w / 2 + 13} 0 0 0 ${w * 0.2} ${-h - 8}L${w * 0.16} ${-h + 4}A${w / 2} ${w / 2} 0 0 1 ${w / 2} ${-h + w / 2}V0Z`, P.goldDark) +
    flat(arch(0), '#FFE7A0') + flat(arch(w * 0.15), '#FFF1C6') + oval(0, -h * 0.45, w * 0.26, h * 0.22, '#FFFBEA') +
    cut.path(`M-17 ${-h - 12}L-21 ${-h - 34}L-9 ${-h - 25}L0 ${-h - 40}L9 ${-h - 25}L21 ${-h - 34}L17 ${-h - 12}Z`, P.goldLight, { sh: 3 })
}
export const doorSteam = (): string => steam()

/** Tulips on the wallpaper, as one path. */
function wallpaper(v: Rect, bottom: number, wall: Wall): string {
  let d = ''
  const top = v.y + 60
  for (let row = 0, y = bottom - 130; y > top; y -= 92, row++) for (let x = Math.floor(v.x / 104) * 104 + (row % 2) * 52; x < v.x + v.w + 50; x += 104)
    d += `M${x} ${y - 18}q-13 -3 -12 -20q6 2 7 7l5 -12 5 12q1 -5 7 -7q1 17 -12 20ZM${x} ${y - 16}q-1 9 -13 11q4 -12 13 -11q9 -1 13 11q-12 -2 -13 -11Z`
  return flat(d, wall.motif)
}

// ------------------------------------------------------------------ rooms

/** Cloth that hangs in swags under the ceiling, in the calm colours of the wall. */
function valance(v: Rect, y: number, wall: Wall): string {
  const n = Math.max(2, Math.round(v.w / 240)), w = v.w / n
  let s = ''
  for (let i = 0; i < n; i++) {
    const x = v.x + i * w, swag = (d: number) => `M${x} ${y}H${x + w}Q${x + w / 2} ${y + d * 2} ${x} ${y}Z`
    s += cut.path(swag(92), wall.dado, { sh: 6 }) + flat(swag(66), shade(wall.dado, 0.07)) + flat(swag(38), wall.dado)
  }
  for (let i = 0; i <= n; i++) { const x = v.x + i * w; s += cut.path(`M${x - 24} ${y}H${x + 24}L${x + 17} ${y + 112}Q${x} ${y + 124} ${x - 17} ${y + 112}Z`, shade(wall.dado, 0.1), { sh: 5 }) + rect(x - 20, y + 92, 40, 8, P.gold) }
  return s
}
/** The front of the doll's house, where the floor ends before the picture does. */
function plinth(v: Rect, y: number, wall: Wall): string {
  const h = v.y + v.h - y + 300, n = Math.max(2, Math.round(v.w / 230)), w = (v.w - 60) / n
  return flat(`M${v.x} ${y - 12}H${v.x + v.w}V${y}H${v.x}Z`, C.ink, 'opacity=".08"') + rect(v.x, y, v.w, h, wall.dado) + rect(v.x, y, v.w, 20, P.ivory) + rect(v.x, y + 20, v.w, 7, P.gold) +
    Array.from({ length: n }, (_, i) => { const x = v.x + 30 + i * w + 12; return `<rect x="${x}" y="${y + 52}" width="${w - 24}" height="${h}" rx="16" fill="${tint(wall.dado, 0.12)}" stroke="${shade(wall.dado, 0.1)}" stroke-width="6"/>` + flat(`M${x + w / 2 - 12} ${y + 88}l16 22l-16 22l-16 -22Z`, P.gold, 'opacity=".8"') }).join('')
}
/** Strips of pale stone tiles between the wall and the lower edge of the picture. */
function floor(v: Rect, top: number): string {
  const bottom = v.y + v.h + 400, x1 = v.x + v.w, mid = v.x + v.w / 2
  let d = ''
  const rows = [top, top + 26, top + 62, top + 112, top + 184, bottom]
  for (let r = 0; r < rows.length - 1; r++) for (let k = -14; k < 14; k++) if ((k + r) % 2 === 0) {
    const at = (i: number, y: number) => mid + i * 110 * (1 + (y - top) / 260)
    if (at(k + 1, rows[r + 1]) < v.x - 60 || at(k, rows[r + 1]) > x1 + 60) continue
    d += `M${at(k, rows[r]).toFixed(0)} ${rows[r]}L${at(k + 1, rows[r]).toFixed(0)} ${rows[r]}L${at(k + 1, rows[r + 1]).toFixed(0)} ${rows[r + 1]}L${at(k, rows[r + 1]).toFixed(0)} ${rows[r + 1]}Z`
  }
  return rect(v.x - 40, top, v.w + 80, bottom - top, P.floor) + flat(d, P.floorLight)
}
/** Stone blocks under everything that lies higher, with a golden edge that can shine. */
function blocks(v: Rect, p: Places, list: readonly Riser[]): string {
  const right = v.x + v.w + 30
  return list.map((r, i) => {
    const end = list[i + 1]?.x ?? right, back = p.line - BACK, front = p.line + FRONT, sb = -BACK * SKEW, sf = FRONT * SKEW, last = end === right
    return flat(`M${r.x + sb} ${back - r.to}H${end + (last ? 0 : sb)}L${end + (last ? 0 : sf)} ${front - r.to}H${r.x + sf}Z`, P.stoneLight) +
      rect(r.x + sf, front - r.to, end - r.x + (last ? 0 : 1), r.to, P.stone) +
      flat(`M${r.x + sb} ${back - r.from}V${back - r.to}L${r.x + sf} ${front - r.to}V${front - r.from}Z`, P.stoneDark) +
      rect(r.x + sf, front - r.to, end - r.x + (last ? 0 : 1), 10, P.goldLight) + rect(r.x + sf, front - r.to + 10, end - r.x + (last ? 0 : 1), 5, P.stoneDark)
  }).join('') + list.slice(-1).map(r => {
    // Panels on the long front of the top block.
    let s = ''
    if (r.to > 60) for (let x = r.x + 40; x < right - 40; x += 120) s += rect(x, p.line + FRONT - r.to + 24, 96, r.to - 42, shade(P.stone, 0.07), 8) + rect(x + 7, p.line + FRONT - r.to + 31, 82, r.to - 56, P.stone, 5)
    return s
  }).join('')
}

export interface Decor { wall: Wall; sun: number; windows: { x: number; w: number; h: number; up: number }[]; pictures: { x: number; y: number; big?: number }[]; door?: boolean; /** Much wall above and much floor below. */ tall?: boolean }
/** So far wall and cornice go on above the picture: a room with stairs sinks by their height while the view leaves it. */
const ABOVE = 240
let rooms = 0
/** Everything of a room that never moves, as one picture, for the whole visible area. */
export function roomArt(v: Rect, p: Places, plan: Plan, d: Decor): string {
  const back = p.line - BACK, list = risers(plan, p), high = list.length ? list[list.length - 1].to : 0, right = v.x + v.w
  const dado = (x0: number, x1: number, y: number) => x1 <= x0 ? '' : rect(x0, y - 92, x1 - x0, 92, d.wall.dado) + rect(x0, y - 98, x1 - x0, 9, P.ivory) + rect(x0, y - 14, x1 - x0, 14, P.ivory) +
    Array.from({ length: Math.max(0, Math.floor((x1 - x0) / 118)) }, (_, i) => `<rect x="${x0 + 14 + i * 118}" y="${y - 76}" width="90" height="50" rx="8" fill="none" stroke="${shade(d.wall.dado, 0.08)}" stroke-width="5"/>`).join('')
  const bounds = [v.x, ...list.map(r => r.x - 20), right]
  // Nothing of it may stick out into the room before it, which stays in the picture for a moment.
  const id = `hoppala-kral-room-${rooms++}`, left = v.x - 15, sky = v.y - ABOVE
  return `<clipPath id="${id}">${rect(left, sky, v.w + 75, v.h + 2 * ABOVE + 600, '#000')}</clipPath><g clip-path="url(#${id})">` + rect(v.x, v.y - 20, v.w, back - v.y + 40, d.wall.wall) + wallpaper(v, back, d.wall) +
    bounds.slice(0, -1).map((x, i) => dado(x, bounds[i + 1], back - (i ? list[i - 1].to : 0))).join('') +
    d.windows.map(w => group(`translate(${w.x} ${back - w.up})`, windowArt(w.w, w.h, d.wall, d.sun))).join('') +
    (d.tall ? valance(v, v.y + 24, d.wall) : '') + d.pictures.map((q, i) => group(`translate(${q.x} ${q.y}) scale(${q.big ?? 1})`, line('M-16 -38L0 -62L16 -38', P.goldDark, 3) + ancestor(i + Math.round(d.sun * 3)))).join('') +
    rect(v.x, sky, v.w, v.y + 22 - sky, P.ivory) + rect(v.x, v.y + 20, v.w, 6, P.gold) + flat(fluff([v.x, v.y + 28], [right, v.y + 28], Math.round(v.w / 26), 9), P.ivory) +
    floor(v, back) + flat(`M${v.x} ${back}H${right}V${back + 8}H${v.x}Z`, C.ink, 'opacity=".07"') + blocks(v, p, list) +
    (d.door === false ? '' : flat(`M${p.door.x - p.door.w * 0.5} ${back - high}H${p.door.x + p.door.w * 0.5}L${p.door.x + p.door.w * 0.36} ${back - high + 19}H${p.door.x - p.door.w * 0.7}Z`, '#FFF1C6') + group(`translate(${p.door.x} ${back - high})`, doorArt(p.door.w, p.door.h))) +
    (d.tall ? plinth(v, p.line + 176, d.wall) : '') +
    // The house is cut open like a doll's house: this is the wall between two rooms.
    cut.rect(left, sky, 26, v.h + ABOVE + 860, 0, P.ivory, { sh: 0 }) + rect(v.x + 6, sky, 6, v.h + ABOVE + 860, P.goldDark) + '</g>'
}

/** A tall screen gets a row of bigger ancestors under the ceiling; `taken`: where something hangs. */
export function gallery(v: Rect, taken: number | null): { tall: boolean; pictures: { x: number; y: number; big?: number }[] } {
  const tall = v.h > 1120
  return { tall, pictures: tall ? [130, 350, 570].filter(x => taken === null || Math.abs(x - taken) > 125).map((x, i) => ({ x, y: v.y + (i % 2 ? 262 : 236), big: 1.75 })) : [] }
}

/** Golden lines along the edges of a step: "this one". */
export const stepGlow = (p: Places, list: readonly Riser[]): string => list.map(r => {
  const sb = -BACK * SKEW, sf = FRONT * SKEW, y = p.line
  return line(`M${r.x + sb} ${y - BACK - r.from}V${y - BACK - r.to}L${r.x + sf} ${y + FRONT - r.to}V${y + FRONT - r.from}`, '#FFD65C', 11, 'opacity=".95"') + line(`M${r.x + sb} ${y - BACK - r.to}L${r.x + sf} ${y + FRONT - r.to}`, '#FFF6CF', 5)
}).join('')

// ------------------------------------------------------------------ hanging things

/** Rope length of a board; its hook is the turning point when it swings. */
export const ROPE = 520
/** Middle of the frame over the lower edge. */
export const FRAME_UP = 84
/** A board on ropes with an empty picture frame. 0,0 is the hook, the lower edge lies at y = ROPE. */
export function boardArt(high: boolean, frame: number): string {
  const c = high ? '#3E8F89' : '#8C3D74', w = frame + 30, top = ROPE - FRAME_UP - frame / 2 - 16, x = w / 2
  const fringe = Array.from({ length: 9 }, (_, i) => -x + 9 + (i * (w - 18)) / 8)
  return [-x + 22, x - 22].map(r => cut.stroke(`M${r} ${-ROPE}V${top + 8}`, P.goldDark, 8, { sh: 4 }) + `<path d="M${r} ${-ROPE}V${top + 8}" stroke="${P.goldLight}" stroke-width="5" stroke-dasharray="8 8" fill="none"/>`).join('') +
    fringe.map((f, i) => cut.path(`M${f - 7} ${ROPE - 26}H${f + 7}L${f + 5} ${ROPE - 2}Q${f} ${ROPE + 3} ${f - 5} ${ROPE - 2}Z`, i % 2 ? P.gold : P.goldDark, { sh: 3 })).join('') +
    cut.path(`M${-x} ${top + 14}Q${-x} ${top} ${-x + 14} ${top}Q0 ${top - 24} ${x - 14} ${top}Q${x} ${top} ${x} ${top + 14}V${ROPE - 20}H${-x}Z`, c, { sh: 7 }) + flat(`M${x} ${top + 14}V${ROPE - 20}H${x - 9}V${top + 2}Q${x} ${top} ${x} ${top + 14}Z`, shade(c, 0.2)) +
    cut.rect(-x - 6, ROPE - 32, w + 12, 17, 8, tint(c, 0.25), { sh: 3 }) + [-x + 22, x - 22].map(r => cut.circle(r, top + 7, 8, P.gold, { sh: 2 })).join('')
}
/** The frame round the empty canvas; 0,0 is its middle. */
export const canvasArt = (frame: number): string => { const a = frame / 2 - 8; return rect(-a, -a, 2 * a, 2 * a, '#F3E6CB', 6) + flat(`M${-a} ${a}V${a * 0.35}Q0 ${-a * 0.1} ${a} ${a * 0.45}V${a}Z`, '#DCC9A4') + flat(`M${-a} ${-a}H${-a * 0.3}Q${-a * 0.6} ${-a * 0.2} ${-a} ${a * 0.3}Z`, '#FBF4E2') }
export const frameArt = (frame: number): string => {
  const a = frame / 2, b = a - 15, knob = (x: number, y: number) => cut.circle(x, y, 10, P.goldLight, { sh: 2 }) + oval(x + 1, y + 1, 5, 5, P.goldDark)
  const ring = (o: number, i: number) => `M${-o} ${-o}H${o}V${o}H${-o}ZM${-i} ${-i}V${i}H${i}V${-i}Z`
  return cut.path(ring(a, b), P.gold, { sh: 5, attrs: 'fill-rule="evenodd"' }) + flat(ring(b + 5, b), P.goldDark, 'fill-rule="evenodd"') + flat(ring(a - 2, a - 6), P.goldLight, 'fill-rule="evenodd"') + [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => knob(x * (a - 6), y * (a - 6))).join('')
}
export const frameGlow = (frame: number): string => { const a = frame / 2 + 9; return `<rect x="${-a}" y="${-a}" width="${2 * a}" height="${2 * a}" rx="14" fill="none" stroke="#FFD65C" stroke-width="12"/><rect x="${-a}" y="${-a}" width="${2 * a}" height="${2 * a}" rx="14" fill="none" stroke="#FFF6CF" stroke-width="4"/>` }

/** Chandelier; 0,0 is its hook, the arms end at y = `drop`. */
export function chandelierArt(drop: number): string {
  const candle = (x: number, y: number) => cut.rect(x - 6, y - 32, 12, 30, 3, P.fluff, { sh: 2 }) + flat(`M${x} ${y - 54}q9 12 0 20q-9 -8 0 -20Z`, C.marigold) + flat(`M${x} ${y - 46}q4 7 0 11q-4 -4 0 -11Z`, '#FFF3C4') + cut.ellipse(x, y, 15, 6, P.goldDark, { sh: 2 })
  const arms = (y: number, w: number) => cut.stroke(`M0 ${y + 24}C${-w * 0.5} ${y + 36} ${-w} ${y + 26} ${-w} ${y}M0 ${y + 24}C${w * 0.5} ${y + 36} ${w} ${y + 26} ${w} ${y}`, P.gold, 9, { sh: 4 })
  const drops = (y: number, w: number, n: number) => Array.from({ length: n }, (_, i) => { const x = -w + (2 * w * i) / (n - 1), s = y + 6 + 17 * (1 - (x / w) ** 2); return cut.path(`M${x} ${s}l6 12q0 7 -6 7q-6 0 -6 -7Z`, '#CDEBF4', { sh: 2 }) }).join('')
  return cut.stroke(`M0 -700V${drop - 120}`, P.goldDark, 7, { sh: 3 }) + `<path d="M0 -700V${drop - 120}" stroke="${P.goldLight}" stroke-width="4" stroke-dasharray="10 9" fill="none"/>` +
    arms(drop - 84, 52) + arms(drop - 12, 106) + cut.path(`M-13 ${drop - 126}H13L9 ${drop - 60}L17 ${drop + 8}Q0 ${drop + 34} -17 ${drop + 8}L-9 ${drop - 60}Z`, P.gold, { sh: 4 }) + flat(`M13 ${drop - 126}L9 ${drop - 60}L17 ${drop + 8}Q12 ${drop + 18} 5 ${drop + 20}L1 ${drop - 60}L5 ${drop - 126}Z`, P.goldDark) +
    drops(drop - 72, 46, 5) + drops(drop + 2, 98, 9) + [-52, 52].map(x => candle(x, drop - 84)).join('') + [-106, -40, 40, 106].map(x => candle(x, drop - (Math.abs(x) < 50 ? 2 : 12))).join('')
}
