import { cut, mix, type Game, type Sprite } from '../../kit'
import { drape } from './art'
import { dedeArt, dedeHeadAt, faceOf, LACE, lookOf, pointingArm, seatsOf, teaGlass, type DedePose, type Expression, type Kind } from './people'

export interface Pose { x: number; y: number; rot?: number; sx?: number; sy?: number }

/** Somebody who can be thrown about. */
export class Actor {
  readonly sp: Sprite
  flying = false
  private flight = 0
  constructor(protected g: Game, parent: Element) { this.sp = g.add('', { parent, inert: true }) }

  place(p: Pose): void {
    this.sp.at(p.x, p.y)
    this.sp.rot = p.rot ?? 0; this.sp.sx = p.sx ?? 1; this.sp.sy = p.sy ?? p.sx ?? 1
  }
  /**
   * Fly to a pose in an arc. The goal is asked again on every frame, so it may move meanwhile.
   * A newer flight replaces this one. `spin` = whole turns on the way.
   */
  async fly(goal: () => Pose, o: { d?: number; height?: number; spin?: number; delay?: number; soft?: boolean } = {}): Promise<boolean> {
    const mine = ++this.flight, s = this.sp, from = { x: s.x, y: s.y, rot: s.rot, sx: s.sx, sy: s.sy }, t = { v: 0 }
    this.flying = true
    await this.g.tween(t, { v: 1 }, {
      d: o.d ?? 0.45, delay: o.delay, ease: o.soft ? 'out' : 'linear',
      onUpdate: () => {
        if (mine !== this.flight || s.removed) return
        const k = t.v, to = goal(), mid = (a: number, b: number) => a + (b - a) * k
        this.place({
          x: mid(from.x, to.x), y: mid(from.y, to.y) - Math.sin(k * Math.PI) * (o.height ?? 90),
          rot: mid(from.rot, (to.rot ?? 0) + (o.spin ?? 0) * 360), sx: mid(from.sx, to.sx ?? 1), sy: mid(from.sy, to.sy ?? to.sx ?? 1),
        })
        this.moved()
      },
    })
    if (mine !== this.flight || s.removed) return false
    this.flying = false
    this.place(goal())
    this.moved()
    return true
  }
  /** Forget the current flight; stay where you are. */
  halt(): void { this.flight++; this.flying = false }
  protected moved(): void {}
}

export class Guest extends Actor {
  readonly seats: number
  /** Set by the house: first cushion, how many people are below and above, and whether two cushions are missing one. */
  seat = 0; layer = 0; load = 0; squeezed = false
  tea = 0
  /** Feet in the air, rocked back a little: see `House.poseOf`. */
  up = false
  readonly head: Sprite
  private legs: Sprite; private feet: Sprite; private front: Sprite; private cup: Sprite; private pointer: Sprite
  private expr: Expression = { mood: 'smile' }

  constructor(g: Game, parent: Element, readonly kind: Kind) {
    super(g, parent)
    const l = lookOf(kind), into = { parent: this.sp, inert: true }
    this.seats = seatsOf(kind)
    this.sp.draw(l.back + l.torso)
    this.legs = g.add(l.legs, into)
    this.head = g.add(`${l.skull}<g class="mask">${faceOf(kind, this.expr)}</g>${l.hat}`, { ...into, y: l.headY })
    this.front = g.add(l.front, into)
    this.cup = g.add(teaGlass(), { ...into, x: l.glass[0], y: l.glass[1] })
    this.pointer = g.add(pointingArm(kind), { ...into, x: 20, y: -40, scale: 0.01 })
    this.pointer.visible = false
    this.feet = g.add(l.soles, into)
    this.feet.visible = false
    this.sp.idle('breathe', 1, 2.2 + (kind.length % 4) * 0.25)
  }
  /** Glasses stay level whatever the body does. */
  protected moved(): void { this.cup.rot = -this.sp.rot }

  get mood(): Expression { return this.expr }
  express(e: Expression): void {
    const a = this.expr
    if (a.mood === e.mood && a.squashed === e.squashed && !!a.hat === !!e.hat && a.look?.[0] === e.look?.[0] && a.look?.[1] === e.look?.[1]) return
    this.expr = e
    const mask = this.head.$('.mask')
    if (mask) mask.innerHTML = faceOf(this.kind, e)
    this.head.art.querySelectorAll('.hat').forEach(h => h.setAttribute('transform', `translate(0 ${e.hat ? lookOf(this.kind).hatDrop : 0})`))
  }
  /** Hop on the cushion, and beam for a moment. */
  hop(h = 34, d = 0.38): void {
    void this.sp.hop(h, d)
    void this.head.wobble(7)
  }
  /** Fill the glass to 0…1. */
  pour(level: number, d = 0.4): void {
    const t = { v: this.tea }, el = this.cup.$('.tea')
    this.tea = level
    void this.g.tween(t, { v: level }, { d, onUpdate: () => el?.setAttribute('transform', `translate(0 12) scale(1 ${t.v.toFixed(3)})`) })
  }
  /** Hüp: the glass comes up to the mouth. */
  async sip(): Promise<void> {
    const l = lookOf(this.kind)
    this.express({ mood: 'yum' })
    void this.cup.to({ x: l.glass[0] * 0.35, y: l.headY + 22, rot: 16 }, { d: 0.14 })
    void this.head.to({ rot: -7 }, { d: 0.14 })
    await this.g.wait(0.3)
    this.pour(Math.max(0, this.tea - 0.35), 0.2)
    void this.cup.to({ x: l.glass[0], y: l.glass[1], rot: 0 }, { d: 0.3, ease: 'back' })
    void this.head.to({ rot: 0 }, { d: 0.3 })
  }
  /** Raise the glass at arm's length, as a greeting. */
  toast(on: boolean): void {
    const [x, y] = lookOf(this.kind).glass, side = x < 0 ? -1 : 1, p = this.pointer
    p.visible = true; p.rot = -58 * side; p.sy = 0.1; p.sx = 0.1 * side; p.x = 18 * side
    void p.to(on ? { sx: side, sy: 1 } : { sx: 0.01, sy: 0.01 }, { d: 0.25, ease: on ? 'back' : 'in' }).then(() => { if (!on) { p.visible = false; p.rot = 0; p.x = 20 } })
    void this.cup.to(on ? { x: 40 * side, y: -84 } : { x, y }, { d: 0.25, ease: 'back' })
  }
  /** Point at the arm of the sofa for a moment. */
  point(): void {
    const p = this.pointer
    p.visible = true
    void p.to({ scale: 1 }, { d: 0.18, ease: 'back' })
    void p.wobble(16)
    this.g.after(1.1, () => void p.to({ scale: 0.01 }, { d: 0.15 }).then(() => { if (p.scale < 0.1) p.visible = false }))
  }
  legsUp(on: boolean): void {
    if (this.up === on) return
    this.up = on
    this.legs.visible = !on; this.feet.visible = on
    this.tuckSkirt(on)
    if (on) { this.feet.scale = 0.5; void this.feet.to({ scale: 1 }, { d: 0.35, ease: 'back' }) } else void this.legs.squash(-0.3)
  }
  /** Büyük Yenge's puffball flies up with her legs, off the two cushions below it. */
  private tuckSkirt(on: boolean): void {
    const skirt = this.front.$('.skirt'), t = { v: on ? 0 : 1 }
    if (skirt) void this.g.tween(t, { v: on ? 1 : 0 }, { d: 0.35, ease: 'back', onUpdate: () => skirt.setAttribute('transform', `translate(0 ${(-14 * t.v).toFixed(1)}) scale(${(1 + 0.04 * t.v).toFixed(3)} ${(1 - 0.36 * t.v).toFixed(3)})`) })
  }
  wiggleFeet(): void { void this.feet.wobble(5) }
  /** The lace from the door, worn as a veil. */
  veil(): void {
    const w = 78
    this.g.add(cut.path(`M${-w / 2} 34C${-w / 2 - 6} -10 -30 -42 0 -42C30 -42 ${w / 2 + 6} -10 ${w / 2} 34L${w / 2 - 14} 30C${w / 2 - 12} -4 18 -22 0 -22C-18 -22 ${-w / 2 + 12} -4 ${-w / 2 + 14} 30Z`, LACE, { sh: 3 }) +
      `<g transform="translate(0 -30)">${drape(52, 17)}</g>${[-1, 1].map(s => [0, 1, 2].map(i => `<circle cx="${s * (33 - i * 0.5)}" cy="${20 - i * 15}" r="2.600" fill="${mix(LACE, '#B98C5A', 0.4)}"/>`).join('')).join('')}`, { parent: this.head, inert: true })
  }
  leave(): void { this.halt(); this.sp.remove() }
}

export type DedePlace = 'pouf' | 'gap' | 'arm' | 'sofa'
/** Asleep wherever he is put. */
export class Dede extends Actor {
  where: DedePlace = 'pouf'
  private look = ''
  private awake = false
  constructor(g: Game, parent: Element, onSnore: () => void) {
    super(g, parent)
    let t = 1.2, called = false
    g.tick(dt => {
      t += dt
      const p = (t % 3.4) / 3.4, breath = p < 0.45 ? Math.sin((p / 0.45) * Math.PI) : 0
      if (p < 0.45 && !called) { called = true; if (!this.awake) onSnore() } else if (p >= 0.45) called = false
      const k = this.awake ? 0 : breath
      this.sp.$('.bubble')?.setAttribute('transform', `translate(9 9) scale(${k.toFixed(3)})`)
      this.sp.$('.tache')?.setAttribute('transform', `translate(0 ${(13 - k * 3).toFixed(2)}) scale(1.05 ${(1.05 + k * 0.28).toFixed(3)})`)
    })
  }
  /** Change how he lies; does nothing if he lies like that already. */
  lie(pose: DedePose, w = 90): void {
    const key = `${pose}${Math.round(w)}${this.awake}`
    if (key === this.look) return
    this.look = key
    this.sp.draw(dedeArt(pose, w, this.awake))
    this.current = [pose, w]
  }
  private current: [DedePose, number] = ['sit', 90]
  /** Middle of his head on the stage, and how big it is. */
  get head(): { x: number; y: number; k: number } {
    const h = dedeHeadAt(...this.current), s = this.sp.sx
    return { x: this.sp.x + h.x * s, y: this.sp.y + h.y * s, k: h.k * s }
  }
  /** One eye opens, or closes again. */
  peek(on: boolean): void { if (this.awake !== on) { this.awake = on; this.lie(...this.current) } }
}
