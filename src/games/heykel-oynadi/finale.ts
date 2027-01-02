import type { Game, Move, Pt, Sprite } from '../../kit'
import { standStill, strike, sway, type Step } from './band'
import { STATUES } from './cast'
import type { Snapshot } from './figure'
import { drawPicture, sameLook } from './gallery'
import type { Hall } from './hall'
import { places } from './layout'
import { bendMove, gripLimb, limbAt, secretOf, type Bending } from './limbs'
import { L } from './lines'
import { dressed } from './plan'
import type { Notch, Part, Pose } from './rig'
import type { Today } from './rounds'
import { plinthArt } from './scenery'
import { Statue } from './statue'
import { DONE, type Grip } from './touch'

type Phase = 'cord' | 'enter' | 'press' | 'solo' | 'free' | 'glance' | 'morning'
const CARD = 112
/** Every picture has its own tone of the hicaz scale. */
const TONES = [69, 70, 73, 74, 76, 77]

/** Who stands where in the morning, from left to right: no stretched arm points out of the picture, or behind the guard. */
function seated(all: Statue[]): Statue[] {
  const trouble = ({ notch: { armL, armR } }: Statue, seat: number) => [+(armL === 1) + +(armR === 1), +(armR === 1), +(armL === 1) * 0.5, +(armL === 1) + +(armR === 1) * 2][seat]
  const orders = (rest: Statue[]): Statue[][] => (rest.length ? rest.flatMap(s => orders(rest.filter(x => x !== s)).map(o => [s, ...o])) : [[]])
  const cost = (o: Statue[]) => o.reduce((n, s, i) => n + trouble(s, i), 0)
  return orders([...all].sort((a, b) => STATUES.indexOf(a.who) - STATUES.indexOf(b.who))).reduce((best, o) => (cost(o) < cost(best) ? o : best))
}

/** The guard sleeps, the child's pictures become a dance, and the shutter lets the morning in. */
export class Finale {
  private readonly g: Game
  private phase: Phase = 'cord'
  /** The big leader first, then the three who copy. */
  private dancers: Statue[]
  private looks: Snapshot[] = []
  private cards: Sprite[] = []
  /** The picture that is being danced. */
  private now = 0
  private step: Step = 'gobek'
  private pressed = 0
  private since = 0
  private idle = 0
  /** When the free dance began. The ghost hand counts from here, not from the solo that is only watched. */
  private freeAt = -1
  private bends = 0
  /** Beats until the loop goes on after a touch. */
  private pause = 0
  private count = 0
  private toCopy = false
  private darkAt = 0
  private guardPose: Pose = { armL: 1, armR: 1, leg: 0, head: 0 }
  private guardNext: { pose: Pose; falls: boolean } | null = null
  /** Beats he still sits on the floor. */
  private down = 0
  private opened = false
  private showShutter = false
  private pulled: () => void = () => {}
  private risen: () => void = () => {}
  private bending: Bending = {
    onGrab: () => { this.skipToFree(); this.pause = 4 },
    onSet: (st, _part, changed) => { this.pause = 4; if (changed) this.bent(st) },
  }

  constructor(private h: Hall, private today: Today) {
    this.g = h.g
    this.dancers = h.statues
  }

  async play(): Promise<void> {
    const { g, h } = this
    h.pick = p => this.pick(p); h.pickInDark = true
    h.onDarkTap = p => this.lure(p)
    h.tassel.onPull = () => this.cord()
    h.tassel.eager = 1
    g.nextMove(() => this.move())
    g.onHelp(() => this.help())
    void g.instruct(L.tipi.finale, { queue: true, still: () => this.phase === 'cord' })
    let asked = false
    const waiting = g.tick(dt => {
      this.idle = h.touch.holding ? 0 : this.idle + dt
      if (this.idle < 6) asked = false
      else if (!asked && !g.isTalking) { asked = true; h.tassel.steady(); void g.say(L.tipi.pull) }
    })
    const cord = new Promise<void>(go => { this.pulled = go }), sunrise = new Promise<void>(go => { this.risen = go })
    await cord
    waiting()
    await this.takeTheFloor()
    this.phase = 'press'; this.since = 0
    // From here on the child may leave whenever it likes: the sticker is earned.
    const { saved, planner } = this.today
    Object.assign(saved, { sessions: saved.sessions + 1, step: planner.nextStep })
    g.save('saved', saved); g.earn()
    g.tick(dt => this.watch(dt))
    await sunrise
    await g.wait(3.6)
    g.finish()
    g.after(1, () => void g.say(L.tipi.sticker, { queue: true }))
  }

  // ------------------------------------------------------------------ all on the floor

  /** The plinths sink, everybody leaps to a place, the pictures hop off the wall. */
  private async takeTheFloor(): Promise<void> {
    const { g, h } = this, { band } = h
    this.phase = 'enter'
    h.tassel.eager = 0; h.touch.drop(); h.setLit(false); h.light(false); h.showWindow(); g.hit()
    band.full = true
    for (const s of [...h.gallery.filled, ...this.today.restored]) if (this.looks.length < 6 && !this.looks.some(x => sameLook(x, s))) this.looks.push(s)
    const old = this.dancers, news = STATUES.filter(w => !old.some(d => d.who === w)).map((who, i) => {
      const s = new Statue(h, who, dressed(who, { armL: i ? 0 : 1, armR: 2, leg: 1, head: 1 }), p => p.band[i + 1])
      s.plinth.visible = false; s.place(); s.root.at(i ? g.view.x + g.view.w + 120 : g.view.x - 120, s.root.y)
      return s
    })
    this.dancers = h.statues = [...old, ...news]
    this.dancers.forEach(d => { d.where = p => { const i = this.dancers.indexOf(d); return i ? p.band[i - 1] : p.leader } })
    g.sfx('gicir', { pitch: 0.5 })
    for (const d of old) { d.fig.express('joy'); void d.plinth.to({ y: 60, sy: 0.05, alpha: 0 }, { d: 0.4, ease: 'in' }).then(() => { d.plinth.visible = false }) }
    this.dancers.forEach((d, i) => g.after(0.25 + i * 0.12, () => { this.layer(); d.hopOver(0.5); g.sfx('boing', { pitch: 0.8 + i * 0.14, vol: 0.6 }) }))
    this.spots()
    h.gallery.empty()
    this.cards = this.looks.map((_, i) => {
      const from = places(g).frame(i)
      return g.add('', { x: from.x, y: from.y, scale: 0.55, inert: true })
    })
    g.onLayout(() => { this.cards.forEach((c, i) => { c.stop(); this.drawCard(c, this.looks[i]); const q = places(g).picture(i, this.looks.length); c.at(q.x, q.y); c.scale = 1; c.rot = 0 }); this.spots() })
    this.cards.forEach((c, i) => {
      const from = places(g).frame(i)
      c.at(from.x, from.y); c.scale = 0.55
      g.after(0.75 + i * 0.13, () => {
        const q = places(g).picture(i, this.looks.length)
        g.sfx('swish', { pitch: 1 + i * 0.08 })
        void c.leap(q.x, q.y, { d: 0.42, height: 60 }).then(() => { const r = places(g).picture(i, this.looks.length); c.at(r.x, r.y); g.note('pluck', TONES[i], { vol: 0.35 }) })
        void c.to({ scale: 1 }, { d: 0.42 })
      })
    })
    band.onBeat = () => this.beat()
    g.tick(() => this.groove())
    await g.wait(1.2 + this.cards.length * 0.13)
  }
  private drawCard(c: Sprite, s: Snapshot): void {
    const w = CARD, h = places(this.g).pictureH
    c.draw('')
    const pic = this.g.add('', { parent: c })
    c.art.insertAdjacentHTML('afterbegin', `<rect x="${-w / 2 - 1}" y="${-h / 2 + 3}" width="${w + 10}" height="${h + 8}" rx="13" fill="#0E0520" opacity=".4"/><rect x="${-w / 2 - 6}" y="${-h / 2 - 6}" width="${w + 12}" height="${h + 12}" rx="13" fill="#E2B04A"/>`)
    drawPicture(pic, s, w, h)
  }
  /** Whoever stands further down stands in front. */
  private layer(): void { for (const d of [...this.dancers.slice(1), this.dancers[0]].sort((a, b) => a.spot.y - b.spot.y)) d.root.toFront(); for (const c of this.cards) c.toFront() }
  private spots(): void {
    const p = places(this.g), only = this.phase === 'solo'
    this.h.spotlights([p.leader, ...(only ? [] : p.band)].map(s => ({ x: s.x, y: s.y + 4, r: (only ? 230 : 180) * s.s })))
  }

  // ------------------------------------------------------------------ the music counts

  private groove(): void {
    const { h } = this, { beats } = h.band
    if (this.phase === 'glance' || this.phase === 'morning') return
    this.dancers.forEach((d, i) => sway(d.fig, beats, i ? (this.phase === 'solo' ? 'sneak' : 'gobek') : this.step, i ? (this.phase === 'solo' ? 0.45 : 0.9) : h.touch.holding ? 0.15 : 1))
    if (this.phase === 'free' && !this.down) sway(h.guard.fig, beats - 1, 'sneak', 0.8)
  }
  private beat(): void {
    const { h, g } = this
    if (this.phase === 'glance' || this.phase === 'morning' || !h.dark) return
    h.pulse()
    if (this.phase !== 'free') return
    this.guardBeat()
    if (this.toCopy) {
      this.toCopy = false
      const pose = { ...this.dancers[0].notch }
      this.strikeAll(pose, true)
      this.looks[this.now] = { ...this.looks[this.now], pose }
      this.drawCard(this.cards[this.now], this.looks[this.now]); void this.cards[this.now].pop(1.25)
      g.note('pluck', TONES[this.now], { vol: 0.35 })
      this.guardNext = { pose, falls: true }
    } else if (this.pause > 0) { if (!h.touch.holding) this.pause-- }
    else if (++this.count % 2 === 0) this.show((this.now + 1) % this.looks.length)
  }
  /** He copies everything a beat late, and falls over what is new. */
  private guardBeat(): void {
    const { guard } = this.h
    if (this.down) { if (!--this.down) guard.rise(this.guardPose); return }
    const next = this.guardNext
    if (!next) return
    this.guardNext = null; this.guardPose = next.pose
    strike(this.g, guard.fig, next.pose, 0.3)
    if (next.falls) this.g.after(0.3, () => this.trip())
  }
  private trip(): void {
    if (this.phase !== 'free' || this.down) return
    this.down = 3
    standStill(this.h.guard.fig)
    void this.h.guard.topple()
  }

  private strikeAll(pose: Pose, spareLeader = false): void {
    this.dancers.forEach((d, i) => {
      if (!i && spareLeader) return
      d.notch = { ...pose }
      strike(this.g, d.fig, pose, 0.24); void d.body.hop(26, 0.3)
      d.fig.express(this.g.rnd.chance(0.5) ? 'joy' : 'peek', [this.g.rnd.pick([-1, 0, 1]), 0])
    })
  }
  private show(i: number): void {
    this.now = i
    this.strikeAll(this.looks[i].pose)
    void this.cards[i].hop(20, 0.3)
    this.guardNext ??= { pose: this.looks[i].pose, falls: false }
  }

  // ------------------------------------------------------------------ solo, one picture after the other

  private async solo(): Promise<void> {
    const { g, h } = this
    this.phase = 'solo'; this.since = 0
    // This is for watching: no ghost hand.
    g.hintAfter = 99
    this.spots()
    for (let i = 0; i < this.looks.length; i++) {
      const look = this.looks[i]
      this.lead(this.dancers.find(d => d.who === look.who)!)
      this.now = i; this.step = i % 2 ? 'gobek' : 'zeybek'
      const star = this.dancers[0]
      star.notch = { ...look.pose }; strike(g, star.fig, look.pose, 0.3); star.fig.express('joy')
      this.dancers.slice(1).forEach(d => d.fig.express('peek', [Math.sign(star.spot.x - d.spot.x), 0.2]))
      void this.cards[i].hop(26, 0.34); g.note('pluck', TONES[i], { vol: 0.4 })
      await h.band.next(1)
      if (this.phase !== 'solo') return
      // The knee goes down: GÜM.
      g.note('kick', 36, { vol: 0.5 }); void star.body.squash(0.12)
      await h.band.next(1)
      if (this.phase !== 'solo') return
    }
    this.free()
  }
  /** Somebody else comes to the front. */
  private lead(d: Statue): void {
    const i = this.dancers.indexOf(d), old = this.dancers[0]
    if (!i) return
    this.dancers[0] = d; this.dancers[i] = old
    this.layer(); d.hopOver(); old.hopOver()
    this.g.sfx('whoosh', { vol: 0.6 })
  }

  // ------------------------------------------------------------------ free dance

  private skipToFree(): void { if (this.phase === 'press' || this.phase === 'solo') this.free() }
  private free(): void {
    const { g, h } = this
    this.phase = 'free'; this.step = 'gobek'; this.idle = 0; this.count = 0; this.freeAt = g.clock.now
    this.spots()
    h.guard.join()
    h.gripShutter = p => this.gripShutter(p)
    void g.instruct(L.tipi.yourDance)
    g.after(5, () => { if (this.phase === 'free' && !this.bends) void g.instruct(L.tipi.copyMe, { queue: true, still: () => !this.opened }) })
  }
  private bent(st: Statue): void {
    const { g, today } = this
    this.bends++; this.toCopy = true
    const s = secretOf(st.notch)
    if (!s) return
    const name = L.tipi.secret[s[0]][s[1]]
    if (!today.saved.secrets.includes(name)) { today.saved.secrets.push(name); g.save('saved', today.saved) }
    g.after(0.2, () => {
      void g.say(name); g.sfx('magic')
      const spin = { t: 0 }, p = st.middle
      void g.tween(spin, { t: 1 }, { d: 1, ease: 'inOut', onUpdate: () => { for (const d of this.dancers) d.body.sx = Math.cos(spin.t * Math.PI * 4) } })
      g.burst(p.x, p.y, { n: 18, shape: 'star', power: 420 })
    })
  }

  /** The cord in the middle of the dance: for two beats nobody has moved, not even the guard. */
  private async glance(): Promise<void> {
    const { g, h } = this, back = this.phase === 'press' ? 'press' : 'free', first = this.phase === 'solo'
    this.phase = 'glance'
    h.touch.drop()
    this.dancers.forEach((d, i) => { standStill(d.fig); d.fig.express('peek', [i % 2 ? -1 : 1, 0]) })
    if (!this.down) { standStill(h.guard.fig); h.guard.fig.express('peek', [-1, 0]) }
    // With the light on everybody stands on something, as if nothing had ever moved.
    for (const d of this.dancers) this.base(d, true)
    h.light(true)
    g.after(0.55, () => { if (this.phase === 'glance') { this.dancers.forEach((d, i) => d.fig.express('peek', [i % 2 ? 1 : -1, 0])); g.sfx('tok', { pitch: 1.7, vol: 0.4 }) } })
    await h.band.next(2)
    if (this.opened) return
    g.sfx('cit'); h.light(false); this.darkAt = g.clock.now
    for (const d of this.dancers) this.base(d, false)
    if (first) this.free(); else this.phase = back
    this.since = 0
  }

  private base(d: Statue, on: boolean): void { const { plinth } = d; plinth.stop(); plinth.visible = on; plinth.at(0, 0); plinth.sy = plinth.alpha = 1 }

  private watch(dt: number): void {
    const { g, h } = this
    this.since += dt
    if (this.phase === 'press') {
      // Someone who is still pressing pictures is never cut off.
      if (!this.pressed && this.since > 2.5 && this.since - dt <= 2.5) void g.showHint()
      if (this.since > (this.pressed ? 4 : 6.5)) void this.solo()
    }
    if (this.phase !== 'free') return
    this.idle = h.touch.holding ? 0 : this.idle + dt
    g.hintAfter = this.bends ? 25 : 6
    if (this.idle > 25 && this.idle - dt <= 25) { void g.say(L.tipi.shutter); void g.showHint() }
    if (this.idle > 60) void this.morning(-1)
  }
  private help(): boolean {
    const { g } = this
    if (this.phase === 'cord') { this.h.tassel.steady(); return false }
    if (this.phase === 'press') { void g.say(L.tipi.press); void g.showHint(); return true }
    if (this.phase === 'morning') { void g.say(L.tipi.morning); return true }
    if (this.phase !== 'free') return true
    this.showShutter = !this.showShutter && this.bends > 0
    void g.say(this.showShutter ? L.tipi.shutter : L.tipi.copyMe); void g.showHint()
    g.after(4, () => { this.showShutter = false })
    return true
  }

  // ------------------------------------------------------------------ morning

  private gripShutter(p: Pt): Grip {
    const { g, h } = this, from = h.shutter.x
    let creaked = 0
    return {
      busy: true,
      move: q => {
        if (this.opened) return
        h.shutter.stop(); h.shutter.x = Math.max(-150, Math.min(150, from + q.x - p.x))
        if (Math.abs(h.shutter.x - creaked) > 16) { creaked = h.shutter.x; g.sfx('creak', { pitch: 1.2, vol: 0.4 }) }
        if (Math.abs(h.shutter.x) >= 90) void this.morning(Math.sign(h.shutter.x))
      },
      up: tap => { if (this.opened) return; void h.shutter.to({ x: 0 }, { d: 0.3, ease: 'bounce' }); if (tap) h.rattle() },
    }
  }
  private async morning(side: number): Promise<void> {
    const { g, h } = this, { guard } = h
    if (this.opened) return
    this.opened = true; this.phase = 'morning'
    h.touch.drop(); g.sfx('kepenk'); h.morning()
    void h.shutter.to({ x: 150 * side }, { d: 0.45, ease: 'back' })
    const p = places(g)
    this.dancers.forEach(d => { standStill(d.fig); d.fig.express('peek', [Math.sign(p.window.x - d.root.x), -0.5]) })
    const ray = g.add(`<path d="M-62 -78H62L-260 760H-900Z" fill="#FFF2BF" opacity=".55"/>`, { ...p.window, layer: 'front', inert: true, alpha: 0 })
    await ray.to({ alpha: 1 }, { d: 0.45 })
    // Nobody has moved. Nobody!
    const dazzle = g.add(`<rect x="-900" y="-900" width="2800" height="2900" fill="#FFF8E2"/>`, { layer: 'front', inert: true })
    ray.remove()
    void dazzle.to({ alpha: 0 }, { d: 0.5 }).then(() => dazzle.remove())
    h.band.full = false; h.band.onBeat = null
    h.light(true)
    for (const d of this.dancers) {
      // Everybody stands as on a picture; who has none takes up little room.
      d.notch = { ...(this.looks.find(x => x.who === d.who)?.pose ?? { armL: 0, armR: 2, leg: 1, head: 1 }) }
      g.clock.stop(d.fig); d.body.stop(); d.body.at(0, 0); d.body.sx = 1; d.fig.stand(d.notch)
    }
    this.dancers = h.statues = seated(this.dancers)
    this.dancers.forEach((d, i) => { d.where = q => q.wings[i]; d.place(); this.base(d, true); d.fig.express('smile') })
    for (const c of this.cards) c.remove()
    this.cards = []
    this.layer()
    this.looks.forEach((s, i) => { h.gallery.pictures[i] = s; h.gallery.redraw(i) })
    const plinth = g.add(plinthArt('day'), { inert: true, layer: 'front' })
    g.onLayout(() => { const q = places(g).hero; plinth.at(q.x, q.y); plinth.scale = q.s })
    guard.root.toFront()
    guard.freeze(() => places(g).hero, this.guardPose)
    g.after(0.7, () => { guard.fig.express('peek', [0, 0.3]); g.sfx('tok', { pitch: 1.6, vol: 0.4 }) })
    g.after(0.3, () => void g.say(L.tipi.morning))
    g.after(1.3, () => h.sendBird(() => guard.crown, 1.15))
    g.after(2.1, () => { guard.fig.express('peek', [0.2, -1]); void guard.root.squash(0.06) })
    this.risen()
  }

  // ------------------------------------------------------------------ touches

  private cord(): void {
    if (this.phase === 'cord') this.pulled()
    else void this.glance()
  }
  private cordWorks(): boolean { return this.phase === 'cord' || (['press', 'solo', 'free'].includes(this.phase) && this.g.clock.now - this.darkAt > 1) }

  private pick(p: Pt): Grip | null {
    const { h, g, phase } = this, { guard } = h
    this.idle = 0
    if (phase === 'morning') return this.pickMorning(p)
    if (h.tassel.hit(p)) return h.tassel.grip(p, () => this.cordWorks())
    if (phase === 'glance' || phase === 'enter') return null
    const card = this.cards.findIndex(c => Math.abs(p.x - c.x) < 67 && Math.abs(p.y - c.y) < 61)
    if (card >= 0) { this.press(card); return DONE }
    if (phase === 'cord') {
      const st = this.dancers.find(d => d.isOver(p)) ?? limbAt(this.dancers, p)?.st
      if (st) this.hip(st); else if (guard.isOver(p)) guard.capJump(); else return null
      return DONE
    }
    const leader = this.dancers[0], limb = limbAt([leader], p)
    if (limb) return gripLimb(h, leader, limb.part, p, this.bending)
    if (guard.isOver(p)) { if (phase === 'free') this.trip(); else guard.capJump(); return DONE }
    const small = this.dancers.slice(1).find(d => Math.abs(p.x - d.root.x) < 66 && p.y < d.root.y + 14 && p.y > d.root.y - 215)
    if (small) { this.skipToFree(); this.pause = 4; this.lead(small); small.fig.express('joy'); g.sfx('boing'); return DONE }
    if (leader.isOver(p)) { this.skipToFree(); this.hip(leader); return DONE }
    return null
  }
  private press(i: number): void {
    const { g } = this
    this.pressed++; this.since = 0; this.pause = 4
    // Who can't stop pressing goes straight on to the dance: the guard wakes, the window opens, and the pictures still answer.
    if (this.phase === 'solo' || (this.phase === 'press' && this.pressed > 6)) this.free()
    void this.cards[i].squash(0.2)
    g.note('pluck', TONES[i], { vol: 0.5 }); g.note('darbuka', 'D3', { vol: 0.6 })
    this.show(i)
  }
  private hip(st: Statue): void {
    if (!this.h.tapped('hip', st)) return
    this.g.note('darbuka', 'C3', { vol: 0.8 }); this.g.sfx('boing', { pitch: 0.8, vol: 0.5 })
    st.fig.express('joy'); void st.body.hop(34, 0.32)
    void this.g.tween(st.fig, { hipX: 34, lean: -10 }, { d: 0.1 }).then(() => this.g.tween(st.fig, { hipX: 0, lean: 0 }, { d: 0.16 }))
  }
  private pickMorning(p: Pt): Grip | null {
    const { h, g } = this, { guard } = h, over = Math.abs(p.x - guard.root.x) < 130 && p.y > guard.root.y - 470 && p.y < guard.root.y + 80
    if (over && h.tapped('cap')) { g.sfx('tok'); void guard.root.squash(0.05); guard.fig.express('peek', [Math.sign(p.x - guard.root.x), 0]) }
    const st = over ? null : this.dancers.find(d => d.isOver(p))
    if (st && h.tapped('body', st)) { g.sfx('tok', { pitch: 1.3 }); void st.body.squash(0.06); st.fig.express('peek', [g.rnd.pick([-1, 1]), 0]) }
    return over || st ? DONE : null
  }
  private lure(p: Pt): void { for (const d of this.dancers) { void d.body.hop(30, 0.3); d.fig.express('peek', [Math.sign(p.x - d.root.x), 0]) } }

  /** The best thing to do now, for the ghost hand. */
  private move(): Move | null {
    const { h, phase } = this, cord = h.tassel.grabPoint, leader = this.dancers[0]
    if (phase === 'cord') return { drag: [cord, { x: cord.x, y: cord.y + 80 }] }
    if (phase === 'press') return this.pressed < 3 ? { tap: this.cards[(this.pressed * 2) % this.cards.length] } : null
    if (phase === 'solo') return { tap: leader.beside(h.band.beats) }
    if (phase !== 'free' || h.touch.holding || this.g.clock.now - this.freeAt < 0.1) return null
    if (this.showShutter || this.bends >= 3 || this.idle > 20) { const q = places(this.g).window; return { drag: [{ x: q.x + 10, y: q.y - 4 }, { x: q.x - 105, y: q.y - 4 }] } }
    const part = (['armL', 'leg', 'armR'] as Part[])[this.bends % 3], n = leader.notch[part]
    return bendMove(leader, part, (n === 2 ? 1 : n + 1) as Notch)
  }
}
