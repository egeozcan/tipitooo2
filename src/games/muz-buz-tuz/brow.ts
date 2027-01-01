import { cut, type Pts } from '../../kit'
import { fill, line } from './body'
import { P } from './palette'

/** One enormous eyebrow, 300 × 80 around 0,0. It dips in the middle, so everybody who wears it looks furious. */
const SPINE: Pts = [[-146, -4], [-104, -24], [-52, -16], [0, 10], [52, -16], [104, -24], [146, -4]]
const at = (t: number): [number, number] => {
  const k = Math.min(SPINE.length - 1.001, Math.max(0, t * (SPINE.length - 1))), i = Math.floor(k), f = (k - i) * (k - i) * (3 - 2 * (k - i))
  return [SPINE[i][0] + (SPINE[i + 1][0] - SPINE[i][0]) * (k - i), SPINE[i][1] + (SPINE[i + 1][1] - SPINE[i][1]) * f]
}
/** Tufts along one edge, leaning outwards like combed hair. `side` -1 is the upper edge. */
function edge(side: 1 | -1, n: number): [number, number][] {
  const out: [number, number][] = []
  for (let i = 0; i <= n; i++) {
    const t = i / n, [x, y] = at(t), thick = 25 * Math.sin(Math.PI * Math.min(1, Math.max(0, t * 0.9 + 0.05))) ** 0.5
    const lean = (x / 146) * 13 * (side < 0 ? 1 : 0.4), long = i % 2 ? 1.5 + Math.sin(i * 5.1) * 0.22 : 0.86
    out.push([x + lean * (i % 2 ? 1.6 : 0), y + side * thick * long])
  }
  return out
}
export function browArt(): string {
  const top = edge(-1, 26), low = edge(1, 22).reverse()
  const d = 'M' + [...top, ...low].map(p => p.map(v => v.toFixed(1)).join(' ')).join('L') + 'Z'
  const strands = [0.12, 0.22, 0.33, 0.43, 0.57, 0.67, 0.78, 0.88].map((t, i) => { const [x, y] = at(t), s = Math.sign(x); return `M${(x - s * 9).toFixed(1)} ${(y + 9).toFixed(1)}q${s * 4} -14 ${s * 17} ${-17 - (i % 3) * 3}` }).join('')
  return cut.path(d, P.brow, { sh: 7 }) + fill(d, P.brow, `stroke="${P.brow}" stroke-width="5" stroke-linejoin="round"`) + line(strands, P.browLight, 6)
}
