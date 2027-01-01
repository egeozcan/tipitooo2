import { ease, type Game, type Song } from '../../kit'
import type { Figure } from './figure'
import { FEET, type Pose } from './rig'

/** The museum by day: a slow clock and a few drops of celesta. */
const DAY: Song = { track: 'museum', bpm: 60, root: 69, scale: [0, 2, 4, 7, 9], chords: [0, 3, 1, 4], arp: 'x.....x.', hat: 'x...x...', lead: 0.08, insts: { arp: 'bell', lead: 'kalimba', hat: 'wood' }, vol: 0.8 }
export const BEAT = 60 / 104

// Two bars of eighth notes in A hicaz. Darbuka: düm tek tek, düm tek.
const DRUM = 'D.TTD.T.D.TTD.TT'
const BASS = [45, 0, 0, 45, 46, 0, 49, 0, 50, 0, 49, 0, 46, 0, 45, 0]
const TUNE = [69, 0, 70, 73, 74, 73, 70, 0, 73, 0, 70, 69, 70, 0, 69, 0, 76, 0, 77, 76, 74, 0, 73, 0, 74, 73, 70, 73, 69, 0, 0, 0]

/** Plays the dark music and tells the dancers when a beat falls. Runs on the game clock, so eyes and ears agree. */
export class Band {
  private t = 0
  private step = -1
  private playing = false
  private waiting: { beat: number; go: () => void }[] = []
  /** The tune on top, for the big dance. */
  full = false
  onBeat: ((beat: number) => void) | null = null

  constructor(private g: Game) { g.tick(dt => this.run(dt)) }
  /** Beats since the music began, with fraction. */
  get beats(): number { return this.t / BEAT }

  day(): void { this.playing = false; this.g.music(DAY) }
  night(): void {
    if (this.playing) return
    this.g.music(null)
    this.playing = true; this.t = 0; this.step = -1
  }
  /** Resolves `n` beats from now, on the beat. */
  next(n = 1): Promise<void> {
    const beat = Math.floor(this.beats + 0.05) + n
    return new Promise(go => this.waiting.push({ beat, go }))
  }
  private run(dt: number): void {
    // Whoever waits for a beat gets it, music or not.
    if (!this.playing && !this.waiting.length) return
    this.t += dt
    const step = Math.floor((this.t / BEAT) * 2)
    if (step !== this.step) {
      this.step = step
      if (this.playing) this.sound(step)
      if (step % 2 === 0) this.onBeat?.(step / 2)
    }
    const due = this.waiting.filter(w => this.beats >= w.beat)
    if (due.length) { this.waiting = this.waiting.filter(w => !due.includes(w)); for (const w of due) w.go() }
  }
  private sound(step: number): void {
    const { g } = this, i = step % 16, d = DRUM[i]
    if (d === 'D') g.note('darbuka', 'D3', { vol: 0.5 })
    if (d === 'T') g.note('darbuka', 'A4', { vol: 0.22 })
    if (BASS[i]) g.note('bass', BASS[i], { vol: 0.34, dur: 0.24 })
    if (this.full) {
      if (step % 2) g.note('shaker', 60, { vol: 0.16 })
      const n = TUNE[step % 32]
      if (n) g.note('pluck', n, { vol: 0.24, dur: 0.3 })
    }
  }
}

/** Move all joints into a pose at once, with a little overshoot. */
export function strike(g: Game, fig: Figure, p: Pose, d = 0.26, how: keyof typeof ease = 'back'): void {
  void g.tween(fig, { armL: p.armL, armR: p.armR, head: p.head, footX: FEET[p.leg].x, footY: FEET[p.leg].y, limpL: 0, limpR: 0 }, { d, ease: how })
}
export type Step = 'sneak' | 'gobek' | 'zeybek'
/** Hips for one moment of the music. `amount` 0…1 fades the dance in and out. */
export function sway(fig: Figure, beats: number, step: Step, amount: number): void {
  const swing = Math.sin(beats * Math.PI), hit = Math.abs(Math.cos(beats * Math.PI))
  if (step === 'zeybek') {
    const slow = Math.sin((beats * Math.PI) / 2)
    fig.hipX = slow * 20 * amount; fig.lean = slow * -5 * amount; fig.hipY = (1 - Math.cos(beats * Math.PI)) * 13 * amount
  } else {
    const k = step === 'gobek' ? 1.25 : 1
    fig.hipX = swing * 24 * k * amount; fig.lean = swing * -7 * k * amount; fig.hipY = hit * 9 * amount
    fig.belly = step === 'gobek' ? Math.sin(beats * Math.PI * 8) * 0.045 * amount : 0
  }
  fig.plait = swing * -14 * amount
}
export function standStill(fig: Figure): void { fig.hipX = fig.hipY = fig.lean = fig.belly = fig.plait = 0 }
