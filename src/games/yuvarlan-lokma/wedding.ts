import { type Game, type Move, type Pt } from '../../kit'
import type { Bench } from './bench'
import { Act, perform } from './gags'
import type { Guest } from './guest'
import { layoutOf } from './layout'
import { L } from './lines'
import { P } from './palette'
import type { Part } from './parts'
import { isSilly } from './plan'
import { hall } from './scenery'
import type { Stand } from './stand'
import type { ThingId } from './things'
import { NOTES, playNote, STEPS } from './tune'

/** Degrees per unit of the finger; degrees per second when nobody touches the plate. */
const PER_UNIT = 0.35, DRIFT = 12
/** Seconds: from when on the joke may come, when it comes in any case, and how long without a touch until the end. */
const JOKE_FROM = 8, JOKE_LATEST = 16, QUIET_END = 12

/** The cake stand fills the stage. The child spins it, and the guests dance in exactly what they were rolled in. */
export async function wedding(g: Game, stand: Stand, bench: Bench, golden: boolean): Promise<void> {
  const party = new Party(g, stand, golden)
  bench.close()
  g.music(null)
  bench.talk.say('tipi', L.tipi.wedding)
  await party.open()
  g.earn()
  await party.dance()
}

class Party {
  private speed = DRIFT * 3
  private since = 0
  private quiet = 0
  private finger: { start: Pt; last: Pt; moved: number; at: number } | null = null
  private acts = new Map<Guest, Act>()
  private nextGag = new Map<Guest, number>()
  private inFront = -1
  private joke: 'waiting' | 'on' | 'told' = 'waiting'
  private step = 0
  private flakes = 0
  private ready = false
  private over = false
  private time = 0

  constructor(private g: Game, private stand: Stand, private golden: boolean) {}

  /** The shop fades into the night sky while the stand grows. */
  async open(): Promise<void> {
    const { g, stand } = this, sky = g.add(hall(g, this.golden), { layer: 'back', inert: true, alpha: 0 })
    const look = () => { const w = layoutOf(g).wedding; stand.reshape(w.tall ? { ry: 120, tiers: 2, foot: 84, guests: 1.14, seat: 240 } : { ry: 84, tiers: 1, foot: 84, guests: 1.06, seat: 266 }); return w }
    const w = look()
    if (this.golden) stand.gild()
    g.sfx('magic'); g.sfx('slideUp', { vol: 0.5 })
    for (const s of stand.guests) { s.setFace('joy'); s.pose = { rest: 'feet', dir: 1 } }
    void sky.to({ alpha: 1 }, { d: 0.9, ease: 'inOut' })
    void g.tween(stand, { turn: stand.turn + 360 }, { d: 1.5, ease: 'inOut' })
    await stand.group.to({ x: w.x, y: w.y, scale: w.scale }, { d: 1.2, ease: 'back' })
    g.background(g => hall(g, this.golden)); sky.remove()
    g.onLayout(() => { const p = look(); stand.group.stop().at(p.x, p.y); stand.group.scale = p.scale })
    await g.wait(0.3)
    g.surface({ down: p => this.down(p), move: (p, q) => this.move(p, q), up: (_, cancelled) => this.up(cancelled) })
    g.onHelp(() => { void g.say(L.tipi.wedding); this.ghost = true; void g.showHint(); this.ghost = false; return true })
    g.hintAfter = 5
    g.nextMove(() => (this.ghost || (this.ready && this.joke === 'waiting' && Math.abs(this.speed) < 70) ? this.spinMove() : null))
    this.ready = true
  }
  private ghost = false
  private spinMove(): Move { const { g } = this, y = g.pos(590, 800); const [a, b] = this.speed < 0 ? [0.78, 0.22] : [0.22, 0.78]; return { drag: [{ x: g.W * a, y }, { x: g.W * b, y }] } }

  async dance(): Promise<void> {
    const off = this.g.tick(dt => this.tick(dt))
    while (this.joke !== 'told' || this.quiet < QUIET_END) await this.g.wait(0.1)
    this.over = true
    await this.bumpBottoms()
    off()
  }

  // ------------------------------------------------------------------ every frame

  private tick(dt: number): void {
    const { stand } = this
    this.time += dt; this.since += dt; this.quiet = this.playing ? 0 : this.quiet + dt
    if (this.joke === 'on') {
      this.speed = 0
      stand.turn += (this.frontTurn() - stand.turn) * Math.min(1, dt * 6)
    } else if (this.playing) this.speed *= Math.exp(-dt * 8)
    else {
      const rest = this.over ? 0 : DRIFT * (this.speed < 0 ? -1 : 1)
      this.speed += (rest - this.speed) * (1 - Math.exp(-dt * 0.9))
      stand.turn += this.speed * dt
    }
    const fast = Math.min(1, Math.abs(this.speed) / 260)
    this.play(dt, fast); this.snow(dt, fast); this.sway(fast)
    if (this.joke === 'on' || this.over) return
    const front = stand.guests.findIndex((_, i) => stand.seat(i).depth > 0.94)
    if (front >= 0 && front !== this.inFront) {
      this.inFront = front
      const guest = stand.guests[front]
      if (this.joke === 'waiting' && this.since > JOKE_FROM && Math.abs(this.speed) < 240 && this.sillyOn(guest)) return void this.tellJoke(guest)
      if (Math.abs(this.speed) < 170) this.show(guest)
    }
    if (this.joke === 'waiting' && this.since > JOKE_LATEST && !this.playing) void this.tellJoke(stand.guests.find(s => this.sillyOn(s)) ?? stand.guests[Math.max(0, front)])
  }
  /** The turn that puts the guest who is being copied to the left of the couple, so that nobody stands in front of them. */
  private frontTurn(): number { const want = -62 - 120 * this.inFront; return want + Math.round((this.stand.turn - want) / 360) * 360 }
  /** The wedding tune in 9/8, as fast as the plate. */
  private play(dt: number, fast: number): void {
    const { g, stand } = this, before = this.step
    this.step += dt * (4.4 + fast * 5)
    for (let s = Math.ceil(before); s < this.step; s++) {
      const at = s % STEPS, beat = s % 9, n = NOTES.find(n => n.step === at)
      if (n) { const who = stand.guests[Math.max(0, this.inFront)]?.who ?? 'lokma'; playNote(g, who, n.midi, { music: true, vol: 0.85 }); g.note('accordion', n.midi - 12, { music: true, vol: 0.28, dur: n.len * 0.2 }) }
      if (beat === 0 || beat === 6) g.note('darbuka', 43, { music: true, vol: 0.6 })
      else if (beat === 2 || beat === 4 || beat === 8) g.note('darbuka', 60, { music: true, vol: 0.34 })
      g.note('shaker', 60, { music: true, vol: 0.16 })
    }
  }
  private snow(dt: number, fast: number): void {
    const { g } = this, v = g.view
    this.flakes += dt * (9 + fast * 30)
    while (this.flakes > 1) {
      this.flakes--
      g.burst(v.x + g.rnd.next() * v.w, v.y - 12, { n: 1, shape: this.golden && g.rnd.chance(0.3) ? 'star' : 'dot', colors: this.golden ? [P.gold, P.gold2, '#fff6d8'] : ['#fff', '#f3ecff', '#ffe9f1'], power: 60, gravity: 190 + g.rnd.next() * 120, life: 6.5, size: 11 + g.rnd.next() * 9 })
    }
  }
  /** Whoever is not showing off dances to the tune. */
  private sway(fast: number): void {
    const beat = (this.step / 9) * 4 * Math.PI
    for (const [i, s] of this.stand.guests.entries()) {
      if (this.acts.has(s)) continue
      const a = s.anim
      a.up = Math.abs(Math.sin(beat + i)) * (9 + fast * 16); a.turn = Math.sin(beat + i) * (5 + fast * 6) - Math.sign(this.speed) * fast * 9
      a.arms += ((fast > 0.35 ? 1 : 0.12) - a.arms) * 0.1
    }
  }

  // ------------------------------------------------------------------ gags

  /** What the couple could copy: something in a silly place. Their own hats are on their heads already, so that would be no news. */
  private sillyOn(s: Guest): Part | null {
    const parts = s.worn.filter(w => w.part !== 'head' && isSilly(w.thing.id, w.part)).map(w => w.part)
    return parts.includes('popo') ? 'popo' : parts[0] ?? null
  }
  private show(s: Guest, part?: Part): Promise<void> {
    const list = s.worn, n = this.nextGag.get(s) ?? 0, w = part ? list.find(w => w.part === part) : list[n % list.length]
    this.nextGag.set(s, n + 1)
    this.acts.get(s)?.stop()
    s.settle(0.1); s.calmFace()
    if (!w) return Promise.resolve()
    const act = new Act(this.g, s)
    this.acts.set(s, act)
    return perform(act, { part: w.part, id: w.thing.id as ThingId, sec: 1.2, slide: 46, towards: 1 }).then(() => { if (this.acts.get(s) === act) this.acts.delete(s) })
  }
  /** The couple stare at the guest in front, and a moment later this is the fashion. */
  private async tellJoke(guest: Guest): Promise<void> {
    const { g, stand } = this, part = this.sillyOn(guest) ?? guest.worn[guest.worn.length - 1].part
    this.joke = 'on'; this.inFront = stand.guests.indexOf(guest)
    stand.spotlight(true)
    for (const f of stand.couple) { f.mood('wow'); void f.sprite.squash(0.16) }
    g.sfx('hmm', { pitch: 1.4 })
    void this.show(guest, part)
    await g.wait(1.25)
    void g.say(L.cift.copy); g.sfx('boing', { pitch: 1.4 })
    await Promise.all(stand.couple.map(async (f, i) => {
      await g.wait(i * 0.12)
      f.mood('joy')
      const to = f.spot(part)
      void f.hat.to({ rot: to.rot + (i ? -360 : 360) }, { d: 0.55, ease: 'inOut' })
      await f.hat.leap(to.x, to.y, { d: 0.55, height: 90 })
      f.wear(part); g.sfx('sap', { pitch: 1.3 })
    }))
    await g.wait(0.15)
    await Promise.all(stand.couple.map((f, i) => g.wait(i * 0.35).then(() => f.copy(part))))
    g.sfx('alkis'); g.burst(g.W / 2, stand.toStage({ x: 0, y: -250 }).y, { n: 24, shape: ['heart', 'star'], colors: ['#ff9fb9', P.gold2, '#fff'], power: 420, size: 20 })
    for (const s of stand.guests) if (s !== guest) s.flash('joy', 1.5)
    stand.spotlight(false)
    this.joke = 'told'; this.quiet = Math.min(this.quiet, 4); this.speed = DRIFT * 2
    g.progress(4, 4)
  }
  /** The last dance: everybody turns round and bumps bottoms. */
  private async bumpBottoms(): Promise<void> {
    const { g, stand } = this
    for (const a of this.acts.values()) a.stop()
    const acts = stand.guests.map(s => { const a = new Act(g, s); this.acts.set(s, a); s.settle(0.1); s.setFace('joy'); return a })
    // One in front, two at the sides: everybody can be seen.
    this.speed = 0
    void g.tween(stand, { turn: Math.round(stand.turn / 120) * 120 }, { d: 0.6, ease: 'inOut' })
    await g.wait(0.45)
    for (let i = 0; i < 2; i++) {
      for (const f of stand.couple) void f.sprite.to({ x: f.side * 84, rot: 0 }, { d: 0.22 })
      await Promise.all(acts.map(a => a.to({ turn: 46, plant: 1, up: 0, sy: 0.92, sx: 1.05, arms: 0.4 }, 0.26, 'back')))
      for (const f of stand.couple) void f.sprite.to({ x: f.side * 40, rot: f.side * 8 }, { d: 0.12, ease: 'in' })
      await Promise.all(acts.map(a => a.to({ turn: 70, up: 34, sy: 1.06, sx: 0.96 }, 0.12)))
      g.sfx('gum', { pitch: 1.1 + i * 0.15 }); g.note('darbuka', 43, { vol: 0.8 })
      for (const s of stand.guests) { const p = stand.toStage(s.partPoint('popo', 40)); g.burst(p.x, p.y, { n: 8, shape: 'star', colors: [P.gold, '#fff', '#ff9fb9'], power: 300, size: 16, life: 0.6 }) }
      await Promise.all(acts.map(a => a.to({ up: 0 }, 0.14, 'in')))
    }
    await Promise.all(acts.map(a => a.to({ turn: 0, plant: 0, sx: 1, sy: 1, arms: 1 }, 0.3, 'back')))
  }

  // ------------------------------------------------------------------ touch

  /** A finger holds or turns the plate. A thumb that only lies on the glass does not: many a child holds the phone in both hands and just watches. */
  private get playing(): boolean { return !!this.finger && this.g.input.busy }
  private down(p: Pt): void { this.quiet = 0; this.finger = { start: p, last: p, moved: 0, at: this.time }; this.g.fx.ring(p.x, p.y, 54, '#fff', 0.35); this.g.sfx('tap', { vol: 0.5 }) }
  private move(p: Pt, prev: Pt): void {
    const f = this.finger
    if (!f || !this.playing) return
    f.moved += Math.hypot(p.x - prev.x, p.y - prev.y)
    if (f.moved < 12 || this.joke === 'on' || this.over) return
    const dx = p.x - prev.x, dt = Math.max(0.008, this.time - f.at)
    this.stand.turn += dx * PER_UNIT
    if (this.time > f.at) { this.speed += ((dx * PER_UNIT) / dt - this.speed) * 0.45; f.at = this.time }
    this.speed = Math.max(-420, Math.min(420, this.speed))
  }
  private up(cancelled: boolean): void {
    const f = this.finger
    this.finger = null
    // A thumb that gives way to another finger has not tapped.
    if (!f || cancelled || f.moved >= 14 || this.over) return
    const { stand, g } = this, hits = stand.guests.map((s, i) => { const c = stand.toStage(s.centre()); return { s, d: Math.hypot(c.x - f.start.x, c.y - f.start.y), depth: stand.seat(i).depth } })
      .filter(h => h.d < 125 * stand.group.scale).sort((a, b) => b.depth - a.depth)
    if (hits[0]) {
      g.sfx('kikir', { pitch: 1 + g.rnd.next() * 0.3 })
      // While the couple copy the fashion nobody steals their show, but everybody is ticklish.
      if (this.joke === 'on') hits[0].s.flash('joy', 0.8); else void this.show(hits[0].s)
      return
    }
    const at = { x: (f.start.x - stand.group.x) / stand.group.scale, y: (f.start.y - stand.group.y) / stand.group.scale }
    if (Math.abs(at.x) < 150 && at.y > -420 && at.y < 30) { g.sfx('ding'); stand.clap(); return }
    g.burst(f.start.x, f.start.y, { n: 8, shape: 'dot', colors: this.golden ? [P.gold, P.gold2] : ['#fff', '#ffe9f1'], power: 220, gravity: 160, size: 14 })
  }
}
