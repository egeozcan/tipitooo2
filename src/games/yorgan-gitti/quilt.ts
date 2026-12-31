import { cut, darken, lighten, star, sun } from '../../kit'
import { P, put, type Colour, type Motif } from './palette'

export interface Pattern { colour: Colour; motif: Motif }
/** The six quilts of the shop. Neighbours never share a colour, whichever way they are stacked at first. */
export const PATTERNS: readonly Pattern[] = [
  { colour: 'fuchsia', motif: 'sun' }, { colour: 'saffron', motif: 'tulip' }, { colour: 'emerald', motif: 'fish' },
  { colour: 'fuchsia', motif: 'star' }, { colour: 'saffron', motif: 'fish' }, { colour: 'emerald', motif: 'tulip' },
]

/** One embroidered motif, about 50 × 50. */
export function motifArt(m: Motif, ground: string): string {
  const light = ground === P.saffron ? P.cotton : P.gold, deep = darken(ground, 0.26)
  switch (m) {
    case 'sun': return sun(15, light, false).replace(/#[0-9a-f]{6}/gi, light) + `<circle r="16" fill="none" stroke="${deep}" stroke-width="3"/><circle r="6" fill="${deep}"/>`
    case 'tulip': return `<path d="M0 8V26M0 24Q-13 22 -15 9M0 24Q13 22 15 9" stroke="${light}" stroke-width="4.500" fill="none" stroke-linecap="round"/><path d="M0 10C-18 10 -19 -8 -15 -24Q-7 -18 0 -28Q7 -18 15 -24C19 -8 18 10 0 10Z" fill="${light}"/><path d="M0 4C-7 0 -7 -10 0 -17C7 -10 7 0 0 4Z" fill="${deep}"/>`
    case 'fish': return `<path d="M-26 0Q-6 -22 14 -2L26 -13Q23 0 26 13L14 2Q-6 22 -26 0Z" fill="${light}" stroke="${light}" stroke-width="3" stroke-linejoin="round"/><circle cx="-14" cy="-3" r="3" fill="${deep}"/><path d="M-4 -9Q2 0 -4 9M5 -6Q9 0 5 6" stroke="${deep}" stroke-width="3" fill="none" stroke-linecap="round"/>`
    case 'star': return `<path d="${star(25, 5, 0.5, 4)}" fill="${light}"/><path d="${star(11, 5, 0.5, 2)}" fill="${deep}"/>`
  }
}

/**
 * A folded satin quilt, centred on x = 0 and standing on y = 0. The thick upper fold carries the embroidery,
 * the lower one lies in its shade, and cotton lining shows between them. `.glints` slide when it wobbles.
 */
export function quiltArt(w: number, h: number, { colour, motif }: Pattern): string {
  const base = P[colour], x = w / 2, fold = h * 0.36, n = 4, cell = (w - 60) / n
  const puffs = (y: number, r: number) => {
    // The upper edge swells between the seams, like a well-stuffed quilt.
    let d = `M${-x} ${y + r}Q${-x} ${y} ${-x + r} ${y}`
    for (let i = 0; i < n; i++) d += `q${(w - 2 * r) / n / 2} -13 ${(w - 2 * r) / n} 0`
    return d + `Q${x} ${y} ${x} ${y + r}`
  }
  const upper = `${puffs(-h + 5, 40)}V${-fold - 18}Q${x} ${-fold} ${x - 20} ${-fold}H${-x + 14}Q${-x} ${-fold} ${-x} ${-fold - 18}Z`
  const seams = Array.from({ length: n + 1 }, (_, i) => -x + 30 + i * cell), top = -h + 12, mid = (top - fold) / 2
  const diamonds = seams.slice(0, -1).map(s => `M${s} ${mid}L${s + cell / 2} ${top}L${s + cell} ${mid}L${s + cell / 2} ${-fold - 8}Z`).join('')
  return cut.path(`M${-x} ${-h * 0.6}V-24Q${-x} 0 ${-x + 26} 0H${x - 26}Q${x} 0 ${x} -20Q${x} ${-fold + 4} ${x - 26} ${-fold + 4}V${-h * 0.6}Z`, darken(base, 0.24), { sh: 5 }) +
    `<path d="M${-x + 24} -13H${x - 34}" stroke="${P.gold}" stroke-width="3.500" stroke-dasharray="13 10" stroke-linecap="round" opacity=".75"/>` +
    `<path d="M${-x + 30} ${-fold + 3}H${x - 20}" stroke="${P.cotton}" stroke-width="9" stroke-linecap="round"/><path d="M${-x + 40} ${-fold + 8}H${x - 26}" stroke="${darken(base, 0.42)}" stroke-width="5" stroke-linecap="round" opacity=".5"/>` +
    `<path d="${upper}" fill="${base}"/>` +
    `<path d="${puffs(-h + 5, 40)}Q${x - 6} ${-h * 0.72} ${x * 0.5} ${-h * 0.8}T${-x * 0.4} ${-h * 0.76}T${-x} ${-h + 45}Z" fill="${lighten(base, 0.17)}"/>` +
    `<path d="${diamonds}" fill="none" stroke="${P.gold}" stroke-width="3" stroke-dasharray="9 8" stroke-linecap="round" opacity=".7"/>` +
    seams.slice(1, -1).map(s => `<path d="M${s} ${-h + 7}Q${s - 4} ${-h * 0.8} ${s} ${mid}" stroke="${darken(base, 0.2)}" stroke-width="4" fill="none" stroke-linecap="round" opacity=".55"/>`).join('') +
    seams.slice(0, -1).map((s, i) => put(s + cell / 2, mid, motifArt(motif, base), h / 108, i % 2 ? 6 : -6)).join('') +
    seams.map(s => `<circle cx="${s}" cy="${mid}" r="5" fill="${P.gold}"/>`).join('') +
    `<path d="M${-x + 6} ${-fold - 10}Q${-x + 6} ${-fold - 4} ${-x + 16} ${-fold - 4}H${x - 20}Q${x - 5} ${-fold - 4} ${x - 5} ${-fold - 18}" fill="none" stroke="${P.gold}" stroke-width="5" stroke-linecap="round"/>` +
    `<g class="glints" fill="none" stroke="#fff" stroke-linecap="round">${seams.slice(0, -1).map((s, i) => `<path d="M${s + cell * 0.2} ${top + 5}q${cell * 0.16} -9 ${cell * 0.36} -8" stroke-width="${i % 2 ? 6 : 8}" opacity="${i % 2 ? 0.4 : 0.55}"/>`).join('')}</g>`
}

/** A quilt folded into a parcel on Pamuk's head: 150 × 36, standing on y = 0. */
export function parcelArt({ colour, motif }: Pattern): string {
  const base = P[colour]
  return cut.rect(-75, -36, 150, 36, 15, base, { sh: 3 }) + `<path d="M-75 -14V-15Q-75 0 -60 0H60Q75 0 75 -15V-14Q40 -8 0 -9T-75 -14Z" fill="${darken(base, 0.24)}"/>` +
    `<path d="M-60 -30H22" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".32"/>` + put(0, -19, motifArt(motif, base), 0.52) +
    `<path d="M-46 -36V0M46 -36V0" stroke="${P.gold}" stroke-width="7"/><path d="M-46 -34q-12 -12 -15 -2q4 6 15 2q12 -12 15 -2q-4 6 -15 2M46 -34q-12 -12 -15 -2q4 6 15 2q12 -12 15 -2q-4 6 -15 2" fill="none" stroke="${P.gold}" stroke-width="4" stroke-linejoin="round"/>`
}

/** The one huge patchwork quilt that covers everybody in the end. Its hem lies along y = 0. */
export function bigQuilt(w: number, h: number): string {
  const cell = 118, cols = Math.ceil(w / cell), rows = Math.ceil(h / cell), left = -(cols * cell) / 2
  const dip = (i: number) => (i % 2 ? 9 : -7)
  let patches = '', hem = `M${left} ${dip(0)}`
  for (let c = 0; c < cols; c++) {
    hem += `Q${left + (c + 0.5) * cell} ${dip(c) + (c % 2 ? 26 : -22)} ${left + (c + 1) * cell} ${dip(c + 1)}`
    for (let r = 0; r < rows; r++) {
      const { colour, motif } = PATTERNS[(c + r * 4) % PATTERNS.length], x = left + c * cell, y = r * cell + 26
      patches += `<rect x="${x}" y="${y}" width="${cell + 1}" height="${cell + 1}" fill="${P[colour]}"/><path d="M${x} ${y + cell * 0.72}Q${x + cell / 2} ${y + cell * 0.6} ${x + cell} ${y + cell * 0.72}V${y + cell}H${x}Z" fill="${darken(P[colour], 0.16)}"/>` + put(x + cell / 2, y + cell / 2 + (r ? 0 : 12), motifArt(motif, P[colour]), 1.25, r % 2 ? 7 : -7) +
        `<path d="${r ? `M${x + 8} ${y + 8}H${x + cell - 8}` : ''}M${x + 8} ${y + 8}V${y + cell - 8}" stroke="${P.gold}" stroke-width="3" stroke-dasharray="9 9" stroke-linecap="round" opacity=".7"/>`
    }
  }
  return `<path d="${hem}V${h}H${left}Z" fill="#2b2657" opacity=".18" transform="translate(0 -8)"/><path d="${hem}V60H${left}Z" fill="${P.cotton}"/>` +
    `<g>${patches}</g><path d="${hem}" transform="translate(0 14)" fill="none" stroke="${P.gold}" stroke-width="5" stroke-dasharray="14 12" stroke-linecap="round"/><path d="${hem}" transform="translate(0 30)" fill="none" stroke="${P.cotton}" stroke-width="16"/>`
}
