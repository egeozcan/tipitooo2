import type { Game, Pt } from '../../kit'

/** What a finger has hold of. `up` hears whether it was just a tap. */
export interface Grip {
  move?: (p: Pt) => void
  up?: (tap: boolean) => void
  /** Things the guard waits for: he does not come while one of them is being moved. */
  busy?: boolean
}
/** Something that reacts at once and does not hold the finger. */
export const DONE: Grip = {}

/**
 * All touches go through one surface, because limbs of neighbours cross and the nearest one must win.
 * A finger on nothing gives way at once, a finger at rest after 0.6 s.
 */
export class Touch {
  pick: (p: Pt) => Grip | null = () => null
  private grip: Grip | null = null
  private start: Pt = { x: 0, y: 0 }
  private anchor: Pt = this.start
  private movedAt = 0
  private tap = true

  constructor(private g: Game) {
    g.surface({
      down: p => {
        this.start = this.anchor = p; this.movedAt = g.clock.now; this.tap = true
        const grip = this.pick(p)
        if (!grip) { g.fx.ring(p.x, p.y, 46, '#FFFFFF', 0.35); g.sfx('toy', { pitch: 0.8, vol: 0.5 }) }
        if (grip?.move || grip?.up) this.grip = grip
        else g.input.release()
      },
      move: p => {
        if (Math.hypot(p.x - this.start.x, p.y - this.start.y) > 14) this.tap = false
        if (Math.hypot(p.x - this.anchor.x, p.y - this.anchor.y) > 10) { this.anchor = p; this.movedAt = g.clock.now }
        this.grip?.move?.(p)
      },
      up: () => this.drop(),
    })
  }
  private get resting(): boolean { return this.g.clock.now - this.movedAt > 0.6 }
  /** Is a finger moving something the guard waits for? */
  get working(): boolean { return !!this.grip?.busy && !this.resting }
  get holding(): boolean { return !!this.grip }
  /** Take the thing out of the finger's hand. */
  drop(): void {
    const { grip } = this
    this.grip = null
    grip?.up?.(this.tap && !this.resting)
  }
}
