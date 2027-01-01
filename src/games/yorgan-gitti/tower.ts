import { C, type Game, type Pt, type Sprite } from '../../kit'
import type { Beat } from './beat'
import type { Layout } from './layout'
import { customer, peekArt, type LumpId } from './lumps'
import { moveOf, type Move } from './moves'
import { P, put } from './palette'
import { quiltArt, type Pattern } from './quilt'
import { Nuriye } from './sleeper'

/** One layer of the tower as a springy thing: every quilt has one, and so has she. */
class Body {
  /** Height above whatever is below, in units above the tower's own rest, and its speed upwards. */
  air = 0; v = 0
  /** Seconds it still floats in mid-air before it falls. */
  hang = 0
  /** Height of the first bounce after a fall; 0 once it has landed. */
  hop = 0
  x = 0; vx = 0
  /** Flattened by a landing, −1 … 1. */
  squash = 0; vs = 0
  /** Where it was drawn last. */
  at = { x: 0, y: 0, rot: 0, h: 0 }
}
/** What a lump inside a quilt shows of itself. */
export type Peek = 'blink' | 'out' | 'up' | 'down' | 'stray'
export interface Floor {
  pattern: Pattern
  lump: LumpId
  side: -1 | 1
  peek: Peek
  /** Bounced in by the mattress, not chosen by the child. */
  jolted: boolean
  row: Sprite; quilt: Sprite; heads: Sprite[]; eyes: Sprite
  body: Body
  /** 0 … 1 while it is being stuffed under the tower. */
  grow: number
  /** Extra bulge, for a moment in the limelight. */
  show: number
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
/** Somebody peers out between the two folds. */
const EYES = `<path d="M-62 0Q-34 -25 0 -25Q34 -25 62 0Q34 23 0 23Q-34 23 -62 0Z" fill="#2A1033"/>` +
  [-15, 15].map(x => `<circle cx="${x}" cy="-1" r="13" fill="#fff"/><circle class="pupil" cx="${x}" cy="1" r="7" fill="${C.ink}"/><circle class="pupil" cx="${x + 2.5}" cy="-2" r="2.500" fill="#fff"/>`).join('') +
  `<path d="M-60 0Q-34 23 0 23Q34 23 60 0" stroke="${P.cotton}" stroke-width="6" fill="none" stroke-linecap="round"/>`

/** The tower: quilts from the bottom up, with Nuriye Hanım on top. Owns their physics and their drawing. */
export class Tower {
  readonly floors: Floor[] = []
  readonly her: Nuriye
  readonly herBody = new Body()
  readonly group: Sprite
  /** A quilt under the finger and how far it is dragged out. */
  held: { floor: Floor; pull: number } | null = null
  /** Set by whoever slides her directly. */
  herPull = 0
  /** On which side a single head looks out. */
  sideOf: (f: Floor) => -1 | 1 = f => f.side
  /** Switches the lumps' shoving off, e.g. in the finale. */
  still = false
  /** Called when a falling group hits the rest: how many layers, how far they fell. */
  onLand: (layers: number, fall: number, y: number) => void = () => {}
  /** Shoving fades in when the tower rests and out while a quilt is held. */
  private shove = 0
  private rested = 0
  private readonly quilts: Sprite

  constructor(private g: Game, private lay: () => Layout, private beat: Beat, parent: Sprite) {
    this.group = g.add('', { parent })
    this.quilts = g.add('', { parent: this.group })
    this.her = new Nuriye(g, beat, this.group)
    g.tick(dt => { this.physics(dt); this.draw(dt) })
  }
  /** Seconds since everything last lay still. */
  get rest(): number { return this.rested }
  get flying(): boolean { return this.bodies().some(b => b.hop > 0 || b.hang > 0) }
  private bodies(): Body[] { return [...this.floors.map(f => f.body), this.herBody] }

  // ------------------------------------------------------------------ building and taking away

  private make(pattern: Pattern, lump: LumpId, peek: Peek, side: -1 | 1, jolted: boolean): Floor {
    const { g } = this, l = this.lay()
    const row = g.add('', { parent: this.quilts, back: true })
    const heads = (lump === 'couple' ? [-1, 1] : [side]).map(s => {
      const h = g.add('', { parent: row })
      h.data.side = s
      return h
    })
    const quilt = g.add(quiltArt(l.quiltW, l.quiltH, pattern), { parent: row })
    const f: Floor = { pattern, lump, side, peek, jolted, row, quilt, heads, eyes: g.add(EYES, { parent: row }), body: new Body(), grow: 1, show: 0 }
    this.turn(f)
    this.dress(f)
    return f
  }
  /** Those two always look out at both ends. */
  private turn(f: Floor): void { if (f.lump !== 'couple') f.heads[0].data.side = this.sideOf(f) }
  /** Redraw what sticks out of a quilt. */
  dress(f: Floor, peek = f.peek): void {
    f.peek = peek
    f.eyes.visible = peek === 'blink'
    for (const h of f.heads) {
      const s: number = h.data.side
      h.visible = peek !== 'blink'
      // Drawn for the right-hand side; `place` mirrors those on the left.
      h.draw(f.lump === 'couple' ? put(-24, 0, customer(s < 0 ? 'nimet' : 'hikmet', peek === 'out' ? 'grumpy' : 'wow'), 1, 90) : peekArt(f.lump, peek === 'stray' ? 'sad' : 'wow'))
    }
  }
  /** Stuff a quilt under everything; the rest hops up. `quick` leaves out the bounce of the new quilt itself. */
  push(pattern: Pattern, lump: LumpId, o: { peek: Peek; side: -1 | 1; jolted?: boolean; kick?: number }): Floor {
    const f = this.make(pattern, lump, o.peek, o.side, !!o.jolted)
    f.grow = 0
    this.bodies().forEach((b, i) => { b.v = Math.max(b.v, Math.sqrt(2 * this.soft * ((o.kick ?? 14) + 5 * i))); b.x += o.side * -4 })
    this.floors.unshift(f)
    f.body.vs = 5
    void this.g.tween(f, { grow: 1 }, { d: 0.2, ease: 'back' })
    this.her.jolt(330)
    this.rested = 0
    return f
  }
  /** Take a quilt away. What was above hangs for a moment, then falls. Returns how many layers fall. */
  whip(f: Floor, float: boolean): number {
    const k = this.floors.indexOf(f), h = this.height(f), all = this.bodies()
    if (this.held?.floor === f) this.held = null
    this.floors.splice(k, 1)
    all.forEach((b, j) => {
      if (j > k) { b.air += h; b.v = 0; b.hop = Math.min(90, 12 + 14 * (j - k)); b.hang = float ? 0.5 : 0.09 }
      else if (float && b.air > 1) b.hang = 0.5
    })
    this.rested = 0
    return all.length - 1 - k
  }
  /** Thrown up and left hanging, because what it stood on has gone. */
  toss(height: number, hang: number): void {
    this.bodies().forEach((b, j) => { b.air += height; b.v = 0; b.hop = Math.min(90, 40 + 14 * j); b.hang = hang })
    this.rested = 0
  }

  // ------------------------------------------------------------------ touch

  /** The quilt whose drawn row lies under a point: at most 30 beside it, or on what sticks out of it. */
  floorAt(p: Pt): Floor | null {
    const l = this.lay()
    return this.floors.find(f => {
      const q = this.local(f.body, p), out = f.peek !== 'blink' && f.heads.some(h => h.data.side === Math.sign(q.x)) ? 86 : 30
      return Math.abs(q.x) <= l.quiltW / 2 + out && q.y <= 4 && q.y >= -f.body.at.h
    }) ?? null
  }
  /** Whose head is drawn under a point, and where its middle is. */
  headAt(p: Pt): { floor: Floor; at: Pt } | null {
    for (const f of this.floors) if (f.peek !== 'blink') for (const h of f.heads) {
      const b = f.body.at, q = this.local(f.body, p), x = h.data.side * (this.lay().quiltW / 2 + 28), y = -b.h * 0.52
      if (((q.x - x) / 48) ** 2 + ((q.y - y) / 40) ** 2 < 1) return { floor: f, at: { x: p.x - (q.x - x), y: p.y - (q.y - y) } }
    }
    return null
  }
  onHer(p: Pt): boolean {
    const q = this.local(this.herBody, p), s = this.lay().her
    return Math.abs(q.x) <= 195 * s && q.y <= 10 && q.y >= -122 * s
  }
  /** The point in the frame of a layer: 0,0 is the middle of its lower edge. */
  private local(b: Body, p: Pt): Pt {
    const a = (-b.at.rot * Math.PI) / 180, dx = p.x - b.at.x, dy = p.y - b.at.y
    return { x: dx * Math.cos(a) - dy * Math.sin(a), y: dx * Math.sin(a) + dy * Math.cos(a) }
  }
  /** Middle of a floor as it is drawn now. */
  middle(f: Floor): Pt { return { x: f.body.at.x, y: f.body.at.y - f.body.at.h / 2 } }
  /** Top of her tummy, where things stand. */
  tummy(): Pt & { rot: number } { const { x, y, rot } = this.herBody.at, s = this.lay().her; return { x: x + 26 * s, y: y - (84 + this.her.breath * 8) * s, rot } }
  poke(f: Floor): void {
    f.body.vs += 9
    const k = this.floors.indexOf(f)
    this.bodies().forEach((b, j) => { if (j > k) b.v = Math.max(b.v, 170 + 45 * (j - k)) })
    this.her.jolt(260)
  }
  /** A shiver through all layers. */
  shake(v: number): void { this.bodies().forEach((b, j) => { b.vx += v * (0.4 + j * 0.25) * (j % 2 ? 1 : -1) }) }

  // ------------------------------------------------------------------ physics

  /** Falling is quick, bouncing is lazy: a quilt drops its own height in 0.2 s. */
  private get fall(): number { return this.lay().quiltH * 50 }
  private get soft(): number { return this.lay().quiltH * 25 }
  /** Springs between the mattress top and each layer; the mattress sags with them. */
  private physics(dt: number): void {
    const { floors, held } = this, all = this.bodies(), n = all.length
    const k = held ? floors.indexOf(held.floor) : -1
    let calm = !held && !this.herPull, landed = false
    for (let j = 0; j < n; j++) {
      const b = all[j], below = j ? all[j - 1] : null, ground = below?.air ?? 0, vGround = below?.v ?? 0
      if (b.hang > 0) { b.hang -= dt; b.v = 0; if (b.air < ground) b.air = ground }
      else {
        b.v -= (b.hop ? this.fall : this.soft) * dt
        b.air += b.v * dt
        if (b.air <= ground) {
          const hit = vGround - b.v
          b.air = ground
          if (below?.hop) b.v = vGround // Falling together: no landing yet.
          else if (b.hop) {
            b.v = Math.sqrt(2 * this.soft * b.hop)
            b.vs += 7 + 1.2 * j
            if (!landed) {
              landed = true
              this.onLand(n - j, (hit * hit) / (2 * this.fall), b.at.y)
              for (let i = 0; i < j; i++) all[i].vs += 4 + (i / j) * 6
            }
            b.hop = 0
            if (b === this.herBody) this.her.jolt(200 + b.v * 0.35)
          } else if (hit > 190) { b.v = vGround + hit * 0.3; b.vs += hit * 0.008 } else b.v = vGround
        }
      }
      // A pulled quilt bows the whole tower after it like an accordion; she slides furthest.
      const share = k < 0 ? 0 : j < k ? 0.75 * ((j + 1) / (k + 1)) ** 1.4 : j === k ? 1 : 0.7 + 0.55 * ((j - k) / (n - 1 - k))
      const want = (held?.pull ?? 0) * share + (b === this.herBody ? this.herPull : 0), stiff = held ? 420 : 300 - 14 * j
      b.vx += (want - b.x) * stiff * dt
      b.vx *= Math.exp(-(held ? 24 : 6.2) * dt)
      b.x += b.vx * dt
      b.vs -= b.squash * 400 * dt
      b.vs *= Math.exp(-8.5 * dt)
      b.squash = clamp(b.squash + b.vs * dt, -0.6, 0.9)
      if (b.hang > 0 || b.hop || Math.abs(b.air) + Math.abs(b.v) * 0.05 > 6 || Math.abs(b.x) > 8) calm = false
    }
    this.rested = calm ? this.rested + dt : 0
    this.shove += ((calm && this.rested > 0.12 && !this.still ? 1 : 0) - this.shove) * (1 - Math.exp(-(calm ? 5 : 14) * dt))
  }

  // ------------------------------------------------------------------ drawing

  /** Height of a quilt as it is now: breathing, flattened, still being stuffed in. */
  private height(f: Floor, puff = 0): number {
    return this.lay().quiltH * f.grow * clamp(1 - f.body.squash * 0.42, 0.45, 1.4) * (1 + 0.022 * this.her.breath) + puff
  }
  private draw(dt: number): void {
    const l = this.lay(), all = this.bodies(), moves = this.floors.map((f): Move => moveOf(f.lump, this.beat.t))
    // Together they lift at most 60, however many there are.
    const lift = moves.reduce((s, m) => s + m.y, 0), k = this.shove * Math.min(1, 60 / Math.max(1, lift))
    let y = l.bed.top + Math.max(0, all[0].squash) * 14, x = 0, rot = 0, gap = 0, prev = 0
    all.forEach((b, j) => {
      const f = this.floors[j], m = moves[j], puff = m ? m.y * k * 0.62 : 0, h = f ? this.height(f, puff + f.show * 30) : 0
      const lean = clamp((b.x - prev) * 0.09, -9, 9)
      prev = b.x
      b.at = { x: l.cx + b.x + clamp(x, -l.glide, l.glide), y: y - b.air - gap, rot: clamp(rot, -6, 6) + lean, h }
      if (f && m) {
        this.place(f, b, h)
        y -= h
        // The rest of the lift is a hop: daylight shows for a moment.
        gap += m.y * k * 0.38
        // Tilting swings everything higher up sideways, too.
        rot += m.r * this.shove
        x += m.x * this.shove + Math.sin((clamp(rot, -6, 6) * Math.PI) / 180) * h
      }
    })
    const a = this.herBody.at, s = l.her, sq = this.herBody.squash
    this.her.sprite.at(a.x, a.y)
    this.her.sprite.rot = a.rot
    this.her.sprite.sx = s * (1 + sq * 0.12); this.her.sprite.sy = s * clamp(1 - sq * 0.3, 0.6, 1.3)
    this.her.frame(dt)
  }
  private place(f: Floor, b: Body, h: number): void {
    const l = this.lay(), t = this.beat.now, flat = h / l.quiltH
    f.row.at(b.at.x, b.at.y); f.row.rot = b.at.rot
    f.quilt.sx = 1 + clamp(b.squash, -0.3, 0.6) * 0.09 + (1 - f.grow) * 0.12; f.quilt.sy = flat
    f.quilt.$('.glints')?.setAttribute('transform', `translate(${clamp(-b.vx * 0.05 + b.at.rot * 3 + Math.sin(t * 0.8 + b.at.y * 0.01) * 5, -26, 26).toFixed(1)} 0)`)
    if (f.peek === 'blink') {
      const shut = (t * 0.8 + f.side) % 3 < 0.22 || (t * 0.8 + f.side) % 3 > 2.8
      f.eyes.at(f.side * (l.quiltW / 2 - 92), -h * 0.35); f.eyes.sy = shut ? 0.16 : flat
      for (const p of f.eyes.art.querySelectorAll('.pupil')) p.setAttribute('transform', `translate(${(Math.sin(t * 0.9 + f.side) * 5).toFixed(1)} 0)`)
      return
    }
    const nod = Math.sin(t * Math.PI * 0.5 + f.side), far = { out: -4, up: 4, down: 4, stray: 12, blink: 0 }[f.peek] + f.show * 34
    for (const p of f.heads) {
      const s: number = p.data.side, tilt = f.peek === 'up' ? -30 : f.peek === 'down' ? 30 : f.peek === 'stray' ? Math.sin(t * Math.PI) * 14 : nod * 3
      p.at(s * (l.quiltW / 2 - 6 + far + nod * 2), -h * 0.52 + (f.peek === 'down' ? 10 : f.peek === 'up' ? -10 : 0))
      p.sx = s * f.grow; p.sy = f.grow * clamp(0.5 + flat * 0.5, 0.7, 1.15); p.rot = s * tilt
    }
  }
  /** New art after a turn of the screen. */
  relayout(): void {
    const l = this.lay()
    for (const f of this.floors) { f.quilt.draw(quiltArt(l.quiltW, l.quiltH, f.pattern)); this.turn(f) }
  }
}

/** Colours of a quilt for scraps and sparks. */
export const scraps = (p: Pattern): string[] => [P[p.colour], P.gold, P.cotton]
