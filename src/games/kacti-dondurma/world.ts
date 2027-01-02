import { C, hand, type Game, type Move, type Pt, type Sprite } from '../../kit'
import { Baby } from './baby'
import type { Who } from './cast'
import { Cone, coneArt } from './cone'
import { SCALE, stageOf, type Stage } from './layout'
import { L } from './lines'
import { Mouths } from './mouths'
import { P } from './palette'
import { dist, lerp } from './paths'
import { Person, type Sheets } from './person'
import type { Ribbon } from './ribbon'
import { awning, bell, bellPost, coneStand, counter, street, tub, TUBS } from './scenery'
import { Noises } from './sound'
import { Steer, type SteerHooks } from './steer'
import { Talk } from './talk'

/** What the current round makes of the finger. Anything left out does nothing. */
export type Round = Partial<SteerHooks> & { hap?: (p: Person) => void; eaten?: (p: Person) => void; hungry?: () => readonly Person[]; move?: () => Move | null; layout?: () => void; /** A tap on somebody; true if it meant something here. */ tapped?: (p: Person) => boolean }

/** The ice-cream cart: everything that stays on stage from the first ribbon to the last lick. */
export class World {
  s: Stage
  readonly noises: Noises
  readonly talk: Talk
  readonly cone: Cone
  readonly steer: Steer
  readonly mouths: Mouths
  readonly kamil: Person
  readonly baby: Baby
  readonly bell: Sprite
  readonly sheets: Sheets & { ribbon: Sprite; near: Sprite }
  readonly stand: Sprite
  /** Customers on stage. */
  people: Person[] = []
  round: Round = {}
  /** How often a cone has been eaten, in all and on this ribbon. */
  eatenInAll = 0
  bigPram = false
  /** Kâmil stands at his cart, or (as the last customer) behind the counter. */
  kamilPlays = false
  standOut = false
  /** Behind everybody, in front of the houses. */
  readonly sky: Sprite
  /** People in the second row, each of them whole. */
  private readonly backRow: Sprite
  private readonly far: Sprite; private readonly counterG: Sprite; private readonly kamilBody: Sprite; private readonly post: Sprite
  private readonly tubs: Sprite[]
  private demoing = 0
  private readonly pale: Sprite
  private hinted = false
  private lonely = 0
  private early = 0
  /** Seconds since the cone was last steered, for the music. */
  private unsteered = 9
  private quiet = false
  /** Something small to do while a scene is playing and there is no cone to take. */
  meanwhile: (() => Move) | null = null

  constructor(readonly g: Game) {
    this.s = stageOf(g)
    this.noises = new Noises(g); this.talk = new Talk(g)
    g.background(g => street(g, stageOf(g)) + awning(g))
    const sheet = () => g.add('', { inert: true })
    this.far = sheet(); this.sky = sheet(); this.backRow = sheet()
    const bodies = sheet()
    this.kamilBody = sheet()
    this.counterG = sheet()
    this.tubs = TUBS.map(c => g.add(tub(c), { inert: true }))
    this.post = g.add('', { inert: true }); this.stand = g.add(coneStand(), { inert: true, alpha: 0 })
    const ribbon = sheet()
    this.bell = g.add(bell(), { inert: true })
    const heads = sheet(), hands = sheet(), kamilHead = sheet(), near = sheet(), cones = sheet()
    this.sheets = { bodies, heads, hands, ribbon, near }
    this.cone = new Cone(g, cones)
    this.steer = new Steer(g, this.cone, {
      bell: (i, back) => this.passBell(i, back),
      done: () => this.round.done?.(), tooEarly: () => this.tooEarly(), turnedBack: () => { this.people.forEach(p => void p.pirouette()); this.round.turnedBack?.() },
      left: () => this.leftRibbon(), dropped: loose => this.round.dropped?.(loose), grabbed: () => { this.stopDemo(); this.g.sfx('grab', { vol: 0.7 }); this.round.grabbed?.() },
      touched: p => { this.stopDemo(); this.touch(p) }, drawn: p => this.round.drawn?.(p), offered: to => this.mouths.offer(to),
    })
    this.mouths = new Mouths(g, this.cone, this.steer, { hungry: () => this.round.hungry?.() ?? this.people, hap: p => this.hap(p), eaten: p => void this.eaten(p) })
    this.kamil = new Person(g, 'kamil', { bodies: this.kamilBody, heads: kamilHead, hands: kamilHead }, this.cone.trail)
    this.kamil.greed = 0; this.kamil.room = 0
    this.baby = new Baby(g, this.far, () => this.cone.scoop)
    this.pale = g.add('', { parent: cones, inert: true, alpha: 0 })
    g.nextMove(() => (this.steer.live ? this.round.move?.() ?? null : this.meanwhile?.() ?? null))
    g.onLayout(() => this.layout())
    g.tick(dt => this.step(dt))
  }

  // ------------------------------------------------------------------ layout

  private layout(): void {
    const { g } = this, s = (this.s = stageOf(g))
    this.counterG.draw(counter(g, s))
    // In portrait there is room for Kâmil in front of his cart.
    if (g.portrait && !this.kamilPlays) this.stand.el.after(this.kamilBody.el); else this.counterG.el.before(this.kamilBody.el)
    this.tubs.forEach((t, i) => t.at(...s.tubs[i]))
    this.post.draw(bellPost(s.counter.top + 16 - s.bell.y)).at(s.bell.x, s.bell.y)
    this.bell.at(s.bell.x, s.bell.y - 70)
    this.stand.at(s.stand.x, s.stand.y)
    this.baby.sprite.moveTo(this.bigPram ? this.sheets.near : this.far)
    const pram = this.pramAt
    this.baby.sprite.at(pram.x, pram.y); this.baby.sprite.scale = this.bigPram ? 1 : s.pramScale
    this.steer.bellAt = { x: s.area.x1, y: s.area.bottom }
    this.placeKamil()
    this.round.layout?.()
  }
  private get pramAt(): Pt { const { s } = this; return this.bigPram ? s.bigPram : this.people.length === 2 ? s.pramOfTwo : s.pram }
  /** Ponçik makes room for new customers. */
  movePram(): void { const to = this.pramAt; if (this.baby.sprite.x !== to.x) void this.baby.sprite.to({ ...to }, { d: 0.6, ease: 'inOut' }) }
  private placeKamil(): void {
    const { s } = this
    if (this.kamilPlays) this.kamil.at(s.single.x, s.single.y, SCALE.single); else this.kamil.at(s.kamil.x, s.kamil.y, SCALE.kamil)
  }
  /** Something has moved to another place in the plan: draw it there. */
  refresh(): void { this.layout() }

  add(who: Who, at: Pt, scale: number, room: number, behind = false): Person {
    const { backRow: b } = this, p = new Person(this.g, who, behind ? { bodies: b, heads: b, hands: b } : this.sheets, this.cone.trail)
    p.at(at.x, at.y, scale); p.room = room
    this.people.push(p)
    return p
  }

  // ------------------------------------------------------------------ the finger on other things

  private touch(p: Pt): void {
    const { g, noises, steer } = this, loud = noises.tapped(), bump = () => { if (loud) this.baby.bump() }
    // In the last round the pram stands in front of everybody.
    if (this.bigPram && this.baby.covers(p)) return bump()
    const person = [...this.people, this.kamil].find(x => x.covers(p))
    if (person && this.round.tapped?.(person)) return
    if (person) {
      if (loud) { g.sfx('tap', { pitch: 0.7 }); noises.honk(person.look.pitch) }
      if (person === this.kamil) person.wag()
      return void person.poke()
    }
    if (this.baby.covers(p)) return bump()
    if (dist(p, { x: this.s.bell.x, y: this.s.bell.y }) < 78) {
      void this.bell.wobble(13)
      if (loud) noises.ting('C5')
      return this.overHere()
    }
    const { ribbon } = steer, on = ribbon?.track.nearest(p, ribbon.rolled, ribbon.shown)
    if (ribbon && on && on.d < 46) {
      const i = ribbon.bells.reduce((best, b, k) => (Math.abs(b.s - on.s) < Math.abs(ribbon.bells[best].s - on.s) ? k : best), 0), bell = ribbon.bells[i]
      if (loud && bell) noises.ting(bell.note, 0.25)
      return this.overHere()
    }
    const t = this.tubs.find(t => Math.hypot((p.x - t.x) / 66, (p.y - t.y + 8) / 36) < 1)
    if (t) { void t.squash(0.22); if (loud) g.sfx('squish', { pitch: 1.2 }); g.burst(t.x, t.y - 16, { n: 5, shape: 'dot', colors: [TUBS[this.tubs.indexOf(t)]], power: 220, size: 14 }); return }
    g.fx.ring(p.x, p.y, 46, C.snow, 0.35)
    if (loud) g.sfx('toy', { pitch: g.rnd.float(0.8, 1.3), vol: 0.5 })
  }
  /** The cone says: it's me you want. */
  private overHere(): void { if (this.steer.live && !this.steer.held) this.cone.hop(40) }

  // ------------------------------------------------------------------ the ribbon

  private passBell(i: number, back: boolean): void {
    const r = this.steer.ribbon!
    this.noises.ting(r.bells[i].note); r.ring(i, back)
    this.round.bell?.(i, back)
  }
  private leftRibbon(): void {
    this.steer.ribbon?.light(6)
    for (const p of this.people) p.hop(26)
    this.g.sfx('whoosh', { pitch: 1.3, vol: 0.5 })
    this.round.left?.()
  }
  private tooEarly(): void {
    void this.bell.wobble(7); this.noises.tin()
    this.steer.ribbon?.jingleCurl(); this.steer.ribbon?.light(5)
    this.g.miss(undefined, { quiet: true })
    if (++this.early % 2 === 0) void this.g.showHint()
  }
  /** DANNN! */
  strikeBell(): void {
    const { g, s } = this
    this.unsteered = 9
    void this.bell.wobble(30); this.noises.dannn()
    for (const [r, wait] of [[110, 0], [170, 0.1], [230, 0.2]]) g.after(wait, () => g.fx.ring(s.bell.x, s.bell.y, r, P.lemon, 0.5))
    g.burst(s.bell.x, s.bell.y - 20, { n: 14, shape: ['note', 'star'], colors: [P.brass, P.lemon, C.snow, P.cherry], power: 420, size: 22 })
  }

  // ------------------------------------------------------------------ mouths

  private hap(p: Person): void {
    this.g.hit()
    this.g.sfx('hap', { pitch: p.look.pitch })
    if (this.round.hap) this.round.hap(p)
    else void p.snapAir({ sound: () => this.noises.honk(p.look.pitch) })
  }
  /** Löp! The cone is gone, and a fresh one comes. */
  private async eaten(p: Person): Promise<void> {
    const { g, cone, steer, kamil } = this, from = { ...cone.pos }, way = { t: 0 }
    steer.live = false; steer.held = false
    this.eatenInAll++
    const nth = this.eatenInAll
    p.gape(1)
    void g.tween(cone, { size: 0.42 }, { d: 0.16, ease: 'in' })
    // The mouth may still be on its way to meet the cone.
    await g.tween(way, { t: 1 }, { d: 0.17, ease: 'in', onUpdate: () => { const m = p.mouthAt; cone.pos = { x: lerp(from.x, m.x, way.t), y: lerp(from.y, m.y + 26, way.t) } } })
    const m = p.mouthAt
    cone.hide(); g.sfx('lop'); g.after(0.3, () => g.sfx('yalama'))
    g.burst(m.x, m.y, { n: 9, shape: 'drop', colors: [cone.flavour, C.snow], power: 260, size: 15 })
    void p.relish()
    kamil.droop(1); g.after(0.35, () => this.noises.tin()); g.after(1.6, () => kamil.droop(0))
    // The first one is worth a word, then every third.
    if (nth % 3 === 1) this.talk.line(L.kamil.eaten)
    this.round.eaten?.(p)
  }
  /** The next cone, where it is needed. */
  async freshCone(at: Pt): Promise<void> {
    const { steer, cone } = this
    void cone.fresh(at)
    steer.on = !!steer.ribbon; steer.returning = false
    await this.g.wait(0.12)
    steer.live = true
  }

  // ------------------------------------------------------------------ help

  private step(dt: number): void {
    const { steer, g } = this, r = steer.ribbon
    if (r) this.noises.roll(r.rolled / r.track.length, steer.live && r.rolled < steer.progress - 2 ? 400 : 0)
    // The bells of the ribbon are the tune now: the churn keeps its voice down.
    this.unsteered = steer.held && steer.live ? 0 : this.unsteered + dt
    const quiet = this.unsteered < 1
    if (quiet !== this.quiet) { this.quiet = quiet; g.musicLevel(quiet ? 0.3 : 1, quiet ? 0.3 : 0.9) }
    if (!steer.live) { steer.idle = 0; this.lonely = 0; this.hinted = false; return }
    this.lure(dt)
    if (steer.idle < 5) { this.hinted = false; return }
    if (this.hinted) return
    this.hinted = true
    r?.light(4); this.cone.hop(); g.sfx('pop', { pitch: 1.4, vol: 0.4 })
    // The ghost hand comes at 6.5 s; the task is said again with it.
    g.after(1.7, () => { if (steer.idle > 6) this.talk.again() })
  }
  /** A cone that hangs about is too much for the nearest one: tiptoe, snap, and the cone hops aside. */
  private lure(dt: number): void {
    const { steer, cone, g } = this
    this.lonely = steer.held || steer.returning || cone.still < 0.1 ? 0 : this.lonely + dt
    if (this.lonely < 2) return
    const [p] = this.people.filter(p => !p.busy).sort((a, b) => dist(a.headAt, cone.scoop) - dist(b.headAt, cone.scoop))
    if (!p) return
    this.lonely = -5
    void p.creep(cone.scoop, () => { g.sfx('hap', { pitch: p.look.pitch }); if (!steer.held) cone.hop(54) })
  }
  /** A pale cone runs along `points` under a hand, until somebody touches the screen. */
  async demo(points: readonly Pt[], sec: number, atEnd?: () => void): Promise<void> {
    const { g, pale } = this, mine = ++this.demoing, p = { t: 0 }, last = points.length - 1
    pale.draw(`${coneArt(this.cone.flavour)}<g transform="translate(6 12)">${hand()}</g>`)
    pale.at(points[0].x, points[0].y)
    void pale.to({ alpha: 0.62 }, { d: 0.25 })
    await g.wait(0.3)
    await g.tween(p, { t: 1 }, { d: sec, ease: 'inOut', onUpdate: () => {
      if (mine !== this.demoing) return
      const i = Math.min(last - 1, Math.floor(p.t * last)), f = p.t * last - i, a = points[i], b = points[i + 1]
      pale.at(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f)
    } })
    if (mine !== this.demoing) return
    atEnd?.()
    await pale.to({ alpha: 0 }, { d: 0.3 })
  }
  stopDemo(): void { if (this.demoing++) void this.pale.to({ alpha: 0 }, { d: 0.12 }) }
  /** Every ribbon starts with a clean slate. */
  lay(r: Ribbon | null): void { this.early = 0; this.steer.follow(r); this.mouths.tips = [] }
}
