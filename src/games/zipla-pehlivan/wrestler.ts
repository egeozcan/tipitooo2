import { C, darken, el, setMarkup, type Game } from '../../kit'
import { BUILDS, fingerArt, handArt, headArt, leafArt, legArt, lollyArt, noseArt, torsoArt, umbrellaArt, wrestlerFace, type Build, type Mood, type Who } from './body'
import { MOOD_OF, pose, UP_L, UP_R, type Pose, type PoseName } from './poses'

const f = (v: number) => +v.toFixed(1)
const group = (parent: Element, markup = '') => { const e = el('g', {}, parent); if (markup) setMarkup(e, markup); return e }
const at = (x: number, y: number, rot = 0, s = '') => `translate(${f(x)} ${f(y)}) rotate(${f(rot)})${s}`
const move = (e: Element, x: number, y: number, rot = 0, s = '') => e.setAttribute('transform', at(x, y, rot, s))

/** A wrestler puppet. Scenes choose poses and moods; the puppet does the in-betweens, the breathing and the flapping. */
export class Wrestler {
  readonly b: Build
  readonly root: SVGGElement
  /** What is on top of his head (tray, stolen bell) goes in here; 0,0 is the top of the skull. */
  readonly hat: SVGGElement
  readonly p: Pose
  poseName: PoseName = 'rest'
  mood: Mood = 'solemn'
  /** Where the eyes go, each −1…1. */
  look = { x: 0, y: 0 }
  /** Trembling with excitement, 0…1. */
  shiver = 0
  /** Moustache flapping and legs kicking, 0…1. */
  flap = 0
  /** Legs come out of the bucket: 0 hidden … 1. */
  legs = 0
  /** Squash and stretch of the whole body around the feet: 1 = none. */
  stretch = { y: 1 }
  /** Moustache rolled up (0) or out (1). */
  readonly unrolled = { n: 1 }
  /** Smaller when he is far away. */
  size = 1
  /** Shift of the whole puppet inside its bucket (negative = up) and its tilt. */
  at = { x: 0, y: 0, rot: 0 }
  private parts: Record<'legL' | 'legR' | 'body' | 'torso' | 'head' | 'face' | 'leafL' | 'leafR' | 'armL' | 'armR' | 'shL' | 'shR' | 'handL' | 'handR' | 'finger' | 'hold' | 'umb' | 'bub', SVGElement>
  private t: number
  private drawn = ''
  private holding = false
  /** Each arm with its hand, so that it can change places: behind the head, before the chest, or out over the rim of the bucket. */
  private readonly limbs: { l: SVGGElement; r: SVGGElement }
  private reachesOut = false
  /** Time at which an arm that has hung out of the bucket is back in its new pose. */
  private backBy = 0

  /** `outside`: a layer before the bucket, for an arm that hangs out of it. */
  constructor(private g: Game, readonly who: Who, parent: Element, private readonly outside: Element) {
    const b = (this.b = BUILDS[who])
    this.p = pose('rest', b, who === 'dursun')
    this.t = b.top / 37
    this.root = group(parent)
    const umb = group(this.root), legL = group(this.root, legArt(who, -1)), legR = group(this.root, legArt(who, 1))
    const body = group(this.root), torso = group(body, torsoArt(who)), head = group(body)
    group(head, headArt(who))
    const face = group(head)
    const leafL = group(head, leafArt(who)), leafR = group(head, leafArt(who))
    group(head, noseArt(who))
    this.hat = group(head)
    this.hat.setAttribute('transform', `translate(0 ${-b.headR})`)
    const l = group(body), r = group(body), skin = darken(b.skin, 0.035)
    this.limbs = { l, r }
    const limb = (to: Element, c: string, o: number) => el('path', { fill: 'none', stroke: c, opacity: o, 'stroke-width': b.armW, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, to)
    const shL = limb(l, C.ink, 0.16), armL = limb(l, skin, 1), hold = group(l), handL = group(l, handArt(who))
    const shR = limb(r, C.ink, 0.16), armR = limb(r, skin, 1), finger = group(r, fingerArt(who)), handR = group(r, handArt(who))
    handL.firstElementChild!.setAttribute('transform', 'scale(-1 1)')
    const bub = el('circle', { r: 0, fill: '#fff', opacity: 0.75 }, head)
    this.parts = { legL, legR, body, torso, head, face, leafL, leafR, armL, armR, shL, shR, handL, handR, finger, hold, umb, bub }
    if (who === 'dursun') this.lolly(false)
    this.finger(false)
    this.tick(0)
  }
  /** Take a pose. Asking for the current one again changes nothing, so this can be called on every frame. */
  take(name: PoseName, mood: Mood = MOOD_OF[name] ?? 'solemn', d = 0.2, ease: 'out' | 'back' | 'inOut' = 'back'): void {
    this.mood = mood
    if (name === this.poseName) return
    if (this.poseName === 'point') this.backBy = this.t + d
    this.poseName = name
    this.sortArms()
    this.finger(name === 'low' || name === 'reach' || name === 'hush' || name === 'point')
    void this.g.tween(this.p, pose(name, this.b, this.who === 'dursun'), { d, ease })
  }
  private sortArms(): void {
    const { l, r } = this.limbs, { head, body } = this.parts
    if (UP_L.includes(this.poseName)) head.before(l); else head.after(l)
    if (this.reachesOut) this.outside.append(r); else if (UP_R.includes(this.poseName)) head.before(r); else body.append(r)
  }
  private finger(on: boolean): void { this.parts.finger.style.display = on ? '' : 'none' }
  lolly(bitten: boolean): void {
    this.holding = true
    setMarkup(this.parts.hold, `<g transform="scale(.9)">${lollyArt(bitten)}</g>`)
  }
  /** Opens the umbrella in his right hand, or puts it away (0). */
  umbrella(size: number): void { setMarkup(this.parts.umb, size ? `<g transform="scale(${size})">${umbrellaArt()}</g>` : '') }
  /** Put on somebody's moustache. */
  moustache(from: Who): void { for (const l of [this.parts.leafL, this.parts.leafR]) setMarkup(l, leafArt(from)) }

  /** A point of the body in the puppet's own units. */
  get mouth() { return { x: this.at.x + this.p.hx, y: this.at.y + this.b.headY + this.p.hy + this.p.by + 20 } }
  get lollyPoint() { return { x: this.at.x + this.p.lx, y: this.at.y + this.p.ly + this.p.by - 44 } }

  tick(dt: number): void {
    this.t += dt
    const { b, p, parts: q, t } = this, breath = Math.sin(t * 2.3), jit = this.shiver ? Math.sin(t * 62) * 2.4 * this.shiver : 0
    const key = this.mood
    if (key !== this.drawn) { this.drawn = key; setMarkup(q.face, `<g transform="scale(${b.face})">${wrestlerFace(this.mood, b.skin, b.headR * 0.37)}</g>`) }
    for (const e of q.face.querySelectorAll('.look')) e.setAttribute('transform', `translate(${f(this.look.x * 5)} ${f(this.look.y * 4)})`)
    const sy = this.stretch.y * (1 + breath * 0.012), sx = 1 / Math.sqrt(sy)
    const whole = at(this.at.x + jit, this.at.y, this.at.rot, ` translate(0 30) scale(${(sx * this.size).toFixed(3)} ${(sy * this.size).toFixed(3)}) translate(0 -30)`), trunk = at(0, p.by + 24, p.lean, ' translate(0 -24)')
    this.root.setAttribute('transform', whole); q.body.setAttribute('transform', trunk)
    // The arm that points down at the dough hangs out over the rim. On its way back it stays there until the hand is above the rim again.
    const points = this.poseName === 'point', out = points || (this.reachesOut && p.ry > -b.hand * 1.5 && t < this.backBy)
    if (out !== this.reachesOut) { this.reachesOut = out; this.sortArms() }
    this.limbs.r.setAttribute('transform', out ? `${whole} ${trunk}` : '')
    const nod = Math.sin(t * 2.3 - 0.6) * 1.2
    move(q.head, p.hx, b.headY + p.hy + nod, p.hr)
    const wave = this.flap ? Math.sin(t * 46) * 15 * this.flap : Math.sin(t * 62) * 4 * this.shiver, k = b.face, roll = this.unrolled.n === 1 ? '' : ` scale(${this.unrolled.n.toFixed(3)} ${Math.min(1.1, 0.3 + this.unrolled.n * 0.7).toFixed(3)})`
    q.leafR.setAttribute('transform', `translate(${3 * k} ${14 * k}) rotate(${f(-p.must - wave)})${roll}`)
    q.leafL.setAttribute('transform', `translate(${-3 * k} ${14 * k}) scale(-1 1) rotate(${f(-p.must + wave * 0.8)})${roll}`)
    this.arm('L', p.lx, p.ly + this.wag(0), p.lb); this.arm('R', p.rx, p.ry + this.wag(2) + (points ? Math.abs(Math.sin(t * 7)) * 10 : 0), p.rb)
    move(q.hold, p.lx, p.ly + this.wag(0), this.holding ? p.lean - 8 + this.flap * Math.sin(t * 20) * 8 : 0)
    const handUp = { x: p.rx, y: p.ry + p.by }
    move(q.umb, handUp.x, handUp.y, this.at.rot * -0.3)
    const legs = this.legs > 0.02
    for (const [e, s] of [[q.legL, -1], [q.legR, 1]] as const) {
      e.style.display = legs ? '' : 'none'
      if (legs) e.setAttribute('transform', `translate(${f(s * b.hip * 0.86)} ${f(18 + p.by)}) rotate(${f(-s * 7 + Math.sin(t * 24 + (s > 0 ? 0 : 2.6)) * 26 * this.flap)}) scale(1 ${this.legs.toFixed(2)})`)
    }
    // A bubble at the nose of a sleeper
    const sleep = this.mood === 'asleep' ? Math.max(0, Math.sin(t * 2.3)) : 0
    for (const [a, v] of [['r', sleep * b.headR * 0.26], ['cx', -b.headR * 0.28 - sleep * 6], ['cy', 12 * k]] as const) q.bub.setAttribute(a, String(f(v)))
  }
  private wag(phase: number): number { return this.flap ? Math.sin(this.t * 24 + phase) * 11 * this.flap : 0 }
  private arm(side: 'L' | 'R', x: number, y: number, bend: number): void {
    const q = this.parts, s = side === 'L' ? -1 : 1, sx = this.b.shoulder[0] * s * 0.93, sy = this.b.shoulder[1] + 4
    const dx = x - sx, dy = y - sy, len = Math.hypot(dx, dy) || 1, out = Math.abs(bend) * Math.max(38, len * 0.55) * (bend < 0 ? -1 : 1)
    // The elbow swings out to the side and a little down.
    const mx = (sx + x) / 2 + out * (0.5 + 0.5 * Math.abs(dy) / len), my = (sy + y) / 2 + Math.abs(out) * 0.62 * (Math.abs(dx) / len)
    const d = `M${f(sx)} ${f(sy)}Q${f(mx)} ${f(my)} ${f(x)} ${f(y)}`
    const [line, sh, hand] = side === 'L' ? [q.armL, q.shL, q.handL] : [q.armR, q.shR, q.handR]
    line.setAttribute('d', d); sh.setAttribute('d', d); sh.setAttribute('transform', 'translate(2 5)')
    const rot = (Math.atan2(y - my, x - mx) * 180) / Math.PI + 90
    move(hand, x, y, f(rot))
    if (side === 'R') move(q.finger, x, y, f(rot))
  }
}
