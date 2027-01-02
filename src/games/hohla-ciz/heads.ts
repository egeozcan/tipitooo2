import { darken, lighten, mix } from '../../kit'
import { INK, P } from './palette'
import { cast, circle, flat, line, oval, paint, path, rect, ring, tint, type Shape } from './shapes'

/**
 * Whoever waits at a stop, pressed against the outside of the window. Every head is drawn around 0,0 and
 * about 165 in radius, with eyes at (±62, -20), nose at (0, 30) and mouth at (0, 85).
 *
 * `body` and `head` are misty and get cut by the lines on the glass. The child's drawing would swallow
 * the face, so rim, eyes, nose and mouth lie on top of the fog and are never cut (`features`).
 */
export type Who = 'uncle' | 'auntie' | 'hood' | 'cat' | 'boy' | 'mouse' | 'melon' | 'simit' | 'moon'
export type Eyes = 'open' | 'wide' | 'happy' | 'shut' | 'cross' | 'wink'
export type Mouth = 'smile' | 'grin' | 'oh' | 'wavy' | 'sad' | 'proud' | 'tongue' | 'blow'
export interface Look {
  eyes: Eyes; mouth: Mouth
  /** Where the pupils go, -1…1. */
  lx: number; ly: number
  /** Extra size of the eyes, brows up or down (-1…1), lids 0…1, nose pressed flat 0…1. */
  swell: number; brow: number; lid: number; flat: number
  /** Half the distance between the eyes. */
  gap: number
}
export const freshLook = (): Look => ({ eyes: 'open', mouth: 'smile', lx: 0, ly: 0, swell: 1, brow: 0, lid: 0, flat: 0, gap: 62 })

interface Art {
  body: Shape[]; head: Shape[]
  sleeve: string; glove: string
  /** Things have no face until the child draws one. */
  thing?: boolean
  features: (l: Look) => Shape[]
}

// ------------------------------------------------------------------------------------ parts
const coat = (fill: string, o: { wide?: number; inside?: Shape[]; buttons?: string } = {}): Shape[] => {
  const w = o.wide ?? 246
  return [
    ...cast(path(`M-64 128C-80 196 ${-w * 0.78} 186 ${-w} 286C${-w - 24} 400 ${-w - 20} 640 ${-w - 20} 900H${w + 20}C${w + 20} 640 ${w + 24} 400 ${w} 286C${w * 0.78} 186 80 196 64 128Z`, fill)),
    path(`M${-w + 46} 330C${-w + 58} 480 ${-w + 60} 700 ${-w + 60} 900H${-w - 20}C${-w - 20} 640 ${-w - 24} 400 ${-w} 286Z`, darken(fill, 0.14)),
    path(`M${w - 46} 330C${w - 58} 480 ${w - 60} 700 ${w - 60} 900H${w + 20}C${w + 20} 640 ${w + 24} 400 ${w} 286Z`, darken(fill, 0.14)),
    ...(o.inside ?? []),
    ...(o.buttons ? [300, 380, 460].map(y => circle(0, y, 15, o.buttons!)) : []),
  ]
}
const cheeks = (x: number, y: number, c = '#FF8FA0', r = 26): Shape[] => [-1, 1].map(s => oval(s * x, y, r, r * 0.68, c, { alpha: 0.7 }))
const MOUTH_IN = '#8C2F45', TONGUE = '#FF8FA3'
const mouth = (m: Mouth, y = 85): Shape[] => {
  switch (m) {
    case 'smile': return [line(`M-32 ${y - 5}Q0 ${y + 27} 32 ${y - 5}`, INK, 10)]
    case 'proud': return [line(`M-24 ${y + 2}Q4 ${y + 20} 30 ${y - 12}`, INK, 10), line(`M22 ${y - 18}q10 0 14 12`, INK, 8)]
    case 'grin': return [path(`M-44 ${y - 12}Q0 ${y + 2} 44 ${y - 12}Q42 ${y + 38} 0 ${y + 40}Q-42 ${y + 38} -44 ${y - 12}Z`, MOUTH_IN), oval(0, y + 27, 22, 10, TONGUE)]
    case 'oh': return [oval(0, y + 6, 20, 25, MOUTH_IN), oval(0, y + 19, 11, 8, TONGUE)]
    case 'blow': return [oval(0, y + 2, 13, 14, MOUTH_IN), ...[-1, 1].map(s => line(`M${s * 24} ${y - 12}q${s * 9} 14 0 28`, INK, 7, { alpha: 0.5 }))]
    case 'wavy': return [line(`M-36 ${y + 6}q12 -20 24 0t24 0t24 0`, INK, 10)]
    case 'sad': return [line(`M-28 ${y + 16}Q0 ${y - 12} 28 ${y + 16}`, INK, 10)]
    case 'tongue': return [line(`M-32 ${y - 5}Q0 ${y + 27} 32 ${y - 5}`, INK, 10), path(`M-2 ${y + 12}Q2 ${y + 48} 22 ${y + 40}Q36 ${y + 28} 28 ${y}Z`, TONGUE)]
  }
}
const eyes = (l: Look, y = -20): Shape[] => [-1, 1].flatMap(s => {
  const x = s * l.gap, r = 27 * l.swell * (l.eyes === 'wide' ? 1.22 : 1), closed = l.eyes === 'shut' || (l.eyes === 'wink' && s > 0)
  const bow = (up: boolean) => [circle(x, y, r, '#FFFFFF'), line(`M${x - 17} ${y + (up ? 7 : -4)}Q${x} ${y + (up ? -17 : 14)} ${x + 17} ${y + (up ? 7 : -4)}`, INK, 9)]
  if (l.eyes === 'happy') return bow(true)
  if (closed || l.lid > 0.75) return bow(l.eyes === 'wink')
  const cross = l.eyes === 'cross', p = 13.5 * Math.min(1.2, l.swell), px = x + (cross ? -s * r * 0.5 : l.lx * r * 0.42), py = y + (cross ? r * 0.12 : l.ly * r * 0.42)
  const lid = cross ? Math.max(0.36, l.lid) : l.lid, top = y - r + 2 * r * lid, half = Math.sqrt(Math.max(0, r * r - (top - y) ** 2))
  return [
    circle(x, y, r + 5, INK, { alpha: 0.14, dy: 3 }), circle(x, y, r, '#FFFFFF'), circle(px, py, p, INK), circle(px + p * 0.34, py - p * 0.4, p * 0.33, '#FFFFFF'),
    ...(lid > 0.05 ? [path(`M${x - half} ${top}A${r} ${r} 0 ${lid > 0.5 ? 1 : 0} 1 ${x + half} ${top}Z`, '#E7B58F'), line(`M${x - half} ${top}H${x + half}`, INK, 6)] : []),
  ]
})
const nose = (l: Look, c: string, rx: number, ry: number, y = 28): Shape[] => {
  const w = rx * (1 + l.flat * 0.75), h = ry * (1 + l.flat * 0.15)
  return [oval(0, y + 5, w, h, INK, { alpha: 0.15 }), oval(0, y, w, h, c), l.flat > 0.5 ? oval(0, y, w * 0.72, h * 0.62, lighten(c, 0.3)) : oval(-w * 0.3, y - h * 0.34, w * 0.3, h * 0.22, lighten(c, 0.5)),
    ...(l.flat > 0.5 ? [-1, 1].map(s => oval(s * w * 0.28, y + h * 0.2, 7, 10, darken(c, 0.4))) : [])]
}
const rim = (d: string, c: string): Shape => line(d, c, 8)
const brows = (l: Look, c: string, w: number, y = -76): Shape[] =>
  [-1, 1].map(s => { const x = s * l.gap, b = y - l.brow * 17; return line(`M${x - 28} ${b + (s < 0 ? 5 : 1)}Q${x} ${b - 15} ${x + 28} ${b + (s < 0 ? 1 : 5)}`, c, w) })

// ------------------------------------------------------------------------------------ people
const EGG = 'M0 -174C96 -174 146 -104 154 -14C162 92 104 168 0 170C-104 168 -162 92 -154 -14C-146 -104 -96 -174 0 -174Z'
const uncle: Art = {
  sleeve: '#4F7D4A', glove: P.skin2,
  body: coat('#4F7D4A', { inside: [path('M-66 150L0 300L66 150Z', '#FFF3DC'), path('M-16 204L16 204L30 330L0 372L-30 330Z', '#E8304A'), path('M-22 176H22L16 210H-16Z', '#C4213B'), path('M-74 142L-108 210L-14 330L-8 292Z', '#3C6339'), path('M74 142L108 210L14 330L8 292Z', '#3C6339')] }),
  head: [
    ...cast(circle(-158, 6, 40, P.skin2)), ...cast(circle(158, 6, 40, P.skin2)), circle(-160, 8, 20, '#DE9A72'), circle(160, 8, 20, '#DE9A72'),
    path('M-150 -96Q-194 -84 -186 -30Q-166 -16 -140 -28ZM150 -96Q194 -84 186 -30Q166 -16 140 -28Z', '#77718A'),
    ...cast(path(EGG, P.skin2)), path('M-118 56C-118 120 -70 166 0 168C70 166 118 120 118 56C86 84 60 44 0 44C-60 44 -86 84 -118 56Z', '#D9A98C'),
    oval(-54, -128, 42, 20, '#FBD6B4', { alpha: 0.9 }), ...cheeks(104, 46), line('M4 -172C-4 -214 44 -226 40 -196C38 -180 18 -186 24 -200', '#77718A', 8),
  ],
  features: l => [rim(EGG, '#FBD9BD'), ...brows(l, '#5B5570', 21), ...eyes(l), ...mouth(l.mouth, 92), ...nose(l, '#E88C6E', 42, 34)],
}
const FACE = 'M0 -150C88 -150 138 -92 140 -8C142 88 92 162 0 164C-92 162 -142 88 -140 -8C-138 -92 -88 -150 0 -150Z'
/** Only the lower half: above it hair hangs into the face. */
const JAW = 'M-140 -20C-142 88 -92 162 0 164C92 162 142 88 140 -20'
const PERM = 'M0 -186C120 -190 186 -100 178 14C176 88 160 132 118 126L-118 126C-160 132 -176 88 -178 14C-186 -100 -120 -190 0 -186Z'
const auntie: Art = {
  sleeve: '#C2407E', glove: '#7A4FBF',
  body: coat('#C2407E', { inside: [...[-1, 1].flatMap(s => [0, 1, 2, 3].map(i => circle(s * (52 + i * 40), 168 + i * 27, 40, i % 2 ? '#FBE3D2' : '#FFF3E6')))], buttons: '#FFD86B' }),
  head: [
    ...cast(circle(0, -196, 62, '#A8432A')), line('M-34 -206Q0 -176 34 -206', '#8A3220', 8), ...cast(path(PERM, '#A8432A')),
    ...cast(path(FACE, P.skin), 5), path('M-142 -20C-140 -110 -84 -154 0 -152C84 -154 140 -110 142 -20C118 -58 96 -92 30 -112C-10 -92 -96 -86 -142 -20Z', '#C4553A'), ...cheeks(96, 46, '#FF7F97', 28),
  ],
  features: l => [
    line('M-116 124C-160 132 -176 88 -178 14C-186 -100 -120 -190 0 -186C120 -190 186 -100 178 14C176 88 160 132 116 124', '#E08A62', 8), rim(JAW, '#FFE3CB'), ...[-1, 1].flatMap(s => [circle(s * 150, 78, 21, '#2FBF8F'), circle(s * 150 - 6, 71, 6, '#D6FFF0')]), ...brows(l, '#8A3220', 11, -74), ...eyes(l),
    ...[-1, 1].flatMap(s => [-24, 0, 24].map(a => { const x = s * l.gap + a * 0.9, y = -48 + Math.abs(a) * 0.35 + l.lid * 34; return line(`M${x} ${y}l${a * 0.34 + s * 3} ${-17 + l.lid * 22}`, INK, 7) })),
    ...nose(l, '#EFA078', 20, 16, 30), ...(l.mouth === 'smile' ? [path('M-36 76Q-16 64 0 74Q16 64 36 76Q22 106 0 108Q-22 106 -36 76Z', '#D9273F'), line('M-28 80Q0 92 28 80', '#8C1F33', 6)] : mouth(l.mouth)), circle(56, 66, 6, '#8A4A36'),
  ],
}
const HOOD = 'M0 -178C110 -178 166 -98 166 0C166 104 96 170 0 170C-96 170 -166 104 -166 0C-166 -98 -110 -178 0 -178Z'
const hood: Art = {
  sleeve: '#FFC21A', glove: P.skin,
  body: coat('#FFC21A', { wide: 214, inside: [line('M0 190V900', '#E09A0E', 9)], buttons: '#2F7FC9' }),
  head: [
    ...cast(path(HOOD, '#FFC21A')), path('M-166 0C-166 104 -96 170 0 170C96 170 166 104 166 0C150 92 84 140 0 140C-84 140 -150 92 -166 0Z', '#E9A411'), path('M-96 -132Q-48 -162 10 -160', '#FFE07A'), line('M-104 -112Q-60 -154 0 -156', '#FFE07A', 14),
    ...cast(path('M0 -118C82 -118 122 -62 122 6C122 84 74 136 0 136C-74 136 -122 84 -122 6C-122 -62 -82 -118 0 -118Z', P.skin), 4), path('M-118 -24C-112 -88 -66 -118 0 -118C66 -118 112 -88 118 -24C84 -72 60 -58 34 -84C10 -58 -20 -64 -38 -84C-60 -52 -92 -64 -118 -24Z', '#6B3F2A'),
    ...cheeks(88, 40, '#FF8FA0', 22), ...cast(circle(0, -196, 40, '#F2453D')), circle(-12, -208, 13, '#FF8A70'),
  ],
  features: l => [rim(HOOD, '#FFE58A'), ...brows(l, '#6B3F2A', 12, -64), ...eyes(l), ...nose(l, '#EFA078', 17, 14, 28), ...mouth(l.mouth, 78), ...(l.mouth === 'grin' ? [rect(-26, 69, 20, 15, 4, '#FFFFFF')] : []), ...[-18, 0, 18].map((d, i) => circle(-92 + d * 0.7, 16 + (i % 2) * 9, 4, '#C97F56')), ...[-18, 0, 18].map((d, i) => circle(92 + d * 0.7, 16 + (i % 2) * 9, 4, '#C97F56'))],
}
const SPIKES = 'M-146 6L-176 -58L-134 -70L-146 -142L-86 -128L-72 -196L-22 -150L20 -206L48 -146L104 -178L106 -118L162 -114L138 -60L178 -34L144 14C140 -60 90 -96 0 -96C-90 -96 -140 -60 -146 6Z'
const boy: Art = {
  sleeve: '#2F7FC9', glove: P.skin2,
  body: coat('#FFF3DC', { wide: 206, inside: [[214, 106], [282, 172], [350, 184], [418, 188], [486, 190], [554, 190]].map(([y, w]) => line(`M${-w} ${y}Q0 ${y + 30} ${w} ${y}`, '#2F7FC9', 30)) }),
  head: [
    ...cast(circle(-146, 14, 34, P.skin2)), ...cast(circle(146, 14, 34, P.skin2)), circle(-148, 16, 16, '#DE9A72'), circle(148, 16, 16, '#DE9A72'), ...cast(path(FACE, P.skin2)), ...cast(path(SPIKES, '#3B2F6B')),
    line('M-108 -104Q-60 -126 -20 -118', '#6A5BB0', 10), ...cheeks(98, 48), path('M70 60L112 40L122 62L80 82Z', '#FFF0CE'), circle(92, 57, 3.5, '#D9A66B'), circle(100, 64, 3.5, '#D9A66B'),
  ],
  features: l => [line(SPIKES, '#8A7BD0', 7), rim(JAW, '#FBD9BD'), ...brows(l, '#3B2F6B', 14, -72), ...eyes(l), ...nose(l, '#E88C6E', 22, 18, 30), ...mouth(l.mouth)],
}

// ------------------------------------------------------------------------------------ animals
const CAT = 'M-108 -128L-150 -214Q-160 -232 -138 -226L-44 -160Q0 -170 44 -160L138 -226Q160 -232 150 -214L108 -128C152 -98 172 -44 170 10C166 104 100 160 0 162C-100 160 -166 104 -170 10C-172 -44 -152 -98 -108 -128Z'
const cat: Art = {
  sleeve: '#F08A3C', glove: '#FFF0DE',
  body: coat('#F08A3C', { wide: 190, inside: [path('M0 170C70 200 96 330 84 900H-84C-96 330 -70 200 0 170Z', '#FFE2C0'), line('M-92 178Q0 236 92 178', '#2F7FC9', 24), circle(0, 224, 25, '#FFD23F'), line('M0 224V238', '#8A5236', 8)] }),
  head: [
    ...cast(path(CAT, '#F59A4B')), path('M-128 -196L-108 -136Q-90 -152 -62 -160ZM128 -196L108 -136Q90 -152 62 -160Z', '#FF9FB0'),
    path('M-16 -168L0 -92L16 -168ZM-62 -160L-34 -102L-34 -164ZM62 -160L34 -102L34 -164Z', '#C9642A'), path('M-170 6L-112 18L-168 40ZM-160 66L-108 58L-146 92ZM170 6L112 18L168 40ZM160 66L108 58L146 92Z', '#C9642A'),
    oval(-36, 82, 50, 42, '#FFF0DE'), oval(36, 82, 50, 42, '#FFF0DE'), oval(0, 116, 40, 28, '#FFF0DE'), ...cheeks(108, 48, '#FF7F70', 20),
  ],
  features: l => [
    rim(CAT, '#FFD2A3'), ...[-1, 1].flatMap(s => [line(`M${s * 88} 62L${s * 196} ${40 - l.brow * 10}`, '#FFF7EC', 6), line(`M${s * 90} 80L${s * 200} 84`, '#FFF7EC', 6), line(`M${s * 88} 98L${s * 188} ${124 + l.brow * 10}`, '#FFF7EC', 6)]),
    ...eyes(l), ...(l.flat > 0.5 ? nose(l, '#E8607A', 26, 18, 42) : [path('M-22 34Q0 24 22 34Q18 56 0 60Q-18 56 -22 34Z', '#E8607A'), oval(-8, 38, 6, 4, '#FFC0CB')]),
    ...(l.mouth === 'smile' || l.mouth === 'proud' ? [line('M-34 78Q-28 100 0 84Q28 100 34 78M0 60V84', INK, 9)] : mouth(l.mouth, 90)),
  ],
}
const MOUSE = 'M0 -128C92 -128 146 -70 146 10C146 100 84 160 0 164C-84 160 -146 100 -146 10C-146 -70 -92 -128 0 -128Z'
const mouse: Art = {
  sleeve: '#8E93B8', glove: '#FFB3C4',
  body: [
    path('M-150 420C-170 260 -110 150 0 150C110 150 170 260 150 420Z', '#8E93B8'), path('M-84 420C-92 290 -60 200 0 200C60 200 92 290 84 420Z', '#D5D8EC'), line('M-96 164Q0 214 96 164', '#F2453D', 30), path('M60 180L120 284L78 296L40 200Z', '#F2453D'),
    // It stands on its luggage, all the way down.
    ...[0, 1, 2, 3, 4].flatMap(i => { const y = 400 + i * 250, x = i % 2 ? 26 : -18, c = ['#C4713A', '#2F9E8F', '#E0A526', '#B5478A', '#4A7BC9'][i]; return [...cast(rect(x - 230, y, 460, 240, 34, c)), rect(x - 230, y + 40, 460, 18, 0, darken(c, 0.2)), rect(x - 150, y, 34, 240, 0, lighten(c, 0.3)), rect(x + 116, y, 34, 240, 0, lighten(c, 0.3)), ...(i ? [] : [line(`M${x - 56} ${y}v-18q0 -16 16 -16h80q16 0 16 16v18`, darken(c, 0.3), 16)])] }),
  ],
  head: [
    ...cast(circle(-124, -132, 92, '#8E93B8')), ...cast(circle(124, -132, 92, '#8E93B8')), circle(-124, -128, 58, '#FFB3C4'), circle(124, -128, 58, '#FFB3C4'), ...cast(path(MOUSE, '#A3A8CC')),
    oval(0, 92, 78, 58, '#D5D8EC'), ...cheeks(102, 54, '#FF8FA0', 24), path('M-26 -128Q-10 -170 14 -154Q0 -146 6 -128Z', '#8E93B8'),
  ],
  features: l => [
    rim(MOUSE, '#D5D8EC'), ...[-1, 1].flatMap(s => [line(`M${s * 62} 62L${s * 178} 40`, '#FFFFFF', 7), line(`M${s * 64} 80L${s * 180} 92`, '#FFFFFF', 7)]), ...eyes(l), ...nose(l, '#FF6F8E', 25, 21, 40),
    ...mouth(l.mouth === 'smile' ? 'grin' : l.mouth, 92), ...(l.mouth === 'smile' || l.mouth === 'grin' ? [rect(-17, 81, 16, 24, 4, '#FFFFFF'), rect(1, 81, 16, 24, 4, '#FFFFFF')] : []),
  ],
}

// ------------------------------------------------------------------------------------ things
const DISC = circle(0, 0, 166, '#000000').d
const melon: Art = {
  thing: true, sleeve: '#5B4FB0', glove: '#FFFFFF',
  body: coat('#5B4FB0', { inside: [path('M-78 146L-126 214L-10 356L-6 300ZM78 146L126 214L10 356L6 300Z', '#463C8F')], buttons: '#FFD86B' }),
  head: [
    ...cast(path(DISC, '#4DB860')),
    ...[-1, 1].flatMap(s => [path(`M${s * 20} -162Q${s * 54} -122 ${s * 34} -84Q${s * 74} -40 ${s * 42} 0Q${s * 76} 44 ${s * 36} 88Q${s * 52} 128 ${s * 20} 162Q${s * 74} 152 ${s * 78} 100Q${s * 118} 48 ${s * 82} 2Q${s * 114} -46 ${s * 74} -92Q${s * 70} -146 ${s * 20} -162Z`, '#1F7A43'), path(`M${s * 116} -112Q${s * 150} -66 ${s * 128} -24Q${s * 156} 20 ${s * 130} 56Q${s * 136} 88 ${s * 112} 118Q${s * 156} 78 ${s * 165} 12Q${s * 164} -62 ${s * 116} -112Z`, '#1F7A43')]),
    oval(-64, -112, 26, 14, '#C6F0B4', { alpha: 0.8, }),
  ],
  features: () => [ring(0, 0, 166, '#A6E58F', 9), line('M2 -164C-8 -206 26 -222 52 -206C72 -194 60 -172 44 -182', '#6E8F3A', 15), path('M-4 -186C-54 -232 -104 -210 -116 -184C-78 -168 -38 -166 -4 -186Z', '#3DAA6D'), line('M-20 -188Q-60 -200 -96 -188', '#8FDB8A', 6)],
}
const simit: Art = {
  thing: true, sleeve: '#D9382B', glove: '#FFFFFF',
  body: coat('#D9382B', { inside: [path('M-120 170Q0 250 120 170L128 214Q0 300 -128 214Z', '#FFF3DC'), path('M52 220L104 214L118 380L66 388Z', '#FFF3DC'), line('M70 300l40 -5M74 340l40 -5', '#6CCBEE', 12)] }),
  head: [
    ring(0, 8, 114, INK, 104, { alpha: 0.18 }), ring(0, 0, 114, '#C9762E', 104), ring(0, 0, 122, '#E39A4B', 56), ...[0, 1, 2, 3, 4, 5].map(i => { const a = i * 1.047 + 0.3, x = Math.cos(a), y = Math.sin(a); return line(`M${x * 74 - y * 24} ${y * 74 + x * 24}Q${x * 124 - y * 6} ${y * 124 + x * 6} ${x * 156 + y * 34} ${y * 156 - x * 34}`, '#A85A20', 11) }),
    ...Array.from({ length: 38 }, (_, i) => { const a = i * 2.4, r = 78 + ((i * 37) % 74); return oval(Math.cos(a) * r, Math.sin(a) * r, 8, 6, '#FFF0C2') }),
  ],
  features: () => [ring(0, 0, 166, '#FFD08A', 9), ring(0, 0, 62, '#FFD08A', 8), oval(-70, -124, 24, 9, '#FFF3D6', { alpha: 0.8 })],
}
const moon: Art = {
  thing: true, sleeve: '#2F4FA8', glove: '#FFFFFF',
  body: coat('#2F4FA8', { inside: [[-150, 330], [120, 290], [-60, 420], [70, 440], [-130, 520]].map(([x, y]) => path(`M${x} ${y - 24}L${x + 7} ${y - 7}L${x + 24} ${y}L${x + 7} ${y + 7}L${x} ${y + 24}L${x - 7} ${y + 7}L${x - 24} ${y}L${x - 7} ${y - 7}Z`, '#FFE79A')) }),
  head: [
    ...cast(path(DISC, '#FFE9A8')), path('M60 -155C120 -124 164 -70 166 0C164 92 96 160 0 166C74 140 116 74 112 0C110 -64 92 -116 60 -155Z', '#F2CF7A'),
    circle(-92, -66, 30, '#F2D488'), circle(-86, -60, 20, '#E8C26A'), circle(-28, 118, 26, '#F2D488'), circle(-24, 122, 17, '#E8C26A'), circle(74, -110, 20, '#F2D488'), circle(-126, 40, 17, '#F2D488'), circle(92, 72, 22, '#E8C26A'),
  ],
  features: () => [ring(0, 0, 166, '#FFF9E0', 9)],
}

export const ART: Record<Who, Art> = { uncle, auntie, hood, cat, boy, mouse, melon, simit, moon }

/** A round paper hand with its sleeve, reaching in from below. The fingertips are near 0,0. */
export const handArt = (glove: string, sleeve: string): Shape[] => [
  ...cast(path('M-34 66L-62 720H74L38 66Z', sleeve)), rect(-44, 58, 90, 30, 14, lighten(sleeve, 0.25)),
  ...cast(path('M-40 26C-50 -22 -26 -38 2 -38C32 -38 48 -20 42 26C40 58 26 68 0 68C-26 68 -38 58 -40 26Z', glove), 6), path('M34 4C58 -16 72 0 62 18C54 34 42 40 34 38Z', glove),
  line('M-14 -20V6M8 -22V6', darken(glove, 0.16), 6),
]

/** The tiny umbrella the moon twirls; `t` turns it. */
export const parasol = (t: number): Shape[] => {
  const stripe = (i: number) => { const a = Math.cos(t + (i * Math.PI) / 3) * 92, b = Math.cos(t + ((i + 1) * Math.PI) / 3) * 92; return path(`M0 -76Q${a * 0.9} -62 ${a} 0Q${(a + b) / 2} -16 ${b} 0Q${b * 0.9} -62 0 -76Z`, i % 2 ? '#FFFDF7' : '#FF5C9E') }
  return [line('M0 -70V84q0 22 -22 18', '#8A5236', 10), path('M0 -76C-66 -74 -92 -30 -92 0H92C92 -30 66 -74 0 -76Z', '#FF5C9E'), ...[0, 1, 2, 3, 4, 5].filter(i => Math.sin(t + ((i + 0.5) * Math.PI) / 3) > 0).map(stripe), circle(0, -80, 9, '#FFD23F')]
}

interface Misty { body: Shape[]; head: Shape[]; bodyShade: Shape[]; headShade: Shape[] }
const misty = new Map<Who, Misty>()
export function mistOf(who: Who): Misty {
  let m = misty.get(who)
  if (!m) {
    const a = ART[who], t = a.thing ? 0.16 : 0.2
    misty.set(who, m = { body: tint(a.body, P.fog, 0.42), head: tint(a.head, mix(P.fog, '#FFFFFF', 0.45), t), bodyShade: flat(a.body, P.shade), headShade: flat(a.head, P.shade) })
  }
  return m
}
export const features = (c: CanvasRenderingContext2D, who: Who, l: Look): void => paint(c, ART[who].features(l))
