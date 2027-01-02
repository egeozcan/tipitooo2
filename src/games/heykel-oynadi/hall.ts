import { mix, type Game, type Pt, type Sprite } from '../../kit'
import { Band } from './band'
import type { Figure, Snapshot } from './figure'
import { drawCloseUp, drawPicture, Gallery } from './gallery'
import { Guard } from './guard'
import { places, type Spot } from './layout'
import { P } from './palette'
import { booth, hall, pigeon, shutterArt, sillArt, windowArt } from './scenery'
import type { Statue } from './statue'
import { Tassel } from './tassel'
import { DONE, Touch, type Grip } from './touch'

const SPOTS = ['#FF2E93', '#8A4BFF', '#2EC4FF', '#FFC84A']

/** The museum hall with everything that stays: wall, frames, window, cord, guard, light. Rounds bring statues in and out. */
export class Hall {
  readonly band: Band
  readonly gallery: Gallery
  readonly tassel: Tassel
  readonly guard: Guard
  readonly touch: Touch
  statues: Statue[] = []
  dark = false
  /** What the current scene does with a touch; null leaves it to the scenery. */
  pick: (p: Pt) => Grip | null = () => null
  onDarkTap: (p: Pt) => void = () => {}
  /** Slides the shutter; only the finale lets it open. */
  gripShutter: ((p: Pt) => Grip) | null = null
  readonly shutter: Sprite
  private window: Sprite
  private outside: Sprite
  private sill: Sprite
  private bird: Sprite
  private booth: Sprite
  private veil: Sprite
  private card: Sprite
  private cardUntil = 0
  private cardFor: 'one' | 'taken' | 'two' = 'one'
  private cardHigh = 222
  /** The bird once it has flown, and where it sits. */
  private flown: { bird: Sprite; seat: () => Pt } | null = null
  private pools: Sprite
  private figures = new Set<Figure>()
  private lastTap = new Map<string, number>()

  constructor(readonly g: Game) {
    g.background(hall)
    this.booth = g.add(booth(), { layer: 'back' })
    this.window = g.add('', { layer: 'back' })
    this.outside = g.add('', { parent: this.window })
    this.shutter = g.add('', { parent: this.window })
    this.sill = g.add('', { parent: this.window })
    this.bird = g.add('', { parent: this.window, x: -44, y: 86, scale: 0.9 })
    this.drawWindow()
    this.gallery = new Gallery(g)
    this.veil = g.add(this.night(), { layer: 'back', alpha: 0 })
    this.pools = g.add('', { layer: 'back', alpha: 0 })
    this.band = new Band(g)
    this.tassel = new Tassel(g)
    this.guard = new Guard(this)
    this.card = g.add('', { layer: 'front', inert: true, scale: 0 })
    this.touch = new Touch(g)
    this.touch.pick = p => (this.dark && !this.pickInDark ? this.lightUp(p) : this.pick(p) ?? this.scenery(p))
    g.onLayout(() => {
      const p = places(g)
      this.booth.at(p.booth.x, p.booth.y); this.window.at(p.window.x, p.window.y); this.hangCard()
      if (this.flown) { const q = this.flown.seat(); this.flown.bird.at(q.x, q.y) }
      for (const s of this.statues) s.place()
    })
    g.tick((_, now) => {
      for (const f of this.figures) f.update(now)
      if (this.cardUntil && now > this.cardUntil) { this.cardUntil = 0; void this.card.to({ scale: 0, rot: -20 }, { d: 0.25, ease: 'inBack' }) }
    })
    this.band.day()
  }
  /** In the big dance the scene still wants its touches in the dark. */
  pickInDark = false

  adopt(f: Figure, statue = true): void { this.figures.add(f); if (statue && this.dark) f.setLight('dark') }
  forget(f: Figure): void { this.figures.delete(f) }

  // ------------------------------------------------------------------ light

  private night(): string {
    const cone = (x: number, lean: number, w: number, c: string) => `<path d="M${x} -760L${x + lean - w} 1700H${x + lean + w}Z" fill="${c}" opacity=".3"/>`
    return `<rect x="-900" y="-900" width="2800" height="2900" fill="${P.night}" opacity=".9"/>${cone(-60, 620, 190, P.violet)}${cone(1060, -640, 190, P.magenta)}${cone(300, -260, 130, P.magenta)}${cone(700, 270, 130, P.violet)}`
  }
  /** *Çıt!* Everybody changes clothes in an instant, the hall fades in 0.2 s. */
  light(on: boolean): void {
    if (on !== this.dark) return
    this.dark = !on
    void this.veil.to({ alpha: on ? 0 : 1 }, { d: 0.2 })
    void this.pools.to({ alpha: on ? 0 : 1 }, { d: 0.2 })
    this.drawWindow()
    this.tassel.setLight(on ? 'day' : 'dark')
    this.guard.setLight(on ? 'day' : 'dark')
    for (const s of this.statues) this.dress(s)
    if (on) this.band.day(); else { this.guard.shine(null); this.band.night() }
  }
  private drawWindow(): void {
    const { dark } = this
    this.outside.draw(windowArt(this.sunny, dark && !this.sunny)); this.shutter.draw(shutterArt(dark)); this.sill.draw(sillArt(dark)); this.bird.draw(pigeon(false, dark))
  }
  /** The big dance leaves the window in sight, dull but there. */
  showWindow(): void { this.window.toFront() }
  /** The floor lights swell with every beat, for those who play without sound. */
  pulse(): void { if (this.dark) { this.pools.alpha = 1; void this.pools.to({ alpha: 0.6 }, { d: 0.5 }) } }
  dress(s: Statue): void {
    const l = this.dark ? 'dark' : s.lit ? 'lit' : 'day'
    s.fig.setLight(l); s.shine(); s.drawBase(l); s.hideMarks(this.dark)
  }
  setLit(on: boolean): void { for (const s of this.statues) { s.lit = on; this.dress(s) } }
  /** Pools of coloured light on the floor. */
  spotlights(at: { x: number; y: number; r: number }[]): void {
    this.pools.draw(at.map((q, i) => {
      const c = SPOTS[i % 4], { x, y, r } = q
      // A bright haze behind each dancer, so that the dark figure stands out.
      return `<path d="M${x - 14} -900H${x + 14}L${x + r} ${y}H${x - r}Z" fill="${c}" opacity=".3"/><ellipse cx="${x}" cy="${y - r * 1.3}" rx="${r * 1.12}" ry="${r * 1.5}" fill="${mix(c, '#FFFFFF', 0.15)}" opacity=".34"/><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.27}" fill="${mix(c, '#FFFFFF', 0.1)}" opacity=".85"/>`
    }).join(''))
  }
  /** A touch in the dark switches on a small coloured spot, on the drum. */
  private lightUp(p: Pt): Grip {
    const { g } = this, c = g.rnd.pick(SPOTS)
    const s = g.add(`<circle r="62" fill="${c}" opacity=".55"/><circle r="38" fill="${c}"/>`, { ...p, scale: 0.4, inert: true, layer: 'back' })
    void s.to({ scale: 1 }, { d: 0.25, ease: 'back' }).then(() => s.to({ alpha: 0 }, { d: 0.6 })).then(() => s.remove())
    g.note('darbuka', 'A4', { vol: 0.55 }); g.fx.ring(p.x, p.y, 80, c, 0.45)
    this.onDarkTap(p)
    return DONE
  }

  // ------------------------------------------------------------------ scenery

  /** Has this been long enough ago? Keeps mashing from piling up. */
  tapped(what: string, of: { who: string } | null = null): boolean {
    const k = what + (of?.who ?? ''), now = this.g.clock.now
    if (now - (this.lastTap.get(k) ?? -9) < 0.25) return false
    this.lastTap.set(k, now)
    return true
  }
  private scenery(p: Pt): Grip | null {
    const { g } = this, q = places(g), w = { x: p.x - q.window.x, y: p.y - q.window.y }
    const i = this.gallery.at(p)
    if (i >= 0 && !this.dark) { this.gallery.swing(i); return DONE }
    if (Math.abs(w.x) < 98 && Math.abs(w.y) < 112) {
      if (this.gripShutter && this.shutter.x > -60) return this.gripShutter(p)
      this.rattle(); this.shuffleBird(); return DONE
    }
    if (Math.abs(p.x - q.booth.x) < 95 && p.y < q.booth.y && p.y > q.booth.y - 320) { void this.booth.squash(0.06); g.sfx('knock', { pitch: 0.8 }); return DONE }
    if (this.dark) return this.lightUp(p)
    return null
  }
  rattle(): void { void this.shutter.shake(7); this.g.sfx('knock', { pitch: 1.4, vol: 0.6 }) }
  private shuffleBird(): void {
    if (!this.tapped('bird')) return
    const { g, bird } = this
    g.sfx('guvercin'); bird.draw(pigeon(true, this.dark)); void bird.hop(22, 0.3)
    void bird.to({ x: bird.x > 0 ? -44 : 44 }, { d: 0.35 })
    g.after(1.2, () => bird.draw(pigeon(false, this.dark)))
  }
  /** The bird leaves its sill for a better seat. */
  sendBird(seat: () => Pt, scale: number): void {
    const from = this.window, { g } = this, to = seat(), b = g.add(pigeon(true), { x: from.x + this.bird.x, y: from.y + 86, scale: 0.9, layer: 'front', inert: true })
    this.bird.visible = false; this.flown = { bird: b, seat }
    g.sfx('guvercin')
    void b.leap(to.x, to.y, { d: 0.75, height: 130 }); void b.to({ scale }, { d: 0.7 })
  }
  /** Sunrise outside. */
  morning(): void { this.sunny = true; this.drawWindow() }
  private sunny = false

  private get cardSpot(): Spot {
    const { view, portrait, W, H } = this.g, room = portrait ? view.y + view.h - H : view.x + view.w - W
    const q = places(this.g).card[this.cardFor][room > 140 ? 1 : 0]
    return { ...q, y: Math.min(q.y, view.y + view.h - this.cardHigh * q.s * 0.5 - 18) }
  }
  private hangCard(): void { const { card, cardSpot: q } = this; card.stop(); card.at(q.x, q.y); card.scale = this.cardUntil ? q.s : 0; card.rot = -5 }
  /** The postcard shows how the statues stood. `closeUp`: two of them without their legs, because only faces, arms and things matter. `spotTaken`: something lies where it would hang. */
  showCard(looks: Snapshot[], { closeUp = false, spotTaken = false, sec = 4 } = {}): void {
    const { g } = this, two = looks.length > 1, w = two ? 288 : 188, h = two ? (closeUp ? 160 : 212) : 222
    this.cardHigh = h; this.cardFor = two ? 'two' : spotTaken ? 'taken' : 'one'
    this.cardUntil = 0; this.hangCard()
    this.card.draw([[6, 0.18, '#2b2657'], [0, 1, '#FFFDF7']].map(([d, op, fill]) => `<rect x="${-w / 2 - 2 + +d * 0.6}" y="${-h / 2 - 3 + +d}" width="${w}" height="${h}" rx="10" fill="${fill}" opacity="${op}"/>`).join(''))
    looks.forEach((s, i) => { const at = g.add('', { parent: this.card, x: two ? (i ? 67 : -71) : -2, y: -3 }); if (two) drawCloseUp(at, s, 130, h - 20, !closeUp); else drawPicture(at, s, 168, 202) })
    this.card.rot = -20
    void this.card.to({ scale: this.cardSpot.s, rot: -5 }, { d: 0.35, ease: 'back' })
    g.sfx('whoosh')
    this.cardUntil = g.clock.now + sec
  }

}
