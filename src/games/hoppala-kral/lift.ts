import { cut, el, type Game, type Pt, type Sprite } from '../../kit'
import type { Carpet } from './carpet'
import { HEIGHT, places } from './layout'
import { steps } from './motion'
import { P, tint } from './palette'
import { flat, line, oval } from './shapes'
import type { Size } from './rules'

/** Finger travel in CSS pixels where a tap, a small, a medium lift ends. */
const BANDS = [20, 100, 170] as const
/** The travel of the biggest lift, 35–40 mm. */
const FULL = 220
/** A finger that sank this far (CSS pixels) from its highest point means what it shows now. */
const SANK = 15
/** A finger that moved less than this (stage units) after a moment is a thumb that only lies there. Nothing waits for it. */
export const STILL = 15
const MOMENT = 0.6
/** So long a lift can be held next to a step to compare. */
const LONGEST = 8
/** How the tassel lies on the floor, in degrees. */
const REST = 40

const tasselArt = (): string => {
  const strands = [-26, -17, -8, 1, 10, 19, 27]
  return cut.path('M-20 20C-32 50 -38 78 -36 100Q0 112 36 100C38 78 32 50 20 20Z', P.rubyDark, { sh: 6 }) +
    strands.map((x, i) => line(`M${x * 0.55} 26Q${x * 1.15} 60 ${x * 1.25} ${101 - Math.abs(x) * 0.15}`, i % 2 ? P.ruby : P.rubyLight, 9)).join('') +
    cut.path('M-21 24C-25 0 -14 -8 0 -8C14 -8 25 0 21 24Q0 34 -21 24Z', P.gold, { sh: 3 }) + flat('M21 24C25 0 14 -8 6 -8C14 4 14 18 10 29Q17 27 21 24Z', P.goldDark) + flat('M-16 20C-18 4 -12 -3 -6 -4C-10 6 -10 16 -9 25Z', P.goldLight) +
    line('M-21 27Q0 37 21 27', P.goldDark, 6) + cut.circle(0, -12, 11, P.gold, { sh: 3 }) + oval(-3, -15, 4, 3, tint(P.goldLight))
}

/** The tassel at the end of the carpet, and the finger that lifts it. */
export class Lift {
  readonly tassel: Sprite
  /** Size in the hand right now; null while nobody lifts. */
  size: Size | null = null
  /** Called on every change of size while the finger is up, and with null when it is over. */
  onSize: (size: Size | null) => void = () => {}
  onRelease: (size: Size, height: number) => void = () => {}
  /** The tassel was touched or pulled sideways, not lifted; `row`: how often without a lift in between. */
  onTickle: (row: number) => void = () => {}
  enabled = true
  private cord: SVGPathElement
  private cordShade: SVGPathElement
  private from: Pt | null = null
  private finger: Pt = { x: 0, y: 0 }
  private high = 0
  private travel = 0
  private full = FULL
  private since = 0
  private pats = 0
  private v = 0
  private vx = 0; private vy = 0; private spin = 0
  private swing = REST

  constructor(private g: Game, private carpet: Carpet) {
    const rope = g.add('', { inert: true })
    this.cordShade = el('path', { fill: 'none', stroke: P.goldDark, 'stroke-width': 11, 'stroke-linecap': 'round' }, rope.art)
    this.cord = el('path', { fill: 'none', stroke: P.goldLight, 'stroke-width': 7, 'stroke-dasharray': '7 8', 'stroke-linecap': 'butt' }, rope.art)
    this.tassel = g.add(tasselArt(), { inert: true, rot: REST })
    g.onLayout(() => { this.cancel(); const { knot } = places(g); this.tassel.at(knot.x, knot.y); this.tassel.rot = this.swing = REST })
    g.tick(dt => this.live(dt))
  }
  get active(): boolean { return !!this.from && (this.since < MOMENT || this.high >= STILL) }
  /** Where the lifting finger came down and where it is. */
  get hand(): { from: Pt; at: Pt } | null { return this.from && { from: this.from, at: this.finger } }
  inZone(p: Pt): boolean { const { zone } = places(this.g); return p.x < zone.x && p.y > zone.y }
  /** Stage units per CSS pixel. */
  private get unit(): number { return 1 / Math.max(0.2, this.g.toClient(1, 0).x - this.g.toClient(0, 0).x) }
  /** How far a finger has to travel from `y` for a full lift. High up, where the screen ends soon, less is enough. */
  private reach(y: number): number { return Math.min(Math.min(420, Math.max(200, FULL * this.unit)), Math.max(150, (y - 140) * 1.05)) }
  /** Where the ghost hand pulls to for a size. */
  goal(size: Size): Pt {
    const { knot } = places(this.g), full = this.reach(knot.y), px = size >= 3 ? 205 : size === 2 ? 138 : 64
    return { x: knot.x + 6, y: knot.y - (full * px) / FULL }
  }
  private sizeOf(travel: number): Size { const px = (travel / this.full) * FULL; return px < BANDS[0] ? 0 : px < BANDS[1] ? 1 : px < BANDS[2] ? 2 : 3 }

  down(p: Pt): void {
    this.from = p; this.finger = p; this.high = this.travel = this.since = 0
    this.full = this.reach(p.y)
    this.spin += p.x > this.tassel.x ? 160 : -160
    void this.tassel.squash(0.16)
    this.g.sfx('grab', { pitch: 0.8 })
  }
  move(p: Pt): void {
    if (!this.from) return
    this.finger = p
    this.travel = Math.max(0, this.from.y - p.y)
    this.high = Math.max(this.high, this.travel)
    const size = this.sizeOf(this.travel)
    if (size !== (this.size ?? 0)) { this.size = size; this.onSize(size) }
  }
  up(p: Pt, cancelled = false): void {
    if (!this.from) return
    this.move(p)
    // The system took a resting thumb away: that was nothing. A lift that it took away is a lift all the same.
    if (cancelled && this.sizeOf(this.high) === 0) { this.cancel(); return }
    const sank = ((this.high - this.travel) / this.full) * FULL > SANK, height = this.carpet.held
    let size = this.sizeOf(sank ? this.travel : this.high)
    this.cancel()
    // Small children pat things first. Every third pat in a row makes a small wave, so that this leads to breakfast, too.
    if (size) this.pats = 0
    else if (++this.pats % 3) this.onTickle(this.pats)
    else size = 1
    this.onRelease(size, Math.max(height, HEIGHT[size] * 0.35))
  }
  /** Let go without a wave. */
  cancel(): void {
    const was = this.size
    this.from = null; this.size = null; this.v = 0; this.carpet.held = 0
    if (was !== null) this.onSize(null)
  }
  /** A little jump that says: here! */
  beckon(): void { this.spin -= 260; this.vy -= 330; void this.tassel.squash(-0.14) }

  private live(dt: number): void {
    const { carpet, tassel } = this, { knot, end } = places(this.g)
    const px = (this.travel / this.full) * FULL, size = this.size ?? 0
    if (this.from) {
      this.since += dt
      if (this.since > LONGEST) { this.g.input.release(); return }
    }
    // The end of the carpet snaps to the true height of each size and swells a little in between.
    const [lo, hi] = [[0, 20], [20, 100], [100, 170], [170, 260], [0, 1]][size], within = Math.min(1, (px - lo) / (hi - lo))
    const height = size === 0 ? HEIGHT[0] * within : HEIGHT[size] + (within - 0.5) * 12
    const held = !!this.from && (this.travel > 4 || Math.abs(this.finger.x - this.from.x) > 4)
    steps(dt, h => {
      if (this.from) { this.v += ((height - carpet.held) * 420 - this.v * 27) * h; carpet.held = Math.max(0, carpet.held + this.v * h) }
      // The tassel hangs on the finger, or lies on the floor at the end of the carpet.
      const goal = held ? { x: this.finger.x, y: Math.min(this.finger.y, carpet.top(end) + 8) } : knot, x0 = tassel.x
      const k = held ? 900 : 260, c = held ? 50 : 15
      this.vx += ((goal.x - tassel.x) * k - this.vx * c) * h; this.vy += ((goal.y - tassel.y) * k - this.vy * c) * h
      tassel.at(tassel.x + this.vx * h, Math.min(tassel.y + this.vy * h, knot.y + 6))
      this.spin += (((held ? 0 : REST) - this.swing) * 120 - this.spin * 10 + (tassel.x - x0) * 400) * h
      this.swing += this.spin * h
    })
    tassel.rot = this.swing
    const tip = { x: end - 6, y: carpet.top(end) }
    const a = tip, b = { x: tassel.x, y: tassel.y - 10 }, sag = Math.max(0, 46 - Math.hypot(a.x - b.x, a.y - b.y) * 0.3)
    const d = `M${a.x.toFixed(1)} ${a.y.toFixed(1)}Q${((a.x + b.x) / 2).toFixed(1)} ${((a.y + b.y) / 2 + sag * 0.3).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`
    this.cord.setAttribute('d', d); this.cordShade.setAttribute('d', d)
  }
}
