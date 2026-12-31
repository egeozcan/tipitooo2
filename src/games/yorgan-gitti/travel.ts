import { C, cut, darken, lighten, star } from '../../kit'
import { put } from './palette'

/** What rolls past the bed once a dream has come true. */
export type Land = 'hills' | 'sea' | 'clouds' | 'stars'
export const LANDS: readonly Land[] = ['hills', 'sea', 'clouds', 'stars']
/** Width after which each layer repeats itself. */
export const LOOP = 1200
/** Enough of them for the widest screen. Waves need an even number per loop to meet themselves. */
const COPIES = 3

const wave = (y: number, amp: number, n: number, fill: string, depth: number) => {
  let d = `M0 ${y + depth}V${y}`
  const w = LOOP / n
  for (let i = 0; i < n * COPIES; i++) d += `q${w / 2} ${i % 2 ? amp : -amp} ${w} 0`
  return `<path d="${d}V${y + depth}Z" fill="${fill}"/>`
}
const repeat = (list: string) => Array.from({ length: COPIES }, (_, i) => put(i * LOOP, 0, list)).join('')
const poplar = (h: number, c: string) => `<path d="M0 0V${-h * 0.3}" stroke="#5B3A4E" stroke-width="9"/>` + cut.path(`M0 ${-h}C${h * 0.24} ${-h * 0.7} ${h * 0.2} ${-h * 0.2} 0 ${-h * 0.16}C${-h * 0.2} ${-h * 0.2} ${-h * 0.24} ${-h * 0.7} 0 ${-h}Z`, c, { sh: 0 })
const house = (c: string) => cut.rect(-38, -56, 76, 56, 4, '#F3DFC1', { sh: 0 }) + cut.poly([[-50, -52], [0, -96], [50, -52]], c, 8, { sh: 0 }) + '<rect x="-22" y="-40" width="18" height="18" rx="3" fill="#FFD877"/><rect x="8" y="-34" width="18" height="34" rx="5" fill="#8A5236"/>'
const puff = (w: number, c: string) => `<path d="M${-w} 0a${w * 0.36} ${w * 0.36} 0 0 1 ${w * 0.3} ${-w * 0.42}a${w * 0.52} ${w * 0.52} 0 0 1 ${w * 0.92} ${-w * 0.08}a${w * 0.36} ${w * 0.36} 0 0 1 ${w * 0.7} ${w * 0.5}Z" fill="${c}"/>`

/** The far and the near layer of a land, standing on y = 0, each several LOOPs wide. */
export function land(l: Land): { sky: string; far: string; near: string } {
  switch (l) {
    case 'hills': return {
      sky: '#F2A25C', far: `<g transform="translate(300 -330)"><circle r="64" fill="#FFD877"/></g>` + wave(-190, 60, 4, '#C4678A', 220) + repeat(put(180, -196, house(C.tomato), 0.7) + put(820, -176, house(C.teal), 0.7)),
      near: wave(-96, 44, 4, '#2F9B6B', 130) + repeat([60, 128, 460, 700, 760, 1060].map((x, i) => put(x, -78 + (i % 2) * 16, poplar(120 + (i % 3) * 26, i % 2 ? '#1F7A55' : '#25895F'))).join('')) + wave(-26, 18, 6, '#57B86F', 60),
    }
    case 'sea': return {
      sky: '#7FD0E8', far: repeat(put(300, -120, cut.path('M-120 0H130L104 44H-96Z', C.snow, { sh: 0 }) + cut.rect(-70, -34, 140, 34, 6, '#FFE9B8', { sh: 0 }) + cut.rect(-10, -84, 34, 52, 4, C.tomato, { sh: 0 }) + '<path d="M-10 -66h34" stroke="#2b2657" stroke-width="10"/>' + [-50, -20, 10, 40].map(x => `<circle cx="${x}" cy="-16" r="8" fill="#3D7FB5"/>`).join('') + put(40, -110, puff(34, '#fff'))) + put(900, -300, puff(80, '#fff'))) + wave(-104, 14, 8, '#3F9CCB', 130),
      near: wave(-70, 18, 6, '#2A7FB8', 90) + repeat(put(520, -70, cut.path('M-34 8C-30 -34 18 -38 34 8Q24 -4 34 -26Q10 -22 4 -28', '#4B5FA8', { sh: 0 })) + put(1000, -64, cut.path('M-26 0H26L14 18H-16ZM0 -4V-58L28 -10Z', C.marigold, { sh: 0 }))) + wave(-30, 14, 10, '#1F6AA3', 60),
    }
    case 'clouds': return {
      sky: '#9BD3F2', far: repeat(put(200, -330, puff(110, '#C9E8F8')) + put(700, -260, puff(130, '#C9E8F8')) + put(1060, -400, puff(80, '#C9E8F8')) + put(460, -430, `<path d="M-26 0Q-12 -16 0 0Q12 -16 26 0" stroke="${C.ink}" stroke-width="7" fill="none" stroke-linecap="round"/>`)) + wave(-130, 40, 6, '#DDF1FB', 160),
      near: repeat([0, 260, 520, 800, 1040].map((x, i) => put(x, 6, puff(130 + (i % 2) * 40, i % 2 ? '#fff' : '#F1FAFF'))).join('')),
    }
    case 'stars': return {
      sky: '#20235E', far: repeat([[70, -420, 15], [240, -280, 11], [380, -460, 18], [560, -330, 12], [720, -440, 14], [900, -290, 18], [1100, -400, 12], [480, -180, 13], [1010, -160, 11], [160, -150, 14]].map(([x, y, r]) => put(x, y, `<path d="${star(r)}" fill="#FFE08A"/>`)).join('') + put(820, -210, `<path d="M20 -58A60 60 0 1 0 58 20A48 48 0 0 1 20 -58Z" fill="#FFF1C2"/>`, 1.1)) + wave(-120, 46, 4, '#343A82', 150),
      near: wave(-60, 30, 6, darken('#5A4FA0', 0.2), 90) + repeat([90, 420, 760, 1080].map((x, i) => put(x, -50, `<path d="${star(22 + (i % 2) * 8)}" fill="${lighten(C.lilac, 0.2)}"/>`)).join('')),
    }
  }
}
