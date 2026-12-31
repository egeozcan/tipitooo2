import type { Game } from '../../kit'
import { ALL, BLUE, RED, YELLOW, type Mask } from './light'

/** Every blind has its own springy pitch. */
const SPRING = [0.8, 1, 1.28]

export const pullTick = (g: Game, f: number) => g.sfx('click', { pitch: 0.7 + f * 0.9, vol: 0.55 })
/** The spring takes the blind: a rising flutter. */
export function flutter(g: Game, blind: number): void {
  const p = SPRING[blind]
  for (let i = 0; i < 9; i++) g.noise({ type: 'bandpass', from: (700 + i * 260) * p, q: 2.4, dur: 0.045, vol: 0.2, delay: i * 0.034 })
  g.tone({ wave: 'triangle', from: 220 * p, to: 900 * p, dur: 0.32, vol: 0.12 })
}
export const zip = (g: Game, blind: number) => {
  g.tone({ from: 420 * SPRING[blind], to: 1150 * SPRING[blind], dur: 0.12, vol: 0.2 })
  g.tone({ wave: 'triangle', from: 1150 * SPRING[blind], to: 760 * SPRING[blind], dur: 0.12, vol: 0.12, delay: 0.1, vib: [22, 0.12] })
}
export const railClick = (g: Game) => { g.note('wood', 'G5', { vol: 0.7 }); g.note('bell', 'E6', { vol: 0.12, dur: 0.3 }) }
export const land = (g: Game, blind: number) => { g.sfx('thud', { pitch: 1.5 * SPRING[blind], vol: 0.6 }); g.sfx('zip', { pitch: 0.7 * SPRING[blind], vol: 0.4 }) }
export const stretch = (g: Game, f: number) => g.sfx('creak', { pitch: 1.3 + f, vol: 0.9 })
export const lampOff = (g: Game) => { g.sfx('click', { pitch: 0.5 }); g.tone({ from: 300, to: 90, dur: 0.3, vol: 0.14 }) }
export const slipperStep = (g: Game, i: number) => { g.noise({ from: 1500 + (i % 2) * 500, q: 1.6, dur: 0.05, vol: 0.3 }); g.tone({ from: 300 + (i % 2) * 90, to: 190, dur: 0.06, vol: 0.16 }) }
export const brassChord = (g: Game) => {
  ['C4', 'E4', 'G4', 'C5'].forEach((n, i) => g.note('brass', n, { vol: 0.2, dur: 0.9, delay: i * 0.05 }))
  g.note('bell', 'C6', { vol: 0.3, delay: 0.2 }); g.note('bell', 'G6', { vol: 0.2, delay: 0.3 })
}
export const boom = (g: Game) => { g.tone({ from: 95, to: 32, dur: 0.6, vol: 0.35 }); g.noise({ type: 'lowpass', from: 420, dur: 0.35, vol: 0.3 }) }
export const wheels = (g: Game, vol = 0.3) => [0, 0.09, 0.3, 0.39].forEach((d, i) => g.note('tom', i % 2 ? 40 : 43, { vol, delay: d }))
export const glassTap = (g: Game) => g.note('bell', g.rnd.pick(['C6', 'D6', 'E6', 'G6']), { vol: 0.2, dur: 0.4 })
export const wallKnock = (g: Game) => { g.sfx('thud', { pitch: 1.3, vol: 0.5 }); g.tone({ wave: 'triangle', from: 210, to: 180, dur: 0.25, vol: 0.12 }) }
export const quack = (g: Game) => [0, 0.17].forEach(d => g.tone({ wave: 'sawtooth', from: 560, to: 330, dur: 0.13, vol: 0.16, delay: d, lp: 1500 }))

/** Who has just come in? */
export function arrival(g: Game, m: Mask): void {
  switch (m) {
    case RED: g.sfx('lav'); return
    case YELLOW: g.sfx('ari'); return
    case BLUE: g.sfx('splash', { vol: 0.8 }); g.sfx('bubble', { pitch: 1.2 }); return
    case RED | YELLOW: g.sfx('deve'); return
    case YELLOW | BLUE: g.sfx('maymun'); return
    case RED | BLUE: ['C4', 'G4', 'C5', 'E5', 'G5'].forEach((n, i) => g.note('organ', n, { vol: 0.16, dur: 0.1, delay: i * 0.07 })); g.note('kick', 60, { vol: 0.5 }); return
    case ALL: g.sfx('horlama', { vol: 0.8 }); g.sfx('miyav', { vol: 0.6 })
  }
}
