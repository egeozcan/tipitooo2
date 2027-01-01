import { cut, darken, el, lighten, setMarkup, type Game, type Mood, type Pt, type Sprite } from '../../kit'
import { BUNK, FULL, GLASS, GUEST_AT, HEM, PASSENGER, PROP_AT, RAIL, STOP_Y, TASSEL_DROP, TASSEL_X, clothSpan, hemShift, region } from './geometry'
import { GUEST, guest, guestFace, pair, slipper, slippers, stack, tinyTuba, type Mark } from './guests'
import { CREAM, NAVY, at, inkOf, lightOf, type Mask } from './light'
import { bit, dolls, happiness, lightIn, type Half, type Plan, type Stop, type Stops, type Wish } from './logic'
import { HEAD_Y, OWN, doll, faceArt, iron, type Who } from './passengers'
import { Poser, REST, partsOf, type Pose } from './poses'
import { CLOTH, DREAM, tassel, wish } from './props'
import { decor } from './rooms'
import * as sound from './sounds'

const move = (e: Element | null | undefined, t: string) => e?.setAttribute('transform', t)
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
/** Rooms are painted from no blind to all three, so the one with most blinds in front is on top. */
const ORDER: Mask[] = [0, 1, 2, 4, 3, 6, 5, 7]

interface DollRef { who: Who; root: Element; legL: Element | null; legR: Element | null; armL: Element | null; armR: Element | null; head: Element | null; face: Element | null; snore: Element | null; iron: Element | null }
interface GuestRef { half: Half; root: Element; body: Element; face: Element; marks: Element }
interface Live { e: Element; kind: string; amount: number; period: number; phase: number }

/** One light's version of everything behind the glass, cut off where its blinds end. */
class Room {
  readonly svg: SVGSVGElement
  readonly dolls: DollRef[]
  readonly guests: GuestRef[]
  private live: Live[]
  h = -1
  constructor(parent: Element, readonly m: Mask, plan: Plan, moods: Mood[]) {
    const { x, w } = region(m, [0, 0, 0]), ink = inkOf(m)
    this.svg = el('svg', { x, y: 0, width: w, height: 0, overflow: 'hidden' })
    const before = [...parent.children].find(c => ORDER.indexOf(Number(c.getAttribute('data-m'))) > ORDER.indexOf(m))
    this.svg.setAttribute('data-m', String(m))
    parent.insertBefore(this.svg, before ?? null)
    const halves: Half[] = plan.rail ? ['up', 'down'] : ['down']
    const scenery = plan.rail ? decor(m, 0, RAIL - 4) + decor(m, RAIL + 4, FULL) : decor(m, 0, FULL)
    setMarkup(this.svg, `<g transform="translate(${-x} 0)"><rect width="${GLASS.w}" height="${GLASS.h}" fill="${lightOf(m)}"/>${scenery}` +
      dolls(plan).map((who, i) => `<g class="doll">${doll(who, m, moods[i])}</g>`).join('') +
      (m ? halves.map(h => `<g class="guest" data-h="${h}" display="none"><g class="g-all">${guest(m, ink, 'happy')}</g><g class="marks"></g></g>`).join('') : '') + '</g>')
    const q = (r: Element, s: string) => r.querySelector(s)
    this.dolls = [...this.svg.querySelectorAll('.doll')].map((r, i) => ({
      who: dolls(plan)[i], root: r, legL: q(r, '.legL'), legR: q(r, '.legR'), armL: q(r, '.armL'), armR: q(r, '.armR'), head: q(r, '.head'), face: q(r, '.face'), snore: q(r, '.snore'), iron: q(r, '.iron'),
    }))
    this.guests = [...this.svg.querySelectorAll('.guest')].map(r => ({ half: r.getAttribute('data-h') as Half, root: r, body: q(r, '.g-all')!, face: q(r, '.g-face')!, marks: q(r, '.marks')! }))
    this.live = [...this.svg.querySelectorAll('[data-a]')].map(e => { const [kind, a, p, f] = e.getAttribute('data-a')!.split(' '); return { e, kind, amount: +a, period: +p, phase: +f } })
  }
  resize(h: number): void {
    if (h === this.h) return
    this.h = h
    this.svg.setAttribute('height', h.toFixed(1))
    this.svg.style.display = h > 0 ? '' : 'none'
  }
  animate(now: number): void {
    for (const { e, kind, amount, period, phase } of this.live) {
      const f = (now / period + phase) % 1, w = Math.sin(f * Math.PI * 2)
      if (kind === 'sway') move(e, `rotate(${(w * amount).toFixed(2)})`)
      else if (kind === 'drift') move(e, `translate(${(w * amount).toFixed(1)} 0)`)
      else if (kind === 'pulse') move(e, `scale(${(1 + w * amount).toFixed(3)})`)
      else if (kind === 'rise') { move(e, `translate(${(Math.sin(f * 9) * 5).toFixed(1)} ${(-f * amount).toFixed(1)})`); e.setAttribute('opacity', String(Math.min(1, (1 - f) * 4, f * 6).toFixed(2))) }
      else if (kind === 'drip') { move(e, `translate(0 ${(f * f * 260).toFixed(1)})`); e.setAttribute('opacity', f > 0.85 ? '0' : '1') }
    }
  }
}

export interface Blind {
  i: number
  /** Travel from the roller, 0 … 450, and how hard it is pulled beyond that. */
  pos: number; pull: number
  stop: Stop
  /** Where it is on its way to. The same as `stop` when it hangs still. */
  goal: Stop
  state: 'rest' | 'held' | 'moving'
  landedAt: number
  el: Element; hem: Element[]; tassel: Element; cord: Element; knob: Element; pattern: Element
  // The tassel is a small pendulum on a rubber cord.
  last: number; speed: number
  angle: number; swing: number; len: number; bounce: number; spin: number
  tick: number
}
interface GuestState { m: Mask; enter: number; sx: number; sy: number; rot: number; y: number; flip: number; marks: Set<Mark>; mood: Mood; upside: boolean }
interface Prop { wish: Wish; at: { x: number; y: number }; el: Sprite; h: number; goal: number; met: boolean; lean: number; t: number; drawn: number }
export type Hit = { on: 'tassel'; blind: number } | { on: 'prop'; prop: Prop } | { on: 'guest' | 'doll'; half: Half } | { on: 'cloth'; blind: number } | { on: 'glass' | 'wall' }

/** The frame and the drawn curtains of a window nobody has come to yet. */
export const frameArt = (): string => cut.rect(-24, -14, 648, 500, 34, NAVY.stripe, { sh: 10 }) + `<rect x="-10" y="-4" width="620" height="476" rx="20" fill="${darken(NAVY.stripe, 0.24)}"/>`
// A hair smaller than the glass, so that no dark edge shines through beside a lit room.
export const asleep = (): string => `<g transform="translate(1 1) scale(.9967 .9957)"><rect width="600" height="460" fill="#0E1436"/>` + [0, 1].map(s => `<g transform="translate(${s ? 600 : 0} 0) scale(${s ? -1 : 1} 1)"><path d="M0 0H270Q262 200 214 460H0Z" fill="#1A2252"/><path d="M60 0Q66 220 52 460H84Q96 220 92 0ZM150 0Q152 220 122 460H152Q180 220 182 0ZM232 0Q224 220 190 460H214Q262 200 270 0Z" fill="#232D68"/></g>`).join('') +
  `<path d="M286 0L170 460H210L326 0Z" fill="#fff" opacity=".05"/></g>`
const box = (): string => cut.rect(-22, -64, 644, 58, 18, NAVY.brass, { sh: 6 }) + `<path d="M-8 -52H608" stroke="${lighten(NAVY.brass, 0.45)}" stroke-width="7" stroke-linecap="round"/><rect x="-10" y="-26" width="620" height="22" rx="8" fill="${darken(NAVY.brass, 0.42)}"/>` + [-6, 606].map(x => `<circle cx="${x}" cy="-36" r="6" fill="${darken(NAVY.brass, 0.3)}"/>`).join('')
const rail = (): string => cut.rect(-14, RAIL + 1, 628, 12, 6, NAVY.brass, { sh: 5 }) + `<path d="M0 ${RAIL + 5}H600" stroke="${lighten(NAVY.brass, 0.5)}" stroke-width="3" stroke-linecap="round"/>` + [-12, 612].map(x => cut.circle(x, RAIL + 7, 13, NAVY.brass, { sh: 3 })).join('')
const shelf = (x: number, y: number): string => cut.path(`M${x - 42} ${y + 4}L${x - 32} ${y + 36}H${x - 18}V${y + 4}ZM${x + 42} ${y + 4}L${x + 32} ${y + 36}H${x + 18}V${y + 4}Z`, '#5E3426', { sh: 3 }) + cut.rect(x - 68, y, 136, 15, 6, '#8A5236', { sh: 5 }) + `<path d="M${x - 60} ${y + 4}H${x + 60}" stroke="#C98A5E" stroke-width="4" stroke-linecap="round"/>`

/**
 * One window of the train: up to three see-through blinds, and behind them a room that is always whatever its
 * light says. Works in its own units (see geometry); the owner moves the group `el`.
 */
export class TrainWindow {
  readonly el: SVGGElement
  readonly blinds: Blind[]
  readonly stops: Stops
  readonly props: Prop[] = []
  readonly who: Who[]
  /** Called when a blind has come to rest somewhere else than before. */
  onSettle: (b: Blind, from: Stop, to: Stop) => void = () => {}
  /** What every eye in the window follows; null = the lowest moving hem. */
  gaze: Pt | null = null
  private lit: SVGGElement
  private roomsEl: SVGGElement
  private fly: SVGGElement
  private roomOf = new Map<Mask, Room>()
  private posers: Poser[]
  private moods: Mood[]
  /** How far Lale is on her way from the upper bunk (0) to the lower one (1); Jale is always at the other end. */
  private swap = { f: 0 }
  private get bunk(): [number, number] { return [this.swap.f, 1 - this.swap.f] }
  private look = { x: 0, y: 0 }
  private guestsAt: Record<Half, GuestState>
  private act = 0
  private flying: Sprite[] = []
  private squash = { v: 0 }
  private greeted = false

  constructor(private g: Game, parent: Element, readonly plan: Plan, private toStage: (p: Pt) => Pt) {
    this.el = el('g', {}, parent)
    this.who = dolls(plan)
    this.stops = [...plan.start]
    this.moods = this.who.map(w => OWN[w].mood)
    this.posers = this.who.map((_, i) => new Poser(i * 1.7))
    const fresh = (): GuestState => ({ m: 0, enter: 0, sx: 1, sy: 1, rot: 0, y: 0, flip: 0, marks: new Set(), mood: 'happy', upside: false })
    this.guestsAt = { up: fresh(), down: fresh() }
    setMarkup(this.el, `${frameArt()}${asleep()}<g class="lit"><g class="rooms"></g><svg width="${GLASS.w}" height="${GLASS.h}" overflow="hidden"><g class="fly"></g></svg><g class="cloths"></g>
      <path d="M120 0L20 460H70L170 0Z" fill="#fff" opacity=".1"/>${plan.rail ? rail() : ''}</g>${box()}<g class="front"><g class="bars"></g>${plan.wishes.map(w => shelf(PROP_AT[w.half].x, PROP_AT[w.half].y)).join('')}<g class="props"></g><g class="hems"></g></g>`)
    const q = (s: string) => this.el.querySelector(s) as SVGGElement
    this.lit = q('.lit'); this.roomsEl = q('.rooms'); this.fly = q('.fly')
    this.blinds = [2, 1, 0].filter(i => plan.blinds.includes(i)).map(i => this.makeBlind(i, q('.cloths'), q('.bars'), q('.hems'))).reverse()
    for (const w of plan.wishes) {
      const p = PROP_AT[w.half]
      this.props.push({ wish: w, at: p, el: g.add('', { x: p.x, y: p.y, parent: q('.props'), inert: true }), h: 0, goal: happiness(this.stops, w), met: false, lean: 0, t: w.light, drawn: -1 })
    }
    this.light(0)
  }
  private makeBlind(i: number, cloths: Element, bars: Element, hems: Element): Blind {
    const [x0, x1] = clothSpan(i), c = CLOTH[i], pos = STOP_Y[this.stops[i]]
    const cloth = el('svg', { x: x0, y: 0, width: x1 - x0, height: 0, overflow: 'hidden' }, cloths)
    // Folds that travel with the cloth show that it moves; two thin seams show how wide it is.
    setMarkup(cloth, `<g class="pattern"><path d="${[52, 128, 204, 280, 356, 432].map(y => `M0 ${-y}H${x1 - x0}`).join('')}" stroke="#fff" stroke-width="3" opacity=".16"/><path d="${[56, 132, 208, 284, 360, 436].map(y => `M0 ${-y}H${x1 - x0}`).join('')}" stroke="#000" stroke-width="3" opacity=".08"/></g>
      <path d="M2 0V460M${x1 - x0 - 2} 0V460" stroke="${darken(c, 0.3)}" stroke-width="4" opacity=".35"/>`)
    // The shelf with the wish stands outside on the window: a bar passes behind it, but every tassel hangs in front.
    const bar = el('g', {}, bars), g = el('g', {}, hems)
    setMarkup(bar, `${cut.rect(x0 - 3, 0, x1 - x0 + 6, HEM, 4, c, { sh: 4 })}<path d="M${x0 + 6} 3H${x1 - 6}" stroke="${lighten(c, 0.45)}" stroke-width="2.500" stroke-linecap="round"/>`)
    setMarkup(g, `<g class="hang" transform="translate(${TASSEL_X[i]} ${HEM})"><g class="swing"><line x1="0" y1="-2" x2="0" y2="20" stroke="${NAVY.stripe}" stroke-width="5" stroke-linecap="round"/><g class="knob">${tassel(i)}</g></g></g>`)
    return { i, pos, pull: 0, stop: this.stops[i], goal: this.stops[i], state: 'rest', landedAt: -9, el: cloth, hem: [bar, g], tassel: g.querySelector('.swing')!, cord: g.querySelector('line')!, knob: g.querySelector('.knob')!, pattern: cloth.querySelector('.pattern')!,
      last: pos, speed: 0, angle: 0, swing: 0, len: 0, bounce: 0, spin: 0, tick: 0 }
  }
  /** 0 = asleep behind drawn curtains, 1 = lamps on. */
  light(v: number): void {
    for (const e of [this.lit, this.el.querySelector('.front')!]) e.setAttribute('opacity', v.toFixed(3))
  }
  remove(): void { this.act++; this.clearFlying(); for (const p of this.props) p.el.remove(); this.el.remove() }

  // ---------------------------------------------------------------- lights and rooms

  private hemOf = (b: Blind): number => b.pos + b.pull + hemShift(b.i)
  private hems(): number[] { const h = [0, 0, 0]; for (const b of this.blinds) h[b.i] = this.hemOf(b); return h }
  /** The light at a height, right now. */
  lightAt(y: number): Mask { return this.blinds.reduce((m, b) => (this.hemOf(b) >= y ? m | bit(b.i) : m), 0) }
  lightOfHalf = (h: Half): Mask => lightIn(this.stops, h)
  get lights(): Mask[] { return this.plan.rail ? [this.lightOfHalf('up'), this.lightOfHalf('down')] : [this.lightOfHalf('down')] }
  get halves(): Half[] { return this.plan.rail ? ['up', 'down'] : ['down'] }
  blind = (i: number): Blind => this.blinds.find(b => b.i === i)!
  get calm(): boolean { return this.blinds.every(b => b.state === 'rest') }

  private room(m: Mask): Room {
    let r = this.roomOf.get(m)
    if (!r) { r = new Room(this.roomsEl, m, this.plan, this.moods); this.roomOf.set(m, r); this.showMarks(m) }
    return r
  }

  update(dt: number, now: number): void {
    for (const b of this.blinds) this.swingTassel(b, dt)
    const hems = this.hems(), all = this.blinds.reduce((m, b) => m | bit(b.i), 0)
    for (const b of this.blinds) this.placeBlind(b)
    for (const h of this.halves) this.watchGuest(h)
    const poses = this.posers.map((p, i) => p.update(dt, now, this.lightAt(this.headY(i))))
    this.follow(dt)
    for (const m of ORDER) {
      if ((m & all) !== m) continue
      const { h } = region(m, hems)
      if (h <= 0) { this.roomOf.get(m)?.resize(0); continue }
      const r = this.room(m)
      r.resize(h); r.animate(now)
      r.dolls.forEach((d, i) => this.poseDoll(d, i, poses[i], now))
      for (const q of r.guests) this.poseGuest(q, m, now)
    }
    for (const p of this.props) this.drawProp(p, dt)
  }
  private base(i: number): { x: number; y: number; s: number } {
    if (this.plan.who !== 'twins') return { ...PASSENGER, s: 1 }
    const f = this.bunk[i], side = Math.sin(f * Math.PI) * (i ? 62 : -62)
    return { x: BUNK.x + side, y: BUNK.y.up + (BUNK.y.down - BUNK.y.up) * f, s: BUNK.s }
  }
  private headY(i: number): number { const b = this.base(i); return clamp(b.y + HEAD_Y * b.s, 40, 420) }
  /** Everybody watches the hem that moves, else the finger, else nothing in particular. */
  private follow(dt: number): void {
    const b = this.blinds.find(b => b.state !== 'rest'), to = b ? { x: TASSEL_X[b.i], y: this.hemOf(b) + 40 } : this.gaze
    const k = Math.min(1, dt * 12), hx = PASSENGER.x, hy = this.headY(0)
    this.look.x += ((to ? clamp((to.x - hx) / 160, -1, 1) : 0) - this.look.x) * k
    this.look.y += ((to ? clamp((to.y - hy) / 160, -1, 1) : 0) - this.look.y) * k
  }
  private poseDoll(d: DollRef, i: number, p: Pose, now: number): void {
    const b = this.base(i), parts = partsOf(p, OWN[d.who].shoulder), q = 1 + this.squash.v
    // Twins turn a somersault on the way to the other bunk.
    const turn = this.plan.who === 'twins' ? this.bunk[i] * 360 : 0
    move(d.root, `translate(${b.x.toFixed(1)} ${(b.y + p.y * b.s).toFixed(1)}) scale(${b.s}) rotate(${turn.toFixed(1)} 0 -140) rotate(${p.rot.toFixed(1)}) scale(${(p.sx * q).toFixed(3)} ${(p.sy / q).toFixed(3)})`)
    move(d.legL, parts.legL); move(d.legR, parts.legR); move(d.armL, parts.armL); move(d.armR, parts.armR); move(d.head, parts.head)
    move(d.face, `translate(${(this.look.x * 7).toFixed(1)} ${(this.look.y * 6).toFixed(1)})`)
    if (d.snore) move(d.snore, `scale(${(0.75 + Math.sin(now * 1.5 + i * 1.7) * 0.55).toFixed(3)})`)
  }

  // ---------------------------------------------------------------- guests

  private spot = (h: Half) => (this.plan.rail ? GUEST_AT[h] : GUEST_AT.whole)
  /** A guest comes in as soon as its light has reached the middle of its place, and is gone with it. */
  private watchGuest(h: Half): void {
    const s = this.guestsAt[h], a = this.spot(h), m = this.lightAt(a.y - 76 * a.s)
    if (m === s.m) return
    const { g } = this, was = s.m
    s.m = m
    this.breakOff()
    // Nothing that was meant for the one before may still pull at the newcomer.
    g.clock.stop(s)
    Object.assign(s, { enter: 0, sx: 1, sy: 1, rot: 0, y: 0, flip: 0, upside: false, mood: 'happy' })
    s.marks.clear(); this.showMarks(m)
    if (!m) { if (was) g.sfx('pop', { pitch: 0.7, vol: 0.5 }); return }
    if (this.el.isConnected) void g.tween(s, { enter: 1 }, { d: 0.5, ease: 'back' })
  }
  /** The trick is over before its end, for both halves: everybody stands up straight again, as nobody else will see to it. */
  private breakOff(): void {
    const { g } = this
    this.act++; this.clearFlying()
    for (const p of this.posers) void g.tween(p.extra, { ...REST }, { d: 0.25 })
    for (const h of this.halves) {
      const s = this.guestsAt[h]
      if (!s.m) continue
      void g.tween(s, { sx: 1, sy: 1, rot: 0, y: 0, flip: s.upside ? 1 : 0 }, { d: 0.25 })
      if (s.mood !== 'happy') this.guestMood(h, 'happy')
    }
  }
  private poseGuest(q: GuestRef, m: Mask, now: number): void {
    const s = this.guestsAt[q.half]
    if (s.m !== m) { if (q.root.getAttribute('display') !== 'none') q.root.setAttribute('display', 'none'); return }
    q.root.removeAttribute('display')
    const a = this.spot(q.half), G = GUEST[m], away = 1 - s.enter, busy = q.half === 'up' ? 0 : 1.3
    // Everyone fidgets in a way of their own.
    const w = Math.sin(now * (m === 2 ? 5 : m === 1 ? 7 : m === 5 ? 5.2 : 2.6) + busy)
    const y = a.y - (G.hover ?? 0) * a.s + G.from[1] * away * a.s + s.y + (G.hover ? w * 6 : m === 5 ? -Math.abs(w) * 10 : 0), rot = s.rot + (m === 6 || m === 4 ? w * 5 : m === 5 ? w * 4 : 0)
    const sy = s.sy * (m === 1 ? 1 + w * 0.05 : 1 + w * 0.014)
    move(q.root, `translate(${(a.x + G.from[0] * away).toFixed(1)} ${y.toFixed(1)}) scale(${a.s}) rotate(${rot.toFixed(1)}) rotate(${(s.flip * 180).toFixed(1)} 0 ${-G.tall / 2}) scale(${s.sx.toFixed(3)} ${sy.toFixed(3)})`)
  }
  private showMarks(m: Mask): void {
    const r = this.roomOf.get(m)
    if (!m || !r) return
    const k = inkOf(m)
    for (const q of r.guests) {
      const marks = this.guestsAt[q.half].marks
      setMarkup(q.marks, (marks.has('slippers') ? slippers(m, k) : '') + (marks.has('stack') ? at(...GUEST[m].top, stack(m)) : ''))
    }
  }
  private guestMood(h: Half, mood: Mood): void {
    const s = this.guestsAt[h]
    if (!s.m) return
    s.mood = mood
    for (const q of this.room(s.m).guests) if (q.half === h) setMarkup(q.face, guestFace(s.m, inkOf(s.m), mood))
  }
  /** The guests that are in, upstairs first. */
  present(only?: readonly Half[]): Half[] { return this.halves.filter(h => this.guestsAt[h].m && (!only || only.includes(h))) }
  /** Whoever would climb onto the roof: the guest of the half that was touched last, if it has one. */
  climber(last: Half | null): Mask { const l = this.lights, i = last === 'down' ? 1 : 0; return l[i] || l[1 - i] || 0 }

  // ---------------------------------------------------------------- tricks

  mood(i: number, mood: Mood, back = 1.6): void {
    const set = (v: Mood) => { this.moods[i] = v; for (const [m, r] of this.roomOf) { const f = r.dolls[i].face; if (f) setMarkup(f, faceArt(this.who[i], m, v)) } }
    set(mood)
    const mine = ++this.moodTurn
    if (back) this.g.after(back, () => { if (mine === this.moodTurn) this.who.forEach((w, k) => { i = k; set(OWN[w].mood) }) })
  }
  private moodTurn = 0
  /** A shiver through the whole doll: costume changed, somebody poked it. */
  poke(amount = 0.12): void { this.squash.v = amount; void this.g.tween(this.squash, { v: 0 }, { d: 0.55, ease: 'elastic' }) }

  private clearFlying(): void { for (const s of this.flying) s.remove(); this.flying = []; for (const r of this.roomOf.values()) for (const d of r.dolls) d.iron?.removeAttribute('display') }
  private toss(markup: string, x: number, y: number, s = 1): Sprite { const p = this.g.add(markup, { x, y, scale: s, parent: this.fly, inert: true }); this.flying.push(p); return p }
  private burst(x: number, y: number, o: Parameters<Game['burst']>[2]): void { const p = this.toStage({ x, y }); this.g.burst(p.x, p.y, o) }

  /** What the passenger does, to every guest who is in (or in `only` these halves). Any call starts afresh. */
  async trick(only?: readonly Half[]): Promise<void> {
    const mine = ++this.act, { g } = this, on = () => mine === this.act, halves = this.present(only)
    this.clearFlying()
    for (const p of this.posers) { g.clock.stop(p.extra); Object.assign(p.extra, REST) }
    for (const h of ['up', 'down'] as const) { const s = this.guestsAt[h]; g.clock.stop(s, ['sx', 'sy', 'rot', 'y', 'flip']); Object.assign(s, { sx: 1, sy: 1, rot: 0, y: 0, flip: s.upside ? 1 : 0 }) }
    this.poke()
    if (!halves.length && this.plan.who !== 'twins') return this.shrug()
    switch (this.plan.who) {
      case 'nuri': return this.lendSlippers(halves, on)
      case 'mujgan': return this.ironFlat(halves, on)
      case 'fikret': return this.blowTuba(halves, on)
      case 'twins': return this.swapBunks(on)
    }
  }
  private shrug(): void {
    const { g } = this, e = this.posers[0].extra
    this.mood(0, 'wow', 1)
    void g.tween(e, { armL: 62, armR: 62, nod: 9 }, { d: 0.16, ease: 'back' }).then(() => g.tween(e, { armL: 0, armR: 0, nod: 0 }, { d: 0.4, delay: 0.35, ease: 'back' }))
    if (this.plan.who === 'fikret') g.sfx('tuba', { pitch: 1.5, vol: 0.6 })
    else if (this.plan.who === 'mujgan') g.sfx('utu', { pitch: 1.3, vol: 0.7 })
    else { sound.slipperStep(g, 0); g.after(0.11, () => sound.slipperStep(g, 1)) }
  }
  private async lendSlippers(halves: Half[], on: () => boolean): Promise<void> {
    const { g } = this, e = this.posers[0].extra
    for (const h of halves) this.guestsAt[h].marks.delete('slippers')
    for (const h of halves) this.showMarks(this.guestsAt[h].m)
    this.mood(0, 'joy')
    void g.tween(e, { legL: 46, armL: 50, armR: 60, y: -22 }, { d: 0.14 }).then(() => { if (on()) void g.tween(e, { legL: 0, armL: 0, armR: 0, y: 0 }, { d: 0.4, ease: 'bounce' }) })
    g.sfx('whoosh', { pitch: 1.4, vol: 0.6 })
    await Promise.all(halves.map(async (h, n) => {
      const s = this.guestsAt[h], a = this.spot(h), k = inkOf(s.m)
      if (n) await g.wait(0.16)
      if (!on()) return
      await Promise.all(pair(s.m).map(([fx, fy], i) => {
        const p = this.toss(slipper(k), PASSENGER.x - 24 + i * 40, PASSENGER.y - 20, a.s)
        const flown = p.leap(a.x + fx * a.s, a.y + fy * a.s, { d: 0.34 + i * 0.07, height: h === 'up' ? 60 : 150 })
        void p.to({ rot: i ? 360 : -360 }, { d: 0.34 + i * 0.07, ease: 'linear' })
        return flown
      }))
      if (!on()) return
      this.clearFlying()
      s.marks.add('slippers'); this.showMarks(s.m); this.guestMood(h, 'joy')
      for (let i = 0; i < 6 && on(); i++) {
        sound.slipperStep(g, i)
        void g.tween(s, { rot: i % 2 ? 9 : -9, y: -16 }, { d: 0.06 })
        await g.wait(0.065)
        if (!on()) return
        void g.tween(s, { y: 0 }, { d: 0.05, ease: 'in' })
        await g.wait(0.065)
      }
      if (on()) void g.tween(s, { rot: 0 }, { d: 0.3, ease: 'back' })
    }))
  }
  private async ironFlat(halves: Half[], on: () => boolean): Promise<void> {
    const { g } = this, e = this.posers[0].extra
    for (const r of this.roomOf.values()) r.dolls[0].iron?.setAttribute('display', 'none')
    void g.tween(e, { armL: 78, rot: -5, head: -6 }, { d: 0.16, ease: 'back' })
    for (const h of halves) {
      if (!on()) return
      const s = this.guestsAt[h], a = this.spot(h), k = inkOf(s.m), w = 86 * a.s, p = this.toss(iron(k), PASSENGER.x - 100, PASSENGER.y - 130, a.s * 1.5), top = a.y - 118 * a.s
      this.guestMood(h, 'wow')
      await p.to({ x: a.x + w, y: top - 34, rot: -8 }, { d: 0.17, ease: 'out' })
      if (!on()) return
      g.sfx('utu')
      void g.tween(s, { sy: 0.24, sx: 1.34 }, { d: 0.34, ease: 'inOut' })
      await p.to({ x: a.x - w * 0.7, y: a.y - 40 * a.s, rot: 4 }, { d: 0.36, ease: 'inOut' })
      if (!on()) return
      this.burst(a.x - w * 0.4, a.y - 30, { n: 9, colors: ['#ffffff', CREAM], shape: 'dot', power: 190, gravity: -260, size: 24, life: 0.8 })
      await p.to({ x: a.x + w, y: a.y - 46 * a.s }, { d: 0.2, ease: 'inOut' })
      if (!on()) return
      void p.to({ x: PASSENGER.x - 90, y: PASSENGER.y - 110, scale: 1 }, { d: 0.2 }).then(() => on() && this.clearFlying())
      // Out like a tablecloth.
      g.sfx('swish', { pitch: 0.8 }); g.sfx('boing', { pitch: 1.3, vol: 0.5 })
      void g.tween(s, { sy: 1.22, sx: 0.84, y: -34 }, { d: 0.13 }).then(() => { if (on()) { void g.tween(s, { sy: 1, sx: 1 }, { d: 0.6, ease: 'elastic' }); void g.tween(s, { y: 0 }, { d: 0.2, ease: 'in' }) } })
      this.guestMood(h, 'joy')
      await g.wait(0.12)
    }
    if (on()) void g.tween(e, { armL: 0, rot: 0, head: 0 }, { d: 0.35, ease: 'back' })
  }
  private async blowTuba(halves: Half[], on: () => boolean): Promise<void> {
    const { g } = this, e = this.posers[0].extra
    for (const h of halves) { this.guestsAt[h].marks.delete('stack'); this.showMarks(this.guestsAt[h].m) }
    this.mood(0, 'wow', 0.6)
    await g.tween(e, { sx: 1.14, sy: 0.88, armL: 26, armR: 26 }, { d: 0.17, ease: 'out' })
    if (!on()) return
    this.mood(0, 'joy')
    g.sfx('tuba')
    const c = this.toStage({ x: PASSENGER.x, y: PASSENGER.y - 220 })
    for (const [i, r] of [70, 120, 170].entries()) g.after(i * 0.07, () => g.fx.ring(c.x, c.y, r, CREAM, 0.45))
    void g.tween(e, { sx: 0.93, sy: 1.13 }, { d: 0.08 }).then(() => { if (on()) void g.tween(e, { sx: 1, sy: 1, armL: 0, armR: 0 }, { d: 0.7, ease: 'elastic' }) })
    await Promise.all(halves.map(async (h, n) => {
      const s = this.guestsAt[h], a = this.spot(h), [tx, ty] = GUEST[s.m].top, lift = GUEST[s.m].hover ?? 0
      await Promise.all([0, 1, 2].map(async i => {
        await g.wait(0.05 + n * 0.12 + i * 0.13)
        if (!on()) return
        const p = this.toss(tinyTuba(s.m), PASSENGER.x, PASSENGER.y - 200, 0.05)
        const flown = p.leap(a.x + tx * a.s, a.y + (ty - lift - i * 66) * a.s, { d: 0.36, height: 90 })
        void p.to({ scale: 0.24 * a.s, rot: 360 }, { d: 0.36, ease: 'linear' })
        await flown
        if (!on()) return
        g.sfx('pop', { pitch: 0.8 + i * 0.25 })
        void g.tween(s, { sy: 0.86, sx: 1.08 }, { d: 0.05 }).then(() => { if (on()) void g.tween(s, { sy: 1, sx: 1 }, { d: 0.3, ease: 'elastic' }) })
      }))
      if (!on()) return
      s.marks.add('stack'); this.showMarks(s.m); this.guestMood(h, 'wow')
    }))
    if (on()) { this.clearFlying(); await g.wait(0.6); if (on()) for (const h of halves) this.guestMood(h, 'happy') }
  }
  /** Past each other through the rail; each takes on the light of her new bunk on the way. */
  private async swapBunks(on: () => boolean): Promise<void> {
    const { g } = this, down = this.swap.f < 0.5 ? 1 : 0
    this.who.forEach((_, i) => this.mood(i, 'joy'))
    g.sfx('slideDown', { pitch: 1.2, vol: 0.6 }); g.sfx('slideUp', { pitch: 0.9, vol: 0.6 })
    for (const p of this.posers) void g.tween(p.extra, { armL: 70, armR: 70, legL: 30, legR: 30 }, { d: 0.12 })
    for (const h of this.present()) {
      const s = this.guestsAt[h]
      s.upside = !s.upside
      void g.tween(s, { flip: s.upside ? 1 : 0 }, { d: 0.5, delay: 0.12, ease: 'back' })
      void g.tween(s, { y: -26 }, { d: 0.2, delay: 0.12 }).then(() => { if (on()) void g.tween(s, { y: 0 }, { d: 0.25, ease: 'in' }) })
      this.guestMood(h, 'wow')
    }
    // They always get there, whatever happens to the light meanwhile.
    await g.tween(this.swap, { f: down }, { d: 0.62, ease: 'inOut' })
    if (!on()) return
    g.sfx('thud', { pitch: 1.6, vol: 0.6 }); this.poke(0.2)
    for (const p of this.posers) void g.tween(p.extra, { armL: 0, armR: 0, legL: 0, legR: 0 }, { d: 0.35, ease: 'back' })
    await g.wait(0.5)
    if (on()) for (const h of this.present()) this.guestMood(h, 'happy')
  }
  /** Something has changed behind the blinds: everybody in these halves gets their moment. */
  async party(halves: readonly Half[]): Promise<void> {
    const here = this.present(halves), mine = this.act
    if (!here.length) return
    sound.arrival(this.g, this.guestsAt[here[0]].m)
    if (here[1] && this.guestsAt[here[1]].m !== this.guestsAt[here[0]].m) this.g.after(0.35, () => { if (mine === this.act) sound.arrival(this.g, this.guestsAt[here[1]].m) })
    await this.g.wait(0.42)
    if (mine === this.act && this.calm) await this.trick(here)
  }
  puzzled(): void { this.mood(0, 'wow', 1.4); if (this.who[1]) this.mood(1, 'wow', 1.4); this.shrug() }

  // ---------------------------------------------------------------- blinds

  /** Take hold of a blind, also of one that is flying. */
  grab(b: Blind): void { this.g.clock.stop(b); b.state = 'held'; b.spin = 0 }
  /** Follow the finger, `to` = wanted travel. Beyond the end it is rubber. */
  pullTo(b: Blind, to: number): void {
    if (to > FULL) { b.pos = FULL; b.pull = 45 * (1 - Math.exp(-(to - FULL) / 60)) } else { b.pos = Math.max(0, to); b.pull = Math.max(-14, Math.min(0, to * 0.2)) }
  }
  /** Let go: it finishes the way to its next stop. */
  release(b: Blind, to: Stop): void {
    const { g } = this, from = this.stops[b.i], y = STOP_Y[to], up = y < b.pos - 1, whole = b.pos + b.pull - y > 120
    b.state = 'moving'; b.goal = to
    const p = { v: b.pull }
    void g.tween(p, { v: 0 }, { d: 0.3, ease: 'elastic', onUpdate: () => { if (b.state !== 'held') b.pull = p.v } })
    if (up) {
      if (whole) sound.flutter(g, b.i)
      sound.zip(g, b.i)
      b.swing += (g.rnd.chance(0.5) ? 1 : -1) * 260
    } else if (y > b.pos + 30) g.sfx('zip', { pitch: 0.6, vol: 0.5 })
    const d = up ? (whole ? 0.35 : 0.22) : clamp((y - b.pos) / 600, 0.12, 0.6)
    void g.tween(b, { pos: y }, { d, ease: up ? t => t * t * (2.2 - 1.2 * t) : 'inOut' }).then(() => {
      if (b.state !== 'moving' || Math.abs(b.pos - y) > 0.5) return
      b.state = 'rest'; b.stop = to; this.stops[b.i] = to
      if (up && to === 0) {
        // Too much spring: the tassel whirls round the roller, and the cloth comes back a little way.
        if (whole) void g.tween(b, { spin: b.spin + 720 }, { d: 0.75, ease: 'out' }).then(() => { b.spin = 0 })
        b.bounce -= 520; g.sfx('click', { pitch: 0.8 }); this.jerk(b, 16)
      } else if (to === 1) { sound.railClick(g); this.jerk(b, up ? 8 : -5) } else if (from !== to) { sound.land(g, b.i); this.jerk(b, 7) }
      if (from !== to) { b.landedAt = g.clock.now; this.onSettle(b, from, to) }
    })
  }
  /** The child moves on. What still flies counts as landed, and nobody has to hear of it any more. */
  close(): void { this.onSettle = () => {}; for (const b of this.blinds) this.stops[b.i] = b.goal }
  private jerk(b: Blind, by: number): void { const p = { v: by }; void this.g.tween(p, { v: 0 }, { d: 0.45, ease: 'elastic', onUpdate: () => { if (b.state === 'rest') b.pull = p.v } }) }
  /** "Not this one": tassels that could still be pulled draw attention to themselves. */
  jiggle(which: (b: Blind) => boolean = () => true, amount = 170): void { for (const b of this.blinds) if (which(b)) { b.swing += amount * (b.i % 2 ? -1 : 1); b.bounce += 120 } }
  /** A small move towards where a blind should go, twice. */
  async twitch(b: Blind, up: boolean): Promise<void> {
    for (let n = 0; n < 2 && b.state === 'rest'; n++) {
      const p = { v: 0 }, set = () => { if (b.state === 'rest') b.pull = p.v }
      this.g.sfx('click', { pitch: up ? 1.5 : 1.1, vol: 0.5 })
      await this.g.tween(p, { v: up ? -20 : 20 }, { d: 0.16, onUpdate: set })
      await this.g.tween(p, { v: 0 }, { d: 0.3, ease: 'back', onUpdate: set })
    }
  }
  private swingTassel(b: Blind, dt: number): void {
    const v = (b.pos + b.pull - b.last) / Math.max(dt, 0.001), kick = clamp(v - b.speed, -2600, 2600)
    b.last = b.pos + b.pull; b.speed = v
    b.bounce += (-b.len * 260 - b.bounce * 13) * dt - kick * 0.11
    b.len = clamp(b.len + b.bounce * dt, -16, 46)
    b.swing += (-b.angle * 62 - b.swing * 3.4) * dt
    // Ratchet and draught keep it from hanging dead straight.
    if (Math.abs(v) > 60) b.swing += Math.sin(b.last * 0.09) * Math.min(900, Math.abs(v)) * dt * 1.6
    b.angle = clamp(b.angle + b.swing * dt, -58, 58)
    if (b.state === 'held') {
      const notch = Math.floor(b.last / 22)
      if (notch !== b.tick) { sound.pullTick(this.g, clamp(b.last / FULL, 0, 1)); b.tick = notch }
    }
  }
  private placeBlind(b: Blind): void {
    const y = this.hemOf(b)
    b.el.setAttribute('height', Math.max(0, y).toFixed(1))
    move(b.pattern, `translate(0 ${y.toFixed(1)})`)
    for (const e of b.hem) move(e, `translate(0 ${y.toFixed(1)})`)
    move(b.tassel, `rotate(${(b.angle + b.spin).toFixed(1)})`)
    const len = TASSEL_DROP - HEM + b.len
    b.cord.setAttribute('y2', (len - 34).toFixed(1))
    move(b.knob, `translate(0 ${len.toFixed(1)}) scale(${(1 - b.len * 0.0035).toFixed(3)} ${(1 + b.len * 0.005).toFixed(3)})`)
  }
  tasselAt = (b: Blind): Pt => ({ x: TASSEL_X[b.i], y: this.hemOf(b) + TASSEL_DROP })

  // ---------------------------------------------------------------- wishes

  private drawProp(p: Prop, dt: number): void {
    if (p.h !== p.goal && !this.g.clock.isTweening(p)) void this.g.tween(p, { h: p.goal }, { d: 0.45, ease: 'inOut' })
    p.t += dt
    p.el.rot = p.lean
    if (p.t - p.drawn < (p.h > 0.8 ? 0.033 : 0.07) && p.h === p.goal) return
    p.drawn = p.t
    p.el.draw(wish(p.wish.light, p.wish.secret, p.h, p.t, !this.kept))
  }
  /** Look how the light suits everybody on the shelf. `true` for each wish that has just come true. */
  weigh(): Prop[] {
    const came: Prop[] = []
    for (const p of this.props) {
      const h = happiness(this.stops, p.wish)
      if (h === 1 && !p.met) came.push(p)
      p.met = h === 1; p.goal = this.kept ? Math.max(h, p.wish.secret ? 1 : 0.75) : h
    }
    return came
  }
  private kept = false
  /** What has been granted stays granted: whoever plays on makes nobody sad again. */
  keepWishes(): void { this.kept = true }
  /** Lean towards a tassel, twice. */
  async lean(p: Prop, b: Blind): Promise<void> {
    const to = clamp((TASSEL_X[b.i] - p.at.x) / 9, -16, 26)
    this.g.sfx('hmm', { pitch: 1.4, vol: 0.7 })
    for (let n = 0; n < 2; n++) { await this.g.tween(p, { lean: to }, { d: 0.22, ease: 'back' }); await this.g.tween(p, { lean: 0 }, { d: 0.32, ease: 'back' }) }
  }
  /** The unhappy twin shows it with her hands. */
  async gesture(half: Half, up: boolean): Promise<void> {
    const i = this.bunk.findIndex(f => (f < 0.5) === (half === 'up')), e = this.posers[Math.max(0, i)].extra
    this.mood(Math.max(0, i), 'sad', 1.8)
    for (let n = 0; n < 2; n++) {
      await this.g.tween(e, { armL: up ? 100 : 150, armR: up ? 100 : 150 }, { d: 0.2 })
      await this.g.tween(e, { armL: up ? 165 : 60, armR: up ? 165 : 60 }, { d: 0.24, ease: 'back' })
    }
    void this.g.tween(e, { armL: 0, armR: 0 }, { d: 0.3 })
  }

  // ---------------------------------------------------------------- touch

  /** What is under a finger, in window units. */
  hit(p: Pt): Hit {
    let best: Blind | null = null, bestD = Infinity
    for (const b of this.blinds) {
      const t = this.tasselAt(b), dx = Math.abs(p.x - t.x), dy = Math.abs(p.y - t.y)
      if (dx <= 62 && dy <= 62 && dx + dy < bestD) { bestD = dx + dy; best = b }
    }
    if (best) return { on: 'tassel', blind: best.i }
    for (const q of this.props) {
      const { x, y } = q.at, dreams = !q.wish.secret && !this.kept && q.goal < 1
      if ((Math.abs(p.x - x) < 62 && p.y > y - 112 && p.y < y + 14) || (dreams && Math.hypot(p.x - x - DREAM.x, p.y - y - DREAM.y) < DREAM.r + 8)) return { on: 'prop', prop: q }
    }
    if (p.x < 0 || p.x > GLASS.w || p.y < 0 || p.y > GLASS.h) return { on: 'wall' }
    const half: Half = this.plan.rail && p.y < RAIL ? 'up' : 'down', a = this.spot(half)
    if (Math.abs(p.x - a.x) < 80 && p.y > a.y - 175 * a.s && this.guestsAt[half].m) return { on: 'guest', half }
    if (p.x > 350 && p.x < 520 && (this.plan.who === 'twins' ? p.y > (half === 'up' ? 60 : 270) : p.y > 110)) return { on: 'doll', half }
    const over = [...this.blinds].reverse().find(b => this.hemOf(b) >= p.y && p.x >= clothSpan(b.i)[0] && p.x <= clothSpan(b.i)[1])
    return over ? { on: 'cloth', blind: over.i } : { on: 'glass' }
  }
  /**
   * The blind that a downward or upward pull from here means: the one whose column it is. The passenger belongs
   * to the rightmost column as a whole, the shelf to the leftmost, so nobody misses by a hair. Only where that
   * blind is up does a hem resting on the rail nearby come first.
   */
  blindFor(p: Pt): Blind | null {
    if (p.x < -70 || p.x > GLASS.w + 70) return null
    const h = this.hit(p)
    if (h.on === 'tassel') return this.blind(h.blind)
    const all = this.blinds, edge = (l: Blind, r: Blind) => (r.i === 2 ? 345 : r.i === 1 ? 210 : (TASSEL_X[l.i] + TASSEL_X[r.i]) / 2)
    let own = all[0]
    for (let k = 1; k < all.length; k++) if (p.x >= edge(all[k - 1], all[k])) own = all[k]
    if (own.stop === 0) {
      const near = all.filter(b => b.stop === 1 && Math.abs(this.hemOf(b) - p.y) < 45).sort((a, b) => Math.abs(TASSEL_X[a.i] - p.x) - Math.abs(TASSEL_X[b.i] - p.x))[0]
      if (near) return near
    }
    return own
  }
  /** First tap on a passenger: may they introduce themselves? */
  greet(): boolean { const first = !this.greeted; this.greeted = true; return first }
}
