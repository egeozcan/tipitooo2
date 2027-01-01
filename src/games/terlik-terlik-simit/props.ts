import { C, cut, type Game, type Pt, type Sprite } from '../../kit'
import { geo } from './layout'
import { boardArt, sluiceArt, springArt } from './machine-art'
import { P } from './palette'
import { catArt, duduArt, type DuduPose } from './people'
import type { Roller } from './roller'
import { ribbonBow, ribbonHalf, ribbonPost } from './scenery'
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
  private t = 0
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
  get onRoad(): boolean { return this.where === 'road' && !this.kerb }
  get at(): number { return this.cell }
  private road(): Pt { const q = geo(this.g); return { x: this.street.x(this.cell + 0.5), y: this.kerb ? q.top - 6 : q.mid + 26 * q.print } }
  private seat(): Pt { return this.roller.point(-118 - geo(this.g).engine / 2, -70) }
  /** The machine's folding arm puts her on the engine. She sleeps on. */
  lift(): void {
    if (this.where !== 'road') return
    this.where = 'arm'; this.t = 0; this.size()
    this.g.sfx('zip', { pitch: 0.8 }); this.g.sfx('creak', { vol: 0.5, pitch: 1.5 })
    this.art.draw(catArt(true)); void this.art.squash(0.3)
    void this.g.tween(this as unknown as { t: number }, { t: 1 }, { d: 0.62, ease: 'inOut' }).then(() => { if (this.where !== 'arm') return; this.where = 'engine'; this.arm.draw(''); void this.art.squash(0.35); this.g.sfx('squish', { pitch: 1.3, vol: 0.5 }) })
  }
  /** The machine drives on without her: she is put down on the kerb. */
  leave(): void {
    if (this.where === 'road') return
    this.where = 'road'; this.kerb = true; this.cell = this.street.scroll + this.art.x / geo(this.g).cell - 0.5
    this.arm.draw(''); this.art.draw(catArt()); this.art.rot = 0; this.size()
  }
  update(): void {
    const a = this.road(), k = this.small
    if (this.where === 'road') { this.art.at(a.x, a.y); this.art.scale = k; if (a.x < this.g.view.x - 200) this.remove(); return }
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

/** The plain rope on the lamp post. Pulled down far enough it fetches the mayor. */
export class Rope {
  readonly handle: Sprite
  private line: Sprite
  private out = 0
  private done = false
  constructor(private g: Game, layer: Sprite, onPull: () => void, private touched: () => void) {
    this.line = g.add('', { parent: layer, inert: true })
    this.handle = g.add(cut.rect(-11, -30, 22, 15, 6, '#C9A06A', { sh: 3 }) + cut.path('M-15 -18H15L19 22C10 30 -10 30 -19 22Z', '#D8B483', { sh: 4 }) + `<path d="M-9 -4V20M0 -4V22M9 -4V20" stroke="#B98F58" stroke-width="4" stroke-linecap="round"/>`, { parent: layer, hitRect: [-60, -65, 120, 130] })
    const ctl = g.drag(this.handle, {
      lift: 1, quiet: true, limit: p => { const h = this.home(); return { x: h.x + Math.max(-14, Math.min(14, (p.x - h.x) * 0.15)), y: Math.max(h.y, Math.min(h.y + 92, p.y)) } },
      onGrab: () => { this.touched(); g.sfx('creak', { vol: 0.6, pitch: 1.3 }) },
      onMove: () => { if (!this.done && this.handle.y > this.home().y + 70) { this.done = true; g.sfx('korna'); g.input.release(); ctl.enabled = false; onPull() } },
      onEnd: () => { if (!this.done) { g.sfx('toot', { pitch: 1.6, vol: 0.35 }); void this.handle.wobble(18) } },
    })
    g.onLayout(() => { const h = this.home(); ctl.home = h; this.handle.stop().at(h.x, h.y) })
    void g.tween(this as unknown as { out: number }, { out: 1 }, { d: 0.9, ease: 'bounce' })
  }
  private home(): Pt { return geo(this.g).rope }
  update(): void {
    const r = geo(this.g).rope, y = r.from + (this.handle.y - 24 - r.from) * this.out
    this.handle.visible = this.out > 0.6
    this.line.draw(`<path d="M${r.x} ${r.from}Q${(r.x + this.handle.x) / 2} ${(r.from + y) / 2} ${this.handle.x} ${y}" fill="none" stroke="#C9A06A" stroke-width="7" stroke-linecap="round"/>`)
  }
  /** Rolled up again. */
  async away(): Promise<void> {
    this.handle.touchable = false
    await this.g.tween(this as unknown as { out: number }, { out: 0 }, { d: 0.4 })
    this.handle.remove(); this.line.remove()
  }
}

/** The ribbon across the end of the road. Somebody has to cut it. */
export class Ribbon {
  private root: Sprite; private halves: Sprite[]; private bow: Sprite; private posts: Sprite[]
  /** `cell`: the street cell it stands on. */
  constructor(private g: Game, street: Street, layer: Sprite, cell: number) {
    const add = (art = '') => g.add(art, { parent: this.root, inert: true })
    this.root = g.add('', { parent: layer, inert: true })
    this.halves = [add(), add()]; this.posts = [add(ribbonPost()), add(ribbonPost())]; this.bow = add(ribbonBow()).idle('sway', 2, 1.6)
    g.onLayout(() => {
      const q = geo(g), h = q.front - q.top + 14
      this.halves[0].draw(ribbonHalf(h, 1)).y = q.top - 7; this.halves[1].draw(ribbonHalf(h, -1)).y = q.front + 7
      this.posts[0].y = q.top - 4; this.posts[1].y = q.front + 12; this.bow.stop().y = q.mid
    })
    g.tick(() => { const q = geo(g); this.root.x = street.x(cell) + q.ribbon - Math.floor(q.ribbon / q.cell) * q.cell })
  }
  /** ŞAK! Both halves snap back to their posts, the bow falls. */
  cut(): void {
    const { g } = this, q = geo(g)
    this.halves.forEach((s, i) => void s.to({ sy: 0.45, rot: 16 + i * 4 }, { d: 0.5, ease: 'elastic' }))
    void this.bow.leap(30, q.front + 30, { d: 0.5, height: 90 })
  }
}
