import type { Game, Pt } from '../../kit'
import type { Span } from './paths'

/** Every place on the stage, for the current orientation. Points are middles of heads, bells and so on. */
export interface Stage {
  /** Where houses end and the pavement starts. */
  ground: number
  counter: { top: number; deep: number }
  area: { x0: number; x1: number; top: number; bottom: number }
  single: Pt; couple: [Pt, Pt]
  bell: Pt; kamil: Pt
  /** Ponçik's place behind one customer, and behind two. */
  pram: Pt; pramOfTwo: Pt; pramScale: number; bigPram: Pt; stand: Pt; tubs: [number, number][]
  /** The six in the last round. */
  queue: Pt[]
  start5: Pt
  /** Round the outside of the queue down to the stand, out of reach of every mouth. */
  sneak: Pt[]
  /** Free space above the queue, for showing a swirl. */
  sky: Pt
}
const HEAD = 66
export const SCALE = { single: 1, couple: 56 / HEAD, queue: 50 / HEAD, kamil: 0.78 }

export function stageOf(g: Game): Stage {
  const p = (x: number, y: number): Pt => ({ x, y })
  return g.portrait ? {
    ground: 700, counter: { top: 800, deep: 104 }, area: { x0: 100, x1: 600, top: 230, bottom: 650 },
    single: p(350, 440), couple: [p(225, 440), p(475, 440)], bell: p(632, 650), kamil: p(88, 820), pram: p(205, 752), pramOfTwo: p(350, 742), pramScale: 0.68, bigPram: p(470, 710), stand: p(285, 868),
    tubs: [[410, 850], [532, 850], [654, 850]],
    queue: [p(150, 430), p(230, 540), p(310, 430), p(390, 540), p(470, 430), p(550, 540)], start5: p(350, 300), sneak: [p(34, 285), p(32, 700), p(100, 850)], sky: p(350, 270),
  } : {
    ground: 392, counter: { top: 590, deep: 58 }, area: { x0: 205, x1: 795, top: 180, bottom: 505 },
    single: p(500, 330), couple: [p(352, 330), p(648, 330)], bell: p(831, 505), kamil: p(97, 330), pram: p(915, 330), pramOfTwo: p(915, 330), pramScale: 0.68, bigPram: p(640, 540), stand: p(260, 626),
    tubs: [[420, 620], [545, 620], [670, 620]],
    queue: [p(250, 360), p(350, 410), p(450, 360), p(550, 410), p(650, 360), p(750, 410)], start5: p(500, 235), sneak: [p(125, 250), p(120, 520), p(180, 610)], sky: p(500, 225),
  }
}
/** The strip of the path area that belongs to one head; a couple shares it. */
export function spanOf(s: Stage, part: 'whole' | 'left' | 'right', portrait: boolean): Span {
  const { x0, x1, top, bottom } = s.area, mid = (x0 + x1) / 2
  if (part === 'whole') return { x0, x1, top, bottom, head: s.single.x, half: portrait ? 195 : 165 }
  return { x0: part === 'left' ? x0 : mid, x1: part === 'left' ? mid : x1, top, bottom, head: s.couple[part === 'left' ? 0 : 1].x, half: portrait ? 115 : 135 }
}
