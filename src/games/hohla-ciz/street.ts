import { blob, C, darken, lighten, mix, roundPoly, star } from '../../kit'
import { INK, P } from './palette'
import { cast, circle, line, oval, paint, path, rect, ring, sheet, type Shape } from './shapes'

/** The city outside: loops 1600 units long and 560 high, of few and very bright shapes, because lines show only bits of them. */
export type District = 'market' | 'fire' | 'harbour' | 'tunnel'
export const DISTRICTS: readonly District[] = ['market', 'fire', 'harbour']
export const LOOP = 1600
const GLOW = '#FFE79A'

const window4 = (x: number, y: number, w: number, h: number, lit: string, bar: string): Shape[] => [
  rect(x - 9, y - 9, w + 18, h + 18, 12, bar), rect(x, y, w, h, 7, lit),
  rect(x + w / 2 - 4, y, 8, h, 0, bar), rect(x, y + h * 0.42, w, 8, 0, bar),
]
/** A striped awning with a scalloped edge. */
const awning = (x: number, y: number, w: number, a: string, b: string): Shape[] => {
  const n = Math.round(w / 52), s = w / n
  return [path(`M${x + 14} ${y}H${x + w - 14}L${x + w} ${y + 74}H${x}Z`, INK, { alpha: 0.2, dx: 3, dy: 20 }), ...Array.from({ length: n }, (_, i) =>
    path(`M${x + 14 + (i * (w - 28)) / n} ${y}H${x + 14 + ((i + 1) * (w - 28)) / n}L${x + (i + 1) * s} ${y + 72}a${s / 2} ${s / 2} 0 0 1 ${-s} 0Z`, i % 2 ? b : a))]
}
const crate = (x: number, y: number, w: number, fruit: string, r: number): Shape[] => {
  const n = Math.floor(w / (r * 1.7)), out: Shape[] = []
  for (const row of [1, 0]) for (let i = 0; i < n - row; i++) {
    const cx = x + r + i * r * 1.72 + row * r * 0.86, cy = y - r * 0.5 - row * r * 1.35
    out.push(circle(cx, cy, r, row ? darken(fruit, 0.1) : fruit), oval(cx - r * 0.3, cy - r * 0.35, r * 0.28, r * 0.2, lighten(fruit, 0.5)))
  }
  return [...out, ...cast(rect(x - 8, y, w + 12, 62, 8, '#B9713F')), rect(x - 8, y + 26, w + 12, 8, 0, '#8F5230')]
}
const lamp = (x: number, y: number, bulb = GLOW): Shape[] => [
  circle(x, y, 74, bulb, { alpha: 0.28 }), rect(x - 7, y, 14, 480 - y, 6, '#4B4F8F'), circle(x, y, 42, bulb), circle(x - 10, y - 12, 14, '#FFFFFF', { alpha: 0.8 }),
]
/** Wet tarmac that mirrors the lights above it. */
const road = (lights: readonly string[]): Shape[] => [
  rect(0, 466, LOOP, 26, 0, '#C9B7E8'), rect(0, 490, LOOP, 70, 0, '#454A92'),
  ...lights.flatMap((c, i) => [oval((i + 0.5) * (LOOP / lights.length), 520, 84, 12, c, { alpha: 0.75 }), oval((i + 0.62) * (LOOP / lights.length), 543, 56, 7, c, { alpha: 0.55 })]),
]
const sky = (c: string): Shape => rect(0, 0, LOOP, 560, 0, c)
const twinkle = (list: readonly (readonly [number, number, number])[], c = '#FFF6D6'): Shape[] => list.map(([x, y, r]) => circle(x, y, r, c))

const market = (): Shape[] => [
  sky('#3B3F93'), ...twinkle([[330, 40, 6], [372, 96, 4], [748, 60, 6], [1110, 44, 5], [1590, 80, 5], [1090, 120, 4]]),
  // Tomato house, oranges.
  ...cast(rect(-10, 30, 318, 450, 14, '#FF7A5C')), rect(-10, 30, 318, 30, 10, '#D9503B'),
  ...window4(38, 100, 82, 110, GLOW, '#FFF3DC'), ...window4(184, 100, 82, 110, '#8FE3E8', '#FFF3DC'),
  ...awning(-14, 256, 326, '#F2453D', '#FFF3DC'), ...crate(16, 404, 268, '#FF9A2E', 26),
  ...lamp(366, 190),
  // Turquoise house, watermelons.
  ...cast(rect(428, -10, 320, 490, 14, '#28BDB8')), rect(428, 210, 320, 16, 0, '#178C92'),
  circle(588, 116, 72, '#FFF3DC'), circle(588, 116, 58, GLOW), rect(583, 58, 10, 116, 0, '#FFF3DC'), rect(530, 111, 116, 10, 0, '#FFF3DC'),
  ...awning(424, 252, 328, '#FFC21A', '#FFF3DC'),
  ...[480, 590, 700].flatMap(x => [...cast(circle(x - 4, 412, 50, '#3DAA6D')), ...[-26, 0, 26].map(o => line(`M${x - 4 + o * 0.5} 366Q${x - 4 + o * 1.7} 412 ${x - 4 + o * 0.5} 458`, '#1F7A4C', 9))]),
  // Pink house with washing on the line.
  ...cast(path('M800 480V96L960 -6L1120 96V480Z', '#FF8FB1')), circle(960, 88, 34, GLOW),
  ...window4(846, 160, 76, 96, '#FFD24A', '#FFFFFF'), ...window4(998, 160, 76, 96, '#FFD24A', '#FFFFFF'),
  line('M812 292Q960 326 1108 292', '#FFFFFF', 7),
  path(roundPoly([[836, 300], [908, 308], [924, 340], [902, 346], [900, 392], [844, 392], [842, 344], [820, 336]], 8), '#6CCBEE'),
  path(roundPoly([[942, 312], [1000, 312], [996, 396], [976, 396], [971, 344], [966, 396], [946, 396]], 6), '#7A4FBF'),
  path(roundPoly([[1024, 308], [1094, 298], [1098, 388], [1030, 392]], 10), '#A5D64C'),
  rect(890, 408, 140, 72, 10, '#C4513A'),
  ...lamp(1168, 150, '#FFB35C'),
  // Violet simit bakery.
  ...cast(rect(1226, 14, 330, 466, 18, '#9A6BE0')), rect(1226, 14, 330, 26, 12, '#6E44B8'),
  circle(1391, 134, 88, '#FFF3DC'), ring(1391, 134, 54, '#C9762E', 34), ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => circle(1391 + Math.cos(i * 0.785) * 54, 134 + Math.sin(i * 0.785) * 54, 6, '#FFF0C2')),
  ...awning(1220, 254, 342, '#17A7A5', '#FFF3DC'), rect(1262, 344, 122, 126, 12, GLOW), rect(1414, 344, 108, 136, 12, '#F2553D'), circle(1500, 414, 8, GLOW),
  ...road(['#FF9A2E', '#FFE79A', '#8FE3E8', '#FF8FB1', '#FFB35C', '#C3A6F0']),
]

const fire = (): Shape[] => [
  sky('#27508F'), ...twinkle([[40, 60, 6], [760, 40, 6], [1210, 70, 6], [1180, 130, 4], [1580, 50, 5]]),
  // The station.
  ...cast(rect(50, 40, 660, 440, 16, '#FFF0D2')), rect(50, 40, 660, 60, 14, '#F2453D'), circle(380, 70, 46, '#FFC21A'), path(star(30, 5, 0.5), '#F2453D', { dx: 380, dy: 70 }),
  ...[84, 294, 504].flatMap(x => [rect(x, 178, 176, 302, 24, '#D9382B'), rect(x + 14, 200, 148, 72, 10, '#8FE3E8'), ...[290, 344, 398].map(y => rect(x + 14, y, 148, 38, 8, '#F2553D'))]),
  ...[172, 382, 592].map(x => circle(x, 146, 20, '#FFE066')),
  // The ladder nobody has put away.
  line('M606 480L812 24', '#FFC21A', 20), line('M686 492L884 48', '#FFC21A', 20), ...[0, 1, 2, 3, 4, 5, 6].map(i => line(`M${628 + i * 27} ${432 - i * 60}l74 14`, '#FFE58A', 13)),
  // Blue tower with an orange clock.
  ...cast(path('M880 480V70L980 -30L1080 70V480Z', '#4AA8F0')), circle(980, 128, 62, '#FFF3DC'), circle(980, 128, 48, '#FF9A2E'), line('M980 96V128L1004 142', INK, 10),
  ...window4(920, 236, 120, 84, GLOW, '#FFF3DC'), rect(926, 366, 108, 114, 50, '#23306F'), rect(940, 380, 80, 100, 38, '#FFD24A'),
  // A tree and a hydrant.
  rect(1150, 300, 34, 180, 10, '#8A5236'), ...cast(path(blob(116, 124, 8, 0.035, 2), '#5CC46A', { dx: 1167, dy: 216 })), path(blob(58, 54, 6, 0.05, 5), '#A5E06A', { dx: 1138, dy: 176 }),
  ...cast(path(roundPoly([[1284, 480], [1284, 366], [1306, 336], [1354, 336], [1376, 366], [1376, 480]], 14), '#FFC21A')), circle(1330, 400, 28, '#F2453D'), circle(1330, 400, 13, '#FFF3DC'), rect(1262, 356, 136, 20, 10, '#E09A0E'),
  // Green house, half round the corner.
  ...cast(rect(1424, 60, 190, 420, 14, '#7BC74D')), ...window4(1462, 116, 100, 120, '#FFD24A', '#FFF3DC'), rect(1462, 300, 104, 180, 14, '#F06A9B'), circle(1546, 396, 8, GLOW),
  ...road(['#FF7A5C', '#FFE79A', '#FFC21A', '#8FD0FF', '#A5E06A', '#FFC21A']),
]

const wheel = (x: number, y: number, r: number, rot = 0): Shape[] => {
  const at = (i: number, k: number) => { const a = (i / 8) * Math.PI * 2 + rot; return [x + Math.cos(a) * k, y + Math.sin(a) * k] as const }
  return [
    path(`M${x - 14} ${y}L${x - 96} 470H${x - 66}L${x} ${y + 60}L${x + 66} 470H${x + 96}L${x + 14} ${y}Z`, '#FFFFFF'),
    ...[0, 1, 2, 3].map(i => line(`M${at(i, r).join(' ')}L${at(i + 4, r).join(' ')}`, '#FFB3D1', 9)),
    ring(x, y, r, '#FF5C9E', 20), circle(x, y, 28, '#FFE066'),
    ...['#FFC21A', '#35E0D0', '#F2553D', '#A5D64C', '#8C5CFF', '#FFC21A', '#35E0D0', '#F2553D'].flatMap((c, i) => { const [cx, cy] = at(i, r); return [circle(cx, cy + 10, 30, c), rect(cx - 30, cy - 4, 60, 12, 6, '#FFFFFF')] }),
  ]
}
const ferry = (x: number, y: number): Shape[] => [
  ...cast(path(`M${x - 196} ${y}H${x + 206}Q${x + 190} ${y + 74} ${x + 140} ${y + 78}H${x - 150}Q${x - 186} ${y + 66} ${x - 196} ${y}Z`, '#FFFFFF')), rect(x - 190, y + 30, 384, 14, 0, '#F2553D'),
  rect(x - 150, y - 62, 300, 66, 14, '#FFFFFF'), ...[0, 1, 2, 3, 4, 5].map(i => circle(x - 118 + i * 47, y - 28, 16, '#FFC21A')),
  rect(x - 96, y - 112, 172, 54, 12, '#FFF3DC'), ...[0, 1, 2].map(i => rect(x - 78 + i * 50, y - 98, 34, 26, 6, '#8FE3E8')),
  rect(x - 26, y - 184, 52, 76, 8, '#FFC21A'), rect(x - 26, y - 168, 52, 22, 0, INK),
]
const waves = (y: number, c: string): Shape => path(`M0 560V${y}${Array.from({ length: 16 }, (_, i) => `q25 -22 50 0t50 0`).join('')}V560Z`, c)
const harbour = (): Shape[] => [
  sky('#6A3FA8'), rect(0, 180, LOOP, 180, 0, '#C2519E'), rect(0, 270, LOOP, 80, 0, '#FF8A70'),
  circle(690, 170, 92, '#FFE9A8'), ...twinkle([[60, 50, 6], [470, 40, 5], [560, 100, 4], [860, 60, 6], [1330, 40, 6], [1560, 110, 5]]),
  ...cast(path('M860 350C940 210 1040 220 1110 270C1190 200 1330 230 1420 350Z', '#4A3A9C')),
  ...[[930, 292, '#FF8FB1'], [990, 262, '#FFE066'], [1056, 278, '#6CCBEE'], [1124, 288, '#FFB52E'], [1190, 262, '#A5D64C'], [1262, 270, '#FF7A5C'], [1330, 300, '#FFE066']].flatMap(([x, y, c]) => [rect(x as number, y as number, 54, 74, 6, c as string), path(`M${(x as number) - 6} ${y}L${(x as number) + 27} ${(y as number) - 32}L${(x as number) + 60} ${y}Z`, '#D9382B'), rect((x as number) + 16, (y as number) + 20, 22, 26, 4, '#FFFBE6')]),
  ...wheel(260, 210, 172), waves(350, '#17A7A5'),
  // The lighthouse at the end of the quay.
  path('M1452 420L1474 110H1546L1568 420Z', '#FFFFFF'), path('M1467 210H1553L1558 270H1462Z', '#F2453D'), path('M1456 350H1564L1568 410H1452Z', '#F2453D'), rect(1464, 66, 92, 48, 12, GLOW), path('M1458 70L1510 22L1562 70Z', '#F2453D'),
  waves(404, '#1FBDB5'), ...ferry(1010, 414), ...ferry(330, 440).map(s => ({ ...s })), waves(478, '#128B95'), waves(524, '#0F6F86'),
  ...[[120, 505], [620, 440], [740, 512], [1290, 440], [1380, 516], [860, 540]].map(([x, y]) => line(`M${x} ${y}q22 -14 44 0t44 0`, '#A9F0E4', 9)),
]

/** Neon arches rushing past: two every second. */
const tunnel = (): Shape[] => [
  sky('#17173F'), rect(0, 470, LOOP, 90, 0, '#0E0E2C'),
  ...Array.from({ length: 8 }, (_, i) => i * 200).flatMap((x, i) => {
    const c = P.neon[i % 4], arch = (o: number) => `M${x + o} -30Q${x + o + 62} 280 ${x + o} 590`
    return [line(arch(40), mix(c, '#17173F', 0.55), 128), line(arch(40), c, 78), line(arch(40), lighten(c, 0.62), 16), line(arch(130), '#2A2A6B', 14)]
  }),
]
const SCENES: Record<District, () => Shape[]> = { market, fire, harbour, tunnel }
export const SPEED: Record<District, number> = { market: 90, fire: 90, harbour: 90, tunnel: 400 }

/** The last stop: dark on purpose, so that the rockets are the brightest thing in the world. */
export const bay = (): Shape[] => [
  rect(0, 0, 720, 560, 0, '#222C6E'), rect(0, 210, 720, 160, 0, '#33388A'),
  ...twinkle([[60, 60, 5], [150, 130, 4], [250, 50, 6], [350, 110, 4], [470, 56, 5], [560, 130, 4], [660, 70, 6], [410, 180, 4], [96, 196, 4]]),
  path('M250 396C330 300 420 306 480 344C560 280 660 300 740 390V430H250Z', '#1B2160'),
  ...[[300, 360], [352, 336], [404, 346], [450, 362], [520, 340], [570, 322], [622, 336], [676, 352]].flatMap(([x, y], i) => [rect(x, y, 34, 60, 5, '#2B3280'), rect(x + 9, y + 12, 16, 18, 3, i % 3 ? '#FFD86B' : '#FF9FC4')]),
  ...wheel(134, 260, 104).map(s => ({ ...s, fill: s.fill && mix(s.fill, '#222C6E', 0.35), stroke: s.stroke && mix(s.stroke, '#222C6E', 0.3) })),
  rect(0, 410, 720, 150, 0, '#17557F'), ...[430, 470, 512].map((y, i) => line(`M${40 + i * 60} ${y}q22 -12 44 0t44 0M${380 - i * 40} ${y + 14}q22 -12 44 0t44 0M${590 - i * 20} ${y - 6}q22 -12 44 0`, '#2E7FA6', 8)),
]

// ------------------------------------------------------------------------------------ vehicles
export type Car = 'taxi' | 'fire' | 'dolmus'
export const CARS: readonly Car[] = ['taxi', 'fire', 'dolmus']
const rider = (x: number, y: number, skin: string, cap: string): Shape[] => [
  circle(x, y, 27, skin), path(`M${x - 28} ${y - 6}q28 -40 56 0Z`, cap), circle(x + 3, y + 1, 4, INK), circle(x + 17, y + 1, 4, INK), line(`M${x + 4} ${y + 11}q6 6 12 0`, INK, 4),
]
const tyre = (x: number): Shape[] => [circle(x, 292, 50, '#23214F'), circle(x, 292, 24, '#C9D5DE'), circle(x, 292, 9, '#23214F')]
/** 620 × 330, wheels on y = 340. */
export const car = (kind: Car): Shape[] => {
  if (kind === 'taxi') return [
    ...cast(path('M18 250C10 176 40 160 110 146L176 58Q188 40 214 40H396Q424 40 440 60L500 146C578 154 612 180 606 250Q604 292 566 292H60Q22 292 18 250Z', P.taxi)),
    path('M136 146L194 72H292V146ZM314 72H392Q406 72 414 84L460 146H314Z', '#A9E6F5'), ...rider(356, 116, P.skin, INK), rect(240, 8, 116, 40, 12, '#FFFFFF'), rect(256, 18, 84, 20, 6, INK),
    ...Array.from({ length: 14 }, (_, i) => rect(40 + i * 40, 178 + (i % 2) * 20, 40, 20, 0, INK)), circle(584, 214, 22, '#FFF6C9'), circle(36, 214, 16, '#F2453D'), ...tyre(150), ...tyre(474),
  ]
  if (kind === 'fire') return [
    ...cast(rect(8, 90, 604, 204, 26, '#F2352B')), rect(420, 34, 192, 140, 26, '#F2352B'), rect(470, 62, 122, 86, 14, '#A9E6F5'), ...rider(530, 118, P.skin, '#FFC21A'),
    rect(8, 206, 604, 26, 0, '#FFFFFF'), rect(24, 114, 380, 70, 10, '#C2261D'), line('M20 62L444 14', '#FFC21A', 16), line('M20 96L444 48', '#FFC21A', 16), ...[0, 1, 2, 3, 4, 5, 6].map(i => line(`M${48 + i * 58} ${60 - i * 6.6}v34`, '#FFE58A', 12)),
    circle(506, 24, 24, '#4AC4FF'), circle(94, 150, 30, '#FFC21A'), circle(94, 150, 13, '#C2261D'), ...tyre(130), ...tyre(490),
  ]
  return [
    ...cast(path('M14 262V96Q14 36 78 34H470Q520 34 548 80L598 166Q610 190 608 262Q606 292 574 292H46Q16 292 14 262Z', '#18B9B4')), path('M14 100Q14 36 78 34H470Q520 34 548 80L556 94H14Z', '#FFF3DC'),
    ...[44, 156, 268].map(x => rect(x, 112, 96, 74, 14, '#FFE79A')), path('M392 112H506Q520 112 528 124L556 186H392Z', '#A9E6F5'),
    ...rider(92, 158, P.skin, '#6E3B72'), ...rider(204, 158, '#C98A5E', '#F2553D'), ...rider(316, 158, P.skin2, INK), ...rider(466, 156, P.skin, '#8A5236'),
    rect(14, 214, 594, 20, 0, '#FFFFFF'), circle(586, 224, 20, '#FFF6C9'), ...tyre(140), ...tyre(486),
  ]
}

// ------------------------------------------------------------------------------------ umbrellas
export type Pattern = 'dots' | 'stripes' | 'checks' | 'stars'
export const PATTERNS: readonly Pattern[] = ['dots', 'stripes', 'checks', 'stars']
/** Half the size of an umbrella: whoever holds it is all pattern behind. */
export const UMBRELLA = 660
export const BASE: Record<Pattern, string> = { dots: '#E8304A', stripes: '#FFB41F', checks: '#1F9E5A', stars: '#7B3FD0' }
export const umbrella = (kind: Pattern): Shape[] => {
  const base = BASE[kind], out: Shape[] = [], n = 10
  const p = (a: number, r: number) => `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`
  const at = (a: number, r: number) => [Math.cos(a) * r, Math.sin(a) * r] as const
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2, m = (a + b) / 2, wedge = `M0 0L${p(a, UMBRELLA)}Q${p(m, UMBRELLA * 0.9)} ${p(b, UMBRELLA)}Z`
    const second = { dots: darken(base, 0.09), stripes: '#F2553D', checks: '#178A4C', stars: '#6A2FBC' }[kind]
    out.push(path(wedge, i % 2 ? second : base))
    if (kind === 'dots') for (const [r, o, s] of [[110, 0, 19], [205, -0.15, 25], [215, 0.17, 25], [320, 0, 31], [425, -0.18, 33], [430, 0.14, 33], [545, 0, 36]]) { const [x, y] = at(m + o, r); out.push(circle(x, y, s, '#FFF6E2')) }
    if (kind === 'stripes') out.push(path(`M0 0L${p(m - 0.075, UMBRELLA * 0.94)}L${p(m + 0.075, UMBRELLA * 0.94)}Z`, i % 2 ? '#FFD23F' : '#FFF3B8'))
    if (kind === 'stars') for (const [r, o, s] of [[150, 0, 26], [280, -0.13, 32], [300, 0.16, 26], [430, 0.02, 40], [560, -0.15, 36], [555, 0.17, 36]]) { const [x, y] = at(m + o, r); out.push(path(star(s, 5, 0.5), o ? '#FFE066' : '#FF9FC4', { dx: x, dy: y })) }
  }
  if (kind === 'checks') for (const r of [110, 230, 350, 470, 590]) out.push(ring(0, 0, r, r % 240 === 230 ? '#D8F07A' : '#8FDB5C', 34, { alpha: 0.95 }))
  for (let i = 0; i < n; i++) out.push(line(`M0 0L${p((i / n) * Math.PI * 2, UMBRELLA)}`, darken(base, 0.3), 7))
  return [...out, circle(0, 0, 26, '#FFF3DC'), circle(0, 0, 11, darken(base, 0.3))]
}

// ------------------------------------------------------------------------------------ painted once, moved every frame
export interface Picture { el: HTMLCanvasElement; w: number; h: number }
const cache = new Map<string, Picture>()
function picture(key: string, w: number, h: number, res: number, x: number, y: number, art: () => Shape[]): Picture {
  let p = cache.get(key)
  if (!p) {
    const c = sheet(w, h, res)
    c.translate(x, y)
    paint(c, art())
    p = { el: c.canvas, w, h }
    cache.set(key, p)
  }
  return p
}
export const stripPicture = (d: District): Picture => picture(`strip-${d}`, LOOP, 560, 1.2, 0, 0, SCENES[d])
export const bayPicture = (): Picture => picture('bay', 720, 560, 1.5, 0, 0, bay)
export const carPicture = (k: Car): Picture => picture(`car-${k}`, 640, 360, 1.5, 10, 4, () => car(k))
export const umbrellaPicture = (k: Pattern): Picture => picture(`umbrella-${k}`, UMBRELLA * 2, UMBRELLA * 2, 0.85, UMBRELLA, UMBRELLA, () => umbrella(k))
