import { cut, face, type FaceOpts, type Mood } from '../../kit'
import { P, shade, tint } from './palette'
import { curls, flat, fluff, group, line, oval, puffs } from './shapes'

/**
 * Kral Pofuduk in pieces. Origin of the whole king: the middle of his bottom on the carpet; he is about 150 wide and 178 high.
 * Every piece is drawn round its own joint.
 */
export const JOINT = { arm: [51, -80], leg: [34, -16], head: [0, -112], crown: [0, -40] } as const

/** Powder-blue robe with fluff, and a tummy that wants breakfast. */
export const robe = (): string =>
  cut.path('M-71 -6C-84 -46 -62 -101 0 -103C62 -101 84 -46 71 -6Q40 7 0 7Q-40 7 -71 -6Z', P.robe) +
  flat('M71 -6C84 -46 62 -101 12 -103C48 -84 62 -40 46 3Q60 0 71 -6Z', P.robeDark) +
  flat('M-60 -24C-64 -56 -48 -82 -26 -90C-42 -70 -48 -46 -44 -20Z', P.robeLight) +
  [[-52, -40], [-31, -60], [-34, -22], [33, -64], [54, -46], [37, -24]].map(([x, y]) => flat(`M${x} ${y - 7}l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z`, P.goldLight)).join('') +
  cut.path(fluff([0, -92], [0, -10], 6, 13), P.fluff, { sh: 3 }) +
  cut.path(fluff([-68, -4], [68, -4], 10, 11.5, 7), P.fluff, { sh: 3 }) +
  [-66, -40].map(y => oval(0, y, 5, 5, P.gold)).join('')

/** Hangs down from the shoulder; turn it to raise it. */
export const arm = (side: 1 | -1): string =>
  cut.stroke('M0 0L0 24', P.robe, 34, { sh: 4 }) + line(`M${side * 9} -4V22`, side > 0 ? P.robeDark : P.robeLight, 9) +
  cut.circle(0, 49, 13.5, P.skin, { sh: 3 }) + line(`M${-side * 9} 45q${-side * 7} 2 ${-side * 5} 9`, P.skin, 8) +
  cut.path(fluff([-14, 34], [14, 34], 4, 9), P.fluff, { sh: 2 })

/** Short pyjama leg, hangs down from the hip. */
export const leg = (): string => cut.stroke('M0 0V24', P.robeDark, 24, { sh: 3 })

/** The sole of a foot that stretches up from the ankle, in a sock. He owns no two alike. */
export const sock = (side: 1 | -1): string => {
  const sole = 'M-13 4C-20 -14 -23 -36 -8 -45C2 -51 20 -46 21 -30C21 -18 15 -6 13 5Q0 13 -13 4Z', d = side < 0 ? sole : sole.replace(/(-?\d+) (-?\d+)/g, (_, x, y) => `${-x} ${y}`)
  return side < 0
    ? cut.path(d, P.ivory, { sh: 4 }) + [[-13, 12, -7], [-15, 15, -20], [-12, 16, -33]].map(([a, b, y]) => line(`M${a + 2} ${y}Q${(a + b) / 2} ${y + 5} ${b - 2} ${y - 1}`, '#E0483F', 7)).join('')
    // The hole is where the big toe likes it.
    : cut.path(d, '#F2A93B', { sh: 4 }) + oval(8, -38, 11, 10, shade('#F2A93B', 0.3)) + oval(9, -41, 9, 10, P.skin) + oval(10, -45, 5, 4, tint(P.skin, 0.5)) + [[-9, -30], [3, -17], [-7, -8]].map(([x, y]) => oval(x, y, 4, 4, '#2F7F79')).join('')
}

/** Head with the curly beard, without the face. Joint: the middle of the head. */
export const head = (): string =>
  cut.path(curls(0, 4, 42, 38, -12, 192, 11, 15), P.beard, { sh: 5 }) +
  cut.circle(-43, -4, 10, P.skin, { sh: 3 }) + cut.circle(43, -4, 10, P.skin, { sh: 3 }) +
  cut.path('M-42 -2C-44 -34 -24 -47 0 -47C24 -47 44 -34 42 -2C42 22 22 34 0 34C-22 34 -42 22 -42 -2Z', P.skin, { sh: 0 }) +
  flat('M42 -2C44 -34 24 -47 8 -47C30 -36 36 -8 24 28C36 22 42 12 42 -2Z', P.skinDark, 'opacity=".45"') +
  flat(curls(0, 6, 37, 33, 8, 172, 9, 11.5), P.beard) + flat(curls(0, 8, 37, 31, 30, 120, 4, 5), P.beardLight) +
  // Three hairs for the days without a crown.
  line('M-7 -45q-9 -11 -1 -17q7 -4 8 3M5 -46q-2 -12 8 -14q8 0 5 7', P.beard, 4.5)
export const kingFace = (mood: Mood, o: FaceOpts = {}): string =>
  group('translate(0 -4)', face(mood, 0.95, { gap: 20, cheeks: '#FF8C8C', ...o })) + cut.ellipse(0, -8, 7, 5.5, '#F0A07C', { sh: 1.5 })

/** The crown sits on a spring of its own. `stretch` 1 = at rest. Origin: top of the head. */
export const coil = (): string => line('M-13 0Q0 5 13 -3M13 -3Q0 2 -13 -7M-13 -7Q0 -2 13 -10M13 -10Q0 -5 -13 -14', P.goldDark, 4)
/** Origin: middle of the lower edge. */
export const crown = (): string =>
  oval(0, -33, 27, 7, P.goldDark) +
  cut.path('M-31 0L-38 -33Q-38 -38 -33 -36L-20 -22L-3 -43Q0 -46 3 -43L20 -22L33 -36Q38 -38 38 -33L31 0Q0 9 -31 0Z', P.gold, { sh: 4 }) +
  flat('M31 0L38 -33Q38 -38 33 -36L23 -25Q24 -8 17 4Q25 3 31 0Z', P.goldDark) + flat('M-27 -3L-31 -24L-21 -13Q-20 -7 -18 0Z', P.goldLight) +
  flat('M-31 0L-32.500 -8Q0 2 32.500 -8L31 0Q0 9 -31 0Z', P.ruby) +
  [[-36, -38], [0, -48], [36, -38]].map(([x, y]) => cut.circle(x, y, 7, P.ruby, { sh: 2 }) + oval(x - 2, y - 2.5, 2.4, 2, '#F38A97')).join('') +
  cut.ellipse(0, -18, 7, 9, '#56B7C9', { sh: 0 }) + oval(-2, -21, 2.3, 3, '#D9F6FA')

/** A crown that moves by itself must be easy to spot: the loose one on the carpet stands on its spring. */
export const looseCrown = (): string => group('translate(0 2)', coil()) + group('translate(0 -14)', crown())
export const sparkles = (r: number): string => puffs([[0, -r, 4], [r * 0.9, -r * 0.3, 3], [-r * 0.9, -r * 0.3, 3]])
