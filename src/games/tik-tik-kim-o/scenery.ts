import { C, cut, darken, lighten, mix } from '../../kit'
import type { Box, LandingPlan, PartyPlan, Spot } from './layout'
import type { Who } from './cast'
import { P } from './palette'

/** Pictures of the building: walls, floors, doors, rail, props. Everything here is plain markup in stage units. */

const dot = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`
const box = (x: number, y: number, w: number, h: number, r: number, fill: string, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`
const line = (d: string, c: string, w: number, more = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`
const put = (x: number, y: number, art: string, more = '') => `<g transform="translate(${x} ${y}) ${more}">${art}</g>`

const FAR = 1700
/** Scenery reaches this far to both sides, so that nothing ends when the house leans or scrolls sideways. */
const LEFT = -FAR, WIDE = FAR * 2 + 1000

export interface Paper { wall: string; motif: string; kind: 'leaf' | 'diamond' | 'dots' | 'waves' }
export const PAPERS: readonly Paper[] = [
  { wall: '#BFD9C4', motif: '#A6C7AF', kind: 'leaf' },
  { wall: '#F0D9A8', motif: '#E5C78A', kind: 'diamond' },
  { wall: '#EBC3BC', motif: '#DDABA5', kind: 'dots' },
  { wall: '#BCD3DF', motif: '#A3C0D0', kind: 'waves' },
]
const motif = (p: Paper): string => ({
  leaf: line('M0 22V-10', p.motif, 5) + `<path d="M0 -6C-22 -10 -20 -30 0 -40C20 -30 22 -10 0 -6ZM-3 14C-20 14 -24 0 -22 -8C-8 -8 -2 2 -3 14ZM3 14C20 14 24 0 22 -8C8 -8 2 2 3 14Z" fill="${p.motif}"/>`,
  diamond: `<path d="M0 -26L18 0L0 26L-18 0Z" fill="${p.motif}"/><path d="M0 -10L7 0L0 10L-7 0Z" fill="${p.wall}"/>`,
  dots: dot(0, 0, 15, p.motif) + dot(0, 0, 6, p.wall),
  waves: line('M-26 -6Q-13 -20 0 -6T26 -6M-26 12Q-13 -2 0 12T26 12', p.motif, 6),
}[p.kind])

const bricks = (x0: number, x1: number, y0: number, y1: number): string => {
  let out = ''
  for (let y = y1 - 60, r = 0; y > y0; y -= 46, r++) for (let x = x0 + (r % 2) * 48, n = 0; x < x1; x += 96, n++) {
    const pick = Math.abs(Math.sin(r * 12.7 + n * 7.1)) % 1
    if (pick < 0.42) out += box(x, y, 84, 34, 7, pick < 0.24 ? mix(P.terracotta, P.brick, 0.55) : lighten(P.terracotta, 0.09))
  }
  return out
}
/** Cream skirting with a cobalt and brick star on every second tile. */
const skirting = (floor: number): string => {
  const h = 66, top = floor - h
  let out = box(LEFT, top + 5, WIDE, 12, 0, C.ink, 'opacity=".12"').replace(`y="${top + 5}"`, `y="${top - 6}"`) + box(LEFT, top, WIDE, h, 0, P.tile)
  for (let x = -790, i = 0; x < 1800; x += h, i++) {
    out += line(`M${x} ${top + 8}V${floor - 4}`, '#E3CDAA', 3)
    if (i % 2) out += put(x + h / 2, top + h / 2 + 3, `<path d="M0 -21L6 -6L21 0L6 6L0 21L-6 6L-21 0L-6 -6Z" fill="${P.cobalt}" opacity=".75"/>` + dot(0, 0, 5, P.terracotta))
  }
  return out + box(LEFT, top, WIDE, 9, 0, P.terracotta) + box(LEFT, top + 9, WIDE, 4, 0, darken(P.tile, 0.12))
}
/** Tiles that run towards the back wall. */
const tiledFloor = (floor: number, cx: number, a: string, b: string): string => {
  let out = box(LEFT, floor, WIDE, 1500, 0, a)
  const rows = [0, 26, 70, 140, 250, 420, 680], spread = (y: number) => 74 * (1 + y / 210)
  for (let r = 0; r < rows.length - 1; r++) for (let i = -14; i < 14; i++) {
    if ((i + r) % 2) continue
    const s0 = spread(rows[r]), s1 = spread(rows[r + 1])
    out += `<path d="M${cx + i * s0} ${floor + rows[r]}h${s0}L${cx + (i + 1) * s1} ${floor + rows[r + 1]}h${-s1}Z" fill="${b}"/>`
  }
  return out + box(LEFT, floor, WIDE, 10, 0, C.ink, 'opacity=".13"')
}
/** The dark edge of the storey above, where one landing ends and the next begins. */
const ceiling = (top: number): string => box(LEFT, top, WIDE, 34, 0, P.shade) + box(LEFT, top + 34, WIDE, 12, 0, C.ink, 'opacity=".14"')

export function landing(plan: LandingPlan, paper: Paper, top: number, bottom: number, portrait: boolean): string {
  const cx = plan.mat.x, half = portrait ? 262 : 356, x0 = cx - half, x1 = cx + half
  let pattern = ''
  for (let y = plan.floor - 120, r = 0; y > top; y -= 92, r++) for (let x = x0 + 50 + (r % 2) * 46; x < x1 - 30; x += 92) pattern += put(Math.round(x), y, motif(paper))
  return box(LEFT, top, WIDE, plan.floor - top, 0, P.terracotta) + bricks(-760, x0 - 30, top, plan.floor - 40) + bricks(x1 + 24, 1760, top, plan.floor - 40) +
    box(x0 - 8, top, half * 2 + 20, plan.floor - top, 0, C.ink, 'opacity=".13"') + box(x0 - 13, top, half * 2 + 26, plan.floor - top, 0, P.tile) + box(x0, top, half * 2, plan.floor - top, 0, paper.wall) + pattern +
    ceiling(top) + skirting(plan.floor) + tiledFloor(plan.floor, cx, '#E9C79C', '#D9A878') + (portrait ? put(66, Math.min(1092, bottom - 6), plant()) : put(34, 716, plant()))
}
/** A rubber plant in an old olive tin, as on every landing. Its foot is 0,0. */
function plant(): string {
  const leaf = (x: number, y: number, rot: number, s: number, c: string) =>
    put(x, y, cut.path('M0 0C-34 -18 -36 -66 0 -98C36 -66 34 -18 0 0Z', c, { sh: 5 }) + line('M0 -6V-84', lighten(c, 0.3), 4), `rotate(${rot}) scale(${s})`)
  const tin = cut.rect(-46, -92, 92, 92, 7, P.tile, { sh: 6 }) + box(-46, -92, 92, 14, 6, P.raspberry) + box(-46, -13, 92, 13, 6, P.raspberry) +
    `<ellipse cx="-9" cy="-44" rx="13" ry="17" fill="${P.leaf}" transform="rotate(18 -9 -44)"/><ellipse cx="13" cy="-40" rx="12" ry="16" fill="${darken(P.leaf, 0.2)}" transform="rotate(-14 13 -40)"/>` + line('M-4 -60Q4 -70 16 -68', darken(P.leaf, 0.35), 5)
  return `<ellipse cx="6" rx="62" ry="13" fill="${C.ink}" opacity=".16"/>` + line('M0 -88Q6 -170 -4 -262', '#7A5A3A', 9) +
    leaf(0, -228, -8, 0.95, '#3F9A62') + leaf(0, -196, 52, 0.9, '#2F8556') + leaf(0, -186, -56, 0.95, '#2F8556') + leaf(2, -132, 74, 1, '#3F9A62') + leaf(0, -126, -72, 0.9, '#3F9A62') + tin
}

/** Rail, balusters and steps of the staircase in front. It runs endlessly along the ball's way. */
export function stairs(plan: LandingPlan, portrait: boolean, reach: number): string {
  const wood = '#8C3B2B'
  if (portrait) {
    const x = plan.low.x
    let steps = ''
    for (let y = plan.low.y + 420, i = 0; y > plan.low.y - reach; y -= 62, i++) steps += cut.rect(x - 58, y, 170, 44, 9, i % 2 ? P.tile : '#EBD3AE', { sh: 7 })
    return box(x - 50, plan.low.y - reach, 330, reach + 480, 0, darken(P.brick, 0.18)) + steps +
      cut.rect(x - 15, plan.low.y - reach, 30, reach + 480, 0, wood, { sh: 0 }) + box(x - 9, plan.low.y - reach, 8, reach + 480, 0, lighten(wood, 0.2))
  }
  const slope = (plan.high.y - plan.low.y) / (plan.high.x - plan.low.x), y = (px: number) => plan.low.y + (px - plan.low.x) * slope
  const from = plan.low.x - 420, to = plan.low.x + reach / -slope, w = 62
  let steps = '', posts = ''
  for (let px = from; px < to; px += w) {
    const top = y(px) + 118
    steps += box(px, top, w + 1, 1700, 0, darken(P.brick, 0.12)) + box(px - 7, top, w + 12, 20, 6, P.tile) + box(px - 2, top + 20, w - 4, 8, 0, C.ink, 'opacity=".2"')
    posts += cut.line([[px + w / 2, y(px + w / 2)], [px + w / 2, top + 2]], P.tile, 13, { sh: 4 }) + dot(px + w / 2, (y(px + w / 2) + top) / 2, 11, P.tile)
  }
  const rail = `M${from} ${y(from)}L${to} ${y(to)}`
  return steps + posts + cut.stroke(rail, wood, 30, { sh: 8 }) + line(rail, lighten(wood, 0.22), 8, 'transform="translate(-6 -7)"')
}
export const ball = (): string =>
  cut.circle(0, 0, 47, P.ball) + `<path d="M-34 -32A47 47 0 0 1 20 -42A60 60 0 0 0 -34 -32Z" fill="${lighten(P.ball, 0.4)}"/><path d="M40 -25A47 47 0 0 1 -20 43A56 56 0 0 0 40 -25Z" fill="${darken(P.ball, 0.18)}"/>` +
  line('M-10 14L0 2L10 14M-10 -2L0 -14L10 -2', lighten(P.ball, 0.3), 5)

// ------------------------------------------------------------------ doors

export type DoorKind = 'wood' | 'metal' | 'glass' | 'tiny'
/** Outline of the tiny door around 0,0, `out` units larger all round. */
const arch = (w: number, h: number, out: number): string => {
  const x = w / 2 + out, top = -h / 2 - out
  return `M${-x} ${h / 2}V-10C${-x} ${top * 0.72} ${-x * 0.5} ${top} 0 ${top}C${x * 0.5} ${top} ${x} ${top * 0.72} ${x} -10V${h / 2}Z`
}
export const doorOutline = (kind: DoorKind, w: number, h: number): string => (kind === 'tiny' ? arch(w, h, 0) : `M${-w / 2} ${-h / 2}H${w / 2}V${h / 2}H${-w / 2}Z`)
/** Drawn around 0,0. Neither eye nor letterbox flap: those move. */
export function doorArt(kind: DoorKind, c: string, w: number, h: number): string {
  const x = -w / 2, y = -h / 2, dark = darken(c, 0.2), light = lighten(c, 0.18)
  const shine = (px: number, py: number, len: number) => line(`M${px} ${py}v${len}`, light, 9)
  if (kind === 'tiny') {
    return cut.path(arch(w, h, 0), dark, { sh: 0 }) + `<path d="${arch(w, h, -13)}" fill="${c}"/>` + [-78, -26, 26, 78].map(px => line(`M${px} ${-h / 2 + 46 + Math.abs(px) * 0.5}V${h / 2 - 16}`, dark, 5)).join('') + shine(-108, -8, 60) +
      line(`M${x + 16} 8H${x + 112}M${x + 16} 104H${x + 112}`, '#4C4963', 16) + dot(x + 104, 8, 11, '#4C4963') + dot(x + 104, 104, 11, '#4C4963') + knob(w / 2 - 34, 46)
  }
  const slab = cut.rect(x, y, w, h, 6, dark, { sh: 0 }) + box(x + 9, y + 8, w - 18, h - 14, 10, c)
  if (kind === 'metal') {
    let rivets = ''
    const rivet = (px: number, py: number) => { rivets += dot(px + 1, py + 3, 8, dark) + dot(px, py, 8, light) + dot(px - 2, py - 2, 3, lighten(c, 0.6)) }
    for (let i = 0; i <= 6; i++) { rivet(x + 32 + ((w - 64) * i) / 6, y + 30); rivet(x + 32 + ((w - 64) * i) / 6, h / 2 - 30) }
    for (let i = 1; i < 8; i++) { rivet(x + 32, y + 30 + ((h - 60) * i) / 8); rivet(-x - 32, y + 30 + ((h - 60) * i) / 8) }
    const wheel = put(w / 2 - 86, h * 0.09, cut.circle(0, 0, 40, darken(c, 0.35), { sh: 5 }) + dot(0, 0, 27, c) + line('M0 -36V36M-36 0H36', P.brass, 12) + `<circle r="36" fill="none" stroke="${P.brass}" stroke-width="12"/>` + dot(0, 0, 11, lighten(P.brass, 0.3)))
    return slab + box(x + 54, y + 54, w - 108, h - 108, 12, darken(c, 0.1)) + box(x + 54, y + 60, w - 108, h - 114, 12, lighten(c, 0.07)) + rivets + wheel + shine(x + 76, y + 92, 130)
  }
  if (kind === 'glass') {
    const gx = x + 46, gy = y + 46, gw = w - 92, gh = h - 92, n = 4, m = Math.round((gh / gw) * n)
    let panes = ''
    const cw = gw / n, ch = gh / m, tints = ['#F7D9E2', '#EFC3D2', '#FBE9EE', '#E9B2C6']
    for (let r = 0; r <= m * 2; r++) for (let i = 0; i <= n; i++) {
      const px = gx + i * cw + (r % 2 ? cw / 2 : 0), py = gy + (r * ch) / 2
      if (px - cw / 2 < gx - 1 || px + cw / 2 > gx + gw + 1 || py - ch / 2 < gy - 1 || py + ch / 2 > gy + gh + 1) continue
      panes += `<path d="M${px} ${py - ch / 2 + 5}L${px + cw / 2 - 5} ${py}L${px} ${py + ch / 2 - 5}L${px - cw / 2 + 5} ${py}Z" fill="${tints[(r * 3 + i * 5) % 4]}"/>`
    }
    return slab + box(gx - 8, gy - 8, gw + 16, gh + 16, 12, dark) + box(gx, gy, gw, gh, 6, mix(c, '#F4CBD8', 0.62)) + panes + line(`M${gx + 26} ${gy + 60}L${gx + 60} ${gy + 26}M${gx + 26} ${gy + 100}L${gx + 100} ${gy + 26}`, '#fff', 8, 'opacity=".7"') + knob(w / 2 - 24, h * 0.1)
  }
  const inset = (py: number, ph: number) => box(x + 42, py, w - 84, ph, 12, dark) + box(x + 48, py + 9, w - 96, ph - 14, 10, darken(c, 0.07)) + box(x + 60, py + 22, w - 120, ph - 40, 9, lighten(c, 0.07)) + shine(x + 78, py + 44, Math.min(90, ph * 0.3))
  const a = h * 0.47, b = h * 0.24
  return slab + inset(y + 32, a) + inset(y + 32 + a + 18, b) + box(x + 26, h / 2 - 44, w - 52, 30, 8, P.brass) + box(x + 26, h / 2 - 44, w - 52, 8, 4, lighten(P.brass, 0.35)) + knob(w / 2 - 24, h * 0.1)
}
const knob = (x: number, y: number) => cut.circle(x, y, 19, darken(P.brass, 0.2), { sh: 6 }) + dot(x, y - 2, 17, P.brass) + dot(x - 5, y - 7, 6, lighten(P.brass, 0.6))

/** Frame and the dark hall behind the door. */
export function doorway(d: Box, kind: DoorKind, gold = false): string {
  const cx = d.x + d.w / 2, cy = d.y + d.h / 2, wood = gold ? P.gold : P.shade, rim = gold ? '#E8A91E' : lighten(P.shade, 0.14)
  if (kind === 'tiny') {
    return put(cx, cy, cut.path(arch(d.w, d.h, 26), wood, { sh: 8 }) + `<path d="${arch(d.w, d.h, 12)}" fill="${rim}"/><path d="${arch(d.w, d.h, 0)}" fill="${P.hole}"/>`)
  }
  return cut.path(`M${d.x - 28} ${d.y + d.h}V${d.y - 14}Q${d.x - 28} ${d.y - 28} ${d.x - 14} ${d.y - 28}H${d.x + d.w + 14}Q${d.x + d.w + 28} ${d.y - 28} ${d.x + d.w + 28} ${d.y - 14}V${d.y + d.h}Z`, wood, { sh: 8 }) +
    box(d.x - 13, d.y - 13, d.w + 26, d.h + 13, 6, rim) + box(d.x, d.y, d.w, d.h, 4, P.hole)
}

/** A glimpse of everybody's hall. The tiny door shows nothing but dark. */
export function home(who: Who, d: Box): string {
  if (who === 'orhan') return ''
  const { x, y, w, h } = d, floor = y + h * 0.86, at = (px: number, py: number) => [x + w * px, y + h * py] as const
  const walls: Record<Exclude<Who, 'orhan'>, readonly [wall: string, floor: string]> = { kamil: ['#4B8FA6', '#D7E6EA'], hacer: ['#5B4785', '#8A6BB0'], ikizler: ['#7E8AA0', '#A9B2C4'], tahsin: ['#B4632F', '#E3B27C'], belma: ['#8E86B8', '#C9C3E0'] }
  const [wall, ground] = walls[who], pale = lighten(wall, 0.22), deep = darken(wall, 0.22)
  const hook = (px: number, art: string) => { const [a, b] = at(px, 0.1); return line(`M${a} ${b}v26`, deep, 5) + put(a, b + 26, art) }
  const things: Record<Exclude<Who, 'orhan'>, () => string> = {
    kamil: () => {
      let grid = ''
      for (let i = 1; i < 7; i++) grid += box(x + (w * i) / 7 - 2, y, 4, floor - y, 0, pale)
      for (let py = y + 62; py < floor; py += 62) grid += box(x, py - 2, w, 4, 0, pale)
      const [a, b] = at(0.8, 0.1)
      return grid + line(`M${x + w - 6} ${b - 18}H${a}V${b}`, '#C9D6DE', 12) + `<path d="M${a - 34} ${b + 18}Q${a} ${b - 26} ${a + 34} ${b + 18}Z" fill="#E6EEF2"/>` + [-24, -8, 8, 24].map(i => line(`M${a + i} ${b + 34}v16M${a + i * 1.15} ${b + 70}v16`, P.foam, 6)).join('')
    },
    hacer: () => {
      const [a, b] = at(0.74, 0.19), cup = (cx: number, s: number) => put(cx, b, `<path d="M-20 -52H20Q20 -20 0 -16Q-20 -20 -20 -52Z" fill="${P.brass}"/>` + line('M-20 -44Q-36 -44 -30 -30Q-26 -22 -14 -24M20 -44Q36 -44 30 -30Q26 -22 14 -24', P.brass, 5) + box(-4, -18, 8, 10, 0, P.brass) + box(-16, -9, 32, 9, 3, darken(P.brass, 0.3)), `scale(${s})`)
      return box(a - 100, b, 200, 13, 4, deep) + cup(a - 52, 0.9) + cup(a + 30, 1.15) + [0.12, 0.3].map(px => { const [c, e] = at(px, 0.16); return line(`M${c - 12} ${e - 30}L${c} ${e}L${c + 12} ${e - 30}`, C.tomato, 7) + dot(c, e + 14, 18, P.brass) + dot(c, e + 14, 10, lighten(P.brass, 0.4)) }).join('')
    },
    ikizler: () => [0.2, 0.8].map(px => { const [a, b] = at(px, 0.17); return dot(a, b, 38, deep) + dot(a, b, 31, C.snow) + line(`M${a} ${b - 20}V${b}H${a + 14}`, C.ink, 5) }).join('') + [0.5].map(px => { const [a, b] = at(px, 0.13); return box(a - 34, b - 28, 68, 56, 5, deep) + box(a - 26, b - 20, 52, 40, 3, pale) }).join(''),
    tahsin: () => box(x, y + h * 0.1 - 4, w, 9, 0, deep) + hook(0.14, line('M0 0V34', '#3D3A4F', 8) + dot(0, 58, 27, '#4C4963')) + hook(0.34, line('M0 0V46', '#C98D55', 8) + `<ellipse cy="62" rx="14" ry="19" fill="#C98D55"/>`) + hook(0.68, [0, 1, 2, 3].map(i => `<path d="M${i % 2 ? 6 : -6} ${8 + i * 17}q-14 12 -2 30q12 -14 2 -30Z" fill="${C.tomato}"/>`).join('')) + hook(0.88, line('M0 0V30', '#3D3A4F', 8) + dot(0, 50, 22, '#4C4963')),
    belma: () => ([[0.16, 0.14, C.sky, 1.5], [0.84, 0.12, C.marigold, 1.3], [0.88, 0.42, C.rose, 1.6], [0.1, 0.5, C.lime, 1.2], [0.5, 0.06, C.tomato, 1]] as const).map(([px, py, c, s]) => { const [a, b] = at(px, py); return put(a, b, `<path d="M-30 -6C-44 -26 -14 -36 -4 -24C10 -38 34 -22 24 -6C40 2 30 26 14 18C6 34 -16 28 -14 14C-30 20 -40 4 -30 -6Z" fill="${c}"/>` + line('M4 18V44M-10 14V28', c, 8), `scale(${s})`) }).join(''),
  }
  return box(x, y, w, h, 4, wall) + things[who]() + `<path d="M${x} ${y + h}L${x + w * 0.1} ${floor}H${x + w * 0.9}L${x + w} ${y + h}Z" fill="${ground}"/><path d="M${x} ${y}V${y + h}L${x + w * 0.1} ${floor}V${y}ZM${x + w} ${y}V${y + h}L${x + w * 0.9} ${floor}V${y}Z" fill="${C.ink}" opacity=".16"/>` + box(x, y, w, 16, 0, C.ink, 'opacity=".2"')
}

// ------------------------------------------------------------------ things on the door

/** Brass ring and dark hole of the peephole, around 0,0. The eye goes into it. */
export const peephole = (r: number): string => cut.circle(0, 0, r, P.brass, { sh: 5 }) + dot(-r * 0.1, -r * 0.12, r * 0.9, lighten(P.brass, 0.25)) + dot(0, 0, r * 0.8, P.hole)
/** An eye that fills the peephole; the part with class `gaze` looks about. */
export const eye = (r: number, iris: string): string =>
  dot(0, 0, r * 0.76, C.snow) + `<g class="gaze">${dot(0, 0, r * 0.44, iris)}${dot(0, 0, r * 0.25, C.ink)}${dot(r * 0.13, -r * 0.15, r * 0.11, '#fff')}</g>`
export const slotArt = (w: number, h: number): string => cut.rect(-w / 2 - 10, -h / 2 - 9, w + 20, h + 18, 14, P.brass, { sh: 5 }) + box(-w / 2, -h / 2, w, h, 9, P.hole)
/** The flap hangs from its upper edge at y = 0. */
export const flapArt = (w: number, h: number): string =>
  box(-w / 2, 0, w, h, 9, lighten(P.brass, 0.12)) + box(-w / 2 + 8, 6, w - 16, 9, 4, lighten(P.brass, 0.5)) + box(-w * 0.22, h * 0.52, w * 0.44, 8, 4, darken(P.brass, 0.25))
/** A listening ear, coming up out of the letterbox: its root is 0,0. */
export const ear = (skin: string): string =>
  cut.path('M-20 14C-34 -20 -58 -44 -56 -88C-54 -134 -8 -150 28 -130C62 -110 62 -70 40 -46C24 -30 26 -8 20 14Z', skin, { sh: 7 }) +
  line('M-34 -84C-34 -114 0 -124 22 -106C40 -88 30 -66 14 -58C0 -50 2 -34 -6 -24M-14 -84C-10 -98 8 -98 10 -84C10 -74 -4 -72 -4 -60', darken(skin, 0.28), 9)
export const slipper = (c: string = C.tomato): string =>
  cut.path('M-74 22C-82 4 -72 -8 -52 -6L-4 -8C22 -44 74 -36 82 2C86 18 80 26 68 26H-60Q-70 28 -74 22Z', c) + `<path d="M-74 14H83Q84 26 70 27H-62Q-74 27 -74 14Z" fill="${C.snow}"/><path d="M-8 -4C18 -42 72 -36 81 6L74 13H-2Q-10 8 -8 -4Z" fill="${lighten(c, 0.12)}"/>` +
  [[12, -14], [36, -26], [60, -14], [24, 2], [48, -6], [70, 4]].map(([x, y]) => `<path d="M${x - 8} ${y}l8 -8l8 8l-8 8Z" fill="${C.snow}"/>`).join('') + `<ellipse cx="-38" cy="-2" rx="30" ry="7" fill="${darken(c, 0.3)}"/>`

// ------------------------------------------------------------------ props

export const mat = (w = 360, c: string = P.leaf): string =>
  cut.path(`M${-w / 2 + 22} -24H${w / 2 - 22}L${w / 2} 26H${-w / 2}Z`, darken(c, 0.12), { sh: 7 }) + `<path d="M${-w / 2 + 34} -15H${w / 2 - 34}L${w / 2 - 20} 16H${-w / 2 + 20}Z" fill="${lighten(c, 0.12)}"/>` +
  Array.from({ length: 7 }, (_, i) => `<path d="M${(i - 3) * 38} -9l11 9l-11 9l-11 -9Z" fill="${C.snow}" opacity=".8"/>`).join('') +
  Array.from({ length: 9 }, (_, i) => line(`M${-w / 2 + 12 - i * 0.4} ${-14 + i * 4.8}h-14M${w / 2 - 12 + i * 0.4} ${-14 + i * 4.8}h14`, C.snow, 3)).join('')
/** The doorbell that never works; the button part `bell` dangles from its wire. */
export const bell = (): string =>
  cut.rect(-36, -54, 72, 108, 16, P.tile) + box(-28, -46, 56, 34, 9, C.snow) + line('M-16 -29H16', '#D8C5A2', 6) + dot(0, 20, 24, darken(P.tile, 0.22))
export const bellButton = (): string => line('M0 0C-10 16 12 24 0 40', '#5b3a22', 4) + cut.circle(0, 0, 20, C.tomato, { sh: 4 }) + dot(-6, -6, 6, lighten(C.tomato, 0.5))
export const hatchFrame = (b: Box): string => cut.rect(b.x - 13, b.y - 13, b.w + 26, b.h + 26, 14, P.shade, { sh: 7 }) + box(b.x, b.y, b.w, b.h, 6, '#7FB7C4') +
  Array.from({ length: Math.floor(b.h / 30) }, (_, r) => line(`M${b.x + 6} ${b.y + 26 + r * 30}H${b.x + b.w - 6}`, '#94C7D2', 3)).join('') + cut.rect(b.x - 22, b.y + b.h + 5, b.w + 44, 15, 6, lighten(P.shade, 0.18), { sh: 4 })
/** One shutter of the hatch, hinged at x = 0 and reaching to the right. */
export const shutter = (w: number, h: number): string => box(0, 0, w, h, 5, P.teal) + box(8, 9, w - 16, h - 18, 5, darken(P.teal, 0.16)) +
  Array.from({ length: Math.floor((h - 26) / 18) }, (_, i) => line(`M${15} ${20 + i * 18}H${w - 15}`, lighten(P.teal, 0.2), 6)).join('')
/** Basket on a rope. 0,0 is the middle of the basket; the rope goes up out of sight. `egg` sits inside. */
export const basketBack = (): string => line('M0 -112V-1400', P.rope, 9) + line('M-60 -34L0 -112L60 -34', P.rope, 8) + dot(0, -112, 11, darken(P.rope, 0.2)) + `<ellipse cx="0" cy="-30" rx="66" ry="17" fill="${darken(P.rope, 0.45)}"/>`
export const basketFront = (): string => {
  const wood = '#D59A52'
  let weave = ''
  for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) if ((r + i) % 2) weave += box(-55 + i * 23 + r * 1.5, -20 + r * 24, 20, 19, 5, darken(wood, 0.14))
  return cut.path('M-70 -32Q0 -10 70 -32L58 38Q54 54 38 54H-38Q-54 54 -58 38Z', wood) + weave + line('M-68 -30Q0 -8 68 -30', lighten(wood, 0.3), 11)
}
/** The knocking egg, about 100 tall around 0,0. `cracks` 0–2. */
export const egg = (cracks = 0): string =>
  cut.path('M0 -50C26 -50 40 -12 40 10C40 36 22 50 0 50C-22 50 -40 36 -40 10C-40 -12 -26 -50 0 -50Z', '#FBEEDA', { sh: 5 }) + `<ellipse cx="-14" cy="-16" rx="9" ry="15" fill="#fff" transform="rotate(20 -14 -16)"/>` +
  dot(16, 18, 5, '#E8CFA8') + dot(-12, 28, 4, '#E8CFA8') + dot(22, -8, 3.5, '#E8CFA8') +
  (cracks > 0 ? line('M-39 2L-24 -8L-12 6L2 -8L16 4', C.ink, 3.5) : '') + (cracks > 1 ? line('M16 4L28 -8L39 2', C.ink, 3.5) : '')
/** The cream paper fist, knuckles at 0,0, arm coming from the lower right. */
export const fist = (): string => {
  const paper = '#FFF3DC', dim = '#E9D2AC'
  return cut.path('M62 58L190 214L128 262L22 104Z', C.tomato, { sh: 10 }) + line('M78 98L48 122M106 134L74 158M136 172L104 196', lighten(C.tomato, 0.55), 12) + cut.path('M76 46L98 76L40 120L16 90Z', C.snow, { sh: 6 }) +
    cut.path('M-34 -40C-20 -62 40 -60 62 -34C88 -8 88 40 62 62C38 84 -10 82 -32 56C-52 32 -52 -12 -34 -40Z', paper, { sh: 10 }) +
    [[-30, -36], [-41, -10], [-41, 17], [-28, 42]].map(([x, y]) => cut.circle(x, y, 17, paper, { sh: 3 })).join('') + line('M-16 -34H12M-27 -8H4M-27 19H4M-14 43H10', dim, 5) +
    cut.path('M6 -30C30 -42 52 -30 50 -10C48 8 28 12 6 6Q-6 0 -4 -14Q-2 -26 6 -30Z', paper, { sh: 4 })
}

// ------------------------------------------------------------------ the party flat

const ROOM = '#3F9C93'
/** The flat at the top, from inside: bunting, a window with a moon, parquet and a rug. */
export function room(plan: PartyPlan, top: number, portrait: boolean): string {
  const { floor, door, window: win } = plan, cx = door.x + door.w / 2
  let stripes = '', boards = '', flags = ''
  for (let x = -900; x < 1900; x += 100) stripes += box(x, top, 50, floor - top, 0, lighten(ROOM, 0.07))
  const rows = [0, 34, 82, 150, 250, 400, 620]
  rows.slice(0, -1).forEach((y, r) => {
    boards += box(LEFT, floor + y, WIDE, rows[r + 1] - y - 3, 0, r % 2 ? '#D89C60' : '#E0A86D')
    for (let x = -900 + ((r * 173) % 260); x < 1900; x += 260 + r * 40) boards += line(`M${x} ${floor + y + 3}V${floor + rows[r + 1] - 5}`, '#B97F47', 4)
  })
  const colors = [C.tomato, C.lemon, C.sky, C.pink, C.lime, C.snow], hang = portrait ? 62 : -18
  const rope = (x: number) => hang + 46 * Math.sin((((x - cx) / 260 + 100) % 1) * Math.PI)
  let cord = ''
  for (let x = cx - 1300; x <= cx + 1300; x += 26) cord += `${cord ? 'L' : 'M'}${x} ${rope(x).toFixed(1)}`
  for (let i = -18; i <= 18; i++) { const x = cx + i * 65 + 32, y = rope(x); flags += cut.path(`M${x - 23} ${y - 1}L${x + 23} ${y + 1}L${x} ${y + 52}Z`, colors[(i + 36) % 6], { sh: 5 }) }
  const wx = win.x, wy = win.y
  const window = cut.rect(wx - 14, wy - 14, win.w + 28, win.h + 28, 10, P.tile, { sh: 8 }) + box(wx, wy, win.w, win.h, 4, '#2A3470') + dot(wx + win.w * 0.72, wy + 42, 24, '#FFF0C2') + dot(wx + win.w * 0.62, wy + 36, 21, '#2A3470') +
    [[28, 30], [60, 62], [26, 88], [96, 20]].map(([x, y]) => dot(wx + x, wy + y, 3.5, '#FFF0C2')).join('') +
    `<path d="M${wx} ${wy + win.h}V${wy + 132}h30v-22h34v34h26v-16h30v26h26v-38h${win.w - 146}V${wy + win.h}Z" fill="#1C2350"/>` + [[14, 146], [40, 124], [74, 158], [132, 158], [156, 132]].map(([x, y]) => box(wx + x, wy + y, 10, 13, 2, '#FFD76E')).join('') +
    box(wx + win.w / 2 - 4, wy, 8, win.h, 0, P.tile) + box(wx - 26, wy + win.h + 8, win.w + 52, 18, 7, lighten(P.tile, 0.3))
  return box(LEFT, top, WIDE, floor - top, 0, ROOM) + stripes + box(LEFT, floor - 58, WIDE, 58, 0, P.tile) + box(LEFT, floor - 58, WIDE, 9, 0, lighten(P.tile, 0.5)) + box(LEFT, floor - 66, WIDE, 8, 0, C.ink, 'opacity=".12"') +
    box(LEFT, floor, WIDE, 1500, 0, '#C98E54') + boards + box(LEFT, floor, WIDE, 9, 0, C.ink, 'opacity=".14"') + window + line(cord, P.tile, 5) + flags + (portrait ? put(cx, 1108, teaTray()) : '')
}
/** Tea is ready: a copper tray with two tulip glasses and a simit. On tall screens it stands in front. */
function teaTray(): string {
  const copper = '#C97B4A', bread = '#C98037'
  const glass = (x: number) => put(x, -8, `<ellipse cy="14" rx="40" ry="13" fill="${C.snow}"/><ellipse cy="12" rx="27" ry="8" fill="${P.raspberry}"/>` + cut.path('M-23 -66Q-17 -46 -21 -26Q-27 6 0 10Q27 6 21 -26Q17 -46 23 -66Z', '#EAF4F2', { sh: 4 }) + `<path d="M-18 -48Q-15 -38 -17 -26Q-21 1 0 4Q21 1 17 -26Q15 -38 18 -48Z" fill="#B5381F"/>` + line('M-11 -22Q-14 -6 -6 -2', '#E27A54', 5))
  const seeds = Array.from({ length: 16 }, (_, i) => { const a = i * 0.3927, r = i % 2 ? 1.12 : 0.88; return `<ellipse cx="${(Math.cos(a) * 50 * r).toFixed(1)}" cy="${(Math.sin(a) * 23 * r - 3).toFixed(1)}" rx="4.5" ry="3" fill="#FBE3AE"/>` }).join('')
  return `<ellipse cy="16" rx="222" ry="62" fill="${C.ink}" opacity=".16"/><ellipse rx="218" ry="60" fill="${darken(copper, 0.2)}"/><ellipse cy="-7" rx="218" ry="58" fill="${copper}"/><ellipse cy="-5" rx="192" ry="48" fill="${lighten(copper, 0.18)}"/>` +
    put(0, 2, `<ellipse cy="7" rx="50" ry="23" fill="none" stroke="${darken(bread, 0.25)}" stroke-width="26"/><ellipse rx="50" ry="23" fill="none" stroke="${bread}" stroke-width="26"/>` + seeds) + glass(-128) + glass(128)
}
export const rug = (portrait: boolean): string => {
  const w = portrait ? 620 : 900, h = portrait ? 300 : 190
  return `<ellipse cx="0" cy="6" rx="${w / 2}" ry="${h / 2}" fill="${C.ink}" opacity=".14"/><ellipse rx="${w / 2}" ry="${h / 2}" fill="${P.raspberry}"/><ellipse rx="${w / 2 - 18}" ry="${h / 2 - 11}" fill="${C.snow}"/><ellipse rx="${w / 2 - 34}" ry="${h / 2 - 20}" fill="${lighten(P.raspberry, 0.12)}"/><ellipse rx="${w * 0.3}" ry="${h * 0.28}" fill="${P.raspberry}"/>`
}
/** A paper lantern: it always hangs truly plumb, whatever the house does. Its hook is 0,0. */
export const lantern = (drop: number): string => line(`M0 -900V${drop}`, C.ink, 5) + cut.ellipse(0, drop + 46, 54, 48, C.lemon) + [-30, 0, 30].map(x => `<ellipse cx="0" cy="${drop + 46}" rx="${Math.abs(x) + 2}" ry="47" fill="none" stroke="${darken(C.lemon, 0.14)}" stroke-width="4"/>`).join('') +
  box(-20, drop - 6, 40, 11, 4, P.shade) + box(-20, drop + 88, 40, 11, 4, P.shade) + line(`M0 ${drop + 98}v26`, C.tomato, 7)
/** The flat's door from inside, around 0,0: planks, a chain, a bolt. The big handle is a thing of its own. */
export function insideDoor(w: number, h: number): string {
  const c = P.plum, dark = darken(c, 0.25), x = -w / 2, y = -h / 2
  return box(x, y, w, h, 6, dark) + box(x + 8, y + 8, w - 16, h - 12, 8, c) + box(x + 30, y + 30, w - 60, h * 0.36, 10, dark) + box(x + 35, y + 38, w - 70, h * 0.36 - 12, 8, lighten(c, 0.06)) +
    box(x + 30, y + h * 0.47, w - 60, h * 0.45, 10, dark) + box(x + 35, y + h * 0.47 + 8, w - 70, h * 0.45 - 12, 8, lighten(c, 0.06)) + line(`M${x + 50} ${y + h * 0.53}v60`, lighten(c, 0.25), 8) +
    [0.25, 0.62].map(t => box(x - 4, y + h * t, 20, 54, 5, P.brass) + box(x - 4, y + h * t, 20, 10, 5, lighten(P.brass, 0.4))).join('')
}
/** Its pivot is 0,0; the lever points to the left. */
export const handle = (): string => cut.rect(-20, -42, 40, 96, 18, darken(P.brass, 0.15), { sh: 5 }) + dot(0, 34, 7, P.hole) + cut.path('M10 -12C10 12 -4 16 -20 12L-84 10Q-100 8 -100 -4Q-100 -16 -84 -16H-6Q10 -18 10 -12Z', P.brass, { sh: 6 }) + line('M-84 -8H-22', lighten(P.brass, 0.55), 6)
/** What one sees when it opens: the stairwell with the lamp on. */
export function stairwell(d: Box): string {
  const cx = d.x + d.w / 2
  return cut.path(`M${d.x - 24} ${d.y + d.h}V${d.y - 10}Q${d.x - 24} ${d.y - 24} ${d.x - 10} ${d.y - 24}H${d.x + d.w + 10}Q${d.x + d.w + 24} ${d.y - 24} ${d.x + d.w + 24} ${d.y - 10}V${d.y + d.h}Z`, P.tile, { sh: 8 }) + box(d.x, d.y, d.w, d.h, 3, P.brick) +
    [[0.1, 0.16], [0.62, 0.1], [0.7, 0.34], [0.06, 0.46], [0.34, 0.62], [0.72, 0.66]].map(([x, y]) => box(d.x + d.w * x, d.y + d.h * y, 66, 28, 6, darken(P.brick, 0.13))).join('') +
    dot(cx, d.y + d.h * 0.4, d.w * 0.36, lighten(P.brick, 0.1)) + dot(cx, d.y + d.h * 0.4, d.w * 0.22, lighten(P.brick, 0.2)) + box(d.x, d.y + d.h - 74, d.w, 44, 0, P.tile) + box(d.x, d.y + d.h - 32, d.w, 32, 0, '#D9A878')
}
/** Half an eggshell with a jagged edge at y = 0. */
export const shell = (top: boolean): string => cut.path(top ? 'M-39 2L-24 -8L-12 6L2 -8L16 4L28 -8L39 2C36 -28 22 -50 0 -50C-22 -50 -36 -28 -39 2Z' : 'M-39 2L-24 -8L-12 6L2 -8L16 4L28 -8L39 2C43 34 22 50 0 50C-22 50 -43 34 -39 2Z', '#FBEEDA', { sh: 4 })
/** A long arm that points at something above it. The fingertip is 0,0. */
export const pointer = (skin: string, sleeve: string): string => cut.line([[0, 70], [0, 260]], sleeve, 46) + cut.line([[0, 58], [0, 96]], skin, 30, { sh: 0 }) + cut.circle(0, 46, 27, skin) + cut.line([[-4, 40], [-4, 9]], skin, 17, { sh: 0 }) + line('M8 34H22M8 46H24M8 58H20', darken(skin, 0.25), 4)
