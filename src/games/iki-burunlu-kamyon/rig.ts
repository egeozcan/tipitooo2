import { type Game, setMarkup, type Sprite } from '../../kit'
import { count, KMAX, KMIN } from './logic'
import { foldX, type Layout, layout } from './layout'
import type { RustemLook } from './people'
import { ID, P } from './palette'
import { fromOuter, type Half, LEN, type Load, type Part, TALL, vehicle } from './vehicles'

/** One uncut part in the live picture, and how far it leans towards the fold. */
interface Live {
  part: Part; g: SVGGElement; u: number
  /** 0 = at home, 1 = sitting exactly on the fold. Springs beyond both. */
  lean: number; on: boolean; side: number
  rot: number; dy: number; sx: number; sy: number; passed: boolean
}
/** Is a finger `dx`, `dy` away from a part still on it? Both in the vehicle's own units. */
export function covers(part: Part, dx: number, dy: number): boolean {
  dx = Math.abs(dx)
  switch (part.kind) {
    case 'wheel': return Math.hypot(dx, dy) < part.r! + 8
    case 'driver': return dx < 46 && Math.abs(dy) < 60
    case 'ladder': return dx < 42 && dy < 10 && dy > -130
    case 'pipe': return dx < 30 && dy < 10 && dy > -90
    case 'load': return dx < 78 && dy < 0 && dy > -95
  }
}
/** Which part a finger means where several overlap. */
export const FIRST: readonly Part['kind'][] = ['wheel', 'driver', 'load', 'pipe', 'ladder']
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21]
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

/** The toy itself: half a vehicle, the fold, and the reflection, which is the same picture turned over. */
export class Rig {
  readonly root: Sprite
  /** Exactly one Rüstem or ladder: whoever sits on the fold is drawn once more, in front of the mirror's pole, so that he can be counted. */
  readonly front: Sprite
  private one: { use: SVGUseElement; clip: SVGRectElement; whirl: SVGGElement; twin: SVGUseElement; part: number } | null = null
  /** A dust sheet hides the reflection, and with it the whole of whoever sits on the fold. */
  veiled = false
  half: Half = { id: 'lorry', end: 'nose' }
  load: Load = 'melons'
  k = 0.85
  /** How far the mirror is pushed beyond its end stop, -1…1. Only for looks. */
  over = 0
  private live: Live[] = []
  /** Whirl (radians), jump and squash of the whole thing, and the glass pane's opacity. */
  private fx = { turn: 0, up: 0, flat: 0, slide: 0, glass: 1, quake: 0 }
  private clip!: SVGRectElement; private whirlG!: SVGGElement; private twin!: SVGUseElement
  private pane!: SVGRectElement; private glare!: SVGGElement; private glareClip!: SVGRectElement
  /** Height of the ceiling mirror's face above the ground (negative), while it is down. */
  sky: number | null = null
  private lid!: SVGRectElement; private upper!: SVGGElement; private upperPane!: SVGRectElement
  private look: RustemLook = {}
  private moodOff: (() => void) | null = null

  constructor(private g: Game) {
    this.root = g.add('', { inert: true })
    this.front = g.add('', { inert: true })
    this.rebuild()
    g.onLayout(() => this.place())
    g.tick((dt, now) => this.frame(dt, now))
  }
  get L(): Layout { return layout(this.g) }
  get foldX(): number { return foldX(this.L, this.k) }
  drivers = (): number => count(this.half, 'driver', this.k)
  ladders = (): number => count(this.half, 'ladder', this.k)
  place(): void { const L = this.L; for (const s of [this.root, this.front]) { s.at(L.ox + this.fx.slide, L.gy); s.scale = L.S } }

  /** Draws the half anew. */
  rebuild(): void {
    const v = vehicle(this.half.id, this.load), box = `x="-40" y="-340" height="380"`
    const tail = this.half.end === 'tail' ? `transform="translate(${LEN} 0) scale(-1 1)"` : ''
    const group = (p: Part, i: number) => `<g id="${ID}-part${i}" data-p="${i}">${p.art(p.kind === 'driver' ? this.look : undefined)}</g>`
    const of = (...kinds: Part['kind'][]) => v.parts.map((p, i) => (kinds.includes(p.kind) ? group(p, i) : '')).join('')
    this.root.draw(`<clipPath id="${ID}-fold"><rect class="clip" ${box} width="10"/></clipPath><clipPath id="${ID}-pane"><rect class="paneclip" y="${-TALL - 22}" height="${TALL + 44}" rx="26"/></clipPath>
      <rect class="pane" y="${-TALL - 22}" height="${TALL + 44}" rx="26" fill="#C9F0FF" stroke="#F4FDFF" stroke-width="6"/>
      <clipPath id="${ID}-sky"><rect class="lid" x="-700" width="2400"/></clipPath><rect class="skypane" x="-24" rx="26" fill="#C9F0FF" stroke="#F4FDFF" stroke-width="6" opacity=".62"/>
      <g id="${ID}-deck" clip-path="url(#${ID}-sky)"><g id="${ID}-half" clip-path="url(#${ID}-fold)"><rect x="4" y="-8" width="600" height="17" rx="8" fill="#2b2657" opacity=".16"/><g class="whirl"><g ${tail}>${of('ladder', 'load', 'pipe')}${v.body}${of('driver')}${of('wheel')}</g></g></g>
      <use class="twin" href="#${ID}-half"/></g>
      <g class="upper"><use href="#${ID}-deck"/></g>
      <g clip-path="url(#${ID}-pane)"><g class="glare"><path d="M40 -300L110 -300L-30 40L-100 40ZM136 -300L160 -300L20 40L-4 40Z" fill="#fff" opacity=".34"/></g></g>`)
    this.front.draw(`<clipPath id="${ID}-onfold"><rect class="clip" x="-40" y="-340" width="10"/></clipPath><g id="${ID}-one" clip-path="url(#${ID}-onfold)"><g class="whirl"><g ${tail}><use class="one"/></g></g></g><use class="twin" href="#${ID}-one"/>`)
    this.one = { use: this.front.$<SVGUseElement>('.one')!, clip: this.front.$<SVGRectElement>('.clip')!, whirl: this.front.$<SVGGElement>('.whirl')!, twin: this.front.$<SVGUseElement>('.twin')!, part: -1 }
    const q = <T extends SVGElement>(s: string) => this.root.$<T>(s)!
    this.clip = q('.clip'); this.whirlG = q('.whirl'); this.twin = q('.twin'); this.pane = q('.pane'); this.glare = q('.glare'); this.glareClip = q('.paneclip')
    this.lid = q('.lid'); this.upper = q('.upper'); this.upperPane = q('.skypane')
    const fold = this.k * LEN
    this.live = v.parts.map((part, i) => {
      const u = fromOuter(part, this.half.end), on = Math.abs(fold - u) <= part.half
      return { part, u, g: q<SVGGElement>(`[data-p="${i}"]`), lean: on ? 1 : 0, on, side: 1, rot: 0, dy: 0, sx: 1, sy: 1, passed: u < fold + part.half }
    })
    this.frame(0, this.g.clock.now)
  }
  show(half: Half, k: number, load = this.load): void { this.half = { ...half }; this.load = load; this.k = clamp(k, KMIN, KMAX); this.look = this.rest; this.rebuild() }
  set visible(v: boolean) { this.root.visible = this.front.visible = v }
  get visible(): boolean { return this.root.visible }
  /** In its place at the mirror, not driving in or out. */
  get stands(): boolean { return this.visible && Math.abs(this.fx.slide) < 20 }

  /** The fold moves. Parts lean onto it or spring free, each with its own note. */
  setK(k: number): void {
    this.k = clamp(k, KMIN, KMAX)
    const fold = this.k * LEN
    for (const p of this.live) {
      const d = fold - p.u, on = p.part.half > 0 && Math.abs(d) <= p.part.half, passed = d > -p.part.half
      if (on !== p.on) {
        p.on = on; p.side = Math.sign(d) || 1
        void this.g.tween(p, { lean: on ? 1 : 0 }, { d: on ? 0.22 : 0.55, ease: on ? 'back' : 'elastic' })
        if (p.part.kind !== 'wheel') { p.rot = on ? -12 : 16; void this.g.tween(p, { rot: 0 }, { d: 0.7, ease: 'elastic' }) }
        if (!on) this.g.sfx('boing', { pitch: 1.5 + this.k, vol: 0.35 })
      }
      if (passed !== p.passed) {
        p.passed = passed
        const n = this.live.filter(x => x.passed).length
        this.g.sfx('click', { pitch: 0.8 + n * 0.1 })
        this.g.note('marimba', 55 + SCALE[Math.min(n, 9)], { vol: 0.5 })
      }
    }
  }
  private offset(p: Live): number {
    const d = this.k * LEN - p.u
    return clamp(p.on ? d : p.side * p.part.half, -p.part.half, p.part.half) * p.lean
  }
  private frame(dt: number, now: number): void {
    if (!this.root.visible) return
    const f = this.fx, w = this.k * LEN, tail = this.half.end === 'tail', n2 = (v: number) => +v.toFixed(2)
    this.clip.setAttribute('width', String(n2(w + 40.5)))
    const c = w / 2, s = Math.cos(f.turn), purr = Math.sin(now * 23) * 0.7 * f.quake
    this.whirlG.setAttribute('transform', `translate(${n2(c)} ${n2(-f.up + purr)}) scale(${n2(Math.sign(s || 1) * Math.max(0.04, Math.abs(s)) * (1 + f.flat * 0.3))} ${n2(1 - f.flat)}) translate(${n2(-c)} 0)`)
    this.twin.setAttribute('transform', `translate(${n2(w * 2)} 0) scale(-1 1)`)
    const sky = this.sky ?? -900, up = this.sky == null ? 'none' : ''
    this.lid.setAttribute('y', String(n2(sky))); this.lid.setAttribute('height', String(n2(80 - sky)))
    this.upper.setAttribute('transform', `translate(0 ${n2(2 * sky)}) scale(1 -1)`)
    this.upper.style.display = this.upperPane.style.display = up
    this.upperPane.setAttribute('y', String(n2(2 * sky - 22))); this.upperPane.setAttribute('width', String(n2(2 * w + 48))); this.upperPane.setAttribute('height', String(n2(22 - sky)))
    for (const r of [this.pane, this.glareClip]) { r.setAttribute('x', String(n2(w))); r.setAttribute('width', String(n2(w + 26))) }
    this.pane.setAttribute('opacity', String(0.62 * f.glass))
    this.glare.setAttribute('transform', `translate(${n2(w * 1.35 + 150 + Math.sin(now * 0.7) * 26)} 0)`)
    this.glare.setAttribute('opacity', String(f.glass))
    for (const p of this.live) {
      const off = this.offset(p), x = tail ? LEN - p.u - off : p.u + off
      const roll = p.part.r ? (off / p.part.r) * 57.3 : 0, nod = p.part.kind === 'driver' ? Math.sin(now * 2.2) * 2.2 : 0
      p.g.setAttribute('transform', `translate(${n2(x)} ${n2(p.part.y + p.dy + (p.part.kind === 'driver' ? Math.sin(now * 4.4) * 0.8 : 0))}) rotate(${n2(p.rot + (tail ? -roll : roll) + nod)}) scale(${n2(p.sx * (p.part.kind === 'ladder' ? 1 + 0.15 * p.lean : 1))} ${n2(p.sy)})`)
    }
    this.foremost(w)
    if (dt && this.fx.quake < 1) this.fx.quake = Math.min(1, this.fx.quake + dt)
  }

  /** Keeps the copy in front of the pole in step: the head of whoever sits on the fold, or the ladder down to the roof. */
  private foremost(w: number): void {
    const o = this.one!, i = this.sky == null && !this.veiled ? this.live.findIndex(p => p.on && (p.part.kind === 'driver' || p.part.kind === 'ladder')) : -1
    if (i !== o.part) { o.part = i; this.front.alpha = i < 0 ? 0 : 1; if (i >= 0) o.use.setAttribute('href', `#${ID}-part${i}`) }
    if (i < 0) return
    const { kind, y } = this.live[i].part, foot = kind === 'ladder' ? y - 8 : this.half.id === 'tractor' ? y + 8 : y + 41
    o.clip.setAttribute('width', (w + 40.5).toFixed(2)); o.clip.setAttribute('height', String(foot + 340))
    o.whirl.setAttribute('transform', this.whirlG.getAttribute('transform')!)
    o.twin.setAttribute('transform', this.twin.getAttribute('transform')!)
  }

  // ------------------------------------------------------------ what can happen to it

  /** The blue crank: everything whirls round and the other end comes out. Same length. */
  async whirl(): Promise<void> {
    const half: Half = { id: this.half.id, end: this.half.end === 'nose' ? 'tail' : 'nose' }
    this.fx.up = 0
    void this.g.tween(this.fx, { up: 46 }, { d: 0.2 }).then(() => this.g.tween(this.fx, { up: 0 }, { d: 0.3, ease: 'bounce' }))
    await this.g.tween(this.fx, { turn: Math.PI / 2 }, { d: 0.09, ease: 'linear' })
    this.show(half, this.k)
    await this.g.tween(this.fx, { turn: Math.PI * 4 }, { d: 0.4, ease: 'out' })
    this.fx.turn = 0
  }
  /** The tyres: it squats, bounces up and comes down as another vehicle. Same length, same end. */
  async swap(id: Half['id'], load: Load): Promise<void> {
    await this.g.tween(this.fx, { flat: 0.35 }, { d: 0.08 })
    void this.g.tween(this.fx, { flat: -0.18, up: 90 }, { d: 0.16 })
    await this.g.wait(0.13)
    this.show({ id, end: this.half.end }, this.k, load)
    const L = this.L
    for (const s of [0.5, 1.5]) this.g.burst(L.ox + this.k * LEN * L.S * s, L.gy - 90 * L.S, { n: 7, power: 320, size: 18 })
    await this.g.tween(this.fx, { up: 0, flat: 0 }, { d: 0.15, ease: 'in' })
    this.fx.flat = 0.24
    await this.g.tween(this.fx, { flat: 0 }, { d: 0.5, ease: 'elastic' })
  }
  /** Drives in from the left and brakes. */
  async arrive(d = 0.5): Promise<void> {
    this.visible = true
    this.fx.slide = -(this.k * LEN * 2 * this.L.S + 260)
    this.fx.glass = 0
    await this.g.tween(this.fx, { slide: 0 }, { d, ease: 'back', onUpdate: () => this.place() })
  }
  async leave(d = 0.3): Promise<void> {
    await this.g.tween(this.fx, { slide: -(this.k * LEN * 2 * this.L.S + 260) }, { d, ease: 'in', onUpdate: () => this.place() })
    this.visible = false
  }
  /** The glass flashes as the mirror stands on the floor again. */
  glass(on = true): void { void this.g.tween(this.fx, { glass: on ? 1 : 0 }, { d: 0.2 }) }
  settle(): void { this.fx.slide = 0; this.fx.glass = 1; this.fx.up = 0; this.fx.turn = 0; this.place() }
  thump(): void { this.fx.flat = 0.12; void this.g.tween(this.fx, { flat: 0 }, { d: 0.6, ease: 'elastic' }) }

  /** What lies under this stage point, on either side of the mirrors. */
  partAt(p: { x: number; y: number }): Live | 'body' | null {
    const L = this.L, w = this.k * LEN
    let x = (p.x - L.ox) / L.S, y = (p.y - L.gy) / L.S
    if (this.sky != null && y < this.sky) y = 2 * this.sky - y
    if (x > w) x = 2 * w - x
    if (x < -20 || y > 20) return null
    return [...this.live].sort((a, b) => FIRST.indexOf(a.part.kind) - FIRST.indexOf(b.part.kind)).find(l => covers(l.part, x - l.u - this.offset(l), y - l.part.y)) ?? (y > -175 ? 'body' : null)
  }
  /** Touching a part: horn, spin, or its own little sound. Restarts, never stacks. */
  poke(l: Live | 'body'): void {
    const { g } = this
    if (l === 'body') { this.thump(); g.sfx('knock', { pitch: 0.8 }); return }
    switch (l.part.kind) {
      case 'wheel': l.rot = -540; l.dy = -10; void g.tween(l, { rot: 0, dy: 0 }, { d: 0.9 }); g.sfx('zip', { pitch: 0.7, vol: 0.7 }); break
      case 'driver': l.sy = 0.78; l.sx = 1.16; void g.tween(l, { sx: 1, sy: 1 }, { d: 0.6, ease: 'elastic' }); this.mood({ mood: 'joy' }, 0.9); horn(g, this.half.id, 1); break
      case 'ladder': l.rot = 14; void g.tween(l, { rot: 0 }, { d: 0.8, ease: 'elastic' }); [0, 1, 2, 3].forEach(i => g.note('marimba', 72 + i * 4, { vol: 0.3, delay: i * 0.05 })); break
      case 'pipe': l.sy = 0.7; void g.tween(l, { sy: 1 }, { d: 0.6, ease: 'elastic' }); g.sfx('pop', { pitch: 0.5 }); this.puff(l); break
      case 'load': l.dy = -34; l.rot = 6; void g.tween(l, { dy: 0, rot: 0 }, { d: 0.5, ease: 'bounce' }); loadSound(g, this.load); break
    }
  }
  private puff(l: Live): void {
    const L = this.L, w = this.k * LEN
    for (const x of l.u < w ? [l.u, 2 * w - l.u] : []) this.g.burst(L.ox + x * L.S, L.gy + (l.part.y - 70) * L.S, { n: 3, shape: 'bubble', colors: ['#fff', P.cream], gravity: -260, power: 60, size: 34, life: 1 })
  }
  /** Everybody at the wheel makes this face for a while. */
  mood(o: RustemLook, sec = 0): void {
    this.look = o
    this.live.forEach(l => { if (l.part.kind === 'driver') setMarkup(l.g, l.part.art(o)) })
    this.moodOff?.(); this.moodOff = null
    if (sec) this.moodOff = this.g.after(sec, () => this.mood(this.rest))
  }
  /** The face they fall back to. */
  rest: RustemLook = {}
}
const HORN = { lorry: 53, fire: 60, tractor: 48 } as const
/** One brass note; a real pair honks in thirds. */
export function horn(g: Game, id: Half['id'], voices: number, o: { dur?: number; vol?: number; up?: number } = {}): void {
  for (let i = 0; i < voices; i++) g.note('brass', HORN[id] + (o.up ?? 0) + [0, 4, 7][i], { dur: o.dur ?? 0.32, vol: o.vol ?? 0.3 })
}
export function loadSound(g: Game, load: Load): void {
  if (load === 'bass') [36, 43, 40].forEach((n, i) => g.note('bass', n, { vol: 0.6, delay: i * 0.13, dur: 0.4 }))
  else [0, 0.09, 0.2].forEach((d, i) => g.note('tom', 50 + i * 4, { vol: 0.5, delay: d }))
}
