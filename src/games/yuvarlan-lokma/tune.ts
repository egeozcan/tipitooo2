import { type Game, hz, type Song } from '../../kit'
import type { PastryId } from './pastries'

/** The wedding tune in 9/8. A dot holds the note for one more eighth. */
const TUNE = 'G4.B4.D5.B4A4G4 A4.C5.E5.C5B4A4 B4.D5.G5.F#5E5D5 C5.A4.F#4.G4..'
/** Length of the tune in eighths; one turn of the counter is exactly once through it. */
export const STEPS = 36
export const NOTES: readonly { step: number; len: number; midi: number }[] = (() => {
  const out: { step: number; len: number; midi: number }[] = []
  let step = 0
  for (const [, name, dots] of TUNE.matchAll(/([A-G]#?\d)(\.*)/g)) {
    const len = 1 + dots.length
    out.push({ step, len, midi: Math.round(69 + 12 * Math.log2(hz(name) / 440)) })
    step += len
  }
  return out
})()

/** Every guest is another instrument. */
export function playNote(g: Game, who: PastryId, midi: number, o: { vol?: number; delay?: number; music?: boolean } = {}): void {
  const v = o.vol ?? 1, { delay, music } = o
  if (who === 'lokma') { g.note('kalimba', midi + 12, { vol: 0.42 * v, delay, music }); g.note('bell', midi + 24, { vol: 0.1 * v, delay, music, dur: 0.7 }) }
  else if (who === 'profiterol') g.note('pluck', midi, { vol: 0.5 * v, delay, music })
  else if (who === 'ekler' && !music) g.tone({ wave: 'square', from: hz(midi), dur: 0.34, attack: 0.03, lp: 1500, vol: 0.13 * v, vib: [5.5, 0.006], delay })
  else if (who === 'ekler') g.note('flute', midi, { vol: 0.5 * v, delay, music, dur: 0.3 })
  else { g.note('marimba', midi, { vol: 0.45 * v, delay, music }); g.note('wood', midi, { vol: 0.35 * v, delay, music }) }
}
/** Behind the rolling tune there is only the clock of the shop: a soft bass on the root and a shaker. */
export const NIGHT_SHOP: Song = { track: 'patisserie', bpm: 84, root: 55, scale: [0, 2, 4, 5, 7, 9, 11], chords: [0, 0, 4, 0], bass: 'x.......', hat: '..x...x.', insts: { bass: 'choir', hat: 'shaker' }, vol: 0.7 }
