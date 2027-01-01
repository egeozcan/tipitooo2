import type { Game, Song } from '../../kit'

const BPM = 75
/** Seconds per beat and per bar of four; one snore lasts one bar. */
export const BEAT = 60 / BPM, BAR = BEAT * 4

const LULLABY: Song = { track: 'lullaby',
  bpm: BPM, root: 60, scale: [0, 2, 4, 5, 7, 9, 11], chords: [0, 3, 0, 4], bass: 'x...x...', arp: '..x...xx', lead: 0.07,
  insts: { arp: 'pluck', lead: 'kalimba' }, vol: 0.9,
}

/** The slow beat that music, snores and shoves share. */
export class Beat {
  /** Beats since the start; `t` is the place in the bar, 0 … 4. */
  now = 0
  private hooks = new Set<(beat: number) => void>()
  private tune = false
  private heard = false

  constructor(private g: Game) {
    g.tick(dt => {
      const before = Math.floor(this.now)
      this.now += dt / BEAT
      const after = Math.floor(this.now)
      if (after !== before) for (const fn of [...this.hooks]) fn(after % 4)
      // The song starts 0.15 s after the call, so it is asked for a little ahead of the bar line.
      if (this.tune && this.t > 4 - 0.15 / BEAT) { this.tune = false; g.music(LULLABY) }
    })
  }
  get t(): number { return this.now % 4 }
  /** Called at every beat with its number in the bar, 0 … 3. */
  on(fn: (beat: number) => void): () => void { this.hooks.add(fn); return () => { this.hooks.delete(fn) } }
  /** Start the lullaby on the next bar line, in step with the snores. */
  play(): void { this.tune = true }
  hush(): void { this.tune = false; this.g.music(null) }
  /** Sound only works from the first touch on, so that is when song and snores have to meet. */
  touched(): void { if (!this.heard) { this.heard = true; this.play() } }
}
