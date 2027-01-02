import { type Game, type Instrument } from '../../kit'
import { at, bar, dot, fill, line, oval, P } from './palette'

/** What a room is. Its print goes on the paper, its note into every tune, its prop on roll and captain. */
export type Theme = 'cay' | 'salon' | 'makine' | 'hamam' | 'depo' | 'koro'
export const THEMES: readonly Theme[] = ['cay', 'salon', 'makine', 'hamam', 'depo', 'koro']

export const INK_OF: Record<Theme, string> = { cay: '#E0342B', salon: '#E08E1B', makine: '#37334F', hamam: '#2E8FE0', depo: '#2FA35A', koro: '#8A49C6' }
export const WALL: Record<Theme, string> = { cay: '#F7D9C4', salon: '#DDEBD0', makine: '#D5DAE3', hamam: '#CDEBF2', depo: '#F3E3B6', koro: '#E6D8F0' }

/** Tulip glass of tea, seeds and all. */
const PRINT: Record<Theme, string> = {
  cay: fill('M-11 -20H11Q9.500 -9 6.500 -4Q13.500 3 11.500 10Q10 14 6 14H-6Q-10 14 -11.500 10Q-13.500 3 -6.500 -4Q-9.500 -9 -11 -20Z', INK_OF.cay) + bar(-17, 16.5, 34, 4.6, 2.3, INK_OF.cay) + line('M-5.500 -14.500H5.500', '#FFB3A6', 3),
  salon: `<circle r="13" fill="none" stroke="${INK_OF.salon}" stroke-width="10.500"/>` + [0, 1, 2, 3, 4, 5, 6].map(i => { const a = i * 0.9 + 0.2; return oval(+(Math.cos(a) * 13).toFixed(1), +(Math.sin(a) * 13).toFixed(1), 2.4, 1.6, '#FFF0C0') }).join(''),
  makine: oval(0, 6, 12, 10, INK_OF.makine) + oval(-14, -5, 4.6, 6, INK_OF.makine, 'transform="rotate(-24 -14 -5)"') + oval(-5, -13, 4.8, 6.4, INK_OF.makine) + oval(6, -13, 4.8, 6.4, INK_OF.makine) + oval(15, -5, 4.6, 6, INK_OF.makine, 'transform="rotate(24 15 -5)"'),
  hamam: [[-6, 4, 12], [11, -7, 8], [12, 12, 5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#BFE3FF" stroke="${INK_OF.hamam}" stroke-width="4"/>` + dot(x - r * 0.3, y - r * 0.35, r * 0.22, '#FFFFFF')).join(''),
  depo: fill('M-10 18Q-14 8 -11 -2L-17 -8Q-19 -14 -13 -13L-8 -8L-10 -17Q-9 -22 -5 -19L-2 -9L0 -20Q4 -24 6 -18L5 -8L10 -16Q15 -18 14 -12L11 -1Q14 10 9 18Q0 22 -10 18Z', INK_OF.depo),
  koro: oval(-8, 13, 8, 6, INK_OF.koro, 'transform="rotate(-20 -8 13)"') + oval(12, 9, 8, 6, INK_OF.koro, 'transform="rotate(-20 12 9)"') + fill('M-4 13V-17L20 -21V9H15.500V-12L0.500 -9.500V13Z', INK_OF.koro),
}
/** About 40 units high, centred. */
export const print = (t: Theme, size = 40, rot = 0): string => at(0, 0, PRINT[t], `rotate(${rot}) scale(${(size / 40).toFixed(3)})`)

/** One square of paper with a print on it, centred: for the strip, the bunting and the cape. */
export const stamped = (t: Theme, w: number, h = w): string =>
  bar(-w / 2, -h / 2, w, h, Math.min(8, w * 0.08), P.paper) + line(`M${-w / 2} ${-h / 2 + 4}V${h / 2 - 4}`, P.crease, 2.5, 'stroke-dasharray="5 7"') + print(t, Math.min(w, h) * 0.66)

const VOICE: Record<Theme, readonly [Instrument, string, number]> = {
  cay: ['bell', 'C5', 0.4], salon: ['pluck', 'D5', 0.5], makine: ['wood', 'E5', 0.8], hamam: ['kalimba', 'G5', 0.55], depo: ['bass', 'A3', 0.7], koro: ['choir', 'C5', 0.35],
}
/** A room's note. `up` in semitones, for repeats that climb. */
export function sing(g: Game, t: Theme, o: { up?: number; delay?: number; vol?: number } = {}): void {
  const [inst, name, vol] = VOICE[t], midi = 12 * (Number(name[1]) + 1) + { C: 0, D: 2, E: 4, G: 7, A: 9 }[name[0] as 'C']!
  g.note(inst, midi + (o.up ?? 0), { vol: vol * (o.vol ?? 1), delay: o.delay, dur: inst === 'choir' ? 0.5 : undefined })
}
