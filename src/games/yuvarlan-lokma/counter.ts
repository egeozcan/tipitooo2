import { type Game, type Pt, type Sprite } from '../../kit'
import { type Layout, layoutOf } from './layout'
import { P } from './palette'
import { PART_COLOR, type Part } from './parts'
import type { PastryId } from './pastries'
import { printArt, sprinkleArt, SPRINKLES } from './things'
import { NOTES, playNote, STEPS } from './tune'

interface Sprinkle { sprite: Sprite; midi: number; u: number; tilt: number; dy: number }

/** What lies flat on the marble: the prints of his parts, and the sprinkles that play the wedding tune when he rolls over them. */
export class Counter {
  private prints: (Part | null)[] = [null, null, null, null, null]
  private shown = [0, 0, 0, 0, 0]
  private printSprites: Sprite[]
  private sprinkles: Sprinkle[]
  private l: Layout

  constructor(private g: Game) {
    this.l = layoutOf(g)
    this.printSprites = this.prints.map(() => g.add('', { layer: 'back', inert: true, alpha: 0 }))
    this.sprinkles = NOTES.map((n, i) => ({ sprite: g.add(sprinkleArt(SPRINKLES[i % SPRINKLES.length]), { layer: 'back', inert: true, alpha: 0 }), midi: n.midi, u: 0, tilt: ((i * 67) % 120) - 60, dy: ((i * 5) % 4) * 4 - 4 }))
    g.onLayout(() => this.place())
  }
  private place(): void {
    const l = (this.l = layoutOf(this.g))
    this.printSprites.forEach((s, i) => { s.at(l.spots[i], l.printY); s.scale = l.k })
    for (const s of this.sprinkles) this.putDown(s)
  }
  private putDown(s: Sprinkle): void { const l = this.l; s.sprite.at(l.spots[0] + s.u * l.gap, l.ground + s.dy * l.k); s.sprite.rot = s.tilt; s.sprite.scale = l.k }

  // ------------------------------------------------------------------ sprinkles

  /** Fresh sprinkles, in the order in which he will meet them: each one is the next note, longer notes get more room. */
  strew(towards: 1 | -1): void {
    this.sprinkles.forEach((s, i) => {
      const t = ((NOTES[i].step + 0.5) / STEPS) * 4
      s.u = towards > 0 ? t : 4 - t
      this.putDown(s)
      const y = s.sprite.y
      s.sprite.y = y - 150; s.sprite.alpha = 0
      void s.sprite.to({ y, alpha: 1 }, { d: 0.3, delay: 0.1 + i * 0.016, ease: 'bounce' })
    })
  }
  /** He rolls from `a` to `b`: every sprinkle in between jumps and plays its note. */
  rolledOver(a: number, b: number, who: PastryId): void {
    for (const s of this.sprinkles) {
      if ((s.u > a && s.u <= b) || (s.u < a && s.u >= b)) {
        playNote(this.g, who, s.midi)
        void s.sprite.hop(30 + ((s.midi * 7) % 24), 0.34)
        void s.sprite.wobble(100)
      }
    }
  }

  // ------------------------------------------------------------------ prints

  partOn(i: number): Part | null { return this.shown[i] > 0 ? this.prints[i] : null }
  spotWith(part: Part): number { return this.prints.findIndex((p, i) => p === part && this.shown[i] > 0) }
  stamp(i: number, part: Part): void {
    const s = this.printSprites[i]
    if (this.prints[i] !== part) {
      this.prints[i] = part
      s.draw(`<ellipse cy="2" rx="66" ry="33" fill="${P.flour}"/><ellipse cy="2" rx="66" ry="33" fill="${PART_COLOR[part]}" opacity=".16"/><g transform="scale(1 .7)">${printArt(part)}</g>`)
    }
    this.shown[i] = 1
    s.stop(); s.alpha = 1
    void s.squash(0.3)
  }
  /** The marble forgets, except for the print right under him. */
  fade(except: number): void {
    this.printSprites.forEach((s, i) => {
      if (i === except || !this.shown[i]) return
      this.shown[i] = 0
      void s.to({ alpha: 0 }, { d: 0.9, delay: 0.5 })
    })
  }
  /** Tipi remembers: faded prints come back for a moment. */
  remind(sec: number): void {
    this.printSprites.forEach((s, i) => {
      if (this.shown[i] || !this.prints[i]) return
      void s.to({ alpha: 1 }, { d: 0.25 }).then(() => s.to({ alpha: 0 }, { d: 0.5, delay: sec }))
    })
  }
  /** Which print the thing in the child's hand would land on. */
  glow(at: number): void { this.printSprites.forEach((s, i) => { const on = i === at; if (on === !!s.data.lit) return; s.data.lit = on; if (on) { void s.pop(1.25); s.idle('pulse', 1.6, 0.7); this.g.fx.ring(s.x, s.y, 80, this.prints[i] ? PART_COLOR[this.prints[i]] : P.cream2, 0.45) } else s.calm() }) }
  wipe(): void {
    this.prints = [null, null, null, null, null]; this.shown = [0, 0, 0, 0, 0]
    for (const s of this.printSprites) void s.to({ alpha: 0 }, { d: 0.3 })
  }
  hideSprinkles(): void { for (const s of this.sprinkles) void s.sprite.to({ alpha: 0 }, { d: 0.3 }) }
  printPoint(i: number): Pt { return { x: this.l.spots[i], y: this.l.printY } }
}
