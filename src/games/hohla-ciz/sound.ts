import type { Game, Pt, Song } from '../../kit'
import { GH } from './glass'

/** Vibraphone and double bass on a rainy evening; the shaker is the wipers. */
const RIDE: Song = { track: 'ride', bpm: 84, root: 57, scale: [0, 2, 4, 7, 9], chords: [0, 3, 1, 4], bass: 'x..x..x.', arp: 'x...x.x.', hat: '..x...x.', lead: 0.12, insts: { arp: 'bell', bass: 'bass', lead: 'kalimba', hat: 'shaker' }, vol: 0.85 }
const TUNNEL: Song = { track: 'tunnel', bpm: 84, root: 45, scale: [0, 2, 4, 7, 9], chords: [0, 0, 3, 3], bass: 'x..x..x.', arp: '....x...', insts: { arp: 'choir', bass: 'bass' }, vol: 0.6 }
const FINALE: Song = { track: 'bells', bpm: 92, root: 60, scale: [0, 2, 4, 7, 9], chords: [0, 3, 1, 4], bass: 'x...x...', arp: 'x.x.x.x.', hat: '..x...x.', lead: 0.25, insts: { arp: 'bell', lead: 'bell', bass: 'choir', hat: 'shaker' }, vol: 0.9 }
const STEPS = [57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84]

/** Everything the window sounds like. Lines squeak in tune with the music, higher towards the top. */
export class Sound {
  private squeak: ReturnType<Game['steady']> | null = null
  private rub: ReturnType<Game['steady']> | null = null
  private at = 0
  private chirpAt = 0
  private since = 0
  private dots = 0
  constructor(private g: Game) {}
  music(what: 'ride' | 'tunnel' | 'finale'): void { this.g.music({ ride: RIDE, tunnel: TUNNEL, finale: FINALE }[what]) }

  private note(y: number): number { return STEPS[Math.max(0, Math.min(STEPS.length - 1, Math.round((1 - y / GH) * (STEPS.length - 1))))] }
  private freq(y: number): number { return 440 * 2 ** ((this.note(y) - 69) / 12) }
  /** Finger on wet glass. After a quarter of a minute without a break the squeak gets softer. */
  start(p: Pt, wool: boolean): void {
    this.stop()
    if (this.g.clock.now - this.at > 2) this.since = this.g.clock.now
    this.at = this.g.clock.now
    this.rub = this.g.steady({ wave: 'wind', pitch: wool ? 420 : 2300, vol: 0 })
    if (!wool) this.squeak = this.g.steady({ wave: 'sine', pitch: this.freq(p.y), vol: 0 })
  }
  /** `speed` in glass units per second. */
  follow(p: Pt, speed: number, wool: boolean): void {
    const now = this.at = this.g.clock.now, tired = now - this.since > 15 ? 0.45 : 1, v = Math.min(1, speed / 700)
    this.rub?.set({ pitch: (wool ? 340 : 1900) + v * (wool ? 420 : 1500), vol: v * (wool ? 0.2 : 0.05) })
    if (!this.squeak) return
    this.squeak.set({ pitch: this.freq(p.y) * (1 + Math.sin(now * 46) * 0.018), vol: v * 0.045 * tired })
    if (now - this.chirpAt > 0.17 && v > 0.25) {
      this.chirpAt = now
      const f = this.freq(p.y)
      this.g.tone({ wave: 'sine', from: f * 1.5, to: f * 2, dur: 0.07, vol: 0.035 * tired }); this.g.note('kalimba', this.note(p.y), { vol: 0.24 * tired })
    }
  }
  idle(): void { this.squeak?.set({ vol: 0 }); this.rub?.set({ vol: 0 }) }
  stop(): void { this.squeak?.stop(); this.rub?.stop(); this.squeak = this.rub = null }
  /** Gıc! Every dot of a mashing hand plays the next note. */
  dot(p: Pt): void {
    const n = this.note(p.y) + [0, 7, 4, 12, 9, 5][this.dots++ % 6]
    this.g.note('marimba', n, { vol: 0.4 }); this.g.tone({ from: 900, to: 1500, dur: 0.06, vol: 0.1 })
  }
  drip(split = false): void { this.g.sfx('drip'); if (split) this.g.sfx('bubble', { pitch: 1.6 }) }
  /** Din-don! */
  bell(): void { this.g.note('bell', 'E5', { vol: 0.6 }); this.g.note('bell', 'C5', { vol: 0.6, delay: 0.28 }); this.g.sfx('click') }
  dull(): void { this.g.tone({ wave: 'triangle', from: 210, to: 160, dur: 0.12, vol: 0.28 }); this.g.sfx('click', { pitch: 0.6 }) }
  tok(): void { this.g.note('wood', 'E4', { vol: 0.5 }) }
  knock(): void { this.g.note('wood', 'A4', { vol: 0.8 }); this.g.note('wood', 'A4', { vol: 0.8, delay: 0.15 }) }
  car(): void { this.g.sfx('vinn', { pitch: this.g.rnd.float(0.85, 1.15) }); this.g.tone({ wave: 'sawtooth', from: 90, to: 190, dur: 0.5, vol: 0.07, lp: 700 }); this.g.tone({ wave: 'sawtooth', from: 190, to: 80, dur: 0.6, vol: 0.07, lp: 700, delay: 0.5 }) }
  rocket(): void { this.g.tone({ from: 700, to: 2400, dur: 0.42, vol: 0.09, vib: [18, 0.03] }) }
  burst(big: boolean): void {
    if (big) this.g.sfx('fisek', { pitch: this.g.rnd.float(0.8, 1.25) })
    for (let i = 0; i < (big ? 6 : 2); i++) this.g.note('bell', STEPS[(5 + i * 2 + this.g.rnd.int(0, 1)) % STEPS.length] + 12, { vol: 0.13, delay: 0.05 + i * 0.07 })
  }
}
