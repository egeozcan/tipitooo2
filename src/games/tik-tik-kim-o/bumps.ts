import { C, darken, lighten, type Game, type Sprite } from '../../kit'
import { swellSound } from './band'
import { P } from './palette'
import type { Gap } from './rhythm'

const RADIUS = 32
/** Bumps that touch are knocked quickly; a hole between them is a wait. */
const APART: Record<Gap, number> = { S: 62, L: 140 }

type State = 'hidden' | 'up' | 'popped' | 'crooked'
interface Bump { sprite: Sprite; state: State; moves: number }

/** Knocks as a picture: a row of bumps pushed through a surface. */
export class BumpRow {
  readonly root: Sprite
  private bumps: Bump[] = []
  private gaps: readonly Gap[] = []
  private pulsing = false
  private off: () => void
  /** Size of the whole row, so that it fits. */
  fit = 1

  constructor(private g: Game, parent: Sprite | Element, private o: { color: string; width: number; dents?: boolean }) {
    this.root = g.add('', { parent, inert: true })
    this.off = g.tick((_, now) => {
      if (this.pulsing) this.bumps.forEach((b, i) => { if (b.state === 'up') b.sprite.scale = this.fit * (1.06 + 0.13 * Math.sin(now * 5 - i * 0.7)) })
    })
  }
  get count(): number { return this.bumps.length }
  /** How many are still standing. */
  get left(): number { return this.bumps.filter(b => b.state === 'up').length }

  private art(state: State): string {
    const c = this.o.color, gold = c === P.gold, top = gold ? c : lighten(c, 0.17)
    // In a plain door it leaves a ring. On patterned wallpaper or coloured glass that would be lost, so there it leaves a dent.
    if (state === 'popped' && this.o.dents) return `<circle r="${RADIUS - 3}" fill="${lighten(c, 0.55)}"/><circle r="${RADIUS - 6}" cy="-1.5" fill="${darken(c, 0.34)}"/><circle r="${RADIUS - 9}" cx="1.5" cy="3.5" fill="${darken(c, 0.2)}"/>`
    if (state === 'popped') return `<circle r="${RADIUS - 5}" fill="none" stroke="${gold ? lighten(c, 0.35) : lighten(c, 0.28)}" stroke-width="6" opacity=".75"/>`
    return `<circle r="${RADIUS}" cy="7" cx="2" fill="${C.ink}" opacity=".22"/><circle r="${RADIUS}" fill="${darken(c, gold ? 0.2 : 0.14)}"/><circle r="${RADIUS - 3}" cx="-1" cy="-3" fill="${top}"/>` +
      `<path d="M-23 -5C-22 -20 -9 -27 4 -25C-7 -20 -15 -14 -17 -3C-18 2 -23 1 -23 -5Z" fill="${lighten(top, 0.6)}"/>`
  }
  /**
   * Lay out a new row. `shown`: all bumps are out already. A row that has to match another one takes over
   * its scale and left edge (`like`), so that a child can compare them. `spare`: leave room for so many more bumps
   * at the end, for a match that may be longer.
   */
  set(gaps: readonly Gap[], shown = false, like?: BumpRow, spare = 0): void {
    this.clear()
    this.gaps = gaps
    const spans = gaps.map(x => APART[x]), total = spans.reduce((a, b) => a + b, 0), room = total + spare * APART.S
    this.fit = Math.min(like?.fit ?? 1, this.o.width / (room + RADIUS * 2))
    let x = like ? like.leftEdge() : (-room / 2) * this.fit
    if (like) x = Math.min(x, this.o.width / 2 - (total + RADIUS) * this.fit)
    for (let i = 0; i <= gaps.length; i++) {
      this.bumps.push({ sprite: this.g.add(this.art('up'), { parent: this.root, x, scale: shown ? this.fit : 0, inert: true }), state: shown ? 'up' : 'hidden', moves: 0 })
      if (i < gaps.length) x += spans[i] * this.fit
    }
  }
  private leftEdge(): number { return this.bumps[0]?.sprite.x ?? 0 }
  clear(): void { this.pulsing = false; this.bumps.forEach(b => b.sprite.remove()); this.bumps = [] }

  /** A knock pushes bump `i` out. */
  grow(i: number): void {
    const b = this.bumps[i]
    if (!b) return
    b.state = 'up'
    this.inTwo(b, 1.25, 0.06, () => b.sprite.to({ scale: this.fit }, { d: 0.12 }))
  }
  /** Two movements in a row; whatever happens to the bump meanwhile cancels the second. */
  private inTwo(b: Bump, scale: number, d: number, then: () => void): void {
    const mine = ++b.moves
    void b.sprite.to({ scale: this.fit * scale }, { d }).then(() => { if (mine === b.moves) then() })
  }
  /** The wait before bump `i`: it ducks and swells back until the moment to knock. */
  swell(i: number, sec: number, quiet = false): void {
    const b = this.bumps[i]
    if (!b) return
    if (!quiet) swellSound(this.g, sec)
    this.inTwo(b, 0.4, Math.min(0.1, sec * 0.25), () => b.sprite.to({ scale: this.fit * 1.14 }, { d: sec * 0.85, ease: 'inOut' }))
  }
  pop(i: number): void {
    const b = this.bumps[i]
    if (!b || b.state === 'popped') return
    b.state = 'popped'
    b.moves++
    b.sprite.draw(this.art('popped'))
    b.sprite.stop(); b.sprite.scale = this.fit * 1.5
    void b.sprite.to({ scale: this.fit }, { d: 0.25, ease: 'back' })
    const p = b.sprite.center()
    this.g.burst(p.x, p.y, { n: 6, shape: 'paper', colors: [lighten(this.o.color, 0.4), this.o.color, C.snow], power: 240, size: 11, life: 0.5 })
  }
  crook(i: number): void {
    const b = this.bumps[i]
    if (!b) return
    b.state = 'crooked'
    b.moves++
    b.sprite.stop()
    void b.sprite.to({ sx: this.fit * 1.12, sy: this.fit * 0.55, rot: i % 2 ? 24 : -20, y: 9 * this.fit }, { d: 0.12 })
    void b.sprite.wobble(14)
  }
  /** Straight, fresh and out again. */
  restore(): void {
    this.bumps.forEach((b, i) => {
      b.sprite.draw(this.art('up')); b.state = 'up'; b.moves++
      void b.sprite.to({ sx: this.fit, sy: this.fit, rot: 0, y: 0 }, { d: 0.3, delay: i * 0.03, ease: 'back' })
    })
  }
  /** From memory: they slide back into the door until they are knocked. What has been knocked already stays. */
  sink(): void {
    this.bumps.forEach((b, i) => {
      if (b.state !== 'up') return
      b.moves++
      void b.sprite.to({ scale: 0 }, { d: 0.25, delay: i * 0.04 })
    })
  }
  /** Gold bumps that want to be knocked. */
  pulse(on: boolean): void {
    if (this.pulsing === on) return
    this.pulsing = on
    if (!on) this.bumps.forEach(b => { if (b.state === 'up') void b.sprite.to({ scale: this.fit }, { d: 0.2 }) })
  }
  /** Got it: a wave of light runs along the row. */
  twinkle(): void {
    this.bumps.forEach((b, i) => this.g.after(i * 0.05, () => {
      if (b.sprite.removed) return
      void b.sprite.pop(1.35)
      this.g.note('bell', 84 + [0, 2, 4, 7, 9, 12, 14, 16][i % 8], { vol: 0.3, dur: 0.5 })
      const p = b.sprite.center()
      this.g.burst(p.x, p.y, { n: 3, shape: 'star', colors: [P.gold, '#fff'], power: 160, size: 14, life: 0.6, gravity: 100 })
    }))
  }
  remove(): void { this.off(); this.clear() }
  /** Where bump `i` is on the stage. */
  where(i: number): { x: number; y: number } | null { return this.bumps[Math.min(i, this.bumps.length - 1)]?.sprite.center() ?? null }
}
