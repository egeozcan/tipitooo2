import { C, cut, heart } from '../../kit'
import { P, shade, tint } from './palette'
import { flat, fluff, group, line, oval, rect } from './shapes'
import type { Dish } from './saved'

/** Red and white checks for the tablecloth. */
export const CHECKS = `<pattern id="hoppala-kral-checks" width="26" height="26" patternUnits="userSpaceOnUse"><rect width="26" height="26" fill="#FFFDF7"/><path d="M0 0H13V26H0Z" fill="#F0705F" opacity=".5"/><path d="M0 0H26V13H0Z" fill="#F0705F" opacity=".5"/></pattern>`
const CHECK = 'url(#hoppala-kral-checks)'
const RED = '#EA5138', REDDARK = '#C23A28'

/** Çaydanlık: the small pot sits on the big one. Stands on 0,0, 116 high. `face` takes the place of the hearts on its belly. */
export const teapot = (face = ''): string => {
  const pot = (k: number, face = '') => cut.stroke('M-40 -40C-70 -46 -72 -10 -42 -14', C.ink, 9, { sh: 3 }) + cut.path('M38 -14C60 -20 58 -46 74 -50L64 -57C48 -54 46 -34 30 -36Z', REDDARK, { sh: 3 }) +
    cut.path('M-46 -28C-46 -50 -24 -58 0 -58C24 -58 46 -50 46 -28C46 -10 36 0 26 0H-26C-36 0 -46 -10 -46 -28Z', RED, { sh: 4 }) + flat('M46 -28C46 -50 24 -58 8 -58C26 -44 30 -18 16 0H26C36 0 46 -10 46 -28Z', REDDARK) +
    flat('M-36 -30C-36 -44 -26 -50 -16 -52C-24 -42 -28 -30 -26 -16C-32 -18 -36 -24 -36 -30Z', tint(RED, 0.3)) + (face || [[-12, -40], [4, -26], [-10, -14], [18, -42]].map(([x, y]) => flat(heart(6.5 / k), P.fluff, `transform="translate(${x} ${y})"`)).join(''))
  return pot(1, face) + group('translate(0 -56) scale(.66)', rect(-40, -6, 80, 10, shade(RED, 0.3), 5) + pot(0.66) + cut.path('M-30 -56Q0 -74 30 -56Z', RED, { sh: 2 }) + cut.circle(0, -72, 9, C.ink, { sh: 2 }))
}
const shell = '#FFF6E6'
/** Boiled egg in its cup, 92 high. */
export const egg = (): string => cut.path('M-20 0H20L14 -10H-14ZM-9 -6H9V-22H-9Z', P.goldDark, { sh: 3 }) + cut.path('M-31 -48C-31 -80 -14 -94 0 -94C14 -94 31 -80 31 -48C31 -28 16 -20 0 -20C-16 -20 -31 -28 -31 -48Z', shell, { sh: 4 }) + flat('M31 -48C31 -80 14 -94 4 -94C18 -80 22 -40 8 -20C20 -22 31 -30 31 -48Z', '#F0DDBE') + [[-14, -62], [-4, -76], [10, -68], [-18, -52]].map(([x, y]) => oval(x, y, 2.5, 2.5, '#DDBF94')).join('') +
  cut.path('M-32 -44C-32 -20 -18 -12 0 -12C18 -12 32 -20 32 -44Q22 -36 11 -44T-11 -44T-32 -44Z', '#4E9BD1', { sh: 3 }) + line('M-22 -32Q0 -24 22 -32', '#BFE0F3', 4)
/** What is left of it where it lands: runny, with a bit of shell as a hat. Lies over 0,0. */
export const splat = (): string => cut.path('M-44 2C-50 -14 -28 -24 0 -24C28 -24 52 -14 46 4C44 12 42 30 34 30C26 30 30 10 20 10C10 10 14 22 4 22C-6 22 -2 8 -12 8C-22 8 -18 40 -28 40C-38 40 -34 12 -44 2Z', '#FFFFFF', { sh: 4 }) +
  cut.path('M-25 -12C-25 -36 25 -36 25 -12C25 -4 -25 -4 -25 -12Z', C.marigold, { sh: 2 }) + oval(-9, -22, 7, 4, '#FFE39B') + group('translate(13 -27) rotate(18)', cut.path('M-19 6C-19 -20 19 -20 19 6L12 0L6 7L0 0L-6 7L-12 0Z', shell, { sh: 2 }))

const sesame = (spots: readonly (readonly [number, number, number])[]) => spots.map(([x, y, a]) => oval(x, y, 4.2, 2.3, '#FFE9B8', `transform="rotate(${a} ${x} ${y})"`)).join('')
const CRUST = '#C9772B', CRUST2 = '#A35A1C', CRUST3 = '#E39A4B'
/** Giant simit seen from the front, 120 across, centred. */
export const simit = (): string => {
  const ring = (o: number, i: number) => `M${-o} 0A${o} ${o} 0 1 1 ${o} 0A${o} ${o} 0 1 1 ${-o} 0ZM${-i} 0A${i} ${i} 0 1 0 ${i} 0A${i} ${i} 0 1 0 ${-i} 0Z`
  const at = (r: number, a: number): [number, number] => [Math.cos((a * Math.PI) / 180) * r, Math.sin((a * Math.PI) / 180) * r]
  return cut.path(ring(60, 25), CRUST, { sh: 6 }) + `<circle r="53" fill="none" stroke="${CRUST2}" stroke-width="7" stroke-dasharray="58 25" transform="rotate(20)"/>` +
    Array.from({ length: 7 }, (_, i) => { const a = i * 51.4, [x, y] = at(30, a), [u, v] = at(57, a + 30); return line(`M${x.toFixed(1)} ${y.toFixed(1)}Q${((x + u) / 2 + 4).toFixed(1)} ${((y + v) / 2).toFixed(1)} ${u.toFixed(1)} ${v.toFixed(1)}`, CRUST2, 4) }).join('') +
    `<circle r="44" fill="none" stroke="${CRUST3}" stroke-width="8" stroke-dasharray="30 48" transform="rotate(200)" stroke-linecap="round"/>` +
    sesame(Array.from({ length: 22 }, (_, i) => { const a = i * 137.5, [x, y] = at(33 + ((i * 7) % 20), a); return [x, y, a] as const }))
}
/** Simit lying round something: the near half and the far half. Centred, `r` = half its width. */
export const hoop = (r: number, near: boolean): string => {
  const s = near ? 1 : -1, d = `M${-r} 0A${r} ${r * 0.3} 0 0 ${near ? 0 : 1} ${r} 0`
  return cut.stroke(d, near ? CRUST : CRUST2, 27, { sh: near ? 6 : 0 }) + (near ? line(`M${-r} 6A${r} ${r * 0.3} 0 0 0 ${r} 6`, CRUST2, 7) + line(`M${-r * 0.8} ${r * 0.1}Q0 ${r * 0.36} ${r * 0.55} ${r * 0.18}`, CRUST3, 6) +
    sesame(Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (0.06 + i * 0.088); return [-Math.cos(a) * r, Math.sin(a) * r * 0.3 * s + (i % 3) * 5 - 6, i * 40] as const })) : '')
}
/** Tablecloth: laid on the table (top edge at 0), in the air (centred), hung over something (0,0 on top), or rolled round a king (his own coordinates). */
export const cloth = {
  laid: (): string => cut.path('M-112 -4Q0 -12 112 -4L120 46L92 62L62 46L32 62L0 46L-32 62L-62 46L-92 62L-120 46Z', P.fluff, { sh: 4 }) + flat('M-112 -4Q0 -12 112 -4L120 46L92 62L62 46L32 62L0 46L-32 62L-62 46L-92 62L-120 46Z', CHECK) + flat('M-112 -4Q0 -12 112 -4L114 8Q0 0 -114 8Z', '#FFFFFF', 'opacity=".55"'),
  air: (): string => { const d = 'M-66 -34Q-34 -58 0 -38T66 -42Q58 -10 70 30Q34 10 0 34T-70 36Q-56 2 -66 -34Z'; return cut.path(d, P.fluff, { sh: 7 }) + flat(d, CHECK) + flat('M0 -38Q34 -20 66 -42Q58 -10 70 30Q34 10 18 24Q30 -6 0 -38Z', C.ink, 'opacity=".09"') + line('M-62 -32Q-34 -54 -2 -35T62 -39', '#FFFFFF', 5) },
  hung: (): string => { const d = 'M-34 -3Q0 -13 34 -3Q50 20 62 62L40 50L26 66L8 50L-10 68L-26 50L-44 66L-62 54Q-50 20 -34 -3Z'; return cut.path(d, P.fluff, { sh: 5 }) + flat(d, CHECK) + flat('M34 -3Q50 20 62 62L40 50L26 66L18 58Q30 24 20 -7Z', C.ink, 'opacity=".09"') },
  worn: (): string => {
    const d = 'M-63 -84Q-34 -70 0 -68Q34 -70 63 -84Q84 -50 76 -6Q40 12 0 11Q-40 12 -76 -6Q-84 -50 -63 -84Z'
    // Rolled up like a dürüm: one edge runs across, the bottom is tucked in foil.
    return cut.path(d, P.fluff, { sh: 6 }) + flat(d, CHECK) + flat('M63 -84Q84 -50 76 -6Q52 6 26 10Q44 -40 34 -74Q50 -76 63 -84Z', C.ink, 'opacity=".1"') + cut.stroke('M62 -84Q34 -28 -76 -8', '#FFFFFF', 8, { sh: 4 }) +
      cut.path('M-78 -20L-58 -12L-40 -22L-20 -10L0 -21L20 -10L40 -22L58 -12L78 -20Q80 -4 72 2Q40 13 0 13Q-40 13 -72 2Q-80 -4 -78 -20Z', '#C9D3DF', { sh: 3 }) + line('M-58 -4L-50 4M-20 0L-16 8M20 0L24 8M56 -4L60 2', '#98A5B7', 3) + cut.path(fluff([-60, -84], [60, -84], 9, 9, 15), P.fluff, { sh: 2 })
  },
}
/** Art of a dish floating in the air, centred on 0,0. */
export const airborne: Record<Dish, () => string> = { teapot: () => group('translate(0 58)', teapot()), egg: () => group('translate(0 52) scale(1.12)', egg()), simit, cloth: cloth.air }

// ------------------------------------------------------------------ furniture, standing on 0,0

/** Round table on one leg, 116 high. Upside down the leg is a pole. */
export const table = (): string => cut.path('M-58 0Q-54 -16 -20 -20H20Q54 -16 58 0L38 2Q24 -6 0 -6Q-24 -6 -38 2Z', shade(P.wood, 0.2), { sh: 4 }) + cut.path('M-15 -10Q-9 -40 -17 -70Q-20 -90 -34 -102H34Q20 -90 17 -70Q9 -40 15 -10Z', P.wood, { sh: 4 }) + flat('M34 -102Q20 -90 17 -70Q9 -40 15 -10H4Q2 -40 8 -70Q10 -90 14 -102Z', shade(P.wood, 0.2)) + rect(-16, -62, 32, 9, P.gold, 4) +
  cut.rect(-112, -118, 224, 20, 9, '#B57447', { sh: 5 }) + rect(-106, -116, 212, 6, tint('#B57447', 0.3), 3)
/** Tall golden throne, 300 high, seat at −66. */
export const throne = (): string =>
  cut.path('M-60 -60V-226Q-60 -262 0 -268Q60 -262 60 -226V-60Z', P.gold, { sh: 6 }) + flat('M60 -60V-226Q60 -262 20 -267Q42 -250 42 -222V-60Z', P.goldDark) + flat('M-42 -70V-218Q-42 -244 0 -249Q42 -244 42 -218V-70Z', P.ruby) + flat('M42 -70V-218Q42 -244 12 -248Q26 -236 26 -214V-70Z', P.rubyDark) +
  [[-20, -206], [20, -206], [0, -178], [-20, -150], [20, -150]].map(([x, y]) => oval(x, y, 4.5, 4.5, P.gold)).join('') +
  cut.circle(-60, -236, 11, P.goldLight, { sh: 2 }) + cut.circle(60, -236, 11, P.goldLight, { sh: 2 }) + cut.path('M-17 -264L-21 -290L-9 -280L0 -296L9 -280L21 -290L17 -264Q0 -258 -17 -264Z', P.goldLight, { sh: 3 }) +
  cut.path('M-58 0L-52 -40H-38L-44 0ZM58 0L52 -40H38L44 0Z', P.goldDark, { sh: 4 }) + cut.rect(-66, -74, 132, 36, 9, P.gold, { sh: 5 }) + cut.path('M-60 -72Q-62 -92 -46 -92H46Q62 -92 60 -72Q0 -62 -60 -72Z', P.rubyLight, { sh: 3 }) +
  [-1, 1].map(s => cut.path(`M${s * 52} -70V-118Q${s * 52} -128 ${s * 62} -128Q${s * 78} -128 ${s * 78} -114Q${s * 78} -104 ${s * 68} -104V-70Z`, P.gold, { sh: 3 })).join('')
/** Two small glasses and a spoon that clink. */
export const plate = (): string => cut.ellipse(0, -2, 25, 6, P.fluff, { sh: 2 }) + oval(0, -3, 16, 3.5, '#DDE8EC') + cut.ellipse(-5, -9, 9, 7, '#3E6B3A', { sh: 2 }) + cut.ellipse(8, -8, 8, 6.5, '#45304F', { sh: 2 }) + oval(-8, -12, 2.5, 2, '#8FBF7F')

/** The leaf of the hall door, hinged on its right edge: 0,0 is the lower hinge, it closes to the left. */
export const leaf = (w: number, h: number): string => {
  const a = (d: number) => `M${-w + d} ${-d}V${-h + w / 2}A${w / 2 - d} ${w / 2 - d} 0 0 1 ${-d} ${-h + w / 2}V${-d}Z`
  return cut.path(a(0), P.wood, { sh: 6 }) + flat(a(0), P.wood) + flat(a(13), tint(P.wood, 0.16)) + flat(a(21), P.wood) + line(`M${-w / 2} -14V${-h + 14}`, shade(P.wood, 0.22), 5) + rect(-w, -h * 0.3, w, 9, P.goldDark) + rect(-w, -h * 0.68, w, 9, P.goldDark) + cut.circle(-w + 22, -h * 0.46, 11, P.gold, { sh: 3 }) + oval(-w + 19, -h * 0.47, 4, 3, P.goldLight)
}
/** What one sees through the open door: the way home, quiet and unlit. */
export const doorway = (w: number, h: number): string => {
  const a = (d: number) => `M${-w / 2 + d} 0V${-h + w / 2}A${w / 2 - d} ${w / 2 - d} 0 0 1 ${w / 2 - d} ${-h + w / 2}V0Z`
  return cut.path(a(-12), P.ivory, { sh: 6 }) + flat(a(-12), P.ivory) + flat(a(0), '#C9B98F') + flat(`M${-w / 2} 0V-44H${w / 2}V0Z`, '#B5A27A') + flat(`M${-w * 0.2} -44H${w * 0.2}L${w * 0.5} 0H${-w * 0.5}Z`, shade(P.ruby, 0.05), 'opacity=".75"') + cut.rect(-w * 0.17, -h * 0.72, w * 0.34, h * 0.26, 4, '#D9CBA4', { sh: 0 })
}
