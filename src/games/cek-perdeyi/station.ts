import { el, mix, setMarkup, type Game, type Move, type Pt, type Sprite } from '../../kit'
import { BAGS, FULL, LADY, PITCH, RAIL, STOP_Y, platformY, windowFrame } from './geometry'
import { ALL, BLUE, NAVY, RED, YELLOW, glowOf, lightOf, type Mask } from './light'
import { L } from './lines'
import { MIXES, halfOf, isWrong, nextFix, stopAfter, type Half, type Plan, type Stop, type Stops } from './logic'
import type { Tune } from './music'
import { flagPose, mubeccel } from './props'
import { luggage, nightSky, platform, wagon } from './scenery'
import * as sound from './sounds'
import { PRIO, type Speech } from './speech'
import { TrainWindow, type Blind } from './window'

/** How a window was left. The bridge shows it again. */
export interface Left { plan: Plan; stops: Stops; climber: Mask }

const ROOM_LINE: Record<Mask, string> = {
  [RED]: L.tipi.lava, [YELLOW]: L.tipi.hive, [BLUE]: L.tipi.sea, [RED | YELLOW]: L.tipi.desert, [YELLOW | BLUE]: L.tipi.jungle, [RED | BLUE]: L.tipi.disco, [ALL]: L.tipi.dark,
}
const MIX_LINE: Record<Mask, string> = { [RED | YELLOW]: L.tipi.madeOrange, [YELLOW | BLUE]: L.tipi.madeGreen, [RED | BLUE]: L.tipi.madePurple, [ALL]: L.tipi.madeDark }
const WISH_LINE: Record<Mask, string> = {
  [RED]: L.tipi.red, [YELLOW]: L.tipi.yellow, [BLUE]: L.tipi.blue, [RED | YELLOW]: L.tipi.orange, [YELLOW | BLUE]: L.tipi.green, [RED | BLUE]: L.tipi.purple,
}
const HELLO = { nuri: L.nuri.hello, mujgan: L.mujgan.hello, fikret: L.fikret.hello, lale: L.lale.hello, jale: L.lale.hello }

interface Touch {
  start: Pt; local: Pt; mode: 'wait' | 'blind' | 'train' | 'done'
  blind: Blind | null; onTassel: boolean
  /** Where the train stood when it was taken hold of. */
  base: number
  from: Stop; fromPos: number; want: number; down: boolean; turnAt: number
  /** Recent positions, for the speed at the moment of letting go. */
  trail: { t: number; y: number }[]
}
const DRAG = 30, PUSH = 180, PEEK = 200
/** How strongly the light of the window lies on the platform. */
const POOL = 0.68

/** The night train at the station: four windows, one after the other, and the conductor. */
export class Station {
  win!: TrainWindow
  readonly left: Left[] = []
  /** Wishes granted without help. */
  unaided = 0
  private world: SVGGElement
  private strip: SVGGElement; private wins: SVGGElement
  private washes: SVGRectElement[]
  private halo: SVGGElement; private pool: SVGPathElement
  private floor: Sprite; private lady: Sprite; private bags: Sprite
  private flag = { up: 0 }
  private off = { x: 0 }
  private coming: { win: TrainWindow; side: number } | null = null
  private touch: Touch | null = null
  private moving = false
  private step = 1; private index = 0
  private plans: Plan[] = []
  // This window's story so far
  private moves = 0; private wrong = 0; private aided = false; private granted = false; private flagUp = false; private paid = false
  private lastHalf: Half | null = null
  /** Seconds since anything happened, and whether the shelf has leaned in that time. */
  private idle = 0; private leaned = false
  /** After a wrong light the shelf leans, from this moment on, as soon as the hands are quiet. A busy child needs it most. */
  private leanAt = Infinity
  private wishSaid = 0; private pushHints = 0
  private right = 0
  private seen = new Set<Mask>()
  private dreamt = false
  private shine = glowOf(0)
  private done: (() => void) | null = null
  private offs: (() => void)[] = []

  constructor(private g: Game, private speech: Speech, private tune: Tune) {
    g.background(nightSky)
    this.world = el('g', {}, g.layers.main)
    setMarkup(this.world, `<g class="strip">${wagon()}<rect class="wash" fill="#fff" opacity="0" x="-2400" y="-90" width="5400" height="606"/><g class="halo"><rect x="-46" y="-36" width="692" height="544" rx="54" opacity=".22"/></g><g class="wins"></g></g>`)
    this.strip = this.world.querySelector('.strip')!; this.wins = this.world.querySelector('.wins')!; this.halo = this.world.querySelector('.halo')!
    this.floor = g.add('', { parent: this.world, inert: true })
    const lights = el('g', {}, this.world)
    this.pool = el('path', {}, lights)
    this.washes = [this.strip.querySelector('.wash')!, el('rect', { opacity: 0 }, lights)]
    this.bags = g.add(luggage(), { parent: this.world, inert: true })
    this.lady = g.add(mubeccel(), { parent: this.world, inert: true }).idle('breathe', 0.7, 3)
    this.offs.push(g.onLayout(() => this.layout()), g.tick((dt, now) => this.tick(dt, now)))
    const s = g.surface({ down: p => this.down(p), move: p => this.move(p), up: (_, cancelled) => this.up(cancelled) })
    this.offs.push(s.off)
  }
  /** The station falls away while the camera pulls back from the last window. */
  fadeInto(bridge: { open: (offset: number) => Promise<void> }): void {
    this.world.parentNode!.appendChild(this.world)
    this.world.setAttribute('pointer-events', 'none')
    const p = { a: 1 }
    void bridge.open(this.off.x)
    this.moving = true
    void this.g.tween(p, { a: 0 }, { d: 0.45, delay: 0.05, onUpdate: () => this.world.setAttribute('opacity', p.a.toFixed(3)) }).then(() => this.dispose())
  }
  private dispose(): void { for (const f of this.offs) f(); this.coming?.win.remove(); this.win.remove(); this.world.remove() }

  // ---------------------------------------------------------------- the four windows

  async play(plans: Plan[], step: number, first: boolean): Promise<void> {
    this.plans = plans; this.step = step
    this.win = this.board(plans[0], 0)
    this.win.light(1)
    for (let i = 0; i < plans.length; i++) {
      this.index = i
      this.g.progress(i, plans.length + 1)
      this.arrive(first && i === 0)
      await new Promise<void>(res => { this.done = res })
      this.left.push({ plan: plans[i], stops: [...this.win.stops], climber: this.win.climber(this.lastHalf) })
      this.speech.drop()
      if (i < plans.length - 1) await this.roll()
    }
  }
  private board(plan: Plan, slot: number): TrainWindow {
    const w: TrainWindow = new TrainWindow(this.g, this.wins, plan, p => this.toStage(p, w))
    w.el.setAttribute('transform', `translate(${slot * PITCH} 0)`); w.el.setAttribute('data-slot', String(slot))
    w.light(0)
    return w
  }
  private get plan(): Plan { return this.plans[this.index] }

  private arrive(veryFirst: boolean): void {
    const { g, win, plan } = this
    this.moves = this.wrong = 0; this.aided = this.granted = this.flagUp = this.paid = false; this.lastHalf = null
    this.wishSaid = 0; this.pushHints = 0; this.right = 0; this.leanAt = Infinity; this.stir()
    win.onSettle = (b, from, to) => this.settled(b, from, to)
    this.sing()
    const [w] = plan.wishes, L0 = L.tipi, here = () => this.win === win && !this.granted
    if (this.step === 1 && this.index === 0) {
      // Learn the pull first; what it is good for comes with the first room.
      void g.instruct(L0.pull, { silent: true })
      g.after(1, () => {
        // Whoever has asked Tipi meanwhile has heard it, and sees the hand.
        if (this.moves || this.holding || this.aided) return
        const b = win.blind(plan.blinds.includes(1) ? 1 : plan.blinds[0]), dip = { v: 0 }, set = () => { if (b.state === 'rest') b.pull = dip.v }
        sound.zip(g, b.i)
        void g.tween(dip, { v: 46 }, { d: 0.22, onUpdate: set }).then(() => g.tween(dip, { v: 0 }, { d: 0.5, ease: 'elastic', onUpdate: set }))
        this.speech.say(L0.pull, PRIO.task)
        // A thumb that came down with the first look at the train may still be lying there: then the hand comes a little later.
        if (veryFirst) g.after(0.5, async () => { await g.until(() => !g.input.busy); if (this.win === win && !this.moves && !this.aided) void g.showHint() })
      })
      return
    }
    const line = w ? this.wishLine() : L0.free
    // Whoever asks in a window without a wish sees a blind go down half-way, so that is what Tipi says.
    void g.instruct(w ? line : L0.half, { silent: true })
    this.wishSaid = 1
    g.after(0.4, () => { if (here() && !this.aided) this.speech.say(line, PRIO.wish) })
    const how = !w ? L0.half : this.step === 1 && this.index === 1 ? L0.tassel : this.step === 2 && plan.who === 'twins' ? L0.halfAndFull : null
    if (how) g.after(0.5, () => { if (here() && !this.moves && !this.aided) this.speech.say(how, PRIO.task, () => here() && !this.moves) })
  }

  /** The halves that look different when a blind goes from one stop to another. */
  private changed(from: Stop, to: Stop): Half[] {
    return this.plan.rail ? ([(from >= 1) !== (to >= 1) && 'up', (from === 2) !== (to === 2) && 'down'] as const).filter(h => h !== false) : ['down']
  }
  private settled(b: Blind, from: Stop, to: Stop): void {
    const { win, plan, speech } = this, was: Stops = [...win.stops]
    was[b.i] = from
    this.moves++; this.right = 0; this.stir()
    const changed = this.changed(from, to)
    this.lastHalf = changed[changed.length - 1] ?? this.lastHalf
    this.sing()
    for (const p of win.weigh()) { void p.el.hop(this.granted ? 62 : 34); this.g.sfx('chirp', { pitch: 1.1 }) }
    win.poke(0.1)
    const lights = win.lights
    if (lights.every(m => !m)) {
      win.puzzled()
      if (!this.dreamt && speech.say(L.tipi.dream, PRIO.room)) this.dreamt = true
    } else {
      void win.party(changed)
      if (lights.includes(ALL)) sound.lampOff(this.g)
    }
    const solved = !!plan.target && !nextFix(win.stops, plan.target, plan.blinds)
    if (!solved) {
      const fresh = changed.map(h => win.lightOfHalf(h)).find(m => MIX_LINE[m] && !this.seen.has(m)), m = changed.map(h => win.lightOfHalf(h)).find(Boolean)
      if (this.step === 1 && this.index === 0 && this.moves === 1) this.tellWish()
      else if (fresh) { this.seen.add(fresh); speech.say(MIX_LINE[fresh], PRIO.success) }
      else if (m) speech.say(ROOM_LINE[m], PRIO.room)
    }
    if (plan.target) {
      if (!this.granted && isWrong(plan.target, b.i, from, to) && ++this.wrong === (this.step === 1 ? 1 : 2)) this.leanAt = this.g.clock.now + 1.7
      if (this.moves >= 8) this.raiseFlag()
    } else {
      this.raiseFlag()
      if (!this.paid && lights[0] !== lights[1]) { this.paid = true; speech.say(L.tipi.twoRooms, PRIO.success); this.celebrate(lights[0] || lights[1]) }
    }
  }
  private tellWish(): void {
    const line = WISH_LINE[this.plan.wishes[0].light]
    void this.g.instruct(line, { silent: true })
    this.wishSaid = 1
    this.speech.say(line, PRIO.wish)
  }
  private grant(): void {
    const { g, win, plan } = this, light = plan.wishes[0].light
    this.granted = true; this.leanAt = Infinity; win.keepWishes()
    if (!this.aided && !(this.step === 1 && this.index === 0)) this.unaided++
    const made = plan.wishes.map(w => w.light).find(m => MIXES.includes(m) && !this.seen.has(m))
    if (made) this.seen.add(made)
    this.speech.say(made ? MIX_LINE[made] : plan.wishes.length > 1 && this.step > 1 && g.rnd.chance(0.5) ? L.tipi.twoRooms : L.tipi.thatsIt, PRIO.success)
    // Double size, but not in front of the guest.
    const big = win.props.length > 1 ? 1.45 : 1.75
    for (const p of win.props) void p.el.to({ scale: big, x: p.at.x - 46, y: p.at.y + 24 }, { d: 0.28, ease: 'back' }).then(() => p.el.to({ scale: 1, x: p.at.x, y: p.at.y }, { d: 0.5, delay: 0.5, ease: 'back' }))
    this.celebrate(light)
    g.after(1.5, () => { if (this.win === win) this.raiseFlag() })
  }
  /** The light of the room washes over the whole station. */
  private celebrate(light: Mask): void {
    const { g } = this, c = lightOf(light)
    sound.brassChord(g); g.hit()
    for (const [i, r] of this.washes.entries()) {
      const p = { v: 0 }, set = () => r.setAttribute('opacity', p.v.toFixed(3))
      r.setAttribute('fill', c)
      void g.tween(p, { v: i ? 0.62 : 0.5 }, { d: 0.35, onUpdate: set }).then(() => g.tween(p, { v: 0 }, { d: 0.75, delay: 0.4, ease: 'inOut', onUpdate: set }))
    }
    const p = this.toStage({ x: 300, y: 230 })
    g.burst(p.x, p.y, { n: 26, colors: [c, mix(c, '#ffffff', 0.5), '#FFF1CF'], shape: ['star', 'paper'], power: 760, size: 22 })
    void this.lady.hop(26)
    this.ladyMood('joy', 1.6)
  }
  private ladyMood(mood: 'joy' | 'wow' | 'smile', back = 0): void {
    this.lady.draw(mubeccel(false, mood)); this.poseFlag()
    if (back) this.g.after(back, () => { if (!this.lady.removed) { this.lady.draw(mubeccel()); this.poseFlag() } })
  }
  /** The window may be left now. Nothing glows and nobody calls: she just stands there with her flag. Once the child has pushed, it is too late for that. */
  private raiseFlag(): void {
    if (this.flagUp || !this.done) return
    this.flagUp = true; this.stir()
    const { g } = this
    // From now on the hand shows the push, so Tipi must not ask for a light any more.
    void g.instruct(L.tipi.push, { silent: true })
    g.sfx('duduk', { vol: 0.7 }); this.lady.calm()
    void g.tween(this.flag, { up: 1 }, { d: 0.45, ease: 'back', onUpdate: () => this.poseFlag() })
  }
  private poseFlag(): void {
    const f = flagPose(this.flag.up)
    this.lady.$('.arm-flag')?.setAttribute('transform', f.arm); this.lady.$('.stick')?.setAttribute('transform', f.stick); this.lady.$('.cloth')?.setAttribute('transform', f.cloth)
  }
  private sing(): void { this.tune.lights = this.win.lights; this.tune.turns = this.plan.rail }

  // ---------------------------------------------------------------- moving on

  /** The next window waits on whichever side the train is pushed away from. */
  private mount(side: number): void {
    if (this.coming?.side === side) return
    const plan = this.plans[this.index + 1]
    if (!plan) return
    if (this.coming) { this.coming.side = side; this.coming.win.el.setAttribute('transform', `translate(${side * PITCH} 0)`); this.coming.win.el.setAttribute('data-slot', String(side)) } else this.coming = { win: this.board(plan, side), side }
  }
  private shift(x: number): void {
    this.off.x = x
    if (this.coming) this.coming.win.light(Math.min(1, Math.max(0, (Math.abs(x) - 40) / 170)))
    this.place()
  }
  private async roll(): Promise<void> {
    const { g } = this, s = windowFrame(g).s, dir = Math.sign(this.off.x) || -1, old = this.win
    this.moving = true
    this.mount(-dir)
    void g.tween(this.flag, { up: 0 }, { d: 0.4, onUpdate: () => this.poseFlag() })
    this.lady.idle('breathe', 0.7, 3)
    this.tune.rolling = true
    sound.wheels(g); g.after(0.6, () => sound.wheels(g)); g.after(1.1, () => sound.wheels(g, 0.15))
    old.poke(0.16)
    const p = { x: this.off.x / s }
    await g.tween(p, { x: dir * PITCH }, { d: 1.4, ease: 'inOut', onUpdate: () => {
      this.shift(p.x * windowFrame(g).s)
      old.light(Math.min(1, Math.max(0, (PITCH - Math.abs(p.x)) / 160)))
    } })
    this.tune.rolling = false
    this.win = this.coming!.win; this.coming = null
    this.win.el.setAttribute('transform', 'translate(0 0)'); this.win.el.setAttribute('data-slot', '0')
    this.win.light(1); this.win.poke(0.14)
    old.remove()
    this.shift(0)
    g.sfx('creak', { pitch: 0.8 })
    this.moving = false
  }
  private springBack(): void {
    const { g } = this, p = { x: this.off.x }
    void g.tween(p, { x: 0 }, { d: 0.5, ease: 'back', onUpdate: () => { if (this.touch?.mode !== 'train' && !this.moving) this.shift(p.x) } })
  }

  // ---------------------------------------------------------------- touch

  private toStage(p: Pt, w: TrainWindow = this.win): Pt { const f = windowFrame(this.g); return { x: f.x + this.off.x + (p.x + Number(w?.el.getAttribute('data-slot') ?? 0) * PITCH) * f.s, y: f.y + p.y * f.s } }
  private toLocal(p: Pt): Pt { const f = windowFrame(this.g); return { x: (p.x - f.x - this.off.x) / f.s, y: (p.y - f.y) / f.s } }
  /** Is a finger on somebody who stands on the platform? */
  private on(p: Pt, [x, y, s]: [number, number, number], w: number, h: number): boolean { return Math.abs(p.x - x) < (w / 2) * s && p.y > y - h * s && p.y < y + 20 }

  /** Is something really in the hand, a blind or the train? A finger that only lies on the glass holds nothing up: nobody and nothing may wait for it. */
  private get holding(): boolean { const m = this.touch?.mode; return m === 'blind' || m === 'train' }
  /** A blind that was only touched goes on to where it was going. */
  private letBe(t: Touch): void { if (t.blind) { this.win.release(t.blind, t.blind.goal); t.blind = null } }

  private down(p: Pt): void {
    const { g, win } = this
    this.stir()
    if (this.moving) { g.sfx('lokomotif', { pitch: 1.2, vol: 0.5 }); g.fx.ring(p.x, p.y, 50, NAVY.stripe); return }
    const local = this.toLocal(p)
    const t: Touch = (this.touch = { start: p, local, mode: 'wait', blind: null, onTassel: false, base: 0, from: 0, fromPos: 0, want: 0, down: true, turnAt: 0, trail: [] })
    if (win.hit(local).on !== 'tassel') {
      if (this.on(p, LADY(g), 190, 300)) return this.whistle()
      if (this.on(p, BAGS(g), 170, 150)) return this.knock()
    }
    const h = win.hit(local)
    win.gaze = local
    if (h.on === 'tassel') {
      // The tassel is in the hand at once; whether this is a tap or a pull shows later.
      const b = win.blind(h.blind)
      t.onTassel = true; this.hold(t, b)
      g.sfx('grab', { pitch: 0.9 + b.i * 0.15 }); b.bounce += 260
    } else if (h.on === 'prop') { void h.prop.el.squash(0.2); g.sfx('tap') }
    else if (h.on === 'doll' || h.on === 'guest') { win.poke(0.1); g.sfx('tap', { pitch: 0.8 }) }
    else if (h.on === 'wall') { sound.wallKnock(g); g.fx.ring(p.x, p.y, 40, NAVY.stripe, 0.35) }
    else if (h.on === 'cloth') { g.sfx('drop', { pitch: 0.7, vol: 0.5 }); g.fx.ring(p.x, p.y, 56, '#ffffff', 0.45) }
    else { sound.glassTap(g); g.fx.ring(p.x, p.y, 46, '#ffffff', 0.4) }
  }
  private hold(t: Touch, b: Blind): void {
    t.blind = b; t.from = b.stop; t.fromPos = t.want = t.turnAt = b.pos
    this.win.grab(b)
  }
  private move(p: Pt): void {
    const t = this.touch, { g, win } = this
    if (!t) return
    const dx = p.x - t.start.x, dy = p.y - t.start.y, s = windowFrame(g).s
    win.gaze = this.toLocal(p)
    if (t.mode === 'wait') {
      if (Math.abs(dx) >= DRAG && Math.abs(dx) > 1.5 * Math.abs(dy)) {
        this.letBe(t)
        t.mode = 'train'; t.base = this.off.x
        g.clock.stop(this.off)
        g.sfx('creak', { pitch: this.flagUp ? 1 : 0.6 })
      } else if (Math.abs(dy) >= DRAG) {
        const b = t.blind ?? win.blindFor(t.local)
        if (!b) { t.mode = 'done'; return }
        if (!t.blind) { this.hold(t, b); g.sfx('grab', { pitch: 0.9 + b.i * 0.15 }) }
        t.mode = 'blind'
      }
    }
    if (t.mode === 'train') {
      const to = this.flagUp ? t.base + dx : 60 * (1 - Math.exp(-Math.abs(dx) / 90)) * Math.sign(dx)
      if (this.flagUp) this.mount(to > 0 ? -1 : 1)
      this.shift(to)
      return
    }
    if (!t.blind) return
    const want = t.fromPos + dy / s
    // Which way it goes counts from the last turning point, so a trembling finger changes nothing.
    if (t.down ? want < t.turnAt - 8 : want > t.turnAt + 8) { t.down = !t.down; t.turnAt = want } else t.turnAt = t.down ? Math.max(t.turnAt, want) : Math.min(t.turnAt, want)
    if (this.plan.rail && t.from !== 1 && (t.want < RAIL) !== (want < RAIL)) sound.railClick(g)
    t.want = want
    t.trail.push({ t: g.clock.now, y: want })
    if (want > FULL + 12 && t.trail.length % 4 === 1) sound.stretch(g, Math.min(1, (want - FULL) / 100))
  }
  private up(cancelled = false): void {
    const t = this.touch, { g, win } = this
    this.touch = null; win.gaze = null; this.stir()
    if (!t || t.mode === 'done') return
    if (t.mode === 'train') {
      if (this.flagUp && Math.abs(this.off.x) >= PUSH) { this.finishWindow(); return }
      g.sfx('boing', { pitch: this.flagUp ? 0.7 : 1, vol: 0.5 }); win.poke(0.12)
      this.springBack()
      return
    }
    if (t.mode === 'blind' && t.blind) return this.letGo(t, t.blind)
    // A resting thumb that gives way to the playing finger has not tapped anything.
    if (cancelled) this.letBe(t); else this.tapped(t)
  }
  private letGo(t: Touch, b: Blind): void {
    const { g, win } = this, now = g.clock.now, near = t.trail.filter(p => now - p.t < 0.07), dy = t.want - t.fromPos
    const speed = near.length > 1 ? (near[near.length - 1].y - near[0].y) / Math.max(0.016, now - near[0].t) : 0
    const over = t.from === 2 && dy >= DRAG
    if (over && (!t.onTassel || now - b.landedAt < 1)) {
      // Down is down. The tassels that are still up say: we are not!
      win.release(b, 2); win.jiggle(o => o.stop === 0)
      return
    }
    win.release(b, stopAfter({ rail: this.plan.rail, from: t.from, pos: t.want, railAt: RAIL, down: t.down, speed, tugged: over }))
  }
  private tapped(t: Touch): void {
    const { g, win } = this
    if (t.blind) {
      const b = t.blind, next: Stop = t.from === 2 ? 0 : t.from === 1 || !this.plan.rail ? 2 : 1
      win.release(b, next)
      return
    }
    const h = win.hit(t.local)
    if (h.on === 'prop') {
      void h.prop.el.hop(46); g.sfx('boing', { pitch: 1.5, vol: 0.6 })
      const w = h.prop.wish
      this.speech.say(this.granted ? L.tipi.thatsIt : this.wishLine(w.light), this.granted ? PRIO.room : PRIO.wish)
    } else if (h.on === 'doll' || h.on === 'guest') {
      const who = win.who[h.on === 'doll' && win.who[1] && h.half === 'down' ? 1 : 0]
      void win.trick(win.present())
      win.jiggle(() => true, 110)
      if (h.on === 'doll' && !this.speech.talking && win.greet()) this.speech.say(HELLO[who], PRIO.chat)
    } else if (h.on === 'glass' || h.on === 'cloth') {
      const b = win.blindFor(t.local)
      win.jiggle(o => o === b)
      if (h.on === 'cloth') { const c = win.blind(h.blind); c.bounce += 200; c.swing += 90 }
    } else if (h.on === 'tassel') win.jiggle(o => o.i === h.blind) // a thumb that had rested there, see `tick`
  }
  private whistle(): void {
    const { g } = this
    g.sfx('duduk'); void this.lady.squash(0.12)
    this.ladyMood('wow', 0.7)
    if (this.flagUp) this.peek()
  }
  /** Knock, knock. Who is in there? */
  private knock(): void {
    const { g, bags } = this, mine = ++this.knocked
    g.sfx('knock'); void bags.hop(20)
    bags.draw(luggage(true)); g.after(0.12, () => g.sfx('giggle', { pitch: 1.5, vol: 0.6 }))
    g.after(1.4, () => { if (mine === this.knocked) bags.draw(luggage()) })
  }
  private knocked = 0
  /** The train gives a little, and shows that there is another window. */
  private peek(): void {
    const { g } = this
    if (this.moving || this.touch?.mode === 'train' || g.clock.isTweening(this.off)) return
    this.mount(1)
    g.sfx('creak', { pitch: 0.7 })
    void g.tween(this.off, { x: -PEEK }, { d: 0.7, ease: 'inOut', onUpdate: () => this.shift(this.off.x) }).then(() => { if (!this.moving && this.touch?.mode !== 'train') void g.tween(this.off, { x: 0 }, { d: 0.7, delay: 0.25, ease: 'inOut', onUpdate: () => this.shift(this.off.x) }) })
  }
  /** The child has pushed. A blind that is still flying belongs to the window that is left behind, not to the next one. */
  private finishWindow(): void {
    const d = this.done
    this.done = null; this.flagUp = false
    for (const b of this.win.blinds) if (b.goal !== b.stop) this.lastHalf = this.changed(b.stop, b.goal).pop() ?? this.lastHalf
    this.win.close()
    d?.()
  }

  // ---------------------------------------------------------------- help

  /** Something about the light is not right: the shelf leans to the tassel that matters, and its hem twitches. */
  private lean(): void {
    const { win, plan } = this, fix = plan.target && nextFix(win.stops, plan.target, plan.blinds)
    if (!fix) return
    const b = win.blind(fix.blind), up = fix.to < b.stop, half = halfOf(win.stops, plan.target!, fix.blind), prop = win.props.find(p => p.wish.half === half) ?? win.props[0]
    this.aided = true
    void win.lean(prop, b); void win.twitch(b, up)
    if (plan.who === 'twins') void win.gesture(half, up)
    this.repeatWish()
  }
  private repeatWish(): void {
    if (this.wishSaid > 2) return
    this.wishSaid++
    this.speech.say(this.wishLine(), PRIO.wish, () => !this.granted)
  }
  /** The wish of this window in words. Where the same words would come again and again, they take turns. */
  private wishLine(light = this.plan.wishes[0].light): string {
    const { rail, who, wishes } = this.plan
    if (!wishes[0].secret) return who === 'twins' ? L.tipi.twins : WISH_LINE[light]
    const lines = (rail ? L.tipi.guests : L.tipi.guest).filter(l => l !== this.asked)
    return (this.asked = this.g.rnd.pick(lines))
  }
  private asked = ''
  /** Tipi was tapped: the kit says the task and shows the hand, which counts as help. `true` if there is no task just now. */
  help(): boolean {
    const { g, win } = this
    this.stir(); this.speech.drop()
    if (this.moving || !this.done) { g.sfx('lokomotif', { pitch: 1.2, vol: 0.5 }); return true }
    if (this.granted) this.raiseFlag()
    // All is right already, it only has not been noticed yet: then that is the answer.
    else if (this.right > 0 && win.calm && !this.holding) { this.grant(); return true }
    else this.aided = true
    return false
  }
  private stir(): void { this.idle = 0; this.leaned = false }

  private watch(dt: number): void {
    const { g, win, plan } = this
    if (this.holding || this.moving || !win.calm) return this.stir()
    if (plan.target && !this.granted) {
      this.right = nextFix(win.stops, plan.target, plan.blinds) ? 0 : this.right + dt
      if (this.right > 0.6) return this.grant()
    }
    if (g.input.busy) return this.stir()
    this.idle += dt
    if (this.idle > 0.7 && g.clock.now > this.leanAt) { this.leanAt = Infinity; this.lean() }
    const easy = this.step <= 2
    if (this.flagUp) {
      // The first time soon, later only when really nothing happens: a trick is worth watching.
      if (this.idle > (this.pushHints || this.index ? 12 : 6)) {
        this.stir(); this.pushHints++
        if (this.pushHints < 3) this.speech.say(L.tipi.push, PRIO.task)
        void g.showHint(); g.after(0.65, () => this.peek())
      }
    } else if (!plan.target) {
      if (this.idle > 7) { this.stir(); void g.showHint() }
    } else if (!this.granted) {
      if (this.idle > (easy ? 7 : 12) && !this.leaned) { this.leaned = true; this.lean() }
      if (this.idle > (easy ? 12 : 24)) { this.stir(); this.aided = true; void g.showHint(); this.repeatWish() }
    }
  }
  nextMove(): Move | null {
    const { win, plan } = this
    if (!win || this.moving || !win.calm || !this.done) return null
    if (this.flagUp) { const [x, y] = this.g.pos([600, 616], [480, 786]); return { drag: [{ x, y }, { x: x - 300, y }] } }
    if (plan.target) {
      const fix = nextFix(win.stops, plan.target, plan.blinds)
      return fix ? this.gestureFor(win.blind(fix.blind), fix.to) : null
    }
    const b = win.blinds.find(b => b.stop === 0)
    return b ? this.gestureFor(b, 1) : null
  }
  private gestureFor(b: Blind, to: Stop): Move {
    const t = this.win.tasselAt(b), a = this.toStage(t)
    if (b.stop === 2 && to === 0) return { tap: a }
    return { drag: [a, this.toStage({ x: t.x, y: t.y + STOP_Y[to] - STOP_Y[b.stop] + (to === 0 ? 20 : to === 2 ? -4 : 0) })] }
  }

  // ---------------------------------------------------------------- picture

  private tick(dt: number, now: number): void {
    const t = this.touch, { win } = this
    if (!win) return
    // A thumb that has come to rest on a tassel does not keep the blind for itself. As soon as it pulls, it has it again.
    if (t?.mode === 'wait' && t.blind && !this.g.input.busy) this.letBe(t)
    if (t?.blind) {
      // Follow the finger closely, but softly; the rail is a little sticky.
      const b = t.blind, near = this.plan.rail && t.from !== 1 && Math.abs(t.want - RAIL) < 15, want = near ? RAIL + (t.want - RAIL) * 0.2 : t.want, cur = b.pos + (b.pos >= FULL ? Math.max(0, t.want - FULL) : 0)
      win.pullTo(b, Math.abs(want - cur) < 1 ? want : cur + (want - cur) * Math.min(1, dt * 28))
    }
    win.update(dt, now); this.coming?.win.update(dt, now)
    this.watch(dt)
    // The light on the platform is the light of the lower half.
    const { w, near } = this.nearest()
    this.shine = mix(this.shine, glowOf(w.lightAt(430)), near ? Math.min(1, dt * 9) : 1)
    this.pool.setAttribute('fill', this.shine); this.halo.setAttribute('fill', this.shine)
  }
  private place(): void {
    const f = windowFrame(this.g)
    this.strip.setAttribute('transform', `translate(${(f.x + this.off.x).toFixed(1)} ${f.y}) scale(${f.s})`)
    // The glow around the window fades out with the old one and comes in with the next.
    const { x, near, slot } = this.nearest()
    this.halo.setAttribute('opacity', near.toFixed(2)); this.halo.setAttribute('transform', `translate(${slot * PITCH} 0)`)
    this.pool.setAttribute('opacity', (POOL * near).toFixed(3)); this.pool.setAttribute('transform', `translate(${x.toFixed(1)} 0)`)
  }
  /** The window closest to its place, how far off it is, and how near that is (1 = in place). */
  private nearest(): { w: TrainWindow; x: number; near: number; slot: number } {
    const { coming, off } = this, pitch = PITCH * windowFrame(this.g).s, next = !!coming && Math.abs(off.x) > pitch / 2
    const slot = next ? coming.side : 0, x = off.x + slot * pitch
    return { w: next ? coming.win : this.win, x, near: Math.max(0, 1 - Math.abs(x) / 300), slot }
  }
  private layout(): void {
    const { g } = this, f = windowFrame(g), y = platformY(g), v = g.view, bottom = v.y + v.h + 20, wide = g.pos(70, 40)
    this.floor.draw(platform(g))
    this.pool.setAttribute('d', `M${f.x + 30} ${y + 8}H${f.x + 570 * f.s}L${f.x + 600 * f.s + wide} ${bottom}H${f.x - wide}Z`)
    const w = this.washes[1]
    for (const [k, n] of Object.entries({ x: v.x - 20, y: y - 6, width: v.w + 40, height: bottom - y })) w.setAttribute(k, String(n))
    for (const [s, [px, py, k]] of [[this.lady, LADY(g)], [this.bags, BAGS(g)]] as const) { s.at(px, py); s.scale = k }
    this.place()
  }
}
