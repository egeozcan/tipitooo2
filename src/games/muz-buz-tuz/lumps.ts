import { blob, C, cut, darken, face, lighten, smooth, type Mood } from '../../kit'
import { dot, line, oval, put, type Body } from './body'
import type { Lump } from './words'

/** What on earth is a Fuz? One stripy blob rig in four shapes. All of them dressed up for the evening. */
interface Spec { w: number; h: number; d: string; color: string; stripe: string; face: number; gap?: number; top: string }
const zigzag = (w: number, h: number, n: number): string => {
  const side = (s: number) => Array.from({ length: n }, (_, i) => [s * (i % 2 ? w * 0.36 : w * 0.5), -h * (s > 0 ? i + 0.5 : n - i - 0.5) / n] as const)
  return smooth([[0, 0], [w * 0.34, -2], ...side(1), [0, -h], ...side(-1), [-w * 0.34, -2]], true, 0.45)
}
const SPECS: Record<Lump, Spec> = {
  fuz: { w: 232, h: 190, d: blob(116, 96, 10, 0.035, 4), color: '#FF9FC0', stripe: '#F0608F', face: -104, top: 'feelers' },
  vil: { w: 124, h: 252, d: smooth([[0, 2], [52, -4], [58, -70], [46, -150], [34, -230], [0, -252], [-36, -228], [-44, -150], [-60, -70], [-52, -4]], true, 0.95), color: '#B8E986', stripe: '#63B85C', face: -162, gap: 15, top: 'curl' },
  zal: { w: 214, h: 216, d: zigzag(214, 216, 5), color: '#FFC65C', stripe: '#F08A2C', face: -128, top: 'bolt' },
  day: { w: 272, h: 168, d: smooth([[0, 2], [96, 0], [134, -46], [112, -96], [70, -112], [44, -160], [0, -168], [-44, -160], [-70, -112], [-112, -96], [-134, -46], [-96, 0]], true, 0.95), color: '#A9A4F5', stripe: '#6C62D9', face: -92, top: 'tuft' },
}
const TOPS: Record<string, (h: number, c: string) => string> = {
  feelers: (h, c) => line(`M-22 ${-h + 10}Q-34 ${-h - 30} -54 ${-h - 34}M22 ${-h + 10}Q34 ${-h - 30} 54 ${-h - 34}`, c, 9) + cut.circle(-56, -h - 36, 13, C.lemon, { sh: 3 }) + cut.circle(56, -h - 36, 13, C.lemon, { sh: 3 }),
  curl: (h, c) => line(`M0 ${-h + 6}C-4 ${-h - 30} 34 ${-h - 34} 30 ${-h - 12}C26 ${-h} 10 ${-h - 10} 18 ${-h - 18}`, c, 9),
  bolt: (h, c) => cut.path(`M-26 ${-h + 12}L-32 ${-h - 30}L-8 ${-h - 8}L2 ${-h - 42}L16 ${-h - 8}L38 ${-h - 28}L28 ${-h + 12}Z`, c, { sh: 3 }),
  tuft: (h, c) => cut.path(`M-24 ${-h + 10}C-40 ${-h - 30} -14 ${-h - 22} -8 ${-h - 10}C-8 ${-h - 44} 12 ${-h - 40} 8 ${-h - 10}C20 ${-h - 30} 42 ${-h - 22} 24 ${-h + 10}Z`, c, { sh: 3 }),
}
const bow = (y: number): string => put(0, y, cut.path('M0 0C-16 -22 -44 -24 -46 -6C-48 16 -26 22 0 2C26 22 48 16 46 -6C44 -24 16 -22 0 0Z', C.grape, { sh: 4 }) + [[-30, -4], [30, -4], [-24, 7], [24, 7]].map(([x, y2]) => dot(x, y2, 3.500, C.lemon)).join('') + cut.circle(0, 0, 11, darken(C.grape, 0.2), { sh: 0 }))

function make(id: Lump): Body {
  const s = SPECS[id], clip = `muz-buz-tuz-${id}`, at = id === 'fuz' ? 'transform="translate(0 -95)"' : ''
  const stripes = Array.from({ length: 8 }, (_, i) => line(`M-150 ${-14 - i * 38}Q-60 ${-36 - i * 38} 0 ${-14 - i * 38}T150 ${-14 - i * 38}`, s.stripe, 15)).join('')
  const draw = (mood: Mood | null): string =>
    `<clipPath id="${clip}"><path d="${s.d}" ${at}/></clipPath>` + TOPS[s.top](s.h, darken(s.stripe, 0.1)) + cut.ellipse(-s.w * 0.22, 0, 24, 12, darken(s.stripe, 0.25), { sh: 3 }) + cut.ellipse(s.w * 0.22, 0, 24, 12, darken(s.stripe, 0.25), { sh: 3 }) +
    cut.path(s.d, s.color, { attrs: at }) + `<g clip-path="url(#${clip})">${stripes}${oval(0, s.face + 2, 60, 42, lighten(s.color, 0.28))}</g>` + put(0, s.face, face(mood ?? 'wow', 1.25, { gap: s.gap })) + bow(s.face + 56)
  return { w: s.w, h: s.h, alive: true, head: { x: 0, y: -s.h, w: 80 }, face: { x: 0, y: s.face, s: 1.25 }, waist: { x: 0, y: -s.h * 0.3, w: s.w * 0.9 }, draw }
}
export const LUMPS: Record<Lump, Body> = { fuz: make('fuz'), vil: make('vil'), zal: make('zal'), day: make('day') }
