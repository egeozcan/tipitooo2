import { C, cut, type Game, type Pt, type Sprite } from '../../kit'
import { Actor } from './actor'
import { put, type Body } from './body'
import { Bubble } from './bubble'
import { BrowToy, type Pull, type Wearer } from './browtoy'
import { Cord, Curtain, type Poster } from './curtain'
import { guestOf } from './guests'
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

/** What happens to a word is decided by the part of the evening: a round with a guest, or the free stage. */
export interface Mode {
  /** The letter has left the gap or was replaced. */
  gone: () => void
  /** POF. */
  word: (w: Word) => void
  /** Somebody is waiting for exactly this. */
  needs: (w: Word) => boolean
  /** The reel was touched. */
  ending: () => void
  /** Seconds an empty AY waits before the moon comes down, or null for never. */
  moonAfter: () => number | null
  /** Somebody is waiting for the moon: a touch on the empty gap brings it down, never a letter back. */
  wantsEmpty: () => boolean
  tapPile: () => void
  tapGuest: () => void
}
const NOBODY: Mode = { gone: () => {}, word: () => {}, needs: () => false, ending: () => {}, moonAfter: () => null, wantsEmpty: () => false, tapPile: () => {}, tapGuest: () => {} }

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
  /** The sign or the blocks were touched while the curtain is down. */
  /** True: nothing else comes of this touch. */
  onSign: () => boolean = () => false
  onCord: () => void = () => {}
  /** True: this touch is used up, somebody has finished the job for the child. */
  helped: () => boolean = () => false
  private boards: Sprite
  private podium: Sprite
  private hole: Sprite
  private things: Sprite; private crew: Sprite; private sides: Sprite; private smoke: Sprite
  private lastPof = -9
  private busyUntil = 0
  private empty = 0
  /** The child has asked for the moon himself. */
  private callMoon = false
  /** Seconds since the last touch during which nothing moved and nobody spoke. */
  quiet = 0
  /** Seconds since the last touch, whatever goes on. */
  sinceTouch = 0
  touches = 0
  private results = 0
  private lifts: number[] = []
  private hatJump = { y: 0, rot: 0 }

  constructor(readonly g: Game) {
    this.l = this.lay()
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
    // However thin he makes himself, a finger still finds him.
    this.zuhtu.root.setHit([-98, -330, 196, 330])
    const velvet = g.add('')
    this.curtain = new Curtain(g, velvet, this.snd, () => { this.touch(); this.ripple() }, p => this.encore(p))
    const front = g.add('')
    this.cord = new Cord(g, front, { pulled: () => this.onCord(), tugged: () => void this.curtain.dip(), touch: () => this.touch() })
    this.machine = new Machine(g, front, this.snd, {
      swap: (letter, sec) => this.swap(letter, sec),
      tapEnding: () => this.mode.ending(),
      touch: () => { this.touch(); return (this.curtain.closed && this.onSign()) || this.helped() },
      held: () => { this.touch(); g.sfx('drumroll', { vol: 0.35 }) },
      hat: () => ({ x: this.zuhtu.place.x, y: this.zuhtu.place.y - 262 }),
      empty: () => this.mode.wantsEmpty() && (this.callMoon = true),
    })
    const top = g.add('')
    this.brow = new BrowToy(g, top, {
      wearers: () => this.wearers(), lift: up => this.lift(up), landed: (a, hard) => this.browLanded(a, hard), touch: () => this.touch(), peep: () => this.l.peep,
      // Whoever has not dropped the stage with a bang lets it sink back.
      drop: pull => { this.onDrop(pull); if (this.raised > 0) this.lift(0) },
    })
    g.tap(this.zuhtu.root, () => { this.touch(); this.tapZuhtu() })
    g.tap(this.bubble.sprite, () => { this.touch(); this.mode.tapGuest() })
    g.onLayout(() => this.relayout())
    g.tick(dt => this.tick(dt))
  }

  // ------------------------------------------------------------------ place and time

  /** On a phone lying down the text beside Tipi reaches far into the picture. */
  private lay(): Lay { const { g } = this; return layout(g.portrait, g.toClient(0, 100).y - g.toClient(0, 0).y < 75) }
  private relayout(): void {
    const l = (this.l = this.lay())
    this.podium.at(l.podium.x, l.podium.y); this.hole.at(l.podium.x, l.podium.y)
    this.machine.relayout(l); this.bubble.relayout(l); this.curtain.relayout(l); this.cord.relayout(l)
    this.brow.relayout()
    for (const [a, at] of [[this.zuhtu, l.zuhtu], [this.guest, l.guest], [this.pile, l.podium], [this.side, l.side]] as const) a?.stand(at)
    this.zuhtu.root.stop(); this.zuhtu.root.scale = l.zuhtu.s; this.zuhtu.root.rot = 0
    if (this.guest) this.guest.root.scale = this.guestSize(this.guest.body)
    this.refit(0)
  }
  /** 0, 1 or 2: how far the pile has been blown up by tapping it. */
  private blown = 0
  /** Pile and side pile shrink or grow into their frames. A blown-up one gets fat rather than tall and elbows Zühtü aside. */
  refit(d = 0.3): void {
    const { l, pile, side, blown } = this
    const fit = (a: Actor, at: Pt, sx: number, sy: number) => { if (d) { void a.root.to({ sx, sy }, { d, ease: 'back' }); void a.walk(at, d) } else { a.root.stop(); a.root.sx = sx; a.root.sy = sy; a.stand(at) } }
    if (side) { const s = side.fit(l.side.w, l.side.h); fit(side, l.side, s, s) }
    this.makeWay(d)
    if (!pile) return
    const s = pile.fit(l.pile.w, l.pile.h), f = (l.portrait ? [1, 1.15, 1.3] : [1, 1.25, 1.5])[blown], tall = s * pile.height()
    fit(pile, { x: l.podium.x - (l.portrait ? 0 : blown * 24), y: l.podium.y }, s * f, Math.min(s * f, (s * Math.max(tall, l.podium.y - 24)) / tall))
  }
  /** Zühtü's own place. Next to a blown-up thing there is less of it. */
  private room(): Pt { const { l, blown } = this; return { x: l.zuhtu.x - blown * (l.portrait ? 12 : 26), y: l.zuhtu.y } }
  /** He makes himself thin for a blown-up thing, and gets his width back as soon as it is gone. Whoever lies on the floor does so when he gets up. */
  private makeWay(d: number): void {
    const { l, blown, zuhtu: z } = this
    if (this.slipping || z.place.x <= 0) return
    void z.root.to({ sx: l.zuhtu.s * (1 - blown * 0.16), sy: l.zuhtu.s * (1 + blown * 0.05) }, { d: d || 0.01 })
    if (d) void z.walk(this.room(), d); else z.stand(this.room())
  }
  /** Tapped: bigger, bigger still, and pıt, back to normal. */
  blow(): void {
    const { pile, g } = this
    if (!pile) return
    this.blown = (this.blown + 1) % 3
    this.refit(0.28)
    if (!this.blown) { this.startle(false); g.sfx('pop', { pitch: 1.6 }); void pile.rider.squash(0.3); return }
    g.sfx('slideUp', { pitch: 1 + this.blown * 0.2, vol: 0.6 })
    void this.zuhtu.rider.wobble(-9)
    this.startle(this.blown === 2)
    this.show(pile)
  }
  /** Under the eyebrow he stays furious. */
  private startle(on: boolean): void { if (this.brow.on !== this.zuhtu) this.zuhtu.setMood(on ? 'wow' : null) }
  /** The blown-up thing leaves, or is about to shrink: Zühtü breathes again, whether anything follows or not. */
  private release(): void { if (!this.blown) return; this.blown = 0; this.startle(false); this.makeWay(0.2) }
  private deflate(): void { if (!this.blown) return; this.release(); this.refit(0.2) }
  /** Does all its tricks once more. */
  show(a: Actor): void {
    for (const j of a.joins) a.again(j, 1.4)
    const word = a.root.data.word as Word
    if (a.joins.length || word === 'kaş') return
    if (isLump(word)) { this.g.sfx('squeak', { pitch: 0.7 }); void a.rider.squash(0.4) } else a.perform(word)
  }
  busy(sec: number): void { this.busyUntil = Math.max(this.busyUntil, this.g.clock.now + sec) }
  private sinceWord = 9
  /** The newest thing has had its entrance: time for the next idea. */
  get settled(): boolean { return !this.pending && !this.machine.spinning && this.sinceWord > 2.2 }
  /** It has been seen with its whole trick and may go. */
  get shown(): boolean { return this.settled && !this.isBusy && this.sinceWord > 2.8 }
  get isBusy(): boolean { return this.g.clock.now < this.busyUntil || this.machine.spinning }
  touch(): void { this.quiet = this.sinceTouch = 0; this.touches++ }
  private tick(dt: number): void {
    const { g } = this
    this.sinceWord += dt
    if (g.input.busy) this.sinceTouch = 0; else this.sinceTouch += dt
    if (g.input.busy) this.quiet = 0; else if (!g.isTalking && !this.isBusy) this.quiet += dt
    // AY is a word without any letter: after a while the moon comes down by itself.
    const wait = this.mode.moonAfter()
    if (this.machine.letter || this.machine.ending !== 'AY' || wait == null || this.machine.held || this.machine.spinning || this.pending) { this.empty = 0; this.callMoon = false }
    else if (!g.isTalking || this.callMoon) { this.empty += dt; if (this.empty > wait || this.callMoon) { this.empty = 0; this.callMoon = false; this.version++; this.reveal('ay') } }
    // The stage follows the eyebrow: everybody a moment after his neighbour.
    this.lifts.unshift(this.raised); this.lifts.length = Math.min(this.lifts.length, 60)
    const late = (i: number) => this.lifts[Math.min(this.lifts.length - 1, Math.round((i * 0.06) / Math.max(0.008, dt)))] ?? 0
    if (this.raised > 0 || this.lifts.some(v => v > 0)) {
      this.order().forEach((a, i) => a.raise(late(i) * 100))
      this.podium.y = this.l.podium.y - late(1) * 60
    }
  }
  private raised = 0
  private order(): Actor[] {
    const from = this.brow.on?.place.x ?? 0
    return [this.zuhtu, this.pile, this.guest, this.side].filter(a => !!a).sort((a, b) => Math.abs(a.place.x - from) - Math.abs(b.place.x - from))
  }

  // ------------------------------------------------------------------ the sign speaks

  /** The next POF: when it comes, and how to call it off. */
  private pending: { at: number; off: () => void } | null = null
  private lastSwap = -9
  private swap(letter: Letter | null, sec: number): void {
    const { g } = this, { now } = g.clock, v = ++this.version, due = this.pending?.at, hasty = now - this.lastSwap < 0.8
    this.pending?.off(); this.pending = null
    this.empty = 0
    if (!letter) { this.makeRoom(v); return }
    this.lastSwap = now
    const word = wordOf(letter, this.machine.ending)
    if (!word) return
    g.after(sec, () => this.makeRoom(v))
    // The POF comes a moment after the block has clicked in, or right with the click if the child is in a hurry. A newer letter
    // takes over a POF that is already on its way: however fast somebody taps, something must come of it.
    const click = now + sec + 0.03
    let at = Math.max(hasty ? click : click + 0.29, this.lastPof + 0.6)
    if (due != null) at = Math.min(at, Math.max(due, click), due + 0.3)
    this.busy(at - now + 0.5)
    this.pending = { at, off: g.after(at - now, () => { this.pending = null; if (v !== this.version) return; this.makeRoom(v); this.reveal(word) }) }
  }
  private roomFor = 0
  /** What the last word has made goes. Once for every new letter: when it clicks in, or when its POF comes even before that. */
  private makeRoom(v: number): void { if (v !== this.version || v === this.roomFor) return; this.roomFor = v; this.mode.gone() }
  private reveal(word: Word): void {
    this.lastPof = this.g.clock.now; this.sinceWord = 0
    this.machine.lights(1)
    this.snd.rhyme(this.machine.letter, this.machine.ending)
    const v = this.version, text = L.tipi.words[word]
    // "Fuz? Fuz da ne?" is the whole joke, so it never waits. The right thing only waits for a wish that is being spoken for the first time.
    if (isLump(word)) this.say.now(text)
    else if (this.mode.needs(word) && !this.say.opening) { this.say.forget(); this.say.now(text) } else if (word !== 'kaş') this.say.word(text, () => v === this.version)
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
  /** POF: something new stands on the podium, or beside it while the podium is taken. */
  pof(word: Thing | Lump, aside = false): Actor {
    const { g, l } = this, body: Body = isLump(word) ? LUMPS[word] : THINGS[word], at = aside ? l.side : l.podium, frame = aside ? l.side : l.pile
    this.deflate()
    if (aside) this.sweep(); else this.sink()
    const a = new Actor(g, aside ? this.sides : this.things, body, { ...at, s: 0 }), s = a.fit(frame.w, frame.h), k = aside ? 0.7 : 1
    if (aside) this.side = a; else this.pile = a
    a.root.data.word = word
    this.snd.pof()
    this.puff({ x: at.x, y: at.y - 110 * k }, 1.15 * k)
    g.burst(at.x, at.y - 130 * k, { n: 12, colors: SPARKS, shape: ['star', 'paper'], power: 460 * k, life: 0.7 })
    a.root.sx = s * 0.5
    void a.root.to({ sx: s * 1.12, sy: s * 1.2 }, { d: 0.17, ease: 'out' }).then(() => { if (this.pile === a || this.side === a) void a.root.to({ scale: s }, { d: 0.42, ease: 'elastic' }) })
    g.tap(a.root, () => { this.touch(); if (a === this.pile) this.mode.tapPile(); else this.show(a) })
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
    this.brow.desert(a, this.zuhtu)
    this.pile = null; this.release()
    a.loud = false
    a.root.stop(); a.root.moveTo(this.hole)
    a.lift = 0; a.stand({ x: 0, y: 0 })
    void a.walk({ x: 0, y: 420 }, d * 1.5, 'in').then(() => a.remove())
    void a.root.to({ sx: a.root.sx * 1.12, sy: a.root.sy * 0.8 }, { d: d * 0.5 })
    this.g.sfx('slideDown', { pitch: 1.5, vol: 0.35 })
  }
  /** What stood at the side is gone in a puff. */
  sweep(): void {
    const a = this.side
    if (!a) return
    this.brow.desert(a, this.zuhtu)
    this.side = null
    this.puff({ x: a.place.x, y: a.place.y - 70 }, 0.5, 5)
    void a.root.to({ sx: 0, sy: 0 }, { d: 0.16, ease: 'in' }).then(() => a.remove())
  }
  /** The podium is full: everybody off to the side stage. Who stood there takes a bow and leaves. */
  clearPodium(): void {
    const { g, l, pile, side: old } = this
    if (old) {
      this.brow.desert(old, this.zuhtu)
      old.loud = false
      void old.lean(14, 0.16)
      void old.walk({ x: -330, y: old.place.y }, 0.5, 'in').then(() => old.remove())
    }
    this.side = pile; this.pile = null; this.release()
    if (!pile) return
    pile.loud = false
    pile.root.moveTo(this.sides)
    const s = pile.fit(l.side.w, l.side.h)
    void pile.root.to({ scale: s }, { d: 0.5 })
    void pile.hopTo(l.side, 150, 0.5)
    g.sfx('boing', { pitch: 0.9 })
    g.after(0.5, () => this.snd.pat(0.6))
  }
  /** The podium gets a knock from below. */
  jolt(): void { void this.podium.squash(0.12) }

  // ------------------------------------------------------------------ people

  private flipHat(): void {
    const k = this.hatJump, set = () => this.zuhtu.rider.$('.hat')?.setAttribute('transform', `translate(0 ${k.y.toFixed(1)}) rotate(${k.rot.toFixed(1)})`)
    void this.g.tween(k, { y: -64, rot: 24 }, { d: 0.2, onUpdate: set }).then(() => this.g.tween(k, { y: 0, rot: 0 }, { d: 0.34, ease: 'bounce', onUpdate: set }))
  }
  /** Zühtü gets rid of whatever a trick has done to him. If he is just taking a bow he may finish it, unless it is somebody else's turn `now`. */
  calm(now = false): void {
    const { g, zuhtu: z } = this, v = this.version, left = this.bowUntil - g.clock.now
    z.clear()
    if (now || left <= 0) z.setPose('idle'); else g.after(left, () => { if (v === this.version && !z.joins.length) z.setPose('idle') })
  }
  private bowUntil = 0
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
  async fly(id: Thing, to: Actor, hover = 0): Promise<void> {
    const { g, l } = this, j = JOINS[id], at = this.side?.root.data.word === id ? l.side : l.podium, from = { x: at.x, y: at.y - 90 }, k = to.root.scale
    const s = g.add(j.under ? put(0, 20, j.under.back + (j.under.front ?? ''), 'scale(.6)') : put(0, 40, THINGS[id].draw(null, 'idle'), 'scale(.4)'), { parent: this.smoke, x: from.x, y: from.y, scale: 0.4 })
    void s.to({ scale: 1, rot: to.place.x < from.x ? -360 : 360 }, { d: 0.26, ease: 'linear' })
    g.sfx('swish')
    if (hover) { this.puff({ x: from.x, y: from.y - 60 }, 0.7, 5); s.y = from.y - to.height() * k - 30; await g.wait(hover) }
    await s.leap(to.place.x, to.place.y - (j.under ? 20 : to.body.h * k * 0.92), { d: 0.28, height: 60 })
    s.remove()
  }
  /** Zühtü gets it. Cut short whenever a new letter comes. */
  async trick(id: Thing): Promise<void> {
    const { g, zuhtu: z } = this, v = this.version, over = () => v !== this.version
    this.busy(2.7)
    await g.wait(0.42); if (over()) return
    if (id === 'buz' && this.pile?.root.data.word === 'buz') {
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
    this.bowUntil = g.clock.now + 1.5
    g.burst(z.place.x, z.place.y - 210, { n: 8, colors: [C.lemon, P.gold], shape: 'star', power: 220, life: 0.6 })
    if (this.results++ < 2 || this.results % 3 === 0) this.say.soon(L.zuhtu.pleased, 0.8)
    await g.wait(1.5); if (over()) return
    z.setPose('idle')
  }
  /** From the moment he leans on the ice until he stands again nobody else may push him about. */
  private slipping = false
  /** He leans on the big cube, oh so casually, and slides off: vıjjt … pat. */
  private async slideOffIce(over: () => boolean): Promise<void> {
    // The screen may turn on the way: ask for the places again after every pause.
    const { g, zuhtu: z } = this, { podium } = this.l
    this.slipping = true
    z.setPose('proud')
    await z.hopTo({ x: podium.x - 220, y: podium.y + 30 }, 50, 0.3); if (over()) return this.back()
    await z.lean(15, 0.2, 'back'); await g.wait(0.12); if (over()) return this.back()
    z.setPose('shocked'); this.flipHat()
    g.noise({ type: 'highpass', from: 1400, to: 5600, dur: 0.5, vol: 0.16, attack: 0.1 }); g.sfx('slideDown', { vol: 0.7 })
    // Both with the same ease: the feet shoot off to the side, and his head drops where it was.
    void z.walk(this.l.fall, 0.42, 'in'); void z.lean(0, 0.3)
    await z.root.to({ rot: -84 }, { d: 0.42, ease: 'in' })
    this.snd.pat(); void z.rider.squash(0.3)
    // Dust where he has sat down, and none in front of his face.
    this.puff({ x: this.l.fall.x + 4, y: this.l.fall.y - 6 }, 0.42, 5)
    await g.wait(0.5)
    await this.back()
  }
  private async back(): Promise<void> {
    const { zuhtu: z } = this
    this.slipping = false
    this.makeWay(0.25)
    void z.lean(0, 0.15)
    await z.root.to({ rot: 0 }, { d: 0.28, ease: 'back' })
  }
  /** Nobody knows what a Fuz is. It bows, pops, and its letter falls out. */
  async lump(id: Lump): Promise<void> {
    const { g, zuhtu: z } = this, v = this.version, over = () => v !== this.version, a = this.side?.root.data.word === id ? this.side : this.pile
    this.busy(3.1)
    g.sfx('vahvah', { vol: 0.9 })
    a?.rider.idle(id === 'vil' ? 'sway' : 'breathe', id === 'day' ? 2.4 : 3.2, id === 'vil' ? 0.24 : 0.7)
    await g.wait(1.35); if (over() || !a) return
    a.setMood('happy'); void a.lean(24).then(() => a.lean(0, 0.3, 'back'))
    z.setPose('proud'); this.say.soon(L.zuhtu.lump, 0.7)
    await g.wait(1.25); if (over()) return
    if (a === this.side) this.side = null; else { this.pile = null; this.release() }
    g.sfx('pop', { pitch: 0.7 })
    this.puff({ x: a.place.x, y: a.place.y - 90 }, 0.8, 6)
    void a.root.to({ sx: 1.5, sy: 1.5, alpha: 0 }, { d: 0.14 }).then(() => a.remove())
    this.machine.eject(true)
    z.setPose('idle')
  }

  // ------------------------------------------------------------------ guests

  /** Tall hats stay below the bubble. */
  private guestSize(b: Body): number { return this.l.guest.s * Math.min(1, 234 / b.h) }
  async enter(who: Who, wish?: Thing): Promise<Actor> {
    const { g } = this
    await this.leave()
    const { l } = this, body = guestOf(who, wish)
    this.who = who
    const a = (this.guest = new Actor(g, this.crew, body, { x: l.W + 330, y: l.guest.y, s: this.guestSize(body) }))
    a.setPose('want'); a.rider.idle('breathe')
    g.tap(a.root, () => { this.touch(); this.mode.tapGuest() })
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

  /** The frog with a spring under him leaves the picture at the top, and comes back. */
  async outOfSight(a: Actor): Promise<void> {
    const { g } = this
    await g.wait(0.7); if (a !== this.guest) return
    g.sfx('slideUp', { pitch: 0.8 })
    await a.walk({ x: this.l.guest.x, y: -260 }, 0.38, 'out'); await g.wait(0.3); if (a !== this.guest) return
    g.sfx('islik', { pitch: 1.4, vol: 0.6 })
    await a.walk(this.l.guest, 0.34, 'in')
    void a.rider.squash(0.4); this.snd.pat()
  }
  giggle(): void {
    const a = this.guest
    if (!a) return
    for (const j of a.joins) a.again(j, 1.2)
    void a.rider.hop(26, 0.34); void a.rider.wobble(7)
    this.g.sfx('giggle', { pitch: 1 + this.g.rnd.float(-0.15, 0.2) })
  }

  // ------------------------------------------------------------------ eyebrow and floor

  private wearers(): Wearer[] {
    // Near the edge of the stage it is as narrow as it has to be to fit on the screen.
    const { l } = this, room = (x: number) => Math.min(l.browOff, 2 * Math.min(x, l.W - x) - 8), out: Wearer[] = [{ who: this.zuhtu, width: room(l.zuhtu.x), cap: l.portrait ? 195 : 75 }]
    if (this.pile) out.push({ who: this.pile, width: 300, cap: 75 })
    if (this.guest) out.push({ who: this.guest, width: room(l.guest.x), cap: 195 })
    if (this.side) out.push({ who: this.side, width: room(l.side.x) * (l.portrait ? 0.84 : 1), cap: l.portrait ? 195 : 150 })
    return out
  }
  onDrop: (pull: Pull) => void = () => {}
  browLanded: (a: Actor, hard: boolean) => void = () => {}
  private lift(up: number): void {
    if (this.curtain.closed) { this.curtain.set(up * 0.45); return }
    if (up > 0.08 && this.raised <= 0.08) { for (const a of this.order()) if (a !== this.brow.on) a.setMood('wow'); this.g.sfx('slideUp', { pitch: 0.7, vol: 0.6 }) }
    if (up <= 0.08 && this.raised > 0.08) for (const a of this.order()) if (a !== this.brow.on) a.setMood(null)
    this.raised = up
  }
  /** Everything comes down again, one after the other, each with its own noise. Returns when the last one has landed. */
  async dropAll(): Promise<void> {
    const { g } = this, all = this.order(), from = this.lifts.slice(0, 1)[0] ?? 0
    this.raised = 0; this.lifts = []
    const k = { v: from }
    void g.tween(k, { v: 0 }, { d: 0.26, ease: 'in', onUpdate: () => { this.podium.y = this.l.podium.y - k.v * 60 } })
    await Promise.all(all.map(async (a, i) => {
      const h = { v: a.lift }
      await g.tween(h, { v: 0 }, { d: 0.26, delay: i * 0.07, ease: 'in', onUpdate: () => a.raise(h.v) })
      a.raise(0)
      void a.rider.squash(0.34)
      if (a !== this.brow.on) a.setMood(null)
      if (a === this.zuhtu) this.flipHat()
      this.snd.land((a.root.data.word as Word) ?? 'taş', 0.8)
      g.burst(a.place.x, a.place.y, { n: 6, colors: ['#E8CDAA', P.smoke], shape: 'dot', power: 210, angle: -90, spread: 170, gravity: 300, life: 0.5, size: 15 })
    }))
    this.snd.gum()
    void this.boards.squash(0.015)
  }
  private ripple(): void { const { g } = this; g.sfx('rustle', { pitch: 0.7 }); void this.curtain.sheet.squash(0.012) }
  /** A poster performs: everybody on it makes his noise once more. */
  private encore(p: Poster): void { if (p.star) [p.star, ...p.joins].forEach((t, i) => this.g.after(i * 0.28, () => this.snd.land(t))); else this.snd.fis() }
  /** Something is coming down on him: its shadow grows. */
  shadowOn(a: Actor, sec: number): void {
    const s = this.g.add(`<ellipse rx="150" ry="26" fill="${C.ink}"/>`, { parent: this.sides, x: a.place.x, y: a.place.y, scale: 0.2, alpha: 0, inert: true })
    void s.to({ scale: 1, alpha: 0.38 }, { d: sec, ease: 'in' }).then(() => s.to({ alpha: 0 }, { d: 0.3 })).then(() => s.remove())
  }
  /** The whole theatre shakes. */
  quake(): void { void this.boards.shake(16); void this.machine.signSprite.shake(10); this.snd.gum(); this.g.burst(this.zuhtu.place.x, this.zuhtu.place.y, { n: 14, colors: ['#E8CDAA', P.smoke], shape: 'dot', power: 320, angle: -90, spread: 170, gravity: 300, life: 0.7, size: 17 }) }
  /** Tuzla buz: the ice flies to pieces, and the pieces dance. */
  shatter(): void {
    const { g, l } = this
    g.sfx('sangir')
    for (let i = 0; i < 11; i++) {
      const r = g.rnd.float(13, 27), a = (i / 11) * Math.PI - Math.PI, x = l.podium.x + Math.cos(a) * g.rnd.float(120, 205), y = l.podium.y + g.rnd.float(-6, 26)
      const s = g.add(cut.poly([[-r, r * 0.5], [-r * 0.4, -r], [r * 0.8, -r * 0.6], [r, r * 0.7]], i % 3 ? P.ice : P.iceLight, 3, { sh: 3 }), { parent: this.smoke, x: l.podium.x, y: l.podium.y - 90, scale: 0.4 })
      void s.to({ scale: 1, rot: g.rnd.float(-200, 200) }, { d: 0.5 })
      void s.leap(x, y, { d: g.rnd.float(0.45, 0.65), height: g.rnd.float(120, 230) }).then(async () => {
        for (let k = 0; k < 4; k++) { void s.to({ rot: s.rot + 70 }, { d: 0.3 }); await s.hop(36 - k * 6, 0.3) }
        await s.to({ scale: 0 }, { d: 0.2 }); s.remove()
      })
    }
  }
  private tapScenery(p: Pt): void {
    const { l, g } = this
    this.touch()
    if (p.y > l.back && p.y < l.front) { this.snd.gum(); g.burst(p.x, p.y, { n: 5, colors: ['#E8CDAA', P.smoke], shape: 'dot', power: 150, angle: -90, spread: 150, gravity: 260, life: 0.45, size: 13 }); return }
    if (p.y < 60 || p.x < 50 || p.x > l.W - 50) { g.sfx('rustle', { pitch: 0.7 }); g.fx.ring(p.x, p.y, 90, P.sheen) } else g.sfx('tap', { pitch: 0.7, vol: 0.6 })
  }
}
