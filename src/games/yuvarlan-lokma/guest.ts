import { type Game, type Mood, type Pt, Sprite, setMarkup, el } from '../../kit'
import { P } from './palette'
import { angleAt, awayFromDown, OUTWARD, PARTS, type Part, type Pose, wrap } from './parts'
import { ballLight, guestFace, partArt, PASTRY, type FaceMood, type Pastry, type PastryId } from './pastries'
import { THING_HULL, THING_SIZE, type ThingId } from './things'

const RAD = Math.PI / 180
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))

/** A flat thing that turns round its stem, never so thin that it disappears. */
const spinning = (deg: number) => { const c = Math.cos(deg * RAD); return Math.abs(c) < 0.22 ? (c < 0 ? -0.22 : 0.22) : c }

/** What a gag can move. Everything is at rest at these values. */
const STILL = {
  /** Body: turn in world degrees, height above the counter, sideways, stretch. */
  turn: 0, up: 0, dx: 0, sx: 1, sy: 1,
  /** 1: the feet stay on the counter while the body bends over them. */
  plant: 0,
  /** The thing in the limelight: away from the body, spinning, its own beat (phase), eyes open, size. */
  lift: 0, spin: 0, tip: 0, beat: 0, open: 0, big: 1,
  /** Both arms up; the near hand pats the part, or holds the thing (0…1); the part itself pushed out. */
  arms: 0, pat: 0, hold: 0, push: 0,
}
export type Anim = typeof STILL
/** A thing as the rig sees it: something that can be stuck on. */
export interface Wearable { id: ThingId; sprite: Sprite }

/** Where a thing sits on a part: how far out, how far it sticks out, and how thick it stays under his weight. */
interface Mount { out: number; h: number; flat: number; soleOut?: boolean; onFace?: [number, number, number] }
const OUT: Record<Part, number> = { head: -2, face: 12, popo: 22, feet: 22 }
function mountOf(part: Part, id: ThingId): Mount {
  const { h, flat } = THING_SIZE[id]
  if (part === 'feet' && id === 'shoes') return { out: 26, h: 26, flat: 24, soleOut: true }
  if (part === 'face' && id === 'glasses') return { out: 0, h: 0, flat: 6, onFace: [0, 36, 0.9] }
  if (part === 'face' && id === 'moustache') return { out: 0, h: 0, flat: 6, onFace: [12, 66, 0.82] }
  if (part === 'popo' && id === 'glasses') return { out: -18, h: h - 18, flat: 22 }
  if (part === 'head' && id === 'moustache') return { out: -18, h: h - 18, flat }
  return { out: OUT[part], h: h + Math.max(0, OUT[part]), flat }
}
const PART_H: Record<Part, number> = { head: 62, face: 38, popo: 32, feet: 32 }
const PART_FLAT: Record<Part, number> = { head: 7, face: 7, popo: 13, feet: 17 }

interface Slot { part: Part; outer: SVGGElement; artEl: SVGGElement; wornEl: SVGGElement; worn: Wearable | null; size: number; speed: number; mount: Mount | null }

/**
 * One guest as a puppet: body, four parts and whatever they wear. The owner says where he is (`x`, `ground`), how he is
 * turned (`angle`) and calls `render` every frame. Parts and things are squeezed flat when they come between him and the
 * counter, and spring back when they are free again.
 */
export class Guest {
  readonly sprite: Sprite
  readonly pastry: Pastry
  readonly anim: Anim = { ...STILL }
  /** The part whose thing the anim moves. */
  focus: Part = 'popo'
  pose: Pose = { rest: 'feet', dir: 1 }
  x = 0; ground = 0; k = 1
  /** Turn of the body without the gag. */
  angle = 0
  /** Height above the counter without the gag. */
  up = 0
  golden = false
  /** Legs that kick in the air (0…1). */
  kicking = 0
  /** Where the syrup holds on to the counter (stage x) and to which part; null when it has snapped. */
  syrup: { x: number; part: Part; holds: boolean } | null = null
  onSnap: (x: number, y: number) => void = () => {}
  /** How far he has come in from the edge of the screen so that all he wears can be seen. */
  lean = 0
  private face: FaceMood = { mood: 'smile' }
  private faceKey = ''
  private passing: FaceMood | null = null
  private slots: Record<Part, Slot>
  private el: Record<'threads' | 'body' | 'shade' | 'under' | 'skin' | 'light' | 'over' | 'face' | 'near' | 'far' | 'gold', SVGGElement>
  private hands = [0, 1].map(() => ({ x: 0, y: 0, vx: 0, vy: 0, first: true }))
  private time = 0

  constructor(private g: Game, readonly who: PastryId, parent?: Sprite) {
    const p = (this.pastry = PASTRY[who])
    this.sprite = g.add('', { parent, inert: true, x: -3000 })
    const root = this.sprite.art, group = (to: Element, markup = '') => { const e = el('g', {}, to); if (markup) setMarkup(e, markup); return e }
    const threads = group(root), body = group(root)
    const shade = group(body, `<path d="${p.outline}" fill="#2b2657" opacity=".16"/>`), under = group(body), far = group(under)
    const skin = group(body, p.body), light = group(body, p.ball ? ballLight(p.round) : ''), over = group(body)
    const slot = (part: Part, to: Element): Slot => {
      const outer = group(to)
      return { part, outer, artEl: group(outer, partArt(part, who)), wornEl: group(outer), worn: null, size: 1, speed: 0, mount: null }
    }
    const feet = slot('feet', over), popo = slot('popo', over), head = slot('head', over), faceEl = group(over)
    group(over, p.trim ?? '')
    const nose = slot('face', over), near = group(over), gold = group(over)
    this.slots = { feet, popo, head, face: nose }
    this.el = { threads, body, shade, under, skin, light, over, face: faceEl, near, far, gold }
    this.drawFace()
  }

  // ------------------------------------------------------------------ dressing

  get worn(): { part: Part; thing: Wearable }[] { return PARTS.flatMap(part => { const thing = this.slots[part].worn; return thing ? [{ part, thing }] : [] }) }
  wears(part: Part): Wearable | null { return this.slots[part].worn }
  /** The thing has just been rolled over: it starts flat and springs up as soon as it is free. */
  wear(part: Part, thing: Wearable): void {
    const s = this.slots[part]
    s.worn = thing; s.mount = mountOf(part, thing.id); s.size = 0.2; s.speed = 0
    thing.sprite.stop()
    thing.sprite.moveTo(s.wornEl).at(0, 0)
    thing.sprite.rot = 0; thing.sprite.scale = 1
  }
  strip(part: Part): void {
    const s = this.slots[part], t = s.worn
    if (t) { this.showBeat(t, 0); this.showEyes(t, 0, 0, 0) }
    s.worn = null; s.mount = null
  }

  // ------------------------------------------------------------------ expression

  setFace(mood: Mood, o: Omit<FaceMood, 'mood'> = {}): void { this.face = { mood, ...o }; this.drawFace() }
  /** An expression for a moment, over the lasting one. */
  flash(mood: Mood, sec: number, o: Omit<FaceMood, 'mood'> = {}): void {
    const mine: FaceMood = { mood, ...o }
    this.passing = mine; this.drawFace()
    this.g.after(sec, () => { if (this.passing === mine) { this.passing = null; this.drawFace() } })
  }
  calmFace(): void { this.passing = null; this.drawFace() }
  /** The eyes follow something on the stage. */
  watch(p: Pt | null): void {
    const c = this.centre(), b = p && this.toBody({ x: p.x - c.x, y: p.y - c.y }), d = b ? Math.hypot(b.x, b.y) || 1 : 1
    const look: [number, number] | undefined = b ? [Math.round((b.x / d) * 2) / 2, Math.round((b.y / d) * 2) / 2] : undefined
    if (String(look) === String(this.face.look)) return
    this.face = { ...this.face, look }; this.drawFace()
  }
  private drawFace(): void {
    const f = this.passing ?? this.face, key = JSON.stringify(f)
    if (key === this.faceKey) return
    this.faceKey = key
    setMarkup(this.el.face, guestFace(this.who, f))
    const { x, y, size } = this.pastry.face
    this.el.face.setAttribute('transform', `translate(${x} ${y}) scale(${size})`)
  }

  // ------------------------------------------------------------------ geometry

  /** All of his turning: the place on the counter plus the gag. */
  get turned(): number { return this.angle + this.anim.turn }
  /** From the middle of the body to the counter, in his own units. */
  private reach(angle: number): number {
    const { box: [w, h], round } = this.pastry, s = Math.abs(Math.sin(angle * RAD)), c = Math.abs(Math.cos(angle * RAD))
    let bump = 0
    for (const part of PARTS) {
      const d = awayFromDown(part, this.pose.dir, angle)
      if (d < 50) bump = Math.max(bump, this.thickness(part) * Math.cos(d * 1.8 * RAD))
    }
    return w * s + h * c + round + bump
  }
  private thickness(part: Part): number { const s = this.slots[part]; return s.mount ? s.mount.flat : PART_FLAT[part] }
  private toBody(v: Pt): Pt {
    const a = -this.turned * RAD, x = v.x * Math.cos(a) - v.y * Math.sin(a), y = v.x * Math.sin(a) + v.y * Math.cos(a)
    return { x: (x * this.pose.dir) / this.k, y: y / this.k }
  }
  private fromBody(x: number, y: number): Pt {
    const a = this.turned * RAD, bx = x * this.pose.dir * this.k, by = y * this.k
    return { x: bx * Math.cos(a) - by * Math.sin(a), y: bx * Math.sin(a) + by * Math.cos(a) }
  }
  /** Middle of the body, in the units of the parent. */
  centre(): Pt { return { x: this.x + this.anim.dx, y: this.ground - this.up - this.anim.up - this.reach(this.turned) * this.k } }
  /** A part, `out` units away from the body. */
  partPoint(part: Part, out = 12): Pt {
    const [ax, ay] = this.pastry.anchor[part], o = OUTWARD[part], c = this.centre(), v = this.fromBody(ax + o.x * out, ay + o.y * out)
    return { x: c.x + v.x, y: c.y + v.y }
  }
  /** Middle of what a part wears. */
  thingPoint(part: Part): Pt {
    const s = this.slots[part]
    if (!s.mount) return this.partPoint(part)
    if (s.mount.onFace) { const c = this.centre(), f = this.pastry.face, v = this.fromBody(f.x + s.mount.onFace[0], f.y); return { x: c.x + v.x, y: c.y + v.y } }
    return this.partPoint(part, s.mount.out + (s.mount.h - s.mount.out) * 0.5 * s.size)
  }
  /** From one side to the other: the body and everything it wears, in the units of the parent. */
  private sides(): { left: number; right: number } {
    const { anim: a, pastry: { box: [w, h], round } } = this, c = this.centre().x, s = Math.abs(Math.sin(this.turned * RAD)), n = Math.abs(Math.cos(this.turned * RAD))
    const half = (w * n + h * s + round) * this.k
    let left = -half, right = half
    for (const { part, thing } of this.worn) {
      const { mount, size } = this.slots[part], lit = this.focus === part
      if (!mount || mount.onFace) continue
      const [ax, ay] = this.pastry.anchor[part], r = OUTWARD[part].rot * RAD, flip = mount.soleOut ? -1 : 1, big = lit ? a.big : 1, out = mount.out + (lit ? a.lift : 0)
      for (const [px, py] of THING_HULL[thing.id]) {
        const x = px * flip * big, y = (py * flip * big - out) * size, v = this.fromBody(ax + x * Math.cos(r) - y * Math.sin(r), ay + x * Math.sin(r) + y * Math.cos(r)).x
        left = Math.min(left, v); right = Math.max(right, v)
      }
    }
    return { left: c + left * a.sx, right: c + right * a.sx }
  }
  /** The edge of the screen pushes him in, just far enough for everything he wears. `still`: his feet are busy, so he does not go back. */
  keepIn(from: number, to: number, dt: number, still = false): void {
    const { left, right } = this.sides(), want = left < from ? from - left : right > to ? to - right : 0
    // As fast as a quick roll, so that he stops right at the edge; only after a landing it takes a moment.
    if (!still || want * this.lean < 0 || Math.abs(want) > Math.abs(this.lean)) this.lean += clamp(want - this.lean, -700 * dt, 700 * dt)
    this.x += this.lean
  }
  /** Is the point on his body, give or take `margin`? */
  inside(p: Pt, margin = 0): boolean {
    const c = this.centre(), b = this.toBody({ x: p.x - c.x, y: p.y - c.y }), { box: [w, h], round } = this.pastry
    return Math.hypot(Math.max(0, Math.abs(b.x) - w), Math.max(0, Math.abs(b.y) - h)) <= round + margin / this.k
  }

  // ------------------------------------------------------------------ drawing

  render(dt: number): void {
    this.time += dt
    const { anim: a, pose: { dir }, k, el: e } = this, turn = this.turned, reach = this.reach(turn), air = this.up + a.up
    this.sprite.at(this.x + a.dx, this.ground - air)
    const spin = `rotate(${turn.toFixed(2)}) scale(${dir} 1)`, pivot = air > 30 ? reach : 0
    e.body.setAttribute('transform', `scale(${k}) translate(0 ${-pivot}) scale(${a.sx.toFixed(4)} ${a.sy.toFixed(4)}) translate(0 ${(pivot - reach).toFixed(2)})`)
    e.shade.setAttribute('transform', `translate(3 8) ${spin}`)
    for (const n of [e.under, e.skin, e.over]) n.setAttribute('transform', spin)
    for (const part of PARTS) this.renderSlot(this.slots[part], turn, reach, air / k, dt)
    this.renderArms(dt, turn, reach + air / k)
    this.renderThreads(air)
    if (this.golden) this.renderGold()
  }

  private renderSlot(s: Slot, turn: number, reach: number, air: number, dt: number): void {
    const { part } = s, a = this.anim, o = OUTWARD[part], m = s.mount, lit = this.focus === part
    let [ax, ay] = this.pastry.anchor[part], rot = o.rot
    const d = awayFromDown(part, this.pose.dir, turn)
    if (part === 'feet' && a.plant) {
      // The feet wander along the rim so that they stay underneath.
      const back = -wrap(turn) * this.pose.dir * a.plant * RAD, x = ax
      ax = x * Math.cos(back) - ay * Math.sin(back); ay = x * Math.sin(back) + ay * Math.cos(back); rot += back / RAD
    }
    if (part === 'feet' && this.kicking) rot += Math.sin(this.time * 17) * 20 * this.kicking
    const planted = part === 'feet' && a.plant ? d * (1 - a.plant) : d
    const h = m ? m.h : PART_H[part], flat = this.thickness(part), rim = Math.hypot(ax, ay)
    // The room between the body and the counter in the direction of this part, seen from its nearer edge.
    const edge = Math.max(0, planted - (m ? 18 : 8)), room = edge > 85 ? 999 : (reach + air) / Math.cos(edge * RAD) - rim
    const want = h ? clamp(room / h, Math.min(1, flat / h), 1) : 1
    s.speed += ((want - s.size) * 420 - s.speed * 17) * dt
    s.size += s.speed * dt
    if (want < 1 && s.size > want) { s.size = want; s.speed = Math.min(0, s.speed) }
    s.size = clamp(s.size, 0.12, 1.35)
    const squeeze = 1 + (1 - Math.min(1, s.size)) * 0.28, push = lit ? 1 + a.push * 0.4 : 1
    s.outer.setAttribute('transform', `translate(${ax.toFixed(2)} ${ay.toFixed(2)}) rotate(${rot.toFixed(2)}) scale(${(squeeze * push).toFixed(4)} ${(s.size * push).toFixed(4)})`)
    const bare = !m || (part !== 'feet' || !m.soleOut)
    s.artEl.setAttribute('visibility', bare ? 'visible' : 'hidden')
    if (!m || !s.worn) return
    const lift = lit ? a.lift : 0, big = lit ? a.big : 1, wing = lit ? spinning(a.spin) : 1, tip = lit ? a.tip : 0
    if (m.onFace) {
      // Lies flat on the face: straight, whatever the direction of the nose.
      const f = this.pastry.face, [fx, fy, fs] = m.onFace, back = -rot
      const undo = `scale(${(1 / (squeeze * push)).toFixed(4)} ${(1 / (s.size * push)).toFixed(4)}) rotate(${back.toFixed(2)}) translate(${(-ax).toFixed(2)} ${(-ay).toFixed(2)})`
      s.wornEl.setAttribute('transform', `${undo} translate(${f.x + fx} ${f.y - 10 + lift * -0.5}) rotate(${tip}) scale(${(fs * big * wing).toFixed(4)} ${(fs * big).toFixed(4)}) translate(0 ${fy})`)
    } else {
      s.wornEl.setAttribute('transform', `translate(0 ${(-m.out - lift).toFixed(2)}) rotate(${(m.soleOut ? 180 : 0) + tip}) scale(${(big * wing).toFixed(4)} ${big.toFixed(4)})`)
    }
    if (lit) this.showBeat(s.worn, a.beat)
    const onFace = part === 'face' && s.worn.id === 'glasses'
    this.showEyes(s.worn, onFace ? 1 : lit ? a.open : 0, this.face.look?.[0] ?? 0, lit ? Math.sin(a.beat * Math.PI) : 0)
  }
  /** Shoes step, moustaches wag: `beat` counts the steps. */
  private showBeat(t: Wearable, beat: number): void {
    const w = Math.sin(beat * Math.PI), set = (sel: string, v: string) => t.sprite.$(sel)?.setAttribute('transform', v)
    if (t.id === 'shoes') {
      set('.s1', `translate(0 ${(-Math.max(0, w) * 34).toFixed(1)}) rotate(${(-Math.max(0, w) * 16).toFixed(1)})`)
      set('.s2', `translate(0 ${(Math.min(0, w) * 34).toFixed(1)}) rotate(${(Math.min(0, w) * 16).toFixed(1)})`)
    } else if (t.id === 'moustache') {
      set('.m1', `rotate(${(w * 26).toFixed(1)} 0 -26)`); set('.m2', `rotate(${(w * 26).toFixed(1)} 0 -26)`)
    }
  }
  private showEyes(t: Wearable, open: number, lookX: number, roll: number): void {
    if (t.id !== 'glasses') return
    for (const n of t.sprite.art.querySelectorAll<SVGGElement>('.eye1, .eye2')) {
      n.setAttribute('visibility', open > 0.02 ? 'visible' : 'hidden')
      n.setAttribute('transform', `scale(1 ${clamp(open, 0.05, 1).toFixed(3)})`)
      n.querySelector('.pupil')?.setAttribute('transform', `translate(${(lookX * 5 + roll * 7).toFixed(1)} 0)`)
    }
  }

  /** Arms hang down whichever way he is turned, and lag behind. */
  private renderArms(dt: number, turn: number, floor: number): void {
    const { anim: a, pastry: p, pose: { dir } } = this, [sx, sy] = p.shoulder, t = -turn * RAD
    const draw = (i: 0 | 1, x: number, y: number, to: SVGGElement) => {
      const h = this.hands[i], len = 42
      const down: Pt = { x: Math.sin(-t) * dir * len, y: Math.cos(t) * len }
      const R = p.round + p.box[1] * 0.7, raised: Pt = { x: R * (i ? 0.8 : -0.6), y: R * (i ? -0.86 : -1.02) + Math.sin(this.time * 14 + i * 2) * 9 }
      let gx = x + down.x + (raised.x - x - down.x) * a.arms, gy = y + down.y + (raised.y - y - down.y) * a.arms
      const reach = i ? 0 : Math.max(a.pat, a.hold)
      if (reach) {
        const [ax, ay] = p.anchor[this.focus], o = OUTWARD[this.focus], m = this.slots[this.focus].mount
        // Patting taps on the part; holding keeps the rim of the thing between two fingers.
        const out = a.pat ? 6 + Math.abs(Math.sin(this.time * 11)) * 24 : (m?.out ?? 0) + a.lift + 10, side = a.pat ? 0 : 42
        gx += (ax + o.x * out - o.y * side * (this.focus === 'popo' ? 1 : -1) - gx) * reach; gy += (ay + o.y * out + o.x * side - gy) * reach
      }
      // A hand never reaches through the counter.
      const deep = this.fromBody(gx, gy).y / this.k - (floor - 14)
      if (deep > 0) { const up = this.toBody({ x: 0, y: -deep * this.k }); gx += up.x; gy += up.y }
      if (h.first) { h.x = gx; h.y = gy; h.first = false }
      h.vx += ((gx - h.x) * 260 - h.vx * 20) * dt; h.vy += ((gy - h.y) * 260 - h.vy * 20) * dt
      h.x += h.vx * dt; h.y += h.vy * dt
      const mx = (x + h.x) / 2 - (h.y - y) * 0.16, my = (y + h.y) / 2 + (h.x - x) * 0.16
      const d = `M${x} ${y}Q${mx.toFixed(1)} ${my.toFixed(1)} ${h.x.toFixed(1)} ${h.y.toFixed(1)}`
      if (!to.firstChild) setMarkup(to, `<path fill="none" stroke="${P.choux3}" stroke-width="15" stroke-linecap="round"/><circle r="15" fill="${P.choux3}"/><circle r="13" fill="${p.skin}"/>`)
      to.children[0].setAttribute('d', d)
      for (const c of [to.children[1], to.children[2]]) { c.setAttribute('cx', h.x.toFixed(1)); c.setAttribute('cy', h.y.toFixed(1)) }
    }
    draw(0, sx, sy, this.el.near)
    draw(1, sx + 74, sy - 2, this.el.far)
  }

  /** Strings of syrup between the counter and the part that stuck to it. */
  private renderThreads(air: number): void {
    const s = this.syrup, e = this.el.threads
    if (!s) { if (e.firstChild) e.replaceChildren(); return }
    const c = this.centre(), [ax, ay] = this.pastry.anchor[s.part], o = OUTWARD[s.part], k = this.k, ox = this.x + this.anim.dx, oy = this.ground - air
    let d = '', longest = 0
    for (const t of [-34, -12, 12, 34]) {
      const v = this.fromBody(ax + o.x * 8 - o.y * t * 0.8, ay + o.y * 8 + o.x * t * 0.8), px = c.x + v.x - ox, py = c.y + v.y - oy, gx = s.x - ox + t * k * 1.1, gy = air + 2
      const len = Math.hypot(px - gx, py - gy)
      longest = Math.max(longest, len)
      if (len < 16) continue
      const w = 9 * k, mid = Math.max(1.3, 7 - len / 26) * k, mx = (px + gx) / 2, my = (py + gy) / 2 + 6
      d += `M${(gx - w).toFixed(1)} ${gy.toFixed(1)}Q${(mx - mid).toFixed(1)} ${my.toFixed(1)} ${(px - w * 0.7).toFixed(1)} ${py.toFixed(1)}L${(px + w * 0.7).toFixed(1)} ${py.toFixed(1)}Q${(mx + mid).toFixed(1)} ${my.toFixed(1)} ${(gx + w).toFixed(1)} ${gy.toFixed(1)}Z`
    }
    if (!e.firstChild) setMarkup(e, `<path fill="${P.syrup}"/><path fill="none" stroke="#f3b25c" stroke-width="2" opacity=".8"/>`)
    e.children[0].setAttribute('d', d); e.children[1].setAttribute('d', d)
    if (longest > 128 * k && !s.holds) { this.syrup = null; this.onSnap((s.x + c.x) / 2, this.ground - 30 * k) }
  }

  /** Golden sugar that never comes off. */
  gild(): void {
    this.golden = true
    const { outline } = this.pastry, n = 15
    let dust = `<path d="${outline}" fill="none" stroke="${P.gold2}" stroke-width="9"/><path d="${outline}" fill="none" stroke="${P.gold}" stroke-width="4"/>`
    for (let i = 0; i < n; i++) {
      const a = i * 2.4, r = 22 + ((i * 37) % 62), [w, h] = this.pastry.box
      dust += `<path class="tw" transform="translate(${(Math.cos(a) * (r + w * 0.6)).toFixed(1)} ${(Math.sin(a) * (r + h)).toFixed(1)})" d="M0 -9Q1.500 -1.500 9 0Q1.500 1.500 0 9Q-1.500 1.500 -9 0Q-1.500 -1.500 0 -9Z" fill="${i % 3 ? P.gold2 : '#fff'}"/>`
    }
    setMarkup(this.el.gold, dust)
  }
  private renderGold(): void {
    this.el.gold.querySelectorAll('.tw').forEach((n, i) => n.setAttribute('opacity', (0.35 + 0.65 * Math.abs(Math.sin(this.time * 2.2 + i * 1.7))).toFixed(2)))
  }

  /** Every gag channel back to rest. */
  settle(d = 0.15): void {
    const a = this.anim
    a.turn = wrap(a.turn)
    a.spin %= 360; a.beat %= 2
    void this.g.tween(a, { ...STILL }, { d })
  }
  /** Turn for a place on the counter. */
  standAt(u: number): void { this.angle = angleAt(this.pose, u) }
  remove(): void { this.sprite.remove() }
}
