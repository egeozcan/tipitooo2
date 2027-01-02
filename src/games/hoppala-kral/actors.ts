import { face, type EaseName, type Game, type Mood, type Pt, type Sprite } from '../../kit'
import type { Carpet } from './carpet'
import { armour, bowl, bowlStand, bowTie, fish, guardArm, guardBody, guardFace, harpFrame, moustache, nagmeArm, nagmeBody, nagmeHead, peacockBody, peacockFace, peacockTail, rifkiBody, rifkiFace, rifkiSeated, strings, sugar, teaGlass, tray, trayArm } from './cast-art'
import { crown } from './king-art'
import { places } from './layout'
import { clamp, Gaze, Spring, steps } from './motion'
import { P } from './palette'

const GRAVITY = 1500
const RAD = Math.PI / 180

/** Somebody or something that stands on the carpet and is thrown up by every wave, 40% higher than the king. */
export abstract class Actor {
  readonly root: Sprite
  /** Touch box in stage units round its feet: half width and height. */
  box = { w: 60, h: 190 }
  /** Height over the carpet's ground, and speed. */
  z = 0
  protected vz = 0
  protected floor = 0
  /** Somebody else moves it: the finale holds it in the air. */
  free = false
  protected tilt = 0

  constructor(protected g: Game, protected carpet: Carpet, /** Stage x, which changes while the view moves. */ readonly x: () => number, parent?: Sprite) {
    this.root = g.add('', { inert: true, parent, scale: places(g).cast })
  }
  /** Stage y of the ground below it. Everybody stands a little behind the king. */
  protected ground(): number { const x = this.x(); return places(this.g).line - 15 - this.carpet.rise(x) }
  protected gravity(): number { return GRAVITY }
  protected onLaunch(_v: number): void {}
  protected onLand(_v: number): void {}
  /** A small jump of its own. */
  hop(v = 380): void { if (this.z <= this.floor + 2 && !this.free) { this.vz = v; this.onLaunch(v) } }
  tap(): void { this.hop(); this.g.sfx('boing', { pitch: 1.2, vol: 0.5 }) }

  update(dt: number, now: number, look: Pt | null): void {
    const x = this.x()
    if (!this.free) {
      const floor = this.carpet.lift(x), push = (floor - this.floor) / Math.max(0.004, dt), was = this.z
      this.floor = floor
      steps(dt, h => { this.vz -= this.gravity() * h; this.z += this.vz * h })
      if (this.z <= floor) {
        if (was > floor + 6 && this.vz < -140) { this.onLand(-this.vz); void this.root.squash(clamp(-this.vz / 2600, 0.05, 0.2)) }
        const before = this.vz
        this.z = floor; this.vz = clamp(push * 1.35, 0, 620)
        if (this.vz > 150 && before < 150) this.onLaunch(this.vz)
      }
      const lean = this.z > floor + 4 ? clamp(this.vz * 0.02, -7, 7) : clamp(this.carpet.slope(x) * 0.5, -15, 15)
      this.tilt += (lean - this.tilt) * (1 - Math.exp(-dt * 12))
      this.root.at(x, this.ground() - this.z); this.root.rot = this.tilt
    }
    this.live(dt, now, look)
  }
  protected abstract live(dt: number, now: number, look: Pt | null): void
  layout(): void { this.root.scale = places(this.g).cast }
  protected eyes(gaze: Gaze, look: Pt | null, dt: number, height: number): void {
    if (!look) { gaze.look(0, 0, dt); return }
    const dx = look.x - this.root.x, dy = look.y - (this.root.y - height), l = Math.max(80, Math.hypot(dx, dy))
    gaze.look((dx / l) * 1.2, dy / l, dt)
  }
}

/** Butler. Whatever happens, his face stays as it is. */
export class Rifki extends Actor {
  readonly tray: Sprite
  readonly glass: Sprite
  private body: Sprite
  private arm: Sprite
  private head: Sprite
  private tie: Sprite
  private lip: Sprite
  private hat: Sprite
  private gaze: Gaze
  private cup = new Spring(0, 260, 10)
  private plate = new Spring(0, 150, 9)
  private lumps: Sprite[] = []
  private full = 1
  private seated = false
  /** How much of his turn is a somersault, in degrees. The tray stays level all the way round: not a drop is lost. */
  somersault = 0
  onLanded: () => void = () => {}
  private whirls = { tie: 0, lip: 0, tray: 0 }

  constructor(g: Game, carpet: Carpet, x: () => number, parent?: Sprite) {
    super(g, carpet, x, parent)
    this.box = { w: 52, h: 190 }
    const add = (art: string, x: number, y: number, p: Sprite = this.root) => g.add(art, { parent: p, x, y })
    this.body = add(rifkiBody(), 0, 0)
    this.arm = add(trayArm(), -31, -132)
    this.tray = add(tray(), -32, -36, this.arm)
    this.glass = add(teaGlass(1), -12, 1, this.tray)
    this.head = add('', 0, -180)
    const f = add(rifkiFace(), 0, 0, this.head)
    this.gaze = new Gaze(f, 3)
    this.lip = add(moustache(), 0, 14, this.head)
    this.hat = add(crown(), 0, -14, this.head); this.hat.visible = false; this.hat.scale = 0.95
    this.tie = add(bowTie(), 0, -141)
  }
  protected onLand(v: number): void { this.cup.v += v * 0.5; if (v > 260) this.onLanded() }
  protected live(dt: number, now: number, look: Pt | null): void {
    this.eyes(this.gaze, look, dt, 150)
    // The tray stays level, the glass keeps hopping a little longer.
    this.plate.to(this.somersault - this.root.rot - this.arm.rot, dt)
    const turn = (key: keyof Rifki['whirls'], s: Sprite, speed: number) => {
      if (this.whirls[key] <= 0) return
      this.whirls[key] -= dt
      s.rot = this.whirls[key] > 0 ? now * speed * Math.min(1, this.whirls[key] * 2) * 57 : 0
    }
    if (this.whirls.tray <= 0) this.tray.rot = this.plate.x - this.somersault
    turn('tie', this.tie, 24); turn('lip', this.lip, 21); turn('tray', this.tray, 15)
    steps(dt, h => { this.cup.to(0, h); if (this.cup.x < 0) { this.cup.x = 0; this.cup.v = Math.abs(this.cup.v) * 0.35 } })
    this.glass.y = 1 - this.cup.x
  }
  /** Where the tea is on the stage. */
  get teaAt(): Pt { return this.glass.center() }
  sit(on: boolean): void { if (on !== this.seated) { this.seated = on; this.body.draw(on ? rifkiSeated() : rifkiBody()) } }
  fill(full: number): void { this.full = full; this.glass.draw(teaGlass(full)) }
  setLumps(n: number): void {
    for (const s of this.lumps) s.remove()
    // A tower that one can count, with the glass beside it.
    this.glass.x = n ? 15 : -12
    this.lumps = Array.from({ length: n }, (_, i) => this.g.add(sugar(), { parent: this.tray, x: -24 + (i % 2) * 4, y: -18 - i * 31, scale: 1.3 }))
  }
  /** One sugar lump goes *cup* into the tea. */
  async sweeten(): Promise<boolean> {
    const s = this.lumps.pop()
    if (!s) return false
    await s.leap(15, -40, { d: 0.34, height: 50 })
    s.remove()
    this.g.sfx('drip'); this.g.noise({ from: 900, to: 400, dur: 0.08, vol: 0.14, q: 3 })
    const t = this.teaAt
    this.g.burst(t.x, t.y - 34, { n: 5, shape: 'drop', colors: [P.tea, '#E2702F'], power: 130, gravity: 620, size: 9, life: 0.45 })
    void this.glass.squash(0.2)
    return true
  }
  /** His tie, his moustache or his tray whirls like a propeller. */
  whirl(what: 'tie' | 'lip' | 'tray'): void { this.whirls[what] = 1.9; this.g.sfx('vin', { pitch: what === 'tie' ? 1.15 : what === 'lip' ? 1 : 0.85 }) }
  /** The crown over his unmoved eyes. */
  wear(on: boolean): void { this.hat.visible = on; if (on) { void this.hat.squash(0.25); void this.head.wobble(5) } }
  get hatAt(): Pt { return this.head.center() }
  /** Hüüüp. The best tea in the world goes down without a change of his face. */
  async drink(): Promise<void> {
    const { g } = this
    void this.arm.to({ rot: 34 }, { d: 0.35, ease: 'inOut' })
    await this.tray.to({ x: -14, y: -44 }, { d: 0.35, ease: 'inOut' })
    g.sfx('hup')
    const level = { v: this.full }
    await g.tween(level, { v: 0.35 }, { d: 0.9, ease: 'inOut', onUpdate: () => this.fill(Math.round(level.v * 14) / 14) })
    await g.wait(0.15)
    void this.arm.to({ rot: 0 }, { d: 0.4 }); void this.tray.to({ x: -32, y: -36 }, { d: 0.4 })
  }
}

/** The guard's height up to the brim of his hat, and half his width. */
const PLANK = { long: 196, half: 30 }
/** Guard. A plank can hop, salute and fall over. */
export class Guard extends Actor {
  private arm: Sprite
  private face: Sprite
  private gaze: Gaze
  private mood: Mood = 'smile'
  private fallen = false
  /** Degrees by which he has toppled over around his feet, to the right or (negative) to the left. He stays where he belongs, also while the view moves on, and waves still toss him. */
  private plank = { lean: 0 }
  constructor(g: Game, carpet: Carpet, x: () => number, parent?: Sprite) {
    super(g, carpet, x, parent)
    this.box = { w: 50, h: 190 }
    g.add(guardArm(-1), { parent: this.root, x: -42, y: -132 })
    g.add(guardBody(), { parent: this.root })
    this.face = g.add(guardFace('smile'), { parent: this.root, x: 0, y: -153 })
    this.gaze = new Gaze(this.face, 4)
    this.arm = g.add(guardArm(1), { parent: this.root, x: 42, y: -132 })
  }
  express(m: Mood): void { if (m !== this.mood) { this.mood = m; this.face.draw(guardFace(m)); this.gaze.find() } }
  protected onLaunch(): void { if (!this.fallen) this.express('wow') }
  protected onLand(v: number): void { if (!this.fallen) this.express('smile'); this.g.sfx('knock', { pitch: 0.9, vol: clamp(v / 700, 0.2, 0.7) }) }
  protected live(dt: number, _now: number, look: Pt | null): void {
    const { root, plank: { lean } } = this
    // Once he lies down, half his width is between the carpet and his middle.
    if (lean && !this.free) { root.y -= PLANK.half * root.scale * Math.sin(Math.abs(lean) * RAD); root.rot += lean }
    this.eyes(this.gaze, look, dt, 125)
  }
  /** How far he can topple to the right: flat on the floor, or until he leans against a step. */
  private get slant(): number {
    const { carpet, root } = this, x = this.x(), under = carpet.rise(x), long = PLANK.long * root.scale, half = PLANK.half * root.scale
    const free = (deg: number) => {
      for (let s = half; s <= long; s += 4) if (carpet.rise(x + half * Math.cos(deg * RAD) + s * Math.sin(deg * RAD)) - under > s * Math.cos(deg * RAD) + 2) return false
      return true
    }
    for (let deg = 86; deg > 30; deg--) if (free(deg)) return deg
    return 30
  }
  /** Salutes so hard that he falls over, still straight. `way`: to the right or to the left. */
  async salute(way: 1 | -1 = 1): Promise<void> {
    if (this.fallen || this.free) return
    this.fallen = true
    const { g, root } = this, turn = (deg: number, d: number, ease: EaseName = 'out') => g.tween(this.plank, { lean: way * deg }, { d, ease })
    this.express('happy')
    await this.arm.to({ rot: -152 }, { d: 0.16, ease: 'back' })
    g.sfx('click'); await g.wait(0.14)
    this.express('wow')
    await turn(12, 0.22, 'inOut')
    const flat = way > 0 ? this.slant : 86
    await turn(flat, 0.3, 'in')
    g.sfx('thud', { pitch: 1.2 }); this.express('joy')
    const a = flat * RAD, tip = PLANK.long * root.scale * 0.75
    g.burst(root.x + way * tip * Math.sin(a), root.y - tip * Math.cos(a) + 12, { n: 8, shape: 'dot', colors: [P.ivory, P.stoneDark], power: 150, gravity: 300, size: 12, life: 0.5 })
    await turn(flat - 7, 0.1); await turn(flat, 0.12, 'in')
    // Long enough for the view to leave him lying there.
    await g.wait(1.5)
    void this.arm.to({ rot: 0 }, { d: 0.3 })
    await turn(0, 0.45, 'back')
    this.fallen = false; this.express('smile')
  }
  tap(): void { super.tap(); if (!this.fallen) void this.arm.to({ rot: -152 }, { d: 0.14 }).then(() => this.arm.to({ rot: 0 }, { d: 0.3, delay: 0.4 })) }
}

/** Nağme Hanım plays on while she flies. */
export class Harpist extends Actor {
  private strings: Sprite
  private arm: Sprite
  private face: Sprite
  private swing = new Spring(0, 900, 5)
  private shown = 0
  private mood: Mood = 'joy'
  constructor(g: Game, carpet: Carpet, x: () => number, parent?: Sprite) {
    super(g, carpet, x, parent)
    this.box = { w: 62, h: 190 }
    const harp = g.add(harpFrame(), { parent: this.root, x: 34 })
    this.strings = g.add(strings(), { parent: harp })
    const her = g.add(nagmeBody(), { parent: this.root, x: -18 }).idle('sway', 0.6, 2.2)
    const head = g.add(nagmeHead(), { parent: her, x: -4, y: -104 })
    this.face = g.add(this.look('joy'), { parent: head })
    this.arm = g.add(nagmeArm(), { parent: her, x: 2, y: -64 })
  }
  private look(m: Mood): string { return face(m, 0.7, { gap: 18 }) }
  private express(m: Mood): void { if (m !== this.mood) { this.mood = m; this.face.draw(this.look(m)) } }
  /** Tıngırrr: a run over the strings, higher with more swing. */
  strum(v: number): void {
    const { g } = this, top = clamp(v / 480, 0.3, 1), notes = ['C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6', 'E6'], n = 4 + Math.round(top * 4)
    for (let i = 0; i < n; i++) g.note('pluck', notes[i], { vol: 0.32 * (0.6 + top * 0.4), delay: i * 0.042, dur: 0.5 })
    this.swing.v += 34 * (0.5 + top)
    void this.arm.to({ rot: -34 }, { d: 0.08 }).then(() => this.arm.to({ rot: 0 }, { d: 0.4, ease: 'elastic' }))
    g.burst(this.root.x + 16, this.root.y - 130, { n: 3 + Math.round(top * 3), shape: 'note', colors: [P.nagme, P.goldDark, P.guard], power: 170, gravity: -140, angle: -80, spread: 90, size: 20, life: 1 })
  }
  protected onLaunch(v: number): void { this.strum(v); this.express('wow') }
  protected onLand(): void { this.express('joy') }
  protected live(dt: number): void {
    const s = clamp(this.swing.to(0, dt), -1, 1)
    if (Math.abs(s - this.shown) > 0.05) { this.shown = s; this.strings.draw(strings(s)) }
  }
  tap(): void { super.tap() }
}

/** Peacock: up like everybody, down by parachute, pırrr. */
export class Peacock extends Actor {
  private tail: Sprite
  private face: Sprite
  private gaze: Gaze
  private fan = { open: 0 }
  private drawn = 0
  private beat = 0
  constructor(g: Game, carpet: Carpet, x: () => number, parent?: Sprite) {
    super(g, carpet, x, parent)
    this.box = { w: 58, h: 150 }
    this.tail = g.add(peacockTail(0), { parent: this.root, y: -40 })
    const body = g.add(peacockBody(), { parent: this.root }).idle('breathe', 1.2)
    this.face = g.add(peacockFace('smile'), { parent: body, x: 1, y: -90 })
    this.gaze = new Gaze(this.face, 4)
  }
  protected gravity(): number { return this.vz < 0 ? GRAVITY * (1 - this.fan.open * 0.5) : GRAVITY * 0.8 }
  protected onLaunch(v: number): void { if (v > 150) { void this.g.tween(this.fan, { open: 1 }, { d: 0.3, ease: 'back' }); this.face.draw(peacockFace('wow')); this.gaze.find() } }
  protected onLand(): void { void this.g.tween(this.fan, { open: 0 }, { d: 0.5, delay: 0.5 }); this.face.draw(peacockFace('smile')); this.gaze.find() }
  protected live(dt: number, now: number, look: Pt | null): void {
    this.eyes(this.gaze, look, dt, 80)
    if (this.z > this.floor + 20 && this.vz < 0) {
      this.vz = Math.max(this.vz, -150)
      this.root.x = this.x() + Math.sin(now * 5) * 7; this.root.rot = Math.sin(now * 5) * 8
      if ((this.beat -= dt) < 0) { this.beat = 0.09; this.g.noise({ from: 700, to: 420, dur: 0.05, vol: 0.09, q: 2 }) }
    }
    if (Math.abs(this.fan.open - this.drawn) > 0.03) { this.drawn = this.fan.open; this.tail.draw(peacockTail(this.fan.open)) }
  }
}

/** Empty armour. In the air its pieces part, and they come down one after the other: tangır tungur. */
export class Armour extends Actor {
  private parts: { s: Sprite; gap: Spring }[]
  constructor(g: Game, carpet: Carpet, x: () => number, parent?: Sprite) {
    super(g, carpet, x, parent)
    this.box = { w: 54, h: 180 }
    this.parts = ([0, 1, 2] as const).map(i => ({ s: g.add(armour(i), { parent: this.root }), gap: new Spring(0, 150, 7) }))
  }
  protected onLaunch(v: number): void { this.parts[1].gap.v += v * 0.9; this.parts[2].gap.v += v * 2 }
  protected onLand(v: number): void { this.g.sfx('tangir', { vol: clamp(v / 600, 0.3, 0.9), pitch: 0.9 + this.g.rnd.next() * 0.2 }) }
  protected live(dt: number, now: number): void {
    for (const p of this.parts) {
      steps(dt, h => { p.gap.to(0, h); if (p.gap.x < 0) { p.gap.x = 0; p.gap.v *= -0.3 } })
      p.s.y = -p.gap.x; p.s.rot = Math.sin(now * 13 + p.s.id) * Math.min(9, p.gap.x * 0.3)
    }
  }
}

/** The goldfish uses every wave for a somersault. */
export class Goldfish extends Actor {
  private bowl: Sprite
  private fish: Sprite
  private loop = 0
  constructor(g: Game, carpet: Carpet, x: () => number, parent?: Sprite) {
    super(g, carpet, x, parent)
    this.box = { w: 54, h: 130 }
    g.add(bowlStand(), { parent: this.root })
    this.bowl = g.add(bowl(), { parent: this.root, y: -38 })
    this.fish = g.add(fish(), { parent: this.bowl, y: -58 })
  }
  protected onLaunch(v: number): void {
    if (this.loop > 0 || v < 150) return
    this.loop = 0.001
    this.g.sfx('splash', { pitch: 1.5, vol: 0.5 })
    this.g.burst(this.root.x, this.root.y - 130, { n: 7, shape: 'drop', colors: ['#7CCBE0', '#CDEBF4'], power: 240, angle: -90, spread: 70, size: 13, life: 0.7 })
  }
  protected onLand(): void { this.g.sfx('bubble', { pitch: 0.8, vol: 0.6 }); void this.bowl.wobble(6) }
  protected live(dt: number, now: number): void {
    if (this.loop > 0) {
      this.loop = Math.min(1, this.loop + dt / 0.95)
      const a = this.loop * Math.PI * 2
      this.fish.x = -Math.sin(a) * 34; this.fish.y = -58 - (1 - Math.cos(a)) * 52; this.fish.rot = -this.loop * 360; this.fish.sx = 1
      if (this.loop >= 1) { this.loop = 0; this.fish.rot = 0; this.g.sfx('drip', { pitch: 0.8 }) }
    } else { const t = now * 1.1; this.fish.x = Math.sin(t) * 17; this.fish.y = -56 + Math.sin(t * 2.3) * 4; this.fish.sx = Math.cos(t) > 0 ? -1 : 1 }
  }
}
/** Table and throne: heavy, but nothing stays down in this palace. */
export class Furniture extends Actor {
  /** Turns round its middle. */
  readonly turn: Sprite
  constructor(g: Game, carpet: Carpet, x: () => number, parent: Sprite, art: string, middle: number, height: number, wide = 62) {
    super(g, carpet, x, parent)
    this.box = { w: wide, h: height }
    this.turn = g.add('', { parent: this.root, y: -middle })
    g.add(art, { parent: this.turn, y: middle })
  }
  protected gravity(): number { return 2100 }
  protected onLand(v: number): void { this.g.sfx('thud', { pitch: 1.1, vol: clamp(v / 800, 0.15, 0.55) }) }
  protected live(): void {}
}
export const PROPS = [Peacock, Armour, Goldfish] as const
