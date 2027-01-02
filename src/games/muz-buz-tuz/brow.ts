import { cut, smooth } from '../../kit'
import { line } from './body'
import { P } from './palette'

/** Middle line of the eyebrow: two bushy arches that grow together over the nose. `u` runs from -1 to 1. */
const at = (u: number): [x: number, y: number, thick: number] => {
  const a = Math.abs(u)
  return [u * 130, 10 - 24 * Math.sin(Math.min(1, a / 0.52) * Math.PI * 0.5) ** 1.3 + 78 * Math.max(0, a - 0.52) ** 1.4, 25 - 46 * Math.max(0, a - 0.45) ** 1.8 - 3 * (1 - a) ** 6]
}
/** Hair combed outwards along the arches. `row` -1 is the upper edge, 1 the lower one. */
function hair(n: number, row: number, len: number, width: number, colour: string, seed: number, reach = 0.97): string {
  let out = ''
  for (let i = 0; i < n; i++) {
    const u = (i / (n - 1)) * 2 * reach - reach, [x, y, thick] = at(u), j = Math.sin(i * 7.3 + seed), s = Math.sign(u) || 1, l = len * (1 + j * 0.25) * (0.55 + 0.45 * Math.min(1, Math.abs(u) * 2.2))
    const up = row < 0 ? -0.62 - j * 0.2 : 0.5 + j * 0.16
    out += line(`M${x.toFixed(1)} ${(y + row * thick * 0.72).toFixed(1)}q${(s * l * 0.35).toFixed(1)} ${(up * l * 0.8).toFixed(1)} ${(s * l).toFixed(1)} ${(up * l).toFixed(1)}`, colour, width)
  }
  return out
}
/** One enormous eyebrow, 300 × 80 around 0,0. */
export function browArt(): string {
  const us = Array.from({ length: 15 }, (_, i) => i / 7 - 1)
  const body = smooth([...us.map(u => { const [x, y, k] = at(u); return [x, y - k] as const }), ...us.reverse().map(u => { const [x, y, k] = at(u); return [x, y + k] as const })], true, 0.9)
  return cut.path(body, P.brow, { sh: 7 }) + hair(21, -1, 23, 12, P.brow, 1) + hair(17, 1, 18, 12, P.brow, 4) +
    hair(12, -0.62, 25, 5, P.browLight, 3, 0.8) + hair(11, 0.05, 27, 5, P.browLight, 8, 0.82) + hair(9, 0.72, 20, 4.5, P.browLight, 5, 0.72)
}
