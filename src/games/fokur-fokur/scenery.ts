import { C, cloud, cut, darken, flower, hills, lighten, mix, smooth, type Game } from '../../kit'
import type { Layout } from './layout'
import { P } from './palette'

const flat = (d: string, fill: string, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`
const at = (x: number, y: number, art: string, k = 1) => `<g transform="translate(${x} ${y})${k === 1 ? '' : ` scale(${k})`}">${art}</g>`

/** A long feast table far away, with a white cloth and a string of flags. */
const feast = (w: number): string => {
  const flags = Array.from({ length: 9 }, (_, i) => { const x = -w / 2 + 10 + (i * (w - 20)) / 8, y = -74 + Math.sin((i / 8) * Math.PI) * 17; return flat(`M${x - 8} ${y}H${x + 8}L${x} ${y + 17}Z`, [P.raspberryLight, C.marigold, P.blouse][i % 3], 'opacity=".75"') }).join('')
  return `<path d="M${-w / 2} -76Q0 -40 ${w / 2} -76" fill="none" stroke="${P.haze}" stroke-width="3"/>${flags}` + [-w / 2, w / 2].map(x => `<rect x="${x - 3}" y="-80" width="6" height="84" rx="3" fill="${mix(P.wood, P.hill1, 0.35)}"/>`).join('') +
    [-0.36, 0.36].map(k => `<path d="M${w * k - 9} 4L${w * k} -22L${w * k + 9} 4" stroke="${mix(P.wood, P.hill1, 0.35)}" stroke-width="5" fill="none"/>`).join('') + flat(`M${-w * 0.44} -28H${w * 0.44}L${w * 0.47} -10Q${w * 0.3} -4 ${w * 0.16} -10Q0 -4 ${-w * 0.16} -10Q${-w * 0.3} -4 ${-w * 0.47} -10Z`, P.haze)
}
const tuft = (h: number, c: string) => flat(`M${-h * 0.5} 0Q${-h * 0.5} ${-h * 0.6} ${-h * 0.72} ${-h * 0.9}Q${-h * 0.2} ${-h * 0.7} ${-h * 0.12} 0ZM${-h * 0.18} 0Q${-h * 0.14} ${-h * 0.8} ${h * 0.05} ${-h * 1.15}Q${h * 0.2} ${-h * 0.6} ${h * 0.14} 0ZM${h * 0.08} 0Q${h * 0.2} ${-h * 0.6} ${h * 0.66} ${-h * 0.82}Q${h * 0.48} ${-h * 0.4} ${h * 0.46} 0Z`, c)
/** Poplars, as slim as brushes. */
const poplar = (h: number, c: string) => `<rect x="${-h * 0.025}" y="${-h * 0.2}" width="${h * 0.05}" height="${h * 0.2}" fill="${mix(P.woodDark, c, 0.5)}"/>` + flat(`M0 ${-h}C${h * 0.2} ${-h * 0.7} ${h * 0.17} ${-h * 0.2} 0 ${-h * 0.12}C${-h * 0.17} ${-h * 0.2} ${-h * 0.2} ${-h * 0.7} 0 ${-h}Z`, c) + flat(`M0 ${-h}C${h * 0.2} ${-h * 0.7} ${h * 0.17} ${-h * 0.2} 0 ${-h * 0.12}C${h * 0.08} ${-h * 0.4} ${h * 0.08} ${-h * 0.7} 0 ${-h}Z`, darken(c, 0.1))

/** Everything that never moves. Sheep, mist and smoke belong to the tape and live in world.ts. */
export function scenery(g: Game, l: Layout): string {
  const { x, y, w, h } = g.view, H = l.horizon, right = x + w, low = y + h
  const wave = (top: number, amp: number, fill: string, seed: number): string => {
    const pts: [number, number][] = []
    for (let i = -1; i <= 9; i++) { const px = -700 + i * 300; pts.push([px, top + Math.sin(i * 1.7 + seed) * amp + Math.sin(i * 0.7 + seed * 2) * amp * 0.6]) }
    return flat(`${smooth(pts, false)}L2200 1900L-1100 1900Z`, fill)
  }
  let s = `<rect x="${x - 20}" y="${y - 20}" width="${w + 40}" height="${h + 40}" fill="${P.mist}"/>`
  s += `<circle cx="${l.sun.x}" cy="${l.sun.y}" r="${l.sun.r * 1.5}" fill="${P.haze}" opacity=".5"/><circle cx="${l.sun.x}" cy="${l.sun.y}" r="${l.sun.r}" fill="${P.haze}"/>`
  s += wave(H - 78, 34, P.hill0, 0.6) + [[l.W * 0.5, H - 62, 74], [l.W * 0.545, H - 56, 92], [l.W * 0.6, H - 54, 64], [-120, H - 60, 84], [-170, H - 54, 62], [l.W + 130, H - 74, 90], [l.W + 180, H - 70, 66]].map(([px, py, ph]) => at(px, py, poplar(ph, mix(P.hill1, P.hill0, 0.4)))).join('')
  s += wave(H - 26, 24, P.hill1, 2.1) + at(l.feast.x, l.feast.y, feast(l.feast.w)) + at(l.feast.x - l.W - 60, l.feast.y + 6, feast(l.feast.w)) + at(l.feast.x + l.W + 30, l.feast.y - 4, feast(l.feast.w))
  s += wave(H + 32, 16, P.hill2, 3.4)
  s += hills(-900, 3000, H + 92, 15, 5, 1700, P.moss) + hills(-900, 3000, H + 128, 12, 4, 1700, lighten(P.moss, 0.045), 1)
  // Grass and daisies, thinly sown, thickest in the corners.
  for (const [fx, fy, k] of l.daisies) s += at(fx, fy, flower(44, '#fff', 7), k)
  for (const [tx, ty, k] of l.tufts) s += at(tx, ty, tuft(30, mix(P.moss, P.mossDark, 0.4)), k)
  s += flat(`M${x - 20} ${low + 20}V${l.H - 92}C${-60} ${l.H - 110} ${40} ${l.H - 40} 90 ${l.H + 60}L90 ${low + 20}Z`, P.mossDark) + flat(`M${right + 20} ${low + 20}V${l.H - 60}C${l.W + 60} ${l.H - 76} ${l.W - 50} ${l.H - 20} ${l.W - 80} ${l.H + 60}L${l.W - 80} ${low + 20}Z`, P.mossDark) +
    `<rect x="${x - 20}" y="${l.H + 46}" width="${w + 40}" height="${Math.max(0, low - l.H) + 40}" fill="${P.mossDark}"/>`
  for (let px = x - 10, i = 0; px < right + 20; px += 74, i++) if (px < 60 || px > l.W - 90 || low > l.H + 60) s += at(px + ((i * 37) % 23), l.H + (px < 60 || px > l.W - 90 ? -20 - ((i * 53) % 34) : 56), tuft(46, P.mossDark), 1 + ((i * 29) % 10) / 18)
  return s
}

// ---------------------------------------------------------------- what moves with the tape

export const mistArt = (w: number): string => `<g opacity=".55">${cloud(w, P.haze, { sh: 0 })}</g>`
/** A sheep far away on the hill, walking to the right. */
export const farSheep = (): string => `<path class="a" d="M-9 -6V8M11 -6V8" stroke="${P.hoof}" stroke-width="5" stroke-linecap="round"/><path class="b" d="M-4 -6V8M16 -6V8" stroke="${P.hoof}" stroke-width="5" stroke-linecap="round"/>` + `<g transform="scale(.25)">${cloud(220, P.wool, { sh: 8 })}</g><ellipse cx="29" cy="-10" rx="9" ry="8" fill="${P.hoof}"/><circle cx="31" cy="-12" r="1.7" fill="#fff"/>`
export const puffArt = (r: number, fill: string): string => `<g fill="${fill}">${[[-0.48, 0.16, 0.52], [0.48, 0.14, 0.5], [-0.06, -0.34, 0.62], [0.06, 0.34, 0.54]].map(([x, y, k]) => `<circle cx="${+(x * r).toFixed(1)}" cy="${+(y * r).toFixed(1)}" r="${+(k * r).toFixed(1)}"/>`).join('')}</g>`

// ---------------------------------------------------------------- the line, the cloth, the table

/** A forked branch that holds up one end of the washing line. */
export const poleArt = (h: number): string => cut.path(`M-9 0L-7 ${-h + 30}L-24 ${-h - 4}L-14 ${-h - 10}L0 ${-h + 14}L15 ${-h - 16}L25 ${-h - 8}L8 ${-h + 32}L10 0Z`, P.wood, { sh: 5 }) + flat(`M2 0L2 ${-h + 30}L20 ${-h - 11}L25 ${-h - 8}L8 ${-h + 32}L10 0Z`, P.woodDark)
/** The picnic cloth, seen from above: `w` × `h`, centred. */
export function clothArt(w: number, h: number): string {
  const n = Math.round(w / 62), m = Math.round(h / 62), cw = w / n, ch = h / m, a = w / 2, b = h / 2
  let s = ''
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if ((i + j) % 2) s += `<rect x="${(-a + i * cw).toFixed(1)}" y="${(-b + j * ch).toFixed(1)}" width="${cw.toFixed(1)}" height="${ch.toFixed(1)}" fill="${P.raspberryLight}" opacity=".42"/>`
  const fringe = Array.from({ length: Math.round(w / 24) }, (_, i) => `<path d="M${-a + 12 + i * 24} ${b - 4}v15" stroke="${P.linen}" stroke-width="7" stroke-linecap="round"/>`).join('')
  return fringe + cut.rect(-a, -b, w, h, 16, P.linen, { sh: 8 }) + s + `<rect x="${-a + 6}" y="${-b + 6}" width="${w - 12}" height="${h - 12}" rx="11" fill="none" stroke="${P.raspberry}" stroke-width="6"/>`
}
/** The long table for the band; origin in the middle of its top edge. */
export const tableArt = (w: number, legs: number): string => [-0.4, 0.4].map(k => cut.path(`M${w * k - 24} ${legs}L${w * k - 7} 10H${w * k + 7}L${w * k + 24} ${legs}H${w * k + 10}L${w * k} 46L${w * k - 10} ${legs}Z`, P.woodDark, { sh: 4 })).join('') +
  cut.path(`M${-w / 2} -18H${w / 2}L${w / 2 + 8} 8Q${w / 2 - 16} 44 ${w / 2 - 46} 20Q${w * 0.3} 52 ${w * 0.17} 22Q0 54 ${-w * 0.17} 22Q${-w * 0.3} 52 ${-w / 2 + 46} 20Q${-w / 2 + 16} 44 ${-w / 2 - 8} 8Z`, P.linen, { sh: 7 }) + `<path d="M${-w / 2 + 2} -2H${w / 2 - 2}" stroke="${P.raspberryLight}" stroke-width="7" stroke-dasharray="16 11"/>`
