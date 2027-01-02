import { C, cut, darken, lighten, roundPoly } from '../../kit'
import { P } from './palette'

/** Everything here is drawn around the hub of the drum. The road lies 120 below it. */
export const DRUM_R = 120
/** How far the middle of a slot is from the hub. */
export const SLOT_R = 74

const arc = (r: number, from: number, to: number) => {
  const p = (a: number) => `${(Math.cos((a * Math.PI) / 180) * r).toFixed(1)} ${(Math.sin((a * Math.PI) / 180) * r).toFixed(1)}`
  return `M${p(from)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${p(to)}`
}
const bolt = (x: number, y: number, r = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${P.stripe}"/><circle cx="${x}" cy="${y}" r="${r * 0.45}" fill="${P.visShade}"/>`
/** Slanted warning stripes inside a bar. */
function hazard(x: number, y: number, w: number, h: number, step = 26): string {
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${P.stripe}"/>`
  for (let i = x + 4; i + step * 0.5 + h * 0.4 <= x + w; i += step) s += `<path d="M${i} ${y + h}L${i + h * 0.4} ${y}H${i + h * 0.4 + step * 0.5}L${i + step * 0.5} ${y + h}Z" fill="${C.ink}"/>`
  return s
}

/** Engine, rear wheel and the seat: what stands behind the drum. `engine` is the width of the box. */
export function bodyArt(engine: number): string {
  const x = -DRUM_R - engine, mid = x + engine / 2
  return `<ellipse cx="${x / 2 + 50}" cy="121" rx="${180 + engine * 0.3}" ry="11" fill="${C.ink}" opacity=".16"/>` +
    cut.circle(mid + 4, 80, 40, P.drum) + `<circle cx="${mid + 4}" cy="80" r="26" fill="${P.hole}"/><circle cx="${mid + 4}" cy="80" r="13" fill="${P.vis}"/>` +
    cut.path(roundPoly([[x, -66], [-70, -66], [-70, 62], [x - 4, 62]], 16), P.vis) +
    `<path d="M${x + 1} 30H-80V62H${x + 8}Q${x - 2} 62 ${x - 2} 50Z" fill="${P.visShade}"/>` + hazard(x + 7, 40, engine + 6, 15, 24) +
    [0, 1, 2].map(i => `<rect x="${x + 12}" y="${-20 + i * 14}" width="${engine * 0.52}" height="7" rx="3.5" fill="${P.visShade}"/>`).join('') +
    `<path d="M${x + 12} -54H${x + engine * 0.62}" stroke="${P.visLight}" stroke-width="8" stroke-linecap="round"/>`
}

/** The turning disc with its round holes. */
export function drumArt(slots: number): string {
  let s = cut.circle(0, 0, DRUM_R, P.drum, { sh: 7 }) + `<circle r="${DRUM_R - 9}" fill="none" stroke="${P.drumLight}" stroke-width="4"/>`
  for (let i = 0; i < slots; i++) {
    const a = (360 / slots) * i
    // Hole i sits at the bottom when the drum is not turned; further ones follow to the right.
    s += `<g transform="rotate(${-a})"><g transform="translate(0 ${SLOT_R})"><circle r="41" fill="${P.drumLight}"/><circle r="38" fill="${P.holeDeep}"/><circle r="35" cy="2.5" fill="${P.hole}"/></g>` +
      `<g transform="rotate(${180 / slots})"><circle cy="92" r="6.5" fill="${P.drumLight}"/><circle cy="70" r="6.5" fill="${P.drumLight}"/></g></g>`
  }
  return s
}

/** Mudguard, yoke and chimney: what lies over the drum. */
export function frameArt(): string {
  const r = DRUM_R + 15
  return cut.stroke(arc(r, 192, 322), P.vis, 24) + `<path d="${arc(r + 6, 200, 312)}" fill="none" stroke="${P.visLight}" stroke-width="5" stroke-linecap="round"/>` +
    `<path d="${arc(r - 7, 194, 320)}" fill="none" stroke="${P.visShade}" stroke-width="6" stroke-linecap="round"/>` + chimney() +
    cut.path(roundPoly([[-76, -146], [14, -146], [20, -132], [-82, -132]], 6), P.visShade, { sh: 4 })
}
/** The teapot that the machine has for a chimney. Its lid is a part of its own. */
const chimney = () => `<g transform="translate(78 -128) rotate(10)">${cut.path('M-10 8V-26H10V8Z', P.visShade, { sh: 3 })}<g class="pot">` +
  cut.path('M20 -46C36 -44 34 -62 46 -64L50 -58C44 -52 44 -32 20 -32Z', lighten(C.teal, 0.12), { sh: 2 }) + cut.stroke('M-20 -58C-40 -60 -40 -34 -20 -34', darken(C.teal, 0.1), 7, { sh: 2 }) +
  cut.path('M-20 -62H20C28 -44 26 -24 14 -20H-14C-26 -24 -28 -44 -20 -62Z', C.teal, { sh: 4 }) + `<path d="M-16 -54C-20 -44 -19 -34 -14 -28" fill="none" stroke="${lighten(C.teal, 0.45)}" stroke-width="5" stroke-linecap="round"/>` +
  `<g class="lid">${cut.path('M-19 -62C-16 -74 16 -74 19 -62Z', darken(C.teal, 0.14), { sh: 2 })}<circle cy="-74" r="5" fill="${C.marigold}"/></g></g></g>`

/**
 * The arm that holds the hub, and the hub itself. It comes down from the mudguard at 45 degrees: there neither two nor
 * three holes ever come to rest, and an empty hole is what the child has to see.
 */
export const yokeArt = (): string =>
  cut.stroke('M-95 -95L0 0', P.vis, 20, { sh: 5 }) + `<path d="M-80 -87L-26 -33" stroke="${P.visLight}" stroke-width="5" stroke-linecap="round"/>` + bolt(-95, -95, 6) +
  cut.circle(0, 0, 27, P.vis, { sh: 4 }) + `<circle r="17" fill="${P.visShade}"/>` + [0, 1, 2, 3, 4].map(i => { const a = (i / 5) * Math.PI * 2 - Math.PI / 2; return bolt(+(Math.cos(a) * 17).toFixed(1), +(Math.sin(a) * 17).toFixed(1), 4) }).join('')

/** Dudu Hanım's brake lever. It stands at 0,0 and comes off in the finale. */
export const leverArt = (): string => cut.line([[0, 0], [7, -34]], '#8C86A0', 7, { sh: 2 }) + cut.circle(8, -38, 8.5, C.tomato, { sh: 2 })

/** One fat spring, from 0 to the right. */
export function springArt(len = 55): string {
  const n = 3, step = len / n, loops = Array.from({ length: n }, (_, i) => i * step)
  return `<path d="${loops.map(x => `M${x} -13L${x + step / 2} 13`).join('')}" stroke="#7E88A6" stroke-width="7" stroke-linecap="round"/>` +
    `<path d="${loops.map(x => `M${x + step / 2} 13L${x + step} -13`).join('')}" stroke="#C3CCE2" stroke-width="9" stroke-linecap="round"/>`
}
/** The barrier's board with its feet. Its front stands at x = 0, its bottom at y = 0. */
export const boardArt = (h = 68): string =>
  cut.path(roundPoly([[-10, -8], [42, -8], [46, 4], [-14, 4]], 4), P.drum, { sh: 3 }) + cut.rect(0, -h, 30, h - 6, 7, P.stripe, { sh: 5 }) +
  [0, 1].map(i => `<path d="M0 ${-h + 26 + i * 28}L30 ${-h + 6 + i * 28}V${-h + 20 + i * 28}L0 ${-h + 40 + i * 28}Z" fill="${P.vis}"/>`).join('') + cut.circle(15, -h - 7, 9, C.tomato, { sh: 3 })

/** The sluice that keeps the paint back: a striped plank across the road, `h` long, hanging from its middle. */
export function sluiceArt(h: number): string {
  let s = cut.rect(-7, -h / 2 - 8, 14, h + 16, 6, P.stripe, { sh: 5 })
  for (let y = -h / 2 + 4; y < h / 2 - 8; y += 30) s += `<path d="M-7 ${y + 11}L7 ${y}V${y + 14}L-7 ${y + 25}Z" fill="${P.vis}"/>`
  return s + cut.circle(0, -h / 2 - 12, 10, P.drum, { sh: 3 }) + `<circle cy="${-h / 2 - 12}" r="4" fill="${P.hole}"/>`
}
