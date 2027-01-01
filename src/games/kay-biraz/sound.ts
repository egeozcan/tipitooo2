import type { Game, Song } from '../../kit'

/** One note per cushion: C major from C4 (1 cushion) to E5 (10). */
const NOTES = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5'] as const
/** Sleepy plucks over a ticking clock; in the listening round only the clock is left. */
export const CLOCK: Song = { bpm: 84, root: 60, scale: [0, 2, 4, 7, 9], chords: [0], hat: 'x...x...', insts: { hat: 'wood' }, vol: 0.55 }
export const PARLOUR: Song = { track: 'parlour', ...CLOCK, chords: [0, 3, 1, 4], bass: 'x.......', arp: 'x..x..x.', lead: 0.1, insts: { hat: 'wood', bass: 'bass', arp: 'pluck', lead: 'kalimba' }, vol: 0.8 }

export class Sound {
  /** Clicks are half as loud while the bell rings, so that the dings can be counted. */
  hushed = false
  constructor(private g: Game) {}

  /** The note of cushion `n` (1…10). */
  seat(n: number, vol = 0.5, delay = 0): void {
    this.g.note('marimba', NOTES[Math.max(0, Math.min(9, n - 1))], { vol, delay })
  }
  /** The sofa clicks to `n` cushions: çıt, zıp. */
  click(n: number): void {
    const v = this.hushed ? 0.5 : 1
    this.g.noise({ type: 'highpass', from: 2600, dur: 0.035, vol: 0.2 * v })
    this.g.tone({ wave: 'square', from: 420, to: 190, dur: 0.04, vol: 0.07 * v })
    this.g.sfx('zip', { pitch: 0.8 + n * 0.05, vol: 0.45 * v })
    this.seat(n, 0.6 * v, 0.03)
  }
  ding(): void { this.g.sfx('ding', { vol: 1.1 }); this.g.note('bell', 'E6', { vol: 0.12, delay: 0.02 }) }
  /** The bell or the sofa has had enough. */
  tik(): void { this.g.sfx('click', { pitch: 0.7 }); this.g.note('wood', 'C4', { vol: 0.5, delay: 0.03 }) }
  puf(): void { this.g.noise({ type: 'lowpass', from: 700, to: 240, dur: 0.16, vol: 0.32 }); this.g.sfx('drop', { pitch: 0.7, vol: 0.4 }) }
  /** Everybody has a seat: thump and a chord on tea glasses. */
  cuk(): void {
    this.g.sfx('thud', { pitch: 1.1 })
    for (const [i, n] of ['C5', 'E5', 'G5', 'C6'].entries()) this.g.note('bell', n, { vol: 0.26, delay: 0.03 + i * 0.035, dur: 0.9 })
  }
  up(high: number): void { this.g.tone({ from: 320, to: 700 + high * 4, dur: 0.38, vol: 0.18, vib: [7, 0.02] }) }
  pof(): void { this.g.noise({ type: 'lowpass', from: 900, to: 160, dur: 0.3, vol: 0.4 }); this.g.sfx('thud', { pitch: 0.8 }) }
  sip(i: number): void { this.g.sfx('hup', { pitch: 0.9 + i * 0.05 }); this.seat(i + 1, 0.28, 0.02) }
  /** Something with a doily flutters. */
  pit(): void { this.g.noise({ type: 'highpass', from: 3400, dur: 0.05, vol: 0.12 }); this.g.sfx('tap', { pitch: 0.7, vol: 0.4 }) }
}
