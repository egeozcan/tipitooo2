import type { Game, Pt } from '../../kit'
import { ART, features, freshLook, handArt, mistOf, parasol, type Look, type Who } from './heads'
import { paint, sheet } from './shapes'
import type { Place } from './reading'
import { GH, GW } from './glass'

/** Everybody who may wait at a stop. The last five are people we know, turned upside down, doubled, blown up or shrunk. */
export type Kind = Who | 'upside' | 'twins' | 'giant' | 'short'
export const BENDERS = ['upside', 'twins', 'giant', 'mouse', 'short'] as const satisfies readonly Kind[]
export const PEOPLE = ['uncle', 'hood', 'auntie'] as const satisfies readonly Kind[]
export const THINGS = ['simit', 'melon', 'moon'] as const satisfies readonly Kind[]
const isThing = (k: Kind): boolean => (THINGS as readonly Kind[]).includes(k)
const WHO: Partial<Record<Kind, Who>> = { upside: 'boy', twins: 'boy', giant: 'uncle', short: 'hood' }
export const MOUSE_SIZE = 0.52, TOO_LOW = 330

let half: CanvasRenderingContext2D | null = null

/** One head behind the glass. All numbers are free to be tweened. */
export class Head {
  x = GW / 2; y = 290; rot = 0; scale = 1
  /** Where it still has to come from. */
  ox = 0; oy = 0
  tilt = 0; sx = 1; sy = 1
  /** Turns only the surface: a melon that rolls under the lines. */
  roll = 0
  /** Squashed against clean glass, and so not misty at all: 0…1. */
  crisp = 0
  /** How much of the head shows through the pane as it is, because the glass before it is wide open, 0…1; and where that is going. */
  seen = 0; clear = 0
  /** A hood pulled over the face, 0…1. */
  shy = 0
  /** Turn of the moon's little umbrella. */
  twirl = 0.4
  look: Look = freshLook()
  hand = { x: 0, y: 0, rot: 0, show: 0 }
  private blinkIn = 1.5
  private t: number
  constructor(readonly who: Who, private g: Game) { this.t = g.rnd.float(0, 6) }

  place(p: Place): void { this.x = p.x; this.y = p.y; this.rot = p.rot; this.scale = p.scale; this.look.gap = p.gap }
  get thing(): boolean { return !!ART[this.who].thing }
  /** Where a point of the face is on the pane right now. */
  on(px: number, py: number): Pt {
    const a = ((this.rot + this.tilt) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), X = px * this.sx * this.scale, Y = py * this.sy * this.scale
    return { x: this.x + this.ox + X * c - Y * s, y: this.y + this.oy + X * s + Y * c }
  }
  /** Eyes go after a point of the pane. */
  watch(p: Pt | null, dt: number): void {
    const o = this.on(0, -20), k = Math.min(1, dt * 12), flip = Math.abs(this.rot) > 90 ? -1 : 1
    const dx = p ? Math.max(-1, Math.min(1, (p.x - o.x) / 130)) * flip : 0, dy = p ? Math.max(-1, Math.min(1, (p.y - o.y) / 130)) * flip : 0
    this.look.lx += (dx - this.look.lx) * k; this.look.ly += (dy - this.look.ly) * k
  }
  tick(dt: number): void {
    this.t += dt; this.blinkIn -= dt
    if (this.look.eyes !== 'open' && this.look.eyes !== 'wide') return
    if (this.blinkIn < 0) { this.look.lid = this.blinkIn > -0.12 ? 1 : 0; if (this.blinkIn < -0.12) this.blinkIn = 2.2 + (this.t % 1.9) }
  }
  private enter(c: CanvasRenderingContext2D): void {
    c.translate(this.x + this.ox, this.y + this.oy + Math.sin(this.t * 2.1) * 3)
    c.scale(this.scale, this.scale)
  }
  private turn(c: CanvasRenderingContext2D): void { c.rotate(((this.rot + this.tilt) * Math.PI) / 180); c.scale(this.sx, this.sy) }
  private flesh(c: CanvasRenderingContext2D, body: Parameters<typeof paint>[1], head: Parameters<typeof paint>[1], alpha = 1): void {
    c.save(); this.enter(c)
    c.save()
    if (Math.abs(this.rot) > 90) c.rotate(Math.PI)
    paint(c, body, alpha); c.restore()
    this.turn(c)
    if (this.roll) c.rotate((this.roll * Math.PI) / 180)
    paint(c, head, alpha); c.restore()
  }
  /** In its real colours, `k` = how much of it. */
  private paintReal(c: CanvasRenderingContext2D, k: number): void {
    const art = ART[this.who]
    if (k > 0.98) this.flesh(c, art.body, art.head)
    else if (k > 0.02) {
      // As one picture, so that hair and coat do not show through the face.
      const s = (half ??= sheet(GW, GH, 1))
      s.clearRect(0, 0, GW, GH); this.flesh(s, art.body, art.head)
      c.globalAlpha = k; c.drawImage(s.canvas, 0, 0, GW, GH); c.globalAlpha = 1
    }
  }
  /** Behind the pane: seen wherever it is clear, hidden wherever there is fog. */
  paintSeen(c: CanvasRenderingContext2D): void { if (!this.crisp) this.paintReal(c, this.seen) }
  paintMisty(c: CanvasRenderingContext2D): void { if (this.crisp < 1) { const m = mistOf(this.who); this.flesh(c, m.body, m.head) } }
  /** Only the outline, as it shows before anybody has stopped. */
  paintShadow(c: CanvasRenderingContext2D, alpha: number): void { const m = mistOf(this.who); this.flesh(c, m.bodyShade, m.headShade, alpha) }

  /** What lies on top of the fog and is never cut. */
  paintTop(c: CanvasRenderingContext2D): void {
    const art = ART[this.who]
    this.paintReal(c, this.crisp)
    c.save(); this.enter(c)
    c.save(); this.turn(c)
    if (this.who === 'melon' && this.roll) c.rotate((this.roll * Math.PI) / 180)
    features(c, this.who, this.look)
    // Ce-ee: both hands before the eyes, nose and smile look out between them.
    if (this.shy > 0) for (const side of [-1, 1]) { c.save(); c.translate(side * 64, -38 + (1 - this.shy) * 460); c.scale(side, 1); c.rotate(-0.5); paint(c, handArt(art.glove, art.sleeve)); c.restore() }
    if (this.who === 'moon') { c.translate(132, -128); c.rotate(0.3); paint(c, parasol(this.twirl)) }
    c.restore()
    if (this.hand.show > 0) {
      const h = this.hand
      // The arm belongs to the body, and that may hang from above.
      if (Math.abs(this.rot) > 90) c.rotate(Math.PI)
      c.translate(h.x, h.y + (1 - h.show) * 460); c.rotate((h.rot * Math.PI) / 180)
      paint(c, handArt(art.glove, art.sleeve))
    }
    c.restore()
  }
}

/** Whoever stands at the stop: one head, or two for the twins. */
export class Guest {
  readonly heads: Head[]
  /** Shift of each head from the place that was found for the guest. */
  private offsets: number[]
  constructor(readonly kind: Kind, private g: Game) {
    const who = WHO[kind] ?? (kind as Who)
    this.heads = kind === 'twins' ? [new Head(who, g), new Head(who, g)] : [new Head(who, g)]
    this.offsets = kind === 'twins' ? [-115, 115] : [0]
  }
  get thing(): boolean { return isThing(this.kind) }
  /** Places of the single heads for the guest's place. */
  places(p: Place): Place[] { return this.offsets.map(dx => ({ ...p, x: p.x + dx })) }
  stand(p: Place): void { this.places(p).forEach((q, i) => this.heads[i].place(q)) }
  get x(): number { return this.heads.reduce((s, h) => s + h.x, 0) / this.heads.length }
  get y(): number { return this.heads[0].y }
  /** From below, from above for somebody who hangs, from the right in a queue. */
  hideAway(from: 'below' | 'right'): void {
    for (const h of this.heads) {
      if (from === 'right') { h.ox = GW + 260 - (h.x - this.x) - this.x + 200 * h.scale; h.oy = this.low }
      else { h.ox = 0; h.oy = this.kind === 'upside' ? -(h.y + 260) : GH - h.y + 240 * h.scale }
    }
  }
  /** Too short for the window, unless it hops. */
  get low(): number { return this.kind === 'short' ? TOO_LOW : 0 }
  arrive(d: number): Promise<void> {
    this.heads.forEach((h, i) => { void this.g.tween(h, { ox: 0, oy: this.low }, { d, delay: i * 0.08, ease: 'back' }) })
    return this.g.wait(d + (this.heads.length - 1) * 0.08)
  }
  leave(d: number, delay = 0): Promise<void> {
    for (const h of this.heads) { this.g.clock.stop(h); void this.g.tween(h, { ox: -h.x - 300 * h.scale }, { d, delay, ease: 'in' }) }
    return this.g.wait(d + delay)
  }
}
