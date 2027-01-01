import { type Control, type Game, type Pt, type Sprite } from '../../kit'
import { geo } from './layout'
import { bodyArt, drumArt, frameArt, leverArt, SLOT_R, yokeArt } from './machine-art'
import { domeArt, LURCH, objectArt, type Load } from './objects'
import type { Street } from './street'

/** Seconds the machine stands still over a print: the object slaps down and lies there. */
const HOLD = 0.16
const DOWN = 0.055, LIE = 0.1, UP = 0.09
/** Top speed in cells per second between two prints. Together with HOLD that makes one cell in 0.3 s. */
const SPEED = 7.2
/** Objects are smaller in the drum than on the road. The mayor does not quite fit. */
const inDrum = (load: Load): number => (load === 'baskan' ? 0.86 : 0.68)
/** A finger that trembles on the middle of a cell must not print and flatten it all the time. */
const SLACK = 0.16

export interface Place { x: number; y: number; rot: number; scale: number }
export interface Plug {
  load: Load; slot: number; art: Sprite
  /** Where it comes flying from, and how far it has got, 0 … 1. */
  from: Place; fly: number
  /** Seconds since it began to slap, or −1. */
  slap: number; cell: number
  /** A finger is pulling it out. */
  held: boolean
  /** Its touch handler. Off while it slaps, so that a finger on the drum finds the machine. */
  grip?: Control
}
/** What happens to the road is up to the scene. */
export interface RollerEvents {
  /** May this cell be entered? `false` is the brake. */
  mayPrint(cell: number): boolean
  printed(cell: number, load: Load | null): void
  flattened(cell: number): void
  braked(cell: number): void
  /** Everything up to `max` is printed and the machine has arrived there. */
  arrived(): void
}
const mod = (a: number, n: number) => ((a % n) + n) % n
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/**
 * The steamroller. `pos` is how many cells of the current stretch it has passed, `want` where the finger wants it.
 * In the middle of each cell it stops for a moment and the lowest slot prints.
 */
export class Roller {
  /** Street cell where the current stretch begins. */
  origin = 3
  pos = 0; want = 0
  /** Cells printed so far. */
  done = 0
  max = 6
  /** The scene moves the machine itself. */
  parked = true
  /** Cells per second of the runaway, when the street runs along below. 0: the finger drives. */
  cruise = 0
  slots: (Plug | null)[] = [null, null, null]
  /** Slot that prints cell 0. Any integer. */
  offset = 0
  lift = 0; tilt = 0
  /** Show the dome in this slot: nothing belongs here. */
  domeSlot: number | null = null
  events: RollerEvents = { mayPrint: () => true, printed() {}, flattened() {}, braked() {}, arrived() {} }
  /** A new object hangs in the drum and needs its touch handlers. */
  onPlug: (p: Plug) => void = () => {}
  readonly root: Sprite; readonly lever: Sprite
  private body: Sprite; private drum: Sprite; private dome: Sprite
  private turn = 0
  private hold = 0
  private puff = 0
  private moving = 0
  private reported = false

  constructor(private g: Game, private street: Street, layer: Sprite, private objects: Sprite) {
    this.root = g.add('', { parent: layer })
    this.body = g.add('', { parent: this.root })
    this.drum = g.add(drumArt(3), { parent: this.root })
    g.add(frameArt(), { parent: this.root })
    this.lever = g.add(leverArt(), { parent: this.root, x: 24, y: -146 })
    g.add(yokeArt(), { parent: this.root })
    this.dome = g.add(`<g class="shine">${domeArt()}</g>`, { parent: objects, inert: true }).idle('pulse', 0.7, 1.3)
    g.onLayout(() => { const e = geo(g).engine; this.body.draw(bodyArt(e)); this.root.setHit([-130 - e, -140, 270 + e, 268]) })
  }

  // ------------------------------------------------------------------ the drum

  get count(): number { return this.slots.length }
  /** Which slot prints cell `c` of this stretch. */
  slotFor(c: number): number { return mod(c + this.offset, this.count) }
  loadAt(slot: number): Load | null { return this.slots[slot]?.load ?? null }
  get loads(): (Load | null)[] { return this.slots.map(p => p?.load ?? null) }
  /** A drum with `n` empty slots. */
  rebuild(n: number): void {
    for (const p of this.slots) p?.art.remove()
    this.slots = Array.from({ length: n }, () => null)
    this.offset = this.turn = 0; this.domeSlot = null
    this.drum.draw(drumArt(n))
  }
  /** Click the drum round so that slot `offset` prints the first cell. */
  align(offset: number): void {
    const n = this.count, near = offset + n * Math.round((this.turn - offset) / n)
    if (mod(this.offset, n) === mod(offset, n)) return
    this.offset = near
    this.g.sfx('click', { pitch: 0.7 }); this.g.sfx('creak', { vol: 0.6 })
    void this.g.tween(this as unknown as { turn: number }, { turn: near }, { d: 0.22, ease: 'back' })
    this.hold = Math.max(this.hold, 0.16)
  }
  /** The drum turns from slot to slot and rests over the middle of each cell. */
  private angle(slot: number): number {
    const k = Math.floor(this.pos), f = (this.pos - k) * 2 - 1, turned = k + 0.5 + 0.5 * Math.sign(f) * Math.abs(f) ** 1.7
    return ((slot - this.turn + 0.5 - turned) * 360) / this.count
  }
  /** A point of the machine on the stage, with every jolt. */
  point(dx: number, dy: number): Pt {
    const a = (this.tilt * Math.PI) / 180, ry = dy - 120
    return { x: this.x + dx * Math.cos(a) - ry * Math.sin(a), y: geo(this.g).hub + 120 + dx * Math.sin(a) + ry * Math.cos(a) - this.lift }
  }
  get x(): number { return this.street.x(this.origin + this.pos) }
  slotPoint(slot: number): Pt & { rot: number } {
    const a = this.angle(slot), r = (a * Math.PI) / 180, p = this.point(Math.sin(r) * SLOT_R, Math.cos(r) * SLOT_R)
    return { ...p, rot: 180 - a }
  }
  /** Put an object into a slot. It flies there from `from`. */
  plug(slot: number, load: Load, from: Place): Plug {
    const p: Plug = { load, slot, art: this.g.add(objectArt(load), { parent: this.objects, ...from, hit: 81 }), from, fly: 0, slap: -1, cell: 0, held: false }
    this.slots[slot] = p
    void this.g.tween(p, { fly: 1 }, { d: 0.24, ease: 'out' }).then(() => {
      if (this.slots[slot] !== p) return
      void p.art.squash(0.3); this.g.sfx('snap', { pitch: 0.8 }); this.jolt(4)
    })
    if (load === 'baskan') p.art.idle('sway', 7, 0.45) // he struggles
    this.onPlug(p)
    this.place(p)
    return p
  }
  /** Take an object out. The caller decides where it goes. */
  unplug(slot: number): Plug | null { const p = this.slots[slot]; this.slots[slot] = null; return p }

  // ------------------------------------------------------------------ driving

  /** Start a stretch `behind` cells before its first cell; the scene then drives it there. */
  begin(origin: number, behind = 0): void {
    this.origin = origin; this.pos = this.want = -behind; this.done = 0; this.hold = 0; this.reported = false
  }
  /** Roll to a place without printing, along with the street. */
  async driveTo(pos: number, d: number): Promise<void> {
    this.want = pos
    await this.g.tween(this as Roller, { pos }, { d, ease: 'inOut' })
  }
  /** The finger asks for a place. Beyond both ends the machine only strains. */
  pull(want: number): void { if (!this.parked) this.want = Math.max(-0.16, Math.min(this.max, want)) }
  /** The finger has let go: roll on to the cell edge it was heading for. */
  settle(): void {
    if (this.parked) return
    this.want = Math.max(0, Math.min(this.max, Math.abs(this.want - this.pos) < 0.5 ? this.done : Math.round(this.want)))
  }
  step(): void { if (!this.parked) this.want = Math.min(this.max, Math.max(this.done, Math.round(this.want)) + 1) }
  get rolling(): boolean { return this.moving > 0 }
  get atRest(): boolean { return this.hold <= 0 && Math.abs(this.want - this.pos) < 0.01 }
  /** The springs shoot the machine back to cell `to`. The drum flattens whatever it rolls over. */
  async fling(to: number, d: number): Promise<void> {
    this.parked = true; this.hold = 0
    await this.g.tween(this as Roller, { pos: to }, { d, ease: 'out', onUpdate: () => { while (this.done > to && this.pos < this.done - 0.5) this.events.flattened(--this.done) } })
    while (this.done > to) this.events.flattened(--this.done)
    this.want = to; this.reported = false
  }

  /** The last metres of the runaway: everything comes to rest with the machine on `to`. */
  async coast(to: number, d: number): Promise<void> {
    const ahead = this.street.scroll - this.pos
    await this.g.tween(this as Roller, { pos: to }, { d, ease: 'out', onUpdate: () => { this.street.scroll = this.pos + ahead; while (this.done < to && this.pos >= this.done + 0.5) this.print() } })
  }

  /** Called on every frame, after the finger and before the street is drawn. */
  drive(dt: number): void {
    this.moving = Math.max(0, this.moving - dt)
    const before = this.pos
    if (this.cruise) {
      this.pos += this.cruise * dt; this.street.scroll += this.cruise * dt
      while (this.pos >= this.done + 0.5) this.print()
    } else if (!this.parked) {
      if (this.hold > 0) this.hold -= dt
      else this.follow(dt)
      if (!this.reported && this.done === this.max && this.pos > this.max - 0.03) { this.reported = true; this.events.arrived() }
    }
    if (Math.abs(this.pos - before) > 0.002) this.chug(dt)
  }
  private follow(dt: number): void {
    const gap = this.want - this.pos; if (Math.abs(gap) < 0.0005) { this.pos = this.want; return }
    const v = Math.max(-SPEED * 1.4, Math.min(SPEED, gap * 20)), next = Math.abs(v * dt) > Math.abs(gap) ? this.want : this.pos + v * dt
    if (v > 0 && this.pos <= this.done + 0.14 && next > this.done + 0.14 && this.done < this.max && !this.events.mayPrint(this.done)) {
      this.want = this.done
      this.events.braked(this.done)
      return
    }
    if (next >= this.done + 0.5 && this.done < this.max) { this.pos = this.done + 0.5; this.hold = HOLD; this.print(); return }
    this.pos = next
    while (this.done > 0 && this.pos < this.done - 0.5 - SLACK) this.events.flattened(--this.done)
  }
  /** The lowest slot prints the cell below. */
  private print(): void {
    const cell = this.done++, p = this.slots[this.slotFor(cell)], load = p?.load ?? null
    if (p) { p.slap = 0; p.cell = this.origin + cell; p.fly = 1; this.grip(p, false) }
    this.g.after(DOWN, () => {
      this.events.printed(cell, load)
      this.jolt(LURCH[load ?? 'hop'], !load)
    })
  }
  /** Thrown up and dropped. A hop is a real leap. */
  jolt(height: number, leap = false): void {
    void this.g.tween(this as Roller, { lift: height, tilt: height * (leap ? -0.28 : -0.1) }, { d: leap ? 0.11 : 0.05 })
      .then(() => this.g.tween(this as Roller, { lift: 0, tilt: 0 }, { d: leap ? 0.26 : 0.2, ease: 'bounce' }))
  }
  /** Rocking on the spot: it does not want to. */
  rock(deg = 4): void {
    void this.g.tween(this as Roller, { tilt: -deg }, { d: 0.07 }).then(() => this.g.tween(this as Roller, { tilt: 0 }, { d: 0.6, ease: 'elastic' }))
  }
  steam(n = 5, power = 120): void {
    const p = this.point(122, -196)
    this.g.burst(p.x, p.y, { n, shape: 'dot', colors: ['#FFFFFF', '#F1F6FA', '#E3ECF3'], power, gravity: -160, life: 0.9, size: 16, angle: -70, spread: 50 })
  }
  private chug(dt: number): void {
    this.moving = 0.12
    if ((this.puff -= dt) > 0) return
    this.puff = 0.27
    this.g.sfx('tuf', { vol: 0.35, pitch: 0.9 + (this.done % 2) * 0.12 }); this.steam(2, 90)
  }

  // ------------------------------------------------------------------ drawing

  /** Put everything where it belongs. Called on every frame, after the street. */
  draw(dt: number): void {
    this.root.at(this.x, geo(this.g).hub - this.lift)
    // Tilting happens around the point on the road, not around the hub.
    const c = this.point(0, 0); this.root.at(c.x, c.y); this.root.rot = this.tilt
    this.drum.rot = -this.angle(0)
    for (const p of this.slots) if (p) { if (p.slap >= 0) { p.slap += dt; if (p.slap > DOWN + LIE + UP) { p.slap = -1; this.grip(p, true) } } this.place(p) }
    const d = this.domeSlot
    this.dome.visible = d !== null && !this.slots[d]
    if (d !== null) { const s = this.slotPoint(d); this.dome.at(s.x, s.y); this.dome.scale = 0.86 }
  }
  private grip(p: Plug, on: boolean): void { p.art.touchable = on; if (p.grip) p.grip.enabled = on }
  private place(p: Plug): void {
    if (p.held) return
    const s = this.slotPoint(p.slot), a = p.art, small = inDrum(p.load)
    if (p.slap >= 0) {
      const t = p.slap < DOWN ? p.slap / DOWN : p.slap < DOWN + LIE ? 1 : 1 - (p.slap - DOWN - LIE) / UP, k = Math.max(0, Math.min(1, t))
      const on = this.street.middle(p.cell), full = geo(this.g).print
      // It swings round the drum's rim like the page of a book: upside down in the slot, upright on the road.
      a.at(lerp(s.x, on.x, k), lerp(s.y, on.y, k)); a.rot = (s.rot - 180) * (1 - k); a.sx = lerp(small, full, k); a.sy = lerp(-small, full, k)
      return
    }
    if (p.fly < 1) {
      const t = p.fly, turn = ((s.rot - p.from.rot + 540) % 360) - 180
      a.at(lerp(p.from.x, s.x, t), lerp(p.from.y, s.y, t) - Math.sin(t * Math.PI) * 50); a.rot = p.from.rot + turn * t; a.scale = lerp(p.from.scale, small, t)
      return
    }
    a.at(s.x, s.y); a.rot = s.rot; a.scale = small
  }
}
