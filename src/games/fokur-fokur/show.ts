import type { Game } from '../../kit'
import type { Cauldron } from './cauldron'
import { RASCALS, isRascal, type Kind } from './ingredient-art'
import { NOTES, type Tune } from './tune'

export interface ShowOpts {
  /** Who was in the soup already; their habits only join in at the end. */
  before?: readonly Kind[]
  /** Seconds per ingredient. */
  step?: number
  /** Seconds of everything together at the end. */
  together?: number
  /** Octaves above the big pot. */
  up?: number
  vol?: number
  /** Everything together always lasts as long as it should. */
  savour?: boolean
  onStep?: (kind: Kind, index: number) => void
  onTogether?: () => void
  onEnd?: () => void
}
/** A new habit is easier to read while the others step back. */
const STEP_BACK = 0.4

/** A pot performs its soup: one habit after the other, piling up, and then all at once. */
export class Show {
  /** Stirring on makes it faster. */
  speed = 1
  over = false
  private t = 0; private tick = -1; private told = false
  private readonly step: number; private readonly together: number

  constructor(private g: Game, private pot: Cauldron, private tune: Tune, readonly kinds: readonly Kind[], private o: ShowOpts = {}) {
    this.step = o.step ?? 0.7; this.together = o.together ?? 1.2
    pot.quiet()
  }
  get length(): number { return this.kinds.length * this.step + this.together }
  get elapsed(): number { return this.t }
  update(dt: number): void {
    if (this.over) return
    this.t += dt * (this.told && this.o.savour ? 1 : this.speed)
    const { pot, kinds, step, o } = this, i = Math.floor(this.t / step), vol = o.vol ?? 1
    const tick = Math.floor((this.t / step) * NOTES)
    while (this.tick < tick && !this.over) {
      const n = ++this.tick, who = Math.floor(n / NOTES), kind = kinds[who]
      if (kind) {
        if (n % NOTES === 0) { pot.act(kind); o.onStep?.(kind, who) }
        this.tune.play(kind, n % NOTES, o.up ?? 0, vol)
        if (who) this.tune.groove(n, o.up ?? 0, vol * 0.5)
      } else if (this.t < this.length) { this.tune.groove(n, o.up ?? 0, vol); if (n % 2 === 0) this.tune.play(kinds[(n >> 1) % kinds.length], n % NOTES, o.up ?? 0, vol * 0.8) }
    }
    // Who is at it now is in full swing; the earlier ones step back for a moment.
    const all = [...(o.before ?? []), ...kinds], now = kinds[i], fresh = this.t - i * step < STEP_BACK
    if (now) kinds.slice(0, i).forEach(k => { if (isRascal(k)) pot.want[k] = fresh ? 0.45 : 0.8 })
    else {
      if (!this.told) { this.told = true; for (const k of RASCALS) if (all.includes(k)) pot.act(k); pot.flash('joy', this.together); o.onTogether?.() }
      if (this.t >= this.length) this.end()
    }
  }
  private end(): void { this.over = true; this.pot.quiet(); void this.pot.rig.squash(0.12); this.g.sfx('ding', { pitch: this.pot.little ? 1.5 : 1, vol: 0.6 }); this.o.onEnd?.() }
  /** Breaks it off without `onEnd`. */
  stop(): void { if (this.over) return; this.over = true; this.pot.quiet() }
}
