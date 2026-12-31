import { C, darken, el, face, lighten, setMarkup, type Mood, type Pt } from '../../kit'
import { CAST, type Look, type Sleeve, type Who } from './cast'
import { faceItemArt, itemArt, itemLean, type FaceItem, type Item } from './items'
import { P, Paint, type Light } from './palette'
import { armAt, FEET, HEAD_TILT, HIP, kneeOf, lerp, NECK, SHOULDER, type Part, type Pose } from './rig'

/** `peek`: big eyeballs that can slide while everything else is stone. `cross`: they meet at the nose. */
export type Expression = Mood | 'peek' | 'cross'
/** What a figure wears and how it stands: enough to redraw it on a picture. */
export interface Snapshot { who: Who; pose: Pose; item: Item | null; faceItem: FaceItem | null }

const f = (v: number) => v.toFixed(1)
const place = (e: Element, p: Pt, rot = 0, s = '1') => e.setAttribute('transform', `translate(${f(p.x)} ${f(p.y)}) rotate(${f(rot)}) scale(${s})`)
const turn = (p: Pt, deg: number): Pt => { const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return { x: p.x * c - p.y * s, y: p.x * s + p.y * c } }

/** The sheets of one arm or leg, bent along three points. */
class Limb {
  readonly el = el('g')
  private sheets: { s: Sleeve; paths: SVGPathElement[] }[]
  constructor(p: Paint, sleeves: Sleeve[], private end = 2) {
    const u = p.skin.under
    const make = (s: Sleeve, stroke: string, more: Record<string, string | number> = {}) =>
      el('path', { fill: 'none', stroke, 'stroke-width': s.w, 'stroke-linecap': s.b - s.a < 0.15 ? 'butt' : 'round', 'stroke-linejoin': 'round', ...more }, this.el)
    const below = u ? sleeves.map(s => make(s, u.fill, { transform: `translate(${u.dx} ${u.dy})`, opacity: u.op })) : []
    this.sheets = sleeves.map((s, i) => ({ s, paths: [...(u ? [below[i]] : []), make(s, p.c(s.c))] }))
  }
  bend(a: Pt, b: Pt, c: Pt): void {
    const at = (t: number): Pt => (t < 1 ? { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) } : { x: lerp(b.x, c.x, t - 1), y: lerp(b.y, c.y, t - 1) })
    for (const { s, paths } of this.sheets) {
      const to = Math.min(s.b, this.end), pts = [at(s.a), ...(s.a < 1 && to > 1 ? [b] : []), at(to)]
      const d = 'M' + pts.map(q => `${f(q.x)} ${f(q.y)}`).join('L')
      for (const path of paths) path.setAttribute('d', d)
    }
  }
}

/** A jointed paper figure. Set or tween its numbers, then call `update()` (the hall does it on every frame). */
export class Figure {
  readonly el = el('g')
  // Joints, in notches: 0 hip, 1 out, 2 up; head 0 left … 2 right. The foot is a point because it may cut the corner.
  armL = 1; armR = 1; head = 1
  footX = FEET[1].x; footY = FEET[1].y
  /** Movement of the body on top of the pose: hips, lean, a lift of the chin, dangling and swinging arms, whirling arms, the other foot. */
  hipX = 0; hipY = 0; lean = 0; chin = 0; limpL = 0; limpR = 0; swing = 0; whirlL = 0; whirlR = 0; otherX = 0; otherY = 0
  hatY = 0; hatRot = 0; belly = 0; plait = 0
  /** One slipper is gone. */
  bare = false
  /** Parts that tremble. */
  readonly tremble = new Set<Part>()
  /** Joints that shine gold hold. */
  readonly gold = new Set<Part>()
  readonly cast: Look
  item: Item | null; faceItem: FaceItem | null
  private light: Light
  private mood: Expression = 'smile'
  private look: [number, number] = [0, 0]
  private back = false
  private key = ''
  private g!: {
    legL: Limb; legR: Limb; armL: Limb; armR: Limb; torso: Element; hip: Element; footL: Element; footR: Element; ballL: Element; ballR: Element
    collar: Element; head: Element; hat: Element; face: Element; fistL: Element; fistR: Element; thing: Element | null; plait: Element | null
  }

  constructor(readonly who: Who, light: Light = 'day') {
    this.cast = CAST[who]
    this.light = light
    this.item = this.cast.item; this.faceItem = this.cast.faceItem
    this.paint()
  }
  static of(s: Snapshot, light: Light = 'day'): Figure {
    const fig = new Figure(s.who, light)
    fig.item = s.item; fig.faceItem = s.faceItem
    fig.stand(s.pose); fig.paint()
    return fig
  }

  /** Jump into a pose. */
  stand(p: Pose): void {
    this.armL = p.armL; this.armR = p.armR; this.head = p.head
    this.footX = FEET[p.leg].x; this.footY = FEET[p.leg].y
  }
  setLight(l: Light): void { if (l !== this.light) { this.light = l; this.paint() } }
  carry(item: Item | null, faceItem = this.faceItem): void { this.item = item; this.faceItem = faceItem; this.paint() }
  setBack(b: boolean): void { if (b !== this.back) { this.back = b; this.paint() } }
  setGold(parts: Iterable<Part>): void { this.gold.clear(); for (const p of parts) this.gold.add(p); this.paint() }
  express(mood: Expression, look: [number, number] = [0, 0]): void {
    if (mood === this.mood && look[0] === this.look[0] && look[1] === this.look[1]) return
    this.mood = mood; this.look = look
    this.drawFace()
  }
  get expression(): Expression { return this.mood }

  /** Redraw every sheet: after a change of light, clothes or joints. */
  paint(): void {
    const p = new Paint(this.light), c = this.cast, back = this.back ? c.back?.(p) : undefined
    this.el.replaceChildren()
    const group = (markup = ''): SVGGElement => { const e = el('g', {}, this.el); if (markup) setMarkup(e, markup); return e }
    const limb = (s: Sleeve[], end?: number) => { const l = new Limb(p, s, end); this.el.append(l.el); return l }
    const ball = (part: Part, r: number) => {
      const c0 = this.gold.has(part) ? P.gold : c.joint
      return group(p.cutOval(0, 0, r, r, c0) + p.oval(-r * 0.25, -r * 0.3, r * 0.45, r * 0.38, lighten(c0, 0.4)))
    }
    const leg = () => ({ legL: limb(c.leg, 1.82), footL: group(`<g transform="scale(-1 1)">${c.foot(p, false, this.bare)}</g>`) })
    const legR = limb(c.leg, 1.82), footR = group(c.foot(p, true))
    const early = c.legInFront ? null : leg()
    const torso = group(back?.torso ?? c.torso(p))
    const moving = early ?? leg()
    const hip = ball('leg', 19)
    const armL = limb(c.arm), armR = limb(c.arm), ballL = ball('armL', 21), ballR = ball('armR', 21)
    const collarColour = this.gold.has('head') ? P.gold : c.joint
    const collar = group(p.cutOval(0, 4, 38, 15, collarColour) + p.oval(-10, 8, 14, 4, lighten(collarColour, 0.4)))
    const head = group(back?.head ?? c.head(p))
    const face = el('g', {}, head), hat = el('g', {}, head)
    setMarkup(hat, back?.hat ?? c.hat(p))
    if (this.faceItem && !back) setMarkup(el('g', { transform: `translate(${c.face.x} ${c.mouth})` }, head), faceItemArt(p, this.faceItem))
    const plait = c.plait ? group(c.plait(p)) : null
    if (plait) this.el.insertBefore(plait, head)
    const thing = this.item ? group(itemArt(p, this.item)) : null
    const fistL = group(`<g transform="scale(-1 1)">${c.fist(p)}</g>`), fistR = group(c.fist(p))
    this.g = { legR, footR, ...moving, torso, hip, armL, armR, ballL, ballR, collar, head, hat, face, plait, thing, fistL, fistR }
    this.drawFace()
    this.key = ''
    this.update(0)
  }

  private drawFace(): void {
    const { face: at, back } = this.cast, p = new Paint(this.light), { ink, cheeks } = p.skin
    if (this.back && back) return setMarkup(this.g.face, '')
    const night = this.light === 'dark', [lx, ly] = this.look
    const eyeballs = this.mood === 'peek' || this.mood === 'cross' || (night && !['joy', 'sleepy', 'cheeky', 'yum'].includes(this.mood))
    let art: string
    if (eyeballs) {
      const eye = (s: number) => {
        const x = s * 19, dx = this.mood === 'cross' ? -s * 7 : lx * 7, dy = this.mood === 'cross' ? 4 : ly * 6
        return `<ellipse cx="${x}" cy="-8" rx="15.5" ry="17" fill="${night ? 'none' : darken(p.c('#C9CFDA'), 0.12)}"/><ellipse cx="${x}" cy="-8" rx="13.500" ry="15" fill="${night ? P.glow : '#FFFFFF'}"/><circle cx="${x + dx}" cy="${-8 + dy}" r="7" fill="${C.ink}"/><circle cx="${x + dx + 2}" cy="${-10.5 + dy}" r="2.2" fill="#fff"/>`
      }
      const mouth = this.mood === 'cross' ? 'M-10 17Q-5 11 0 17Q5 23 10 17' : this.mood === 'wow' ? '' : 'M-6 16Q0 20 6 16'
      art = `<g transform="scale(${at.size})">${cheeks ? [-1, 1].map(s => `<ellipse cx="${s * 37}" cy="9" rx="8" ry="5.500" fill="${cheeks}"/>`).join('') : ''}<g class="eyes blink">${eye(-1)}${eye(1)}</g>
        ${mouth ? `<path d="${mouth}" fill="none" stroke="${ink}" stroke-width="4.500" stroke-linecap="round"/>` : '<ellipse cx="0" cy="17" rx="6" ry="7.500" fill="#8c2f45"/>'}</g>`
    } else {
      art = face(this.mood as Mood, at.size, { look: this.look, ink, cheeks })
      // The guard's lids are always half down.
      if (this.who === 'riza' && ['smile', 'happy', 'sad'].includes(this.mood)) art += [-1, 1].map(s => p.flat(`M${s * 24.6 - 13} -7Q${s * 24.6} -25 ${s * 24.6 + 13} -7Z`, darken(P.skin, 0.16))).join('')
    }
    setMarkup(this.g.face, `<g transform="translate(${at.x} ${at.y})">${art}</g>`)
  }

  /** Shoulder, hip or neck in figure units, with the sway of the body. */
  joint(part: Part): Pt {
    const p = part === 'armL' ? { x: -SHOULDER.x, y: SHOULDER.y } : part === 'armR' ? SHOULDER : part === 'leg' ? { x: -HIP.x, y: HIP.y } : NECK
    return this.sway(p)
  }
  private sway(p: Pt): Pt {
    const q = turn({ x: p.x, y: p.y - HIP.y }, this.lean)
    return { x: q.x + this.hipX, y: q.y + HIP.y + this.hipY }
  }
  private arm(side: 1 | -1, t: number, whirl: number): { elbow: Pt; hand: Pt } {
    const s = this.joint(side < 0 ? 'armL' : 'armR'), a = armAt(t), k = side < 0 ? this.limpL : this.limpR, w = this.swing
    const mix = (p: Pt, hang: Pt): Pt => turn({ x: lerp(p.x, hang.x + side * w * 34, k) * side, y: lerp(p.y, hang.y - Math.abs(w) * 6, k) }, whirl)
    const elbow = mix(a.elbow, { x: 16, y: 83 }), hand = mix(a.hand, { x: 14, y: 165 })
    return { elbow: { x: s.x + elbow.x, y: s.y + elbow.y }, hand: { x: s.x + hand.x, y: s.y + hand.y } }
  }
  /** Joint, elbow or knee, and hand or foot of a limb; for the head: neck, middle, crown. */
  bones(part: Part): [Pt, Pt, Pt] {
    if (part === 'head') {
      const n = this.joint('head'), r = this.headTurn, m = turn({ x: 0, y: -60 }, r), c = turn({ x: 0, y: -125 }, r)
      return [n, { x: n.x + m.x, y: n.y + m.y }, { x: n.x + c.x, y: n.y + c.y }]
    }
    const j = this.joint(part)
    if (part === 'leg') {
      const foot = { x: -HIP.x - this.footX, y: Math.min(0, HIP.y + this.footY) }, k = kneeOf({ x: j.x - foot.x, y: foot.y - j.y })
      return [j, { x: j.x - k.x, y: j.y + k.y }, foot]
    }
    const a = part === 'armL' ? this.arm(-1, this.armL, this.whirlL) : this.arm(1, this.armR, this.whirlR)
    return [j, a.elbow, a.hand]
  }
  get headTurn(): number { return (this.head - 1) * HEAD_TILT + this.lean * 0.6 }
  /** Where the held thing starts, and how it leans. */
  grip(): Pt & { rot: number } {
    const h = this.bones('armR')[2]
    return { ...h, rot: this.item ? itemLean(this.item, Math.max(0, Math.min(2, this.armR))) + this.whirlR : 0 }
  }

  /** Bring all sheets to where the numbers say. Cheap when nothing has moved. */
  update(now: number): void {
    const key = [this.armL, this.armR, this.head, this.footX, this.footY, this.hipX, this.hipY, this.lean, this.chin, this.limpL, this.limpR, this.swing, this.whirlL, this.whirlR, this.otherX, this.otherY,
      this.hatY, this.hatRot, this.belly, this.plait, this.tremble.size ? now : 0].map(v => v.toFixed(3)).join()
    if (key === this.key) return
    this.key = key
    const shake = (part: Part, amp: number) => (this.tremble.has(part) ? Math.sin(now * 58) * amp : 0)
    const saved = { armL: this.armL, armR: this.armR, head: this.head, footX: this.footX }
    this.armL += shake('armL', 0.035); this.armR += shake('armR', 0.035); this.head += shake('head', 0.12); this.footX += shake('leg', 4)
    const g = this.g
    for (const [limb, ball, part] of [[g.armL, g.ballL, 'armL'], [g.armR, g.ballR, 'armR'], [g.legL, g.hip, 'leg']] as const) {
      const [a, b, c] = this.bones(part)
      limb.bend(a, b, c)
      place(ball, a)
      if (part === 'leg') {
        // A lifted foot follows the shin, a standing one lies flat.
        const lift = Math.min(1, Math.max(0, -c.y / 60)), shin = (Math.atan2(b.x - c.x, c.y - b.y) * 180) / Math.PI
        place(g.footL, c, shin * lift * 0.85)
      } else place(part === 'armL' ? g.fistL : g.fistR, c, (part === 'armL' ? -1 : 1) * ((part === 'armL' ? this.armL : this.armR) * -45 + 45) * (1 - (part === 'armL' ? this.limpL : this.limpR)))
    }
    const hip = this.sway(HIP), foot = { x: HIP.x + 14 + this.otherX, y: Math.min(0, this.otherY) }, knee = kneeOf({ x: foot.x - hip.x, y: foot.y - hip.y })
    g.legR.bend(hip, { x: hip.x + knee.x, y: hip.y + knee.y }, foot)
    place(g.footR, foot)
    g.torso.setAttribute('transform', `translate(${f(this.hipX)} ${f(this.hipY)}) rotate(${f(this.lean)} 0 ${HIP.y}) translate(0 ${HIP.y}) scale(${(1 + this.belly).toFixed(3)} ${(1 - this.belly * 0.4).toFixed(3)}) translate(0 ${-HIP.y})`)
    const neck = this.joint('head')
    place(g.collar, neck, this.lean)
    place(g.head, { x: neck.x, y: neck.y - this.chin }, this.headTurn)
    g.hat.setAttribute('transform', `translate(0 ${f(this.hatY)}) rotate(${f(this.hatRot)} 0 -90)`)
    if (g.plait) place(g.plait, { x: neck.x + 40, y: neck.y + 2 }, -this.lean * 0.8 - (this.head - 1) * 8 + this.plait)
    if (g.thing) { const h = this.grip(); place(g.thing, h, h.rot) }
    Object.assign(this, saved)
  }

  snapshot(pose: Pose): Snapshot { return { who: this.who, pose: { ...pose }, item: this.item, faceItem: this.faceItem } }
}
