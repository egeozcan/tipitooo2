import type { Move } from '../../kit'
import type { Bath } from './bath'
import type { Potato } from './potato'

/** What the round or the playground knows about the next step. */
export interface Guide {
  /** The best next step, or null while nothing can be done. Pure: it is asked in every frame. */
  best: () => Move | null
  /** Somebody worth asking: the hand only touches him and his ropes answer. Null: show the step itself at once. */
  ask?: () => Potato | null
  /** After 3.5 quiet seconds, before any hand appears. */
  fidget?: () => void
  /** Just before the hand shows the step itself. */
  show?: () => void
}
const FIDGET = 3.5, EVERY = 5.5

/**
 * Help comes in steps: first the potatoes fidget, then the hand asks one of them, and only then it shows the answer.
 * The hand only mimes: whatever it shows, the child still has to do.
 */
export class Hints {
  private guide: Guide = { best: () => null }
  private idle = 0; private next = 6.5; private visits = 0; private fidgeted = false
  private asking: Potato | null = null

  constructor(private bath: Bath) {
    const { g } = bath
    // The kit's own timer would show the answer straight away; this class decides instead.
    g.hintAfter = Infinity
    g.nextMove(() => (this.asking ? { tap: this.face(this.asking) } : this.guide.best()))
    g.onHelp(() => { this.idle = 0; this.guide.show?.() })
    bath.onTouch = () => { this.idle = 0; this.next = 6.5; this.fidgeted = false }
    // Once may be a try; whoever drags potatoes a second time has not seen what the ropes are for.
    bath.onTug = n => { if (n >= 2) this.tried(true) }
    g.tick(dt => this.tick(dt))
  }
  /** A new situation: `first` seconds until the hand comes. */
  follow(guide: Guide, first = 6.5): void { this.guide = guide; this.idle = 0; this.next = first; this.visits = 0; this.fidgeted = false }
  /** Something was tried: from now on the hand shows the answer. `now`: at once. */
  tried(now = false): void { this.visits = Math.max(1, this.visits); this.idle = 0; this.next = now ? 1.2 : 6.5 }
  private face(p: Potato) { return { x: p.sprite.x, y: p.sprite.y - 62 } }
  private tick(dt: number): void {
    const { g } = this.bath
    if (g.finished || g.input.busy || g.isTalking || !this.guide.best()) return
    this.idle += dt
    if (this.idle > FIDGET && !this.fidgeted && this.next > FIDGET) { this.fidgeted = true; this.guide.fidget?.() }
    if (this.idle < this.next) return
    this.next = this.idle + EVERY
    this.fidgeted = false
    const p = this.visits++ ? null : this.guide.ask?.()
    if (p) {
      this.asking = p; void g.showHint(); this.asking = null
      const at = this.idle
      g.after(0.72, () => { if (this.idle >= at && p.state === 'up') { void p.sprite.wobble(8); this.bath.showRopes(p) } })
    } else { this.guide.show?.(); void g.showHint() }
  }
}
