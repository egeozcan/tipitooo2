import type { Game, Sprite } from '../../kit'
import type { Carpet, Hump } from './carpet'
import { HEIGHT } from './layout'
import type { PoseName } from './king'
import type { Palace } from './palace'
import { P } from './palette'
import { clamp } from './motion'
import { DOOR, ENOUGH, isStairs, passes, start, troubleAt, type Plan, type Size, type State, type Trouble } from './rules'

export interface Stop { from: number; to: number; size: Size; missed: Trouble[]; through: Trouble | null }
/** A board that can take him into its frame. */
export interface Frame {
  /** Where the king hangs, in a sprite that swings with the board. */
  slot: Sprite; size: number
  bump(): void
  /** Like a revolving door. */
  spin(): Promise<void>
  glow(on: boolean): void
}
/** What the ride needs to know of the room. */
export interface Track {
  plan: Plan
  frame: Frame | null
  /** The crown on its stop was ridden over, or he sits on it. */
  crownHop(): void
}
/** Waves let go within this time of each other become one. */
const MERGE = 2
/** A wave whose top is not further past him than this can still pick him up. */
const GRASP = 130
/** A new portrait each time; the third one upside down. */
const PORTRAITS: PoseName[] = ['noble', 'beauty', 'squashed', 'glad']
const FLIPPED = 2

/**
 * The king on his waves. Rides follow the same rules as `ride()` in rules.ts, step by step, because a later wave
 * can still make the one under him grow.
 */
export class Ride {
  state: State = start({})
  doing: 'sit' | 'ride' | 'busy' = 'sit'
  /** How he sits when nothing happens. */
  rest: () => PoseName = () => 'sit'
  onStop: (s: Stop) => void = () => {}
  onPickUp: (size: Size) => void = () => {}
  onMiss: (what: 'arch' | 'step', times: number) => void = () => {}
  /** Every wave that leaves the hand. */
  onWave: (size: Size, merging: boolean) => void = () => {}
  /** Two small ones stay two small ones where a small one is asked for. */
  keepSmalls = false
  /** Waves only bounce him; he stays where he is. */
  parked = false
  private track: Track = { plan: {}, frame: null, crownHop() {} }
  private hump: Hump | null = null
  private lastSent: Hump | null = null
  private sentAt = -99
  private ridden: { from: number; missed: Trouble[]; over: boolean } = { from: 0, missed: [], over: false }
  private framed = 0
  /** Ends the scene that runs now at once; used when the screen turns. */
  private finish: (() => void) | null = null
  private act = 0
  private bounced = 0

  constructor(private w: Palace) {
    const { g, carpet } = w
    carpet.onMerge = (big, small) => this.merged(big, small)
    g.tick(dt => this.live(dt))
    g.onLayout(() => this.relayout())
  }
  private get g(): Game { return this.w.g }
  private get carpet(): Carpet { return this.w.carpet }
  private x(stop: number): number { return this.w.p.med[stop] }

  /** A new room: he sits at its beginning. */
  begin(track: Track): void {
    this.track = track; this.state = start(track.plan); this.framed = this.g.rnd.int(0, 3)
    this.keepSmalls = !!track.plan.arch && !track.plan.arch.high
    this.parked = false; this.carpet.folds = null
    this.w.lift.onRelease = (size, height) => { this.send(size, height) }
    this.cancel(); this.sit()
  }
  /** Waves on the carpet can still do something for him. */
  get rolling(): boolean { return this.carpet.humps.some(h => h.size > 0 && !h.spent) }
  /** A second wave now would melt into the last one: one that he rides, or that is still on its way to him. */
  get canMerge(): boolean { const h = this.lastSent; return !!h && !h.spent && this.carpet.humps.includes(h) && (h.after ?? h).size < 4 && this.g.clock.now - this.sentAt < MERGE }

  // ------------------------------------------------------------------ waves

  send(size: Size, height: number): Hump {
    const { g, carpet } = this, before = this.lastSent, now = g.clock.now
    const merging = size > 0 && this.canMerge && !(this.keepSmalls && size === 1 && before!.size === 1)
    const h = carpet.send(size, height)
    this.w.sound.release(size)
    if (size) g.burst(h.x - 10, this.w.p.line, { n: 3 + size * 2, shape: 'dot', colors: [P.ivory, P.stoneDark, P.goldLight], power: 90 + size * 50, angle: -100, spread: 120, gravity: 500, size: 11, life: 0.5 })
    if (merging) h.after = before!.after ?? before
    if (size) { this.lastSent = h.after ?? h; this.sentAt = now }
    this.onWave(size, merging)
    return h
  }
  private merged(h: Hump, small: Hump): void {
    const { g, carpet } = this, y = carpet.top(h.x)
    if (small === this.hump) this.hump = h
    this.w.sound.merge(h.size)
    g.burst(h.x, y + 10, { n: 14, shape: ['dot', 'star'], colors: [P.goldLight, P.ivory, P.rubyLight], power: 300, gravity: 420, size: 16, life: 0.6 })
    g.fx.ring(h.x, y, 90, P.goldLight, 0.4)
    if (h === this.hump) { this.w.king.jolt(420); this.w.king.pose('rideWild', 0.15); this.w.sound.ride(h.size) }
  }

  // ------------------------------------------------------------------ riding

  private live(dt: number): void {
    const { king } = this.w, k = king.root, here = this.x(this.state.pos)
    // What rolled past him while he hung in a frame or ran can do nothing for him any more. It must not swallow the next wave either.
    for (const h of this.carpet.humps) if (h !== this.hump && h.x >= here + GRASP * this.w.p.slim) h.spent = true
    if (this.doing === 'busy') return
    if (this.doing === 'sit') {
      // At the door there is nowhere to go: waves only bounce him there.
      if (!this.parked && this.state.pos < DOOR) for (const h of this.carpet.humps) if (h.size > 0 && !h.spent && h.x >= here) { this.pickUp(h); break }
      const up = this.carpet.lift(here)
      if (this.doing === 'sit') {
        // A wave too small, or one that rolls on under him, bounces him a little.
        if (up > 9 && this.bounced < 9) king.tickle()
        this.bounced = up
      }
    }
    if (this.doing === 'ride') { if (this.carpet.humps.includes(this.hump!)) this.carry(); else this.drop() }
    if (this.doing !== 'ride' && this.doing !== 'sit') return
    const x = this.doing === 'ride' && this.hump ? this.hump.x : this.x(this.state.pos)
    k.at(x, this.carpet.top(x) + 4)
    king.lean += (clamp(this.carpet.slope(x), -15, 15) + (this.doing === 'ride' ? Math.sin(this.g.clock.now * 9) * 3 : 0) - king.lean) * (1 - Math.exp(-dt * 14))
  }
  private pickUp(h: Hump): void {
    // Later waves may still come to this one, but it goes to nobody any more.
    this.doing = 'ride'; this.hump = h; h.after = null
    this.ridden = { from: this.state.pos, missed: [], over: false }
    this.w.king.pose(h.size > 2 ? 'rideWild' : 'ride', 0.18)
    this.w.king.jolt(120 + h.size * 60)
    this.w.sound.ride(h.size)
    this.onPickUp(h.size)
  }
  /** Moves him along with his wave: past stops, into trouble, or off it. */
  private carry(): void {
    const h = this.hump!, { plan } = this.track, s = this.state
    while (this.doing === 'ride') {
      const gap = s.pos + 1, what = troubleAt(plan, gap), goal = Math.min(DOOR, this.ridden.from + h.size)
      if (what && s.misses[what] < ENOUGH) {
        // He meets a board with his nose and a step with his bottom, a little before the middle of the gap.
        const meets = what === 'arch' ? this.w.p.gap[gap] - 14 * this.w.p.slim : (isStairs(plan) ? this.w.p.stairs[0] : this.w.p.gap[gap]) - 46 * this.w.p.slim
        if (h.x < meets) return
        if (!passes(plan, what, h.size)) {
          s.misses[what]++
          this.ridden.missed.push(what)
          this.onMiss(what, s.misses[what])
          if (what === 'arch') { this.intoFrame(gap); return }
          if (s.misses.step < ENOUGH) { this.bump(gap); return }
        }
      }
      if (what === 'step' && isStairs(plan)) {
        if (h.x < this.x(DOOR)) return
        s.pos = DOOR; this.setDown(null); return
      }
      if (h.x < this.x(gap)) return
      s.pos = gap
      if (gap === s.crown) this.track.crownHop()
      if (gap === goal) { this.setDown(null); return }
      if (gap === s.crown) this.ridden.over = true
    }
  }
  /** The ride is over: he sits on the stop where he is now, the wave rolls on. */
  private setDown(through: Trouble | null): void {
    const { king } = this.w, h = this.hump, s = this.state, r = this.ridden
    if (h) { h.spent = true; this.hump = null }
    this.doing = 'sit'; this.finish = null
    if (this.carpet.folds && s.pos >= (this.track.plan.step?.gap ?? 9)) void this.iron()
    if (s.misses.step >= ENOUGH && r.missed.includes('step')) through ??= 'step'
    if (s.crown && s.pos === s.crown) { s.crown = 0; r.over = false }
    if (r.over) { r.missed.push('crown'); if (++s.misses.crown >= ENOUGH) { s.crown = 0; through = 'crown' } }
    king.pose(this.rest())
    this.w.sound.sit()
    void king.body.squash(0.14)
    this.onStop({ from: r.from, to: s.pos, size: h?.size ?? 1, missed: r.missed, through })
  }
  /** The ride breaks off: he sits on the last stop that counts. */
  private drop(): void { if (this.ridden.over) this.state.pos = this.ridden.from; this.sit() }
  sit(): void { this.doing = 'sit'; this.hump = null; this.w.king.pose(this.rest()) }

  // ------------------------------------------------------------------ jokes

  /** DAN! Up into the frame, his own portrait for a moment, then down again in front of the board, or behind it. */
  private intoFrame(gap: number): void {
    const { g } = this, { king, sound } = this.w, k = king.root, frame = this.track.frame!, through = this.state.misses.arch >= ENOUGH, act = ++this.act
    const h = this.hump
    if (h) { h.spent = true; this.hump = null }
    this.doing = 'busy'; if (through) this.state.pos = gap
    const layer = k.el.parentNode as Element, scale = this.w.p.king
    const down = () => { k.moveTo(layer); this.w.lift.tassel.toFront(); k.stop(); this.g.clock.stop(king); k.scale = scale; king.lean = 0; king.settle() }
    this.finish = () => { down(); this.setDown(through ? 'arch' : null) }
    const go = async () => {
      frame.bump(); sound.arch(); king.express('wow', 0.5); king.jolt(300)
      void king.body.squash(-0.22)
      await g.wait(0.1); if (act !== this.act) return
      // From here on he belongs to the frame and swings with it.
      const c = frame.slot.center(), look = this.framed++ % PORTRAITS.length, flip = look === FLIPPED, small = (frame.size - 26) / 176
      void g.tween(king, { lean: flip ? 540 : 360 }, { d: 0.26, ease: 'linear' })
      king.pose(PORTRAITS[look], 0.2)
      await k.to({ x: c.x, y: c.y + (flip ? -62 : 62) * small, scale: small }, { d: 0.26, ease: 'out' }); if (act !== this.act) return
      k.moveTo(frame.slot); k.at(0, (flip ? -62 : 62) * small); king.lean = flip ? 180 : 0; king.settle()
      g.sfx('snap', { pitch: 0.8 }); void frame.slot.pop(1.12)
      await g.wait(through ? 0.55 : 1.05); if (act !== this.act) return
      if (through) { await frame.spin(); if (act !== this.act) return }
      // Viiijjj, down again.
      const from = frame.slot.center(), to = this.x(this.state.pos)
      down(); k.scale = small; k.at(from.x, from.y + 50 * small)
      king.pose('glad', 0.15); king.express('wow', 0.5); sound.slide()
      void k.to({ scale }, { d: 0.4 })
      void k.to({ x: to }, { d: 0.42, ease: 'linear' })
      await k.to({ y: this.carpet.top(to) + 4 }, { d: 0.42, ease: 'in' }); if (act !== this.act) return
      this.finish = null
      this.setDown(through ? 'arch' : null)
    }
    void go()
  }
  /** Küt! He sits before the step again, and the wave stays there as a fold. */
  private bump(gap: number): void {
    const { g, carpet } = this, { king, sound } = this.w, k = king.root, h = this.hump!, act = ++this.act, { plan } = this.track, rise = [0, 90, 135, 180][plan.step!.rise]
    this.doing = 'busy'; this.hump = null
    carpet.humps.splice(carpet.humps.indexOf(h), 1)
    const x = (isStairs(plan) ? this.w.p.stairs[0] : this.w.p.gap[gap]) - 2, n = (carpet.folds?.n ?? 0) + 1
    carpet.folds = { x, rise, n, h: Math.max(20, h.h * 0.8) }
    void g.tween(carpet.folds, { h: 60 }, { d: 0.35, ease: 'back' })
    this.finish = () => { if (carpet.folds) carpet.folds.h = 60; k.stop(); this.setDown(null) }
    sound.step(); king.express('wow', 0.45); king.jolt(260); void king.body.squash(0.3)
    g.burst(x - 10, carpet.top(x - 30) + 10, { n: 9, shape: ['dot', 'star'], colors: [P.goldLight, P.ivory, P.stoneDark], power: 210, angle: -130, spread: 90, gravity: 500, size: 13, life: 0.55 })
    const to = this.x(this.state.pos), go = async () => {
      await g.wait(0.14); if (act !== this.act) return
      await k.leap(to, carpet.top(to) + 4, { d: 0.36, height: 46 * this.w.p.king }); if (act !== this.act) return
      this.finish = null
      this.setDown(null)
    }
    void go()
  }
  private async iron(): Promise<void> {
    const f = this.carpet.folds!
    await this.g.tween(f, { h: 0 }, { d: 0.35 })
    if (this.carpet.folds === f) this.carpet.folds = null
  }

  /** On odd socks he runs to another stop. */
  async run(to: number): Promise<void> {
    const { g, carpet } = this, { king } = this.w, k = king.root, act = ++this.act, back = this.x(to) < k.x
    this.doing = 'busy'; this.state.pos = to
    this.finish = () => this.sit()
    king.pose(back ? 'run' : 'runRight', 0.14); king.lean = 0
    const d = Math.abs(this.x(to) - k.x) / (560 * this.w.p.slim), steps = g.every(0.1, () => g.sfx('tap', { pitch: 0.55 + g.rnd.next() * 0.2, vol: 0.5 }))
    await g.tween(k, { x: this.x(to) }, { d, ease: t => t + 0.06 * Math.sin(t * Math.PI * 2), onUpdate: () => { k.y = carpet.top(k.x) + 4 } })
    steps()
    if (act !== this.act) return
    this.finish = null
    this.w.sound.sit(); void king.body.squash(0.2); this.sit()
  }
  /** Another scene takes him; `done` puts him down where the rules want him if the screen turns meanwhile. */
  borrow(done: () => void): () => boolean { const act = ++this.act; this.doing = 'busy'; if (this.hump) { this.hump.spent = true; this.hump = null } this.finish = done; return () => act === this.act }
  /** He drops on a passing wave and rides to the door, whatever its size. */
  board(h: Hump): void { this.finish = null; this.act++; this.ridden = { from: 0, missed: [], over: false }; this.hump = h; h.size = 4; h.goal = Math.max(h.goal, HEIGHT[1]); this.doing = 'ride'; this.w.king.pose('rideWild', 0.15) }

  private cancel(): void { this.act++; this.finish = null; this.hump = null; this.w.king.root.stop(); this.w.king.lean = 0 }
  /** Humps vanish, he returns to his last stop; what was decided stays decided. */
  private relayout(): void {
    this.carpet.clear(); this.lastSent = null
    if (this.carpet.folds) this.carpet.folds.x = (isStairs(this.track.plan) ? this.w.p.stairs[0] : this.w.p.gap[this.track.plan.step?.gap ?? 1]) - 2
    const { finish } = this
    this.act++; this.finish = null
    if (finish) finish()
    else if (this.doing === 'ride') this.drop()
    this.w.king.settle()
  }
}
