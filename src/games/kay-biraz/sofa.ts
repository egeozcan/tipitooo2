import { C, cut, el, type Game, type Pt, type Sprite } from '../../kit'
import { cushion, fixedArm, lamp, LACE_DARK, numeral, pouf, pullArm, laceFlower, RUG, sofaSize } from './art'
import { LAMP_W, POUF_W, type Lay } from './layout'
import type { Sound } from './sound'

/** What the house allows and wants to know. */
export interface ArmHost {
  /** Shortest and longest the sofa may be at this moment. */
  min(): number; max(): number
  /** Nobody may move the arm: somebody is in the air, or it is jammed. */
  stuck(): boolean
  /** Which way a mere tap goes. */
  tapStep(): 1 | -1
  touched(): void
  /** A tap on the arm; true when it means something else than a click. */
  tapped(): boolean
  clicked(dir: 1 | -1, tapped: boolean): void
  /** It would not go further in this direction. */
  refused(dir: 1 | -1): void
  /** Let go or held still at a new length. */
  rested(): void
}
/** The arm jumps when the finger has gone this far towards the next click. */
const EDGE = 0.65
interface Pull { x: number; anchor: number; startX: number; moved: number; still: number; tap: boolean; dead: boolean }

/** The accordion sofa with its arm, and the pouf and the lamp that the arm shoves along. */
export class Sofa {
  /** Cushions out. The drawing follows on a spring. */
  n = 1
  readonly people: SVGGElement
  readonly arm: Sprite; readonly pouf: Sprite; readonly lamp: Sprite
  /** On top of the arm and the pouf, for Dede. */
  readonly floor: SVGGElement
  private units: Sprite[] = []
  private fixed: Sprite
  private gUnits: SVGGElement
  /** Right edge of the last cushion as drawn, and its speed. */
  private x = 0; private v = 0
  private shown = 1
  private pull: Pull | null = null
  /** Clicks, out or in, that a quick finger had earned when it let go. */
  private owed = 0
  private lastClick = -1
  private announced = 1
  private jogging = 0; private jogDir = 1
  private ride = { pouf: 0, lamp: 0 }
  private riding = { pouf: false, lamp: false }
  private marks: Sprite[] = []
  /** Numerals that stand in the flowers. */
  private numbers: (number | null)[] = []

  constructor(private g: Game, private lay: Lay, private snd: Sound, private host: ArmHost) {
    const main = g.layers.main
    this.gUnits = el('g', {}, main); this.people = el('g', {}, main)
    const gArm = el('g', {}, main); this.floor = el('g', {}, main)
    this.fixed = g.add('', { parent: this.gUnits, inert: true })
    this.arm = g.add('', { parent: gArm, inert: true })
    this.lamp = g.add('', { parent: this.floor, inert: true })
    this.pouf = g.add('', { parent: this.floor, inert: true })
    this.pouf.x = lay.pouf + POUF_W / 2; this.lamp.x = lay.lamp + LAMP_W / 2
    this.x = lay.left + lay.P
    this.relay(lay)
    g.tick(dt => this.frame(dt))
  }

  /** New sizes or a turned screen. The number of cushions stays. */
  relay(l: Lay): void {
    const len = (this.x - this.lay.left) / this.lay.P, size = sofaSize(l)
    this.lay = l
    this.units.forEach(u => u.remove())
    this.clearMarks()
    // The first cushion lies on top, so that every fold overlaps the next panel.
    this.units = Array.from({ length: l.max }, (_, i) => this.g.add(cushion(size), { parent: this.gUnits, inert: true, back: true, x: l.left + i * l.P, y: l.feet }))
    this.numbers.forEach((n, i) => { if (n != null) this.number(i, n) })
    this.fixed.draw(fixedArm(l.left - l.armLeft0 + 4, l.arm.h - 16)).at(l.left + 2, l.feet).toFront()
    this.arm.draw(pullArm(l.arm.w, l.arm.h))
    this.pouf.draw(pouf(POUF_W, 60)); this.lamp.draw(lamp(l.portrait ? 200 : 188))
    this.x = l.left + len * l.P; this.v = 0
    this.pouf.x = 0; this.lamp.x = 0
    this.frame(0.001)
  }

  // ---------------------------------------------------------------- where things are

  /** Middle of cushion `i`. */
  cushionX(i: number): number { return this.lay.left + (i + 0.5) * this.lay.P }
  /** Middle of the arm at its present number of cushions, without the wobble. */
  get armX(): number { return this.lay.left + this.n * this.lay.P + this.lay.arm.w / 2 }
  get armTop(): Pt { return { x: this.arm.x + this.lay.arm.w / 2, y: this.lay.feet - this.lay.arm.h + 6 } }
  /** How far the arm is being tugged away from where it stands. */
  get strain(): number { return this.x - (this.lay.left + this.n * this.lay.P) }
  cushionAt(x: number): number { return Math.max(0, Math.min(this.n - 1, Math.floor((x - this.lay.left) / this.lay.P))) }
  unit(i: number): Sprite { return this.units[i] }

  // ---------------------------------------------------------------- the pull

  get held(): boolean { return !!this.pull && !this.pull.dead }
  /** Nobody is moving the arm. */
  get rest(): boolean { return !this.owed && (!this.pull || this.pull.dead || this.pull.still > 0.5) }
  /** `tap`: a touch that hardly moves counts as one click. */
  grab(p: Pt, tap: boolean): void {
    this.pull = { x: p.x, anchor: p.x, startX: p.x, moved: 0, still: 0, tap, dead: false }
    this.owed = 0
    this.host.touched()
  }
  drag(p: Pt): void {
    const h = this.pull
    if (!h) return
    if (Math.abs(p.x - h.x) > 1.5) h.still = 0
    h.x = p.x; h.moved = Math.max(h.moved, Math.abs(p.x - h.startX))
  }
  /** The finger is gone. A brisk yank ends before the ratchet has caught up, so the rest of it is still to come. */
  drop(): void {
    const h = this.pull
    this.pull = null
    if (!h || h.dead) return
    if (h.tap && h.moved < 20) this.tapped()
    else if (this.lean === null) {
      const d = h.x - h.anchor, over = Math.abs(d) - EDGE * this.lay.S
      if (over >= 0) this.owed = Math.sign(d) * (1 + Math.floor(over / this.lay.S))
    }
    if (!this.owed) this.settle()
  }
  private payOut(): void {
    if (!this.owed || this.g.clock.now - this.lastClick < 0.06) return
    const dir = this.owed > 0 ? 1 : -1
    this.owed = this.step(dir, false) && this.owed ? this.owed - dir : 0
    if (!this.owed) this.settle()
  }
  /** The arm gives way under a push without clicking, by this much finger travel. */
  lean: number | null = null
  /** The rest of this touch does nothing any more, and this length needs no announcing. */
  letGo(): void { if (this.pull) this.pull.dead = true; this.owed = 0; this.announced = this.n }
  private tapped(): void {
    if (this.host.tapped() || this.g.clock.now - this.lastClick < 0.15) return
    this.step(this.host.tapStep(), true)
  }
  private step(dir: 1 | -1, tapped: boolean): boolean {
    if (this.host.stuck()) { this.host.refused(dir); return false }
    const to = this.n + dir
    if (to < this.host.min() || to > this.host.max()) { this.host.refused(dir); return false }
    this.lastClick = this.g.clock.now
    this.set(to)
    this.snd.click(to)
    this.host.clicked(dir, tapped)
    return true
  }
  private set(n: number): void {
    if (n > this.n) {
      this.shown = Math.max(this.shown, n)
      void this.units[n - 1].wobble(2)
      this.flutter(n - 1)
    }
    this.n = n
  }
  /** Go to `n` cushions without being pulled. */
  shut(n = 1): void { this.set(n); this.letGo() }
  private settle(): void {
    if (this.n === this.announced) return
    this.announced = this.n
    this.host.rested()
  }
  /** Tug twice in a direction: "this way, please". */
  jog(dir: 1 | -1): void { if (this.jogging <= 0 && !this.held) { this.jogging = 0.75; this.jogDir = dir } }
  /** Shiver without going anywhere. */
  budge(): void { this.v += (this.g.rnd.chance(0.5) ? 1 : -1) * 260; void this.arm.wobble(4) }

  private frame(dt: number): void {
    const l = this.lay, h = this.pull, rest = l.left + this.n * l.P
    let tension = 0
    this.payOut()
    if (h && !h.dead && this.lean !== null) {
      h.anchor = h.x
      tension = this.lean * 0.45
    } else if (h && !h.dead) {
      const edge = EDGE * l.S, d = h.x - h.anchor, dir = d > 0 ? 1 : -1
      // The ratchet runs faster while it is more than a click behind the finger.
      if (Math.abs(d) >= edge && this.g.clock.now - this.lastClick >= (Math.abs(d) >= edge + l.S ? 0.05 : 0.09)) {
        const jammed = this.host.stuck()
        if (this.step(dir, false)) h.anchor += dir * l.S
        // At an end stop the anchor comes along, so that pulling back answers at once.
        else if (!jammed) h.anchor = h.x - dir * edge * 0.5
        else h.anchor = h.x - dir * edge * 0.94
      }
      const left = h.x - h.anchor
      tension = Math.sign(left) * Math.min(Math.abs(left), edge) * 0.38
      h.still += dt
      if (h.still > 0.5) this.settle()
    }
    if (this.jogging > 0) {
      this.jogging -= dt
      tension += this.jogDir * 27 * Math.sin((Math.max(0, this.jogging) / 0.75) * Math.PI * 2) ** 2
    }
    for (let i = 0; i < 3; i++) {
      const s = dt / 3
      this.v += ((rest + tension - this.x) * 950 - this.v * 25) * s
      this.x += this.v * s
    }
    this.x = Math.max(l.left + l.P * 0.5, this.x)
    if (this.shown > this.n && this.x <= rest + l.P * 0.04) this.shown = this.n
    this.draw(dt)
  }
  private draw(dt: number): void {
    const l = this.lay, len = (this.x - l.left) / l.P
    this.units.forEach((u, i) => {
      u.visible = i < this.shown && (i === 0 || len > i)
      if (!u.visible) return
      const w = i === this.shown - 1 ? len - i : 1
      if (u.sx !== w) u.sx = Math.max(0.03, w)
    })
    this.arm.at(this.x, l.feet)
    this.furniture(dt)
  }
  /** Pouf and lamp are pushed along the floor; when the floor ends, they climb onto the arm. */
  private furniture(dt: number): void {
    const l = this.lay, edge = this.x + l.arm.w + 4, room = l.W - (l.left + this.n * l.P + l.arm.w)
    const back = 520 * dt
    this.climb('pouf', room < POUF_W + LAMP_W + 4)
    this.climb('lamp', room < LAMP_W)
    const lampMax = l.W - LAMP_W / 2, poufFloor = Math.max(edge + POUF_W / 2, Math.max(l.pouf + POUF_W / 2, this.pouf.data.floor - back || 0))
    const poufOnFloor = Math.min(poufFloor, l.W - LAMP_W - POUF_W / 2)
    this.pouf.data.floor = poufOnFloor
    const block = this.riding.pouf ? edge : poufOnFloor + POUF_W / 2 + 4
    const lampFloor = Math.min(lampMax, Math.max(block + LAMP_W / 2, l.lamp + LAMP_W / 2, this.lamp.data.floor - back || 0))
    this.lamp.data.floor = lampFloor
    const top = l.feet - l.arm.h + 10, arc = (k: number) => Math.sin(k * Math.PI) * 60
    const p = this.ride.pouf, q = this.ride.lamp, armMid = this.x + l.arm.w / 2
    this.pouf.at(poufOnFloor + (armMid - (l.portrait ? 12 : 0) - poufOnFloor) * p, l.feet - 4 + (top - l.feet + 4) * p - arc(p))
    this.lamp.at(lampFloor + (this.x + l.arm.w - 14 - lampFloor) * q, l.feet - 2 + (top + 6 - l.feet + 2) * q - arc(q))
    const s = 1 - 0.16 * p
    if (this.pouf.scale !== s) this.pouf.scale = s
  }
  private climb(what: 'pouf' | 'lamp', up: boolean): void {
    if (this.riding[what] === up) return
    this.riding[what] = up
    void this.g.tween(this.ride, { [what]: up ? 1 : 0 }, { d: 0.32, ease: 'inOut' }).then(() => void this[what].squash(0.16))
    this.g.sfx('boing', { pitch: 1.3, vol: 0.4 })
  }
  /** Jump to the resting picture, e.g. after the screen turned. */
  snap(): void {
    this.x = this.lay.left + this.n * this.lay.P; this.v = 0; this.shown = this.n
    this.pouf.data.floor = 0; this.lamp.data.floor = 0
    this.frame(0.001)
  }

  // ---------------------------------------------------------------- small reactions

  flutter(i: number): void {
    const d = this.units[i]?.$('.doily')
    if (!d) return
    const x = this.lay.P / 2, y = -(this.lay.feet - this.lay.back) - 2, t = { v: 1 }
    void this.g.tween(t, { v: 0 }, { d: 0.6, ease: 'elastic', onUpdate: () => d.setAttribute('transform', `translate(${x} ${y}) rotate(${(t.v * 9).toFixed(2)}) scale(1 ${(1 + t.v * 0.25).toFixed(3)})`) })
  }
  bounceCushion(i: number): void { void this.units[i]?.squash(0.1); this.flutter(i) }
  /** Replace the lace flower on the front of cushion `i` by a numeral, or bring it back. 0 = lit up, about to be counted. */
  number(i: number, n: number | null): void {
    const f = this.units[i]?.$('.flower')
    this.numbers[i] = n
    if (!f) return
    const r = Math.min(this.lay.P * 0.27, (this.lay.feet - this.lay.seat) * 0.26)
    f.innerHTML = n === null ? laceFlower(r) : n === 0 ? laceFlower(r, RUG, C.lemon) : `<circle r="${r * 1.12}" fill="${RUG}"/>${numeral(n, Math.min(r * 1.75, this.lay.P * 0.52), '#FFF8EC', LACE_DARK)}`
  }
  /** Show how many cushions are missing: a glow on free ones, a dotted outline beside the arm for the rest. */
  mark(i: number, k: number): void {
    const l = this.lay, h = l.feet - l.back, free = i < this.n
    const m = this.g.add(free
      ? `<rect x="${-l.P / 2 + 5}" y="${-h}" width="${l.P - 10}" height="${h - 18}" rx="22" fill="#FFE9A8" opacity=".55"/>`
      : cut.rect(-l.P / 2 + 6, -h, l.P - 12, h - 18, 22, 'none', { sh: 0 }) + `<rect x="${-l.P / 2 + 6}" y="${-h}" width="${l.P - 12}" height="${h - 18}" rx="22" fill="#FFF8EC" fill-opacity=".35" stroke="#FFF8EC" stroke-width="6" stroke-dasharray="2 13" stroke-linecap="round"/>`,
    { layer: 'main', inert: true, x: l.left + (i + 0.5) * l.P + (free ? 0 : l.arm.w + 6), y: l.feet, alpha: 0, scale: 0.9 })
    this.marks.push(m)
    void m.to({ alpha: 1, scale: 1 }, { d: 0.2, delay: k * 0.35, ease: 'back' })
    this.g.after(2.2 + k * 0.35, () => { void m.to({ alpha: 0 }, { d: 0.3 }).then(() => m.remove()); this.marks = this.marks.filter(x => x !== m) })
  }
  clearMarks(): void { this.marks.forEach(m => m.remove()); this.marks = [] }
}
