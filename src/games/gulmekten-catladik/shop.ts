import type { Game, Pt, Sprite } from '../../kit'
import { layout } from './layout'
import { L } from './lines'
import { Nut } from './nut'
import { Jar, nightcapArt, throneArt, type Catch } from './props'
import { P } from './palette'
import { shade, shop, windowArt } from './scenery'
import { pfff } from './sound'
import type { Talk } from './speech'
import { tokenArt } from './tray'

/** Above this, everything on the shelf stands on its dish. */
const FOOT = 46
/** Dede's middle above his dish. */
const SEAT = 56

/** Everything around the tray: wall, window, lamp light, four jars and Ceviz Dede on his brass scales. */
export class Shop {
  readonly jars: Jar[]
  readonly dede: Nut
  /** Dish and Dede together; its origin is the top of the dish. */
  readonly perch: Sprite
  readonly throne: Sprite
  private dim: Sprite
  private veil: Sprite
  private glass: Sprite
  private pairs: Sprite[]
  night = false
  /** Finale: the jars stand on the counter, Dede has come down. */
  jarsOut = false
  dedeDown = false
  /** He shows us his back. */
  private sulks = false
  /** His dish has sunk in front of the tray. */
  private low = false
  /** The shop holds its breath: nothing here makes a sound. */
  hush = false
  /** Ends his sulking when the time has come. */
  private peep: (() => void) | null = null
  private later: (() => void)[] = []

  constructor(readonly g: Game, readonly talk: Talk) {
    g.background(shop)
    this.dim = g.add('', { layer: 'back', alpha: 0, inert: true })
    this.glass = g.add(windowArt(false), { layer: 'back', hitRect: [-60, -104, 120, 210] })
    this.jars = [0, 1, 2, 3].map(i => new Jar(g, i))
    this.pairs = [0, 1].map(() => g.add(''))
    this.perch = g.add('')
    this.throne = g.add(throneArt(FOOT), { parent: this.perch, inert: true })
    this.dede = new Nut(g, 'dede', 0, this.perch)
    this.dede.sprite.at(0, -SEAT); this.dede.sprite.setHit(92)
    this.dede.settle('shut', 0.01)
    this.veil = g.add('', { layer: 'front', alpha: 0, inert: true })
    g.tap(this.dede.sprite, () => this.touchDede())
    this.pairs.forEach((p, k) => g.tap(p, () => { for (const j of this.jars.slice(k * 2, k * 2 + 2)) j.rattle() }))
    g.tap(this.glass, () => { void this.glass.wobble(3); if (!this.hush) g.sfx(this.night ? 'sparkle' : 'chirp', { vol: 0.7 }) })
    g.onLayout(() => this.place())
  }
  /** Above the tray, below the nuts on the counter. */
  raise(): void { this.perch.toFront() }

  private place(): void {
    const { g } = this, l = layout(g)
    this.dim.draw(shade(g)); this.veil.draw(shade(g))
    this.glass.at(l.window.x, l.window.y)
    if (!this.jarsOut) this.jars.forEach((j, i) => { j.sprite.at(l.jars[i].x, l.jars[i].y); j.sprite.scale = l.jarScale })
    const w = Math.abs(l.jars[1].x - l.jars[0].x) + 108 * l.jarScale
    this.pairs.forEach((p, k) => p.at((l.jars[k * 2].x + l.jars[k * 2 + 1].x) / 2, l.shelfY - 54).setHit([-w / 2, -58, w, 116]))
    const d = this.shelfSpot()
    if (!this.dedeDown) { this.perch.at(d.x, d.y); this.perch.scale = d.scale }
  }
  shelfSpot(): Pt & { scale: number } { const l = layout(this.g); return { x: l.dede.x, y: l.shelfY - FOOT * l.dede.scale, scale: l.dede.scale } }
  /** In the finale the jars have other things to do. */
  jarsAway(): void { this.pairs.forEach(p => { p.touchable = false }) }

  // ------------------------------------------------------------------ light

  setNight(on: boolean): void {
    if (on === this.night) return
    this.night = on
    void this.dim.to({ alpha: on ? 0.62 : 0 }, { d: 0.5 })
    void this.veil.to({ alpha: on ? 0.16 : 0 }, { d: 0.5 })
    this.glass.draw(windowArt(on))
    // Bedtime can be seen on Dede, too: nobody's words ever hide him.
    this.dede.wear(on ? `<g transform="translate(4 -65) rotate(-5) scale(1.08)">${nightcapArt(P.moon)}</g>` : '')
    void this.glass.pop(1.08)
    this.g.sfx('click', { pitch: on ? 0.7 : 1.1 })
    if (!on) for (const j of this.jars) j.nightcap(false)
  }

  // ------------------------------------------------------------------ the end of a round

  /** The laugh (or the snore) of the whole tray flies into its jar. */
  async collect(i: number, what: Catch, d = 0.62): Promise<void> {
    const { g } = this, from = layout(g).tray, jar = this.jars[i], to = jar.sprite.center()
    const s = g.add(tokenArt(what === 'laugh' ? 'laugh' : 'yawn', 58), { x: from.x, y: from.y, scale: 0.3, inert: true })
    g.sfx(what === 'laugh' ? 'slideUp' : 'horla', { vol: 0.6 })
    void s.to({ scale: 1, rot: what === 'laugh' ? -360 : 0 }, { d: d * 0.5, ease: 'back' }).then(() => s.to({ scale: 0.3 }, { d: d * 0.5, ease: 'in' }))
    const trail = g.every(0.05, () => g.burst(s.x, s.y, { n: 1, shape: what === 'laugh' ? 'star' : 'bubble', colors: what === 'laugh' ? ['#ffc93f', '#ffe28a'] : ['#8ec5e8'], power: 40, gravity: 60, size: 15, life: 0.5 }))
    g.after(d - 0.16, () => void jar.take(what))
    await s.leap(to.x, to.y - 46 * jar.sprite.scale, { d, height: 90 })
    trail(); s.remove()
    jar.nightcap(false)
  }
  /** Dede's dish sinks towards us and he weakens a little more each time. */
  async weaken(round: number, first: boolean): Promise<void> {
    const { g, dede, perch, talk } = this, home = this.shelfSpot(), p = dede.pose
    this.later.forEach(stop => stop())
    dede.settle('shut', 0.15) // A frown that a tap has left behind must not wipe out what comes now.
    this.turn(round === 0)
    this.low = true; dede.sprite.touchable = false
    void perch.to({ y: home.y + 74, scale: home.scale * 1.5 }, { d: 0.35, ease: 'back' })
    g.sfx('creak', { pitch: 0.8 })
    void dede.sprite.squash(0.1)
    await g.wait(0.3)
    const d = L.dede
    if (round === 0) { talk.tell(first ? d.notFunny : d.lastTime); void g.tween(dede.body, { rot: 6 }, { d: 0.15 }).then(() => g.tween(dede.body, { rot: 0 }, { d: 0.5, ease: 'elastic' })) }
    if (round === 1) { talk.tell(d.wind); p.wave = 7; void g.tween(p, { wave: 0 }, { d: 1.8, ease: 'in' }) }
    if (round === 2) {
      p.puff = 1; p.browL = p.browR = -1.4
      pfff(g, 1, 0.5)
      g.burst(perch.x + 40, perch.y - 30, { n: 6, shape: 'dot', colors: ['#fff'], angle: -10, spread: 50, power: 240, gravity: -60, size: 18, life: 0.5 })
      void dede.sprite.squash(0.22)
      void g.tween(p, { puff: 0, browL: -0.55, browR: -0.55 }, { d: 0.5, delay: 1 })
      if (this.night) talk.tell(d.snore)
    }
    if (round === 3) { talk.tell(d.tooth); p.open = 0.34; p.smile = 1; void g.tween(p, { open: 0, smile: -0.7 }, { d: 0.3, delay: 1.5 }); p.browR = 1; void g.tween(p, { browR: -0.55 }, { d: 0.4, delay: 1.6 }) }
    // The next nuts are landing behind him; the last time nobody does.
    this.later = [g.after(round === 3 ? 1.5 : 1.2, () => this.up()), g.after(4, () => this.face())]
  }
  /** Back to the shelf; quickly, when the child reaches for a nut behind him. */
  up(d = 0.45): void {
    if (!this.low) return
    this.low = false
    this.dede.sprite.touchable = true
    const h = this.shelfSpot()
    if (!this.dedeDown) void this.perch.to({ y: h.y, scale: h.scale }, { d, ease: 'inOut' })
  }
  private turn(back: boolean): void {
    this.peep?.(); this.peep = null
    if (this.sulks === back) return
    this.sulks = back
    const { dede, g } = this
    void dede.sprite.to({ sx: 0.06 }, { d: 0.12, ease: 'in' }).then(() => { dede.pose.back = this.sulks ? 1 : 0; void dede.sprite.to({ sx: 1 }, { d: 0.25, ease: 'back' }) })
    g.sfx('swish', { pitch: 0.7 })
  }
  face(): void { this.turn(false) }
  /** From now on he shows his face, this very moment. */
  faceNow(): void {
    this.turn(false)
    this.dede.pose.back = 0
    void this.dede.sprite.to({ sx: 1 }, { d: 0.06 })
  }
  /** Touched: he turns his back, then peeps over his shoulder. */
  private touchDede(): void {
    void this.dede.sprite.pop(1.08)
    this.g.sfx('hmm', { pitch: 0.5 })
    if (this.sulks) { this.dede.sprite.wobble(5); this.turn(false); this.dede.glower(); return }
    this.turn(true)
    this.peep = this.g.after(1.3, () => this.turn(false))
  }
}
