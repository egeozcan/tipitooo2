import { C, hand, star, type Control, type DragControl, type Game, type Move, type Pt, type Sprite } from '../../kit'
import { landingPlan, type Spot } from './layout'
import { ball as ballArt, fist as fistArt } from './scenery'
import { P } from './palette'

/** A storey of the building: a landing, or the flat at the very top. */
export interface Floor {
  readonly root: Sprite
  layout: () => void
  remove: () => void
}
/** What the current landing does when the child plays with the ball on the rail. */
export interface BallHandler {
  /** The door has been opened, so the way up is free. */
  free: () => boolean
  touch: () => void
  /** Only tapped, as if it were a button. */
  poke: () => void
  /** Let go too early, or the way is not free yet. */
  back: () => void
  climb: () => void
}
/** Pushed further than this, the ball takes everybody up. */
const HALF = 0.5
/** So far it goes while the door is still closed, in units. */
const STUCK = 40
/** So long the kit's ghost hand waits, in seconds, where it may come at all. */
const GHOST = 6.5
/** A finger that has not moved for so long, in seconds, is only holding the tablet. */
const RESTING = 3
/** A thumb at rest still trembles so far, in units. */
const TREMBLE = 14

/**
 * The whole crooked building, and the things that belong to no storey: the ball on the rail, the knocking
 * paper fist and the hand that shows how to push. Storeys are drawn in design coordinates; the house leans and scrolls them.
 */
export class House {
  private world: Sprite
  private cam: Sprite
  private over: Sprite
  private up = { t: 0 }
  private current: Floor | null = null
  private next: Floor | null = null
  readonly ball: Sprite
  private ballTap: Control
  private ballDrag: DragControl
  private push = 0
  handler: BallHandler | null = null
  private fist: Sprite
  private fistRun = 0
  /** Where the fist knocks: asked again and again, because the screen may turn meanwhile. */
  private aim: () => Spot = () => ({ x: 0, y: 0 })
  private hand: Sprite
  private handRun = 0
  /** The hand is showing how to push, from its arrival to the end of its stroke. */
  private showing = false
  /** Where and when a finger has last done something. */
  private stirred = { x: 0, y: 0, at: 0 }

  constructor(private g: Game, private tilt: number) {
    this.world = g.add('')
    this.cam = g.add('', { parent: this.world })
    this.over = g.add('', { parent: this.world })
    this.ball = g.add(ballArt(), { parent: this.over, hit: 60 })
    this.fist = g.add(fistArt(), { parent: this.over, inert: true, alpha: 0 })
    this.hand = g.add(hand(), { parent: this.over, inert: true, alpha: 0 })
    this.ballTap = g.tap(this.ball, () => {
      g.tone({ from: 1250, dur: 0.16, vol: 0.2 }); g.tone({ from: 2900, dur: 0.07, vol: 0.06 })
      void this.ball.hop(16, 0.26)
      this.handler?.poke()
    })
    this.ballDrag = this.makeBall()
    g.tick(() => this.letGo())
    g.onLayout(() => this.layout())
  }

  // ------------------------------------------------------------------ hands at play, and hands that only hold the tablet

  /** Every finger that has `landed` and every movement of it goes through here. */
  stir({ x, y }: Pt, landed = false): void {
    const s = this.stirred
    if (landed || Math.hypot(x - s.x, y - s.y) > TREMBLE) this.stirred = { x, y, at: this.g.clock.now }
  }
  private get resting(): boolean { return this.g.input.busy && this.g.clock.now - this.stirred.at > RESTING }
  /** A finger is doing something: whoever waits for the child goes on waiting. */
  get busy(): boolean { return this.g.input.busy && !this.resting }
  /** A thumb on the edge of the tablet counts as lifted, or no hint would ever come. Only the ball stays in the hand that holds it. */
  private letGo(): void { if (this.resting && !this.ball.held) this.g.input.release() }

  // ------------------------------------------------------------------ geometry

  /** Degrees the building leans to the right. */
  get lean(): number { return this.tilt }
  /** The same in the middle of a movement. */
  get leaning(): number { return this.world.rot }
  leanTo(deg: number, d: number, ease: 'back' | 'bounce' = 'back'): Promise<void> {
    this.tilt = deg
    return this.world.to({ rot: deg }, { d, ease })
  }
  /** Stage point → design coordinates of the storey we are on. */
  local(p: Pt): Pt {
    const a = (-this.world.rot * Math.PI) / 180, x = p.x - this.world.x, y = p.y - this.world.y
    return { x: x * Math.cos(a) - y * Math.sin(a) + this.g.W / 2, y: x * Math.sin(a) + y * Math.cos(a) + this.g.H / 2 }
  }
  /** Design coordinates → stage point. */
  stage(p: Pt): Pt {
    const a = (this.world.rot * Math.PI) / 180, x = p.x - this.g.W / 2, y = p.y - this.g.H / 2
    return { x: x * Math.cos(a) - y * Math.sin(a) + this.world.x, y: x * Math.sin(a) + y * Math.cos(a) + this.world.y }
  }
  /** From one storey to the next: along the rail, more than a screen high. */
  private get storey(): Spot {
    const { low, high } = this.rail, h = this.g.view.h + 190
    return { x: (h * (high.x - low.x)) / (low.y - high.y), y: -h }
  }
  /** Upper end of a storey's wall: just out of sight. */
  get top(): number { return this.g.view.y - 70 }
  private get rail(): { low: Spot; high: Spot } { return landingPlan(this.g, false) }

  private layout(): void {
    const { g } = this
    this.world.stop().at(g.W / 2, g.H / 2)
    this.world.rot = this.tilt
    this.over.at(-g.W / 2, -g.H / 2)
    const { low } = this.rail
    this.ballDrag.home = low
    // The hand lets go first, or it would roll the ball back to where the rail used to be.
    this.hideHand()
    if (!this.ball.held) {
      this.ball.stop().at(low.x, low.y)
      // It may have been stopped while it was shrinking away at the last door.
      this.ball.scale = this.ballTap.enabled ? 1 : 0
    }
    this.current?.layout(); this.next?.layout()
    if (this.fist.alpha > 0) { const p = this.aim(); this.fist.at(p.x + 26, p.y + 24) }
    this.scroll()
  }
  private scroll(): void {
    const d = this.storey, { W, H } = this.g
    this.cam.at(-W / 2 - d.x * this.up.t, -H / 2 - d.y * this.up.t)
    if (this.current) { this.current.root.at(0, 0); this.current.root.visible = true }
    if (this.next) { this.next.root.at(d.x, d.y); this.next.root.visible = this.up.t > 0 }
  }
  /** New storeys go behind the ones below them: each covers the wall of the next. */
  host(): Sprite { const s = this.g.add('', { parent: this.cam, back: true }); s.visible = false; return s }
  enter(floor: Floor): void { this.current = floor; this.scroll() }
  /** The storey above, as soon as there is one: whenever the screen changes, it has to change as well, although nobody sees it yet. */
  prepare(next: Floor): void { this.next = next; this.scroll() }

  // ------------------------------------------------------------------ one helping hand at a time

  /** We show something ourselves now: the kit's ghost hand goes away if it is there, and starts counting afresh. */
  hush(move: () => Move | null): void {
    const { g } = this, from = g.clock.now + 0.1
    g.nextMove(() => (g.clock.now < from ? null : move()))
  }
  /** May the ghost hand come by itself? Not where the fist shows all there is to show. */
  ghost(on: boolean): void { this.g.hintAfter = on ? GHOST : Infinity }

  // ------------------------------------------------------------------ the ball

  private makeBall(): DragControl {
    const { g, ball } = this
    let roll: ReturnType<Game['steady']> | null = null
    return g.drag(ball, {
      quiet: true, keep: true, lift: 1.08,
      limit: p => {
        const { low, high } = this.rail, dx = high.x - low.x, dy = high.y - low.y, len = Math.hypot(dx, dy)
        const most = this.handler?.free() ? 1 : STUCK / len
        this.push = Math.min(most, Math.max(0, ((p.x - low.x) * dx + (p.y - low.y) * dy) / len ** 2))
        return { x: low.x + dx * this.push, y: low.y + dy * this.push }
      },
      onGrab: p => { this.push = 0; this.stir(p, true); this.handler?.touch(); g.sfx('grab', { pitch: 0.8 }); roll = g.steady({ wave: 'triangle', pitch: 130, vol: 0.05 }) },
      onMove: p => {
        this.stir(p)
        roll?.set({ pitch: 130 + this.push * 240 })
        // A finger that only taps lets the hand go on showing how; one that pushes knows already.
        if (this.showing && this.push > 0.04) this.hideHand()
        if (!this.handler?.free()) return
        g.clock.stop(this.up)
        this.up.t = this.push * 0.5; this.scroll()
        if (this.push >= HALF) this.handler.climb()
      },
      onEnd: () => {
        roll?.stop(); roll = null
        if (this.push > 0.04 && this.push < HALF) {
          g.tone({ wave: 'triangle', from: 150 + this.push * 260, to: 90, dur: 0.32, vol: 0.14 })
          this.scrollTo(0, 0.35)
          this.handler?.back()
        }
      },
    })
  }
  private scrollTo(t: number, d: number): Promise<void> {
    return this.g.tween(this.up, { t }, { d, ease: t ? 'inOut' : 'out', onUpdate: () => this.scroll() })
  }
  /** Ride up to the storey that was prepared. */
  async climb(last: boolean): Promise<void> {
    const { g } = this
    this.ballDrag.enabled = false
    g.input.release(); this.hideHand(); this.hideFist()
    for (let i = 0; i < 5; i++) g.after(i * 0.13, () => g.note('wood', 52 + i * 3, { vol: 0.5 }))
    g.sfx('whoosh', { pitch: 0.8 })
    if (last) { this.ballTap.enabled = false; void this.ball.to({ scale: 0 }, { d: 0.5, ease: 'inBack' }) }
    await this.scrollTo(1, 0.95)
    this.current?.remove()
    this.current = this.next; this.next = null
    this.up.t = 0; this.scroll()
    if (!last) this.ballDrag.enabled = true
    void this.world.squash(0.012)
    g.sfx('thud', { vol: 0.5 })
  }
  /** Where the ball has to go, for the hint and the test robot. */
  get ballGoal(): Pt { return this.stage(this.rail.high) }

  /** Part of the way up the rail. */
  private along(t: number): Spot { const { low, high } = this.rail; return { x: low.x + (high.x - low.x) * t, y: low.y + (high.y - low.y) * t } }
  /** The ball is tapped and not pushed: it rolls up a little by itself, and back. */
  async nudge(): Promise<void> {
    const { g, ball } = this
    // The kit sets it down after the tap; only then it can roll.
    await g.wait(0.02)
    if (ball.held || this.showing) return
    g.tone({ wave: 'triangle', from: 130, to: 220, dur: 0.24, vol: 0.12 })
    await ball.to(this.along(0.34), { d: 0.26 })
    if (ball.held || this.showing) return
    g.tone({ wave: 'triangle', from: 230, to: 90, dur: 0.35, vol: 0.1 })
    void ball.to(this.along(0), { d: 0.5, ease: 'bounce' })
  }
  /** A paper hand pushes the ball a third of the way up; it rolls back. A hand that is already at it goes on. */
  async showPush(): Promise<void> {
    if (this.showing) return
    this.showing = true
    this.hideFist()
    const { g, hand: h, ball } = this, run = ++this.handRun, low = this.along(0), gone = () => run !== this.handRun
    h.toFront(); h.at(low.x + 60, low.y + 90); h.scale = 1.1
    void h.to({ alpha: 0.95 }, { d: 0.2 })
    await h.to({ x: low.x, y: low.y + 10 }, { d: 0.4, ease: 'inOut' })
    if (gone()) return
    const up = this.along(0.42)
    void h.to({ scale: 1 }, { d: 0.12 })
    if (!ball.held) void ball.to(up, { d: 0.65, ease: 'inOut' })
    await h.to({ x: up.x, y: up.y + 10 }, { d: 0.65, ease: 'inOut' })
    if (gone()) return
    this.showing = false
    void h.to({ alpha: 0, x: up.x + 50, y: up.y + 50 }, { d: 0.3 })
    if (ball.held) return
    g.tone({ wave: 'triangle', from: 230, to: 90, dur: 0.35, vol: 0.1 })
    void ball.to(low, { d: 0.45, ease: 'bounce' })
  }
  get pushing(): boolean { return this.hand.alpha > 0 }
  private hideHand(): void {
    this.handRun++; this.showing = false
    if (this.hand.alpha > 0) void this.hand.to({ alpha: 0 }, { d: 0.1 })
  }

  // ------------------------------------------------------------------ the fist

  /** The paper fist comes in and knocks: `onHit` for each knock. Resolves when it is done, or false when it was sent away. */
  async knock(aim: () => Spot, waits: readonly number[], onHit: (i: number) => void): Promise<boolean> {
    const { g, fist: f } = this, run = ++this.fistRun, gone = () => run !== this.fistRun
    const by = (x: number, y: number) => { const p = aim(); return { x: p.x + x, y: p.y + y } }, from = by(190, 210)
    this.aim = aim
    f.stop()
    f.at(from.x, from.y); f.scale = 1.05; f.rot = 14
    void f.to({ alpha: 1 }, { d: 0.14 })
    await f.to({ ...by(26, 24), rot: 5 }, { d: 0.26, ease: 'back' })
    for (let i = 0; i <= waits.length; i++) {
      if (gone()) return false
      const wait = i ? waits[i - 1] : 0.16
      if (wait > 0.16) await g.wait(wait - 0.16)
      if (gone()) return false
      void f.to({ ...by(34, 34), rot: 9, scale: 1.12 }, { d: Math.min(0.1, wait * 0.6) })
      await g.wait(Math.min(0.11, wait * 0.7))
      if (gone()) return false
      await f.to({ ...by(0, 0), rot: -4, scale: 0.96 }, { d: 0.05, ease: 'in' })
      if (gone()) return false
      onHit(i)
      void f.to({ ...by(16, 14), rot: 3, scale: 1.04 }, { d: 0.14 })
    }
    await g.wait(0.22)
    if (!gone()) this.hideFist()
    return true
  }
  hideFist(): void {
    this.fistRun++
    if (this.fist.alpha > 0) void this.fist.to({ alpha: 0, x: this.fist.x + 150, y: this.fist.y + 170, rot: 16 }, { d: 0.22, ease: 'in' })
  }

  // ------------------------------------------------------------------ touches

  /** A comic knock mark under the finger. */
  mark(p: Pt, color: string = C.snow, size = 1): void {
    const { g } = this, at = this.local(p)
    const s = g.add(`<path d="${star(46, 9, 0.62)}" fill="${color}"/><path d="${star(26, 9, 0.6)}" fill="${P.gold}" opacity=".55"/>`, { parent: this.over, x: at.x, y: at.y, inert: true, scale: 0.35 * size, rot: g.rnd.float(-20, 20) })
    void s.to({ scale: 1.15 * size }, { d: 0.13 })
    void s.to({ alpha: 0 }, { d: 0.17, delay: 0.08 }).then(() => s.remove())
    g.burst(p.x, p.y, { n: 4, shape: 'paper', colors: [color, P.tile], power: 210 * size, size: 9, life: 0.4 })
  }
}
