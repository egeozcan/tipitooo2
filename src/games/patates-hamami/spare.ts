import type { Control, DragControl, Game, Pt, Sprite } from '../../kit'
import { layoutOf } from './layout'
import { WORN } from './potato-art'
import type { Potato } from './potato'
import { curtainArt, wearSpare } from './props-art'
import type { Scene } from './scene'
import type { Hall } from './sound'
import type { Tellak } from './tellak'
import { WEAR_BOX, wearArt, type Wear } from './wear'

export interface SpareCalls {
  /** Everybody who stands on the plank. */
  standing: () => Potato[]
  /** A spare is up for giving (picked up or hovering), or no longer. */
  offer: (s: Spare, on: boolean) => void
  tap: (s: Spare) => void
  /** He is wearing it now; `off` is what he had to let go for it. */
  given: (p: Potato, w: Wear, off: Wear[]) => void
}
/** A finger that stayed this close to where it landed has only tapped, however much it trembled. */
const WOBBLE = 60
/** Nobody is offered a spare that has not really left its niche: the first potato stands close by. */
const AWAY = 90
type Goal = { x: number; y: number; r: number; who: Potato | null }

/** One accessory in its marble niche. It never runs out. */
export class Spare {
  readonly sprite: Sprite
  readonly drag: DragControl
  /** On its way to somebody, or still growing back: not to be had at the moment. */
  flying = false
  hovering = false
  private near: Potato | null = null
  private pull = { t: 0 }; private grab: Pt = { x: 0, y: 0 }
  private tapped: Control
  /** The finger: where it landed, how far it has been from there, and whether it is out of the niche now. */
  private from: Pt = { x: 0, y: 0 }; private far = 0; private out = false

  constructor(private g: Game, private scene: Scene, private hall: Hall, private tellak: Tellak, readonly wear: Wear, readonly niche: number, private limit: () => number, private calls: SpareCalls) {
    this.sprite = g.add(wearSpare(wear), { parent: scene.on.props, hitRect: [-60, -60, 120, 120], scale: 0 }).idle('breathe', 1.4, 2.8)
    const tap = () => { if (!this.flying) calls.tap(this) }
    /** The touch was taken away: that is no gift. */
    let lost = false
    this.drag = g.drag<Goal>(this.sprite, {
      keep: true, home: false, lift: 1.12, quiet: true,
      onGrab: pt => {
        this.grab = { x: this.sprite.x - pt.x, y: this.sprite.y - pt.y }
        this.from = pt; this.far = 0; this.out = lost = false
        this.pull.t = 0; void g.tween(this.pull, { t: 1 }, { d: 0.14 })
        void this.sprite.squash(0.2); g.sfx('grab', { pitch: 1 + niche * 0.1 })
        this.sprite.rot = 0
        calls.offer(this, true)
      },
      // It settles on the fingertip, a little higher, so that "nearest" means the same to the eye and to the finger.
      limit: p => {
        const x = p.x - this.grab.x, y = p.y - this.grab.y, gone = Math.hypot(x - this.from.x, y - this.from.y)
        this.far = Math.max(this.far, gone); this.out = gone > WOBBLE && Math.hypot(x - this.home.x, y - this.home.y) > AWAY
        return { x: p.x - this.grab.x * this.pull.t, y: p.y - (this.grab.y + 26) * this.pull.t }
      },
      targets: () => !this.out ? [] : [...calls.standing().map(who => ({ x: who.sprite.x, y: who.sprite.y - 66, r: 140, who })), ...(tellak.seated ? [{ x: tellak.sprite.x, y: tellak.sprite.y - 80, r: 84, who: null }] : [])],
      onMove: (_, goal) => this.aim(goal && goal.who && !goal.who.wears.includes(wear) ? goal.who : null),
      onDrop: goal => {
        const who = goal.who
        if (lost) return false
        if (!who) { void this.handBack(); return true }
        if (who.wears.includes(wear)) { void who.sprite.shake(8); return false }
        void this.give(who)
        return true
      },
      // The kit takes a trembling tap for a drag that missed.
      onMiss: cancelled => { if (!cancelled && this.far < WOBBLE) tap() },
      onEnd: cancelled => { lost = cancelled; this.aim(null); calls.offer(this, false); g.after(0, () => { if (!this.flying) this.back() }) },
    })
    this.tapped = g.tap(this.sprite, tap)
    g.onLayout(() => { if (!this.sprite.held && !this.flying) { this.sprite.stop(); this.sprite.at(this.home.x, this.home.y - (this.hovering ? 34 : 0)) } })
  }
  get home(): Pt { const n = layoutOf(this.g).niches[this.niche]; return { x: n.x, y: n.y + 8 } }
  enable(on: boolean): void { this.drag.enabled = this.tapped.enabled = on }
  private aim(who: Potato | null): void {
    if (who === this.near) return
    this.near?.chosen(false); this.near = who
    if (who) { who.chosen(true); this.g.sfx('tap', { pitch: 1 + who.door * 0.08 }) }
  }
  /** Grows in its niche; only a full-sized one can be picked up. */
  async appear(delay = 0): Promise<void> {
    const s = this.sprite
    this.flying = true
    s.at(this.home.x, this.home.y); s.scale = 0; s.rot = 0; s.visible = true; s.touchable = false
    await s.to({ scale: 1 }, { d: 0.35, ease: 'back', delay })
    s.touchable = true; this.flying = false
    // The screen may have turned while it grew.
    this.back()
  }
  private back(): void {
    const h = this.home
    if (Math.hypot(h.x - this.sprite.x, h.y - this.sprite.y) > 30) this.g.sfx('swish', { vol: 0.5 })
    void this.sprite.to({ x: h.x, y: h.y - (this.hovering ? 34 : 0), scale: this.hovering ? 1.25 : 1 }, { d: 0.4, ease: 'back' })
  }
  /** Rises from the niche and waits for somebody to be chosen. */
  hover(on: boolean): void {
    if (on === this.hovering) return
    this.hovering = on
    this.calls.offer(this, on)
    void this.sprite.to({ y: this.home.y - (on ? 34 : 0), scale: on ? 1.25 : 1 }, { d: 0.35, ease: 'back' })
    if (on) this.sprite.idle('bob', 1.2, 0.9); else this.sprite.idle('breathe', 1.4, 2.8)
  }
  /** Leaps onto a potato. The niche fills up again. */
  async give(who: Potato): Promise<void> {
    if (this.flying) return
    this.flying = true
    this.hover(false)
    const { g, sprite: s, wear } = this, [x, y] = WORN[wear], b = WEAR_BOX[wear], far = Math.hypot(who.sprite.x - s.x, who.sprite.y - s.y)
    g.sfx('boing', { pitch: 1.2 })
    const landing = s.leap(who.sprite.x + x, who.sprite.y + y + b.cy, { d: 0.18 + far / 1500, height: 40 + far * 0.16 })
    void s.to({ scale: 0.85, rot: 360 }, { d: 0.18 + far / 1500 })
    await landing
    if (who.state === 'up' || who.state === 'gulp') {
      s.visible = false
      const off = who.dress(wear, this.limit())
      off.forEach((w, i) => this.knockOff(who, w, i))
      g.sfx('snap'); this.hall.note(72 + who.door * 2, 0.35)
      g.burst(who.sprite.x + x, who.sprite.y + y + b.cy, { n: 8, shape: 'star', colors: ['#fff', '#ffe9a8', '#ffc93c'], power: 210, gravity: 120, size: 17, life: 0.6 })
      this.calls.given(who, wear, off)
      void this.appear(0.12)
    } else { this.flying = false; s.rot = 0; this.back() }
  }
  /** What he can no longer wear drops past him into the foam. */
  private knockOff(who: Potato, w: Wear, i: number): void {
    const { g } = this, [x, y] = WORN[w], s = g.add(wearArt(w), { parent: this.scene.on.fall, inert: true, x: who.sprite.x + x, y: who.sprite.y + y })
    const side = who.door % 2 ? 1 : -1
    void s.to({ rot: 220 * side }, { d: 0.75, ease: 'linear' })
    void s.leap(who.sprite.x + side * (58 + i * 20), layoutOf(g).pool - 10, { d: 0.75, height: 130 }).then(() => {
      this.hall.play('lop', { pitch: 1.5, vol: 0.5 }); g.fx.ring(s.x, s.y, 60, '#ffffff', 0.4)
      g.burst(s.x, s.y - 16, { n: 8, shape: 'dot', colors: ['#fff'], power: 200, size: 18, life: 0.5, angle: -90, spread: 140 })
      s.remove()
    })
  }
  /** Tellak has no use for it. */
  private async handBack(): Promise<void> {
    this.flying = true
    const { g, tellak } = this
    await this.sprite.to({ x: tellak.sprite.x - 46, y: tellak.sprite.y - 70 }, { d: 0.15 })
    void tellak.pat()
    await g.wait(0.14)
    this.flying = false
    this.back()
  }
}

/** The little towels in front of the niches, until there is something to give. */
export class Curtain {
  private sprite: Sprite
  shut = true
  constructor(private g: Game, scene: Scene, readonly niche: number) {
    this.sprite = g.add(`<g transform="translate(0 -24)"><g transform="translate(0 30)">${curtainArt()}</g></g>`, { parent: scene.on.props, inert: true })
    g.onLayout(() => { const n = layoutOf(g).niches[niche]; this.sprite.at(n.x, n.y) })
  }
  open(): void {
    if (!this.shut) return
    this.shut = false; this.g.sfx('swish')
    void this.sprite.to({ sy: 0.05, alpha: 0 }, { d: 0.35, ease: 'inBack' })
  }
  tickle(): void { void this.sprite.wobble(6); this.g.sfx('swish', { vol: 0.5 }) }
}
