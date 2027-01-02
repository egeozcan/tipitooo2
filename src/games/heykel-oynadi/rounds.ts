import type { Game, Move, Pt, Sprite } from '../../kit'
import { BEAT, standStill, strike, sway } from './band'
import { Figure, type Snapshot, type Worn } from './figure'
import { sameLook } from './gallery'
import type { Gag } from './guard'
import type { Hall } from './hall'
import { faceItemArt, itemArt, ITEM_HALF, ITEM_MIDDLE, type FaceItem, type Item } from './items'
import { places } from './layout'
import { bendMove, dust, gripLimb, limbAt, secretOf, setLimb, type Bending } from './limbs'
import { L } from './lines'
import { Paint } from './palette'
import type { Planner, RoundPlan, Saved, StatuePlan } from './plan'
import { armAt, PARTS, type Notch, type Part, type Pose } from './rig'
import { alongItem, Statue } from './statue'
import { DONE, type Grip } from './touch'

/** What lasts longer than a round. */
export interface Today { saved: Saved; planner: Planner; restored: Snapshot[]; hung: boolean }
type Phase = 'enter' | 'look' | 'invent' | 'dark' | 'bend' | 'visit' | 'leave' | 'over'
type Fault = { st: Statue; what: Part | 'thing' }
interface Loose { item: Item; sprite: Sprite; spot: 0 | 1 }

/** Look, pull the cord, watch the dance, bend everything back, and let the guard check it. */
export class Round {
  private readonly g: Game
  private phase: Phase = 'enter'
  private plan: RoundPlan
  private loose: Loose[] = []
  /** Something of the statues' own is going on; the guard keeps waiting. */
  private busy = false
  private bends = 0
  /** Bends of limbs that had not moved in the dark. */
  private strays = 0
  private bentSinceVisit = false
  private acted = false
  private quiet = 0
  /** Since lights-on or the last tumble: bends and swaps, and seconds since the first of them. */
  private tries = 0
  private since = 0
  /** Seconds since he has heard enough of it and only waits for the finger to lift. */
  private due = 0
  private yawned = false
  private shed = 0
  /** The right things are back where they belong, and stay there. */
  private kept = false
  private tumbles = 0
  /** Falls, whether or not anything had been bent. */
  private falls = 0
  private marked: boolean
  private everMarked: boolean
  private remembered = false
  private touched = new Set<string>()
  private bent = new Set<Statue>()
  private pokes = 0
  /** How often Tipi has asked for the right thing. */
  private asked = 0
  private litAt = 0
  /** When the child got its present task. Hints count from here, not from the dance or the scene before it. */
  private begun = 0
  private idle = 0
  private hinted = false
  private pulled: () => void = () => {}
  private solved: () => void = () => {}
  private hurry: () => void = () => {}
  private gone: () => void = () => {}
  private skipLeaving = false
  private offs: (() => void)[] = []
  private bending: Bending = {
    onGrab: (st, part) => { this.touched.add(st.who + part); st.fig.tremble.delete(part); if (this.phase === 'invent') void this.g.tween(st.fig, { chin: 0 }, { d: 0.2 }) },
    onSet: (st, part, changed) => this.set(st, part, changed),
    onHeld: st => this.poked(st),
    helps: () => this.marked && this.phase === 'bend',
  }

  constructor(private h: Hall, private n: number, private today: Today) {
    this.g = h.g
    this.plan = today.planner.round(n)
    this.marked = this.everMarked = this.plan.marks
  }

  async play(): Promise<void> {
    const { g, h } = this
    h.pick = p => this.pick(p)
    h.tassel.onPull = () => this.cord()
    h.onDarkTap = p => this.lure(p)
    g.nextMove(() => this.move())
    g.onHelp(() => this.help())
    this.offs.push(g.tick(dt => this.watch(dt)), g.onLayout(() => { if (h.dark) this.pools() }))
    await this.enter()
    const cord = new Promise<void>(go => { this.pulled = go })
    if (this.plan.kind === 'invent') this.invent()
    else this.look()
    await cord
    await this.dance()
    await new Promise<void>(go => { this.solved = go })
    await this.leave()
    this.phase = 'over'
    for (const off of this.offs) off()
  }

  // ------------------------------------------------------------------ before the dark

  /** The old plinths glide out to the left while the new ones come in. */
  private async enter(): Promise<void> {
    const { g, h, plan } = this, old = h.statues, way = g.view.w * 0.5 + 400
    h.statues = plan.statues.map((s, i) => new Statue(h, s.home.who, s.home, p => (plan.statues.length > 1 ? p.two[i] : p.one)))
    if (plan.kind === 'invent') {
      h.tassel.tie(true)
      const { fig } = h.statues[0]
      fig.limpL = fig.limpR = 1; fig.chin = -10; fig.express('sleepy')
    }
    const glide = (s: Statue, from: number, to: number) => {
      s.shift = from; s.place()
      // Heavy things tip a little when they start and stop.
      void s.body.to({ rot: 5 }, { d: 0.25 }).then(() => s.body.to({ rot: 0 }, { d: 0.6, ease: 'elastic', delay: 0.3 }))
      return g.tween(s, { shift: to }, { d: 0.8, ease: 'inOut', onUpdate: () => s.place() })
    }
    if (this.n) {
      g.sfx('gicir', { pitch: 0.6 }); g.noise({ type: 'lowpass', from: 240, to: 160, dur: 0.8, vol: 0.3, attack: 0.1 })
      for (const s of old) void glide(s, 0, -way).then(() => s.remove())
      h.guard.wake(); void h.guard.walk('check', 0.8)
      await Promise.all(h.statues.map(s => glide(s, way, 0)))
      g.sfx('thud', { pitch: 0.7 })
    } else h.statues.forEach(s => s.place())
    h.guard.turn(false); h.guard.fig.express('smile', [-0.8, -0.3])
    if (plan.kind !== 'invent') this.shine()
  }
  private shine(): void {
    const { h } = this
    h.guard.shine(() => {
      const ss = h.statues, k = ss[0].root.scale, xs = ss.map(s => s.root.x), mid = (Math.min(...xs) + Math.max(...xs)) / 2
      return { x: mid, y: ss[0].root.y - 262 * k, rx: 225 * k + (Math.max(...xs) - mid), ry: 292 * k }
    })
    h.setLit(true)
  }
  private look(): void {
    const { g, h, n } = this
    this.phase = 'look'; h.tassel.eager = 0.7
    void g.instruct(L.tipi.look[n], { queue: n > 0, still: () => this.phase === 'look' })
  }
  private poked(st: Statue): void {
    this.pokes++
    if (this.phase === 'bend') {
      // Only gold is being pulled: point at what does move.
      if (this.plan.kind === 'object' && !this.kept) this.hopLoose()
      if (this.plan.kind === 'trade') for (const f of this.faults()) if (f.what === 'thing') f.st.fig.tremble.add(this.worn)
      if (this.pokes % 3 === 0) { void this.g.showHint(); this.sayHint() }
      return
    }
    if (this.phase !== 'look' || this.pokes < 3) return
    // Still tugging at a golden statue? It looks over to the cord.
    this.g.after(0.5, () => { if (this.phase === 'look') st.fig.express('peek', [-1, 0.1]) })
    this.h.tassel.eager = 1.8
    if (this.pokes % 4) this.h.tassel.nudge()
    else { void this.g.showHint(); this.sayHint() }
  }

  // ------------------------------------------------------------------ round 2: a statue without a pose

  private invent(): void {
    const { g, h } = this, st = h.statues[0]
    this.phase = 'invent'
    h.guard.shrug()
    void g.say(L.riza.noPose, { queue: true, still: () => this.phase === 'invent' && !this.bends })
    void g.instruct(L.tipi.look[1], { queue: true, still: () => this.phase === 'invent' && !this.untied })
    if (this.today.saved.sessions === 0) g.after(1.4, () => { if (!this.bends) void g.showHint() })
    let waited = 0
    this.offs.push(g.tick(dt => {
      if (this.phase !== 'invent' || this.bends || h.touch.holding) { waited = 0; return }
      const before = waited
      waited += dt
      if (Math.floor(before / 2.7) !== Math.floor(waited / 2.7)) this.nudge()
      // Nobody dares? Then the guard bends the first one himself.
      if (waited > 8) { setLimb(h, st, 'armL', 2); this.set(st, 'armL', true) }
    }))
  }
  /** He pokes an arm; it only swings. */
  private nudge(): void {
    const { g, h } = this, { fig } = h.statues[0]
    if (this.phase !== 'invent') return
    void g.tween(h.guard.fig, { armL: 0.8, limpL: 0 }, { d: 0.18 }).then(() => g.tween(h.guard.fig, { armL: 0, limpL: 1 }, { d: 0.35, delay: 0.1 }))
    g.after(0.18, () => { g.sfx('knock', { pitch: 1.1, vol: 0.5 }); fig.swing = 1; void g.tween(fig, { swing: 0 }, { d: 1.5, ease: 'elastic' }) })
  }
  private invented(st: Statue, part: Part): void {
    const { g, h } = this
    if (this.bends === 1) {
      st.fig.express('happy')
      const other = (n: Notch) => g.rnd.pick(([0, 1, 2] as Notch[]).filter(x => x !== n))
      PARTS.filter(p => p !== part).forEach((p, i) => {
        const n = p === 'armL' ? other(st.notch.armR) : p === 'armR' ? other(st.notch.armL) : g.rnd.pick([0, 1, 2] as Notch[])
        g.after(0.12 + i * 0.13, () => setLimb(h, st, p, n))
      })
      g.after(5, () => this.untie())
    } else this.untie()
    g.after(0.45, () => { if (this.phase === 'invent') { h.guard.copy(st.notch, Math.min(9, 1.5 + this.bends * 1.2)); h.guard.fig.express(this.bends < 3 ? 'smile' : 'wow', [-0.7, -0.5]) } })
  }
  private untied = false
  private untie(): void {
    if (this.untied || this.phase !== 'invent') return
    this.untied = true; this.begun = this.g.clock.now
    this.h.tassel.tie(false); this.h.tassel.eager = 0.8
    void this.g.instruct(L.tipi.ownPose)
  }

  // ------------------------------------------------------------------ the dark

  private cord(): void {
    if (this.phase === 'look' || this.phase === 'invent') { this.phase = 'dark'; this.pulled() }
    else if (this.phase === 'bend') void this.shimmy()
    else if (this.phase === 'leave') { this.skipLeaving = true; this.gone() }
  }
  private cordWorks(): boolean {
    if (this.busy) return false
    if (this.phase === 'invent' && !this.untied) { this.nudge(); return false }
    return this.phase === 'look' || this.phase === 'invent' || (this.phase === 'leave' && this.lookFor <= 0) || (this.phase === 'bend' && this.g.clock.now - this.litAt > 1)
  }

  private async dance(): Promise<void> {
    const { g, h, plan } = this, { band, guard } = h
    this.phase = 'dark'; h.tassel.eager = 0; h.touch.drop(); g.hit()
    if (plan.kind === 'invent') {
      const st = h.statues[0], home = st.fig.snapshot(st.notch)
      st.home = home; plan.statues = [this.today.planner.disturb(home)]
      this.today.saved.pose = home
      this.hang(st)
    }
    h.setLit(false)
    h.light(false)
    this.pools()
    if (plan.kind === 'invent') { guard.fig.express('wow'); void guard.topple().then(() => { if (!this.firstPicture) void g.say(L.riza.bump[0]); return guard.limpToBed() }) }
    else void guard.walk('bed', 1.8).then(ok => { if (ok) guard.sleep() })
    // The pose glows on for four beats, as if one had looked into a lamp.
    const glows = h.statues.map(st => { const s = g.add('', { parent: st.root }); s.art.append(Figure.of(st.home, 'after').el); return s })
    const poses = this.danceSteps()
    let amount = 0
    const groove = g.tick(dt => {
      amount = Math.min(1, amount + (band.beats > 3.6 ? dt * 3 : 0))
      h.statues.forEach((s, i) => sway(s.fig, band.beats + i, 'sneak', amount))
    })
    h.statues.forEach(s => s.fig.express('peek', [0, 0]))
    await band.next(3)
    h.statues.forEach((s, i) => s.fig.express('peek', [i ? -1 : 1, 0]))
    await band.next(1)
    for (const s of glows) void s.to({ alpha: 0 }, { d: 0.3 }).then(() => s.remove())
    for (let beat = 0; beat < 4; beat++) {
      h.statues.forEach((s, i) => { strike(g, s.fig, poses[(beat + i) % poses.length], 0.24); void s.body.hop(26, 0.3); s.fig.express(beat % 2 ? 'joy' : 'peek', [beat % 4 ? 1 : -1, 0]) })
      if (beat === 2) h.statues.forEach((s, i) => s.fig.carry(plan.statues[i].after.item, plan.statues[i].after.faceItem))
      if (beat === 3) { await g.wait(BEAT / 2); h.statues.forEach((s, i) => { strike(g, s.fig, plan.statues[i].after.pose, 0.2); void s.body.to({ x: 0 }, { d: 0.2 }) }) }
      await band.next(1)
    }
    groove()
    this.lightsOn()
  }
  /** The line about the very first picture is being spoken. */
  private firstPicture = false

  /** Poses from the frames first, then whatever comes to mind. */
  private danceSteps(): Pose[] {
    const { rnd } = this.g, own = this.h.gallery.filled.map(s => s.pose)
    const any = Array.from({ length: 4 }, (): Pose => { const [l, r] = rnd.sample([0, 1, 2] as Notch[], 2); return { armL: l, armR: r, leg: rnd.pick([0, 1, 2] as Notch[]), head: rnd.pick([0, 2] as Notch[]) } })
    return [...rnd.shuffle(own), ...any].slice(0, 5)
  }
  /** Coloured pools below the dancers. */
  private pools(): void { this.h.spotlights(this.h.statues.map(s => ({ x: s.root.x - s.shift, y: s.root.y + 6 * s.root.scale, r: 190 * s.root.scale }))) }
  private lure(p: Pt): void {
    if (this.phase !== 'dark') return
    for (const s of this.h.statues) { void s.body.to({ x: Math.max(-60, Math.min(60, (p.x - s.root.x) * 0.3)) }, { d: 0.25, ease: 'back' }); void s.body.hop(34, 0.32) }
  }

  private lightsOn(): void {
    const { g, h, plan } = this
    this.phase = 'bend'; this.litAt = this.begun = g.clock.now; this.bends = this.strays = 0; this.startOver()
    g.sfx('cit')
    h.statues.forEach((s, i) => {
      const { after } = plan.statues[i]
      g.clock.stop(s.fig); s.body.stop(); s.body.at(0, 0)
      s.notch = { ...after.pose }; s.fig.stand(after.pose); standStill(s.fig)
      for (const p of PARTS) if (!plan.free.includes(p)) s.fixed.add(p)
      s.fig.express('peek', [i ? -0.9 : 0.9, -0.6])
      g.after(1.6, () => { if (this.phase === 'bend' && !h.touch.holding) s.fig.express('smile') })
    })
    h.light(true)
    plan.loose.forEach((item, i) => this.putDown(item, (plan.loose.length > 1 ? i : 1) as 0 | 1))
    if (plan.puffs) {
      let t = 0.3
      plan.statues.forEach((s, i) => s.changed.forEach(part => { g.after(t, () => { g.sfx('tok', { pitch: 1.2, vol: 0.6 }); dust(h, h.statues[i].handle(part), 12, 200) }); t += 0.28 }))
      // What has changed hands puffs too, on both statues at once.
      const swapped = h.statues.filter(s => this.strange(s))
      if (swapped.length) g.after(t, () => { g.sfx('tok', { pitch: 1.4, vol: 0.6 }); for (const s of swapped) dust(h, s.thing(this.worn), 12, 200) })
    }
    this.wrongBefore = this.faults().length; this.better = false
    if (this.marked) this.showMarks()
    void g.instruct(this.movedLine())
  }
  private movedLine(): string {
    const { plan } = this, t = L.tipi
    if (plan.kind === 'limb') return t.moved
    if (plan.kind === 'invent') return plan.statues[0].changed.length > 2 ? t.movedThree : t.movedTwo
    if (plan.kind === 'object') return plan.statues[0].after.item === 'leek' ? t.leek : t.otherThing
    return plan.statues.some(s => s.home.who === 'bebek' && s.after.faceItem === 'moustache') ? t.babyMoustache : t.traded
  }

  // ------------------------------------------------------------------ bending back

  private faults(): Fault[] {
    return this.h.statues.flatMap(st => [...PARTS.filter(p => !st.isHome(p)).map((what): Fault => ({ st, what })), ...(this.strange(st) ? [{ st, what: 'thing' } as Fault] : [])])
  }
  /** Something in its hand or on its face is not its own. */
  private strange(st: Statue): boolean { const { item, faceItem } = st.wears; return item !== st.home.item || faceItem !== st.home.faceItem }
  /** What can be given back in this round: things in hands, or things on faces. */
  private get worn(): Worn { const s = this.plan.statues[0]; return s.home.faceItem !== s.after.faceItem ? 'face' : 'item' }
  private get askForThing(): string { const t = L.tipi; return this.plan.kind === 'object' ? t.giveBack : this.worn === 'face' ? t.whoseMoustache : t.whoseThings }
  /** Lights-on or a tumble: everything starts anew for the guard. */
  private startOver(): void { this.acted = false; this.quiet = this.tries = this.since = this.due = 0 }
  private tried(): void {
    const left = this.faults().length
    this.better = left < this.wrongBefore; this.wrongBefore = left
    this.acted = this.bentSinceVisit = true; this.bends++; this.tries++; this.quiet = 0
  }
  /** How many parts were wrong before the last bend, and whether it put one right. */
  private wrongBefore = 0
  private better = false
  private set(st: Statue, part: Part, changed: boolean): void {
    if (this.phase !== 'bend' && this.phase !== 'invent') return
    this.quiet = 0
    if (!changed) return
    this.tried(); this.bent.add(st); this.pokes = 0
    if (!this.plan.statues[this.h.statues.indexOf(st)].changed.includes(part)) this.strays++
    if (this.marked) this.showMarks()
    if (this.phase === 'invent') this.invented(st, part)
    this.g.after(0.35, () => this.secret(st))
  }

  /** Seconds without a touch before help comes. Without a dusty outline, finding what has moved is the game: whoever still looks is left in peace until the guard has fallen once. */
  private get patience(): number { return this.phase === 'bend' && !this.marked && !this.falls ? 9.5 : 6 }
  /** Every frame while the child bends: how long has it been quiet, and is it time for the guard? */
  private watch(dt: number): void {
    const { h, g } = this
    g.hintAfter = this.patience
    if (this.move() && !h.touch.holding) {
      this.idle += dt
      if (this.idle > this.patience && !this.hinted && !g.isTalking) { this.hinted = true; this.sayHint() }
    } else { this.idle = 0; this.hinted = false }
    if (this.phase !== 'bend') return
    // All that grinding wakes him: whoever never pauses gets his visit too, as soon as no finger is on the stage, right or wrong.
    if (this.acted) this.since += dt
    if (this.due || this.since > 8 || this.tries >= Math.max(5, 3 + this.changes)) this.due += dt
    if (this.busy) return
    this.crumble(dt)
    if (this.due) this.yawn()
    if (h.touch.working) { this.quiet = 0; return }
    if (!this.acted) return
    this.quiet += dt
    const wrong = this.faults(), tried = wrong.every(f => this.touched.has(f.st.who + f.what))
    // A home pose is confirmed quickly, but hardly quicker than a wrong one is judged: aimless tapping must not win.
    const limit = this.n ? (!wrong.length ? 1.4 : tried ? 1.8 : this.better ? 4.6 : 3) : !wrong.length ? 1 : tried ? 2.5 : 4
    if (!tried && this.quiet > limit * 0.4) this.yawn()
    const breath = Math.max(0.25, 0.7 - this.due * 0.05)
    if (this.quiet >= limit || (this.due > 0.5 && this.quiet >= breath && !h.touch.holding)) void this.visit()
  }
  private yawn(): void { if (!this.yawned) { this.yawned = true; this.h.guard.yawn() } }
  /** What trembles sheds a little dust. */
  private crumble(dt: number): void {
    this.shed += dt
    if (this.shed < 0.5) return
    this.shed = 0
    for (const st of this.h.statues) for (const w of st.fig.tremble) dust(this.h, w === 'item' || w === 'face' ? st.thing(w) : st.handle(w), 2, 110)
  }
  private sayHint(): void {
    const t = L.tipi, { g } = this
    this.h.tassel.steady()
    if (g.isTalking) return
    if (this.phase === 'look' || (this.phase === 'invent' && this.untied)) void g.say(t.pull)
    else if (this.phase === 'invent') void g.say(t.grab)
    else if (this.phase === 'bend') void g.say(this.faults()[0]?.what === 'thing' ? this.askForThing : t.grab)
  }
  private help(): boolean {
    const { h, g } = this
    // While something is going on by itself the last task no longer holds.
    if (this.phase === 'dark') return true
    if (this.phase === 'leave') { void g.showHint(); return true }
    if (this.phase !== 'bend' || this.busy) { h.tassel.steady(); return false }
    h.showCard(h.statues.map(s => s.home), { closeUp: this.plan.kind === 'trade', spotTaken: this.loose.some(l => !l.spot) })
    void g.say(L.tipi.card)
    return true
  }

  /** Pulling the cord again: two dark beats, dancing in the child's own pose. */
  private async shimmy(): Promise<void> {
    const { h } = this
    this.busy = true
    h.touch.drop()
    for (const s of h.statues) if (this.bent.has(s)) this.hang(s)
    await this.flicker()
    this.busy = false; this.quiet = 0
  }
  /** Lights out for two beats, or one. */
  private async flicker(move?: (beats: number) => void, beats = 2): Promise<void> {
    const { g, h } = this
    h.light(false); this.pools()
    for (const s of h.statues) s.fig.express('peek', [0, 0])
    const stop = g.tick(() => { const b = h.band.beats; if (move) move(b); else for (const s of h.statues) sway(s.fig, b * 2, 'gobek', 1) })
    await h.band.next(beats)
    stop()
    for (const s of h.statues) { standStill(s.fig); s.fig.express('smile') }
    g.sfx('cit'); h.light(true); this.litAt = g.clock.now
  }
  /** Nobody taught them that: both arms alike has a name. */
  private async secret(st: Statue): Promise<void> {
    const { g, h, today } = this, s = secretOf(st.notch)
    if (!s || this.busy || (this.phase !== 'bend' && this.phase !== 'invent')) return
    this.busy = true
    // Lights change at most once a second.
    const rest = 1 - (g.clock.now - this.litAt)
    if (rest > 0) await g.wait(rest)
    const now = secretOf(st.notch)
    if (now && !h.touch.holding && (this.phase === 'bend' || this.phase === 'invent')) {
      const [arm, leg] = now, name = L.tipi.secret[arm][leg], news = !today.saved.secrets.includes(name)
      if (news) { today.saved.secrets.push(name); g.save('saved', today.saved) }
      if (news || !g.isTalking) void g.say(name)
      this.hang(st, false)
      g.sfx('magic')
      const t0 = g.clock.now
      await this.flicker(() => { st.body.sx = Math.cos((g.clock.now - t0) * Math.PI * 3.47) })
      st.body.sx = 1
      const p = st.middle
      g.burst(p.x, p.y, { n: 18, shape: 'star', power: 420 })
    }
    this.busy = false
    // Everything right, or is he overdue? The spin was wait enough, he may come.
    this.quiet = this.faults().length ? 0 : 2
    if (this.due && !h.touch.holding) void this.visit()
  }
  /** The pose flies into a gold frame. */
  private hang(st: Statue, talk = true): void {
    const { today, g, h } = this, s = st.fig.snapshot(st.notch)
    this.bent.delete(st)
    if (this.phase === 'bend' && sameLook(s, st.home)) return
    if (!h.gallery.hang(s, st.middle, st.root.scale) || today.hung) return
    today.hung = true
    if (talk) { this.firstPicture = true; void g.say(L.tipi.hung) }
  }
  private showMarks(): void {
    const wrong = this.faults()
    for (const st of this.h.statues) st.drawMarks(wrong.filter(f => f.st === st).map(f => (f.what === 'thing' ? this.worn : f.what)))
  }

  // ------------------------------------------------------------------ things

  private putDown(item: Item, spot: 0 | 1): void {
    const { g } = this, sprite = g.add(looseArt(item), { inert: true, scale: 0 }), l: Loose = { item, sprite, spot }
    this.loose.push(l)
    this.offs.push(g.onLayout(() => { if (!sprite.held) this.settleLoose(l) }))
    void sprite.pop(1.4)
  }
  /** Where a thing lies. Long ones lie on their side, otherwise they would reach out of an upright tablet. */
  private rest(item: Item, spot: 0 | 1): { x: number; y: number; rot: number; scale: number } { const { x, y, rot } = places(this.g).loose[spot]; return { x, y, rot: ITEM_HALF[item] ? rot : Math.sign(rot) * 9, scale: this.h.statues[0].spot.s * 0.98 } }
  private settleLoose(l: Loose): void { const { x, y, rot, scale } = this.rest(l.item, l.spot); l.sprite.stop(); l.sprite.at(x, y); l.sprite.scale = scale; l.sprite.rot = rot }
  private hopLoose(): void { this.loose.forEach((l, i) => this.g.after(i * 0.1, () => { void l.sprite.hop(46); this.g.sfx('boing', { pitch: 1.4, vol: 0.5 }) })) }

  private thingAt(p: Pt): { d: number; grip: () => Grip } | null {
    if (this.phase !== 'bend' || this.busy) return null
    const near = (q: Pt) => Math.hypot(p.x - q.x, p.y - q.y)
    if (this.plan.kind === 'object') {
      const far = (l: Loose) => alongItem(p, l.sprite, l.item, l.sprite.rot, l.sprite.scale)
      const l = [...this.loose].sort((a, b) => far(a) - far(b))[0], st = this.h.statues[0], held = st.toItem(p)
      if (l && far(l) <= 75) return { d: far(l), grip: () => { if (!this.kept) return this.gripLoose(l, p); this.hopLoose(); return DONE } }
      if (held <= 60) return { d: held, grip: () => { if (!this.kept) this.hopLoose(); return gripLimb(this.h, st, 'armR', p, this.bending) } }
    }
    if (this.plan.kind === 'trade' && !this.kept) {
      const kind = this.worn, st = [...this.h.statues].sort((a, b) => near(a.thing(kind)) - near(b.thing(kind)))[0], d = near(st.thing(kind))
      if (d <= 75) return { d: d * 0.5, grip: () => this.gripTraded(st, p) }
    }
    return null
  }

  private gripLoose(l: Loose, p: Pt): Grip {
    const { g, h } = this, s = l.sprite, off = { x: s.x - p.x, y: s.y - p.y }, st = h.statues[0]
    s.stop(); s.held = true; s.toFront(); void s.to({ scale: st.root.scale * 1.12, rot: 0 }, { d: 0.12 }); g.sfx('grab')
    this.touched.add(st.who + 'thing'); st.fig.tremble.delete('item')
    return {
      busy: true,
      move: q => { s.at(q.x + off.x, q.y + off.y); const m = st.middle; st.fig.express('peek', [Math.sign(q.x - m.x) * Math.min(1, Math.abs(q.x - m.x) / 120), Math.max(-1, Math.min(1, (q.y - m.y) / 200))]) },
      up: tap => {
        s.held = false; st.fig.express('smile')
        if (tap || st.isOver(s) || Math.hypot(s.x - st.thing('item').x, s.y - st.thing('item').y) < 150) return this.swapLoose(l)
        g.sfx('swish'); void s.to(this.rest(l.item, l.spot), { d: 0.35, ease: 'back' })
      },
    }
  }
  /** The thing on the floor and the one in the hand change places. */
  private swapLoose(l: Loose): void {
    const { g, h } = this, st = h.statues[0], old = st.fig.item!, { item } = l, to = st.thing('item'), rot = st.fig.grip().rot
    this.busy = true
    const down = g.add(looseArt(old), { x: to.x, y: to.y, scale: st.root.scale, rot, layer: 'front', inert: true })
    st.fig.carry(null); l.sprite.moveTo(h.guard.root.el.parentElement!)
    g.sfx('whoosh')
    const spot = this.rest(old, l.spot)
    void down.leap(spot.x, spot.y, { d: 0.42, height: 90 }); void down.to({ rot: spot.rot }, { d: 0.4 })
    const flight = l.sprite.leap(to.x, to.y, { d: 0.42, height: 170 })
    void l.sprite.to({ rot, scale: st.root.scale }, { d: 0.36 })
    void flight.then(() => {
      down.remove()
      st.fig.carry(item); l.item = old; l.sprite.draw(looseArt(old)); this.settleLoose(l); l.sprite.toBack()
      this.busy = false; this.tried()
      if (this.marked) this.showMarks()
      this.landed(st, st.thing('item'))
    })
  }
  private landed(st: Statue, at: Pt): void {
    const { g, h } = this
    g.sfx('snap'); g.sfx('tok'); dust(h, at, 8); void st.body.squash(0.08)
    st.fig.express('happy'); g.after(0.8, () => { if (this.phase === 'bend') st.fig.express('smile') })
  }

  private gripTraded(st: Statue, p: Pt): Grip {
    const { g, h } = this, kind = this.worn, other = h.statues.find(s => s !== st)!, at = st.thing(kind), off = { x: at.x - p.x, y: at.y - p.y }
    const [mine, theirs] = [st, other].map(s => ({ id: kind === 'face' ? s.wears.faceItem! : s.wears.item!, art: this.thingArt(s, kind), at: s.thing(kind) }))
    for (const s of h.statues) { this.touched.add(s.who + 'thing'); s.fig.tremble.delete(kind) }
    this.busy = true
    const fly = g.add(mine.art, { ...at, scale: st.root.scale, rot: kind === 'item' ? st.fig.grip().rot : 0, layer: 'front', inert: true })
    this.dress(st, kind, null); void fly.pop(1.25); g.sfx('pop'); st.fig.express('wow')
    return {
      busy: true,
      move: q => { fly.at(q.x + off.x, q.y + off.y); other.fig.express('peek', [Math.sign(q.x - other.root.x), -0.2]) },
      up: tap => {
        const there = Math.hypot(fly.x - theirs.at.x, fly.y - theirs.at.y) < Math.hypot(fly.x - mine.at.x, fly.y - mine.at.y)
        if (!tap && !there) {
          g.sfx('swish')
          void fly.to({ x: at.x, y: at.y }, { d: 0.3, ease: 'back' }).then(() => { fly.remove(); this.dress(st, kind, mine.id); this.busy = false; this.quiet = 0; st.fig.express('smile') })
          return
        }
        const back = g.add(theirs.art, { ...theirs.at, scale: other.root.scale, rot: kind === 'item' ? other.fig.grip().rot : 0, layer: 'front', inert: true })
        this.dress(other, kind, null); g.sfx('whoosh')
        void back.leap(at.x, at.y, { d: 0.42, height: 150 }); void back.to({ rot: 360 }, { d: 0.42 })
        void fly.leap(theirs.at.x, theirs.at.y, { d: 0.42, height: tap ? 90 : 40 }).then(() => {
          fly.remove(); back.remove()
          this.dress(st, kind, theirs.id); this.dress(other, kind, mine.id)
          this.busy = false; this.tried()
          if (this.marked) this.showMarks()
          this.landed(st, st.thing(kind)); this.landed(other, other.thing(kind))
        })
      },
    }
  }
  private thingArt(s: Statue, kind: Worn): string { return kind === 'face' ? faceItemArt(new Paint('day'), s.wears.faceItem!) : looseArt(s.wears.item!) }
  private dress(s: Statue, kind: Worn, id: Item | FaceItem | null): void {
    if (kind === 'face') s.fig.carry(s.fig.item, id as FaceItem | null); else s.fig.carry(id as Item | null)
  }

  // ------------------------------------------------------------------ the guard's visit

  private async visit(): Promise<void> {
    const { g, h, plan } = this, { guard } = h
    if (this.phase !== 'bend' || this.busy) return
    this.phase = 'visit'; this.yawned = false
    h.touch.drop()
    guard.wake(); this.shine()
    const faults = this.faults(), fresh = this.bentSinceVisit
    this.bentSinceVisit = false
    // Remembered: everything that had moved is right at the first or second visit, without help and without trying out everything.
    if (!this.everMarked && this.tumbles < 2 && this.strays < 2 && this.bends <= 2 + 2 * this.changes && plan.statues.every((s, i) => this.restored(s, h.statues[i]))) this.remembered = true
    let t = 0.12
    const shineAt = (p: Pt, i: number) => g.after(t + i * 0.18, () => { g.note('bell', 86 + i * 3, { vol: 0.4 }); g.fx.ring(p.x, p.y, 70, '#FFC84A', 0.5); g.burst(p.x, p.y, { n: 7, shape: 'star', colors: ['#FFC84A', '#FFF0B8'], power: 190, size: 13 }) })
    let i = 0
    plan.statues.forEach((s, k) => {
      const st = h.statues[k]
      // Once help has come, whatever stands right stays right, so that even aimless tapping gets there.
      for (const part of PARTS) if (st.isHome(part) && !st.fixed.has(part) && (this.marked || s.changed.includes(part))) {
        st.fixed.add(part)
        if (s.changed.includes(part)) shineAt(st.stage(st.fig.joint(part)), i++)
      }
      if (s.after.item !== s.home.item && st.wears.item === s.home.item) shineAt(st.thing('item'), i++)
      if (s.after.faceItem !== s.home.faceItem && st.wears.faceItem === s.home.faceItem) shineAt(st.thing('face'), i++)
    })
    if (this.marked && !h.statues.some(s => this.strange(s))) this.kept = true
    t = 0
    void guard.walk('check', 0.7)
    await g.wait(0.8)
    const model = faults[0]?.st ?? h.statues[0], look: [number, number] = [-0.9, -0.4]
    let hurried = false
    const tapped = new Promise<void>(go => { this.hurry = () => { hurried = true; go() } })
    guard.copy(model.notch, faults.length ? 7 : 3)
    guard.fig.express(faults.length ? 'wow' : 'smile', look)
    if (!faults.length) {
      await g.wait(0.8)
      return this.approve()
    }
    // The first time he takes his time; after that everybody knows what is coming, and whoever never pauses has no time to lose.
    await Promise.race([g.wait(this.falls++ || this.due ? 0.4 : 0.6), tapped])
    const kind: Gag = ({ armL: 'arm', armR: 'arm', leg: 'leg', head: 'head', thing: 'thing' } as const)[faults[0].what]
    if (!hurried) await Promise.race([guard.gag(kind, look), tapped])
    await guard.topple()
    await this.fallen(fresh)
  }
  private get changes(): number { return this.plan.statues.reduce((n, s) => n + s.changed.length, 0) }
  private restored(s: StatuePlan, st: Statue): boolean { return s.changed.every(p => st.isHome(p)) && st.wears.item === s.home.item && st.wears.faceItem === s.home.faceItem }

  /** The thud jolts light and lantern out; then the limbs belong to the child again. */
  private async fallen(fresh: boolean): Promise<void> {
    const { g, h } = this
    this.busy = true
    if (fresh) this.tumbles++
    void g.say(g.rnd.pick(L.riza.bump))
    this.firstPicture = false
    // He sits there for a moment before the jolt reaches the lamp.
    await g.wait(0.32)
    h.setLit(false)
    for (const s of h.statues) if (this.bent.has(s)) this.hang(s, false)
    const wasFirst = this.today.hung && !this.saidHung
    this.saidHung ||= this.today.hung
    void h.guard.limpToBed()
    await this.flicker(undefined, 1)
    this.phase = 'bend'; this.busy = false; this.startOver()
    if (this.tumbles >= 2) { this.marked = this.everMarked = true; this.showMarks() }
    const wrong = this.faults(), onlyThings = wrong.every(f => f.what === 'thing')
    for (const f of wrong) f.st.fig.tremble.add(f.what === 'thing' ? this.worn : f.what)
    if (this.h.statues.some(s => this.strange(s))) this.hopLoose()
    // The line comes after his own: by then the child may have touched it, and nothing trembles any more.
    const still = () => this.phase === 'bend' && h.statues.some(s => s.fig.tremble.size > 0)
    if (wasFirst && this.n === 0) void g.say(L.tipi.hung, { queue: true })
    else if (onlyThings ? this.tumbles && this.asked++ < 3 : this.tumbles === 1) void g.instruct(onlyThings ? this.askForThing : L.tipi.trembles, { queue: true, still })
  }
  private saidHung = false

  private approve(): void {
    const { g, h, n, plan, today } = this, { guard } = h, t = L.tipi
    guard.fig.express('happy', [0, 0.4])
    void g.tween(guard.fig, { chin: -14 }, { d: 0.14 }).then(() => g.tween(guard.fig, { chin: 0 }, { d: 0.3, ease: 'back' }))
    for (const s of h.statues) { s.drawMarks([]); s.fig.tremble.clear(); s.fig.express('joy') }
    today.restored.push(...h.statues.map(s => s.home))
    if (!plan.marks) today.planner.judge(n, this.remembered, this.everMarked)
    g.progress(n + 1, 4)
    const line = plan.kind === 'object' ? (plan.statues[0].after.item === 'leek' && plan.statues[0].home.item === 'sword' ? t.leekGone : t.inPlace)
      : plan.kind === 'invent' && !this.everMarked ? (this.changes > 2 ? t.rememberedThree : t.rememberedTwo)
        : plan.statues.length > 1 ? t.bothBack : t.inPlace
    void g.cheer(line)
    this.solved()
  }

  // ------------------------------------------------------------------ behind his back

  private hips = 0
  private untouched = 0
  private lookFor = 0
  private left = 0
  private async leave(): Promise<void> {
    const { g, h } = this, { guard } = h
    this.phase = 'leave'; this.lookFor = 9
    const done = new Promise<void>(go => { this.gone = go })
    await g.wait(0.45)
    this.lookFor = 0
    void g.say(L.riza.leaving, { queue: true, still: () => !h.dark })
    guard.shine(null); h.setLit(false)
    for (const l of this.loose) void l.sprite.to({ scale: 0 }, { d: 0.25, ease: 'inBack' }).then(() => l.sprite.remove())
    for (const s of h.statues) { s.fixed.clear(); s.shine(); s.fig.express('smile') }
    guard.turn(true); this.creep()
    if (this.today.saved.sessions === 0 && this.n === 0) g.after(0.9, () => { if (!this.hips) void g.showHint() })
    this.offs.push(g.tick(dt => {
      if (this.phase !== 'leave') return
      if (this.lookFor > 0) { this.lookFor -= dt; if (this.lookFor <= 0) { guard.turn(true); this.creep() } return }
      this.left += dt; this.untouched += dt
      if (this.untouched > 1.1 && !this.hips) this.tease(h.statues[0])
      // Once teased he hurries a little, so that the next statue comes soon.
      if (this.left > (this.hips ? 2 : 3)) this.gone()
    }))
    await done
    if (this.skipLeaving) { guard.stop(); void guard.walk('bed', 0.5) }
    if (this.n < 3) return
    guard.stop(); await guard.walk('bed', 0.35); guard.sleep()
  }
  private creep(): void { this.left = 0; void this.h.guard.walk('bed', this.hips ? 2.2 : 3) }
  /** A hip goes *düm*. He whirls round, and only the eyes move. */
  private tease(st: Statue): void {
    const { g, h } = this, { guard } = h, { fig } = st
    this.untouched = 0
    if (this.lookFor > 0) { fig.express('peek', [fig === h.statues[0].fig ? -1 : 1, 0]); g.after(0.25, () => fig.express('peek', [1, 0])); g.sfx('tok', { pitch: 1.6, vol: 0.4 }); return }
    const side = ++this.hips % 2 ? 1 : -1, lasting = this.hips % 3 === 0
    g.note('darbuka', 'C3', { vol: 0.8 }); g.sfx('boing', { pitch: 0.8, vol: 0.5 })
    fig.express('joy')
    void g.tween(fig, { hipX: 38 * side, lean: -11 * side, hipY: 8, plait: 20 * side }, { d: 0.11 }).then(() => {
      if (lasting) { const t0 = g.clock.now, stop = g.tick(() => { const t = g.clock.now - t0; sway(fig, t / BEAT, 'gobek', Math.max(0, 1 - t / 1.9)); if (t > 1.9) { stop(); standStill(fig) } }) }
      else void g.tween(fig, { hipX: 0, lean: 0, hipY: 0, plait: 0 }, { d: 0.12, delay: 0.14 })
    })
    this.lookFor = 1.15
    g.after(0.2, () => {
      if (this.phase !== 'leave') return
      guard.stop(); guard.turn(false); guard.fig.express('wow', [-1, -0.2]); guard.capJump()
      fig.express('peek', [1, 0])
      g.after(0.45, () => { if (this.lookFor > 0) { fig.express('peek', [-0.6, -0.8]); guard.fig.express('grumpy', [-1, 0]) } })
    })
  }

  // ------------------------------------------------------------------ touches and hints

  private pick(p: Pt): Grip | null {
    const { h, g, phase } = this
    // A raised hand may reach in front of the tassel: a finger right on it means the hand.
    const limb = phase === 'leave' || phase === 'over' ? null : limbAt(h.statues, p)
    if (h.tassel.hit(p) && !(limb && limb.d < 28)) return h.tassel.grip(p, () => this.cordWorks())
    if (phase === 'leave') {
      const st = h.statues.find(s => s.isOver(p)) ?? limbAt(h.statues, p)?.st
      if (st) { this.tease(st); return DONE }
    }
    const thing = this.thingAt(p)
    if (h.guard.isOver(p) && !(limb && limb.d < 26) && !thing) return this.tapGuard()
    // What has been traded is the thing to grab, and the heads it sits on shine gold: gold never gets in its way.
    if (thing && (!limb || thing.d <= limb.d || (this.plan.kind === 'trade' && limb.st.holds(limb.part)))) return thing.grip()
    if (limb && phase !== 'dark' && phase !== 'enter') return gripLimb(h, limb.st, limb.part, p, this.bending)
    const st = h.statues.find(s => s.isOver(p))
    if (!st) return null
    if (h.tapped('body', st)) {
      g.sfx('knock'); void st.body.squash(0.04); st.fig.express('peek', [0, 0.8]); g.after(0.5, () => st.fig.express('smile'))
      if (phase === 'invent' && !this.bends) this.nudge()
    }
    return DONE
  }
  private tapGuard(): Grip {
    const { h, phase } = this, { guard } = h
    if (phase === 'visit') this.hurry()
    else if (phase === 'bend' && !this.busy) void this.visit()
    else if (h.tapped('cap')) guard.capJump()
    return DONE
  }

  /** The best thing to do now, for the ghost hand. */
  private move(): Move | null {
    const { h, phase } = this, cord = h.tassel.grabPoint, pull: Move = { drag: [cord, { x: cord.x, y: cord.y + 80 }] }
    if (phase === 'dark' && h.band.beats > 4) return { tap: h.statues[0].beside(h.band.beats) }
    if (this.busy || h.dark || this.g.clock.now - this.begun < 0.1) return null
    if (phase === 'look') return pull
    if (phase === 'invent') {
      if (this.untied) return pull
      const st = h.statues[0], hand = st.handle('armL'), j = st.fig.joint('armL'), to = armAt(1.5).hand
      return { drag: [hand, st.stage({ x: j.x - 150, y: j.y + 40 }), st.stage({ x: j.x - to.x, y: j.y + to.y })] }
    }
    if (phase === 'leave') return this.lookFor > 0 ? null : this.hips ? pull : { tap: h.statues[0].middle }
    if (phase !== 'bend') return null
    const f = this.faults()[0]
    if (!f) return null
    if (f.what === 'thing') {
      if (this.plan.kind === 'object') { const l = this.loose.find(x => x.item === f.st.home.item); return l ? { drag: [l.sprite, f.st.thing('item')] } : null }
      const other = h.statues.find(s => s !== f.st)!
      return { drag: [f.st.thing(this.worn), other.thing(this.worn)] }
    }
    // Without help the hand only says "this one"; a tap moves it on.
    if (!this.marked) return { tap: f.st.handle(f.what) }
    return bendMove(f.st, f.what, f.st.home.pose[f.what])
  }
}

/** A thing by itself, centred on 0,0. */
const looseArt = (id: Item): string => `<g transform="translate(0 ${-ITEM_MIDDLE})">${itemArt(new Paint('day'), id)}</g>`
