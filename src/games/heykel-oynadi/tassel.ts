import type { Game, Pt, Sprite } from '../../kit'
import { places } from './layout'
import type { Light } from './palette'
import { tasselArt } from './scenery'
import type { Grip } from './touch'

const PIVOT = -260, REACH = 95
/** The light cord. Pulled 40 units or tapped it goes *çıt*; tied in a bow it only jingles. */
export class Tassel {
  readonly sprite: Sprite
  onPull: () => void = () => {}
  /** Small swings that say "here I am". */
  eager = 0
  private cord: Sprite
  private tied = false
  private light: Light = 'day'
  private rot = 6; private spin = 0
  private pull = 0; private speed = 0; private wanted = 0
  private held = false
  /** Seconds it still hangs almost still. */
  private calm = 0

  constructor(private g: Game) {
    this.sprite = g.add('', { inert: true })
    this.cord = g.add('', { parent: this.sprite })
    this.draw()
    g.onLayout(() => { const p = this.place; this.sprite.at(p.x, places(g).tassel.y + PIVOT) })
    g.tick((dt, now) => this.move(dt, now))
  }
  private get place(): Pt { const p = places(this.g); return this.tied ? p.tied : p.tassel }
  /** Where a finger takes it. */
  get grabPoint(): Pt { const p = this.place; return { x: p.x, y: p.y + 14 } }
  private get length(): number { return this.place.y - places(this.g).tassel.y - PIVOT }

  private draw(): void { this.cord.draw(tasselArt(this.light, this.tied)); this.cord.y = this.length }
  setLight(l: Light): void { this.light = l; this.draw() }
  tie(on: boolean): void {
    if (on === this.tied) return
    const from = this.cord.y
    this.tied = on; this.draw()
    this.pull = from - this.length
    if (!on) { this.spin = 120; this.g.sfx('boing', { pitch: 1.2 }); this.g.sfx('zil'); const p = this.place; this.g.burst(p.x, p.y, { n: 10, shape: 'star', power: 260, colors: ['#FFC84A', '#D93A4A'] }) }
  }
  jingle(): void { this.spin += this.spin > 0 ? -190 : 190; this.g.sfx('zil', { pitch: 0.95 + this.g.rnd.next() * 0.2 }) }
  /** A swing towards the statue, where there is always room. */
  nudge(): void { this.calm = 0; this.spin -= 150 }
  /** The ghost hand is coming to take it: wait for it. */
  steady(): void { this.calm = 4 }
  /** How far it may swing either way, in degrees. However wildly it is hit, it stays within reach, and on the left within the picture. */
  private get most(): { left: number; right: number } {
    const right = this.g.portrait ? 15 : 22, room = (this.place.x - this.g.view.x - 30) / (this.length + 14)
    return { left: Math.min(right, (Math.asin(Math.min(1, room)) * 180) / Math.PI), right }
  }

  hit(p: Pt): boolean { const q = this.place; return Math.abs(p.x - q.x) < 68 && Math.abs(p.y - q.y) < 105 }
  /** `works`: a pull switches; otherwise it is only a bell. */
  grip(p: Pt, works: () => boolean): Grip {
    let done = false
    const fire = () => {
      if (done) return
      done = true
      if (works()) { this.g.sfx('cit'); this.speed = -500; this.onPull() } else this.jingle()
    }
    this.held = true; this.spin += (this.place.x - p.x) * 1.4
    this.g.sfx('grab', { pitch: 1.2 })
    return {
      busy: true,
      move: q => { if (done) return; this.wanted = Math.max(-10, Math.min(REACH, q.y - p.y)); this.rot += (Math.max(-14, Math.min(14, this.most.left, (p.x - q.x) * 0.09)) - this.rot) * 0.3; if (q.y - p.y > 40) { this.held = false; this.wanted = 0; this.pull = 52; fire() } },
      up: tap => { this.held = false; this.wanted = 0; if (tap && !done) { this.speed = 620; fire() } },
    }
  }
  private move(dt: number, now: number): void {
    // Two springs: the cord stretches, the tassel swings.
    const target = this.held ? this.wanted : 0
    this.speed += ((target - this.pull) * 420 - this.speed * 15) * dt
    this.pull += this.speed * dt
    if (!this.held) {
      const calling = this.eager ? Math.sin(now * 3.4) * 70 * this.eager : Math.sin(now * 1.5) * 8, { left, right } = this.most, still = this.calm > 0
      this.calm -= dt
      this.spin += (-this.rot * 26 - this.spin * (still ? 9 : 1.6) + (still ? 0 : calling)) * dt
      this.rot += this.spin * dt
      if (this.rot > left || this.rot < -right) { this.rot = this.rot > 0 ? left : -right; this.spin *= -0.25 }
    }
    this.sprite.rot = this.rot
    this.cord.y = this.length + this.pull
  }
}
