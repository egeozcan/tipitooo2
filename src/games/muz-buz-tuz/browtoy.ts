import type { DragControl, Game, Pt, Sprite } from '../../kit'
import type { Actor } from './actor'
import { browArt } from './brow'
import type { Lay } from './layout'

/** Somebody the eyebrow can land on. `low`: its home is under one of the top corners. */
export interface Wearer { who: Actor; width: number; cap: number }
export interface BrowEvents {
  wearers: () => Wearer[]
  /** The finger has the eyebrow: 0 … 1 of the way up. */
  lift: (up: number) => void
  /** Let go from as high as `up`. */
  drop: (up: number) => void
  landed: (on: Actor, hard: boolean) => void
  touch: () => void
}
const REACH = 100

/** The enormous eyebrow. It sits on somebody's face, can be pulled up, and is flung onto somebody else when it is let go. */
export class BrowToy {
  readonly sprite: Sprite
  on: Actor | null = null
  /** 0 … 1 while it is being pulled up. */
  up = 0
  flying = false
  private drag: DragControl
  private base: Pt = { x: 0, y: 0 }
  private reach = REACH
  private worn = new Set<Actor>()
  /** Instead of a face: the slit in the curtain. */
  peep: Pt | null = null

  constructor(private g: Game, parent: Sprite, private ev: BrowEvents) {
    this.sprite = g.add(browArt(), { parent, hitRect: [-155, -68, 310, 136] })
    this.sprite.visible = false
    g.tap(this.sprite, () => { if (this.free()) { this.ev.touch(); this.ev.drop(0) } })
    this.drag = g.drag(this.sprite, {
      keep: true, home: false, lift: 1.04, front: false, quiet: true,
      limit: p => ({ x: this.base.x + Math.max(-16, Math.min(16, p.x - this.base.x)), y: Math.max(this.base.y - this.reach, Math.min(this.base.y + 6, p.y)) }),
      onGrab: () => {
        this.ev.touch()
        this.base = this.spot()
        this.reach = Math.max(50, Math.min(REACH, this.base.y - this.cap()))
        g.sfx('creak', { pitch: 1.2 })
      },
      onEnd: () => { const up = this.up; this.up = 0; if (up > 0.25) this.ev.drop(up); else { this.ev.lift(0); this.settle() } },
    })
    g.tick(() => this.follow())
  }
  private free(): boolean { return this.sprite.visible && !this.flying }
  set enabled(v: boolean) { this.drag.enabled = v }
  private wearer(): Wearer | undefined { return this.ev.wearers().find(w => w.who === this.on) }
  private cap(): number { return this.wearer()?.cap ?? 75 }
  private width(): number { return this.peep ? 300 : this.wearer()?.width ?? 300 }
  /** Where it belongs right now, in stage units. */
  private spot(): Pt {
    if (this.peep) return this.peep
    if (!this.on) return { x: this.sprite.x, y: this.sprite.y }
    const f = this.on.faceAt(), { body } = this.on, k = this.on.root.scale * body.face.s
    return { x: f.x, y: Math.max(40, f.y - 24 * k) }
  }
  private follow(): void {
    const s = this.sprite
    if (s.held) {
      const up = Math.max(0, Math.min(1, (this.base.y - s.y) / this.reach))
      if (Math.abs(up - this.up) > 0.002) { this.up = up; this.ev.lift(up) }
      return
    }
    if (!s.visible || this.flying || (!this.on && !this.peep)) return
    const p = this.spot()
    s.at(p.x, p.y)
  }
  private settle(): void { void this.sprite.to({ scale: this.width() / 300, rot: 0 }, { d: 0.2 }); void this.sprite.wobble(5) }

  /** The very first time: out of the sky, whistling. */
  async fall(onto: Actor, l: Lay): Promise<void> {
    const { g, sprite: s } = this
    this.flying = true
    this.on = onto
    const p = this.spot()
    s.visible = true; s.scale = this.width() / 300; s.at(p.x, Math.min(-140, -l.H * 0.25)); s.rot = -12
    const goal = { y: s.y }
    await g.tween(goal, { y: 0 }, { d: 0.01 })
    await s.to({ y: p.y, rot: 0 }, { d: 0.42, ease: 'in' })
    this.land(onto, true)
  }
  /** Who has not had it yet, somebody else than now. */
  private nextWearer(prefer?: Actor): Actor | null {
    const all = this.ev.wearers().map(w => w.who).filter(w => w !== this.on)
    if (prefer && all.includes(prefer)) return prefer
    if (!all.length) return this.on
    const fresh = all.filter(w => !this.worn.has(w))
    if (!fresh.length) { this.worn.clear(); if (this.on) this.worn.add(this.on) }
    return this.g.rnd.pick(fresh.length ? fresh : all)
  }
  /** Flung over to somebody else, from wherever it is. */
  async fling(o: { high?: boolean; prefer?: Actor } = {}): Promise<void> {
    const { g, sprite: s } = this, to = this.nextWearer(o.prefer), from = { x: s.x, y: s.y }, old = this.on
    if (!to) return
    this.flying = true; this.peep = null; this.on = to
    if (old && old !== to) { old.setMood(null); void old.rider.pop(1.1) }
    g.sfx('whoosh', { pitch: 1.2 })
    const k = { t: 0 }, h = o.high ? 190 : 90, w = this.width() / 300
    void s.to({ rot: (to.place.x > from.x ? 1 : -1) * 360, scale: w }, { d: 0.5, ease: 'linear' })
    await g.tween(k, { t: 1 }, { d: 0.5, ease: 'linear', onUpdate: () => {
      const p = this.spot(), y = from.y + (p.y - from.y) * k.t - Math.sin(k.t * Math.PI) * h
      s.at(from.x + (p.x - from.x) * k.t, Math.max(30, y))
    } })
    s.rot = 0
    this.land(to, false)
  }
  private land(on: Actor, hard: boolean): void {
    this.flying = false
    this.worn.add(on)
    on.setMood('grumpy')
    void this.sprite.squash(hard ? 0.5 : 0.35)
    this.follow()
    this.ev.landed(on, hard)
  }
  /** Its wearer is leaving the stage. */
  desert(who: Actor, to: Actor): void { if (this.on === who && !this.sprite.held) void this.fling({ prefer: to }) }
  /** Twitches by itself. */
  async twitch(): Promise<void> { for (const a of [14, -11]) { void this.sprite.wobble(a); this.g.sfx('squeak', { pitch: 0.6, vol: 0.5 }); await this.g.wait(0.32) } }
  /** Pokes out between the two halves of the curtain and waggles. */
  async poke(at: Pt): Promise<void> {
    this.flying = true
    const old = this.on
    this.on = null; old?.setMood(null)
    await this.sprite.to({ x: at.x, y: at.y, scale: 1, rot: 0 }, { d: 0.35, ease: 'back' })
    this.peep = at; this.flying = false
    void this.twitch()
  }
}
