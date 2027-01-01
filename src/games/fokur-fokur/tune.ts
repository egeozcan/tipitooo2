import type { Game, Song } from '../../kit'
import { hz } from '../../kit'
import type { Kind } from './ingredient-art'

/** Everybody's own six notes, all in D pentatonic, so that any order makes a tune. */
const PHRASE: Record<Kind, readonly number[]> = {
  pea: [74, 78, 74, 78, 76, 74], carrot: [62, 64, 66, 69, 66, 62], tomato: [69, 69, 66, 64, 66, 69],
  trumpet: [62, 62, 69, 69, 74, 69], top: [66, 69, 71, 74, 71, 69], ice: [78, 76, 78, 76, 78, 76], balloon: [62, 66, 69, 74, 78, 81], feather: [76, 74, 78, 71, 74, 69],
}
export const NOTES = 6
/** What the meadow hums to itself while nobody stirs. In D, like everything here. */
export const MEADOW: Song = { track: 'meadow', bpm: 80, root: 50, scale: [0, 2, 4, 7, 9], chords: [0, 0, 3, 4], bass: 'x.......', arp: '..x...x.', lead: 0.08, insts: { arp: 'kalimba', lead: 'kalimba' }, vol: 0.5 }
/** One note per so many degrees of stirring. */
export const NOTE_EVERY = 40

/** All music comes from the stirring: an accordion over a soft drone, and the same backwards. */
export class Tune {
  private drone: { set: (s: { pitch?: number; vol?: number }) => void; stop: () => void }[] = []
  private droneAt = 0
  constructor(private g: Game) {}
  /** A note of the tape. Backwards it swells and is cut off, as on a tape that runs the wrong way. */
  note(kind: Kind | null, index: number, back: boolean): void {
    const midi = kind ? PHRASE[kind][Math.max(0, Math.min(NOTES - 1, index))] : [62, 69, 66, 69, 62, 64][((index % 6) + 6) % 6]
    if (!back) { this.g.note('accordion', midi, { dur: 0.24, vol: 0.42 }); this.g.note('pluck', midi - 12, { vol: 0.16 }); return }
    const f = hz(midi)
    for (const [detune, vol] of [[1, 0.1], [1.008, 0.08]]) this.g.tone({ wave: 'sawtooth', from: f * detune, dur: 0.24, attack: 0.216, vol, lp: 2300 })
    this.g.tone({ wave: 'triangle', from: f / 2, dur: 0.24, attack: 0.216, vol: 0.08 })
  }
  /** A note of a performance; `up` = octaves above the big pot. */
  play(kind: Kind, index: number, up: number, vol = 1): void {
    const midi = PHRASE[kind][index]
    if (up) { this.g.note('kalimba', midi + 12 * up, { vol: 0.42 * vol }); this.g.note('accordion', midi + 12, { dur: 0.1, vol: 0.14 * vol }) }
    else { this.g.note('accordion', midi, { dur: 0.16, vol: 0.45 * vol }); this.g.note('pluck', midi - 12, { vol: 0.25 * vol }) }
  }
  /** The beat below "all together": six steps. */
  groove(index: number, up: number, vol = 1): void {
    this.g.note('darbuka', index % 3 === 0 ? 'C3' : 'G3', { vol: (index % 3 === 0 ? 0.4 : 0.2) * vol })
    if (index % 2 === 0) for (const n of [62, 66, 69]) this.g.note('accordion', n + 12 * up, { dur: 0.12, vol: 0.16 * vol })
    if (index % 6 === 0) this.g.note('bass', 38, { vol: 0.5 * vol })
  }
  /** The drone hums while somebody stirs. Called in every frame with the speed of the stirring, 0…1. */
  hum(speed: number): void {
    const now = this.g.clock.now
    if (speed > 0.04) { this.droneAt = now; if (!this.drone.length) this.drone = [this.g.steady({ wave: 'triangle', pitch: hz(50), vol: 0.001 }), this.g.steady({ wave: 'triangle', pitch: hz(57), vol: 0.001 })] }
    else if (this.drone.length && now - this.droneAt > 0.4) { for (const d of this.drone) d.stop(); this.drone = [] }
    this.drone.forEach((d, i) => d.set({ vol: Math.min(1, speed) * (i ? 0.035 : 0.055) }))
  }

  // ------------------------------------------------------------------ noises

  scratch(): void { this.g.noise({ from: 700, to: 3600, q: 5, dur: 0.07, vol: 0.2 }); this.g.noise({ from: 3200, to: 600, q: 5, dur: 0.09, vol: 0.18, delay: 0.07 }) }
  /** A splash, or one that runs backwards. */
  splash(back: boolean, vol = 1): void {
    if (!back) { this.g.sfx('splash', { vol: 0.7 * vol }); this.g.sfx('bubble', { pitch: 0.7, vol }); return }
    this.g.noise({ from: 500, to: 2200, q: 0.8, dur: 0.3, attack: 0.27, vol: 0.28 * vol }); this.g.tone({ from: 300, to: 1100, dur: 0.16, delay: 0.14, attack: 0.14, vol: 0.25 * vol })
  }
  /** Copper. */
  dong(pitch = 1, vol = 1): void {
    for (const [f, v, d] of [[146, 0.3, 1.5], [233, 0.16, 1.1], [371, 0.13, 0.8], [602, 0.07, 0.5]]) this.g.tone({ from: f * pitch, to: f * pitch * 0.985, dur: d, vol: v * vol, attack: 0.003 })
    this.g.noise({ from: 900 * pitch, q: 1.5, dur: 0.05, vol: 0.18 * vol })
  }
  /** A small, high piece of copper: lids, frozen steam, newborn saucepans. */
  tin(pitch = 1, vol = 1): void { for (const [f, v, d] of [[880, 0.16, 0.5], [2350, 0.07, 0.3], [1410, 0.07, 0.35]]) this.g.tone({ from: f * pitch, dur: d, vol: v * vol, attack: 0.002 }) }
}
