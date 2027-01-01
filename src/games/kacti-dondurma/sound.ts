import type { Game, Song } from '../../kit'

const phrase = (notes: string) => [...notes].map(n => n + '5')
/** "Daha dün annemizin", one phrase per ribbon. The last one waits for its final C until the baby gets the ice cream. */
export const TUNE = [phrase('CCGGAAG'), phrase('FFEEDDC'), phrase('GGFFEED'), phrase('GGFFEED'), phrase('CCGGAAG'), phrase('FFEEDD')] as const
export const LAST_NOTE = 'C5'
/** A churn that goes küt küt under a sleepy plucked string. */
export const CHURN: Song = { track: 'churn',
  bpm: 92, root: 60, scale: [0, 2, 4, 7, 9], chords: [0, 0, 3, 2], kick: 'x..xx...', bass: 'x.......', arp: '..x...x.', snare: '......x.',
  insts: { kick: 'darbuka', arp: 'pluck', snare: 'wood' }, vol: 0.75,
}

/** The noises of the street. Mashing never becomes a wall: one tap noise per 0.12 s. */
export class Noises {
  private lastTap = -1
  private lastRoll = 0
  constructor(private readonly g: Game) {}

  ting(note: string, vol = 0.42): void { this.g.note('bell', note, { dur: 0.9, vol }); this.g.noise({ from: 6500, dur: 0.05, vol: 0.05 }) }
  /** The big brass bell. */
  dannn(): void {
    const { g } = this
    g.sfx('bell', { pitch: 0.25, vol: 0.9 })
    g.note('bell', 'C4', { dur: 2.2, vol: 0.55 }); g.note('bell', 'G4', { dur: 1.6, vol: 0.22 }); g.note('bell', 'C3', { dur: 1.8, vol: 0.5 })
    g.noise({ from: 2400, to: 900, dur: 0.12, vol: 0.2 })
  }
  /** The same bell, disappointed. */
  tin(): void { this.g.note('bell', 'E4', { dur: 0.5, vol: 0.2 }); this.g.tone({ from: 330, to: 240, dur: 0.4, vol: 0.1, wave: 'triangle' }) }
  knock(times = 2): void { for (let i = 0; i < times; i++) this.g.note('wood', 62, { vol: 0.9, delay: i * 0.17 }) }
  honk(pitch: number): void { this.g.sfx('dut', { pitch }) }
  aaa(pitch: number): void { this.g.sfx('aaa', { pitch, vol: 0.8 }) }
  /** The ribbon rattles as it rolls up: fırrr. `part` 0…1 of the way. */
  roll(part: number, speed: number): void {
    const now = this.g.clock.now
    if (now - this.lastRoll < 0.05 || speed < 40) return
    this.lastRoll = now
    this.g.tone({ wave: 'triangle', from: 190 + part * 170, to: 240 + part * 190, dur: 0.045, vol: Math.min(0.07, 0.025 + speed / 9000) })
  }
  squeak(level: number): void {
    const { g } = this
    for (let i = 0; i < 3; i++) g.tone({ from: 700 + level * 90 + i * 160, to: 980 + level * 90 + i * 200, dur: 0.1, vol: 0.1, delay: i * 0.1, vib: [30, 0.05] })
  }
  /** True when a tap may be heard now. */
  tapped(): boolean {
    const now = this.g.clock.now
    if (now - this.lastTap < 0.12) return false
    this.lastTap = now
    return true
  }
}
