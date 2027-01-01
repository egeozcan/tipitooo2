import type { Game, Song } from '../../kit'
import type { Ending, Letter, Thing, Word } from './words'

/** Old Istanbul *kanto*: plucked strings, a walking bass, a snare that struts, and a cheeky flute. */
export const KANTO: Song = { track: 'kanto',
  bpm: 112, root: 62, scale: [0, 2, 3, 6, 7, 8, 11], chords: [0, 0, 3, 4, 0, 5, 4, 0], bass: 'x..xx.x.', arp: '.xx..xx.', snare: 'x.xxx.x.', kick: 'x...x...', lead: 0.24,
  insts: { bass: 'bass', arp: 'pluck', lead: 'flute', snare: 'snare', kick: 'darbuka' }, vol: 0.9,
}
/** Each word plays three notes: the first is the letter's own, the other two belong to the ending. So rhymes can be heard. */
const FIRST: Record<Letter | '', number> = { M: 60, B: 62, T: 64, F: 65, S: 67, Ş: 68, Z: 69, P: 70, V: 58, Ç: 71, Y: 72, D: 57, K: 48, '': 74 }
const LAST: Record<Ending, readonly [number, number]> = { UZ: [67, 72], AL: [69, 65], İL: [76, 79], AY: [71, 74], AŞ: [63, 60] }

export class Sound {
  constructor(private g: Game) {}

  rhyme(letter: Letter | null, ending: Ending): void {
    const [b, c] = LAST[ending]
    for (const [i, n] of [FIRST[letter ?? ''], b, c].entries()) this.g.note('marimba', n, { vol: 0.5, delay: i * 0.13, dur: i === 2 ? 0.8 : 0.4 })
  }
  /** What a block sounds like when it is touched. Nobody ever says a bare consonant. */
  letter(l: Letter): void {
    const { g } = this
    switch (l) {
      case 'M': g.tone({ wave: 'triangle', from: 165, to: 185, dur: 0.38, vol: 0.28, attack: 0.05, vib: [6, 0.02], lp: 700 }); break
      case 'B': g.sfx('bubble', { pitch: 0.75 }); g.tone({ from: 120, to: 300, dur: 0.12, vol: 0.22 }); break
      case 'T': g.note('wood', 'E4', { vol: 0.9 }); g.note('wood', 'E4', { vol: 0.5, delay: 0.09 }); break
      case 'F': g.noise({ type: 'bandpass', from: 2200, to: 900, dur: 0.28, vol: 0.28, attack: 0.02, q: 0.8 }); break
      case 'V': g.sfx('whoosh'); g.tone({ wave: 'sawtooth', from: 120, to: 170, dur: 0.3, vol: 0.05, lp: 900 }); break
      case 'Z': g.tone({ wave: 'sawtooth', from: 205, to: 225, dur: 0.36, vol: 0.09, vib: [28, 0.06], lp: 2400 }); break
      case 'S': g.noise({ type: 'highpass', from: 5600, dur: 0.36, vol: 0.2, attack: 0.04 }); break
      case 'Ş': g.noise({ type: 'bandpass', from: 1700, to: 2600, dur: 0.6, vol: 0.3, attack: 0.18, q: 0.7 }); break
      case 'P': g.sfx('pop', { pitch: 0.9 }); g.noise({ type: 'lowpass', from: 900, dur: 0.06, vol: 0.3 }); break
      case 'D': g.note('tom', 'A2', { vol: 0.9 }); g.note('tom', 'E2', { vol: 0.6, delay: 0.11 }); break
      case 'Ç': g.noise({ type: 'highpass', from: 6500, dur: 0.55, vol: 0.2, attack: 0.003 }); g.note('hat', 'C4', { vol: 0.7 }); break
      case 'Y': g.sfx('boing', { pitch: 1.35, vol: 0.9 }); break
      case 'K': [0, 0.05, 0.12].forEach(d => g.noise({ from: 2600, to: 1100, dur: 0.04, vol: 0.3, delay: d, q: 2.4 })); break
    }
  }
  /** Wood clicks into the sign. */
  tak(): void { this.g.note('wood', 'C4', { vol: 1 }); this.g.sfx('snap', { vol: 0.8 }); this.g.noise({ type: 'lowpass', from: 420, dur: 0.07, vol: 0.3 }) }
  tok(vol = 0.7): void { this.g.note('wood', 'G3', { vol }); this.g.note('wood', 'E3', { vol: vol * 0.55, delay: 0.1 }) }
  pof(): void { this.g.noise({ type: 'lowpass', from: 1500, to: 190, dur: 0.34, vol: 0.34 }); this.g.sfx('thud', { pitch: 1.2, vol: 0.5 }); this.g.note('bell', 'C7', { vol: 0.08, delay: 0.05 }) }
  pat(vol = 1): void { this.g.noise({ type: 'bandpass', from: 1300, to: 480, dur: 0.1, vol: 0.34 * vol, q: 0.8 }); this.g.sfx('thud', { pitch: 1.5, vol: 0.7 * vol }) }
  gum(): void { this.g.sfx('thud', { pitch: 0.7 }); this.g.noise({ type: 'lowpass', from: 260, to: 70, dur: 0.4, vol: 0.34 }); this.g.note('tom', 'C2', { vol: 0.7 }) }
  fis(): void { this.g.noise({ type: 'highpass', from: 3400, to: 7000, dur: 0.24, vol: 0.14, attack: 0.02 }); this.g.sfx('sparkle', { pitch: 1.2, vol: 0.5 }) }
  reel(i: number): void { this.g.sfx('click', { pitch: 0.8 + (i % 4) * 0.12 }); this.g.note('wood', 62 + (i % 3) * 2, { vol: 0.4 }) }
  /** A thing hits the boards: each with a noise of its own. */
  land(w: Word, vol = 0.8): void {
    const { g } = this
    const own: Partial<Record<Thing, () => void>> = {
      muz: () => g.sfx('squish', { vol }), buz: () => { g.note('bell', 'G6', { vol: 0.2 * vol }); g.sfx('crunch', { pitch: 1.5, vol: 0.4 * vol }) }, tuz: () => g.noise({ type: 'highpass', from: 5000, dur: 0.24, vol: 0.2 * vol }),
      fil: () => g.sfx('fil', { vol }), zil: () => { g.note('bell', 'E6', { vol: 0.24 * vol }); g.note('bell', 'E6', { vol: 0.2 * vol, delay: 0.1 }) }, pil: () => g.sfx('cizz', { vol }), ay: () => g.sfx('sparkle', { vol: 0.6 * vol }),
      tay: () => { [0, 0.09, 0.18].forEach(d => g.note('wood', 'D4', { vol: 0.7 * vol, delay: d })); g.sfx('kisneme', { vol: 0.8 * vol }) }, çay: () => g.note('bell', 'B5', { vol: 0.3 * vol }), yay: () => g.sfx('boing', { vol }), bal: () => g.sfx('squish', { pitch: 0.65, vol }),
      sal: () => g.sfx('splash', { vol: 0.6 * vol }), şal: () => g.sfx('rustle', { vol }), taş: () => this.gum(),
    }
    own[w as Thing]?.()
  }
}
