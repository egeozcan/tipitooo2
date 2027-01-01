import { C, type Game, type Pt, type Sprite } from '../../kit'
import { Actor } from './actor'
import { put, type Body } from './body'
import { Bubble } from './bubble'
import { BrowToy, type Wearer } from './browtoy'
import { Cord, Curtain, type Poster } from './curtain'
import { GUESTS } from './guests'
import { JOINS } from './joins'
import { layout, type Lay } from './layout'
import { L } from './lines'
import { LUMPS } from './lumps'
import { Machine } from './machine'
import { SPARKS, P } from './palette'
import { podiumArt, scenery } from './scenery'
import { Sound } from './sound'
import { Speech } from './speech'
import { THINGS } from './things'
import { isLump, wordOf, type Letter, type Lump, type Thing, type Who, type Word } from './words'
import { ZUHTU } from './zuhtu'

/** What happens to a word is decided by the part of the evening: a round with a wish, or the free stage. */
export interface Mode {
  /** The letter has left the gap or was replaced. */
  gone: () => void
  /** POF. */
  word: (w: Word) => void
  /** The reel was touched. */
  ending: () => void
  /** Seconds an empty AY waits before the moon comes down, or null for never. */
  moonAfter: () => number | null
  tapPile: () => void
  tapGuest: () => void
  tapSide: () => void
}
const NOBODY: Mode = { gone: () => {}, word: () => {}, ending: () => {}, moonAfter: () => null, tapPile: () => {}, tapGuest: () => {}, tapSide: () => {} }

/** The theatre with everybody in it. Rounds and the free stage play on it; where things stand always follows from its state. */
export class World {
  l: Lay
  mode: Mode = NOBODY
  readonly snd: Sound
  readonly say: Speech
  readonly machine: Machine
  readonly zuhtu: Actor
  readonly bubble: Bubble
  readonly brow: BrowToy
  readonly curtain: Curtain
  readonly cord: Cord
  guest: Actor | null = null
  who: Who | null = null
  /** On the podium: a thing, a pile or a lump. And what the sign said for it. */
  pile: Actor | null = null
  /** Waiting at the side. */
  side: Actor | null = null
  /** Changes with every swap of a letter: whatever was going on for the word before must stop. */
  version = 0
  onCurtain: () => void = () => {}
  onPoster: (p: Poster, s: Sprite) => void = () => {}
  onCord: () => void = () => {}
  private boards: Sprite
  private podium: Sprite
  private hole: Sprite
  private things: Sprite; private crew: Sprite; private sides: Sprite; private smoke: Sprite
  private lastPof = -9
  private busyUntil = 0
  private empty = 0
  /** Seconds since the last touch during which nothing moved and nobody spoke. */
  quiet = 0
  touches = 0
  private results = 0
  private lifts: number[] = []
  private hatJump = { y: 0, rot: 0 }

  constructor(readonly g: Game) {
    this.l = layout(g.portrait)
    g.background(() => scenery(g, layout(g.portrait)))
    this.snd = new Sound(g)
    this.say = new Speech(g)
    // Whatever no sprite takes: the floor says güm, the velvet ripples.
    g.surface({ yields: true, down: p => this.tapScenery(p) })
    this.boards = g.add('')
    this.sides = g.add('', { parent: this.boards })
    this.podium = g.add(podiumArt(), { parent: this.boards, inert: true })
    this.hole = g.add('', { parent: this.boards, inert: true })
    g.defs('<clipPath id="muz-buz-tuz-hole"><rect x="-600" y="-1600" width="1200" height="1608"/></clipPath>')
    this.hole.el.setAttribute('clip-path', 'url(#muz-buz-tuz-hole)')
    this.crew = g.add('', { parent: this.boards })
    this.things = g.add('', { parent: this.boards })
    this.smoke = g.add('', { parent: this.boards, inert: true })
    this.bubble = new Bubble(g, this.boards)
    this.zuhtu = new Actor(g, this.crew, ZUHTU, this.l.zuhtu)
    this.zuhtu.rider.idle('breathe')
    const velvet = g.add('')
    this.curtain = new Curtain(g, velvet, this.snd, () => { this.touch(); this.onCurtain() }, (p, s) => this.onPoster(p, s))
    const front = g.add('')
    this.cord = new Cord(g, front, { pulled: () => this.onCord(), tugged: () => void this.curtain.dip(), touch: () => this.touch() })
    this.machine = new Machine(g, front, this.snd, {
      swap: (letter, sec) => this.swap(letter, sec),
      tapEnding: () => this.mode.ending(),
      touch: () => this.touch(),
      hat: () => ({ x: this.zuhtu.place.x, y: this.zuhtu.place.y - 262 }),
    })
    const top = g.add('')
    this.brow = new BrowToy(g, top, {
      wearers: () => this.wearers(), lift: up => this.lift(up), drop: up => this.onDrop(up), landed: (a, hard) => this.browLanded(a, hard), touch: () => this.touch(),
    })
    this.tappable(this.zuhtu, () => this.tapZuhtu())
    g.tap(this.bubble.sprite, () => { this.touch(); this.mode.tapGuest() })
    g.onLayout(() => this.relayout())
    g.tick(dt => this.tick(dt))
  }

  // ------------------------------------------------------------------ place and time

  private relayout(): void {
    const l = (this.l = layout(this.g.portrait))
    this.podium.at(l.podium.x, l.podium.y); this.hole.at(l.podium.x, l.podium.y)
    this.machine.relayout(l); this.bubble.relayout(l); this.curtain.relayout(l); this.cord.relayout(l)
    if (this.brow.peep) { this.brow.peep = l.peep; this.brow.sprite.stop().at(l.peep.x, l.peep.y) }
    for (const [a, at] of [[this.zuhtu, l.zuhtu], [this.guest, l.guest], [this.pile, l.podium], [this.side, l.side]] as const) if (a) { this.g.clock.stop(a.place); a.stand(at) }
    this.zuhtu.root.scale = l.zuhtu.s
    if (this.guest) this.guest.root.scale = l.guest.s
    this.refit(0)
  }
  /** Pile and side pile shrink or grow into their frames. */
  refit(d = 0.3): void {
    const { l } = this, size = (a: Actor | null, w: number, h: number) => { if (a) { const s = a.fit(w, h); if (d) void a.root.to({ scale: s }, { d }); else { a.root.stop(); a.root.scale = s } } }
    size(this.pile, l.pile.w, l.pile.h); size(this.side, l.side.w, l.side.h)
  }
  busy(sec: number): void { this.busyUntil = Math.max(this.busyUntil, this.g.clock.now + sec) }
  get isBusy(): boolean { return this.g.clock.now < this.busyUntil || this.machine.spinning }
  /** A finger has touched something. Returns true if the touch is used up already (it opened the curtain). */
  touch = (): boolean => {
    this.quiet = 0; this.touches++
    if (!this.curtain.closed) return false
    this.onCurtain()
    return false
  }
  private tick(dt: number): void {
    const { g } = this
    if (g.input.busy || g.isTalking || this.isBusy) this.quiet = Math.min(this.quiet, g.input.busy ? 0 : this.quiet); else this.quiet += dt
    // AY is a word without any letter: after a while the moon comes down by itself.
    const wait = this.mode.moonAfter()
    if (this.machine.letter || this.machine.ending !== 'AY' || wait == null || this.machine.held || this.machine.spinning || this.pending) this.empty = 0
    else if (!g.isTalking) { this.empty += dt; if (this.empty > wait) { this.empty = 0; this.version++; this.reveal('ay') } }
    // The stage follows the eyebrow: everybody a moment after his neighbour.
    this.lifts.unshift(this.raised); this.lifts.length = Math.min(this.lifts.length, 60)
    const late = (i: number) => this.lifts[Math.min(this.lifts.length - 1, Math.round((i * 0.06) / Math.max(0.008, dt)))] ?? 0
    if (this.raised > 0 || this.lifts.some(v => v > 0)) {
      this.order().forEach((a, i) => { a.lift = late(i) * 100; a.stand(a.place) })
      this.podium.y = this.l.podium.y - late(1) * 60
    }
  }
  private raised = 0
  private order(): Actor[] {
    const from = this.brow.on?.place.x ?? 0
    return [this.zuhtu, this.pile, this.guest, this.side].filter(a => !!a).sort((a, b) => Math.abs(a.place.x - from) - Math.abs(b.place.x - from))
  }

  // ------------------------------------------------------------------ the sign speaks

  private pending: (() => void) | null = null
  private swap(letter: Letter | null, sec: number): void {
    const { g } = this, v = ++this.version
    this.pending?.(); this.pending = null
    this.empty = 0
    if (!letter) { this.mode.gone(); return }
    const word = wordOf(letter, this.machine.ending)
    if (!word) return
    g.after(sec, () => { if (v === this.version) this.mode.gone() })
    const at = Math.max(sec + 0.32, this.lastPof + 0.6 - g.clock.now)
    this.busy(at + 0.5)
    this.pending = g.after(at, () => { this.pending = null; if (v === this.version) this.reveal(word) })
  }
  private reveal(word: Word): void {
    this.lastPof = this.g.clock.now
    this.machine.lights(1)
    this.snd.rhyme(this.machine.letter, this.machine.ending)
    const v = this.version
    if (word !== 'kaş') this.say.word(L.tipi.words[word], () => v === this.version)
    this.mode.word(word)
  }
  wordNow(): Word | null { return wordOf(this.machine.letter, this.machine.ending) }

  // ------------------------------------------------------------------ podium

  /** Smoke: five puffs that swell and drift apart. */
  puff(at: Pt, size = 1, n = 7): void {
    const { g } = this
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.4, r = g.rnd.float(34, 62) * size
      const s = g.add(`<circle r="${r.toFixed(0)}" fill="${i % 3 ? P.smoke : '#F2E2C4'}"/>`, { parent: this.smoke, x: at.x + Math.cos(a) * 26 * size, y: at.y + Math.sin(a) * 20 * size, scale: 0.3 })
      void s.to({ x: at.x + Math.cos(a) * 128 * size, y: at.y + Math.sin(a) * 92 * size - 16 }, { d: 0.5 })
      void s.to({ scale: 1.1 }, { d: 0.16 }).then(() => s.to({ scale: 0 }, { d: 0.36, ease: 'in' })).then(() => s.remove())
    }
  }
  /** POF: something new stands on the podium. */
  pof(word: Thing | Lump): Actor {
    const { g, l } = this, body: Body = isLump(word) ? LUMPS[word] : THINGS[word]
    this.sink()
    const a = (this.pile = new Actor(g, this.things, body, { ...l.podium, s: 0 }))
    a.root.data.word = word
    const s = a.fit(l.pile.w, l.pile.h)
    this.snd.pof()
    this.puff({ x: l.podium.x, y: l.podium.y - 110 }, 1.15)
    g.burst(l.podium.x, l.podium.y - 130, { n: 12, colors: SPARKS, shape: ['star', 'paper'], power: 460, life: 0.7 })
    a.root.sx = s * 0.5
    void a.root.to({ sx: s * 1.12, sy: s * 1.2 }, { d: 0.17, ease: 'out' }).then(() => { if (this.pile === a) void a.root.to({ scale: s }, { d: 0.42, ease: 'elastic' }) })
    this.tappable(a, () => { if (a === this.pile) this.mode.tapPile(); else if (a === this.side) this.mode.tapSide() })
    this.snd.land(word, 0.6)
    this.stir()
    return a
  }
  /** Everybody jumps a little. */
  private stir(): void {
    this.jolt()
    this.zuhtu.clear(); this.zuhtu.setPose('shocked'); this.flipHat()
    if (this.guest) void this.guest.rider.hop(18, 0.3)
  }
  /** The thing on the podium goes down through the trap. */
  sink(d = 0.2): void {
    const a = this.pile
    if (!a) return
    this.pile = null
    a.loud = false
    a.root.stop(); a.root.moveTo(this.hole)
    a.lift = 0; a.stand({ x: 0, y: 0 })
    void a.walk({ x: 0, y: 420 }, d * 1.5, 'in').then(() => a.remove())
    void a.root.to({ sx: a.root.sx * 1.12, sy: a.root.sy * 0.8 }, { d: d * 0.5 })
    this.g.sfx('slideDown', { pitch: 1.5, vol: 0.35 })
  }
  tappable(a: Actor, fn: () => void): void { this.g.tap(a.root, () => { this.touch(); fn() }); a.root.data.tap = fn }
  /** The podium gets a knock from below. */
  jolt(): void { void this.podium.squash(0.12); void this.machine.endingSprite }

  // ------------------------------------------------------------------ people

  private flipHat(): void {
    const k = this.hatJump, set = () => this.zuhtu.rider.$('.hat')?.setAttribute('transform', `translate(0 ${k.y.toFixed(1)}) rotate(${k.rot.toFixed(1)})`)
    void this.g.tween(k, { y: -64, rot: 24 }, { d: 0.2, onUpdate: set }).then(() => this.g.tween(k, { y: 0, rot: 0 }, { d: 0.34, ease: 'bounce', onUpdate: set }))
  }
  private tapZuhtu(): void {
    const { g } = this
    if (this.zuhtu.joins.length || this.brow.on === this.zuhtu) { for (const j of this.zuhtu.joins) this.zuhtu.again(j); void this.zuhtu.rider.pop(1.12); return }
    this.zuhtu.setPose('magic'); void this.zuhtu.rider.squash(-0.1)
    this.snd.fis()
    const { x, y } = this.zuhtu.place
    g.burst(x + 82, y - 205, { n: 7, colors: [C.lemon, P.smoke, C.coral], shape: 'star', power: 170, life: 0.6, size: 12 })
    if (!g.isTalking) this.say.soon(L.zuhtu.spell, 0.5)
    const v = this.version
    g.after(1.3, () => { if (v === this.version && !this.zuhtu.joins.length) this.zuhtu.setPose('idle') })
  }
  /** What a thing does to somebody. A little one flies over first, so that everybody sees where it comes from. */
  async fly(id: Thing, to: Actor): Promise<void> {
    const { g } = this, j = JOINS[id], from = { x: this.l.podium.x, y: this.l.podium.y - 90 }, k = to.root.scale
    const s = g.add(j.under ? put(0, 20, j.under.back + (j.under.front ?? ''), 'scale(.6)') : put(0, 40, THINGS[id].draw(null, 'idle'), 'scale(.4)'), { parent: this.smoke, x: from.x, y: from.y, scale: 0.4 })
    void s.to({ scale: 1, rot: to.place.x < from.x ? -360 : 360 }, { d: 0.26, ease: 'linear' })
    g.sfx('swish')
    await s.leap(to.place.x, to.place.y - (j.under ? 20 : to.body.h * k * 0.92), { d: 0.28, height: 60 })
    s.remove()
  }
  /** Zühtü gets it. Cut short whenever a new letter comes. */
  async trick(id: Thing): Promise<void> {
    const { g, zuhtu: z, l } = this, v = this.version, over = () => v !== this.version
    this.busy(2.9)
    await g.wait(0.42); if (over()) return
    if (id === 'buz') {
      await this.slideOffIce(over)
    } else {
      await this.fly(id, z); if (over()) return
      z.setPose(id === 'muz' || id === 'yay' || id === 'fil' || id === 'tay' || id === 'taş' ? 'shocked' : 'idle')
      z.join(id)
      if (id === 'muz') this.flipHat()
      this.snd.land(id, 0.5)
      await g.wait(id === 'muz' ? 1.35 : 1.75); if (over()) return
      z.clear()
    }
    if (over()) return
    z.setPose('proud'); void z.rider.pop(1.1)
    g.burst(l.zuhtu.x, l.zuhtu.y - 210, { n: 8, colors: [C.lemon, P.gold], shape: 'star', power: 220, life: 0.6 })
    if (this.results++ < 2 || this.results % 3 === 0) this.say.soon(L.zuhtu.pleased, 0.8)
    await g.wait(1.5); if (over()) return
    z.setPose('idle')
  }
  /** He leans on the big cube, oh so casually, and slides off: vıjjt … pat. */
  private async slideOffIce(over: () => boolean): Promise<void> {
    const { g, zuhtu: z, l } = this, home = l.zuhtu, edge = { x: l.podium.x - 152, y: l.podium.y + 22 }
    z.setPose('proud')
    await z.hopTo({ x: edge.x, y: edge.y }, 50, 0.3); if (over()) return this.back()
    await z.rider.to({ rot: 17 }, { d: 0.2, ease: 'back' }); await g.wait(0.12); if (over()) return this.back()
    z.setPose('shocked'); this.flipHat()
    g.noise({ type: 'highpass', from: 1400, to: 5600, dur: 0.5, vol: 0.16, attack: 0.1 }); g.sfx('slideDown', { vol: 0.7 })
    void z.walk({ x: home.x - 6, y: home.y + 8 }, 0.42, 'in')
    await z.root.to({ rot: -84 }, { d: 0.42, ease: 'in' })
    this.snd.pat(); void z.rider.squash(0.3)
    this.puff({ x: home.x - 70, y: home.y - 6 }, 0.42, 5)
    await g.wait(0.5); if (over()) return this.back()
    await this.back()
  }
  private async back(): Promise<void> {
    const { zuhtu: z, l } = this
    void z.rider.to({ rot: 0 }, { d: 0.15 })
    void z.walk(l.zuhtu, 0.25)
    await z.root.to({ rot: 0 }, { d: 0.28, ease: 'back' })
  }
  /** Nobody knows what a Fuz is. It bows, pops, and its letter falls out. */
  async lump(id: Lump): Promise<void> {
    const { g, zuhtu: z } = this, v = this.version, over = () => v !== this.version, a = this.pile
    this.busy(3.1)
    g.sfx('vahvah', { vol: 0.9 })
    a?.rider.idle(id === 'vil' ? 'sway' : 'breathe', id === 'day' ? 2.4 : 3.2, id === 'vil' ? 0.24 : 0.7)
    await g.wait(1.35); if (over() || !a) return
    a.setMood('happy'); void a.rider.to({ rot: 24 }, { d: 0.25 }).then(() => a.rider.to({ rot: 0 }, { d: 0.3, ease: 'back' }))
    z.setPose('proud'); this.say.soon(L.zuhtu.lump, 0.7)
    await g.wait(1.25); if (over()) return
    this.pile = null
    g.sfx('pop', { pitch: 0.7 })
    this.puff({ x: this.l.podium.x, y: this.l.podium.y - 90 }, 0.8, 6)
    void a.root.to({ sx: 1.5, sy: 1.5, alpha: 0 }, { d: 0.14 }).then(() => a.remove())
    this.machine.eject(true)
    z.setPose('idle')
  }

  // ------------------------------------------------------------------ guests

  async enter(who: Who): Promise<Actor> {
    const { g, l } = this
    await this.leave()
    this.who = who
    const a = (this.guest = new Actor(g, this.crew, GUESTS[who], { x: l.W + 330, y: l.guest.y, s: l.guest.s }))
    a.setPose('want'); a.rider.idle('breathe')
    this.tappable(a, () => this.mode.tapGuest())
    g.sfx('swish', { pitch: 0.8 })
    void a.rider.wobble(-16)
    await a.walk(l.guest, 0.45, 'back')
    return a
  }
  async leave(): Promise<void> {
    const a = this.guest
    if (!a) return
    this.guest = null; this.who = null
    a.loud = false
    this.brow.desert(a, this.zuhtu)
    await a.walk({ x: this.l.W + 340, y: a.place.y }, 0.35, 'in')
    a.remove()
  }

  // ------------------------------------------------------------------ eyebrow and floor

  private wearers(): Wearer[] {
    const { l } = this, out: Wearer[] = [{ who: this.zuhtu, width: l.browOff, cap: l.portrait ? 195 : 75 }]
    if (this.pile) out.push({ who: this.pile, width: 300, cap: 75 })
    if (this.guest) out.push({ who: this.guest, width: l.browOff, cap: 195 })
    if (this.side) out.push({ who: this.side, width: l.browOff * 0.8, cap: l.portrait ? 195 : 150 })
    return out
  }
  onLift: (up: number) => void = () => {}
  onDrop: (up: number) => void = () => {}
  browLanded: (a: Actor, hard: boolean) => void = () => {}
  private lift(up: number): void {
    if (this.curtain.closed) { this.onLift(up); return }
    if (up > 0.08 && this.raised <= 0.08) { for (const a of this.order()) if (a !== this.brow.on) a.setMood('wow'); this.g.sfx('slideUp', { pitch: 0.7, vol: 0.6 }) }
    this.raised = up
    this.onLift(up)
  }
  /** Everything comes down again, one after the other, each with its own noise. Returns when the last one has landed. */
  async dropAll(): Promise<void> {
    const { g } = this, all = this.order(), from = this.lifts.slice(0, 1)[0] ?? 0
    this.raised = 0; this.lifts = []
    const k = { v: from }
    void g.tween(k, { v: 0 }, { d: 0.26, ease: 'in', onUpdate: () => { this.podium.y = this.l.podium.y - k.v * 60 } })
    await Promise.all(all.map(async (a, i) => {
      const h = { v: a.lift }
      await g.tween(h, { v: 0 }, { d: 0.26, delay: i * 0.07, ease: 'in', onUpdate: () => { a.lift = h.v; a.stand(a.place) } })
      a.lift = 0; a.stand(a.place)
      void a.rider.squash(0.34)
      if (a !== this.brow.on) a.setMood(null)
      if (a === this.zuhtu) this.flipHat()
      this.snd.land((a.root.data.word as Word) ?? 'taş', 0.8)
      g.burst(a.place.x, a.place.y, { n: 6, colors: ['#E8CDAA', P.smoke], shape: 'dot', power: 210, angle: -90, spread: 170, gravity: 300, life: 0.5, size: 15 })
    }))
    this.snd.gum()
    void this.boards.squash(0.015)
  }
  private tapScenery(p: Pt): void {
    const { l, g } = this
    this.touch()
    if (p.y > l.back && p.y < l.front) { this.snd.gum(); g.burst(p.x, p.y, { n: 5, colors: ['#E8CDAA', P.smoke], shape: 'dot', power: 150, angle: -90, spread: 150, gravity: 260, life: 0.45, size: 13 }); return }
    if (p.y < 60 || p.x < 50 || p.x > l.W - 50) { g.sfx('rustle', { pitch: 0.7 }); g.fx.ring(p.x, p.y, 90, P.sheen) } else g.sfx('tap', { pitch: 0.7, vol: 0.6 })
  }
}
