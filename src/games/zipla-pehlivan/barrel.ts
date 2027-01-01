import type { Game } from '../../kit'
import type { Shape } from './shapes'

/** One step of the tune per this many degrees: a red button goes by once per bar. */
export const STEP = 7.5
// Eight bars of a wheezy waltz, six steps each: melody, bass and chord.
const TUNE = [76, 0, 79, 0, 76, 0, 72, 0, 76, 0, 79, 0, 81, 0, 0, 79, 77, 0, 76, 0, 0, 0, 67, 0, 74, 0, 77, 0, 74, 0, 71, 0, 74, 0, 77, 0, 79, 77, 76, 0, 74, 0, 72, 0, 0, 0, 67, 0]
const BASS = [48, 48, 53, 48, 43, 43, 43, 48]
const CHORD = [[64, 67], [64, 67], [65, 69], [64, 67], [62, 65], [62, 65], [59, 65], [64, 67]]

/** The barrel organ. It has no clock of its own: the turning wheel plays it, in either direction and at any speed. */
export class Barrel {
  private step: number | null = null
  private played = -1
  /** 0 = silent, for the moment in which everybody holds his breath. */
  level = 1
  constructor(private g: Game) {}

  turn(rot: number): void {
    const s = Math.floor(rot / STEP)
    if (this.step === null) this.step = s
    if (s === this.step) return
    this.step = s
    const now = this.g.clock.now
    if (now - this.played < 0.055 || this.level <= 0) return
    this.played = now
    const i = ((s % 48) + 48) % 48, bar = Math.floor(i / 6), beat = i % 6, vol = this.level
    if (TUNE[i]) this.g.note('accordion', TUNE[i], { dur: 0.24, vol: 0.34 * vol, music: true })
    if (beat === 0) this.g.note('bass', BASS[bar], { vol: 0.5 * vol, music: true })
    else if (beat === 2 || beat === 4) for (const n of CHORD[bar]) this.g.note('organ', n, { dur: 0.12, vol: 0.2 * vol, music: true })
  }
  /** Dough read like a punched card. */
  read(shape: Shape): void {
    const { g } = this
    if (shape === 'hill') g.note('organ', 72, { dur: 0.22, vol: 0.5 })
    else if (shape === 'bump') { g.note('brass', 60, { dur: 0.34, vol: 0.5 }); g.note('brass', 64, { dur: 0.34, vol: 0.35 }) }
    else if (shape === 'spike') g.tone({ from: 1300, to: 2300, dur: 0.32, vol: 0.14, vib: [22, 0.03] })
    else g.tone({ wave: 'sawtooth', from: 120, to: 74, dur: 0.34, vol: 0.2, vib: [26, 0.12], lp: 700 })
  }
}
