import { C, cut, type Game, type Pt, type Sprite } from '../../kit'
import { geo } from './layout'
import { boardArt, sluiceArt, springArt } from './machine-art'
import { P } from './palette'
import { catArt, duduArt, type DuduPose } from './people'
import type { Roller } from './roller'
import { cordArt, knotArt, ribbonBow, ribbonHalf, ribbonPost } from './scenery'
import type { Street } from './street'

/** The barrier at the right end, with two springs that throw the machine back. */
export class Barrier {
  readonly root: Sprite
  private springs: Sprite[]; private board: Sprite
  /** Street cell where the stretch in front of it ends. */
  cell = 9
  private up = 0
  private shut = false
  private kick = 0
  constructor(private g: Game, private street: Street, private roller: Roller, layer: Sprite) {
    this.root = g.add('', { parent: layer, hitRect: [-64, -88, 118, 112] })
    this.springs = [-46, -18].map(y => g.add(springArt(), { parent: this.root, y }))
    this.board = g.add(boardArt(), { parent: this.root })
  }
  update(): void {
    const q = geo(this.g), x = this.street.x(this.cell) + q.board, room = x - this.roller.x - 92
    this.root.at(x, q.top + 12 - this.up * 900)
    // The springs reach to the left until the drum leans on them.
    const len = Math.min(1, Math.max(0.3, room / 55)) + this.kick
    for (const s of this.springs) { s.x = -55 * len; s.sx = len }
  }
  boing(strong = false): void {
    this.g.sfx(strong ? 'yaylar' : 'boing', { pitch: strong ? 1 : 1.25 })
    this.kick = strong ? 1.3 : 0.45
    void this.g.tween(this as unknown as { kick: number }, { kick: 0 }, { d: strong ? 1.1 : 0.7, ease: 'elastic' })
    void this.board.wobble(strong ? 16 : 9)
  }
  open(): void { if (!this.shut) return; this.shut = this.root.touchable = false; this.g.sfx('whoosh', { pitch: 1.2 }); void this.g.tween(this as unknown as { up: number }, { up: 1 }, { d: 0.4, ease: 'inBack' }) }
  /** A new one drops in at the end of the next stretch. */
  async close(cell: number): Promise<void> {
    this.cell = cell; this.up = 1; this.shut = this.root.touchable = true
    await this.g.tween(this as unknown as { up: number }, { up: 0 }, { d: 0.55, ease: 'bounce' })
    this.boing()
  }
  hide(): void { this.up = 1; this.root.touchable = false }
}

/** The sluice between the painted road and the wet cement. */
export class Sluice {
  private art: Sprite
  cell = 3
  private up = 0
  constructor(private g: Game, private street: Street, layer: Sprite) {
    this.art = g.add('', { parent: layer, inert: true })
    g.onLayout(() => { const q = geo(g); this.art.draw(sluiceArt(q.bottom - q.top)) })
  }
  update(): void { this.art.at(this.street.x(this.cell), geo(this.g).mid - this.up * 900) }
  /** 1 = gone, a little = the paint peeps through. */
  lift(up: number, d = 0.3): void { void this.g.tween(this as unknown as { up: number }, { up }, { d, ease: up > 0.5 ? 'inBack' : 'back' }) }
  put(cell: number): void { this.cell = cell; this.up = 0 }
  hide(): void { this.up = 1 }
}

/** Dudu Hanım on her seat. */
export class Dudu {
  readonly art: Sprite
  private pose: DuduPose = {}
  private turn = 0
  constructor(private g: Game, private roller: Roller, layer: Sprite) {
    this.art = g.add(duduArt(), { parent: layer, hitRect: [-55, -105, 110, 110] }).idle('breathe', 0.8, 2.8)
  }
  update(): void { const p = this.roller.point(-34, -146); this.art.at(p.x, p.y); this.art.rot = this.roller.tilt }
  /** Her usual pose from now on. */
  usually(pose: DuduPose): void { this.pose = pose; this.turn++; this.art.draw(duduArt(pose)) }
  /** Something else for a moment. */
  show(pose: DuduPose, sec = 1.2): void {
    const mine = ++this.turn
    this.art.draw(duduArt({ ...this.pose, ...pose }))
    this.g.after(sec, () => { if (mine === this.turn) this.art.draw(duduArt(this.pose)) })
  }
}

/** The cat's size when she rides along. */
const ON_ENGINE = 0.72
/** Kedi Hanım: asleep on the road, on the folding arm, or on the engine. */
export class Cat {
  readonly art: Sprite
  private arm: Sprite
  private where: 'road' | 'arm' | 'engine' = 'road'
  /** How far the arm has swung her, 0 = road … 1 = engine, and whether it is swinging her up. */
  private t = 0; private up = false
  /** Where she is put down next. Until then she rides along. */
  private next: number | null = null
  /** `cell`: street cell she sleeps on. */
  constructor(private g: Game, private street: Street, private roller: Roller, layer: Sprite, private cell: number, private kerb = false) {
    this.arm = g.add('', { parent: layer, inert: true })
    this.art = g.add(catArt(), { parent: layer }).idle('breathe', 1.4, 3.4)
    g.onLayout(() => this.size())
  }
  /** As big as she is drawn, and always easy to touch. */
  private size(): void {
    this.small = geo(this.g).print < 1 ? 0.86 : 1
    const k = this.where === 'road' ? this.small : ON_ENGINE, w = 112 / k, h = 106 / k
    this.art.setHit([-w / 2 + 2, -h + 16 / k, w, h])
  }
  private small = 1
  /** In the way, also when she is just being put there. */
  get onRoad(): boolean { return !this.riding && !this.kerb }
  /** On the engine or on her way there. */
  get riding(): boolean { return this.where === 'engine' || (this.where === 'arm' && this.up) }
  get at(): number { return this.cell }
  private road(): Pt { const q = geo(this.g); return { x: this.street.x(this.cell + 0.5), y: this.kerb ? q.top - 6 : q.mid + 26 * q.print } }
  private seat(): Pt { return this.roller.point(-118 - geo(this.g).engine / 2 + (this.g.portrait ? 26 : 0), -70) }
  /** The machine's folding arm puts her on the engine. She sleeps on. */
  lift(): void { if (!this.riding) this.swing(true) }
  /** She comes along to this cell of the next road. */
  ride(cell: number): void { this.next = cell }
  /** And there the arm puts her down. She still sleeps. */
  putDown(): void {
    if (this.next === null) return
    this.cell = this.next; this.next = null
    this.swing(false)
  }
  private swing(up: boolean): void {
    this.where = 'arm'; this.up = up; this.size()
    this.g.sfx('zip', { pitch: up ? 0.8 : 0.65 }); this.g.sfx('creak', { vol: 0.5, pitch: 1.5 })
    this.art.draw(catArt(true)); void this.art.squash(0.3)
    void this.g.tween(this as unknown as { t: number }, { t: up ? 1 : 0 }, { d: 0.62, ease: 'inOut' }).then(() => {
      if (this.where !== 'arm' || this.up !== up) return
      this.where = up ? 'engine' : 'road'; this.size()
      this.arm.draw(''); if (!up) { this.art.draw(catArt()); this.art.rot = 0 }
      void this.art.squash(0.35); this.g.sfx('squish', { pitch: 1.3, vol: 0.5 })
    })
  }
  /** The machine drives on without her, unless she is to come along: she is put down on the kerb. */
  leave(): void {
    if (this.where === 'road' || this.next !== null) return
    this.where = 'road'; this.t = 0; this.kerb = true; this.cell = this.street.scroll + this.art.x / geo(this.g).cell - 0.5
    this.arm.draw(''); this.art.draw(catArt()); this.art.rot = 0; this.size()
  }
  update(): void {
    const a = this.road(), k = this.small
    if (this.where === 'road') { this.art.at(a.x, a.y); this.art.scale = k; if (a.x < this.g.view.x - 80) this.remove(); return }
    const b = this.seat(), t = this.where === 'engine' ? 1 : this.t
    this.art.at(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * 190); this.art.scale = k + (ON_ENGINE - k) * t
    this.art.rot = this.where === 'engine' ? this.roller.tilt : Math.sin(t * Math.PI * 2) * 9
    if (this.where === 'arm') this.drawArm()
  }
  private drawArm(): void {
    const from = this.roller.point(96, -96), to = { x: this.art.x, y: this.art.y + 2 }, n = 7, dx = to.x - from.x, dy = to.y - from.y, l = Math.hypot(dx, dy) || 1, w = Math.min(26, 2600 / l)
    const at = (i: number, s: number) => `${(from.x + (dx * i) / n - (dy / l) * w * s).toFixed(1)} ${(from.y + (dy * i) / n + (dx / l) * w * s).toFixed(1)}`
    let a = '', b = ''
    for (let i = 0; i <= n; i++) { a += `${i ? 'L' : 'M'}${at(i, i % 2 ? 1 : -1)}`; b += `${i ? 'L' : 'M'}${at(i, i % 2 ? -1 : 1)}` }
    this.arm.draw(cut.stroke(a, P.visShade, 8, { sh: 3 }) + cut.stroke(b, P.visLight, 8, { sh: 0 }))
  }
  remove(): void { this.art.remove(); this.arm.remove() }
}

/** An orange glow around the slot that wants something and around the cell it will print. */
export class Glow {
  private ring: Sprite; private frame: Sprite
  private slot: number | null = null; private cell = 0
  private left = 0
  constructor(g: Game, private street: Street, private roller: Roller, above: Sprite) {
    this.ring = g.add(`<circle r="46" fill="none" stroke="${C.marigold}" stroke-width="9"/><circle r="46" fill="${C.marigold}" opacity=".22"/>`, { parent: above, inert: true, alpha: 0 }).idle('pulse', 1.4, 0.9)
    this.frame = g.add('', { layer: 'back', inert: true, alpha: 0 })
    g.onLayout(() => { const q = geo(g), w = q.cell - 6, h = q.bottom - q.top - 12; this.frame.draw(`<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="14" fill="${C.marigold}" fill-opacity=".25" stroke="${C.marigold}" stroke-width="7"/>`) })
  }
  /** `slot` null: only the cell. */
  show(slot: number | null, cell: number, sec = 3): void { this.slot = slot; this.cell = cell; this.left = sec }
  off(): void { this.left = Math.min(this.left, 0.1) }
  update(dt: number): void {
    this.left = Math.max(0, this.left - dt)
    const a = Math.min(1, this.left * 4), m = this.street.middle(this.cell)
    this.frame.at(m.x, m.y); this.frame.alpha = a * (0.65 + 0.35 * Math.sin(this.left * 7))
    if (this.slot !== null && this.slot < this.roller.count) { const p = this.roller.slotPoint(this.slot); this.ring.at(p.x, p.y) }
    this.ring.alpha = this.slot === null ? 0 : a
  }
}

/** Where the rope comes out of its lamp, measured from the arm; from the end of the cord to the middle of the knot. */
const LAMP = 20, KNOT = 22
/** So far it has to be pulled, and so far it comes at all. */
const PULL = 70, REACH = 92
/** How it swings: about once a second, and soon still again. */
const SWING = 55, CALM = 2.6

/** The plain rope on the lamp post. Pulled down far enough it fetches the mayor. */
export class Rope {
  /** Only what can be touched: knot and cord. What is seen hangs on the lamp and goes along with the street. */
  readonly handle: Sprite
  private root: Sprite; private cord: Sprite; private knot: Sprite
  private out = 0
  private done = false
  private gone = false
  private length = -1
  private angle = 0; private speed = 0
  /** Where the lamp was a moment ago, and how fast it went. */
  private before = NaN; private pace = 0
  /** `cell`: the street's first cell on the stage when the lamp stands in its place. */
  constructor(private g: Game, private street: Street, layer: Sprite, private cell: number, onPull: () => void, private touched: () => void) {
    this.root = g.add('', { parent: layer, inert: true })
    this.cord = g.add('', { parent: this.root }); this.knot = g.add(knotArt(), { parent: this.root })
    this.handle = g.add('', { parent: layer, hitRect: [-58, -138, 116, 186] })
    const ctl = g.drag(this.handle, {
      lift: 1, quiet: true, limit: p => { const h = this.home(); return { x: h.x + Math.max(-14, Math.min(14, (p.x - h.x) * 0.15)), y: Math.max(h.y, Math.min(h.y + REACH, p.y)) } },
      onGrab: () => { this.touched(); g.sfx('creak', { vol: 0.6, pitch: 1.3 }) },
      onMove: () => { if (!this.done && this.handle.y > this.home().y + PULL) { this.done = true; g.sfx('korna'); g.input.release(); ctl.enabled = false; onPull() } },
      onEnd: () => { if (!this.done) { g.sfx('toot', { pitch: 1.6, vol: 0.35 }); this.sway(1.3) } },
    })
    g.onLayout(() => { const h = this.home(); ctl.home = h; this.handle.stop().at(h.x, h.y); this.before = NaN })
    void this.roll(1, 0.9, 'bounce'); this.sway(0.6)
  }
  private home(): Pt { return geo(this.g).rope }
  private roll(out: number, d: number, ease: 'bounce' | 'out'): Promise<void> { return this.g.tween(this as unknown as { out: number }, { out }, { d, ease }) }
  /** It swings to and fro and comes to rest. */
  sway(strength = 1): void { this.speed += 110 * strength }
  get held(): boolean { return this.handle.held }
  /** The street is about to move on: the rope is rolled up here and comes along on the next lamp. */
  async ride(cell: number): Promise<void> {
    await this.roll(0, 0.26, 'out')
    if (this.gone) return
    this.cell = cell; this.out = 1; this.before = NaN
  }
  update(dt: number): void {
    const q = geo(this.g), r = q.rope, top = r.from + LAMP, h = this.handle, x = r.x + (this.cell - this.street.scroll) * q.cell
    // It trails behind when the lamp moves off and swings on when the lamp stops.
    if (dt > 0) {
      const pace = Number.isNaN(this.before) ? this.pace : (x - this.before) / dt
      this.speed += (pace - this.pace) * 0.055; this.pace = pace; this.before = x
      this.speed -= (this.angle * SWING + this.speed * (h.held ? 14 : CALM)) * dt; this.angle += this.speed * dt
    }
    this.root.at(x, top); this.root.visible = this.out > 0.03
    this.root.rot = this.angle - (Math.atan2(h.x - r.x, h.y - top) * 180) / Math.PI
    const there = !this.gone && this.out > 0.5 && Math.abs(x - r.x) < 4
    if (h.touchable !== there) h.touchable = there
    const length = (h.y - top) * this.out
    if (Math.abs(length - this.length) < 0.2) return
    this.length = length; this.knot.y = length; this.cord.draw(cordArt(Math.max(0, length - KNOT)))
  }
  /** Rolled up for good. */
  async away(): Promise<void> {
    this.gone = true
    await this.roll(0, 0.4, 'out')
    this.handle.remove(); this.root.remove()
  }
}

/** The ribbon across the end of the road. Somebody has to cut it. */
export class Ribbon {
  private root: Sprite; private halves: Sprite[]; private bow: Sprite; private posts: Sprite[]
  private isCut = false
  /** `cell`: the street cell it stands on. */
  constructor(private g: Game, street: Street, layer: Sprite, cell: number) {
    const add = (art = '') => g.add(art, { parent: this.root, inert: true })
    this.root = g.add('', { parent: layer, inert: true })
    this.halves = [add(), add()]; this.posts = [add(ribbonPost()), add(ribbonPost())]; this.bow = add(ribbonBow()).idle('sway', 2, 1.6)
    g.onLayout(() => {
      const q = geo(g), h = q.front - q.top + 14
      this.halves[0].draw(ribbonHalf(h, 1)).y = q.top - 7; this.halves[1].draw(ribbonHalf(h, -1)).y = q.front + 7
      this.posts[0].y = q.top - 4; this.posts[1].y = q.front + 12; const b = this.bowAt(); this.bow.stop().at(b.x, b.y)
    })
    g.tick(() => { const q = geo(g); this.root.x = street.x(cell) + q.ribbon - Math.floor(q.ribbon / q.cell) * q.cell })
  }
  /** In the middle of the road, and below it once it has fallen. */
  private bowAt(): Pt { const q = geo(this.g); return this.isCut ? { x: 30, y: q.front + 30 } : { x: 0, y: q.mid } }
  /** ŞAK! Both halves snap back to their posts, the bow falls. */
  cut(): void {
    this.isCut = true
    const b = this.bowAt()
    this.halves.forEach((s, i) => void s.to({ sy: 0.45, rot: 16 + i * 4 }, { d: 0.5, ease: 'elastic' }))
    void this.bow.leap(b.x, b.y, { d: 0.5, height: 90 })
  }
}
