import type { Game, Instrument } from '../../kit'
import { ALL, BLUE, RED, YELLOW, type Mask } from './light'

interface Voice { inst: Instrument; notes: string; vol: number; dur?: number; drum?: Instrument; beat?: string }
/** One bar pair, 16 steps, C pentatonic: every light plays its own part, and all of them fit together. */
const PART: Record<Mask, Voice> = {
  0: { inst: 'bell', notes: 'E5 - - G5 - - A5 - G5 - - E5 - - D5 -', vol: 0.13, dur: 0.9 },
  [RED]: { inst: 'bass', notes: 'C3 - C3 - - A2 - G2 C3 - C3 - - D3 - G2', vol: 0.3, drum: 'tom', beat: 'x..x..x.x..x..xx' },
  [YELLOW]: { inst: 'accordion', notes: 'C5 E5 - G5 - E5 C5 - D5 E5 - A5 - G5 E5 -', vol: 0.14, dur: 0.12 },
  [BLUE]: { inst: 'marimba', notes: 'C4 G4 C5 G4 D4 A4 D5 A4 E4 G4 C5 G4 D4 A4 G4 A4', vol: 0.2 },
  [RED | YELLOW]: { inst: 'pluck', notes: 'A3 - C4 D4 - E4 - A4 G4 - E4 D4 - C4 - A3', vol: 0.22 },
  [YELLOW | BLUE]: { inst: 'kalimba', notes: 'G4 - A4 - C5 - A4 G4 - E4 G4 - A4 - G4 -', vol: 0.18, drum: 'wood', beat: 'x.xx.x.xx.xx.xx.' },
  [RED | BLUE]: { inst: 'bass', notes: 'C2 C3 - C3 C2 C3 - C3 A1 A2 - A2 G1 G2 - G2', vol: 0.34, dur: 0.16, drum: 'hat', beat: '..x...x...x...xx' },
  [ALL]: { inst: 'choir', notes: 'C3 - - - - - - - G2 - - - - - - -', vol: 0.12, dur: 1.9, drum: 'flute', beat: '........x.......' },
}
const STEP = 0.3
/** Music comes out quieter than effects, and here the tune is half of the picture. */
const LOUD = 1.5

/** The light is the tune: what plays follows the blinds at once, always in time. */
export class Tune {
  /** One entry per half of the window here, one per window on the bridge. */
  lights: Mask[] = [0]
  /** `turns`: the lights take turns, bar by bar (two rooms in one window). Otherwise all play together. */
  turns = false
  rolling = false
  private step = 0
  private next = 0
  constructor(private g: Game) {
    this.next = g.clock.now + 0.2
    g.tick((_, now) => {
      while (this.next < now + 0.1) { this.play(Math.max(0, this.next - now)); this.step = (this.step + 1) % 16; this.next += STEP }
    })
  }
  private play(delay: number): void {
    const { g, step } = this, half = step < 8 ? 0 : 1
    const now = this.turns ? [this.lights[half % this.lights.length]] : [...new Set(this.lights)]
    for (const m of now) {
      const v = PART[m], n = v.notes.split(' ')[step], vol = (v.vol * LOUD) / Math.sqrt(now.length)
      if (n !== '-') g.note(v.inst, n, { vol, dur: v.dur, delay, music: true })
      if (v.beat?.[step] === 'x') {
        // The flute is the tail of a snore: two whistled notes, going up.
        if (v.drum === 'flute') { g.note('flute', 'D6', { vol: 0.12 * LOUD, dur: 0.2, delay, music: true }); g.note('flute', 'A6', { vol: 0.1 * LOUD, dur: 0.34, delay: delay + 0.2, music: true }) }
        else g.note(v.drum!, 'C3', { vol: vol * 0.8, delay, music: true })
      }
    }
    if (this.rolling && step % 4 < 2) g.note('tom', step % 2 ? 38 : 41, { vol: 0.13 * LOUD, delay, music: true })
  }
}
