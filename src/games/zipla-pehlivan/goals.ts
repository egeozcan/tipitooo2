import { C, el, setMarkup, type Game, type Pt, type Sprite } from '../../kit'
import { L } from './lines'
import { K } from './palette'
import { WANTS } from './plan'
import { bellArt, gullArt, sugarArt, swingArt, teaGlass, trayArt } from './props'
import type { Rider, Wish } from './rider'
import type { Shape } from './shapes'
import type { Show } from './show'

/** What a rider wishes for, and the lamps that show how far it has come true. */
export abstract class Goal {
  done = 0
  readonly wants: Shape
  constructor(protected show: Show, readonly wish: Wish, readonly rider: Rider, readonly need: number) { this.wants = WANTS[wish] }
  protected get g(): Game { return this.show.g }
  get lit(): boolean { return this.done >= this.need }
  abstract tick(dt: number): void
  /** Make room for the next round. */
  abstract leave(): void
  protected abstract lamps(): NodeListOf<Element>
  protected light(at: Pt): void {
    if (this.lit) return
    this.lamps()[this.done]?.querySelector('.glass')?.setAttribute('fill', K.bulb)
    this.done++
    this.g.sfx('ding', { pitch: 0.9 + this.done * 0.12 })
    this.g.fx.ring(at.x, at.y, 110, K.bulb, 0.6)
    this.g.burst(at.x, at.y, { n: 12, shape: 'star', colors: [K.bulb, '#FFF0B8', K.cream], power: 300, size: 18 })
    this.show.lit(this)
  }
}

/** A bell, low (one good toss) or high (only a spike gets there). Hangs on a rope and swings. */
export class Bell extends Goal {
  readonly sprite: Sprite
  private readonly rope: SVGLineElement
  private swing = 0; private speed = 0
  private readonly off = { x: 0, y: -330 }
  private readonly size: number
  /** Somebody has taken it along. */
  gone = false

  constructor(show: Show, readonly high: boolean, rider: Rider) {
    super(show, high ? 'high' : 'low', rider, 1)
    this.size = high ? 1.1 : 1
    this.rope = el('line', { stroke: '#8E5A3C', 'stroke-width': 7, 'stroke-linecap': 'round', 'pointer-events': 'none' }, show.behind)
    this.sprite = this.g.add(bellArt(), { parent: show.behind, scale: this.size })
    this.g.tap(this.sprite, () => { if (this.gone) return; this.speed = 260; this.g.sfx('bell', { pitch: high ? 1.2 : 0.8, vol: 0.7 }) })
    void this.g.tween(this.off, { y: 0 }, { d: 0.9, ease: 'bounce', delay: 0.15 + rider.seat * 0.12 })
    this.tick(0)
  }
  protected lamps() { return this.sprite.el.querySelectorAll('.bulb') }
  /** The knot it hangs from. */
  private get knot(): Pt {
    return { x: this.show.l.seatX[this.rider.seat], y: this.rim - 86 * this.size }
  }
  /** Lower rim: what a head or a hand has to reach. */
  get rim(): number { const { l } = this.show; return (this.high ? l.high : l.low)[this.rider.seat] }
  tick(dt: number): void {
    this.speed += (-this.swing * 130 - this.speed * 2.4) * dt; this.swing += this.speed * dt
    const k = this.knot, x = k.x + this.off.x, head = this.rider.crown
    // A head below it pushes it up: somebody is tossed against it, or held up high on the dough. Who shoots past a high one leaves it alone.
    const pushed = !this.gone && !(this.high && this.rider.airborne) && Math.abs(head.x - x) < 60
    const y = Math.min(k.y + this.off.y, pushed ? head.y + 6 - 86 * this.size : Infinity)
    this.sprite.at(x, y); this.sprite.rot = this.swing
    this.sprite.setHit([-56, -8, 112, 112])
    for (const [a, v] of [['x1', k.x], ['y1', this.g.view.y - 20], ['x2', x], ['y2', y - 8]] as const) this.rope.setAttribute(a, v.toFixed(1))
  }
  /** DAN! */
  ring(): void {
    this.g.sfx('bell', { pitch: this.high ? 1.15 : 0.75 }); this.g.note('bell', this.high ? 79 : 72, { vol: 0.5, dur: 1.6 })
    this.speed = 520
    const p = { x: this.sprite.x, y: this.sprite.y + 50 * this.size }
    if (!this.lit) { void this.sprite.pop(1.2); this.sprite.$('.halo')?.setAttribute('opacity', '1') }
    this.g.fx.ring(p.x, p.y, 120, C.snow, 0.45)
    this.light(p)
  }
  /** It leaves on somebody's head … */
  take(): void { this.gone = true; this.sprite.visible = false; this.rope.style.display = 'none' }
  /** … and is brought back, a little embarrassed. */
  async giveBack(from: Pt): Promise<void> {
    const k = this.knot
    this.sprite.visible = true; this.rope.style.display = ''
    this.off.x = from.x - k.x; this.off.y = from.y - k.y
    await this.g.tween(this.off, { x: 0, y: 0 }, { d: 0.55, ease: 'back' })
    this.gone = false; this.speed = 200
    this.g.sfx('bell', { pitch: 0.6, vol: 0.35 })
  }
  leave(): void { void this.g.tween(this.off, { y: -460 }, { d: 0.4, ease: 'inBack' }).then(() => { this.sprite.remove(); this.rope.remove() }) }
}

/** The root of its beak above its feet: 16 further right when it has turned to the lolly. `LEAN`: how far it bends over on a dive, in degrees. */
const BEAK = { x: 16, y: -60 }, LEAN = 18

/** A gull on a swing, with its own napkin and an eye on Dursun's lolly. */
export class Gull extends Goal {
  readonly sprite: Sprite
  private readonly swing: Sprite
  private readonly ropes: SVGPathElement
  private readonly off = { x: 0, y: -330 }
  /** Flight away from the swing, in stage units. */
  private readonly fly = { x: 0, y: 0, rot: 0 }
  /** Where its beak is headed on a dive, asked on every frame because Dursun may be up in the air, and how close it has come, 0…1. */
  private prey: (() => Pt) | null = null
  private readonly dash = { n: 0 }
  /** `turn`: from looking at us (0) to looking down at the lolly on its right (1). */
  private readonly m = { wings: 0, beak: 0, tongue: 0, tilt: 0, turn: 0 }
  /** How far Dursun's head lifts the swing while the dough holds him up. */
  private push = 0
  private flying = false
  private gone = false
  private mood = ''

  constructor(show: Show, rider: Rider, need: number) {
    super(show, 'gull', rider, need)
    this.ropes = el('path', { fill: 'none', stroke: '#8E5A3C', 'stroke-width': 6, 'pointer-events': 'none' }, show.behind)
    this.swing = this.g.add(swingArt(need), { parent: show.behind, inert: true })
    this.sprite = this.g.add(gullArt(), { parent: show.above, hitRect: [-60, -106, 120, 118] })
    this.g.tap(this.sprite, () => { this.g.sfx('marti'); void this.sprite.hop(16, 0.3); void this.g.tween(this.m, { wings: 1 }, { d: 0.1 }).then(() => this.g.tween(this.m, { wings: 0 }, { d: 0.25 })) })
    void this.g.tween(this.off, { y: 0 }, { d: 0.9, ease: 'bounce', delay: 0.2 })
    this.face('sly')
    this.tick(0)
  }
  protected lamps() { return this.swing.el.querySelectorAll('.bulb') }
  private get bar(): Pt { const { l } = this.show; return { x: l.seatX[this.rider.seat], y: l.low[this.rider.seat] + 5 } }
  private face(mood: 'sly' | 'eager' | 'baffled' | 'happy'): void {
    if (mood === this.mood) return
    this.mood = mood
    const dot = (x: number, r: number) => `<circle cx="${x}" cy="-74" r="${r}" fill="${C.ink}"/><circle cx="${x + r * 0.3}" cy="${-74 - r * 0.35}" r="${r * 0.32}" fill="#fff"/>`
    const s = (d: string, w = 5) => `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="${w}" stroke-linecap="round"/>`
    const cheeks = `<ellipse cx="-25" cy="-62" rx="6" ry="4.500" fill="${C.pink}" opacity=".8"/><ellipse cx="25" cy="-62" rx="6" ry="4.500" fill="${C.pink}" opacity=".8"/>`
    const art = { sly: dot(-15, 6) + dot(15, 6) + s('M-25 -86L-7 -81M25 -86L7 -81'), eager: dot(-15, 8) + dot(15, 8), baffled: `<circle cx="-16" cy="-76" r="11" fill="#fff" stroke="#D5DBE6" stroke-width="2"/><circle cx="16" cy="-74" r="8" fill="#fff" stroke="#D5DBE6" stroke-width="2"/><circle cx="-13" cy="-74" r="4.500" fill="${C.ink}"/><circle cx="17" cy="-73" r="4" fill="${C.ink}"/>`, happy: s('M-23 -71Q-15 -82 -7 -71M7 -71Q15 -82 23 -71') }[mood]
    setMarkup(this.sprite.$('.face')!, cheeks + art)
  }
  tick(dt: number): void {
    const b = this.bar, t = this.g.clock.now, sway = this.flying ? 0 : Math.sin(t * 1.5) * 5
    this.push += ((this.flying || this.rider.airborne ? 0 : Math.max(0, b.y + 16 - this.rider.crown.y)) - this.push) * Math.min(1, dt * 16)
    const y = b.y + this.off.y - this.push
    this.swing.at(b.x + sway, y)
    const top = this.g.view.y - 20
    this.ropes.setAttribute('d', `M${b.x - 54} ${top}L${b.x - 54 + sway} ${y}M${b.x + 54} ${top}L${b.x + 54 + sway} ${y}`)
    const c = this.show.coming(this.rider), near = c && !this.flying && !this.lit ? c.near : 0
    const at = { x: b.x + sway + this.fly.x, y: y - 6 + this.fly.y }, { n } = this.dash, { turn } = this.m, lean = LEAN * n
    if (this.prey) {
      // It hovers beside what it wants, outwards, so that nobody is hidden: from the beak to its feet.
      const p = this.prey(), a = (lean * Math.PI) / 180, k = BEAK.x * turn
      at.x += (p.x - k * Math.cos(a) + BEAK.y * Math.sin(a) - at.x) * n; at.y += (p.y - k * Math.sin(a) - BEAK.y * Math.cos(a) - at.y) * n
    }
    this.sprite.at(at.x, at.y); this.sprite.rot = this.fly.rot + lean
    if (!this.flying && !this.lit) this.face(near > 0.2 ? 'eager' : 'sly')
    this.m.tilt += ((near ? 7 + near * 10 : 5) * (this.rider.puppet.p.lx < 0 ? -1 : 1) - this.m.tilt) * Math.min(1, dt * 8)
    const q = (s: string, v: string) => this.sprite.$(s)?.setAttribute('transform', v), flap = this.flying ? Math.sin(t * 34) * 26 : 0, w = this.m.wings * 62 + near * 16
    q('.tilt', `rotate(${(this.flying ? 0 : this.m.tilt).toFixed(1)})`)
    q('.wingL', `translate(-32 -60) rotate(${(w + flap).toFixed(1)})`); q('.wingR', `translate(32 -60) rotate(${(-w - flap - turn * 60).toFixed(1)})`)
    q('.face', `translate(${(turn * 9).toFixed(1)} ${(turn * 2).toFixed(1)})`)
    q('.beak', `translate(${(turn * BEAK.x).toFixed(1)} ${(BEAK.y + this.m.beak * -3).toFixed(1)}) rotate(${(turn * -60).toFixed(1)})`); q('.lower', `translate(0 ${(this.m.beak * 14).toFixed(1)})`)
    this.sprite.$('.tongue')?.setAttribute('d', `M0 6V${(6 + this.m.tongue * 34).toFixed(1)}`)
  }
  /** It dives for the lolly. `hidden`: Dursun is down in his bucket, and the beak snaps on air. */
  async dive(hidden: boolean): Promise<void> {
    if (this.flying || this.gone) return
    this.flying = true
    const { g } = this
    g.sfx('marti', { vol: 0.8 }); this.face('eager')
    void g.tween(this.m, { wings: 1, beak: 1, turn: 1 }, { d: 0.12 })
    // Either at the lolly, or at the place above his head where there was one a moment ago.
    const { rider } = this
    this.prey = hidden ? () => ({ x: rider.unit.x - 62, y: rider.unit.y - 118 }) : () => { const p = rider.spot(rider.puppet.lollyPoint); return { x: p.x - 38, y: p.y - 34 } }
    await g.tween(this.dash, { n: 1 }, { d: 0.26, ease: 'in' })
    if (hidden) {
      for (const pitch of [1, 1.15]) { this.m.beak = 1; await g.tween(this.m, { beak: 0 }, { d: 0.07 }); g.sfx('knock', { pitch }); await g.wait(0.08) }
      this.face('baffled'); void g.tween(this.m, { turn: 0 }, { d: 0.15 })
      await g.wait(0.3)
      this.light({ x: this.sprite.x, y: this.sprite.y - 60 })
    } else {
      for (let i = 0; i < 2; i++) { this.m.tongue = 0; await g.tween(this.m, { tongue: 1 }, { d: 0.1 }); g.sfx('hup', { pitch: 1.3 }); await g.tween(this.m, { tongue: 0 }, { d: 0.12 }) }
      this.face('happy'); this.rider.puppet.lolly(true)
      this.show.talk.say(L.dursun.lick)
      this.show.mess()
      g.after(2.6, () => { this.rider.puppet.lolly(false) })
    }
    void g.tween(this.m, { wings: 0, beak: 0, turn: 0 }, { d: 0.3, delay: 0.3 })
    await g.tween(this.dash, { n: 0 }, { d: 0.5, ease: 'inOut' })
    this.prey = null
    this.flying = false
  }
  /** Lit: it cannot understand where the lolly went. Looks below its own wing and leaves. */
  async giveUp(): Promise<void> {
    await this.g.until(() => !this.flying)
    this.flying = true; this.gone = true
    const { g } = this
    this.face('baffled')
    const wing = { l: 0 }, lift = g.tick(() => this.sprite.$('.wingL')?.setAttribute('transform', `translate(-32 -60) rotate(${wing.l.toFixed(1)})`))
    await g.tween(wing, { l: 104 }, { d: 0.25, ease: 'back' })
    void g.tween(this.fly, { rot: -16 }, { d: 0.2 }); g.sfx('hmm', { pitch: 1.4 })
    await g.wait(0.6)
    void g.tween(this.fly, { rot: 0 }, { d: 0.2 }); await g.tween(wing, { l: 0 }, { d: 0.15 })
    lift()
    g.sfx('marti', { pitch: 0.85 }); void g.tween(this.m, { wings: 1 }, { d: 0.15 })
    g.sfx('whoosh')
    await g.tween(this.fly, { x: g.pos(260, 200), y: this.g.view.y - 320, rot: 14 }, { d: 0.8, ease: 'in' })
  }
  leave(): void {
    void this.g.tween(this.off, { y: -460 }, { d: 0.45, ease: 'inBack' }).then(() => { this.sprite.remove(); this.swing.remove(); this.ropes.remove() })
  }
}

/** Tea glasses on a tray, with a big lump of sugar beside each. Minik carries it on his head, sometimes unseen. */
export class Tray extends Goal {
  private readonly root: SVGGElement
  private readonly cups: { x: number; fill: SVGElement; shine: SVGElement; glass: SVGGElement; sugar: SVGGElement; k: number; full: { n: number }; pos: { x: number; y: number; a: number; rot: number } }[] = []
  readonly hop = { y: 0, rot: 0 }
  private spilled = false
  private jig = 0

  constructor(show: Show, rider: Rider, need: number) {
    super(show, 'tray', rider, need)
    this.root = el('g', {}, rider.puppet.hat)
    const xs = need === 1 ? [0] : [-56, 0, 56], k = need === 1 ? 1.35 : 1.02, half = need === 1 ? 56 : 90
    for (const x of xs) {
      const glass = el('g', {}, this.root)
      setMarkup(glass, teaGlass())
      const sugar = el('g', {}, this.root)
      setMarkup(sugar, sugarArt(need === 1 ? 16 : 13))
      this.cups.push({ x, k, glass, sugar, fill: glass.querySelector('.fill')!, shine: glass.querySelector('.shine')!, full: { n: 1 }, pos: { x: 21 * k, y: -20, a: 1, rot: 0 } })
    }
    const tray = el('g', {}, this.root)
    setMarkup(tray, trayArt(half, xs))
    this.root.insertBefore(tray, this.root.firstChild)
    this.tick(0)
  }
  protected lamps() { return this.root.querySelectorAll('.bulb') }
  tick(dt: number): void {
    this.jig = Math.max(0, this.jig - dt)
    const t = this.g.clock.now, near = this.show.coming(this.rider)?.near ?? 0, rattle = this.jig * Math.sin(t * 50) * 9 + near * Math.sin(t * 44) * 1.6
    this.root.setAttribute('transform', `translate(0 ${(-8 + this.hop.y).toFixed(1)}) rotate(${(this.hop.rot + rattle * 0.5).toFixed(2)})`)
    for (const c of this.cups) {
      c.glass.setAttribute('transform', `translate(${(c.x - 9 * c.k).toFixed(1)} -4) scale(${c.k}) rotate(${(rattle * 0.8).toFixed(1)})`)
      c.fill.setAttribute('transform', `translate(0 -6) scale(1 ${Math.max(0.001, c.full.n).toFixed(3)}) translate(0 6)`)
      c.sugar.setAttribute('transform', `translate(${(c.x - 9 * c.k + c.pos.x).toFixed(1)} ${(c.pos.y - Math.abs(rattle)).toFixed(1)}) rotate(${c.pos.rot.toFixed(0)})`)
      c.sugar.setAttribute('opacity', String(c.pos.a))
    }
  }
  private stage(x: number, y: number): Pt { const h = this.rider.crown; return { x: h.x + x * this.show.l.size, y: h.y + (y - 8) * this.show.l.size } }
  tinkle(): void { this.jig = 0.5; for (const [i, n] of [88, 91, 93].entries()) this.g.note('bell', n, { vol: 0.16, dur: 0.4, delay: i * 0.05 }) }
  /** Cup! One lump of sugar hops into its glass, and the tea lights up. */
  async sweeten(): Promise<void> {
    const c = this.cups[this.done]
    if (!c || this.lit || this.spilled) { this.tinkle(); return }
    const { g } = this
    g.sfx('pop', { pitch: 1.2 })
    void g.tween(c.pos, { rot: 200 }, { d: 0.55, ease: 'linear' }); void g.tween(c.pos, { x: 0 }, { d: 0.5, ease: 'linear' })
    await g.tween(c.pos, { y: -112 }, { d: 0.26, ease: 'out' })
    await g.tween(c.pos, { y: -38 * c.k }, { d: 0.24, ease: 'in' })
    c.pos.a = 0
    g.sfx('drip', { pitch: 0.7 }); g.sfx('splash', { pitch: 1.5, vol: 0.5 }); this.jig = 0.25
    const p = this.stage(c.x - 9, -54 * c.k)
    g.burst(p.x, p.y, { n: 9, shape: 'drop', colors: [K.tea, '#FFB25C'], power: 260, size: 13, angle: -90, spread: 90 })
    c.fill.setAttribute('fill', K.tea); c.shine.setAttribute('opacity', '.6')
    this.light(this.stage(c.x, -30))
  }
  /** The tray jumps, and everybody gets a mouthful. */
  async spill(height: number): Promise<void> {
    const { g, show } = this
    if (this.spilled) return
    this.spilled = true
    g.sfx('splash'); this.tinkle(); show.mess()
    void g.tween(this.hop, { rot: 14 }, { d: 0.2 }).then(() => g.tween(this.hop, { rot: 0 }, { d: 0.5, ease: 'back' }))
    void g.tween(this.hop, { y: -height }, { d: 0.32 }).then(() => g.tween(this.hop, { y: 0 }, { d: 0.34, ease: 'in' })).then(() => { g.sfx('snap', { pitch: 0.7 }); this.jig = 0.5 })
    for (const c of this.cups) void g.tween(c.full, { n: 0 }, { d: 0.2, delay: 0.1 })
    await g.wait(0.16)
    const from = this.stage(0, -50)
    for (const r of show.riders) {
      const to = r.spot(r.puppet.mouth)
      for (let i = 0; i < 4; i++) {
        const d = g.add(`<path d="M0 -14C8 -4 11 2 11 8A11 11 0 0 1 -11 8C-11 2 -8 -4 0 -14Z" fill="${i % 2 ? K.tea : '#E0702E'}"/>`, { parent: show.above, inert: true, x: from.x + (i - 1.5) * 26, y: from.y, scale: 0.9 + (i % 3) * 0.25 })
        void d.leap(to.x, to.y, { d: 0.42 + i * 0.06, height: 130 }).then(() => d.remove())
      }
      g.after(0.5, () => { g.sfx('hup', { pitch: 0.8 + r.seat * 0.2 }); if (!r.airborne) { r.busy = true; r.puppet.take('hang', 'yum'); void r.unit.squash(0.1); g.after(0.8, () => { if (!r.airborne) r.busy = false }) } })
    }
    await g.wait(1.15)
    g.sfx('bubble', { pitch: 1.4 })
    for (const c of this.cups) void g.tween(c.full, { n: 1 }, { d: 0.5, ease: 'inOut' })
    await g.wait(0.5)
    this.spilled = false
  }
  /** The last glass is emptied in one go. */
  drain(): void { for (const c of this.cups) { void this.g.tween(c.full, { n: 0 }, { d: 0.5, ease: 'in' }); c.shine.setAttribute('opacity', '0') } }
  leave(): void { void this.g.tween(this.hop, { y: -700, rot: 50 }, { d: 0.6, ease: 'in' }).then(() => this.root.remove()) }
}
