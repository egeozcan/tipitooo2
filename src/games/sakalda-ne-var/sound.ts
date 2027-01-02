import type { Game } from '../../kit'
import type { ThingId } from './things'

/** D major pentatonic from D3 at the chin to D5 at the tips: the beard is a harp. */
const STRINGS = [50, 52, 54, 57, 59, 62, 64, 66, 69, 71, 74]

/** One string of the harp: dull in uncombed hair, clear where the comb has been. */
export function pluck(g: Game, y: number, dark: boolean): void {
  const midi = STRINGS[Math.max(0, Math.min(STRINGS.length - 1, Math.round((y / 450) * (STRINGS.length - 1))))]
  if (dark) { g.note('marimba', midi, { dur: 0.16, vol: 0.42 }); g.noise({ type: 'highpass', from: 2600, dur: 0.05, vol: 0.05 }) }
  else { g.note('pluck', midi, { dur: 0.55, vol: 0.46 }); g.note('kalimba', midi + 12, { dur: 0.5, vol: 0.14 }) }
}
/** What each thing says when it shows its end or is asked. */
export function voiceOf(g: Game, id: ThingId, vol = 1): void {
  switch (id) {
    case 'bike': g.sfx('vin', { vol: 0.8 * vol }); g.note('bell', 88, { vol: 0.3 * vol, delay: 0.1 }); g.note('bell', 88, { vol: 0.3 * vol, delay: 0.24 }); break
    case 'pin': for (const d of [0, 0.14]) g.note('wood', 62, { vol: 0.9 * vol, delay: d }); break
    case 'anchor': g.sfx('thud', { vol: vol }); g.note('bell', 50, { vol: 0.3 * vol, dur: 0.9, delay: 0.03 }); break
    case 'umbrella': g.noise({ from: 900, to: 300, dur: 0.12, vol: 0.3 * vol, q: 0.8 }); g.noise({ from: 2400, to: 1200, dur: 0.14, vol: 0.16 * vol, delay: 0.09 }); break
    case 'tuba': g.note('brass', 38, { dur: 0.3, vol: 0.6 * vol }); g.note('brass', 45, { dur: 0.35, vol: 0.5 * vol, delay: 0.3 }); break
    case 'gramophone': [62, 69, 69, 66].forEach((n, i) => g.note('accordion', n, { dur: 0.17, vol: 0.4 * vol, delay: i * 0.17 })); g.noise({ type: 'highpass', from: 4000, dur: 0.7, vol: 0.03 * vol }); break
    case 'phone': g.sfx('zir', { vol }); break
  }
}
/** Brushes and a bass in D under the child's melody. */
export const BRUSHES = { bpm: 92, root: 62, scale: [0, 2, 4, 7, 9], chords: [0, 0, 3, 2], bass: 'x..x..x.', hat: 'x.xxx.xx', snare: '..x...x.', insts: { hat: 'shaker', snare: 'shaker' }, vol: 0.9, track: 'barber' } as const
