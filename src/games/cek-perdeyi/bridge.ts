import { el, mix, setMarkup, type Game, type Move, type Pt, type Sprite } from '../../kit'
import { SPAN, WAGON_W, boat, bridgePlan, carriage, engine, farAway, lastWagon, river, shimmer, viaduct, type BridgePlan } from './bridge-art'
import { windowFrame } from './geometry'
import { MAN_H, TOWER_H, dressed, manAt, perch, type Mark } from './guests'
import { ALL, NAVY, glowOf, lightOf, type Mask } from './light'
import { L } from './lines'
import type { Tune } from './music'
import { doll, type Who } from './passengers'
import { flagPose, mubeccel } from './props'
import * as sound from './sounds'
import { PRIO, type Speech } from './speech'
import type { Left } from './station'
import { darkWindow, stillWindow } from './still'

/** What a guest gets from the passenger below its new place. A second time takes it off again. */
const GIFT: Record<Left['plan']['who'], Mark> = { nuri: 'slippers', mujgan: 'flat', fikret: 'stack', twins: 'upside' }
/** Ironed or upside down, never both: a guest has to stay somebody. */
const INSTEAD: Partial<Record<Mark, Mark>> = { flat: 'upside', upside: 'flat' }
function wear(marks: Set<Mark>, gift: Mark): void {
  if (marks.delete(gift)) return
  marks.add(gift)
  const old = INSTEAD[gift]
  if (old) marks.delete(old)
}
interface RoofGuest {
  m: Mask; marks: Set<Mark>; sprite: Sprite; slot: number
  /** Its three tuba players: 0 = a tower, 1 = side by side, and how large each is then. */
  men: { row: number; size: number }
}
interface Giant { sprite: Sprite; slot: number; light: Mask; guest: RoofGuest | null; until: number; scale: number; down: boolean }
interface Touch {
  start: Pt; mode: 'wait' | 'done' | 'leaving'; onLast: boolean; dx: number
  /** When the train began to roll under the finger, and whether the hand had just asked for that. */
  since: number; asked: boolean
}
/** How long the push that ends everything has to take at least, unless it was asked for. Whatever is quicker was meant for the guests. */
const SLOW = 0.5
/** What can be done here, and what is said while the hand shows it. */
type Show = 'shuffle' | 'giant' | 'exit'
const LINE: Record<Show, string> = { shuffle: L.tipi.shuffle, giant: L.tipi.tapWindow, exit: L.mubeccel.lastWagon }

/** The finale: the whole train on a high bridge by moonlight, glowing as the child has left it. */
export class Bridge {
  private far: SVGGElement; private near: SVGGElement; private arches: SVGGElement; private glow: SVGGElement
  private train: Sprite
  private boat: Sprite
  private cars: Sprite[] = []; private windows: Sprite[] = []; private loco: Sprite; private last: Sprite; private lady: Sprite
  private guests: (RoofGuest | null)[] = [null, null, null, null]
  private lit = [false, false, false, false]
  /** Whose guest is out on the roof already. It climbs only once: after a push its place may stay empty. */
  private climbed = [false, false, false, false]
  private giant: Giant | null = null
  private touch: Touch | null = null
  private scroll = 0; private speed = 1; private sag = [0, 0, 0, 0]; private bow = { at: 1.5, v: 0 }
  private shuffled = 0; private grown = 0; private flagUp = false; private flag = { up: 0 }
  private idle = 0; private ready = false; private leaving = false
  /** Hints given since the last touch. */
  private hints = 0
  /** What the hand shows until the next touch; null = whatever leads on. */
  private show: Show | null = null
  /** The toy that was played with or shown last. */
  private toy: 'shuffle' | 'giant' = 'giant'
  private smoke: { e: Element; t: number }[] = []
  private shake = { v: 0 }
  /** How high the track between the far hills runs, and what puts the train in its place while it leaves. */
  private pass = 0; private away: (() => void) | null = null
  private done!: () => void
  readonly gone = new Promise<void>(res => { this.done = res })

  constructor(private g: Game, private speech: Speech, private tune: Tune, private left: Left[]) {
    const root = el('g', {}, g.layers.main)
    this.far = el('g', {}, root); this.near = el('g', {}, root)
    // The hills are drawn anew when the screen turns; what is on its way between them stays.
    setMarkup(this.far, '<g class="behind"></g><g class="between"></g><g class="before"></g>')
    setMarkup(this.near, '<g class="river"></g><g class="glow"></g><g class="arches"></g>')
    this.arches = this.near.querySelector('.arches')!; this.glow = this.near.querySelector('.glow')!
    this.train = g.add('', { parent: this.near })
    this.boat = g.add(boat(), { parent: this.near }).idle('sway', 1, 3.4)
    const car = lastWagon()
    this.last = g.add(car.back + '<g class="lady"></g>' + car.front, { parent: this.train })
    this.lady = g.add(mubeccel(), { parent: this.last.$('.lady')!, scale: 0.5, y: -44 }).idle('breathe', 0.7, 3)
    this.loco = g.add('<g class="smoke"></g>' + engine(), { parent: this.train })
    for (let i = 0; i < 4; i++) {
      this.cars.push(g.add('', { parent: this.train }))
      this.windows.push(g.add('', { parent: this.cars[i] }))
    }
    this.smoke = Array.from({ length: 6 }, (_, i) => ({ e: el('circle', { r: 10, fill: '#C9D0F2' }, this.loco.$('.smoke')!), t: i / 6 }))
    for (let i = 0; i < 4; i++) this.paint(i)
    g.onLayout(() => this.layout())
    g.tick((dt, now) => this.tick(dt, now))
    g.surface({ down: p => this.down(p), move: p => this.move(p), up: (_, cancelled) => this.up(cancelled) })
  }
  private get p(): BridgePlan { return bridgePlan(this.g) }

  /** Pull back from the last window until the whole train can be seen; the lamps go on one after the other. */
  async open(offset: number): Promise<void> {
    const { g, p } = this, f = windowFrame(g), k = f.s / p.win, x0 = f.x + offset - (p.xs[3] - 300 * p.win) * k, y0 = f.y - p.top * k
    const cam = { k, x: x0, y: y0, far: 1.25 }
    const set = () => {
      this.near.setAttribute('transform', `translate(${cam.x.toFixed(1)} ${cam.y.toFixed(1)}) scale(${cam.k.toFixed(4)})`)
      this.far.setAttribute('transform', `translate(${(g.W / 2 * (1 - cam.far)).toFixed(1)} ${(g.H / 2 * (1 - cam.far)).toFixed(1)}) scale(${cam.far.toFixed(4)})`)
    }
    this.lit[3] = true; this.paint(3); set()
    this.tune.rolling = true; this.tune.turns = false; this.sing()
    g.after(0.3, () => g.sfx('lokomotif', { vol: 0.8 }))
    // The camera shrinks evenly to the eye only if its zoom, not its size, runs at an even pace.
    const t = { v: 0 }
    await g.tween(t, { v: 1 }, { d: 1.5, ease: 'inOut', onUpdate: () => { const z = k ** (1 - t.v), u = (z - 1) / (k - 1); cam.k = z; cam.x = x0 * u; cam.y = y0 * u; cam.far = 1 + 0.25 * (1 - t.v); set() } })
    this.near.removeAttribute('transform'); this.far.removeAttribute('transform')
    this.ready = true
    this.speech.say(L.tipi.allLit, PRIO.success)
    for (let i = 0; i < 4; i++) { if (!this.shuffled && !this.grown) this.switchOn(i); await g.wait(0.4) }
    // All the lights are on. From here on everything is play, and many children leave it by the home button.
    g.earn()
    this.idle = 0
    if (this.empty) { if (!this.grown) this.speech.say(L.tipi.tapWindow, PRIO.task, () => !this.grown) } else if (!this.shuffled && !this.show) this.speech.say(L.tipi.shuffle, PRIO.task, () => !this.shuffled)
  }
  /** Lamp on, one more part in the tune, and somebody climbs out onto the roof. */
  private switchOn(i: number): void {
    const { g } = this, { climber } = this.left[i]
    if (this.climbed[i]) return
    this.climbed[i] = true
    if (this.lit[i] && !climber) return
    this.lit[i] = true
    if (climber) {
      const s = g.add('', { parent: this.train, scale: 0.05 }), guest: RoofGuest = { m: climber, marks: new Set(), sprite: s, slot: i, men: { row: 0, size: 1 } }
      this.guests[i] = guest
      s.draw(dressed(climber, guest.marks))
      const { x, y, k } = this.roof(i)
      s.at(x, y + 50); void s.leap(x, y, { d: 0.42, height: 70 }); void s.to({ scale: k }, { d: 0.35, ease: 'back' })
      s.idle('breathe', 1.4, 1.1 + i * 0.13)
    }
    this.paint(i)
    void this.windows[i].pop(1.08)
    g.sfx('click', { pitch: 1.2 }); g.note('bell', ['C5', 'E5', 'G5', 'A5'][i], { vol: 0.35 })
    this.sing()
  }
  private ensureLit(): void { for (let i = 0; i < 4; i++) this.switchOn(i) }
  private sing(): void {
    this.tune.lights = this.giant ? [this.giant.light] : this.left.flatMap((_, i) => (this.lit[i] ? [this.lightOf(i)] : []))
  }
  /** The light a window is known by from afar: its guest's. */
  private lightOf(i: number): Mask { return this.left[i].climber }

  // ---------------------------------------------------------------- drawing

  private paint(i: number): void {
    const l = this.left[i], flood = this.giant?.down ? this.giant.light : null, giantHere = this.giant?.slot === i && !this.giant.guest
    this.windows[i].draw(this.lit[i] ? stillWindow({ plan: l.plan, stops: l.stops, out: giantHere ? 'passenger' : l.climber || null, flood }) : darkWindow())
    this.glow.children[i]?.setAttribute('fill', this.lit[i] ? glowOf(flood ?? this.lightOf(i)) : '#18225E')
  }
  /** Standing place and size of the guest at a window. */
  private roof(i: number): { x: number; y: number; k: number } { const { p } = this; return { x: p.xs[i], y: p.roof + 2 + this.sag[i], k: p.guest } }

  private layout(): void {
    const { g, p } = this, d = g.view.y + g.view.h - p.water
    const far = farAway(g)
    setMarkup(this.far.querySelector('.behind')!, far.back); setMarkup(this.far.querySelector('.before')!, far.front)
    this.pass = far.y
    setMarkup(this.near.querySelector('.river')!, river(g)); setMarkup(this.arches, viaduct(g))
    setMarkup(this.glow, p.xs.map(x => `<g transform="translate(${x} ${p.water})">${shimmer(WAGON_W(p) * 0.62, d)}</g>`).join(''))
    if (this.away) this.away(); else this.train.stop().at(0, 0)
    this.boat.at(...g.pos<[number, number]>([886, 650], [540, 912])); this.boat.scale = g.pos(0.72, 1.05)
    this.last.at(p.last, p.deck); this.last.scale = p.s
    this.loco.at(p.loco, p.deck); this.loco.scale = p.s
    this.cars.forEach((c, i) => {
      c.at(p.xs[i], p.deck)
      this.windows[i].moveTo(this.near)
      c.draw(carriage(p)); this.windows[i].moveTo(c)
      this.windows[i].at(-300 * p.win, p.top - p.deck); this.windows[i].scale = p.win
      this.paint(i)
    })
    for (const r of this.guests) if (r && r !== this.giant?.guest) { const { x, y, k } = this.roof(r.slot); r.sprite.stop().at(x, y); r.sprite.scale = k; g.clock.stop(r.men); r.men.row = 0 }
    if (this.giant) { const r = this.giant.guest, fit = this.giantSize(r); if (r) { g.clock.stop(r.men); Object.assign(r.men, fit.men) } this.giant.scale = fit.scale; this.giant.sprite.stop().at(this.giantX(this.giant), p.roof + 2); this.giant.sprite.scale = this.giant.scale }
  }

  private tick(dt: number, now: number): void {
    const { g, p, train } = this
    this.scroll = (this.scroll + dt * 62 * this.speed) % SPAN
    this.arches.setAttribute('transform', `translate(${(-this.scroll).toFixed(1)} 0)`)
    for (const w of this.train.el.querySelectorAll('.wheel')) { const r = w.getAttribute('transform')!.replace(/ rotate.*/, ''); w.setAttribute('transform', `${r} rotate(${((now * 200 * this.speed) % 360).toFixed(0)})`) }
    this.glow.setAttribute('transform', `translate(${train.x.toFixed(1)} 0)`)
    // The deck jogs the carriages one after the other; under a giant the whole train bends.
    for (let i = 0; i < 4; i++) {
      this.sag[i] = this.bow.v * Math.max(0, 1 - Math.abs(i - this.bow.at) * 0.42)
      const c = this.cars[i], jog = Math.max(0, Math.sin(now * 5.2 - i * 0.9)) ** 8 * 2.5
      c.y = p.deck + this.sag[i] - jog
      c.rot = this.bow.v * 0.16 * Math.sign(this.bow.at - i) * (Math.abs(i - this.bow.at) < 2 ? 1 : 0.4)
      const r = this.guests[i]
      if (r && r !== this.giant?.guest && !g.clock.isTweening(r.sprite)) r.sprite.y = this.roof(i).y - jog
    }
    for (const r of this.guests) if (r) this.poseMen(r)
    if (this.giant?.down && !g.clock.isTweening(this.giant.sprite)) this.giant.sprite.y = p.roof + 2 + this.sag[this.giant.slot]
    ;[...this.glow.children].forEach((c, i) => [...c.children].forEach((b, k) => b.setAttribute('transform', `translate(${(Math.sin(now * 1.7 + k * 0.9 + i) * (5 + k * 1.2)).toFixed(1)} 0)`)))
    for (const s of this.smoke) {
      s.t = (s.t + dt * 0.45 * Math.max(0.6, this.speed)) % 1
      s.e.setAttribute('transform', `translate(${(40 - s.t * 150 * this.speed).toFixed(1)} ${(-152 - s.t * 70).toFixed(1)}) scale(${(0.6 + s.t * 1.9).toFixed(2)})`)
      s.e.setAttribute('opacity', (0.55 * (1 - s.t)).toFixed(2))
    }
    if (this.ready && !this.leaving) this.near.setAttribute('transform', this.shake.v > 0.2 ? `translate(0 ${(Math.sin(now * 60) * this.shake.v).toFixed(1)})` : '')
    if (this.giant && now > this.giant.until && !this.pushing && !this.teasing) this.shrink()
    this.watch(dt)
  }

  /** The tuba players do not grow with their giant. */
  private poseMen(r: RoofGuest): void {
    const tower = r.sprite.$('.tower'), { row, size } = r.men
    if (!tower) return
    const own = this.p.guest * (1 + (size - 1) * row), k = (v: number) => Math.min(1, own / Math.max(0.05, v)).toFixed(3)
    tower.setAttribute('transform', `scale(${k(r.sprite.sx)} ${k(r.sprite.sy)})`)
    for (let i = 0; i < 3; i++) tower.children[i]?.setAttribute('transform', manAt(i, row))
  }

  // ---------------------------------------------------------------- the two toys

  /** The train gives a jerk: every guest slides one window along and gets what the passenger there has to give. */
  private shuffle(dir: number): void {
    const { g } = this
    this.ensureLit(); if (this.giant) this.shrink()
    this.shuffled++; this.idle = 0; this.toy = 'shuffle'
    const old = this.guests, order = dir > 0 ? [0, 1, 2, 3] : [3, 2, 1, 0]
    this.guests = old.map((_, i) => old[(i - dir + 4) % 4])
    const t = { v: 0 }
    void g.tween(t, { v: dir * 30 }, { d: 0.12, onUpdate: () => { if (!this.leaving) this.train.x = t.v } }).then(() => g.tween(t, { v: 0 }, { d: 0.6, ease: 'elastic', onUpdate: () => { if (!this.leaving && !this.pushing) this.train.x = t.v } }))
    g.sfx('creak', { pitch: 1.2 }); g.sfx('drumroll', { vol: 0.5 })
    if (!old.some(Boolean)) {
      // Nobody on the roof to slide: then the passengers dance.
      for (const [n, i] of order.entries()) g.after(n * 0.12, () => { void this.cars[i].hop(34, 0.4); g.sfx('boing', { pitch: 0.9 + n * 0.15, vol: 0.6 }) })
    }
    for (const [n, i] of order.entries()) {
      const r = this.guests[i]
      if (!r) continue
      const wraps = Math.abs(i - r.slot) > 1, from = this.p.xs[r.slot], gift = GIFT[this.left[i].plan.who], mine = this.shuffled
      r.slot = i
      wear(r.marks, gift)
      const { x, y, k } = this.roof(i), s = r.sprite, wait = 0.05 + n * 0.15
      const arrive = () => { if (mine === this.shuffled && !s.removed) this.unwrap(r, gift) }
      // Whatever it was doing ends here: climbing out, shrinking after its time as a giant, or the push before. An older movement would pull it back to its old window.
      s.stop(); s.rot = 0
      if (wraps) {
        // Ducks into its window and comes up at the other end, wherever that is by then: the screen may have been turned.
        void s.to({ x: from, sx: k * 0.7, sy: 0.02, y: y + 20 }, { d: 0.16, ease: 'in' }).then(async () => {
          if (mine !== this.shuffled) return
          const { x, y, k } = this.roof(i)
          s.at(x, y + 40)
          // Tapped already? Then it comes up as a giant.
          if (this.giant?.guest !== r) await s.to({ sx: k, sy: k, y }, { d: 0.3, delay: wait * 0.4, ease: 'back' })
          arrive()
        })
      } else {
        void s.to({ scale: k, y }, { d: 0.25, ease: 'back' })
        void s.to({ rot: dir * -14 }, { d: 0.1 }).then(() => s.to({ rot: 0 }, { d: 0.35, ease: 'back' }))
        void s.to({ x }, { d: 0.32, ease: 'inOut' }).then(() => g.wait(wait * 0.6)).then(arrive)
      }
    }
    if (this.shuffled === 1) g.after(1.6, () => { if (!this.grown && !this.show) this.speech.say(L.tipi.tapWindow, PRIO.task, () => !this.grown) })
  }
  private unwrap(r: RoofGuest, gift: Mark): void {
    const { g } = this
    r.sprite.draw(dressed(r.m, r.marks)); void r.sprite.hop(38, 0.32); void r.sprite.squash(gift === 'flat' ? 0.5 : 0.25)
    if (gift === 'slippers') { sound.slipperStep(g, 0); g.after(0.1, () => sound.slipperStep(g, 1)) } else if (gift === 'flat') g.sfx('utu', { pitch: 1.3 }); else if (gift === 'stack') g.sfx('tuba', { pitch: 1.3, vol: 0.7 }); else g.sfx('slideUp', { pitch: 1.3, vol: 0.6 })
    const c = r.sprite.center()
    g.burst(c.x, c.y - 40, { n: 6, colors: [lightOf(r.m), NAVY.stripe], shape: 'star', power: 220, life: 0.5 })
  }

  /**
   * How big somebody can get without losing his hat off the screen. Everyone is to be equally huge, so a tower of
   * tuba players that does not fit above its giant has to give way, and not the giant: they stand side by side then.
   */
  private giantSize(r: RoofGuest | null): { scale: number; men: RoofGuest['men'] } {
    const { g, p } = this, top = p.roof - Math.max(g.view.y, -40), room = top - 24, tower = { row: 0, size: 1 }
    if (!r) return { scale: Math.min(g.pos(0.92, 1.3), room / 330), men: tower }
    const flat = r.marks.has('flat'), scale = Math.min(flat ? 1.8 : g.pos(1.6, 2.1), room / (flat ? 80 : 160)), high = -perch(r.m, r.marks)[1]
    if (!r.marks.has('stack') || high * scale + TOWER_H * p.guest <= room) return { scale, men: tower }
    const man = MAN_H * p.guest, size = Math.min(0.85, Math.max(0.68, (top - 8 - high * scale) / man))
    return { scale: Math.min(scale, (top - 8 - man * size) / high), men: { row: 1, size } }
  }
  private giantX(q: Giant): number { const half = (!q.guest ? 120 : q.guest.marks.has('flat') ? 140 : 105) * q.scale; return Math.min(this.g.W - half, Math.max(half, this.p.xs[q.slot])) }

  private grow(i: number): void {
    const { g } = this
    this.ensureLit()
    if (this.giant) { if (this.giant.slot === i) { this.stomp(); return } this.shrink() }
    this.grown++; this.idle = 0; this.toy = 'giant'
    const r = this.guests[i], { scale, men } = this.giantSize(r), sprite = r?.sprite ?? g.add(doll(this.left[i].plan.who === 'twins' ? 'lale' : this.left[i].plan.who as Who, 0, this.left[i].plan.who === 'mujgan' ? 'grumpy' : 'joy'), { parent: this.train, x: this.p.xs[i], y: this.p.roof, scale: this.p.win })
    const q: Giant = (this.giant = { sprite, slot: i, light: r ? r.m : 0, guest: r, until: Infinity, scale, down: false })
    sprite.stop(); sprite.rot = 0; sprite.toFront()
    this.paint(i)
    g.sfx('slideUp', { pitch: 0.7 }); this.speech.drop()
    if (r) { r.men.size = men.size; void g.tween(r.men, { row: men.row }, { d: 0.5, delay: 0.06, ease: 'inOut' }) }
    // Asked anew at every step, because the screen may be turned in between.
    const y = () => this.p.roof + 2
    void (async () => {
      const k = sprite.scale
      await sprite.to({ sx: k * 1.3, sy: k * 0.7 }, { d: 0.12 }); if (this.giant !== q) return
      void sprite.to({ x: this.giantX(q) }, { d: 0.42, ease: 'inOut' })
      void sprite.to({ y: y() - g.pos(40, 90) }, { d: 0.3, ease: 'out' })
      await sprite.to({ sx: q.scale * 0.92, sy: q.scale * 1.08 }, { d: 0.32, ease: 'back' }); if (this.giant !== q) return
      await sprite.to({ y: y(), sx: q.scale, sy: q.scale }, { d: 0.13, ease: 'in' }); if (this.giant !== q) return
      q.down = true
      this.impact(1)
      for (let k = 0; k < 4; k++) this.paint(k)
      this.sing(); sound.arrival(g, q.light)
      if (!this.flagUp) this.speech.say(L.tipi.giant, PRIO.success)
      q.until = g.clock.now + 4
      if (!r) this.stillIroning(q)
      this.raiseFlag()
    })()
  }
  /** The secret giant: a passenger nobody has visited. */
  private stillIroning(q: Giant): void {
    const arm = q.sprite.$('.armL')
    const off = this.g.tick((_, now) => { if (this.giant === q) arm?.setAttribute('transform', `rotate(${(30 + Math.sin(now * 5) * 26).toFixed(1)} -42 -180)`); else off() })
  }
  private impact(f: number): void {
    const { g, giant: q } = this
    if (!q) return
    sound.boom(g); void q.sprite.squash(0.22 * f)
    this.bow.at = q.slot
    void g.tween(this.bow, { v: 25 * f }, { d: 0.07 }).then(() => g.tween(this.bow, { v: this.giant ? 11 : 0 }, { d: 0.7, ease: 'elastic' }))
    this.shake.v = 8 * f; void g.tween(this.shake, { v: 0 }, { d: 0.45 })
    for (const r of this.guests) if (r && r !== q.guest) void r.sprite.hop(26 + g.rnd.int(0, 26), 0.36)
    void this.lady.hop(30, 0.36)
    const { p } = this, c = [lightOf(q.light), mix(lightOf(q.light), '#ffffff', 0.5)]
    g.burst(p.xs[q.slot], p.roof, { n: 16, colors: c, shape: 'paper', power: 420, angle: -90, spread: 170 })
    g.burst(p.xs[q.slot], p.water + 6, { n: 12, colors: ['#8FA0F0', '#C9D4FF'], shape: 'drop', power: 380, angle: -90, spread: 70 })
  }
  private stomp(): void {
    const { g, giant: q } = this
    if (!q?.down) return
    this.idle = 0; this.toy = 'giant'; q.until = g.clock.now + 4
    void q.sprite.hop(g.pos(46, 80), 0.3).then(() => { if (this.giant === q) this.impact(0.85) })
  }
  private shrink(): void {
    const { g, giant: q, p } = this
    if (!q) return
    this.giant = null
    g.sfx('pop', { pitch: 0.6 }); g.sfx('slideDown', { pitch: 1.4, vol: 0.6 })
    void g.tween(this.bow, { v: 0 }, { d: 0.5, ease: 'elastic' })
    q.sprite.stop()
    if (q.guest) { const { x, y, k } = this.roof(q.guest.slot); void g.tween(q.guest.men, { row: 0 }, { d: 0.35, ease: 'inOut' }); q.sprite.at(q.sprite.x, y); void q.sprite.to({ x, scale: k }, { d: 0.25, ease: 'back' }) } else void q.sprite.to({ scale: 0.02, y: p.roof + 40 }, { d: 0.22, ease: 'in' }).then(() => q.sprite.remove())
    for (let k = 0; k < 4; k++) this.paint(k)
    this.sing()
  }

  // ---------------------------------------------------------------- touch

  /** Which window (with the space above it) is under the finger. */
  private column(q: Pt): number { const { p } = this, half = WAGON_W(p) / 2 + 3, i = p.xs.findIndex(x => Math.abs(q.x - x) <= half); return q.y > p.roof - 150 * p.guest - 40 && q.y < p.deck + 12 ? i : -1 }
  private onLast(q: Pt): boolean { const { p } = this, half = 66 * p.s; return Math.abs(q.x - p.last) < half && q.y > p.deck - 190 * p.s && q.y < p.deck + 24 }
  private onLoco(q: Pt): boolean { const { p } = this; return Math.abs(q.x - p.loco) < 90 * p.s && q.y > p.deck - 190 * p.s && q.y < p.deck + 24 }
  private onGiant(q: Pt): boolean { const z = this.giant; return !!z?.down && Math.abs(q.x - z.sprite.x) < (z.guest ? 90 : 95) * z.scale && q.y < this.p.roof && q.y > this.p.roof - (z.guest ? 165 : 330) * z.scale - (z.guest?.marks.has('stack') ? (z.guest.men.row ? MAN_H : TOWER_H) * this.p.guest : 0) }

  /** Is the train in the hand? A finger that only lies on the glass holds nothing up: nobody and nothing may wait for it. */
  private get pushing(): boolean { return this.touch?.mode === 'leaving' }
  /** Is a finger just about to make the giant stomp? Then he does not leave under it. */
  private get teasing(): boolean { const t = this.touch; return t?.mode === 'wait' && this.g.input.busy && (this.onGiant(t.start) || this.column(t.start) === this.giant?.slot) }

  private down(q: Pt): void {
    const asked = this.show === 'exit'
    this.idle = this.hints = 0; this.show = null
    if (!this.ready || this.leaving) return
    const { g } = this
    this.touch = { start: q, since: 0, asked, mode: 'wait', onLast: this.onLast(q), dx: 0 }
    const i = this.column(q)
    if (this.onGiant(q)) void this.giant!.sprite.squash(0.08)
    else if (i >= 0) { void this.windows[i].squash(0.08); this.guests[i]?.sprite.squash(0.12); g.sfx('tap') }
    else if (this.touch.onLast) this.whistle()
    else if (this.onLoco(q)) this.toot()
    else if (Math.abs(q.x - this.boat.x) < 90 && Math.abs(q.y - this.boat.y + 30) < 70) this.wake()
    else if (q.y > this.p.water) { g.sfx('splash', { pitch: 1.3, vol: 0.6 }); g.burst(q.x, q.y, { n: 8, colors: ['#8FA0F0', '#C9D4FF'], shape: 'drop', power: 280, angle: -90, spread: 80 }) }
    else { g.note('bell', g.rnd.pick(['C6', 'D6', 'E6', 'G6', 'A6']), { vol: 0.25 }); g.burst(q.x, q.y, { n: 5, colors: ['#FFF1CF', '#C9D4FF'], shape: 'star', power: 150, gravity: 0, life: 0.6 }) }
  }
  private move(q: Pt): void {
    const t = this.touch, { g } = this
    if (!t || t.mode === 'done') return
    const dx = q.x - t.start.x, dy = q.y - t.start.y
    t.dx = dx
    if (t.mode === 'leaving') { this.roll(dx); return }
    if (t.onLast && this.flagUp && dx > 30 && Math.abs(dx) > Math.abs(dy)) { t.mode = 'leaving'; t.since = g.clock.now; g.clock.stop(this.train); this.roll(dx) }
    else if (Math.abs(dx) >= 60 && Math.abs(dx) > Math.abs(dy)) { t.mode = 'done'; this.shuffle(Math.sign(dx)) }
    else if (Math.abs(dy) >= 45 && Math.abs(dy) > Math.abs(dx)) {
      const i = this.column(t.start)
      t.mode = 'done'
      if (this.onGiant(t.start)) this.stomp(); else if (i >= 0) this.grow(i)
    }
  }
  /** How far the last wagon has to be pushed: as far as half the screen is wide, and no hand does that by accident. */
  private get way(): number { return Math.min(780, Math.max(450, this.g.view.w * 0.5)) }
  private up(cancelled = false): void {
    const t = this.touch
    this.touch = null; this.idle = 0
    if (!t || !this.ready || this.leaving) return
    if (t.mode === 'leaving') {
      if (!cancelled && t.dx >= this.way && (t.asked || this.g.clock.now - t.since >= SLOW)) { void this.leave(); return }
      // Not a real push: the train rolls back, and everybody has slid along.
      this.speed = 1; this.train.x = 0
      if (t.dx >= 60) this.shuffle(1)
      return
    }
    // A resting thumb that gives way to the playing finger has not tapped anything.
    if (t.mode !== 'wait' || cancelled) return
    const i = this.column(t.start)
    if (this.onGiant(t.start)) this.stomp()
    else if (i >= 0) this.grow(i)
  }
  /** Pushed from behind, the train starts to move under the finger, so everybody can see what this push is. */
  private roll(dx: number): void {
    const x = Math.max(0, dx - 30)
    this.train.x = x * 0.22; this.speed = 1 + x / 160
    this.rollTick(Math.floor(x / 70))
  }
  private rolled = 0
  private rollTick(n: number): void { if (n !== this.rolled) { this.rolled = n; sound.wheels(this.g, 0.3) } }
  /** The duck in the boat was asleep. */
  private wake(): void {
    const { g, boat: b } = this, mine = ++this.woken
    sound.quack(g); void b.hop(22, 0.4); b.draw(boat(true))
    g.burst(b.x, b.y, { n: 7, colors: ['#8FA0F0', '#C9D4FF'], shape: 'drop', power: 240, angle: -90, spread: 120 })
    g.after(1.6, () => { if (mine === this.woken) b.draw(boat()) })
  }
  private woken = 0
  private whistle(): void {
    const { g } = this
    g.sfx('duduk'); void this.lady.squash(0.15)
  }
  private toot(): void {
    const { g } = this
    g.sfx('lokomotif'); void this.loco.squash(0.14)
    for (const s of this.smoke) s.t *= 0.4
    const c = this.loco.center()
    g.burst(c.x + 40 * this.p.s, c.y - 150 * this.p.s, { n: 10, colors: ['#C9D0F2', '#ffffff'], shape: 'dot', power: 260, gravity: -160, size: 30, angle: -90, spread: 60 })
    g.after(0.12, () => {
      for (const r of this.guests) if (r && r !== this.giant?.guest) void r.sprite.hop(44 + g.rnd.int(0, 20))
      this.cars.forEach((c, i) => g.after(i * 0.05, () => void c.hop(22, 0.35)))
      void this.lady.hop(50)
    })
  }

  // ---------------------------------------------------------------- the end

  private raiseFlag(): void {
    if (this.flagUp) return
    this.flagUp = true
    this.lady.calm()
    void this.g.tween(this.flag, { up: 1 }, { d: 0.45, delay: 1.2, ease: 'back', onUpdate: () => {
      const f = flagPose(this.flag.up)
      this.lady.$('.arm-flag')?.setAttribute('transform', f.arm); this.lady.$('.stick')?.setAttribute('transform', f.stick); this.lady.$('.cloth')?.setAttribute('transform', f.cloth)
    } })
  }
  private async leave(): Promise<void> {
    if (this.leaving) return
    this.leaving = true
    const { g, train } = this
    if (this.giant) this.shrink()
    this.near.removeAttribute('transform')
    this.speech.say(L.mubeccel.bye, PRIO.success)
    g.sfx('lokomotif'); sound.wheels(g); for (const d of [0.5, 0.95, 1.35, 1.7]) g.after(d, () => sound.wheels(g, 0.3 - d * 0.12))
    const pace = { v: this.speed }
    void g.tween(pace, { v: 4 }, { d: 1.2, onUpdate: () => { this.speed = pace.v } })
    // Off the bridge, and once more, tiny, between the far hills, until only its lights are left.
    // Every place is asked for anew in each step, as the screen may be turned on the way.
    const out = { v: 0 }, x0 = train.x
    train.stop(); this.away = () => { train.x = x0 + (g.view.w + 120 - x0) * out.v }
    await g.tween(out, { v: 1 }, { d: 1.5, ease: 'in', onUpdate: this.away })
    this.glow.setAttribute('display', 'none')
    const t = { v: 0 }
    train.moveTo(this.far.querySelector('.between')!)
    g.sfx('lokomotif', { pitch: 1.9, vol: 0.3 })
    this.away = () => {
      const k = 0.21 - t.v * 0.11
      train.sx = -k; train.sy = k; train.at(g.view.x + g.view.w * (1.18 - t.v * 0.6), this.pass + 12 - this.p.deck * k)
      train.alpha = Math.min(1, (1 - t.v) * 4)
    }
    await g.tween(t, { v: 1 }, { d: 2.4, ease: 'linear', onUpdate: this.away })
    this.tune.lights = []; this.tune.rolling = false
    this.done()
  }

  // ---------------------------------------------------------------- help

  /** Every window was left in lamplight, so nobody is on the roof, and there is nobody to slide along: then it is all about the windows. */
  private get empty(): boolean { return !this.guests.some(Boolean) }

  private watch(dt: number): void {
    const { g } = this
    if (!this.ready || this.leaving || this.pushing || g.input.busy) return
    this.idle += dt
    const slid = this.shuffled > 0 || this.empty, learnt = slid && this.flagUp
    if (this.idle > 45) { void this.leave(); return }
    if (this.idle < (learnt ? 20 : 6) + this.hints * 11) return
    this.hints++
    // Push the train, tap a window, by turns, until both have been found. Only then, and only after a long rest, the way out.
    this.show = learnt ? 'exit' : !this.flagUp && (slid || this.hints % 2 === 0) ? 'giant' : 'shuffle'
    if (learnt ? this.hints < 3 : this.hints > 1 && this.hints < 4) this.speech.say(LINE[this.show], PRIO.task)
    void g.showHint()
  }
  nextMove(): Move | null {
    if (!this.ready || this.leaving || this.pushing) return null
    const { p, g } = this, y = p.deck - 80 * p.s, n = 24
    switch (this.show ?? (!this.shuffled && !this.empty ? 'shuffle' : !this.flagUp ? 'giant' : 'exit')) {
      case 'shuffle': return { drag: [{ x: p.xs[1], y: p.top + 60 }, { x: p.xs[1] + g.pos(180, 150), y: p.top + 60 }] }
      case 'giant': return this.giant && !this.giant.down ? null : { tap: { x: p.xs[this.next()], y: p.top + 40 * p.s } }
      // Many points make a steady push, neither hasty for the hand nor for the robot.
      case 'exit': return this.flagUp ? { drag: Array.from({ length: n + 1 }, (_, i) => ({ x: p.last + ((this.way + 40) * i) / n, y })) } : null
    }
  }
  /** Whose turn it is to be the giant: somebody on the roof, rather not the cat that is as dark as the night, and not who is one already. */
  private next(): number {
    const free = [0, 1, 2, 3].filter(i => i !== this.giant?.slot), { guests } = this
    return free.find(i => guests[i] && guests[i].m !== ALL) ?? free.find(i => guests[i]) ?? free[0]
  }
  /**
   * Tipi was tapped. He shows what has not been found yet, and once everything has, one toy and the other by turns;
   * what he says is always what the hand does. The way out is not his business. `true` if there is nothing to show.
   */
  help(): boolean {
    const { g } = this
    this.speech.drop()
    if (!this.ready || this.leaving) { g.sfx('lokomotif', { pitch: 1.2, vol: 0.5 }); return true }
    this.idle = this.hints = 0
    const found = this.shuffled > 0, big = this.flagUp || !!this.giant
    this.show = this.toy = this.empty ? 'giant' : found !== big ? (found ? 'giant' : 'shuffle') : this.toy === 'shuffle' ? 'giant' : 'shuffle'
    void g.instruct(LINE[this.show], { silent: true })
    return false
  }
}
