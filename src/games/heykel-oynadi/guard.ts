import type { Pt, Sprite } from '../../kit'
import { standStill, strike } from './band'
import { Figure } from './figure'
import type { Hall } from './hall'
import { places, type Spot } from './layout'
import { dust } from './limbs'
import { Paint, P, type Light } from './palette'
import { FEET, type Pose } from './rig'

export type Gag = 'arm' | 'leg' | 'head' | 'thing'
type Place = 'bed' | 'check' | (() => Spot)
const LAMP = { x: 0, y: -196 }

/** Bekçi Rıza. He sleeps standing up, checks the statues with the lantern on his belly, and falls over whatever he can't hold. */
export class Guard {
  readonly root: Sprite
  readonly fig = new Figure('riza')
  asleep = false
  looking = true
  private body: Sprite
  private lamp: Sprite
  private beam: Sprite
  private snore: Sprite
  private target: (() => { x: number; y: number; rx: number; ry: number }) | null = null
  private light: Light = 'day'
  private place: Place = 'check'
  private walking = 0
  private pace = 0
  /** Every new scene of his cancels the one before. */
  private scene = 0
  private wobbly = 0

  constructor(private h: Hall) {
    const { g } = h
    this.beam = g.add('', { inert: true, alpha: 0 })
    this.root = g.add('', { inert: true, layer: 'front' })
    this.body = g.add('', { parent: this.root })
    this.body.art.append(this.fig.el)
    this.lamp = g.add('', { parent: this.body })
    this.snore = g.add(`<circle r="30" fill="#DFF2FA" opacity=".8"/><circle cx="-9" cy="-10" r="8" fill="#fff"/>`, { parent: this.body, scale: 0 })
    this.fig.limpL = this.fig.limpR = 1
    this.drawLamp()
    h.adopt(this.fig, false)
    g.onLayout(() => this.settle())
    g.tick((dt, now) => this.live(dt, now))
  }
  private spot(at: Place): Spot { const p = places(this.h.g); return typeof at === 'function' ? at() : { ...p[at], s: p.guard } }
  private settle(): void { this.root.stop(); const q = this.spot(this.place); this.root.scale = q.s; this.root.at(q.x, q.y) }
  /** Top of the cap. */
  get crown(): Pt { const c = this.fig.bones('head')[2], k = this.root.scale; return { x: this.root.x + c.x * k, y: this.root.y + (c.y - 14) * k } }
  isOver(p: Pt): boolean { return Math.abs(p.x - this.root.x) < 72 && p.y > this.root.y - 275 && p.y < this.root.y + 18 }
  setLight(l: Light): void { this.light = l; this.fig.setLight(l); this.drawLamp() }

  private drawLamp(): void {
    const p = new Paint(this.light), on = !!this.target
    this.lamp.draw(p.cutLine('M-26 -26Q0 -58 26 -26', '#5B4A3C', 7) + p.cutOval(0, 0, 40, 40, '#C98F35') + (on ? `<circle r="30" fill="${P.gold}"/><circle r="19" fill="#FFF3C4"/>` : p.oval(0, 0, 30, 30, '#8F9DB0') + p.oval(-8, -9, 9, 7, '#C5D0DE')))
  }
  /** Turn the lantern on something, or off with null. */
  shine(target: Guard['target']): void {
    this.target = target
    this.drawLamp()
    if (target) this.drawBeam()
    void this.beam.to({ alpha: target ? 1 : 0 }, { d: target ? 0.12 : 0.1 })
  }
  /** A cone of light from the lamp round an ellipse on the wall. */
  private drawBeam(): void {
    const t = this.target?.()
    if (!t) return
    const k = this.root.scale, a = { x: this.root.x + (this.lamp.x + this.body.x) * k, y: this.root.y + (this.lamp.y + this.body.y) * k }
    // In a space where the ellipse is a circle of radius 1, the tangents are easy.
    const u = { x: (a.x - t.x) / t.rx, y: (a.y - t.y) / t.ry }, d = Math.max(1.05, Math.hypot(u.x, u.y)), mid = Math.atan2(u.y, u.x), half = Math.acos(1 / d)
    const at = (w: number) => `${(t.x + Math.cos(w) * t.rx).toFixed(1)} ${(t.y + Math.sin(w) * t.ry).toFixed(1)}`
    this.beam.draw(`<path d="M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${at(mid - half)}A${t.rx} ${t.ry} 0 ${half > Math.PI / 2 ? 0 : 1} 0 ${at(mid + half)}Z" fill="#FFCF5C" opacity=".72"/><ellipse cx="${t.x}" cy="${t.y}" rx="${t.rx * 0.82}" ry="${t.ry * 0.86}" fill="#FFE59C" opacity=".8"/>`)
  }

  private live(dt: number, now: number): void {
    const { fig, g } = { fig: this.fig, g: this.h.g }
    if (this.walking) {
      const before = Math.floor(this.pace / Math.PI)
      this.pace += dt * this.walking
      const s = Math.sin(this.pace)
      fig.footY = FEET[1].y - Math.max(0, s) * 26; fig.otherY = -Math.max(0, -s) * 26
      fig.hipX = s * 9; fig.lean = s * 3; fig.swing = -s * 0.8
      if (Math.floor(this.pace / Math.PI) !== before) g.sfx('terlik', { pitch: before % 2 ? 0.92 : 1.08, vol: 0.7 })
    } else if (this.asleep) {
      const breath = Math.sin(now * 1.9)
      fig.belly = breath * 0.03; fig.chin = -6 + breath * 4
      this.snore.scale = Math.max(0, 0.65 + breath * 0.75)
      this.snore.at(fig.joint('head').x - 26, fig.joint('head').y - 20 - this.snore.scale * 22)
    }
    if (this.wobbly) { fig.lean = Math.sin(now * 9) * this.wobbly; fig.hipX = Math.sin(now * 7 + 1) * this.wobbly * 1.4 }
    const a = (fig.lean * Math.PI) / 180
    this.lamp.at(fig.hipX + LAMP.x + Math.sin(a) * 8, LAMP.y + fig.hipY)
    if (this.target) this.drawBeam()
  }
  private begin(): () => boolean { const mine = ++this.scene; return () => mine === this.scene }
  private hang(d = 0.3): void { void this.h.g.tween(this.fig, { limpL: 1, limpR: 1, armL: 0, armR: 0, footX: FEET[1].x, footY: FEET[1].y, otherX: 0, otherY: 0, hipX: 0, hipY: 0, lean: 0, whirlL: 0, whirlR: 0, swing: 0, hatY: 0, hatRot: 0 }, { d }) }

  /** Shuffle somewhere in `d` seconds. Resolves with false if something else came up on the way. */
  async walk(to: Place, d: number): Promise<boolean> {
    const alive = this.begin(), q = this.spot(to)
    this.asleep = false; this.wobbly = 0; this.snore.scale = 0; this.place = to
    this.hang(0.2)
    void this.body.to({ rot: 0, x: 0, y: 0 }, { d: 0.2 })
    this.walking = d < 1.2 ? 15 : 9
    await this.root.to({ x: q.x, y: q.y }, { d, ease: 'linear' })
    if (!alive()) return false
    this.walking = 0; this.hang(0.15)
    return true
  }
  sleep(): void {
    this.begin()
    const { fig } = this, { g } = this.h
    this.walking = 0; this.wobbly = 0; this.place = 'bed'; this.asleep = true; this.looking = false
    fig.setBack(false); fig.express('sleepy'); this.shine(null)
    this.hang(); void g.tween(fig, { head: 1.7, lean: 5 }, { d: 0.5 })
    const alive = this.scene
    const snoring = () => { if (this.scene !== alive) return; g.sfx('horlama', { vol: 0.45 }); g.after(3.3, snoring) }
    g.after(0.8, snoring)
  }
  wake(): void {
    const { fig } = this, { g } = this.h
    this.asleep = false; this.looking = true
    if (this.snore.scale > 0.1) { g.sfx('pop', { pitch: 1.3 }); this.snore.scale = 0 }
    fig.setBack(false); fig.express('wow')
    void g.tween(fig, { head: 1, lean: 0, chin: 0, belly: 0 }, { d: 0.15 })
    this.capJump()
  }
  capJump(): void {
    const { g } = this.h, { fig } = this
    void g.tween(fig, { hatY: -46, hatRot: g.rnd.pick([-22, 22]) }, { d: 0.16 }).then(() => g.tween(fig, { hatY: 0, hatRot: 0 }, { d: 0.42, ease: 'bounce' }))
    g.sfx('boing', { pitch: 1.5, vol: 0.7 })
  }
  /** Not awake yet, but it won't be long. */
  yawn(): void {
    const { g } = this.h, { fig } = this
    if (!this.asleep) return
    g.sfx('esneme'); fig.express('wow')
    void g.tween(fig, { armL: 2, limpL: 0 }, { d: 0.5 }).then(() => { if (this.asleep) { fig.express('sleepy'); void g.tween(fig, { armL: 0, limpL: 1 }, { d: 0.5, delay: 0.3 }) } })
  }

  copy(p: Pose, wobble = 0): void {
    this.begin()
    this.walking = 0; this.wobbly = wobble
    const { fig } = this
    fig.otherY = 0; fig.swing = 0
    strike(this.h.g, fig, p, 0.3)
    this.h.g.sfx('swish', { pitch: 1.2, vol: 0.5 })
  }
  /** Legs, arms or head give out, each in its own way. Then he slips. */
  async gag(kind: Gag, look: [number, number]): Promise<void> {
    const alive = this.begin(), { g } = this.h, { fig } = this
    fig.express(kind === 'thing' ? 'cross' : 'wow', look)
    if (kind === 'arm') {
      this.wobbly = 9
      void g.tween(fig, { whirlL: -1080, whirlR: 1080 }, { d: 1, ease: 'linear' })
      for (let i = 0; i < 4 && alive(); i++) { g.sfx('whoosh', { pitch: 1 + i * 0.15, vol: 0.6 }); await g.wait(0.25) }
    } else if (kind === 'leg') {
      this.wobbly = 5
      for (let i = 0; i < 3 && alive(); i++) { g.sfx('boing', { pitch: 1.1 + i * 0.18, vol: 0.6 }); void this.body.hop(46, 0.32); void this.body.to({ x: [-26, 20, -10][i] }, { d: 0.3 }); await g.wait(0.33) }
    } else {
      this.wobbly = 0
      if (kind === 'thing') for (let i = 0; i < 2 && alive(); i++) { void g.tween(fig, { lean: -16, chin: 14 }, { d: 0.12 }).then(() => g.tween(fig, { lean: -11, chin: 4 }, { d: 0.1 })); g.noise({ type: 'highpass', from: 2400, dur: 0.13, vol: 0.12, attack: 0.05 }); await g.wait(0.27) }
      if (!alive()) return
      g.sfx('creak'); void this.body.to({ rot: -34 }, { d: kind === 'head' ? 0.95 : 0.45, ease: 'in' })
      await g.wait(kind === 'head' ? 0.95 : 0.45)
    }
  }
  /** Feet fly up, down he goes on his bottom. */
  async topple(): Promise<void> {
    const alive = this.begin(), { g } = this.h, { fig } = this
    this.walking = 0; this.wobbly = 0; this.asleep = false; this.snore.scale = 0
    fig.express('wow')
    void g.tween(fig, { whirlL: 0, whirlR: 0, armL: 2, armR: 2, limpL: 0, limpR: 0, footX: 130, footY: 60, otherX: 90, otherY: -95, lean: 0, hatY: -90, hatRot: 60, hipX: 0 }, { d: 0.17 })
    void this.body.to({ rot: 0, y: -60 }, { d: 0.17 })
    await g.wait(0.17)
    if (!alive()) return
    void this.body.to({ y: 0, x: 0 }, { d: 0.16, ease: 'in' })
    void g.tween(fig, { hipY: 150, footX: 105, footY: 190, otherX: 85, otherY: 0, armL: 0.55, armR: 0.55 }, { d: 0.16, ease: 'in' })
    await g.wait(0.16)
    if (!alive()) return
    g.sfx('kut'); g.sfx('thud', { pitch: 0.8 })
    fig.express('cross')
    void this.body.squash(0.3)
    void g.tween(fig, { hatY: 0, hatRot: 0, head: 1 }, { d: 0.5, ease: 'bounce' })
    dust(this.h, { x: this.root.x, y: this.root.y - 6 }, 16, 300)
  }
  /** Back to bed after a fall, still rubbing his behind. */
  async limpToBed(): Promise<void> {
    const alive = this.begin(), { g } = this.h
    await g.wait(0.7)
    if (!alive()) return
    this.fig.express('sad')
    void g.tween(this.fig, { hipY: 0 }, { d: 0.35, ease: 'back' })
    if (await this.walk('bed', 1.3)) this.sleep()
  }
  shrug(): void {
    const { g } = this.h, { fig } = this
    void g.tween(fig, { armL: 1.35, armR: 1.35, limpL: 0, limpR: 0, chin: -10, head: 1.5 }, { d: 0.22, ease: 'back' }).then(() => { this.hang(0.4); void g.tween(fig, { chin: 0, head: 1 }, { d: 0.4, delay: 0.3 }) })
  }
  /** Turned away, he sees nothing. */
  turn(away: boolean): void {
    if (this.looking !== away) return
    this.looking = !away
    void this.body.to({ sx: 0.08 }, { d: 0.07 }).then(() => { this.fig.setBack(away); void this.body.to({ sx: 1 }, { d: 0.16, ease: 'back' }) })
  }
  /** Up again after a fall, into the next pose. */
  rise(p: Pose): void {
    this.begin()
    void this.h.g.tween(this.fig, { hipY: 0, otherX: 0, otherY: 0, hatY: 0, hatRot: 0 }, { d: 0.24, ease: 'back' })
    this.fig.express('peek'); strike(this.h.g, this.fig, p, 0.28)
  }
  /** Up and dancing, half asleep. */
  join(): void { this.begin(); this.asleep = false; this.snore.scale = 0; this.looking = true; this.walking = 0; this.wobbly = 0; this.fig.setBack(false); this.fig.belly = 0; this.fig.chin = 0; this.fig.express('peek') }
  /** Morning finds him on a plinth, stiff as marble, one slipper missing. */
  freeze(at: () => Spot, p: Pose): void {
    const { g } = this.h, { fig } = this
    this.begin(); g.clock.stop(fig); this.body.stop(); this.body.at(0, 0); this.body.rot = 0
    this.walking = 0; this.wobbly = 0; this.asleep = false; this.snore.scale = 0
    standStill(fig); fig.limpL = fig.limpR = fig.otherX = fig.otherY = fig.whirlL = fig.whirlR = fig.hatY = fig.hatRot = fig.swing = fig.chin = 0
    fig.stand(p); fig.bare = true; fig.setLight('day'); fig.paint(); fig.express('peek', [-1, -0.4])
    this.place = at
    this.settle()
  }
  stop(): void { this.begin(); this.root.stop(); this.walking = 0; this.hang(0.12); standStill(this.fig) }
}
