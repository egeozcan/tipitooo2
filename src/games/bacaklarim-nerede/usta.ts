import { C, type Game, type Pt, type Sprite } from '../../kit'
import type { Band } from './band'
import { plastered, slice, worn, type Shape } from './dough'
import type { UstaSpot } from './layout'
import { P } from './palette'
import { eyes, handArt, headBack, headFront, torso, type UstaMood } from './ustaArt'

/** Nuri Usta. He never moves a muscle, only his eyes and one very quick hand. */
export class Usta {
  readonly s: Sprite
  /** The gözleme he is wearing. */
  shape: Shape | null = null
  private spot: () => UstaSpot
  private look = { x: 0, y: 0 }
  private mood: UstaMood = 'flat'
  private trunk: Sprite; private hat: Sprite; private head: Sprite; private front: Sprite
  /** Something his eyes follow as long as it is there. */
  watch: () => Pt | null = () => null
  private watching = false
  /** His arm reaches in front of the sets, so it lives in a layer of its own. */
  private arm: Sprite
  private hand = { x: 0, y: 0, rot: 0, on: 0 }
  private side = -1
  private steam = 0
  private act = 0
  /** Stage height of what he stands behind: the bench, the window sill, the top of a set. His hands slap it, and go down behind it. */
  table: () => number = () => 1e4
  private covered = false
  /** Held upright, he always stands close behind something: a scarf hangs down less there, so that all of it can be seen. */
  private get tail(): number { return this.g.pos(1, 0.42) }
  /** Busy with a gözleme in his hand. */
  eating = false
  /** Something is in his hand that a slap would knock away. */
  private full = false

  constructor(private g: Game, private band: Band, spot: () => UstaSpot) {
    this.spot = spot
    this.s = g.add('', { layer: 'back' })
    this.trunk = g.add('', { parent: this.s })
    this.standBehind(270)
    this.head = g.add(headBack() + '<g class="eyes-here"></g>', { parent: this.s })
    this.front = g.add(headFront(), { parent: this.head })
    this.hat = g.add('', { parent: this.head, inert: true })
    this.arm = g.add(`<svg class="cover" x="-600" y="-900" width="1200" height="1900"><g transform="translate(600 900)"><path class="sleeve-shade" fill="none" stroke="${C.ink}" stroke-width="34" stroke-linecap="round" opacity=".14"/><path class="sleeve" fill="none" stroke="#B9A27C" stroke-width="34" stroke-linecap="round"/><g class="hand">${handArt()}</g><g class="held"></g></g></svg>`, { layer: 'front', inert: true, alpha: 0 })
    this.setMood('flat')
    g.onLayout(() => { this.s.stop(); this.arm.stop(); this.place(); if (this.shape === 'scarf') this.hat.draw(worn('scarf', this.tail)) })
    g.tap(this.s, () => { if (this.full) this.twitch(); else void this.slap() })
    g.tick((dt, now) => this.frame(dt, now))
  }
  private place(): void { const p = this.spot(); for (const s of [this.s, this.arm]) { s.at(p.x, p.y); s.scale = p.s } }
  moveTo(spot: () => UstaSpot, d = 0): void {
    this.spot = spot
    if (!d) { this.s.stop(); this.arm.stop(); this.place(); return }
    const p = spot()
    for (const s of [this.s, this.arm]) void s.to({ x: p.x, y: p.y, scale: p.s }, { d, ease: 'inOut' })
  }
  /** What he stands behind hides him from `bottom` on, in his own units. */
  standBehind(bottom: number): void { this.trunk.draw(torso(bottom)); this.s.setHit([-84, -70, 168, Math.min(260, bottom + 70)]); if (this.arm) this.drawArm() }
  /** Hands down, head bare, eyes ahead: for a change of scenery. Only a bite is finished in peace. */
  clear(): void { this.takeOff(); if (this.eating) return; this.act++; this.hold(''); this.setMood('flat'); this.lookAt(0, 0, 0.01); this.g.clock.stop(this.hand); this.hand.on = 0; this.drawArm() }
  private local(p: Pt): Pt { return { x: (p.x - this.s.x) / this.s.scale, y: (p.y - this.s.y) / this.s.scale } }
  /** The edge of the table, in his own units. */
  private get edge(): number { return (this.table() - this.s.y) / this.s.scale }
  /** Where a gözleme meets his head. */
  get crown(): Pt { return { x: this.s.x, y: this.s.y - 40 * this.s.scale } }

  // --- eyes ---
  lookAt(x: number, y: number, d = 0.2): void { void this.g.tween(this.look, { x, y }, { d, ease: 'inOut' }) }
  setMood(m: UstaMood): void {
    this.mood = m
    this.head.$('.eyes-here')!.innerHTML = eyes(m)
    this.front.draw(headFront(undefined, m))
  }
  async blink(n = 1): Promise<void> {
    for (let i = 0; i < n; i++) { this.setMood('shut'); await this.g.wait(0.13); this.setMood('flat'); await this.g.wait(0.12) }
  }

  // --- hand ---
  private drawArm(): void {
    const h = this.hand, { edge } = this, sx = this.side * 58, sy = Math.min(108, edge - 22), a = this.arm
    a.alpha = h.on
    a.$('.cover')!.setAttribute('height', String(900 + (this.covered ? Math.min(1000, edge) : 1000)))
    const mx = (sx + h.x) / 2 + this.side * 26, my = (sy + h.y) / 2 + 34, d = `M${sx} ${sy}Q${mx.toFixed(1)} ${my.toFixed(1)} ${h.x.toFixed(1)} ${h.y.toFixed(1)}`
    a.$('.sleeve')!.setAttribute('d', d)
    a.$('.sleeve-shade')!.setAttribute('d', d); a.$('.sleeve-shade')!.setAttribute('transform', 'translate(3 7)')
    const t = `translate(${h.x.toFixed(1)} ${h.y.toFixed(1)}) rotate(${h.rot.toFixed(1)})`
    a.$('.hand')!.setAttribute('transform', t)
    a.$('.held')!.setAttribute('transform', `translate(${h.x.toFixed(1)} ${(h.y - 30).toFixed(1)})`)
  }
  private reach(x: number, y: number, rot: number, d: number, e: 'in' | 'out' | 'inOut' | 'back' = 'out'): Promise<void> {
    return this.g.tween(this.hand, { x, y, rot, on: 1 }, { d, ease: e, onUpdate: () => this.drawArm() })
  }
  private get low(): number { return Math.min(190, this.edge + 36) }
  /** Hands down, out of sight. */
  private rest(d = 0.22): Promise<void> {
    this.covered = true
    return this.g.tween(this.hand, { x: this.side * 70, y: this.low, rot: 0, on: 0 }, { d, ease: 'in', onUpdate: () => this.drawArm() })
  }
  private begin(side: number): number {
    const run = ++this.act
    if (this.hand.on < 0.05) Object.assign(this.hand, { x: side * 70, y: this.low, rot: 0, on: 0 })
    this.side = side
    this.covered = true
    this.hold('')
    return run
  }
  private hold(art: string): void { this.arm.$('.held')!.innerHTML = art }

  /** The proud pat on the box that gets everything wrong. `hit` runs the moment his palm lands. */
  async pat(target: Pt, hit: () => void): Promise<void> {
    const run = this.begin(target.x < this.s.x ? -1 : 1), q = this.local(target), { g } = this
    this.lookAt(Math.sign(q.x) * 0.9, 0, 0.12)
    await this.reach(q.x * 0.55, q.y - 120, 24, 0.17)
    await g.wait(0.06)
    this.covered = false
    await this.reach(q.x, q.y, -14, 0.08, 'in')
    this.band.gum(1)
    hit()
    g.fx.ring(target.x, target.y, 90, C.lemon, 0.35)
    if (run !== this.act) return
    await g.wait(0.12)
    if (run !== this.act) return
    void this.rest(0.3)
    this.lookAt(0, 0, 0.4)
  }
  /** Touched: he slaps what is in front of him and studies his hand. */
  async slap(): Promise<void> {
    const run = this.begin(-1), { g } = this, y = Math.min(200, this.edge) - 11
    this.band.note('naciye', 0.2)
    this.lookAt(-0.7, 0.8, 0.1)
    await this.reach(-66, y - 76, 30, 0.1)
    if (run !== this.act) return
    this.covered = false
    await this.reach(-74, y, -12, 0.07, 'in')
    this.band.gum(0.8)
    void this.head.squash(0.05); void this.hat.hop(16, 0.3)
    const p = { x: this.s.x - 74 * this.s.scale, y: this.s.y + (y + 6) * this.s.scale }
    g.burst(p.x, p.y, { n: 7, shape: 'dot', colors: ['#D8C2A4', '#BFA58A'], power: 170, gravity: -20, life: 0.6, size: 14 })
    if (run !== this.act) return
    await g.wait(0.14); if (run !== this.act) return
    this.lookAt(-0.8, 0.5, 0.2)
    // Up to his eyes; where there is little room, beside his cheek.
    const up = Math.min(84, y - 34)
    await this.reach(-50 - (84 - up) * 0.7, up, 172, 0.3, 'back'); if (run !== this.act) return
    await g.wait(0.75); if (run !== this.act) return
    void this.rest()
    this.lookAt(0, 0, 0.3)
  }

  /** Touched with a gözleme in his hand: that one he does not let go of. Only his moustache jumps. */
  private twitch(): void {
    const { g } = this, m = { t: 0 }
    g.sfx('thud', { pitch: 1.5, vol: 0.5 }); this.band.note('naciye', 0.2)
    void this.head.squash(0.09); void this.hat.hop(16, 0.3)
    // The face is drawn anew while he chews, so the moustache is looked up every time.
    void g.tween(m, { t: 1 }, { d: 0.55, ease: 'linear', onUpdate: () => this.front.$('.tache')?.setAttribute('transform', `rotate(${(15 * Math.sin(m.t * Math.PI * 5) * (1 - m.t)).toFixed(1)} 0 26)`) })
  }

  // --- gözleme ---
  /** It lands: flat ones slap over the whole face first and slide down to the moustache. */
  land(shape: Shape): void {
    const { g } = this
    this.shape = shape
    g.sfx('lop'); g.sfx('gum', { pitch: 1.2, vol: 0.5 })
    void this.head.squash(0.12)
    void this.s.hop(-10, 0.2)
    const c = this.crown
    g.burst(c.x, c.y, { n: 10, shape: 'dot', colors: ['#FFF6E2', P.dough], power: 260, gravity: 300, life: 0.6, size: 12 })
    this.hat.stop(); this.hat.at(0, 0); this.hat.scale = 1; this.hat.rot = 0; this.hat.alpha = 1
    if (shape === 'flat') {
      this.hat.draw(plastered()); this.hat.at(0, 2)
      void this.hat.squash(0.3)
      g.after(0.45, () => {
        if (this.shape !== 'flat') return
        g.sfx('cam', { pitch: 0.8, vol: 0.5 })
        void this.hat.to({ y: 46, scale: 0.68 }, { d: 0.55, ease: 'inOut' })
      })
    } else {
      this.hat.draw(worn(shape, this.tail))
      void this.hat.squash(0.35)
    }
    this.steam = 0
  }
  /** Slowly, very slowly, his eyes go up. */
  async wonder(): Promise<void> {
    this.lookAt(0, 0, 0.1)
    await this.g.wait(this.shape === 'flat' ? 1 : 0.35)
    this.lookAt(0, this.shape === 'scarf' || this.shape === 'tache' || this.shape === 'flat' ? 1 : -1, 0.7)
    await this.g.wait(0.7)
  }
  private takeOff(): void { this.shape = null; this.hat.draw('') }
  /** Off the head and into the pocket, as if nothing had happened. */
  async pocket(): Promise<void> {
    if (!this.shape) return
    const run = this.begin(1)
    this.full = true
    await this.reach(40, -34, 160, 0.2)
    this.takeOff(); this.hold(slice()); this.g.sfx('swish')
    await this.reach(16, 128, 40, 0.24, 'inOut')
    this.full = false
    this.hold(''); this.g.sfx('drop', { vol: 0.6 })
    if (run !== this.act) return
    void this.rest(); this.lookAt(0, 0, 0.3)
  }
  /** A gözleme in his hand: he looks, bites, and smiles at last. `from`: where the hand finds it. */
  async bite(from: 'head' | 'bench', smile: () => void): Promise<void> {
    const { g } = this, run = this.begin(-1)
    this.eating = this.full = true
    if (this.shape === 'flat') await this.peel()
    else if (from === 'head') { await this.reach(-40, -34, 160, 0.2); this.takeOff() } else await this.reach(-78, Math.min(170, this.edge - 20), 170, 0.16)
    this.hold(slice()); g.sfx('swish')
    await this.reach(-52, 78, 180, 0.22, 'back')
    this.lookAt(-0.8, 0.9, 0.15)
    await g.wait(0.32)
    await this.reach(-22, 62, 180, 0.2, 'inOut')
    this.hold(slice(1)); g.sfx('isirik'); this.setMood('shut')
    void this.head.squash(0.06)
    g.burst(this.s.x, this.s.y + 40 * this.s.scale, { n: 8, shape: 'dot', colors: [P.dough, P.doughSpot], power: 150, life: 0.5, size: 9 })
    void this.reach(-58, 88, 180, 0.25)
    void this.front.squash(0.08); await g.wait(0.24)
    this.setMood('joy')
    void this.head.pop(1.06)
    smile()
    await g.wait(2)
    this.eating = this.full = false
    this.setMood('flat'); this.lookAt(0, 0, 0.1)
    if (run === this.act) { this.hold(''); void this.rest() }
  }

  /** A flat one sticks to the very mouth that wants to eat it. It slides on, off his chin and into the hand below. */
  private async peel(): Promise<void> {
    const { g, hat } = this
    this.lookAt(0, 1, 0.2)
    void this.reach(-34, 112, 184, 0.3)
    await g.wait(0.22)
    g.sfx('cam', { pitch: 1, vol: 0.5 })
    await hat.to({ x: -6, y: 50, scale: 0.72 }, { d: 0.26, ease: 'in' })
    await hat.to({ x: -34, y: 92, scale: 0.5, rot: -35 }, { d: 0.16, ease: 'in' })
    this.takeOff()
  }

  private frame(dt: number, now: number): void {
    const p = this.watch()
    if (p) {
      const q = this.local(p), d = Math.max(1, Math.hypot(q.x, q.y)), k = Math.min(1, dt * 12)
      this.g.clock.stop(this.look)
      this.look.x += (q.x / d - this.look.x) * k; this.look.y += (q.y / d - this.look.y) * k
    } else if (this.watching) this.lookAt(0, 0, 0.4)
    this.watching = !!p
    if (this.mood === 'flat') this.head.$('.pupils')?.setAttribute('transform', `translate(${(this.look.x * 6.5).toFixed(1)} ${(this.look.y * 6.5).toFixed(1)})`)
    if (this.shape === 'spin') {
      const w = this.hat.$('.whirl'), a = now * 13
      w?.setAttribute('transform', `scale(${Math.cos(a).toFixed(3)} 1)`)
    }
    if (this.shape === 'chimney' && (this.steam -= dt) < 0) {
      this.steam = 0.42
      const k = this.s.scale
      this.g.burst(this.s.x - 14 * k, this.s.y - 126 * k, { n: 2, shape: 'dot', colors: ['#FFFDF7', '#EFE6E0'], power: 50, angle: -90, spread: 40, gravity: -110, life: 1, size: 22 * k })
    }
  }
}
