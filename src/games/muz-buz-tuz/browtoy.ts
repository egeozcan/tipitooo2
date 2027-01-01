import type { DragControl, Game, Pt, Sprite } from '../../kit'
import type { Actor } from './actor'
import { browArt } from './brow'
import type { Lay } from './layout'

/** Somebody the eyebrow can land on, how wide it is there, and how high it may be pulled up from him. */
export interface Wearer { who: Actor; width: number; cap: number }
/** How the eyebrow was let go: `up` 0 … 1 if it was pulled up, how `far` from where it sat, and whoever it was carried to. */
export interface Pull { up: number; far: number; to: Actor | null }
export interface BrowEvents {
  wearers: () => Wearer[]
  /** The finger has the eyebrow: 0 … 1 of the way up. */
  lift: (up: number) => void
  drop: (pull: Pull) => void
  landed: (on: Actor, hard: boolean) => void
  touch: () => void
  /** The slit in the closed curtain. */
  peep: () => Pt
}
/** How far up it lifts the stage, how near to somebody it jumps onto him, and how far from a face it has come off. */
const REACH = 100, NEAR = 210, OFF = 46
const { abs, hypot, max, min } = Math

/**
 * The enormous eyebrow. It sits on somebody's face and goes wherever the finger goes. Pulled up it takes the whole stage with it.
 * Whenever it is let go it flies to somebody: to whoever it was carried to, or else to the next one.
 */
export class BrowToy {
  readonly sprite: Sprite
  on: Actor | null = null
  /** 0 … 1 while it is being pulled up. */
  up = 0
  private air = false
  private drag: DragControl
  private base: Pt = { x: 0, y: 0 }
  private reach = REACH
  private worn = new Set<Actor>()
  /** Instead of a face: the slit in the curtain. */
  peep = false
  /** It has come off the face. */
  private loose = false
  /** Where the finger is, who has reason to be afraid, and when it was let go. */
  private finger: Pt = { x: 0, y: 0 }
  private prey: Actor | null = null
  private letGoAt = -1
  /** Only the newest flight counts. */
  private flight = 0

  constructor(private g: Game, parent: Sprite, private ev: BrowEvents) {
    this.sprite = g.add(browArt(), { parent, hitRect: [-155, -93, 310, 186] })
    this.sprite.visible = false
    // A tap ends as a very short pull. This one is for a second finger while the first one is busy.
    g.tap(this.sprite, () => { if (this.sprite.visible && !this.flying && g.clock.now > this.letGoAt) { this.ev.touch(); this.ev.drop({ up: 0, far: 0, to: null }) } })
    this.drag = g.drag(this.sprite, {
      keep: true, home: false, lift: 1.04, front: false, quiet: true,
      limit: p => this.rein(p),
      onGrab: pt => {
        this.ev.touch()
        this.base = this.spot(); this.finger = pt; this.loose = false
        this.reach = max(50, min(REACH, this.base.y - this.cap()))
        g.sfx('creak', { pitch: 1.2 })
      },
      onMove: pt => { this.finger = pt; this.carry() },
      onEnd: () => this.letGo(),
    })
    g.tick(dt => this.follow(dt))
  }
  /** Nobody can catch it in the air. */
  get flying(): boolean { return this.air }
  private set flying(v: boolean) { this.air = v; this.drag.enabled = !v }
  /** Anywhere on the stage, but no higher than it can lift, and never over the home button or Tipi. */
  private rein(p: Pt): Pt {
    const { W, H, portrait } = this.g, { base } = this, x = max(64, min(W - 64, p.x)), corner = x < 230 || x > W - 230 ? (portrait ? 195 : 150) : 62
    return { x, y: max(base.y - this.reach, min(base.y, corner), min(H - 60, p.y)) }
  }
  /** On its way: it leans, it comes off the face, and whoever it gets near to sees it coming. */
  private carry(): void {
    const { g, sprite: s, on } = this, home = this.spot()
    s.rot = max(-15, min(15, (s.x - this.base.x) * 0.07))
    // Pulled straight up it stays on: the wearer comes along, a moment later.
    const off = this.peep ? 0 : hypot(s.x - home.x, max(0, s.y - home.y))
    if (!this.loose && off > OFF) { this.loose = true; g.sfx('pop', { pitch: 0.6 }); on?.setMood('wow'); void on?.rider.wobble(s.x > home.x ? 9 : -9) }
    else if (this.loose && off < OFF / 2) { this.loose = false; on?.setMood('grumpy') }
    const prey = this.peep ? null : this.near()
    if (prey === this.prey) return
    this.prey?.setMood(this.up > 0.08 ? 'wow' : null)
    this.prey = prey
    if (prey) { prey.setMood('wow'); void prey.rider.squash(-0.1); g.sfx('squeak', { pitch: 1.3, vol: 0.4 }) }
  }
  /** Who is meant: somebody else whose face or body it has been brought to. Pulling it straight up means nobody. */
  private near(): Actor | null {
    const { sprite: s, base, finger } = this
    if (abs(s.x - base.x) < 60 && s.y < base.y + 40) return null
    let best: Actor | null = null, least = NEAR
    for (const { who } of this.ev.wearers()) {
      if (who === this.on) continue
      const f = who.faceAt(), low = max(f.y, who.place.y - who.lift)
      for (const p of [s, finger]) { const d = hypot(p.x - f.x, p.y - max(f.y, min(low, p.y))); if (d < least) { least = d; best = who } }
    }
    return best
  }
  private letGo(): void {
    const { sprite: s, base, up, prey: to } = this
    this.up = 0; this.prey = null; this.letGoAt = this.g.clock.now
    to?.setMood(null)
    this.ev.drop({ up, far: hypot(s.x - base.x, s.y - base.y), to })
    if (!this.flying) void this.home()
  }
  private wearer(): Wearer | undefined { return this.ev.wearers().find(w => w.who === this.on) }
  private cap(): number { return this.wearer()?.cap ?? 75 }
  private width(): number { return this.peep ? 300 : this.wearer()?.width ?? 300 }
  /** Where it belongs right now, in stage units. */
  private spot(size = this.width() / 300): Pt {
    if (this.peep) return this.ev.peep()
    if (!this.on) return { x: this.sprite.x, y: this.sprite.y }
    const f = this.on.faceAt(), { body } = this.on, k = this.on.root.scale * body.face.s
    return { x: f.x, y: max(40, f.y - 21 * k - 27 * size) }
  }
  private follow(dt: number): void {
    const s = this.sprite
    if (s.held) {
      const up = max(0, min(1, (this.base.y - s.y) / this.reach))
      if (abs(up - this.up) > 0.002) { this.up = up; this.ev.lift(up) }
      return
    }
    if (!s.visible || this.flying || (!this.on && !this.peep)) return
    // Its wearer may have to move over, and there is less room at the side.
    const gap = this.width() / 300 - s.scale
    if (abs(gap) > 0.003) s.scale += gap * min(1, dt * 9)
    const p = this.spot(s.scale)
    s.at(p.x, p.y)
  }
  /** The screen has been turned. */
  relayout(): void { if (this.peep) { const p = this.ev.peep(); this.sprite.stop().at(p.x, p.y) } }
  /** Nobody is to have it now: back to where it was taken from. */
  private async home(): Promise<void> {
    const { g, sprite: s } = this, from = { x: s.x, y: s.y }, k = { t: 0 }, mine = ++this.flight
    this.flying = true
    void s.to({ scale: this.width() / 300, rot: 0 }, { d: 0.2 })
    await g.tween(k, { t: 1 }, { d: 0.22, onUpdate: () => { if (mine !== this.flight) return; const p = this.spot(); s.at(from.x + (p.x - from.x) * k.t, from.y + (p.y - from.y) * k.t) } })
    if (mine !== this.flight) return
    this.flying = false
    if (this.loose) this.on?.setMood('grumpy')
    this.loose = false
    void s.wobble(5)
  }

  /** The very first time: out of the sky, whistling. */
  async fall(onto: Actor, l: Lay): Promise<void> {
    const { sprite: s } = this
    this.flying = true; this.flight++
    this.on = onto
    const p = this.spot()
    s.visible = true; s.scale = this.width() / 300; s.at(p.x, min(-140, -l.H * 0.25)); s.rot = -12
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
  /** Flung over to somebody else, from wherever it is. From nearby it just slaps on. */
  async fling(o: { high?: boolean; prefer?: Actor } = {}): Promise<void> {
    const { g, sprite: s } = this, to = this.nextWearer(o.prefer), from = { x: s.x, y: s.y }, old = this.on
    if (!to) return
    const mine = ++this.flight
    this.flying = true; this.peep = this.loose = false; this.on = to
    if (old && old !== to) { old.setMood(null); void old.rider.pop(1.1) }
    g.sfx('whoosh', { pitch: 1.2 })
    const k = { t: 0 }, aim = this.spot(), close = hypot(aim.x - from.x, aim.y - from.y) < 190, d = close ? 0.26 : 0.5, h = close ? 46 : o.high ? 190 : 90
    void s.to({ rot: close ? 0 : (to.place.x > from.x ? 1 : -1) * 360, scale: this.width() / 300 }, { d, ease: 'linear' })
    await g.tween(k, { t: 1 }, { d, ease: 'linear', onUpdate: () => {
      if (mine !== this.flight) return
      const p = this.spot(), y = from.y + (p.y - from.y) * k.t - Math.sin(k.t * Math.PI) * h
      s.at(from.x + (p.x - from.x) * k.t, max(30, y))
    } })
    if (mine !== this.flight) return
    s.rot = 0
    this.land(to, false)
  }
  private land(on: Actor, hard: boolean): void {
    this.flying = false
    this.worn.add(on)
    on.setMood('grumpy')
    void this.sprite.squash(hard ? 0.5 : 0.35)
    this.follow(0)
    this.ev.landed(on, hard)
  }
  /** Its wearer is leaving the stage. */
  desert(who: Actor, to: Actor): void { if (this.on === who && !this.sprite.held) void this.fling({ prefer: to }) }
  /** Twitches by itself. */
  async twitch(): Promise<void> { for (const a of [14, -11]) { void this.sprite.wobble(a); this.g.sfx('squeak', { pitch: 0.6, vol: 0.5 }); await this.g.wait(0.32) } }
  /** Pokes out between the two halves of the curtain and waggles. */
  async poke(): Promise<void> {
    const old = this.on, mine = ++this.flight
    this.flying = true; this.peep = true; this.loose = false
    this.on = null; old?.setMood(null)
    await this.sprite.to({ ...this.ev.peep(), scale: 1, rot: 0 }, { d: 0.35, ease: 'back' })
    if (mine !== this.flight) return
    this.sprite.rot = 0
    this.flying = false
    void this.twitch()
  }
}
