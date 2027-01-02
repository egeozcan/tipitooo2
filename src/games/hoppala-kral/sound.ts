import type { Game, Song } from '../../kit'
import type { Size } from './rules'

/** A small court that takes itself seriously: plucks and a flute. */
const COURT: Song = {
  track: 'court', bpm: 104, root: 62, scale: [0, 2, 4, 5, 7, 9, 11], chords: [0, 3, 4, 0, 5, 1, 4, 0],
  bass: 'x...x...', arp: 'x.xxx.x.', hat: '....x...', lead: 0.16, insts: { bass: 'bass', arp: 'pluck', lead: 'flute', hat: 'wood' }, vol: 0.9,
}

/** All noises that are more than one named sound. */
export class Sounds {
  constructor(private g: Game) {}
  court(): void { this.g.music(COURT) }
  /** The carpet swells to the next size. */
  swell(size: Size): void {
    this.g.sfx('gicirt', { pitch: 1.35 - size * 0.16, vol: 0.6 + size * 0.15 })
    if (size) this.g.tone({ from: 190 + size * 70, to: 250 + size * 105, dur: 0.13, vol: 0.13, wave: 'triangle' })
  }
  /** From fırt to FIRRRT, deeper by size. */
  release(size: Size): void {
    const { g } = this
    if (size === 0) { g.noise({ from: 1800, to: 900, dur: 0.1, vol: 0.12, q: 1.5 }); return }
    g.sfx('firt', { pitch: 1.35 - size * 0.18, vol: 0.55 + size * 0.15 })
    for (let i = 0; i < size * 3; i++) g.noise({ type: 'lowpass', from: 900 - size * 130, to: 300, dur: 0.05, vol: 0.12 + size * 0.03, delay: i * 0.034 })
    g.tone({ from: 230 - size * 35, to: 90, dur: 0.16 + size * 0.07, vol: 0.2, wave: 'triangle' })
  }
  /** He sets off: a whistle that rises with the size. */
  ride(size: Size): void { this.g.tone({ from: 420, to: 640 + size * 190, dur: 0.3 + size * 0.2, vol: 0.1, vib: [7, 0.02] }) }
  /** One wave swallows another: puf and a fifth. */
  merge(size: Size): void {
    const root = 55 + size * 2
    this.g.noise({ type: 'lowpass', from: 1400, to: 300, dur: 0.2, vol: 0.3 })
    this.g.note('marimba', root, { vol: 0.5 }); this.g.note('marimba', root + 7, { vol: 0.55, delay: 0.09 }); this.g.note('bell', root + 19, { vol: 0.2, delay: 0.17 })
  }
  sit(v = 1): void { this.g.sfx('pat', { vol: 0.5 * v, pitch: 1.25 }); this.g.tone({ from: 190, to: 90, dur: 0.1, vol: 0.16 * v }) }
  arch(): void { this.g.sfx('dan'); this.g.tone({ from: 210, to: 150, dur: 0.35, vol: 0.3, vib: [18, 0.05] }) }
  step(): void { this.g.sfx('pat', { pitch: 0.8 }); this.g.tone({ from: 150, to: 60, dur: 0.18, vol: 0.35 }); this.g.tone({ from: 320, to: 520, dur: 0.14, vol: 0.12, delay: 0.1, vib: [20, 0.1], wave: 'triangle' }) }
  slide(): void { this.g.tone({ from: 900, to: 220, dur: 0.42, vol: 0.14, vib: [9, 0.03] }); this.g.noise({ from: 1400, to: 500, dur: 0.4, vol: 0.1, q: 3 }) }
  tummy(): void { const { g } = this; g.sfx('gurul', { pitch: 0.7 }); [0, 0.13, 0.3, 0.42].forEach((d, i) => g.tone({ from: 90 + (i % 2) * 34, to: 64 + (i % 2) * 20, dur: 0.16, vol: 0.2, delay: d, vib: [13, 0.14] })) }
  crown(): void { const { g } = this; [76, 80, 83, 88].forEach((n, i) => g.note('bell', n, { vol: 0.3, delay: i * 0.07 })) }
  boing(pitch = 1): void { this.g.sfx('boing', { pitch: 1.3 * pitch, vol: 0.6 }); this.g.note('bell', 88, { vol: 0.14 }) }
  dimple(): void { this.g.noise({ type: 'lowpass', from: 700, to: 260, dur: 0.1, vol: 0.22 }); this.g.tone({ from: 240, to: 150, dur: 0.08, vol: 0.12 }) }
}
