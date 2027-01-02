import { shadow, type Game, type Sprite } from '../../kit'
import { layoutOf } from './layout'
import type { Machine } from './machine'
import { P } from './palette'
import { potatoArt, potatoFace, twinkle, WORN, type Look } from './potato-art'
import { MAX_WEARS } from './rules'
import type { Scene } from './scene'
import type { Hall } from './sound'
import { missingArt, wearArt, wearGlow, type Wear } from './wear'

/** `up`: on his trapdoor. `gulp`: about to fall. `show`: moved by the finale. */
export type State = 'up' | 'gulp' | 'fall' | 'pool' | 'climb' | 'show'
/** How much each accessory swings behind the body. */
const LOOSE: Record<Wear, number> = { hat: 1, flower: 0.8, glasses: 0.45, moustache: 0.35, bow: 0.4 }
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
/** How far below the surface nothing of him shows any more, not even his hat. */
const DEEP = 170, HATTED = 220
const REST = { armL: 8, armR: 8, legL: 0, legR: 0, long: 0, spin: 0, sx: 1, sy: 1, dy: 0, face: 0, lean: 0, point: 0 }

/**
 * One potato: art, moods and every way he moves. What he should do is decided in `bath.ts`.
 * Each longer movement takes a new `turn`; an older one notices that and stops.
 */
export class Potato {
  readonly sprite: Sprite
  private now: State = 'up'
  door = 0
  muddy = false
  wears: Wear[] = []
  /**
   * Joints: arms in degrees above hanging, legs in degrees outwards, `long` = legs stretched out (0…1), `spin` round the middle,
   * `lean` = degrees to the right with the feet where they are, `face` = head turned, `point` = one arm stretched out (-1 left … 1 right).
   */
  readonly pose = { ...REST }
  /** Seconds left of scratching. */
  itching = 0
  /** Arms stretched out for a spare. */
  begging = false
  private parts: Record<string, SVGElement> = {}
  private worn: { wear: Wear; el: SVGElement; halo: SVGElement; pop: { s: number } }[] = []
  private glowing: readonly Wear[] = []
  /** What the badge above his head says he does not wear. */
  private lacking: Wear | undefined
  private turn = 0
  private look: Look = 'smile'; private dir: [number, number] = [0, 0]; private drawn = ''
  private t: number; private lastY = 0; private lag = 0; private lagV = 0
  private beard = false; private fright = 0
  /** Landed, and not up again yet. */
  private under = false

  constructor(readonly g: Game, private scene: Scene, private machine: Machine, private hall: Hall, readonly kind: number) {
    this.sprite = g.add(`<g data-p="shade">${shadow(42, 7, 1)}</g>` + potatoArt(kind), { parent: scene.on.stand, hitRect: [-57, -152, 114, 152] })
    for (const el of this.sprite.art.querySelectorAll<SVGElement>('[data-p]')) this.parts[el.dataset.p!] = el
    this.t = kind * 1.7
    this.bearded(false)
    g.tick(dt => this.frame(dt))
  }
  get state(): State { return this.now }
  /** Only those who stand or swim can be touched. */
  set state(s: State) { this.now = s; this.sprite.touchable = s === 'up' || s === 'pool' }
  private get at() { const l = layoutOf(this.g); return { x: l.doors[this.door], plank: l.plank + 3, pool: l.pool, deep: l.pool + (this.wears.includes('hat') ? HATTED : DEEP) } }
  /** Where he belongs right now; called when the screen turns. */
  place(): void {
    if (this.state === 'show') return
    const { x, plank, pool, deep } = this.at
    this.sprite.stop()
    this.sprite.at(x, this.state === 'up' || this.state === 'gulp' ? plank : this.state === 'fall' && this.under ? deep : pool)
    this.lastY = this.sprite.y
  }

  // ------------------------------------------------------------------ looks

  /** Start of a round: a new outfit, standing on trapdoor `door`. */
  cast(door: number, muddy: boolean, wears: readonly Wear[]): void {
    this.turn++
    this.state = 'up'; this.door = door; this.muddy = muddy; this.wears = [...wears]
    this.glow(null); this.bearded(false); this.begging = false; this.itching = 0
    this.sprite.moveTo(this.scene.on.stand); this.sprite.visible = true
    Object.assign(this.pose, REST)
    this.place(); this.drawWash(); this.drawWears(); this.mood('smile')
  }
  private drawWash(): void {
    const show = (name: string, on: boolean) => { this.parts[name].style.display = on ? '' : 'none' }
    show('mud', this.muddy); show('towel', !this.muddy); show('shine', !this.muddy)
  }
  private bearded(on: boolean): void { this.beard = on; this.parts.beard.style.display = on ? '' : 'none' }
  private drawWears(): void {
    const list = (['bow', 'moustache', 'glasses', 'flower', 'hat'] as const).filter(w => this.wears.includes(w)), { wear, glow } = this.parts
    // The warm rims lie behind the face, so that glowing glasses do not hide the eyes.
    wear.innerHTML = list.map(w => `<g>${wearArt(w)}</g>`).join('')
    glow.innerHTML = list.map(w => `<g opacity="0">${wearGlow(w)}</g>`).join('')
    this.worn = list.map((w, i) => ({ wear: w, el: wear.children[i] as SVGElement, halo: glow.children[i] as SVGElement, pop: { s: 1 } }))
  }
  /** Put something on. Returns what fell off because he wears too much. */
  /** A picture he wears already is no gift, unless it makes him let go of another one. */
  wants(w: Wear, limit = MAX_WEARS): boolean { return !this.wears.includes(w) || this.wears.length > limit }
  dress(w: Wear, limit = MAX_WEARS): Wear[] {
    if (!this.wants(w, limit)) return []
    // What he wears already he keeps, and drops the rest.
    this.wears = this.wears.filter(x => x !== w)
    const off = this.wears.splice(0, Math.max(0, this.wears.length + 1 - limit))
    this.wears.push(w); this.drawWears()
    const it = this.worn.find(x => x.wear === w)!
    it.pop.s = 1.7
    void this.g.tween(it.pop, { s: 1 }, { d: 0.6, ease: 'elastic' })
    return off
  }
  mood(look: Look, dir: [number, number] = [0, 0]): void {
    this.look = look; this.dir = dir
    const key = look + dir
    if (key === this.drawn) return
    this.drawn = key
    this.parts.face.innerHTML = potatoFace(look, dir)
  }
  /** Look at something, if he has a moment. */
  glance(at: { x: number; y: number } | null): void {
    if (this.state !== 'up') return
    const dx = at ? at.x - this.sprite.x : 0, dy = at ? at.y - (this.sprite.y - 70) : 0, n = Math.hypot(dx, dy) || 1
    this.mood(this.look === 'gulp' || this.look === 'dizzy' ? 'smile' : this.look, at ? [+(dx / n).toFixed(1), +(dy / n).toFixed(1)] : [0, 0])
  }
  /** Light up what he wears (`wears`), or blink the picture of what he does not (`lacks`). */
  glow(what: { wears?: readonly Wear[]; lacks?: Wear } | null): void {
    this.glowing = what?.wears ?? []
    if (what?.lacks !== this.lacking) this.parts.over.innerHTML = what?.lacks ? missingArt(what.lacks) : ''
    this.lacking = what?.lacks
  }

  // ------------------------------------------------------------------ every frame

  private frame(dt: number): void {
    if (!this.sprite.visible || !dt) return
    this.t += dt
    const m = this.pose, vy = (this.sprite.y - this.lastY) / dt
    this.lastY = this.sprite.y
    // Whatever he wears lags behind on a soft spring; falling throws the arms up.
    this.lagV += ((clamp(-vy * 0.045, -34, 12) - this.lag) * 320 - this.lagV * 17) * dt
    this.lag = clamp(this.lag + this.lagV * dt, -46, 16)
    const wave = Math.sin(this.t * 2.5), reach = this.begging ? 118 + Math.sin(this.t * 9) * 14 : 0
    const itch = this.itching > 0 ? Math.sin(this.t * 34) : 0
    if (this.itching > 0) this.itching -= dt
    const up = clamp(vy * 0.2, 0, 142)
    const armL = Math.max(m.armL + wave * 4, up, reach), armR = Math.max(this.itching > 0 ? 128 + itch * 16 : m.armR + wave * 4, up, reach)
    const water = this.state === 'pool', bob = water ? Math.sin(this.t * 2.1) * 4 : 0
    const set = (name: string, v: string) => this.parts[name].setAttribute('transform', v)
    const breath = 1 + Math.sin(this.t * 2.5) * 0.014
    set('spin', `translate(0 ${(m.dy + bob - 58).toFixed(1)}) rotate(${(m.spin + (water ? Math.sin(this.t * 1.4) * 4 : 0) + itch * 2.4).toFixed(1)}) translate(0 58)`)
    set('body', `skewX(${(-m.lean).toFixed(1)}) scale(${(m.sx * (2 - breath)).toFixed(3)} ${(m.sy * breath).toFixed(3)})`)
    // Short arms, but they stretch when they go up.
    const long = (a: number, point: number) => (1 + clamp((a - 50) / 80, 0, 1) * 0.5 + Math.max(0, point) * 0.6).toFixed(2)
    set('armL', `translate(-45 -52) rotate(${armL.toFixed(1)}) scale(1 ${long(armL, -m.point)})`); set('armR', `translate(45 -52) rotate(${(-armR).toFixed(1)}) scale(1 ${long(armR, m.point)})`)
    const hip = m.long * 24 - 27
    set('legL', `translate(-19 ${hip}) rotate(${m.legL.toFixed(1)}) translate(0 26)`); set('legR', `translate(19 ${hip}) rotate(${(-m.legR).toFixed(1)}) translate(0 26)`)
    set('face', `translate(${(m.face + this.dir[0] * 2).toFixed(1)} ${(-70 + this.lag * 0.12).toFixed(1)})`)
    this.fright += ((this.state === 'gulp' || this.state === 'fall' ? 1 : 0) - this.fright) * Math.min(1, dt * 14)
    const beat = 0.5 + 0.5 * Math.sin(this.t * 11)
    for (const w of this.worn) {
      // Eyes as big as that need room: the hat jumps up with fright.
      const [x0, y0, r] = WORN[w.wear], x = x0 + (w.wear === 'glasses' || w.wear === 'moustache' ? m.face : 0), y = w.wear === 'hat' ? y0 - this.fright * 11 : y0, loose = LOOSE[w.wear] * this.lag, on = this.glowing.includes(w.wear)
      for (const el of [w.el, w.halo]) el.setAttribute('transform', `translate(${x} ${(y + loose).toFixed(1)}) rotate(${(r + loose * 0.35).toFixed(1)}) scale(${(w.pop.s * (on ? 1.06 + beat * 0.1 : 1)).toFixed(3)})`)
      w.halo.setAttribute('opacity', on ? (0.55 + beat * 0.45).toFixed(2) : '0')
    }
    this.parts.shade.style.display = this.state === 'up' || this.state === 'gulp' ? '' : 'none'
    if (this.lacking) set('over', `translate(0 ${(this.wears.includes('hat') ? -206 : -158) - beat * 7}) scale(${(0.94 + beat * 0.1).toFixed(3)})`)
  }

  // ------------------------------------------------------------------ small reactions

  /** The spare in the child's hand would land on him now. */
  chosen(on: boolean): void {
    this.parts.chosen.innerHTML = on ? `<ellipse cx="0" cy="-62" rx="72" ry="78" fill="${P.goldLight}" opacity=".85"/>` : ''
    if (this.state === 'up') this.mood(on ? 'joy' : 'smile')
    void this.sprite.to({ scale: on ? 1.12 : 1 }, { d: 0.18, ease: 'back' })
  }
  giggle(): void {
    void this.sprite.wobble(this.g.rnd.pick([-9, 9]))
    this.mood('joy')
    this.after(0.9, () => this.mood('smile'))
  }
  scratch(sec = 1.4): void {
    if (this.state !== 'up') return
    this.itching = sec
    this.mood('grumpy')
    this.after(sec, () => this.mood('smile'))
  }
  /** Runs only if nothing bigger happened to him meanwhile. */
  after(sec: number, fn: () => void): void { const my = this.turn; this.g.after(sec, () => { if (my === this.turn) fn() }) }
  /** A finger that catches him in mid-somersault ends his leap: then he must not hang in the air, in front of the ropes. */
  dropBack(): void {
    if (this.state !== 'pool') return
    const { x, pool } = this.at, far = Math.hypot(x - this.sprite.x, pool - this.sprite.y)
    if (far > 1) void this.sprite.to({ x, y: pool }, { d: 0.12 + far / 1100, ease: 'inOut' })
  }
  /** A swimmer who is touched ducks under. */
  duck(): void {
    if (this.pose.dy > 4) return
    this.g.sfx('bubble', { pitch: 0.8 })
    void this.g.tween(this.pose, { dy: 74 }, { d: 0.16, ease: 'in' }).then(() => {
      this.g.burst(this.sprite.x, this.sprite.y - 40, { n: 8, shape: 'bubble', colors: ['#fff', P.foam3], power: 160, gravity: -60, size: 18, angle: -90, spread: 90 })
      this.g.after(0.25, () => { this.g.sfx('pop', { pitch: 1.2 }); this.mood('joy'); void this.g.tween(this.pose, { dy: 0 }, { d: 0.5, ease: 'back' }) })
    })
  }
  /** Bounce on the spot, arms up. */
  cheer(): void {
    this.mood('joy'); void this.sprite.hop(26, 0.36)
    this.pose.armL = this.pose.armR = 140
    void this.g.tween(this.pose, { armL: 8, armR: 8 }, { d: 0.5, delay: 0.3 })
  }
  /** Pats his bare head: and me? */
  puzzled(): void {
    this.mood('sad')
    void this.g.tween(this.pose, { armR: 150 }, { d: 0.2 })
    this.after(0.3, () => void this.sprite.wobble(7)); this.after(0.8, () => void this.sprite.wobble(-7))
    this.after(1.9, () => { this.mood('smile'); void this.g.tween(this.pose, { armR: 8 }, { d: 0.3 }) })
  }
  /** A finger tries to carry him off, `dx, dy` away from where it landed: he stretches after it, but his feet stay on the trapdoor. */
  stretch(dx: number, dy: number): void {
    if (this.state !== 'up') return
    // Whatever he was about to do next can wait.
    this.turn++; this.itching = 0
    const n = Math.hypot(dx, dy) || 1, k = 1 - Math.exp(-n / 70), x = (dx / n) * k, y = (dy / n) * k, hold = 30 + k * 75
    void this.g.tween(this.pose, { lean: x * 19, sx: 1 + y * 0.13, sy: 1 - y * 0.24, spin: 0, face: x * 5, point: 0, armL: hold + x * 22, armR: hold - x * 22 }, { d: 0.09 })
    this.mood('gulp', [+(dx / n).toFixed(1), +(dy / n).toFixed(1)])
  }
  /** Let go again: he springs back, shakes his head and, if there is something to point at, points there. */
  refuse(at: { x: number; y: number } | null): void {
    if (this.state !== 'up') return
    this.turn++
    const { g, pose: m, sprite: s } = this
    void g.tween(m, { lean: 0, sx: 1, sy: 1, armL: 8, armR: 8 }, { d: 0.7, ease: 'elastic' })
    this.mood('grumpy')
    for (const [i, to] of [-9, 9, -9, 9, 0].entries()) this.after(0.12 + i * 0.11, () => void g.tween(m, { face: to }, { d: 0.1, ease: 'inOut' }))
    if (!at) return this.after(0.75, () => this.puzzled())
    this.after(0.75, () => {
      const dx = at.x - s.x, side = dx < 0 ? -1 : 1, a = clamp((Math.atan2(Math.abs(dx), at.y - s.y + 52) * 180) / Math.PI, 32, 88)
      this.mood('cheeky'); this.glance(at)
      void g.tween(m, { armL: side < 0 ? a : 8, armR: side > 0 ? a : 8, lean: side * 6 }, { d: 0.18, ease: 'back' })
      for (const [i, to] of [1, 0.45, 1, 0.45, 1].entries()) this.after(i * 0.16, () => void g.tween(m, { point: to * side }, { d: 0.14 }))
    })
    this.after(2.4, () => { this.mood('smile'); void g.tween(m, { armL: 8, armR: 8, lean: 0, point: 0 }, { d: 0.3 }) })
  }
  sigh(): void {
    this.mood('happy'); void this.sprite.squash(0.12)
    this.after(1.1, () => this.mood('smile'))
  }

  // ------------------------------------------------------------------ down …

  /** Gulp, look down, wiggle: one second in which everybody can see who is going to fall. */
  async gulp(): Promise<void> {
    const my = ++this.turn, { g, pose: m } = this
    this.state = 'gulp'; this.begging = false; this.itching = 0
    this.mood('gulp', [0, 1])
    m.armL = m.armR = 20
    void g.tween(m, { sx: 1.13, sy: 0.86, lean: 0, point: 0, face: 0 }, { d: 0.12 })
    await g.wait(0.16); if (my !== this.turn) return
    void g.tween(m, { sx: 0.95, sy: 1.06 }, { d: 0.3, ease: 'elastic' })
    for (const deg of [7, -7, 6]) { await g.wait(0.15); if (my !== this.turn) return; void this.sprite.wobble(deg) }
    await g.wait(0.2); if (my !== this.turn) return
    this.mood('gulp', [0, 0])
    void g.tween(m, { sx: 1.08, sy: 0.92 }, { d: 0.12 })
  }
  /** Through the open trapdoor (or off the cord) into the foam. Resolves when he is under. */
  async fall(): Promise<void> {
    const my = ++this.turn, { g, pose: m, sprite: s } = this, hung = this.state === 'gulp'
    this.state = 'fall'; this.begging = this.under = false; this.bearded(false)
    s.stop(); s.moveTo(this.scene.on.fall)
    this.mood('wow')
    void g.tween(m, { sx: 0.9, sy: 1.15, armL: 142, armR: 142, legL: 16, legR: 16, lean: 0, point: 0, face: 0 }, { d: 0.1 })
    // For a moment he hangs in the air, as everybody does.
    if (hung) { await g.wait(0.1); if (my !== this.turn) return }
    const { x, pool } = this.at, far = Math.max(60, pool - s.y)
    await s.to({ x, y: pool }, { d: hung ? 0.45 : 0.18 + far / 1500, ease: t => t * t }); if (my !== this.turn) return
    this.splash()
    this.under = true
    await s.to({ y: this.at.deep }, { d: 0.12, ease: 'linear' })
    this.glow(null)
  }
  private splash(): void {
    const { g } = this, { x, pool } = this.at, y = pool - 34
    this.hall.land(this.door)
    if (this.muddy) {
      g.burst(x, y, { n: 12, shape: 'dot', colors: [P.mud, P.mud2], power: 420, gravity: 900, size: 17, life: 0.8, angle: -90, spread: 130 })
      g.burst(x, y, { n: 12, shape: 'bubble', colors: ['#fff', '#fff', P.goldLight], power: 230, gravity: -160, size: 24, life: 1.2, angle: -90, spread: 150 })
    }
    // Low and wide: foam does not splash, it hops aside.
    g.burst(x, y, { n: 14, shape: 'dot', colors: ['#fff', '#fff', P.foam2], power: 340, gravity: 760, size: 30, life: 0.7, angle: -90, spread: 165 })
    g.fx.ring(x, y + 8, 96, '#ffffff', 0.45)
  }

  // ------------------------------------------------------------------ … and up again

  /** Pops out of the foam: washed if he was muddy, bearded if he had nothing to wash. Resolves with `false` if something else took him over meanwhile. */
  async surface(o: { beard?: boolean; x?: number } = {}): Promise<boolean> {
    const my = ++this.turn, { g, pose: m, sprite: s } = this
    this.state = 'pool'
    if (this.muddy) { this.muddy = false; this.drawWash(); g.fx.burst(s.x, this.at.pool - 90, { n: 5, shape: 'star', colors: ['#fff', P.light], power: 200, gravity: 0, size: 20, life: 0.6 }) }
    this.bearded(!!o.beard)
    s.moveTo(this.scene.on.pool)
    s.at(o.x ?? this.at.x, this.at.deep)
    Object.assign(m, { spin: 0, legL: 0, legR: 0, sx: 0.92, sy: 1.1, armL: 130, armR: 130 })
    this.mood('joy')
    void g.tween(m, { sx: 1, sy: 1 }, { d: 0.6, ease: 'elastic' })
    await s.to({ y: this.at.pool }, { d: 0.4, ease: 'back' }); if (my !== this.turn) return false
    void g.tween(m, { armL: 20, armR: 20 }, { d: 0.4 })
    this.after(1.4, () => this.mood('happy'))
    return true
  }
  /** Straight out of the foam, or off his cord, onto his trapdoor in one leap: nobody may miss the rope for everybody. */
  async hopUp(delay = 0): Promise<void> {
    const my = ++this.turn, { g, pose: m, sprite: s } = this, wet = this.state === 'pool'
    this.state = 'climb'; this.begging = false; this.itching = 0; this.bearded(false)
    this.mood('wow')
    s.stop(); s.moveTo(this.scene.on.fall)
    if (delay) { await g.wait(delay); if (my !== this.turn) return }
    void g.tween(m, { ...REST, sx: 0.92, sy: 1.12, armL: 138, armR: 138, legL: 18, legR: 18 }, { d: 0.1 })
    if (wet) g.burst(s.x, this.at.pool - 30, { n: 10, shape: 'dot', colors: ['#fff', P.foam2], power: 300, size: 26, life: 0.6, angle: -90, spread: 150 })
    g.sfx('boing', { pitch: 1 + this.door * 0.08, vol: 0.5 })
    // High enough to come down onto it from above.
    await s.leap(this.at.x, this.at.plank, { d: 0.58, height: 50 + (s.y - this.at.plank) * 0.42 }); if (my !== this.turn) return
    // The screen may have turned meanwhile.
    this.state = 'up'; s.moveTo(this.scene.on.stand); s.at(this.at.x, this.at.plank)
    g.sfx('drop', { pitch: 1.1 + this.door * 0.06, vol: 0.5 })
    void g.tween(m, { ...REST }, { d: 0.15 })
  }
  /** Hand over hand up a knotted cord, through the trapdoor and back onto it. */
  async climb(): Promise<void> {
    const my = ++this.turn, { g, pose: m, sprite: s } = this, live = () => my === this.turn
    this.state = 'climb'
    const { x, plank, pool } = this.at, length = pool - plank
    const cord = g.add(`<path d="M0 0V${length - 40}" stroke="#c9a263" stroke-width="8" stroke-linecap="round"/><path d="M0 0V${length - 40}" stroke="#ead3a4" stroke-width="5" stroke-dasharray="7 3"/>` +
      Array.from({ length: Math.floor((length - 60) / 62) }, (_, i) => `<circle cy="${50 + i * 62}" r="7.500" fill="#c9a263"/>`).join(''), { parent: this.scene.on.climb, inert: true, back: true, x, y: plank, sy: 0 })
    void cord.to({ sy: 1 }, { d: 0.18, ease: 'back' })
    s.moveTo(this.scene.on.climb)
    if (Math.abs(s.x - x) > 2) await s.to({ x }, { d: 0.2 })
    const steps = 5
    for (let i = 1; i <= steps && live(); i++) {
      // Read the layout at every step: the screen may turn meanwhile.
      const left = i % 2 === 0, l = this.at, top = l.plank + 150
      cord.at(l.x, l.plank)
      void g.tween(m, { armL: left ? 158 : 70, armR: left ? 70 : 158, spin: left ? 7 : -7, legL: left ? 24 : 0, legR: left ? 0 : 24 }, { d: 0.13 })
      g.sfx('squeak', { pitch: 0.7 + i * 0.07, vol: 0.4 })
      await s.to({ x: l.x, y: l.pool + (top - l.pool) * (i / steps) }, { d: 0.17, ease: 'inOut' })
    }
    if (live()) {
      this.machine.open(this.door, true)
      void g.tween(m, { spin: 0, armL: 120, armR: 120, legL: 0, legR: 0, sy: 1.1, sx: 0.93 }, { d: 0.15 })
      await s.to({ x: this.at.x, y: this.at.plank - 46 }, { d: 0.2, ease: 'out' })
    }
    void cord.to({ sy: 0 }, { d: 0.12 }).then(() => cord.remove())
    if (!live()) { this.machine.close(this.door); return }
    this.state = 'up'
    s.moveTo(this.scene.on.stand)
    this.machine.close(this.door)
    if (this.beard) { this.bearded(false); g.burst(s.x, s.y - 40, { n: 7, shape: 'bubble', colors: ['#fff'], power: 140, gravity: -60, size: 16, life: 0.7 }) }
    await s.to({ y: this.at.plank }, { d: 0.13, ease: 'in' }); if (!live()) return
    void s.squash(0.2); g.sfx('drop', { pitch: 1.3, vol: 0.5 })
    this.mood('smile')
    Object.assign(m, { sx: 1, sy: 1 })
    void g.tween(m, { armL: 8, armR: 8 }, { d: 0.3 })
  }
  /** A clean sparkle on the head. */
  gleam(): void {
    const s = this.g.add(twinkle(20), { parent: this.sprite, inert: true, x: -30, y: -96, scale: 0 })
    void s.to({ scale: 1, rot: 60 }, { d: 0.25, ease: 'back' }).then(() => s.to({ scale: 0, rot: 120 }, { d: 0.25 })).then(() => s.remove())
  }
  /** Taken over by the finale, or given back by it. */
  take(): number { this.state = 'show'; this.begging = false; this.itching = 0; this.glow(null); this.bearded(false); this.sprite.stop(); return ++this.turn }
}
