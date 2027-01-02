import type { Game, Move } from '../../kit'
import { TwoLifts } from './hint'
import { L } from './lines'
import type { Palace } from './palace'
import type { Ride, Stop } from './ride'
import { Room } from './room'
import { arrived, DOOR, liftsNeeded, rightLift, type Plan, type Size, type Trouble } from './rules'
import { store, type Saved } from './saved'

/** Everybody waits so long for the child before the tassel jumps, and before Tipi helps. */
const NUDGE = 5, HELP = 9
/** From this session on every lift costs a lump of sugar. */
const LUMPS_FROM = 3
const HALL_RIDES = 4

/** The way to breakfast: a hall to play in, then three rooms with something in the way. */
export class Journey {
  /** How many lump rooms were done in the fewest lifts. */
  exact = 0
  /** Not there yet while the view moves into the very first room. */
  private room!: Room
  private nr = 0
  private plan: Plan = {}
  /** What he missed last in this room; it shines while the lift is right. */
  private missed: Trouble | null = null
  private open = false
  private done: () => void = () => {}
  private rides = 0
  private ranBack = false
  private hanging = false
  private lifts = 0
  private lumps = 0
  private idle = 0
  /** Touches of the king since the last wave. */
  private pokes = 0
  /** When a patting child was last told how to lift. */
  private taught = -99
  private twice: TwoLifts

  constructor(private w: Palace, private r: Ride, private saved: Saved) {
    this.twice = new TwoLifts(w.g)
    w.g.tick(dt => this.live(dt))
  }
  private get g(): Game { return this.w.g }

  /** Takes over touches and hints, and shows the first room. `from`: another scene is there already. */
  async play(plans: Plan[], from = false): Promise<void> {
    const { g, w, r } = this
    w.lift.onSize = size => this.onSize(size)
    w.lift.onTickle = row => this.tickle(row)
    w.onKingTap = () => this.touchKing()
    r.onPickUp = size => this.pickedUp(size)
    r.onMiss = (what, times) => { if (times < 3) w.talk.remark(what === 'arch' ? L.kral.frame : L.kral.step) }
    r.onWave = (size, merging) => this.waved(size, merging)
    r.onStop = s => this.stopped(s)
    r.rest = () => this.restPose()
    g.nextMove(() => this.move())
    g.onHelp(() => this.help())
    for (let i = 0; i < plans.length; i++) {
      g.progress(i, plans.length)
      await this.enter(plans[i], i, i > 0 || from)
      await new Promise<void>(res => { this.done = res })
      await this.farewell(i)
    }
    g.progress(plans.length, plans.length)
  }

  private async enter(plan: Plan, nr: number, pan: boolean): Promise<void> {
    const { w, r } = this, room = new Room(w, plan, nr)
    if (pan) { await this.travel(room) } else w.enter(room)
    this.room = room; this.plan = plan; this.nr = nr
    this.missed = null; this.lifts = 0; this.idle = 0
    this.lumps = nr && this.saved.sessions + 1 >= LUMPS_FROM ? liftsNeeded(plan) : 0
    room.rifki.setLumps(this.lumps)
    room.rifki.onLanded = () => this.hopped()
    this.open = true
    r.begin(room)
    this.patience(HELP)
    w.talk.prepare(this.advice())
    if (!nr) { if (!pan) this.welcome(); return }
    if (this.lumps && nr === 1) w.talk.instruct(L.tipi.lumps, { queue: true })
    if (plan.crown) void this.loseCrown()
  }
  /** He slides through the door into the next room, on a small wave of his own. */
  async travel(next: Parameters<Palace['panTo']>[0]): Promise<void> {
    const { w, r, g } = this, { king, carpet, p } = w, still = r.borrow(() => {})
    w.pause()
    const h = carpet.send(1, 0), from = king.root.x; h.x = from; h.spent = true; h.slow = 0
    king.pose('ride', 0.2); w.sound.ride(2); g.sfx('whoosh', { pitch: 0.7 })
    const off = g.tick(() => {
      const t = w.panning
      if (!still() || !carpet.humps.includes(h)) { off(); return }
      h.x = from + (p.med[0] - from) * t
      // He slides off it where the view comes to rest.
      if (t > 0.9) h.goal = 1
      king.root.at(h.x, carpet.top(h.x) + 4 - Math.abs(Math.sin(t * 9.4)) * 26); king.lean = Math.sin(t * 12) * 7
    })
    await w.panTo(next)
    off()
    const i = carpet.humps.indexOf(h); if (i >= 0) carpet.humps.splice(i, 1)
    w.lift.enabled = true
  }
  /** Half a quiet second, then on to the next room. Until then waves bounce him on the doorstep. */
  private async farewell(nr: number): Promise<void> {
    const { g, w, r, room } = this
    this.open = false; r.parked = true
    w.king.pose('proud')
    const gift = this.lumps && this.lifts <= this.lumps
    if (gift) room.rifki.whirl((['tie', 'lip', 'tray'] as const)[this.exact++ % 3])
    room.salute()
    void g.cheer(nr % 2 ? undefined : L.kral.arrived)
    // Until the guard lies flat; the view sets off gently.
    await g.wait(1)
    const until = g.clock.now + 5
    await g.until(() => (w.quiet > 0.5 && !w.lift.active) || g.clock.now > until)
  }

  // ------------------------------------------------------------------ the hall

  private welcome(): void {
    const { g, w } = this
    w.sound.tummy(); w.king.pose('hungry')
    g.after(0.3, () => { if (!this.rides) w.talk.remark(L.kral.lazy) })
    g.after(1.9, () => { if (!this.lifts && !w.lift.active) { w.talk.instruct(L.tipi.start); void g.showHint() } })
  }
  private async runBack(): Promise<void> {
    const { w, r, g } = this, first = !this.ranBack
    this.ranBack = true
    w.talk.remark(L.kral.again, 6)
    await r.run(0)
    if (first) void g.say(L.rifki.runBack, { queue: true })
  }
  /** A big ride that ends under the chandelier throws him up to it. The next wave, even a tap, fetches him. */
  private async hang(): Promise<void> {
    const { g, w, r, room } = this, { king } = w, k = king.root, lamp = room.chandelier!
    const still = r.borrow(() => { this.hanging = false; lamp.stop(); lamp.rot = 0; r.sit() })
    this.hanging = true
    w.sound.boing(0.8); king.express('wow', 0.5); king.pose('glad', 0.12)
    const grip = 150 * k.scale
    await k.to({ x: room.handle.x, y: room.handle.y + grip - 6 }, { d: 0.42, ease: 'out' })
    if (!still()) return
    king.pose('hang', 0.12); room.jingle()
    lamp.rot = 0
    void lamp.to({ rot: 9 }, { d: 0.3 }).then(() => still() ? lamp.to({ rot: 5 }, { d: 1.4, ease: 'elastic' }) : undefined)
    w.talk.remark(L.kral.chandelier)
    let before = new Map(w.carpet.humps.map(h => [h, h.x]))
    const off = g.tick((_, now) => {
      if (!still()) { off(); return }
      const at = room.handle
      k.at(at.x, at.y + grip - 6); king.lean = Math.sin(now * 3.2) * 9 + lamp.rot
      for (const h of w.carpet.humps) {
        if (h.x >= k.x && (before.get(h) ?? 0) < k.x && before.has(h)) { off(); this.letGo(h); return }
      }
      before = new Map(w.carpet.humps.map(h => [h, h.x]))
    })
  }
  private letGo(h: Parameters<Ride['board']>[0]): void {
    const { w, r, room } = this, { king, carpet } = w, k = king.root
    const still = r.borrow(() => { this.hanging = false; r.state.pos = DOOR; r.sit(); this.stopped({ from: 3, to: DOOR, size: 1, missed: [], through: null }) })
    h.spent = true; h.after = null
    void room.chandelier!.to({ rot: 0 }, { d: 1.6, ease: 'elastic' }); room.jingle(5)
    king.pose('glad', 0.1); w.sound.slide()
    const fall = { t: 0 }, y0 = k.y
    void this.g.tween(fall, { t: 1 }, { d: 0.3, ease: 'in', onUpdate: () => { if (still()) { k.at(h.x, y0 + (carpet.top(h.x) + 4 - y0) * fall.t); king.lean *= 0.8 } } }).then(() => {
      if (!still()) return
      this.hanging = false
      h.spent = false; r.state.pos = 3; r.board(h)
      w.sound.sit(); void king.body.squash(0.25)
    })
  }

  // ------------------------------------------------------------------ the crown

  private async loseCrown(): Promise<void> {
    const { g, w, room } = this, { king } = w, k = room.crown!, from = king.crownAt
    k.visible = k.data.flying = true; king.crowned = false
    k.at(from.x, from.y + 20); k.scale = w.p.king * 0.95
    w.sound.boing(1.1)
    void k.to({ rot: 720 }, { d: 0.75, ease: 'linear' })
    await k.leap(w.p.med[this.plan.crown!], w.p.line - room.rise(w.p.med[this.plan.crown!]) - 2, { d: 0.75, height: 190 })
    k.data.flying = false; k.rot = 0
    w.sound.boing(1.3); g.fx.ring(k.x, k.y, 70, '#FADD93')
    king.pose(this.restPose())
  }
  private async takeCrown(): Promise<void> {
    const { w, room } = this, { king } = w, k = room.crown!
    k.data.flying = true
    w.sound.crown()
    const at = { x: king.root.x, y: king.root.y - 165 * king.root.scale }
    await k.leap(at.x, at.y, { d: 0.3, height: 50 })
    k.visible = false; king.crowned = true; king.express('joy', 1)
    this.g.burst(at.x, at.y, { n: 10, shape: 'star', colors: ['#FADD93', '#E9B44C'], power: 240 })
  }
  /** Third time: it flies to Rıfkı and lands over his eyes. */
  private async crownToRifki(): Promise<void> {
    const { g, w, room } = this, k = room.crown!, to = room.rifki.hatAt
    k.data.flying = true
    w.sound.boing(1.4)
    void k.to({ rot: 720 }, { d: 0.7, ease: 'linear' })
    await k.leap(to.x, to.y - 8, { d: 0.7, height: 210 })
    k.visible = false; room.rifki.wear(true); g.sfx('dan', { pitch: 1.5, vol: 0.6 })
    w.talk.remark(L.rifki.hop, 2)
  }
  private async crownFromRifki(): Promise<void> {
    const { room } = this, k = room.crown!, from = room.rifki.hatAt
    room.rifki.wear(false); k.visible = true; k.rot = 0; k.at(from.x, from.y)
    await this.takeCrown()
  }

  // ------------------------------------------------------------------ what happens

  private waved(size: Size, merging: boolean): void {
    if (!this.open || !size) return
    this.lifts++
    if (this.lumps) void this.room.rifki.sweeten(); else this.w.talk.obeyed()
    this.room.shine(null, false)
    this.pokes = 0; this.patience(HELP)
    // At the stairs a second one has to follow at once.
    if (this.best === 4 && !merging) this.g.after(0.2, () => {
      if (!this.open || this.w.lift.active || !this.r.canMerge) return
      this.w.lift.beckon()
      if (this.r.state.misses.step) void this.g.showHint()
    })
  }
  private pickedUp(size: Size): void {
    this.rides++
    if (!this.w.talk.remark(L.kral.ride, this.nr ? 14 : 8) && size > 2) this.g.sfx('kikir', { pitch: 1.05, vol: 0.7 })
  }
  private stopped(s: Stop): void {
    const { w, r, plan, room, g } = this
    if (!this.open) return
    const { state } = r, { arch } = plan
    if (arch && s.from < arch.gap && s.to >= arch.gap && s.through !== 'arch' && !this.saved.arch) { this.saved.arch = true; store(g, this.saved) }
    if (!this.nr) {
      if (s.to === 3 && s.from === 0 && s.size === 3) { void this.hang(); return }
      if (s.to !== DOOR) return
      if (!this.ranBack || this.rides < HALL_RIDES) { this.w.king.pose('glad'); g.after(0.35, () => { if (r.doing === 'sit' && r.state.pos === DOOR) void this.runBack() }); return }
      this.finishRoom(); return
    }
    const first = s.missed.find(t => state.misses[t] === 1), second = s.missed.some(t => state.misses[t] === 2)
    if (s.missed.length) this.missed = s.missed[s.missed.length - 1]
    if (s.through === 'crown') void this.crownToRifki()
    else if (plan.crown && !state.crown && !w.king.crowned && room.crown?.visible) {
      void this.takeCrown()
      if (!this.saved.crown) { this.saved.crown = true; store(g, this.saved) }
    }
    if (arrived(state)) { this.finishRoom(); return }
    if (this.missed && !state.crown && this.missed === 'crown') this.missed = null
    w.talk.prepare(this.advice())
    const overCrown = s.missed.includes('crown') && s.through !== 'crown'
    if (overCrown) {
      w.talk.remark(L.kral.crownless, 12)
      state.pos = s.from
      void r.run(s.from)
    }
    if (first) w.talk.instruct(first === 'crown' ? L.tipi.crown : this.advice(), { queue: true })
    this.patience(second ? 0.6 : HELP)
    // Nobody can guess that two waves make a bigger one, so the stairs show it after the first miss.
    if (first && this.best === 4) g.after(0.6, () => this.show())
  }
  private finishRoom(): void {
    this.open = false
    const late = !this.w.king.crowned
    if (!late) { this.done(); return }
    // The crown waits on Rıfkı's head, or is still on its way there.
    void this.g.until(() => !this.room.crown!.visible || !this.room.crown!.data.flying).then(async () => { await this.g.wait(0.25); await this.crownFromRifki(); this.done() })
  }

  // ------------------------------------------------------------------ touches and poses

  private hopped(): void { if (this.open || this.r.parked) this.w.talk.remark(L.rifki.hop, 11) }
  /** Patting the tassel is fun once. From the second time on the child is shown what else it can do. */
  private tickle(row: number): void {
    const { w, g } = this
    if (this.hanging || this.r.doing !== 'sit') return
    w.king.tickle(); g.sfx('kikir', { vol: 0.8 })
    if (row === 1) { w.talk.remark(L.kral.tickled, 30); return }
    if (g.clock.now - this.taught > 12 && !w.talk.teaching) { this.taught = g.clock.now; w.talk.instruct(L.tipi.start) }
    void g.showHint()
  }
  private touchKing(): void {
    const { w, r, g } = this, nr = ++this.pokes
    w.king.jolt(220)
    if (r.doing === 'sit') { w.king.pose('pointBack', 0.18); g.after(1.3, () => { if (nr === this.pokes && r.doing === 'sit' && w.king.name === 'pointBack') w.king.pose(this.restPose()) }) }
    void w.king.body.squash(0.16); g.sfx('squeak', { pitch: 0.7 })
    w.talk.remark(L.kral.notMe, 7)
    w.lift.beckon()
    // He has said it and pointed there; now the hand shows it, as soon as the finger is away.
    if (nr % 3 === 0) g.after(0.4, () => this.show())
  }
  private onSize(size: Size | null): void {
    const { w, r } = this, { king } = w
    if (size === null) { this.room?.shine(null, false); king.relax(); return }
    w.sound.swell(size)
    if (this.hanging || r.doing === 'busy') return
    const right = this.nr > 0 && !!this.missed && this.open && size > 0 && size === Math.min(3, this.best)
    this.room.shine(this.missed, right)
    if (right) { king.express('joy', 30); this.g.note('bell', 88, { vol: 0.12 }) } else king.express((['smile', 'smile', 'happy', 'wow', 'wow'] as const)[size], 30)
  }
  /** A room opens without words: his pose shows what is in the way. */
  private restPose(): ReturnType<Ride['rest']> {
    const { plan, r } = this, { state } = r
    if (!this.nr || r.parked || !this.open) return 'sit'
    if (state.crown) return 'point'
    const next = Math.min(...[plan.arch?.gap, plan.step?.gap].filter((gap): gap is number => !!gap && gap > state.pos))
    if (next === plan.arch?.gap) return plan.arch.high ? 'duckOne' : 'duck'
    if (next === plan.step?.gap) return state.pos === next - 1 && state.misses.step ? 'giveUp' : 'stretch'
    return 'sit'
  }

  // ------------------------------------------------------------------ help

  private get best(): Size { return this.nr ? rightLift(this.plan, this.r.state) : 2 }
  /** The kit's hand comes by itself after so many quiet seconds. It can't show two quick lifts; `live` does that. */
  private patience(sec: number): void { this.g.hintAfter = this.best === 4 ? Infinity : sec }
  /** The hand, now. */
  private show(): void {
    const { w, r } = this
    if (this.best !== 4 || r.canMerge) { void this.g.showHint(); return }
    if (this.move()) void this.twice.show(w.p.knot, w.lift.goal(3))
  }
  private help(): boolean {
    // He has just said it; by himself he says it again only after a while.
    this.idle = NUDGE - 6
    if (!this.open || this.best !== 4) return false
    this.w.talk.instruct(this.advice()); this.show()
    return true
  }
  private advice(): string { return this.nr ? L.tipi.lift[this.best as 1 | 2 | 3 | 4] : L.tipi.start }
  private move(): Move | null {
    const { w, r } = this
    if (!this.open || w.lift.active) return null
    const again = this.best === 4 && r.canMerge
    if (!again && !this.hanging && (r.doing !== 'sit' || r.rolling)) return null
    return { path: [{ ...w.p.knot }, w.lift.goal(Math.min(3, this.best) as Size)] }
  }
  private live(dt: number): void {
    const { w, r } = this
    this.room?.live()
    if (this.twice.on && (w.quiet < 0.05 || !this.move())) this.twice.hide()
    if (!this.open || w.quiet < 0.05 || w.lift.active || (r.doing !== 'sit' && !this.hanging) || r.rolling) { this.idle = 0; return }
    const before = this.idle
    this.idle += dt
    if (before < NUDGE && this.idle >= NUDGE) { w.lift.beckon(); w.lift.beckon(); if (!this.hanging) w.king.pose(this.nr ? this.restPose() : 'pointBack', 0.2) }
    if (before < HELP && this.idle >= HELP) { w.talk.instruct(this.advice()); if (this.best === 4) this.show(); this.idle = NUDGE - 6 }
  }
}
