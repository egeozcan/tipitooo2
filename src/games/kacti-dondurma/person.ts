import { C, el, fromMarkup, setMarkup, type Game, type Pt, type Sprite } from '../../kit'
import { bowTie, LOOKS, melon, mitten, moustache, palm, type Look, type Who } from './cast'
import { Face } from './face'
import { clamp, dist, lerp } from './paths'

/** The sheets of paper people are made of, from back to front. The ribbon runs between bodies and heads. */
export interface Sheets { bodies: Sprite; heads: Sprite; hands: Sprite }
/** Where the scoop was some seconds ago: everybody is always a moment late. */
export type Trail = (ago: number) => Pt

/** What somebody does instead of chasing the cone. Whatever is missing goes on chasing. Points are in stage units. */
export interface Pose {
  slide?: number; lean?: number
  /** Raised from the ground, in units. */
  up?: number
  turn?: Pt; tilt?: number
  look?: () => Pt
  left?: () => Pt; right?: () => Pt
  /** What the fingers point at. */
  aim?: () => Pt
  /** 0 wide open … 1 closed. */
  grip?: number
  /** Hats slip and fly. */
  hat?: { y: number; r: number }
}
const REACH = [105, 95] as const
/** Nobody ever gets this close to the scoop with a hand. */
const MISSED_BY = 90

class Spring {
  v = 0; d = 0
  constructor(private readonly k: number, private readonly c: number) {}
  step(goal: number, dt: number): number {
    const n = Math.ceil(dt / 0.012)
    for (let i = 0; i < n; i++) { this.d += ((goal - this.v) * this.k - this.d * this.c) * (dt / n); this.v += this.d * (dt / n) }
    return this.v
  }
  jump(v: number): void { this.v = v; this.d = 0 }
}
interface Arm { side: -1 | 1; x: Spring; y: Spring; grip: Spring; paths: SVGPathElement[]; hand: Element; finger: Element; thumb: Element; tip: Pt }

const n1 = (v: number) => v.toFixed(1)

/** One customer (or Kâmil): follows the cone with the eyes, then the head, then a hand, then the whole body. */
export class Person {
  readonly look: Look
  readonly face: Face
  /** Middle of the head when standing straight. */
  x = 0; y = 0; scale = 1
  /** How far the body may go after the cone: the wide loops need somebody who stays inside. */
  room = 90
  /** Extra delay in seconds, so that a queue follows in a wave. */
  lag = 0
  /** 0 = arms and eyes at rest, 1 = after the cone. */
  greed = 1
  /** Hands hold each other: the couple. */
  partner: Person | null = null
  visible = true

  /** Neighbours stand close: arms go up, not sideways into other people's faces. */
  crowded = false
  /** What it does when nothing else happens: Kâmil's palm on the ribbon, a sleepy face. */
  base: Pose = {}
  baseFace: Parameters<Face['set']>[0] = { eyes: 'open', mouth: 'smile' }
  private pose: Pose = {}
  private script = 0
  private hopY = { v: 0 }
  private spinning = { t: 0 }
  private walking = 0
  /** Where the walk leads; off the screen for whoever leaves. */
  private goal = 0
  private s = { slide: new Spring(70, 14), lean: new Spring(80, 13), up: new Spring(260, 20), hx: new Spring(210, 19), hy: new Spring(210, 19), tilt: new Spring(170, 15), tx: new Spring(240, 22), ty: new Spring(240, 22), hatY: new Spring(260, 13), hatR: new Spring(220, 11), mx: new Spring(190, 18), my: new Spring(190, 18) }
  private arms: Arm[]
  private bodyG: SVGGElement; private headG: SVGGElement; private handsG: SVGGElement; private hatG: Element; private hatBackG: SVGGElement
  private melonG: SVGGElement | null = null
  private melonUp = false
  private propG: SVGGElement
  private propOn: Arm | null = null
  private breath: number
  private around = { a: 0, last: 0, sum: 0, still: 0 }
  private squeezed = { v: 1 }
  private tongue: { t: number } | null = null
  private wing = { droop: 0, wag: 0 }
  private level = 0
  private hatDrop = { y: 0, r: 0 }
  private gone = false
  private offTick: () => void

  constructor(private readonly g: Game, readonly who: Who, private readonly sheets: Sheets, private readonly trail: Trail) {
    const look = (this.look = LOOKS[who])
    const put = (parent: Sprite, markup: string) => { const e = fromMarkup(markup); parent.art.appendChild(e); return e }
    const back = put(sheets.bodies, `<g data-hatback="">${look.hatBack}</g><g data-body="">${look.body}${who === 'damat' ? `<g data-bow="">${bowTie()}</g>` : ''}</g>`)
    this.bodyRoot = back
    this.hatBackG = back.querySelector('[data-hatback]')!; this.bodyG = back.querySelector('[data-body]')!
    this.headG = put(sheets.heads, `${look.skull}${Face.markup}${who === 'kamil' ? `<g data-moustache="">${moustache(0)}</g>` : ''}${look.over}<g data-hat="">${look.hat}</g>`)
    this.hatG = this.headG.querySelector('[data-hat]')!
    if (who === 'karpuz') { this.melonG = fromMarkup(melon()); this.bodyRoot.appendChild(this.melonG) }
    this.handsG = put(sheets.hands, '')
    this.arms = ([-1, 1] as const).map(side => this.makeArm(side))
    this.propG = fromMarkup(''); this.handsG.appendChild(this.propG)
    this.face = new Face(this.headG, look.skin, g.rnd)
    this.breath = g.rnd.float(0, 6)
    this.offTick = g.tick(dt => this.step(dt))
  }
  private bodyRoot: SVGGElement

  private makeArm(side: -1 | 1): Arm {
    const { arm, skin } = this.look, holder = el('g', {}, this.handsG)
    const line = (stroke: string, width: number, extra: Record<string, string | number> = {}) =>
      el('path', { fill: 'none', stroke, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', ...extra }, holder)
    const paths = [line(C.ink, arm.width, { opacity: 0.14, transform: 'translate(2 6)' }), line(arm.fore, arm.width * 0.86), line(arm.upper, arm.width)]
    const hand = fromMarkup(mitten(skin)); holder.appendChild(hand)
    return { side, x: new Spring(260, 22), y: new Spring(260, 22), grip: new Spring(420, 26), paths, hand, finger: hand.querySelector('[data-finger]')!, thumb: hand.querySelector('[data-thumb]')!, tip: { x: 0, y: 0 } }
  }

  // ------------------------------------------------------------------ where things are

  /** Body point → stage. Bodies lean and squash around the hips. */
  private point(lx: number, ly: number): Pt {
    const { slide, lean, up } = this.s, a = (lean.v * Math.PI) / 180, k = this.scale, [sx, sy] = this.stretch
    const px = lx * sx * k, py = (ly - 300) * sy * k
    return { x: this.x + slide.v + px * Math.cos(a) - py * Math.sin(a), y: this.y + this.hopY.v - up.v + 300 * k + px * Math.sin(a) + py * Math.cos(a) }
  }
  private stretch: [number, number] = [1, 1]
  get headAt(): Pt { const p = this.point(0, 0); return { x: p.x + this.s.hx.v * this.scale, y: p.y + this.s.hy.v * this.scale } }
  /** Head point → stage. */
  private onHead(lx: number, ly: number): Pt {
    const h = this.headAt, a = ((this.s.tilt.v + this.s.lean.v * 0.4) * Math.PI) / 180, k = this.scale * this.look.headScale
    return { x: h.x + (lx * Math.cos(a) - ly * Math.sin(a)) * k, y: h.y + (lx * Math.sin(a) + ly * Math.cos(a)) * k }
  }
  get noseAt(): Pt { return this.onHead(this.face.turn.x * 13, 12 + this.face.turn.y * 10) }
  get mouthAt(): Pt { return this.onHead(this.face.turn.x * 13, 44 + this.face.turn.y * 10) }
  get chestAt(): Pt { return this.point(0, 170) }
  /** Is this point on the head or the body? */
  covers(p: Pt): boolean {
    const h = this.headAt, b = this.point(0, 190), k = this.scale
    return this.visible && (dist(p, h) < 66 * k + 14 || (Math.abs(p.x - b.x) < 70 * k && Math.abs(p.y - b.y) < 115 * k))
  }
  handAt(side: -1 | 1): Pt { return this.arms[side < 0 ? 0 : 1].tip }
  private rest(side: -1 | 1): Pt { return this.point(side * (this.look.shoulder[0] + 34), 232) }

  // ------------------------------------------------------------------ every frame

  private step(dt: number): void {
    if (!this.visible || this.gone) return
    const { g, s, face } = this, pose = { ...this.base, ...this.pose }, k = this.scale, now = g.clock.now, home = { x: this.x, y: this.y }
    this.breath += dt
    const eyeAt = pose.look?.() ?? this.trail(this.lag), headFor = this.trail(0.15 + this.lag), handFor = this.trail(0.35 + this.lag), bodyFor = this.trail(0.5 + this.lag), greed = this.greed
    const dx = bodyFor.x - home.x
    s.slide.step(pose.slide ?? clamp(dx * 0.34, -this.room, this.room) * greed, dt)
    s.lean.step(pose.lean ?? clamp(dx / 17, -18, 18) * Math.min(1, 0.3 + this.room / 90) * greed, dt)
    s.up.step(pose.up ?? 0, dt)
    const sq = Math.sin(this.breath * 2.6) * 0.012 + clamp(s.up.d / 6000, -0.12, 0.12) + this.squash.v, turnBody = Math.cos(this.spinning.t * Math.PI * 2)
    this.stretch = [(1 - sq) * turnBody, 1 + sq]

    const neck = this.point(0, 0), hd = { x: headFor.x - neck.x, y: headFor.y - neck.y }, hl = Math.hypot(hd.x, hd.y) || 1, near = Math.min(1, hl / 120)
    s.hx.step((hd.x / hl) * 13 * near * greed, dt); s.hy.step((hd.y / hl) * 11 * near * greed, dt)
    s.tilt.step(pose.tilt ?? clamp(hd.x / 26, -13, 13) * (hd.y > 60 ? -0.5 : 1) * greed, dt)
    face.turn.x = s.tx.step(pose.turn?.x ?? clamp(hd.x / 170, -1, 1) * greed, dt); face.turn.y = s.ty.step(pose.turn?.y ?? clamp(hd.y / 170, -1, 1) * greed, dt)

    const head = this.headAt, tilt = s.tilt.v + s.lean.v * 0.4, hk = k * this.look.headScale
    const place = `translate(${n1(head.x)} ${n1(head.y)}) rotate(${n1(tilt)}) scale(${hk.toFixed(3)})`
    this.headG.setAttribute('transform', place)
    const hat = pose.hat ?? { y: 0, r: 0 }, bounce = clamp(-this.speedY(dt) * 0.02, -16, 16)
    s.hatY.step(hat.y + this.hatDrop.y + bounce, dt); s.hatR.step(hat.r + this.hatDrop.r - s.tilt.d * 0.03, dt)
    const hatPlace = `translate(0 ${n1(Math.min(s.hatY.v, 60))}) rotate(${n1(s.hatR.v)})`
    this.hatG.setAttribute('transform', hatPlace)
    this.hatBackG.setAttribute('transform', `${place} ${hatPlace}`)
    const base = this.point(0, 300)
    this.bodyG.setAttribute('transform', `translate(${n1(base.x)} ${n1(base.y)}) rotate(${n1(s.lean.v)}) scale(${(k * this.stretch[0]).toFixed(3)} ${(k * this.stretch[1]).toFixed(3)}) translate(0 -300)`)

    const a = ((tilt * Math.PI) / 180), ex = (eyeAt.x - head.x) / hk, ey = (eyeAt.y - head.y) / hk
    face.lookAt({ x: ex * Math.cos(a) + ey * Math.sin(a) - face.turn.x * 13, y: -ex * Math.sin(a) + ey * Math.cos(a) - face.turn.y * 10 })
    face.squeeze = this.squeezed.v
    if (this.tongue) face.lick(this.tongue.t)
    face.step(dt)
    this.moveMelon(dt)
    for (const arm of this.arms) this.stepArm(arm, pose, handFor, now, dt)
    this.watchCircles(dt)
    this.stepMoustache(now)
    const bow = this.bodyG.querySelector('[data-bow]')
    if (bow) bow.setAttribute('transform', `translate(0 ${n1(92 + this.bow.y)}) rotate(${n1(this.bow.r)})`)
  }
  private bow = { y: 0, r: 0 }
  private squash = { v: 0 }
  private lastHeadY = 0
  private speedY(dt: number): number { const y = this.hopY.v - this.s.up.v, v = (y - this.lastHeadY) / Math.max(0.001, dt); this.lastHeadY = y; return v }

  private moveMelon(dt: number): void {
    if (!this.melonG) return
    const { mx, my } = this.s, goal = this.melonUp ? this.onHead(-30, 78) : this.point(-74, 196)
    if (!mx.v && !my.v) { mx.jump(goal.x); my.jump(goal.y) }
    mx.step(goal.x, dt); my.step(goal.y, dt)
    this.melonG.setAttribute('transform', `translate(${n1(mx.v)} ${n1(my.v)}) rotate(${n1(this.melonUp ? -24 : -8)}) scale(${(this.scale * 0.86).toFixed(3)})`)
  }

  private stepArm(arm: Arm, pose: Pose, handFor: Pt, now: number, dt: number): void {
    const k = this.scale, { side } = arm, shoulder = this.point(side * this.look.shoulder[0], this.look.shoulder[1]), scoop = this.trail(0), wanted = side < 0 ? pose.left : pose.right
    let goal: Pt, grip = pose.grip ?? 0.15
    if (wanted) goal = wanted()
    else if (side < 0 && this.melonG) { goal = { x: this.s.mx.v - 6 * k, y: this.s.my.v + 34 * k }; grip = 0.9 }
    else if (this.partner && (this.partner.x - this.x) * side > 0) { goal = { x: (this.x + this.partner.x + this.s.slide.v + this.partner.s.slide.v) / 2, y: this.y + 205 * k }; grip = 0.8 }
    else {
      // The hand on the cone's side goes all the way, the other one helps.
      const eager = clamp(0.62 + (side * (handFor.x - this.x)) / 260, 0.4, 1) * this.greed, rest = this.rest(side), wriggle = Math.sin(now * 11 + side + this.breath) * 7 * k * this.greed
      goal = { x: lerp(rest.x, handFor.x + side * 24 * k, eager), y: lerp(rest.y, handFor.y + 20 * k, eager) + wriggle }
      if (this.crowded) goal.x = shoulder.x + clamp(goal.x - shoulder.x, side < 0 ? -42 * k : -4 * k, side < 0 ? 4 * k : 42 * k)
      const d = dist(goal, scoop), close = MISSED_BY + 20 * k
      if (d < close) {
        const from = d < 8 ? shoulder : goal, l = dist(from, scoop) || 1
        goal = { x: scoop.x + ((from.x - scoop.x) / l) * close, y: scoop.y + ((from.y - scoop.y) / l) * close }
      }
      // Fingers keep snapping at nothing.
      grip = this.greed < 0.5 ? 0.6 : Math.max(0, Math.sin(now * 7.5 + side * 1.3 + this.breath)) ** 3
    }
    const longest = (REACH[0] + REACH[1]) * k - 5, d = dist(goal, shoulder)
    if (d > longest) goal = { x: shoulder.x + ((goal.x - shoulder.x) / d) * longest, y: shoulder.y + ((goal.y - shoulder.y) / d) * longest }
    if (!arm.x.v && !arm.y.v) { arm.x.jump(goal.x); arm.y.jump(goal.y) }
    let hx = arm.x.step(goal.x, dt), hy = arm.y.step(goal.y, dt)
    // Two stiff pieces of fixed length: the elbow gives way, never the arm.
    const r = dist({ x: hx, y: hy }, shoulder), l = clamp(r, 26 * k, longest)
    if (r !== l && r > 0) { hx = shoulder.x + ((hx - shoulder.x) / r) * l; hy = shoulder.y + ((hy - shoulder.y) / r) * l }
    const A = REACH[0] * k, B = REACH[1] * k, along = (A * A - B * B + l * l) / (2 * l), out = Math.sqrt(Math.max(0, A * A - along * along))
    const ux = (hx - shoulder.x) / l, uy = (hy - shoulder.y) / l
    // Elbows point outwards and down.
    const flip = -uy * side * 1 + ux * 0.6 >= 0 ? 1 : -1, ex = shoulder.x + ux * along - uy * out * flip, ey = shoulder.y + uy * along + ux * out * flip
    const whole = `M${n1(shoulder.x)} ${n1(shoulder.y)}Q${n1(lerp(shoulder.x, ex, 0.85))} ${n1(lerp(shoulder.y, ey, 0.85))} ${n1(ex)} ${n1(ey)}L${n1(hx)} ${n1(hy)}`
    const w = this.look.arm.width * k
    arm.paths.forEach((p, i) => p.setAttribute('stroke-width', n1(i === 1 ? w * 0.86 : w)))
    arm.paths[0].setAttribute('d', whole); arm.paths[1].setAttribute('d', whole)
    const cuff = this.look.arm.fore === this.look.arm.upper ? 0.7 : 0.12
    arm.paths[2].setAttribute('d', `M${n1(shoulder.x)} ${n1(shoulder.y)}Q${n1(lerp(shoulder.x, ex, 0.85))} ${n1(lerp(shoulder.y, ey, 0.85))} ${n1(ex)} ${n1(ey)}L${n1(lerp(ex, hx, cuff))} ${n1(lerp(ey, hy, cuff))}`)
    const aim = pose.aim?.(), angle = (Math.atan2((aim?.y ?? hy) - (aim ? hy : ey), (aim?.x ?? hx) - (aim ? hx : ex)) * 180) / Math.PI, hk = k * (this.look.arm.width > 40 ? 1.2 : 1)
    const upright = Math.abs(angle) > 90 ? -1 : 1
    arm.hand.setAttribute('transform', `translate(${n1(hx)} ${n1(hy)}) rotate(${n1(angle)}) scale(${hk.toFixed(3)} ${(hk * upright).toFixed(3)})`)
    const open = lerp(40, 8, clamp(arm.grip.step(grip, dt), 0, 1))
    arm.finger.setAttribute('transform', `translate(2 -8) rotate(${n1(-open)})`)
    arm.thumb.setAttribute('transform', `translate(2 9) rotate(${n1(open)})`)
    arm.tip = { x: hx, y: hy }
    if (this.propOn === arm) this.propG.setAttribute('transform', `translate(${n1(hx)} ${n1(hy - 34 * k)}) scale(${(k * 0.9).toFixed(3)})`)
  }

  /** A cone led round the head turns the whole person: once for every full circle. */
  private watchCircles(dt: number): void {
    const { around } = this, p = this.trail(0.25 + this.lag), h = this.headAt, d = dist(p, h)
    const a = Math.atan2(p.y - h.y, p.x - h.x), step = Math.atan2(Math.sin(a - around.last), Math.cos(a - around.last))
    around.last = a
    around.still = Math.abs(step) < 0.004 ? around.still + dt : 0
    if (d > 330 * this.scale || around.still > 0.5) { around.sum = 0; return }
    around.sum += step
    if (Math.abs(around.sum) > Math.PI * 1.7) { around.sum -= Math.sign(around.sum) * Math.PI * 2; void this.pirouette() }
  }

  // ------------------------------------------------------------------ small reactions

  /** Start something new: whatever was going on stops where it is. Returns "am I still wanted?". */
  private begin(pose: Pose = {}): () => boolean {
    const mine = ++this.script
    this.pose = pose
    this.tongue = null; this.face.lick(null)
    if (this.melonUp) this.liftMelon(false)
    void this.g.tween(this.hatDrop, { y: 0, r: 0 }, { d: 0.3 })
    return () => mine === this.script && !this.gone
  }
  get busy(): boolean { return Object.keys(this.pose).length > 0 }
  /** Go back to chasing the cone. */
  chase(): void {
    this.begin()
    this.face.set(this.baseFace)
  }
  hop(height = 50, d = 0.42): void {
    const y = this.hopY
    void this.g.tween(y, { v: -height * this.scale }, { d: d * 0.42, ease: 'out' }).then(() => this.g.tween(y, { v: 0 }, { d: d * 0.58, ease: t => t * t }))
      .then(() => { this.squash.v = -0.13; void this.g.tween(this.squash, { v: 0 }, { d: 0.5, ease: 'elastic' }) })
  }
  /** The nose is squeezed for a moment and springs back. */
  honk(): void {
    this.squeezed.v = 0.62
    void this.g.tween(this.squeezed, { v: 1 }, { d: 0.55, ease: 'elastic', delay: 0.08 })
  }
  pirouette(): Promise<void> {
    if (this.spinning.t) return Promise.resolve()
    return this.g.tween(this.spinning, { t: 1 }, { d: 0.6, ease: 'inOut' }).then(() => { this.spinning.t = 0 })
  }
  /** The hand on `side` pinches a nose, coming from `from`. */
  private pinchPose(nose: () => Pt, side: -1 | 1, from: -1 | 1 = side): Pose {
    const hand = () => { const n = nose(); return { x: n.x + from * 40 * this.scale, y: n.y + 26 * this.scale } }
    return { [side < 0 ? 'left' : 'right']: hand, aim: nose, grip: 0.95, look: nose, slide: 0, turn: { x: 0, y: 0.1 }, tilt: from * 5 }
  }
  /** Mouth opens after the cone: `t` 0…1. The head comes closer, the eyes cross. `beside`: the cone stands right in front of the face, so the head looks round it. */
  gape(t: number, beside = false): void {
    const side = this.partner ? this.freeSide() : 1
    this.pose = { ...this.pose, grip: 0, ...(beside ? { slide: side * 14, lean: side * 9, tilt: -side * 9, up: 12 * this.scale } : {}) }
    this.face.set({ eyes: 'wide', mouth: 'gape', open: clamp(0.25 + t, 0, 1) })
  }

  // ------------------------------------------------------------------ scenes

  /** Snaps at air and gets its own nose: düt! */
  async snapAir(o: { keepRed?: boolean; /** How long the nose stays pinched. */ hold?: number; sound: () => void }): Promise<void> {
    const { g, face } = this, side = this.freeSide(), alive = this.begin({ grip: 1 })
    face.set({ mouth: 'snap', eyes: 'shut' })
    this.squash.v = -0.08; void g.tween(this.squash, { v: 0 }, { d: 0.4, ease: 'elastic' })
    await g.wait(0.2); if (!alive()) return
    this.pose = this.pinchPose(() => this.noseAt, side)
    face.set({ eyes: 'wide', mouth: 'pinched' })
    await g.wait(0.16); if (!alive()) return
    o.sound(); this.honk(); face.set({ nose: 'red' })
    await g.wait(o.hold ?? 0.6); if (!alive()) return
    if (!o.keepRed) face.set({ nose: 'pale' })
    this.chase()
  }
  private freeSide(): -1 | 1 {
    if (this.melonG) return 1
    if (this.partner) return this.partner.x > this.x ? -1 : 1
    return this.trail(0).x < this.x ? -1 : 1
  }
  /** Leaps after a cone that has just gone, then pinches its own nose, or in the couple the `other` one's. False if something else came in between. */
  async miss(o: { grab: () => void; honk: () => void; other?: Person }): Promise<boolean> {
    const { g, face } = this, scoop = this.trail(0), side = this.freeSide(), alive = this.begin()
    const up = (s: number) => () => { const h = this.headAt; return { x: h.x + (s * 78 + clamp((scoop.x - h.x) / 6, -26, 26)) * this.scale, y: h.y - 78 * this.scale } }
    const both = !this.melonG && !o.other
    this.pose = { grip: 0, slide: clamp((scoop.x - this.x) * 0.3, -70, 70), ...(both || side < 0 ? { left: up(-1) } : {}), ...(both || side > 0 ? { right: up(1) } : {}) }
    face.set({ eyes: 'wide', mouth: 'aaa' })
    o.grab()
    this.hop(this.who === 'alev' ? 105 : 60, 0.5)
    await g.wait(0.3); if (!alive()) return false
    this.pose = { ...this.pose, grip: 1 }
    await g.wait(0.12); if (!alive()) return false
    const victim = o.other ?? this
    if (o.other) {
      const to = this.x < o.other.x ? 1 : -1
      this.pose = { ...this.pinchPose(() => victim.noseAt, to, -to as -1 | 1), slide: to * 34, lean: to * 11, turn: { x: to * 0.6, y: 0.1 } }
    } else this.pose = this.pinchPose(() => this.noseAt, side)
    face.set({ mouth: 'pinched' })
    await g.wait(0.16); if (!alive()) return false
    o.honk(); victim.honk(); victim.face.set({ nose: 'red' })
    await g.wait(0.42); if (!alive()) return false
    await this.gag(alive)
    return alive()
  }
  /** Everybody has an own way of having missed. Stays in the last pose. */
  private async gag(alive: () => boolean): Promise<void> {
    const { g, face } = this, k = this.scale
    switch (this.who) {
      case 'nezaket': { // Never wanted it anyway.
        const away = this.trail(0).x > this.x ? -1 : 1
        this.pose = { turn: { x: away, y: -0.3 }, tilt: away * 9, look: () => ({ x: this.x + away * 400, y: this.y - 160 }), left: () => this.point(-26, 176), right: () => this.point(26, 186), grip: 1, slide: 0, lean: -away * 4 }
        face.set({ eyes: 'half', mouth: 'oo' })
        await g.wait(0.25); if (!alive()) return
        this.slipGlasses(true)
        break
      }
      case 'alev': // Up again, and the helmet comes down later than she does.
        this.pose = { grip: 0, left: () => this.point(-104, 96), right: () => this.point(104, 96) }
        this.hop(90, 0.5); face.set({ mouth: 'aaa' })
        await g.wait(0.36); if (!alive()) return
        void g.tween(this.hatDrop, { y: 46, r: -5 }, { d: 0.18, ease: 'in' })
        break
      case 'necati': // Hugs himself.
        this.pose = { left: () => this.point(78, 120), right: () => this.point(-78, 134), grip: 1, tilt: 10, slide: 0, look: () => this.chestAt }
        face.set({ eyes: 'happy', mouth: 'smile' })
        break
      case 'karpuz':
        this.liftMelon(true)
        this.pose = { tilt: -12, turn: { x: -0.5, y: 0.8 }, slide: 0, right: () => ({ x: this.s.mx.v + 48 * k, y: this.s.my.v + 16 * k }), aim: () => ({ x: this.s.mx.v, y: this.s.my.v }), grip: 0.2, look: () => ({ x: this.s.mx.v, y: this.s.my.v }) }
        face.set({ eyes: 'happy', mouth: 'lick' }); this.lick(1.1)
        break
      case 'kamil':
        this.pose = { left: () => this.onHead(-86, 40), right: () => this.onHead(86, 40), grip: 1, slide: 0, look: () => this.noseAt, aim: () => this.noseAt }
        face.set({ eyes: 'wide', mouth: 'pinched' }); this.wag()
        break
      case 'gelin':
        void g.tween(this.hatDrop, { y: -70, r: 16 }, { d: 0.22, ease: 'out' }).then(() => { void g.tween(this.hatDrop, { y: 0, r: 0 }, { d: 0.5, ease: 'bounce' }) })
        break
      case 'damat':
        void g.tween(this.bow, { y: -64, r: 360 }, { d: 0.28, ease: 'out' }).then(() => { void g.tween(this.bow, { y: 0, r: 720 }, { d: 0.42, ease: 'bounce' }).then(() => { this.bow.r = 0 }) })
        break
    }
  }
  private slipGlasses(down: boolean): void {
    const glasses = this.headG.querySelector('[data-loose]'), p = { t: down ? 0 : 1 }
    if (glasses) void this.g.tween(p, { t: down ? 1 : 0 }, { d: 0.3, ease: down ? 'bounce' : 'out', onUpdate: () => glasses.setAttribute('transform', `translate(0 ${n1(p.t * 22)}) rotate(${n1(p.t * -9)})`) })
  }
  private liftMelon(up: boolean): void {
    if (!this.melonG) return
    this.melonUp = up
    if (up) this.handsG.insertBefore(this.melonG, this.handsG.firstChild)
    else this.bodyRoot.appendChild(this.melonG)
  }
  /** One big round with the tongue. */
  lick(d = 0.75): void {
    const t = (this.tongue = { t: 0 })
    void this.g.tween(t, { t: 1 }, { d, ease: 'inOut' }).then(() => { if (this.tongue === t) { this.tongue = null; this.face.lick(null) } })
  }
  /** The scoop has just gone down: bulging cheeks, an enormous lick, cream on the nose. */
  async relish(): Promise<void> {
    const { g, face } = this, alive = this.begin({ turn: { x: 0, y: 0 }, tilt: 0, left: this.melonG ? undefined : () => this.point(-88, 150), right: () => this.point(88, 150), grip: 0.2 })
    face.set({ eyes: 'shut', mouth: 'snap' }); this.squash.v = 0.1; void g.tween(this.squash, { v: 0 }, { d: 0.5, ease: 'elastic' })
    await g.wait(0.25); if (!alive()) return
    face.set({ eyes: 'happy', mouth: 'lick', nose: 'creamy' }); this.lick(0.8)
    await g.wait(0.85); if (!alive()) return
    face.set({ mouth: 'grin' }); this.hop(26)
    await g.wait(0.6); if (!alive()) return
    this.chase()
  }
  /** Somebody taps the nose. */
  async poke(): Promise<void> {
    const { g, face } = this
    this.honk(); this.squash.v = 0.07; void g.tween(this.squash, { v: 0 }, { d: 0.45, ease: 'elastic' })
    if (this.busy) return
    const alive = this.begin({ look: () => this.noseAt, tilt: g.rnd.pick([-9, 9]) })
    face.set({ eyes: 'wide', mouth: 'oo' })
    await g.wait(0.45); if (!alive()) return
    this.chase()
  }
  /** Creeps up to a cone that hangs around, and snaps short of it. */
  async creep(to: Pt, snap: () => void): Promise<void> {
    const { g, face } = this, dir = Math.sign(to.x - this.x) || 1, alive = this.begin({ slide: clamp(to.x - this.x - dir * 90, -120, 120), lean: dir * 6, up: 16 * this.scale })
    face.set({ mouth: 'want' })
    for (let i = 0; i < 3; i++) { this.hop(12, 0.2); await g.wait(0.24); if (!alive()) return }
    this.pose = { ...this.pose, lean: dir * 17 }
    face.set({ eyes: 'wide', mouth: 'gape', open: 1 })
    await g.wait(0.24); if (!alive()) return
    snap(); face.set({ mouth: 'snap', eyes: 'shut' })
    await g.wait(0.4); if (!alive()) return
    this.pose = { lean: -dir * 6, turn: { x: -dir, y: -0.4 }, look: () => ({ x: this.x - dir * 300, y: this.y - 200 }) }
    face.set({ mouth: 'oo', eyes: 'open' })
    await g.wait(0.7); if (!alive()) return
    this.chase()
  }
  /** Holds out both hands with the mouth wide open. */
  beg(): void {
    this.begin({ left: this.melonG ? undefined : () => this.point(-92, 96), right: () => this.point(92, 96), grip: 0, up: 10, turn: { x: 0, y: -0.3 } })
    this.face.set({ eyes: 'open', mouth: 'gape', open: 0.8 })
  }
  /** A pose for a while, e.g. a gasp or a big sigh. Nothing else happens until the next scene. */
  strike(pose: Pose, face: Parameters<Face['set']>[0]): void { this.begin(pose); this.face.set(face) }

  // ------------------------------------------------------------------ coming and going

  at(x: number, y: number, scale: number): void {
    // Somebody on the way in now walks to the new place; whoever is leaving goes on leaving.
    if (this.walking && Math.abs(this.x - x) > 1) { this.y = y; this.scale = scale; if (this.goal > 0) this.goal = x; return }
    if (dist(this, { x, y }) > 40) for (const v of [...this.arms.flatMap(a => [a.x, a.y]), this.s.mx, this.s.my]) v.jump(0)
    this.x = x; this.y = y; this.scale = scale
    this.step(0)
  }
  /** Walks to `x` with a bouncing step. */
  async walk(x: number, d: number): Promise<void> {
    const steps = Math.max(2, Math.round(d / 0.2)), from = { t: 0 }, mine = ++this.walking, x0 = this.x
    this.goal = x
    await this.g.tween(from, { t: 1 }, { d, ease: 'inOut', onUpdate: () => {
      if (mine !== this.walking) return
      this.x = lerp(x0, this.goal, from.t); this.hopY.v = -Math.abs(Math.sin(from.t * steps * Math.PI)) * 15 * this.scale
    } })
    if (mine === this.walking) { this.walking = 0; this.hopY.v = 0 }
  }
  /** One big jump to another place, growing or shrinking on the way. */
  async leap(to: Pt, scale: number, d: number, halfWay: () => void): Promise<void> {
    const t = { v: 0 }, from = { x: this.x, y: this.y, scale: this.scale }, mine = ++this.walking
    let half = false
    await this.g.tween(t, { v: 1 }, { d, ease: 'inOut', onUpdate: () => {
      if (mine !== this.walking) return
      this.x = lerp(from.x, to.x, t.v); this.y = lerp(from.y, to.y, t.v); this.scale = lerp(from.scale, scale, t.v); this.hopY.v = -Math.sin(t.v * Math.PI) * 130
      if (!half && t.v > 0.5) { half = true; halfWay() }
    } })
    if (mine === this.walking) { this.walking = 0; this.hopY.v = 0; this.squash.v = -0.14; void this.g.tween(this.squash, { v: 0 }, { d: 0.5, ease: 'elastic' }) }
  }
  /** Takes a cone along: `art` stays in the free hand. */
  take(art: string): void {
    this.propOn = this.arms[1]
    setMarkup(this.propG, art)
    this.begin({ right: () => ({ x: this.mouthAt.x + 62 * this.scale, y: this.mouthAt.y + 46 * this.scale }), grip: 1, turn: { x: 0.5, y: 0.2 }, look: () => this.handAt(1), slide: 0, lean: 0 })
    this.face.set({ eyes: 'happy', mouth: 'grin' })
    this.step(0) // what the hand holds has no place of its own yet
  }

  /** Puts another hat on this head (and its veil behind it). */
  wear(look: Look): void {
    setMarkup(this.hatG, look.hat); setMarkup(this.hatBackG, look.hatBack)
    this.s.hatY.jump(-90); this.s.hatR.jump(30)
  }

  // ------------------------------------------------------------------ Kâmil only

  /** The moustache gets one more turn after every round. */
  set curls(level: number) {
    this.level = level
    const m = this.headG.querySelector('[data-moustache]')
    if (m) setMarkup(m, moustache(level))
    this.wag()
  }
  get curls(): number { return this.level }
  wag(): void { this.wing.wag = 1; void this.g.tween(this.wing, { wag: 0 }, { d: 0.9, ease: 'linear' }) }
  /** 0 proud … 1 very sad. */
  droop(v: number): void { void this.g.tween(this.wing, { droop: v }, { d: 0.35, ease: 'back' }) }
  private stepMoustache(now: number): void {
    if (this.who !== 'kamil') return
    const angle = 8 - this.level + this.wing.droop * 30 + Math.sin(now * 34) * 15 * this.wing.wag + Math.sin(this.breath * 2.6) * 1.2
    for (const w of this.headG.querySelectorAll('[data-wing]')) w.setAttribute('transform', `rotate(${n1(angle)} 0 26)`)
  }
  /** A hand that lies flat on the ribbon is drawn as a palm, not as a mitten. */
  flatHand(side: -1 | 1, on: boolean): void {
    const arm = this.arms[side < 0 ? 0 : 1]
    if (on === arm.hand.hasAttribute('data-flat')) return
    on ? arm.hand.setAttribute('data-flat', '') : arm.hand.removeAttribute('data-flat')
    const showPalm = arm.hand.querySelector('[data-palm]') ?? arm.hand.appendChild(fromMarkup(`<g data-palm="" transform="rotate(90) translate(0 -12) scale(1.35)">${palm(this.look.skin)}</g>`))
    ;(showPalm as SVGElement).style.display = on ? '' : 'none'
    for (const part of [...arm.hand.children]) if (part !== showPalm) (part as SVGElement).style.display = on ? 'none' : ''
  }

  remove(): void {
    if (this.gone) return
    this.gone = true; this.script++
    this.offTick()
    for (const e of [this.bodyRoot, this.headG, this.handsG, this.melonG]) e?.remove()
  }
}
