import type { Pt } from '../../kit'

/** A heading is measured between points this far apart. */
const CHORD = 24
/** A bend sharper than this may be a scribble. */
const KINK = 100
/** And this is a finger going straight back. */
const BACK = 165
/** So far a finger only sloshes; then the turn so far is credited. */
const SLOSH = 60
const wrap = (a: number): number => ((((a + 180) % 360) + 360) % 360) - 180

/**
 * Reads how far a finger has circled, wherever it does so and whatever shape the circle has: it adds up how its heading changes.
 * Zigzags come to nothing. Clockwise is positive.
 */
export class StirReader {
  private from: Pt | null = null
  private last: Pt | null = null
  private heading: number | null = null
  private lastKink = 0
  private way = 0
  private held = 0
  private bent = false

  start(p: Pt): void { this.from = this.last = p; this.heading = null; this.lastKink = 0; this.way = 0; this.held = 0; this.bent = false }
  /** Degrees turned since the last call. */
  move(p: Pt): number {
    if (!this.from || !this.last) { this.start(p); return 0 }
    this.way += Math.hypot(p.x - this.last.x, p.y - this.last.y); this.last = p
    const dx = p.x - this.from.x, dy = p.y - this.from.y
    if (Math.hypot(dx, dy) < CHORD) return 0
    const now = (Math.atan2(dy, dx) * 180) / Math.PI
    let turn = this.heading === null ? 0 : wrap(now - this.heading)
    // The very first stretch had nothing to be compared with: the first bend counts for it, too.
    if (!this.bent && turn) { this.bent = true; if (Math.abs(turn) < KINK / 2) turn *= 2 }
    this.heading = now; this.from = p
    if (Math.abs(turn) > KINK) {
      // The sharp ends of a flat oval all bend the same way, the corners of a zigzag alternately.
      const way = Math.sign(turn), again = way === this.lastKink
      this.lastKink = way
      if (!again || Math.abs(turn) > BACK) turn = 0
    }
    this.held += turn
    if (this.way < SLOSH) return 0
    const out = this.held
    this.held = 0
    return out
  }
  /** Where a finger that circles `sign`-wise now stands on its circle, in degrees; null before it is known. */
  angle(sign: number): number | null { return this.heading === null ? null : this.heading - sign * 90 }
}
