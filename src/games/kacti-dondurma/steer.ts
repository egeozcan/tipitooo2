import type { Game, Pt } from '../../kit'
import type { Cone } from './cone'
import { clamp, dist, lerp } from './paths'
import type { Ribbon } from './ribbon'

/** Distances from the finger to the ribbon. */
const ON = 60, OFF = 110, BACK_ON = 92
/** How far along the ribbon the finger is looked for: behind and ahead of where it was. */
const BEHIND = 200, AHEAD = 140
const GRAB = 110, SLIDE_GRAB = 90
/** How fast the cone follows a finger that has left the ribbon, in units per second. */
const FLY = 900
/** The curl rolls no faster than this, and never takes less than `SHORTEST` seconds for a whole ribbon. */
const ROLL = 420, SHORTEST = 1.6
const LAST_BIT = 60
/** Leaning out of the ribbon by more than this is no wobble any more: the cone is being held out to somebody. */
const HELD_OUT = 30

export interface SteerHooks {
  /** A bell on the ribbon was passed. */
  bell: (i: number, back: boolean) => void
  /** The whole ribbon is rolled up. */
  done: () => void
  /** At the big bell with a ribbon that is not rolled up. */
  tooEarly: () => void
  turnedBack: () => void
  /** The cone left the ribbon under the finger. */
  left: () => void
  /** Let go; `loose`: away from the ribbon (or without one). */
  dropped: (loose: boolean) => void
  grabbed: () => void
  /** Let go away from the ribbon, with the finger taking the cone here: does a mouth take it? */
  offered: (to: Pt) => boolean
  /** A finger that landed on something else. */
  touched: (p: Pt) => void
  /** Every sampled point of a finger that holds the cone. */
  drawn: (p: Pt) => void
}

/** One finger, one cone and, in the first four rounds, one ribbon. */
export class Steer {
  ribbon: Ribbon | null = null
  /** How far the finger has come along the ribbon. The curl follows at its own pace. */
  progress = 0
  /** The cone can be taken. */
  live = false
  held = false
  /** The cone is safe on the ribbon. */
  on = true
  /** How far the cone leans out of the ribbon. */
  pulled = 0
  /** Zipping back to the curl. */
  returning = false
  /** The system took the touch away, the child did not let go: nobody may eat the cone until it is taken again. */
  lost = false
  /** Something lies on the ribbon: the finger's progress ends here. */
  gate: number | null = null
  bellAt: Pt = { x: 0, y: 0 }
  /** Seconds since the last touch. */
  idle = 0
  touches = 0
  private finger: Pt = { x: 0, y: 0 }
  private touching = false
  /** From the finger to the cone when it was taken; shrinks as the finger moves, so nothing jumps. */
  private offset: Pt = { x: 0, y: 0 }
  private atBell = false
  private peak = 0
  private wasBack = false
  private arrived = false

  constructor(private readonly g: Game, readonly cone: Cone, private readonly hooks: SteerHooks) {
    g.surface({ down: p => this.down(p), move: (p, prev) => this.move(p, prev), up: (_, cancelled) => this.up(cancelled) })
    g.tick((dt, now) => { this.step(dt); cone.step(dt, now) })
  }
  /** The point that steers: the finger, corrected by where it took hold. */
  get at(): Pt { return { x: this.finger.x + this.offset.x, y: this.finger.y + this.offset.y } }

  /**
   * Lay a ribbon under the cone. If one lies there already, the screen has turned and this is the same one in another shape:
   * finger and curl are each as far along it as before, so that a curl that was still on its way to the bell gets there.
   */
  follow(ribbon: Ribbon | null): void {
    const old = this.ribbon, { progress, peak, arrived } = this
    this.ribbon = ribbon
    this.gate = null; this.atBell = this.wasBack = this.arrived = this.returning = this.lost = false
    this.on = !!ribbon
    if (!ribbon) return
    const k = old ? ribbon.track.length / old.track.length : 0
    this.arrived = !!old && arrived
    this.progress = this.arrived ? ribbon.track.length : k * progress; this.peak = k * peak
    ribbon.skip((ribbon.rolled = old ? k * old.rolled : 0))
  }
  /** Start again from an earlier place: the ribbon unrolls back to there without anybody making a fuss about it. */
  back(s: number): void { this.progress = Math.max(0, s); this.arrived = false; this.wasBack = true }
  release(): void { if (this.held) this.letGo(true) }

  // ------------------------------------------------------------------ the finger

  private reach(p: Pt): number {
    const { x, y } = this.cone.pos
    return dist(p, { x, y: clamp(p.y, y - 70, y + 60) })
  }
  private down(p: Pt): void {
    this.finger = p; this.touching = true; this.idle = 0; this.touches++
    if (this.live && this.cone.visible && this.reach(p) <= GRAB) return this.take(p)
    this.hooks.touched(p)
  }
  private take(p: Pt): void {
    const { cone } = this
    this.held = true; this.returning = this.lost = false
    this.offset = { x: cone.pos.x - p.x, y: cone.pos.y - p.y }
    cone.sprite.squash(0.12)
    this.hooks.grabbed()
  }
  private move(p: Pt, prev: Pt): void {
    this.finger = p; this.idle = 0
    if (!this.held) {
      if (this.live && this.cone.visible && this.reach(p) <= SLIDE_GRAB) this.take(p)
      return
    }
    const step = dist(p, prev), fade = Math.exp(-step / 70), from = { x: prev.x + this.offset.x, y: prev.y + this.offset.y }
    this.offset = { x: this.offset.x * fade, y: this.offset.y * fade }
    const to = this.at, n = Math.max(1, Math.ceil(dist(from, to) / 20))
    for (let i = 1; i <= n; i++) {
      const q = { x: lerp(from.x, to.x, i / n), y: lerp(from.y, to.y, i / n) }
      this.trace(q); this.hooks.drawn(q)
    }
  }
  private up(cancelled: boolean): void { this.touching = false; this.idle = 0; if (this.held) this.letGo(cancelled) }
  private letGo(lost: boolean): void {
    const loose = !this.on || !this.ribbon, heldOut = !!this.ribbon && !this.arrived && (!this.on || this.pulled > HELD_OUT)
    this.held = false; this.lost = lost
    // Ice cream held out to an open mouth and let go is a present. Otherwise it zips back.
    if (heldOut && !lost && this.hooks.offered(this.on ? this.cone.pos : this.at)) return
    if (this.ribbon && !this.on) this.returning = true
    this.hooks.dropped(loose)
  }

  // ------------------------------------------------------------------ along the ribbon

  /** Where on the ribbon is this finger? Looked for near the last place only, so that nobody can take a short cut. */
  private trace(q: Pt): void {
    const { ribbon } = this
    if (!ribbon || this.arrived) return
    const { track } = ribbon, end = Math.min(this.progress + AHEAD, ribbon.shown, this.gate ?? Infinity)
    let near = track.nearest(q, this.progress - BEHIND, Math.max(end, this.progress - 1))
    near = this.otherWay(q, near.d) ?? near
    if (near.d > (this.on ? OFF : BACK_ON)) {
      if (this.on) { this.on = false; this.hooks.left() }
      return
    }
    this.on = true
    this.progress = near.s
    this.unrollMore()
    if (track.length - this.progress < LAST_BIT && ribbon.shown >= track.length) { this.progress = track.length; this.arrived = true }
  }
  /** At the foot of an oval the finger decides which way round it goes. Returns its place if that is the other way. */
  private otherWay(q: Pt, d: number): { s: number; d: number } | null {
    const { track, rolled } = this.ribbon!
    for (let i = 0; i < track.loops.length; i++) {
      const { from, to } = track.loopAt(i)
      if (this.progress < from - BEHIND || this.progress > from + 90 || rolled > from + 30 || q.y > track.at(from).y - 26) continue
      const other = track.nearest(q, to - 220, to)
      if (other.d + 16 >= d || other.d > OFF) continue
      track.flip(i); this.ribbon!.refresh()
      return { s: from + (to - other.s), d: other.d }
    }
    return null
  }
  /** What comes after an oval lies rolled up at its foot until half of the oval is done. */
  private unrollMore(): void {
    const r = this.ribbon!, { track } = r
    for (let i = 0; i < track.loops.length; i++) {
      const { from, to } = track.loopAt(i), next = i + 1 < track.loops.length ? track.loopAt(i + 1).to : track.length
      if (this.progress > (from + to) / 2 && this.goal < next) { this.goal = next; void r.unroll(next, 0.45) }
    }
  }
  private goal = 0
  /** The first piece of a new ribbon: everything, or up to the end of the first oval. */
  open(d: number): Promise<void> {
    const r = this.ribbon!, { track } = r
    this.goal = track.length
    for (let i = track.loops.length - 1; i >= 0; i--) { const { from, to } = track.loopAt(i); if (this.progress <= (from + to) / 2) this.goal = to }
    return r.unroll(this.goal, d)
  }

  // ------------------------------------------------------------------ every frame

  private step(dt: number): void {
    const { cone, ribbon } = this
    if (!this.touching) this.idle += dt
    if (this.live) this.moveCone(dt)
    if (!ribbon) return
    this.rollUp(ribbon, dt)
    if (!this.live) return
    const q = this.held ? this.at : cone.pos, d = dist(q, this.bellAt)
    if (this.held && !this.on && !this.arrived && d < 95) { if (!this.atBell) { this.atBell = true; this.hooks.tooEarly() } } else if (d > 170) this.atBell = false
  }
  private moveCone(dt: number): void {
    const { cone, ribbon } = this
    let goal = cone.pos, fastest = FLY
    this.pulled = 0
    if (ribbon && (this.held ? this.on : true)) {
      const place = ribbon.track.at(this.progress)
      goal = place
      if (this.held && !this.arrived) {
        const q = this.at, d = dist(q, place), out = (this.pulled = Math.max(0, d - ON))
        if (out) goal = { x: place.x + ((q.x - place.x) / d) * out, y: place.y + ((q.y - place.y) / d) * out }
        cone.lean = clamp((q.x - place.x) / 6, -16, 16)
      }
      if (this.returning) fastest = 1700
    } else if (this.held) { goal = this.at; cone.lean = 0 } else {
      // Without a ribbon it waits where it was let go, but never beyond the edge or under the buttons in the corners.
      const { W, H } = this.g, x = clamp(cone.pos.x, 50, W - 50)
      goal = { x, y: clamp(cone.pos.y, x < 150 || x > W - 150 ? 215 : 150, H - 50) }
    }
    const d = dist(goal, cone.pos), step = Math.max(fastest, d * 16) * dt
    cone.pos = d <= step ? { ...goal } : { x: cone.pos.x + ((goal.x - cone.pos.x) / d) * step, y: cone.pos.y + ((goal.y - cone.pos.y) / d) * step }
    if (this.returning && d <= step) { this.returning = false; this.on = true; cone.sprite.squash(0.2) }
    if (!this.held) cone.lean = 0
  }
  private rollUp(ribbon: Ribbon, dt: number): void {
    const { track } = ribbon, whole = track.length / SHORTEST, pace = this.arrived ? whole : Math.min(ROLL, whole), before = ribbon.rolled, end = track.length - 0.01
    if (before >= end) return this.hooks.done()
    // A wobbling finger does not make the curl tremble.
    const want = this.progress < before && before - this.progress < 26 ? before : this.progress
    const now = clamp(want, before - ROLL * 1.4 * dt, before + pace * dt)
    if (now === before) return
    ribbon.rolled = now
    ribbon.bells.forEach((b, i) => {
      if (!b.rung && now >= b.s) this.hooks.bell(i, false)
      else if (b.rung && now < b.s - 18) this.hooks.bell(i, true)
    })
    this.peak = Math.max(this.peak, now)
    if (this.peak - now > 46 && !this.wasBack) { this.wasBack = true; this.hooks.turnedBack() }
    if (now > before) { if (this.wasBack) { this.wasBack = false; this.peak = now } }
    if (now >= end) this.hooks.done()
  }
}
