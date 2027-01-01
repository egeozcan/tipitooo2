import { darken, mix, smooth, type Game, type Paper, type Pt } from '../../kit'
import { layout } from './layout'
import { P } from './palette'

const LONG = 56, SHORT = 24, STRANDS = LONG + SHORT, NODES = 12, SIZE = STRANDS * NODES
/** The canvas in beard units: the chin sits at (500, 270). */
const OX = 500, OY = 270, WIDTH = 1000, HEIGHT = 870
/** No hair gets closer to the edge of the canvas than this, however wildly it is combed or thrown about. */
const EDGE = { side: 450, up: 228, down: 562 }
/** Half of the opening that the comb makes. */
export const GAP = 65
/** Radius of the lump where the telephone rings. */
const LUMP = 135
/** How far the comb moves hair when Dede's beard may be styled. */
const STYLE_REACH = 90
/** How fast a stroke downwards brings hair home that has been combed away: two thirds of the way in 100 units, for hair right under the comb. */
const HOMING = 0.011
/** Locks of the second layer, behind the hair that is combed. */
const LOCKS = 26

const ramp = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
/** The same "random" number for the same strand, every time. */
const hash = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v) }

/** 1 far inside, 0 at the limit: the last 70 units give way less and less. */
const brake = (v: number, limit: number) => Math.max(0, Math.min(1, (limit - v) / 70))
/** The nodes of a strand come to rest one behind the other, or it would end in a stump. */
const tail = (limit: number, j: number) => limit - (NODES - 1 - j) * 13
/** Anything beyond `limit` is pressed into the next `more` units. */
const soft = (v: number, limit: number, more: number) => (v > limit ? limit + more * (1 - Math.exp((limit - v) / more)) : v)

/** Outline of the combed beard. */
export const halfWidth = (y: number): number => (114 + 204 * ramp(-25, 175, y)) * (1 - 0.07 * ramp(320, 470, y))
export const tipY = (x: number): number => 470 - 150 * Math.min(1, Math.abs(x) / 310) ** 2.6
export const inBeard = (p: Pt, margin = 0): boolean => p.y > -55 - margin && p.y < tipY(p.x) + margin && Math.abs(p.x) < halfWidth(p.y) + margin

/** Fluffy to combed in nine steps, for the three tones of hair. */
const TONES = [['#A83C10', '#F58227'], [P.fluffy, P.combed], ['#DB5E1E', '#FFB45E']]
  .map(([a, b]) => Array.from({ length: 9 }, (_, i) => mix(b, a, i / 8)))
const EDGES = TONES.map(t => t.map(c => darken(c, 0.2)))

export interface Hairstyle { dx: number[]; dy: number[]; combed: number[] }
/** How an opening behaves: seconds it stays open, seconds it takes to close, and how much of it remains. */
export interface Opening { hold: number; close: number; keep: number }
export const GROOVE: Opening = { hold: 2.5, close: 2, keep: 0.15 }
export const TWANG: Opening = { hold: 0.1, close: 0.01, keep: 0 }

/** Dede's beard: strands of nodes on springs, drawn on a canvas between the scenery and the props. */
export class Hair {
  /** Cologne or hairspray: openings stay as they are. */
  fixed = false
  /** 0 … 1: pulled aside like a theatre curtain. */
  curtain = 0
  /** 0 a dark cave, 1 a second layer of hair: when the beard is styled, no holes should gape in it. */
  lining = 0
  /** A spot where something rings under the hair, and when it began: a lump that bulges and shivers, twice in a second. */
  tremble: (Pt & { since: number }) | null = null
  /** Somebody pulls here: the hair around it goes along. */
  tug: (Pt & { dx: number; dy: number; reach: number }) | null = null
  /** Lamps that shine through from behind. */
  glow: (Pt & { a: number }) | null = null

  private paper: Paper
  private bx = new Float32Array(SIZE); private by = new Float32Array(SIZE)
  private sx = new Float32Array(SIZE); private sy = new Float32Array(SIZE)
  private ox = new Float32Array(SIZE); private oy = new Float32Array(SIZE)
  private vx = new Float32Array(SIZE); private vy = new Float32Array(SIZE)
  private part = new Float32Array(SIZE); private until = new Float32Array(SIZE); private close = new Float32Array(SIZE); private keep = new Float32Array(SIZE)
  private fluff = new Float32Array(SIZE).fill(1); private fluffTo = new Float32Array(SIZE).fill(1)
  private seg = new Float32Array(SIZE); private sideOf = new Int8Array(STRANDS)
  private look: { w: number; amp: number; freq: number; phase: number; tone: number; spread: number; side: number; up: number; down: number }[] = []
  private order: number[]
  private now = 0
  private frames = 0
  private moving = 1
  private inner = new Path2D(); private innerHair = new Path2D()
  private locks: { layer: number; path: Path2D; u: number }[] = []
  /** How far each of those locks leans and how much it is stretched, and how fast that changes. */
  private lean = new Float32Array(LOCKS); private leanV = new Float32Array(LOCKS); private pull = new Float32Array(LOCKS); private pullV = new Float32Array(LOCKS)

  constructor(private game: Game) {
    const g = game
    for (let s = 0; s < STRANDS; s++) {
      const short = s >= LONG, u = short ? ((s - LONG + 0.5) / SHORT) * 1.84 - 0.92 : (s / (LONG - 1)) * 2 - 1
      const root = -12 - 50 * Math.abs(u) ** 1.5, end = tipY(u * 310) + (hash(s, 1) - 0.5) * 26
      const tip = short ? root + (end - root) * (0.5 + 0.34 * hash(s, 2)) : end
      for (let j = 0; j < NODES; j++) {
        const k = s * NODES + j, y = root + (tip - root) * (j / (NODES - 1)) ** 0.92
        this.by[k] = y; this.bx[k] = u * halfWidth(y)
        this.seg[k] = j ? Math.hypot(this.bx[k] - this.bx[k - 1], y - this.by[k - 1]) : 0
      }
      this.look.push({
        w: (short ? 22 : 23) * (0.86 + 0.3 * hash(s, 3)), amp: 9 + 7 * hash(s, 4), freq: 1.05 + 0.3 * hash(s, 5),
        phase: u * 7 + hash(s, 6) * 1.3, tone: short ? 2 - (s % 2) : Math.floor(hash(s, 7) * 3), spread: hash(s, 8),
        // How far the child may comb it: every strand a little different, so that the tips never stand in a row.
        side: 396 + 50 * hash(s, 15), up: 146 + 78 * hash(s, 16), down: 530 + 30 * hash(s, 17),
      })
    }
    this.order = this.look.map((_, i) => i).sort((a, b) => (a >= LONG ? 10 : this.look[a].tone) - (b >= LONG ? 10 : this.look[b].tone) || hash(a, 9) - hash(b, 9))
    this.cutInside()
    const b = layout(g).beard
    this.paper = g.paper(WIDTH, HEIGHT, { scale: b.s, res: 1.5 })
    g.onLayout(() => { const l = layout(g).beard; this.paper.place(l.x - OX * l.s, l.y - OY * l.s, l.s) })
    g.tick(dt => this.step(dt))
    this.draw()
  }

  /** What is seen where the hair is parted: a dark cave with a few deeper strands, or a second layer of locks. */
  private cutInside(): void {
    const side = (k: number) => { const pts: [number, number][] = []; for (let y = -30; y <= 210; y += 30) pts.push([k * (halfWidth(y) * 0.92 - 16), y]); return pts }
    const bottom: [number, number][] = []
    for (let x = 250; x >= -250; x -= 50) bottom.push([x, tipY(x) - 78])
    this.inner = new Path2D(smooth([...side(1), ...bottom, ...side(-1).reverse()]))
    for (let i = 0; i < 17; i++) {
      const u = (i / 16) * 1.7 - 0.85, end = tipY(u * 310) - 110 - 60 * hash(i, 11)
      this.innerHair.moveTo(u * 105, 0)
      this.innerHair.bezierCurveTo(u * 210, 60, u * 300 + 22, end * 0.55, u * 285 + (hash(i, 12) - 0.5) * 50, end)
    }
    this.locks = Array.from({ length: LOCKS }, (_, i) => ({ u: ((i + 0.5) / LOCKS) * 1.8 - 0.9, r: hash(i, 13), q: hash(i, 14) })).map(({ u, r, q }, i) => {
      const end = tipY(u * 310) - 34 - 52 * r, x = u * 296 + (q - 0.5) * 34, w = 17 + 6 * q, sway = (r - 0.5) * 34
      return { u, layer: i % 2 ? 1 : 0, path: new Path2D(`M${u * 105 - 9} 0C${u * 200 - w} 60 ${u * 292 - w + sway} ${end * 0.45} ${u * 290 - w} ${end * 0.68}Q${x - w * 0.9} ${end * 0.86} ${x + sway * 0.4} ${end}Q${x + w} ${end * 0.84} ${u * 290 + w} ${end * 0.66}C${u * 292 + w + sway} ${end * 0.43} ${u * 200 + w} 60 ${u * 105 + 9} 0Z`) }
    })
  }

  /** The telephone rings at this point. */
  ring(p: Pt): void { this.tremble = { x: p.x, y: p.y, since: this.now } }

  // ------------------------------------------------------------------ what the comb does

  /** A new stroke: strands may choose their side of the comb again. */
  lift(): void { this.sideOf.fill(0) }
  /** Parts the hair around a point, in beard units. `reach`: how far up and down. */
  open(cx: number, cy: number, o: Opening, half = GAP, reach = 62): void {
    for (let k = 0; k < SIZE; k++) {
      const y = this.by[k] + this.sy[k], dy = Math.abs(y - cy)
      if (dy > reach * 1.5) continue
      // Near the chin the strands fan out; a full opening there would tangle them.
      const s = (k / NODES) | 0, need = half * (1 - ramp(reach * 0.45, reach * 1.5, dy)) * ramp(0, 130, y)
      const x = this.bx[k] + this.sx[k] + this.held(k), off = x - cx
      if ((off / (half + 30)) ** 2 + (dy / reach) ** 2 < 1) this.fluffTo[k] = 0
      if (k % NODES === 0 || Math.abs(off) >= need) continue
      // In a groove a strand stays on the side where the comb first met it.
      let side = off > 0 || (!off && s % 2) ? 1 : -1
      if (o.keep && y > 90) side = this.sideOf[s] ||= side
      const to = cx + side * (need + this.look[s].spread * 24 * (need / half))
      this.part[k] = Math.max(-EDGE.side, Math.min(EDGE.side, to)) - this.bx[k] - this.sx[k]
      this.until[k] = this.now + o.hold; this.close[k] = o.close; this.keep[k] = o.keep
    }
    this.moving = 1
  }
  /** The teeth take the hair along a little. */
  sweep(p: Pt, mx: number, my: number): void {
    for (let k = 0; k < SIZE; k++) {
      const d = Math.hypot(this.bx[k] + this.sx[k] + this.ox[k] - p.x, this.by[k] + this.sy[k] + this.oy[k] - p.y)
      if (d > 110 || k % NODES === 0) continue
      const f = (1 - d / 110) * 5
      this.vx[k] += mx * f; this.vy[k] += my * f * 0.5
    }
  }
  /** Combing for looks: hair stays where the comb leaves it. */
  style(p: Pt, mx: number, my: number): void {
    const gather = Math.min(0.35, (Math.hypot(mx, my) / STYLE_REACH) * 0.35)
    for (let s = 0; s < STRANDS; s++) {
      // Some strands slip through the teeth more than others: a combed beard fans out and stays full.
      const l = this.look[s], slip = 0.5 + 0.5 * l.spread
      let cheek = 0
      for (let j = 1; j < NODES; j++) {
        const k = s * NODES + j, x = this.bx[k] + this.sx[k], y = this.by[k] + this.sy[k], d = Math.hypot(x - p.x, y - p.y)
        if (d < STYLE_REACH) {
          const f = slip * Math.min(1, j / 4) * (1 - (d / STYLE_REACH) ** 2), g = j > NODES - 4 ? gather * f : 0
          const dx = mx * f + (p.x - x) * g, dy = my * f + (p.y - y) * g
          this.sx[k] += dx * brake(dx > 0 ? x : -x, tail(l.side, j)); this.sy[k] += dy * (dy > 0 ? brake(y, l.down) : brake(-y, tail(l.up, j)))
          this.fluffTo[k] = 0
        }
        cheek = this.clearFace(k, cheek)
        this.chain(s, j, j + 1)
      }
    }
    this.moving = 1
  }
  /** Combing down a bare place brings back the hair that belongs there, wherever it has gone. Also lets the second layer feel the comb. */
  recall(p: Pt, mx: number, my: number): void {
    if (!inBeard(p, 30)) return
    if (this.lining) for (const [i, l] of this.locks.entries()) {
      const f = Math.max(0, 1 - Math.abs(l.u * halfWidth(p.y) - p.x) / 80)
      this.leanV[i] += mx * f * 9; this.pullV[i] += my * f * 0.03
    }
    if (my <= 0 || my < Math.abs(mx)) return
    for (let s = 0; s < STRANDS; s++) {
      // The teeth catch a strand where it ought to hang; everything above that place comes along.
      for (let j = NODES - 1, caught = 0; j > 0; j--) {
        const k = s * NODES + j
        caught = Math.max(caught, 1 - (Math.hypot(this.bx[k] - p.x, this.by[k] - p.y) / STYLE_REACH) ** 2)
        if (caught <= 0) continue
        // Hair under the comb goes where the comb goes, and small waves may stay.
        const lost = ramp(50, 120, Math.hypot(this.sx[k], this.sy[k])) * ramp(STYLE_REACH * 0.6, STYLE_REACH, Math.hypot(this.bx[k] + this.sx[k] - p.x, this.by[k] + this.sy[k] - p.y))
        const left = Math.exp(-HOMING * my * caught * lost)
        this.sx[k] *= left; this.sy[k] *= left
      }
      this.chain(s)
    }
    this.moving = 1
  }
  /** A strand may stretch by a quarter, no more. */
  private chain(s: number, from = 1, to = NODES): void {
    for (let k = s * NODES + from; k < s * NODES + to; k++) {
      const q = k - 1, ax = this.bx[q] + this.sx[q], ay = this.by[q] + this.sy[q]
      const dx = this.bx[k] + this.sx[k] - ax, dy = this.by[k] + this.sy[k] - ay, len = Math.hypot(dx, dy), max = this.seg[k] * 1.25
      if (len > max) { this.sx[k] = ax + (dx / len) * max - this.bx[k]; this.sy[k] = ay + (dy / len) * max - this.by[k] }
    }
  }
  /** The share of the strands whose lower part is where `is` says. */
  private share(is: (k: number) => boolean): number { let n = 0; for (let s = 0; s < LONG; s++) if (is(s * NODES + NODES - 4)) n++; return n / LONG }
  /** How much of the beard has been combed away from where it hangs, and how much of it stands up: 0 … 1. */
  get bare(): number { return this.share(k => Math.hypot(this.sx[k], this.sy[k]) > 150) }
  get raised(): number { return this.share(k => this.by[k] + this.sy[k] < 130) }
  /** The place from left to right where the most hair is missing. */
  barest(): number {
    let best = 0, most = -1
    for (let x = -200; x <= 200; x += 50) {
      let sum = 0
      for (let s = 0; s < LONG; s++) { const k = s * NODES + NODES - 4; if (Math.abs(this.bx[k] - x) < 50) sum += Math.hypot(this.sx[k], this.sy[k]) }
      if (sum > most) { most = sum; best = x }
    }
    return best
  }
  /** Hair that is combed upwards stands beside Dede's face like a mane, and never hides his eyes. `cheek`: the side on which this strand passes it, 0 = not decided yet. */
  private clearFace(k: number, cheek: number): number {
    const y = this.by[k] + this.sy[k]
    if (y > -36) return cheek
    const x = this.bx[k] + this.sx[k], l = this.look[(k / NODES) | 0], side = cheek || Math.sign(x) || 1, need = (100 + 30 * l.spread) * ramp(36, 98, -y)
    if (x * side < need) this.sx[k] = side * need - this.bx[k]
    return side
  }
  /** A hairstyle from an older visit may reach further than hair does today. */
  private settle(): void {
    for (let s = 0; s < STRANDS; s++) {
      const l = this.look[s]
      for (let j = 1, cheek = 0; j < NODES; j++) {
        const k = s * NODES + j, x = this.bx[k] + this.sx[k], y = this.by[k] + this.sy[k], side = Math.max(Math.abs(this.bx[k]), tail(l.side, j))
        this.sx[k] = Math.max(-side, Math.min(side, x)) - this.bx[k]; this.sy[k] = Math.max(-Math.max(-this.by[k], tail(l.up, j)), Math.min(Math.max(this.by[k], l.down), y)) - this.by[k]
        cheek = this.clearFace(k, cheek)
      }
    }
  }
  /** Is there any hair at this point? Combed hair may lie far outside the beard's own outline. */
  touches(p: Pt, r = 26): boolean {
    for (let k = 0; k < SIZE; k++) if (k % NODES && Math.hypot(this.bx[k] + this.sx[k] - p.x, this.by[k] + this.sy[k] - p.y) < r) return true
    return false
  }
  /** Everything springs back and is fluffy and dark again. */
  pof(): void {
    for (let k = 0; k < SIZE; k++) {
      this.ox[k] += this.sx[k] + this.held(k); this.oy[k] += this.sy[k]
      this.part[k] = this.sx[k] = this.sy[k] = 0; this.fluffTo[k] = 1
      this.vx[k] += this.bx[k] * 3.4; this.vy[k] += (this.by[k] + 20) * 1.5
    }
    this.fixed = false
    this.moving = 1
  }
  /** The mice pull their curtain. */
  shut(p: Pt, r: number): void {
    for (let k = 0; k < SIZE; k++) if (Math.hypot(this.bx[k] - p.x, this.by[k] - p.y) < r) this.until[k] = Math.min(this.until[k], this.now)
    for (let k = 0; k < SIZE; k++) if (Math.hypot(this.bx[k] - p.x, this.by[k] - p.y) < r) { this.close[k] = 0.05; this.keep[k] = 0 }
  }
  /** A shock that runs through the hair, for pops and landings. */
  kick(p: Pt, power: number): void {
    for (let k = 0; k < SIZE; k++) {
      if (k % NODES === 0) continue
      const dx = this.bx[k] + this.ox[k] - p.x, dy = this.by[k] + this.oy[k] - p.y, d = Math.hypot(dx, dy) || 1
      const f = power * Math.exp(-d / 110)
      this.vx[k] += (dx / d) * f; this.vy[k] += (dy / d) * f
    }
    this.moving = 1
  }

  /** 0 combed … 1 dark, for a column of the beard. */
  darkness(x: number): number {
    let sum = 0, n = 0
    for (let k = 0; k < LONG * NODES; k++) if (Math.abs(this.bx[k] - x) < 45 && this.by[k] > 90) { sum += this.fluffTo[k]; n++ }
    return n ? sum / n : 0
  }

  /** Groups of tips that have been combed well away from where they hang. */
  spikes(): number {
    let n = 0, run = 0
    for (let s = 0; s <= LONG; s++) {
      const k = s * NODES + NODES - 1, far = s < LONG && Math.hypot(this.sx[k], this.sy[k]) > 62
      if (far) run++; else { if (run > 2) n++; run = 0 }
    }
    return n
  }

  // ------------------------------------------------------------------ remembering

  save(): Hairstyle {
    const r = (a: Float32Array) => Array.from(a, v => Math.round(v))
    return { dx: r(this.sx), dy: r(this.sy), combed: r(this.fluffTo) }
  }
  wear(h: Hairstyle | null): void {
    if (h?.dx?.length !== SIZE || h.dy?.length !== SIZE || h.combed?.length !== SIZE) return
    this.sx.set(h.dx); this.sy.set(h.dy); this.fluffTo.set(h.combed); this.fluff.set(h.combed)
    this.settle()
  }
  /** The colour between the strands. */
  get deep(): string { return mix(P.inside, P.lining, this.lining) }
  /** Every strand as path data with its colour, for the portrait. */
  outline(): { d: string; fill: string }[] {
    return this.order.map(s => {
      const pts = this.points(s), left: [number, number][] = [], right: [number, number][] = []
      for (let j = 0; j < NODES; j += j === NODES - 2 ? 1 : 2) {
        const [nx, ny, w] = this.side(pts, s, j), x = pts[j * 2], y = pts[j * 2 + 1]
        left.push([x + nx * w, y + ny * w]); right.unshift([x - nx * w, y - ny * w])
      }
      return { d: smooth([...left, ...right], false) + 'Z', fill: TONES[this.look[s].tone][Math.round(this.fluff[s * NODES + 7] * 8)] }
    })
  }

  // ------------------------------------------------------------------ movement

  /** Where the parting holds this node now. */
  private held(k: number): number {
    const p = this.part[k]
    if (!p) return 0
    const over = this.now - this.until[k]
    if (over <= 0 || (this.fixed && this.keep[k] > 0)) return p
    return p * (1 - (1 - this.keep[k]) * ramp(0, this.close[k], over))
  }
  private step(dt: number): void {
    this.now += dt
    const n = Math.max(1, Math.ceil(dt / 0.017)), h = dt / n
    let energy = 0
    for (let i = 0; i < n; i++) energy = this.springs(h)
    if (this.curtain || this.tremble || this.tug || this.glow) energy = 1e9
    this.moving = energy > 500 ? 1 : this.moving * 0.9
    // At rest the beard only sways, and a third of the frames is enough for that.
    if (this.frames++ % (this.moving <= 0.02 ? 3 : this.game.slow ? 2 : 1) === 0) this.draw()
  }
  private springs(h: number): number {
    const { tug, curtain } = this
    let energy = 0
    for (let s = 0; s < STRANDS; s++) for (let j = 1; j < NODES; j++) {
      const k = s * NODES + j, bx = this.bx[k] + this.sx[k], by = this.by[k] + this.sy[k], f = j / (NODES - 1)
      let tx = this.held(k) * (1 - curtain) + Math.sin(this.now * 1.25 + by * 0.008 + bx * 0.004) * 3.2 * f, ty = 0
      if (curtain) {
        const u = this.bx[k] / halfWidth(this.by[k]), side = u < 0 ? -1 : 1
        tx += (side * (halfWidth(this.by[k]) * (0.86 + 0.2 * Math.abs(u)) + 12) - bx) * curtain * ramp(0.02, 0.45, f)
      }
      if (tug) {
        const d = Math.hypot(bx - tug.x, by - tug.y)
        if (d < tug.reach) { const g = (1 - d / tug.reach) * 0.9 * Math.min(1, j / 3); tx += tug.dx * g; ty += tug.dy * g }
      }
      this.vx[k] += ((tx - this.ox[k]) * 430 - this.vx[k] * 11) * h
      this.vy[k] += ((ty - this.oy[k]) * 430 - this.vy[k] * 11) * h
      this.ox[k] += this.vx[k] * h; this.oy[k] += this.vy[k] * h
      this.fluff[k] += (this.fluffTo[k] - this.fluff[k]) * Math.min(1, h * 14)
      energy += this.vx[k] * this.vx[k] * 0.01
    }
    if (this.lining) for (let i = 0; i < LOCKS; i++) {
      this.leanV[i] -= (this.lean[i] * 210 + this.leanV[i] * 7) * h; this.lean[i] = Math.max(-70, Math.min(70, this.lean[i] + this.leanV[i] * h))
      this.pullV[i] -= (this.pull[i] * 260 + this.pullV[i] * 8) * h; this.pull[i] = Math.max(-0.14, Math.min(0.09, this.pull[i] + this.pullV[i] * h))
      energy += this.leanV[i] * this.leanV[i] * 0.05
    }
    return energy
  }

  // ------------------------------------------------------------------ drawing

  private pts = new Float32Array(NODES * 2)
  /** How much each node of the strand in `pts` is swollen by what rings below it. */
  private swell = new Float32Array(NODES)
  /** 1 on top of the lump, 0 at its foot. */
  private lump(x: number, y: number): number { const t = this.tremble!; return ramp(0, 0.75, 1 - Math.hypot(x - t.x, y - t.y) / LUMP) }
  /** The strength of the ringing now: two strokes of the bell, each dying away. */
  private get beat(): number {
    const v = this.tremble ? this.now - this.tremble.since : 1
    return v < 1 ? Math.min(1, (v % 0.5) / 0.05) * (1 - ((v % 0.5) / 0.5) ** 3) : 0
  }
  private points(s: number): Float32Array {
    const l = this.look[s], out = this.pts, t = this.tremble, beat = this.beat
    for (let j = 0; j < NODES; j++) {
      const k = s * NODES + j, f = j / (NODES - 1), wave = l.amp * (0.25 + f) * this.fluff[k]
      let x = this.bx[k] + this.sx[k] + this.ox[k] + Math.sin(j * l.freq + l.phase + Math.sin(this.now * 1.1 + l.phase) * 0.16) * wave
      let y = this.by[k] + this.sy[k] + this.oy[k]
      this.swell[j] = 0
      if (t && beat) {
        // Not on the springs: they are far too lazy for a bell.
        const dx = x - t.x, dy = y - t.y, d = Math.hypot(dx, dy) || 1
        if (d < LUMP) {
          const near = (this.swell[j] = beat * this.lump(x, y)), push = beat * 24 * Math.sin((Math.PI * d) / LUMP)
          x += (dx / d) * push + Math.sin(this.now * 47 + (s % 3) * 2.1) * 11 * near; y += (dy / d) * push * 0.7
        }
      }
      out[j * 2] = Math.sign(x) * soft(Math.abs(x), EDGE.side, 32)
      out[j * 2 + 1] = y < 0 ? -soft(-y, EDGE.up, 24) : soft(y, EDGE.down, 20)
    }
    return out
  }
  /** Normal and half width of a strand at a node. */
  private side(p: Float32Array, s: number, j: number): [number, number, number] {
    const a = Math.max(0, j - 1) * 2, b = Math.min(NODES - 1, j + 1) * 2, dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], d = Math.hypot(dx, dy) || 1
    const f = j / (NODES - 1), w = (this.look[s].w / 2) * (0.6 + 0.4 * ramp(0, 0.35, f)) * (1 - 0.95 * ramp(0.68, 1, f)) * (1 + 0.16 * this.fluff[s * NODES + j]) * (1 + 0.3 * this.swell[j])
    return [dy / d, -dx / d, w]
  }
  private lock(c: CanvasRenderingContext2D, s: number, dx: number, dy: number): void {
    const p = this.points(s), lx: number[] = [], ly: number[] = [], rx: number[] = [], ry: number[] = []
    for (let j = 0; j < NODES; j++) {
      const [nx, ny, w] = this.side(p, s, j), x = p[j * 2] + dx, y = p[j * 2 + 1] + dy
      lx.push(x + nx * w); ly.push(y + ny * w); rx.push(x - nx * w); ry.push(y - ny * w)
    }
    c.beginPath(); c.moveTo(lx[0], ly[0])
    for (let j = 1; j < NODES - 1; j++) c.quadraticCurveTo(lx[j], ly[j], (lx[j] + lx[j + 1]) / 2, (ly[j] + ly[j + 1]) / 2)
    c.lineTo(p[NODES * 2 - 2] + dx, p[NODES * 2 - 1] + dy)
    for (let j = NODES - 2; j > 0; j--) c.quadraticCurveTo(rx[j], ry[j], (rx[j] + rx[j - 1]) / 2, (ry[j] + ry[j - 1]) / 2)
    c.lineTo(rx[0], ry[0]); c.closePath(); c.fill()
  }
  private paint(c: CanvasRenderingContext2D, s: number, shades: string[]): string | CanvasGradient {
    // Hair on a lump catches the light.
    const k0 = s * NODES, lit = this.tremble ? this.beat * 5 : 0
    const level = (j: number) => Math.max(0, Math.round(this.fluff[k0 + j] * 8 - (lit && lit * this.lump(this.bx[k0 + j] + this.sx[k0 + j], this.by[k0 + j] + this.sy[k0 + j])))), first = level(1)
    let same = true
    for (let j = 2; j < NODES && same; j++) same = level(j) === first
    if (same) return shades[first]
    // The colour runs along the strand, from its root to its tip. A strand that bends back or lies in a heap has no useful length: one colour will do.
    const k = s * NODES, x0 = this.bx[k] + this.sx[k], y0 = this.by[k] + this.sy[k], e = k + NODES - 1, x1 = this.bx[e] + this.sx[e], y1 = this.by[e] + this.sy[e]
    const far = Math.hypot(x1 - x0, y1 - y0), along = (j: number) => ((this.bx[k + j] + this.sx[k + j] - x0) * (x1 - x0) + (this.by[k + j] + this.sy[k + j] - y0) * (y1 - y0)) / (far * far || 1)
    let length = 0, straight = true
    for (let j = 1, last = 0; j < NODES; j++) { const t = along(j); length += this.seg[k + j]; straight &&= t > last - 0.01; last = t }
    if (!straight || far < length * 0.5) return shades[level(NODES >> 1)]
    const grad = c.createLinearGradient(x0, y0, x1, y1)
    for (let j = 1; j < NODES; j++) grad.addColorStop(Math.max(0, Math.min(1, along(j))), shades[level(j)])
    return grad
  }
  private draw(): void {
    const c = this.paper.c
    this.paper.clear()
    c.save(); c.translate(OX, OY)
    c.fillStyle = this.deep; c.fill(this.inner)
    if (this.lining) {
      const fill = mix(P.under, P.liningLight, this.lining), edge = mix(P.inside, P.liningDark, this.lining)
      for (const layer of [0, 1]) for (const [i, l] of this.locks.entries()) if (l.layer === layer) {
        c.save(); c.transform(1, 0, this.lean[i] / 300, 1 + this.pull[i], 0, 0)
        c.translate(2.5, 3); c.fillStyle = edge; c.fill(l.path)
        c.translate(-2.5, -3); c.fillStyle = layer ? fill : this.deep; c.fill(l.path)
        c.restore()
      }
    } else { c.strokeStyle = P.under; c.lineWidth = 13; c.lineCap = 'round'; c.stroke(this.innerHair) }
    for (const s of this.order) {
      const { tone } = this.look[s]
      c.fillStyle = this.paint(c, s, EDGES[tone]); this.lock(c, s, 2.6, 3)
      c.fillStyle = this.paint(c, s, TONES[tone]); this.lock(c, s, 0, 0)
    }
    if (this.glow && this.glow.a > 0.01) this.shine(c, this.glow)
    if (this.tremble && this.beat > 0.02) this.bump(c, this.tremble, this.beat)
    c.restore()
  }
  /** Something round pushes the hair up from below: it throws a shadow. */
  private bump(c: CanvasRenderingContext2D, o: Pt, beat: number): void {
    const r = 66 + 24 * beat, x = o.x + Math.sin(this.now * 47) * 5 * beat, y = o.y + 6
    c.save(); c.globalCompositeOperation = 'source-atop'
    c.globalAlpha = 0.34 * beat; c.fillStyle = P.inside
    c.beginPath(); c.arc(x, y, r, 0.12, Math.PI - 0.12); c.quadraticCurveTo(x, y + r * 1.42, x + r * Math.cos(0.12), y + r * Math.sin(0.12)); c.fill()
    c.restore()
  }
  /** Flat paper light: three discs for each lamp, only where there is hair. */
  private shine(c: CanvasRenderingContext2D, o: Pt & { a: number }): void {
    c.save(); c.globalCompositeOperation = 'source-atop'
    for (const [r, colour, a] of [[92, '#FFB52E', 0.45], [60, '#FFD45C', 0.7], [30, '#FFF6C9', 1]] as const) {
      c.globalAlpha = a * o.a; c.fillStyle = colour
      c.beginPath(); c.arc(o.x - 46, o.y, r, 0, 7); c.arc(o.x + 46, o.y, r, 0, 7); c.fill()
    }
    c.restore()
  }
}
