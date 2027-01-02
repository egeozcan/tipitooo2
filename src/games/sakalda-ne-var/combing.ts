import type { Game, Pt, Sprite } from '../../kit'
import { GROOVE, Hair, inBeard, TWANG } from './hair'
import { layout, toBeard } from './layout'
import type { Hidden, Nest } from './nest'
import { combArt, fistArt } from './props'
import { pluck } from './sound'

const HOLE = { hold: 1.3, close: 0.6, keep: 0 }
/** Fingers this close to an end take hold of it; a tap may miss by more. In beard units. */
const GRIP = 46, NEAR = 85
/** A drag that starts further away from the middle than this may have been meant for the comb. */
const SURE = 26
/** Further than this and the end lets go of the beard by itself. */
const SNAP = { thing: 80, bumper: 120 }

/** A finger that has gone further than this, in stage units, did not mean to tap. */
const TAPPED = 26

/** Something in front of the hair, or beside it, that answers a mere touch. A finger that lands there and moves on wants to comb. */
export interface Front { at: (p: Pt) => boolean; press: () => void; tap?: () => void }
interface Grip { h: Hidden; from: Pt; sure: boolean; far: number }

/** The finger in the beard: combing, plucking, tugging. Dede's hand holds the comb while nobody needs it. */
export class Combing {
  readonly comb: Sprite
  /** Free play: hair stays where the comb leaves it. */
  styling = false
  /** Finished strokes of the comb. */
  strokes = 0
  /** Fingers that have landed so far: tells one stroke from the next while it lasts. */
  touches = 0
  /** Somebody else has the comb's place in Dede's hand. */
  combAway = false
  /** Returns false if this end can't leave the beard now. `sure`: the child really aimed at it. */
  onPull: (h: Hidden, sure: boolean) => boolean = () => false
  /** A touch in the hair before anything else happens; true = used up. */
  onTouch: (b: Pt) => boolean = () => false
  /** The comb moves: in beard units, and whether it goes up and down rather than sideways. */
  onComb: (b: Pt, upright: boolean, tap: boolean) => void = () => {}
  onStroke: (length: number) => void = () => {}
  /** The mice are out and somebody bothers them: with a finger, or by combing over their heads. */
  onMice: (h: Hidden, touched: boolean) => void = () => {}
  /** The gold that is held around Dede, and everything else a finger may tap. */
  gold: Front | null = null
  readonly fronts: Front[] = []
  /** A touch on one of Dede's shoes: true if there is one. */
  onShoe: (b: Pt) => boolean = () => false
  /** A touch where nothing is: the wall, the floor, an empty shelf. */
  onNothing: (p: Pt) => void = () => {}
  private fist: Sprite
  private finger: Pt | null = null
  private tilt = 0
  private grip: Grip | null = null
  private near: Hidden | null = null
  /** This touch began on the mice: they have answered it, and the rest of it leaves them in peace. */
  private patted = false
  private pressed: Front | null = null
  private landed: Pt = { x: 0, y: 0 }
  private travelled = 0
  private sinceNote = 0
  private lastNote = -1
  private creak: ReturnType<Game['steady']> | null = null

  constructor(private g: Game, private hair: Hair, private nest: Nest, private strain: (v: number) => void) {
    this.comb = g.add(combArt(), { inert: true })
    this.fist = g.add('', { inert: true })
    g.surface({ down: p => this.down(p), move: (p, q) => this.move(p, q), up: (_p, cancelled) => this.up(cancelled) })
    g.onLayout(() => {
      const s = this.side
      this.fist.draw(fistArt(s)); this.fist.at(layout(g).comb.x + s * 22, layout(g).comb.y + 16)
      if (!this.combAway) this.rest(0)
    })
    g.tick(dt => this.follow(dt))
  }
  private get side(): number { const l = layout(this.g); return Math.sign(l.comb.x - l.beard.x) }
  /** Where Dede holds things up. */
  get hand(): Pt { const l = layout(this.g); return { x: l.comb.x + 6, y: l.comb.y + 12 } }
  get busy(): boolean { return !!this.finger || !!this.grip }
  /** In the beard, or on hair that the child has combed far out of it. */
  private inHair(b: Pt, margin: number): boolean { return inBeard(b, margin) || (this.styling && this.hair.touches(b)) }

  /** Back into Dede's hand. */
  rest(d = 0.4): void {
    const { comb, g } = this, goal = { ...this.hand, scale: 0.7, rot: this.side * 28 }
    comb.moveTo(g.layers.main); this.fist.toFront()
    if (d) { void comb.to(goal, { d, ease: 'back' }); g.after(d * 0.8, () => void this.fist.squash(0.12)) } else { comb.stop(); comb.at(goal.x, goal.y); comb.scale = goal.scale; comb.rot = goal.rot }
  }
  private take(p: Pt): void {
    if (this.combAway || this.finger) { this.finger = p; return }
    this.finger = p
    this.comb.stop(); this.comb.moveTo(this.g.layers.front)
    void this.comb.to({ scale: 0.92 }, { d: 0.16, ease: 'back' })
  }
  private follow(dt: number): void {
    const f = this.finger, c = this.comb
    if (!f || this.combAway) return
    const k = 1 - Math.exp(-dt * 34), x = c.x + (f.x - c.x) * k, y = c.y + (f.y - c.y) * k
    this.tilt += (Math.max(-26, Math.min(26, (x - c.x) * 1.5)) - this.tilt) * Math.min(1, dt * 14)
    c.at(x, y); c.rot = this.tilt
  }

  private down(p: Pt): void {
    this.landed = p; this.touches++
    this.pressed = [this.gold, ...this.fronts].find(f => f?.at(p)) ?? null
    this.hair.lift(); this.nest.lift()
    this.travelled = 0; this.sinceNote = 0; this.near = null; this.patted = false
    if (this.pressed) return this.pressed.press()
    const b = toBeard(this.g, p)
    if (inBeard(b, 30) && this.onTouch(b)) return
    const held = this.nest.at(b, GRIP)
    if (held) return this.seize(held, b)
    const mice = this.nest.miceAt(b)
    if (mice) { this.patted = true; this.onComb(b, false, true); this.onMice(mice, true); return }
    this.near = this.nest.at(b, NEAR)
    if (!this.near && !this.inHair(b, 6) && this.onShoe(b)) { if (inBeard(b, 50)) this.take(p); return }
    if (!this.near && !this.inHair(b, 50)) {
      // The comb may also be taken out of Dede's hand.
      if (!this.combAway && Math.hypot(p.x - this.hand.x, p.y - this.hand.y) < 80) { void this.comb.wobble(16); this.g.sfx('tap'); this.take(p) } else this.onNothing(p)
      return
    }
    this.take(p)
    if (this.near) return
    if (!this.styling) this.hair.open(b.x, b.y, HOLE, undefined, 74)
    this.hair.kick(b, 160)
    // Whatever opens the hair is heard, also a finger that has landed a little beside it.
    this.sound(b, 50)
    this.pass(b, false, true)
  }
  private move(p: Pt, prev: Pt): void {
    if (this.pressed) {
      // A tap may slip a little. Away from there, or where hair is, the finger belongs to the comb, from where it landed.
      if (Math.hypot(p.x - this.landed.x, p.y - this.landed.y) < TAPPED || (this.pressed.at(p) && !this.inHair(toBeard(this.g, p), 6))) return
      this.pressed = null
      prev = this.landed
    }
    const b = toBeard(this.g, p), a = toBeard(this.g, prev), dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy)
    this.travelled += len
    if (this.grip) return this.stretch(b)
    if ((this.near || (this.patted && !this.finger)) && this.travelled < 16) return
    this.near = null
    if (this.finger || this.inHair(b, 50)) this.take(p)
    if (!this.finger || len < 0.5) return
    const n = Math.ceil(len / 14), upright = Math.abs(dy) > Math.abs(dx) * 0.9
    for (let i = 1; i <= n; i++) {
      const q = { x: a.x + (dx * i) / n, y: a.y + (dy * i) / n }
      if (this.hair.lining) this.hair.recall(q, dx / n, dy / n)
      if (this.styling) this.hair.style(q, dx / n, dy / n)
      else { this.hair.open(q.x, q.y, upright ? GROOVE : TWANG); this.hair.sweep(q, dx / n, dy / n) }
      this.sinceNote += len / n
      if (this.sinceNote >= 26) this.sound(q)
      if (inBeard(q, 20)) this.pass(q, upright, false)
      if (this.grip) return
    }
  }
  private up(cancelled: boolean): void {
    const { grip, near, pressed } = this
    this.grip = this.near = this.pressed = null
    this.quiet()
    if (pressed) { if (!cancelled) pressed.tap?.(); return }
    if (grip) this.letGo(grip)
    else if (near && !this.onPull(near, true)) this.hold(near)
    // It was a tap: what it has uncovered stays out.
    if (!grip && !near && this.finger && this.travelled < 16) this.nest.stay(toBeard(this.g, this.finger), 80)
    if (this.travelled > 50) { this.strokes++; this.onStroke(this.travelled) }
    if (this.finger) { this.finger = null; if (!this.combAway) this.rest() }
  }

  private pass(b: Pt, upright: boolean, tap: boolean): void {
    this.onComb(b, upright, tap)
    for (const h of this.nest.passed(b, 80)) {
      if (h.id === 'mice' && (h.poke || this.patted)) {
        if (!this.patted) this.onMice(h, false)
      } else if (h.easy) {
        h.strokes++
        this.nest.show(h)
        if (h.strokes >= 3) this.onPull(h, true)
      } else if (!h.poke || h.until) {
        // Sideways gives a glimpse; whoever comes back to it, or combs downwards, keeps it out.
        this.nest.show(h, !(upright || h.passes || this.styling))
        h.passes++
      }
    }
  }
  private sound(b: Pt, margin = 12): void {
    const now = this.g.clock.now
    if (now - this.lastNote < 0.045 || !this.inHair(b, margin)) return
    this.lastNote = now; this.sinceNote = 0
    pluck(this.g, b.y, this.hair.darkness(b.x) > 0.5)
  }

  // ------------------------------------------------------------------ pulling

  private seize(h: Hidden, b: Pt): void {
    this.grip = { h, from: b, sure: Math.hypot(b.x - h.x, b.y - (h.y - 22)) < SURE, far: 0 }
    h.until = 0
    void h.poke!.sprite.pop(1.12)
    this.g.sfx('squeak', { pitch: 0.8, vol: 0.7 })
    this.creak = this.g.steady({ wave: 'triangle', pitch: 150, vol: 0 })
  }
  private stretch(b: Pt): void {
    const { h, from } = this.grip!, dx = b.x - from.x, dy = b.y - from.y, far = Math.hypot(dx, dy), big = h.id === 'bumper', limit = big ? SNAP.bumper : SNAP.thing
    this.grip!.far = far
    const k = 0.35 * Math.min(1, limit / (far || 1))
    h.poke?.drag(dx * k, dy * k)
    this.hair.tug = { x: h.x, y: h.y, dx: dx * k * 1.5, dy: dy * k * 1.5, reach: big ? 620 : 190 }
    this.creak?.set({ pitch: 150 + Math.min(far, limit) * 3.2, vol: 0.05 + Math.min(far, limit) * 0.0011 })
    if (big) this.strain(Math.min(1, far / limit))
    if (far > limit) { const g = this.grip!; this.grip = null; this.quiet(); this.letGo(g) }
  }
  private letGo(grip: Grip): void {
    if (!this.onPull(grip.h, grip.sure || this.travelled < 16)) this.hold(grip.h)
  }
  /** Not now: it stretches, holds, and twangs back. */
  private hold(h: Hidden): void {
    h.poke?.release(); void h.poke?.sprite.squash(-0.2)
    this.strain(0)
    this.hair.kick(h, 260); this.g.sfx('boing', { pitch: 1.5, vol: 0.5 })
  }
  private quiet(): void { this.hair.tug = null; this.creak?.stop(); this.creak = null }
}
