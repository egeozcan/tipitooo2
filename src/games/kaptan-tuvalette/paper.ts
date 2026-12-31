import { C, cut, smooth, type Pts } from '../../kit'
import { at, bar, dot, fill, line, oval, P } from './palette'
import { print, type Theme } from './prints'

const f1 = (n: number) => +n.toFixed(1)

/** One paper curl: a white ball with a rolled-up crease. */
const curl = (x: number, y: number, r: number, flip = 1, tint: string = P.paper) =>
  `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${tint}"/>` +
  line(`M${f1(x - flip * r * 0.62)} ${f1(y + r * 0.42)}A${f1(r * 0.74)} ${f1(r * 0.74)} 0 1 ${flip > 0 ? 1 : 0} ${f1(x + flip * r * 0.5)} ${f1(y + r * 0.3)}A${f1(r * 0.4)} ${f1(r * 0.4)} 0 1 ${flip > 0 ? 1 : 0} ${f1(x - flip * r * 0.16)} ${f1(y - r * 0.12)}`, P.crease, f1(Math.max(1.6, r * 0.13)))

/**
 * Loo paper piled up into curls: the one shape behind every wig, shadow and photo. It stands on y = 0,
 * is `w` wide at the foot and `h` high, and keeps its width like a beehive: a cone would look like a fir tree.
 */
export function wig(h: number, w: number): string {
  const r0 = Math.min(w * 0.23, h * 0.5), rows = Math.max(1, Math.round((h - r0 * 1.2) / (r0 * 1.25)) + 1)
  const balls: { x: number; y: number; r: number; flip: number }[] = []
  for (let i = 0; i < rows; i++) {
    const t = rows > 1 ? i / (rows - 1) : 0, r = r0 * (1 - 0.12 * t), half = (w / 2) * (1 - 0.24 * t * t) - r * 0.8, n = i % 2 ? 2 : 3
    const y = -r0 * 0.75 - (h - r0 * 1.75) * t
    for (let k = 0; k < n; k++) balls.push({ x: n === 3 ? (k - 1) * half : (k - 0.5) * half * 1.25, y: y - (k === 1 && n === 3 ? r * 0.25 : 0), r, flip: k < n / 2 ? -1 : 1 })
  }
  const top = balls[balls.length - 1]
  balls.push({ x: 0, y: -h + top.r * 0.9, r: top.r, flip: 1 })
  const core = fill(`M${f1(-w * 0.36)} 0L${f1(-w * 0.28)} ${f1(-h + r0 * 1.4)}H${f1(w * 0.28)}L${f1(w * 0.36)} 0Z`, '#EDF3F8')
  const shade = `<g opacity="0.16" transform="translate(${f1(w * 0.02)} ${f1(w * 0.05)})">${balls.map(b => dot(f1(b.x), f1(b.y), f1(b.r), C.ink)).join('')}</g>`
  return shade + core + balls.map((b, i) => curl(b.x, b.y, b.r, b.flip, i % 3 === 1 ? '#F1F6FA' : P.paper)).join('')
}
/** Three rolls over each ear and a flat top, like a judge's. Centred on the top of a head of half-width `r`. */
export function sideCurls(r: number): string {
  const c: [number, number, number][] = [[0, -0.12, 0.42], [0.55, 0.06, 0.4], [1.14, 0.5, 0.42], [1.24, 1.12, 0.38], [1.12, 1.66, 0.34]]
  const all = c.flatMap(([x, y, q]) => (x ? [[-x, y, q], [x, y, q]] : [[x, y, q]]))
  return `<g opacity="0.16" transform="translate(2 5)">${all.map(([x, y, q]) => dot(f1(x * r), f1(y * r), f1(q * r), C.ink)).join('')}</g>` + all.map(([x, y, q]) => curl(x * r, y * r, q * r, x < 0 ? -1 : 1)).join('')
}

/** A ribbon of loo paper along path data, with its perforation. */
export const ribbon = (d: string, w: number, cls = ''): string =>
  `<g ${cls && `class="${cls}"`} fill="none" stroke-linejoin="round"><path d="${d}" stroke="${C.ink}" stroke-width="${w}" stroke-linecap="square" opacity=".16" transform="translate(2 5)"/>` +
  `<path d="${d}" stroke="${P.paper}" stroke-width="${w}" stroke-linecap="square"/><path d="${d}" stroke="${P.crease}" stroke-width="${f1(w * 0.86)}" stroke-dasharray="2.500 ${f1(w * 1.15)}"/></g>`

/** Somebody the paper went past: a turban round heads whose foreheads are at `pts`, and a tail down to the floor. */
export function turban(pts: Pts, r: number, floor: number): string {
  const [x0, y0] = pts[0], [x1, y1] = pts[pts.length - 1], w = r * 0.62
  const band = (dy: number) => smooth([[x0 - r * 1.05, y0 + dy + r * 0.3], ...pts.map(([x, y]) => [x, y + dy - r * 0.12] as const), [x1 + r * 1.05, y1 + dy + r * 0.3]], false)
  return ribbon(`M${f1(x1 + r * 0.95)} ${f1(y1 + r * 0.2)}Q${f1(x1 + r * 1.8)} ${f1(y1 + r * 1.4)} ${f1(x1 + r * 1.35)} ${f1((y1 + floor) / 2)}T${f1(x1 + r * 1.9)} ${floor - 12}`, w) + ribbon(band(r * 0.1), w) + ribbon(band(-r * 0.32), w)
}

export const ROLL_CORE = 22
/** How big the roll is with so many lengths left. */
export const rollRadius = (left: number): number => 30 + 5.5 * left
/** The paper of the roll, end-on, drawn for radius 60. */
export function rollPaper(): string {
  const pts: [number, number][] = []
  for (let a = 0; a <= Math.PI * 5.4; a += 0.4) { const r = 24 + (a / (Math.PI * 5.4)) * 31; pts.push([Math.cos(a) * r, Math.sin(a) * r]) }
  return `<circle r="60" fill="${P.paper}"/><circle r="57.800" fill="none" stroke="#CFDBE7" stroke-width="4.400"/>` + line(smooth(pts, false), '#D3DFEA', 3.2)
}
/** The cardboard tube, end-on. The hole is the roll's mouth. */
export const rollCore = (): string => `<circle r="${ROLL_CORE}" fill="${P.card}"/><path d="M-15 -16A${ROLL_CORE} ${ROLL_CORE} 0 0 1 12 -18" fill="none" stroke="#DDB98D" stroke-width="4" stroke-linecap="round"/>`
export type RollMood = 'smile' | 'joy' | 'wow' | 'squint'
/** Hole and tongue; the eyes and cheeks sit on the paper above it. `r` is the roll's radius. */
export function rollFace(mood: RollMood, r: number): string {
  const wide = r > 36, y = wide ? -(ROLL_CORE + r) / 2 - 1 : -r + 5, k = Math.min(1.25, Math.max(0.62, (r - ROLL_CORE) / 34)), g = wide ? r * 0.31 : 11
  const eye = (s: number) => {
    const x = s * g
    if (mood === 'joy') return line(`M${f1(x - 8 * k)} ${f1(y + 3 * k)}Q${f1(x)} ${f1(y - 9 * k)} ${f1(x + 8 * k)} ${f1(y + 3 * k)}`, C.ink, f1(4.6 * k))
    if (mood === 'squint') return line(`M${f1(x - s * -7 * k)} ${f1(y - 6 * k)}L${f1(x - s * 5 * k)} ${f1(y)}L${f1(x - s * -7 * k)} ${f1(y + 6 * k)}`, C.ink, f1(4.4 * k))
    const q = (mood === 'wow' ? 8.6 : 6.8) * k
    return dot(f1(x), f1(y), f1(q), C.ink) + dot(f1(x + q * 0.32), f1(y - q * 0.36), f1(q * 0.34), '#fff')
  }
  const mouth = mood === 'squint' ? oval(0, 0, 15, 6, P.hole) : mood === 'wow' ? dot(0, 0, 15.5, P.hole) : fill('M-14.500 -4Q0 -11 14.500 -4Q15 14 0 14.500Q-15 14 -14.500 -4Z', P.hole) + oval(0, 10.5, 8, 4, '#E9707F')
  const cheeks = wide ? [-1, 1].map(s => oval(f1(s * (ROLL_CORE + (r - ROLL_CORE) * 0.48)), -4, f1(8.5 * k), f1(6 * k), C.pink, 'opacity=".75"')).join('') : ''
  return cheeks + mouth + `<g class="eyes ${mood === 'smile' || mood === 'wow' ? 'blink' : ''}">${eye(-1)}${eye(1)}</g>`
}

// ------------------------------------------------------------------ what the occupied cabins lend

const simit = cut.path('M0 -13C34 -13 52 -6 52 6C52 18 30 24 0 24C-30 24 -52 18 -52 6C-52 -6 -34 -13 0 -13ZM0 0C-20 0 -30 3 -30 6C-30 9 -20 12 0 12C20 12 30 9 30 6C30 3 20 0 0 0Z', '#D98A2B', { sh: 4, attrs: 'fill-rule="evenodd"' }) +
  [[-40, 12], [-24, 18], [-6, 18], [12, 18], [30, 15], [42, 6], [-44, 2], [-26, -6], [0, -7], [26, -6]].map(([x, y], i) => oval(x, y, 4, 2.4, '#FFEFC2', `transform="rotate(${i * 40} ${x} ${y})"`)).join('')
const goggles = line('M-50 0H50', '#7B4A2E', 11) + [-22, 22].map(x => dot(x, 0, 21, '#8E5A36') + dot(x, 0, 14.5, '#BFEAF2') + line(`M${x - 7} 3L${x + 3} -8`, '#fff', 4)).join('')
const beard = [[-26, 2, 15], [26, 2, 15], [-14, 15, 17], [14, 15, 17], [0, 24, 17]].map(([x, y, r]) => dot(x, y, r, '#E4F4FB') + dot(x - 3, y - 4, r * 0.62, '#fff')).join('') + dot(20, 26, 7, '#BFE3FF') + dot(18, 24, 2.4, '#fff')
const ringShape = 'M0 -46A46 46 0 1 1 0 46A46 46 0 1 1 0 -46ZM0 -25A25 25 0 1 0 0 25A25 25 0 1 0 0 -25Z'
const lifeRing = cut.path(ringShape, '#fff', { sh: 4 }) + [45, 135, 225, 315].map(a => `<path d="M-13 -44.200A46 46 0 0 1 13 -44.200L7 -24A25 25 0 0 0 -7 -24Z" fill="${C.tomato}" transform="rotate(${a})"/>`).join('')
const bow = cut.path('M0 0L-34 -20Q-42 0 -34 20ZM0 0L34 -20Q42 0 34 20Z', '#8A49C6', { sh: 4 }) + bar(-9, -11, 18, 22, 8, '#6A35A0') + [-24, 24].map(x => dot(x, 0, 4, '#D9BCF2')).join('')

/** Lent things: how they look and where they sit on the roll (radius `r`). The captain wears them too. */
export const PROP: Record<Exclude<Theme, 'cay'>, { art: string; onRoll: (r: number) => string }> = {
  salon: { art: simit, onRoll: r => at(0, -r - 3, simit, 'rotate(-7) scale(.86)') },
  makine: { art: goggles, onRoll: r => at(0, r > 36 ? -(ROLL_CORE + r) / 2 - 1 : -r + 5, goggles, `scale(${f1(Math.max(0.5, r / 62))})`) },
  hamam: { art: beard, onRoll: r => at(0, 20, beard, `scale(${f1(Math.max(0.6, r / 66))})`) },
  depo: { art: lifeRing, onRoll: () => at(0, 0, lifeRing, 'scale(.88)') },
  koro: { art: bow, onRoll: r => at(0, Math.max(26, r * 0.74), bow, 'scale(.9)') },
}

/** A child's green handprint, the third gag of the occupied cabin. */
export const foamHand = (): string => at(0, 0, print('depo', 54), 'rotate(14)').replace(/#2FA35A/g, '#BFE3FF')
