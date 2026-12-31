import { cut, darken, lighten, type GameMeta } from '../../kit'
import { INK, P } from './palette'
import { cast, circle, line, oval, path, svg, type Shape } from './shapes'

/** A line rubbed into the fog: dark lip, bright glass, a gleam. */
const drawn = (d: string, w: number): Shape[] => [line(d, INK, w + 7, { alpha: 0.16, dx: 2, dy: 5 }), line(d, '#FFF6D2', w + 8), line(d, P.taxi, w), line(d, '#FFE27A', w * 0.34, { dx: -w * 0.13, dy: -w * 0.16 })]
/** Glasses for eyes `gap` to both sides of x, and half a curly moustache. */
const round = (x: number, y: number, r: number): string => `M${x - r} ${y}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0`
const curl = (x: number, y: number, s: number, side: number): string => { const p = (a: number, b: number) => `${x + a * s * side} ${y + b * s}`; return `M${p(0, 0)}C${p(14, 32)} ${p(62, 40)} ${p(80, 10)}C${p(94, -18)} ${p(60, -36)} ${p(50, -12)}C${p(46, 0)} ${p(56, 6)} ${p(62, 0)}` }

const FACE = '#F3D7BF', tip = { x: 213, y: 205 }
const icon = `<rect width="300" height="300" fill="${P.fog}"/>` + svg([
  oval(40, 40, 120, 60, lighten(P.fog, 0.16)), oval(286, 96, 110, 52, lighten(P.fog, 0.12)), oval(30, 262, 100, 54, darken(P.fog, 0.08)),
  ...[-1, 1].flatMap(s => [...cast(oval(150 + s * 130, 146, 26, 34, darken(FACE, 0.08)), 5)]),
  ...cast(oval(150, 146, 132, 140, FACE), 9), oval(112, 34, 44, 16, '#FFFFFF', { alpha: 0.5 }),
  line('M146 12C132 -18 170 -24 166 -2', '#6B4A3A', 8),
  oval(48, 186, 26, 18, '#FF9FA8', { alpha: 0.8 }), oval(252, 170, 24, 17, '#FF9FA8', { alpha: 0.8 }),
  line('M62 62Q92 38 122 56', '#6B4A3A', 15), line('M178 52Q208 34 238 58', '#6B4A3A', 15),
  ...[92, 208].flatMap(x => [circle(x, 116, 36, '#FFFFFF'), circle(x + 9, 125, 19, INK), circle(x + 16, 117, 7, '#FFFFFF')]),
  path('M120 226Q150 242 180 226Q176 262 150 262Q124 262 120 226Z', '#8C2F45'), oval(150, 254, 15, 7, '#FF8FA3'),
  ...drawn(`${round(92, 116, 47)}M140 112Q150 104 160 112M45 112L22 100M255 112L278 100`, 17),
  ...drawn(round(208, 116, 47), 17),
  ...drawn(`${curl(150, 190, 1, -1)}`, 17), ...drawn(`${curl(150, 190, 1, 1)}`, 17),
  ...cast(oval(150, 160, 34, 27, '#F2835F'), 5), oval(140, 150, 11, 6, '#FFFFFF', { alpha: 0.55 }),
  // The chubby finger that is just finishing the last curl.
  ...cast(path(`M${tip.x - 8} ${tip.y - 14}C${tip.x + 18} ${tip.y - 34} ${tip.x + 46} ${tip.y - 14} ${tip.x + 60} ${tip.y + 10}L330 300L262 340L${tip.x - 2} ${tip.y + 42}C${tip.x - 24} ${tip.y + 16} ${tip.x - 26} ${tip.y} ${tip.x - 8} ${tip.y - 14}Z`, P.skin2), 9),
  path(`M${tip.x + 14} ${tip.y - 12}C${tip.x + 32} ${tip.y - 18} ${tip.x + 48} ${tip.y + 2} ${tip.x + 52} ${tip.y + 14}C${tip.x + 40} ${tip.y + 26} ${tip.x + 22} ${tip.y + 14} ${tip.x + 14} ${tip.y - 12}Z`, '#FFE3CF'),
])

const sticker = `<g transform="translate(100 108)">${cut.circle(0, 0, 78, '#3DAA6D', { sh: 6 })}` + svg([
  ...[-1, 1].flatMap(s => [line(`M${s * 20} -69Q${s * 48} 0 ${s * 20} 69`, '#23784E', 13), line(`M${s * 50} -52Q${s * 78} 0 ${s * 50} 52`, '#23784E', 12)]),
  oval(-30, -58, 18, 7, '#FFFFFF', { alpha: 0.35 }),
  line('M0 -76C-4 -96 18 -102 20 -88', '#7A9A3C', 8), ...cast(path('M-2 -80C-22 -104 -48 -98 -56 -84C-40 -72 -18 -70 -2 -80Z', '#58B947'), 3),
  ...drawn(`${round(-31, -14, 24)}M-8 -16Q0 -22 8 -16M-55 -16L-70 -24M55 -16L70 -24`, 10), ...drawn(round(31, -14, 24), 10),
  ...drawn(curl(0, 28, 0.62, -1), 10), ...drawn(curl(0, 28, 0.62, 1), 10),
]) + '</g>'

const meta: GameMeta = {
  id: 'hohla-ciz', title: 'Hohla Çiz', say: 'Hohla Çiz! Cam buğulandı, gel çizelim!',
  skill: 'Serbest çizim ve hayal gücü', color: P.fog, icon, sticker,
}
export default meta
