import { C, cut, type Game, type Move, type Sprite } from '../../kit'
import { crumb, shapeOf, type Shape } from './dough'
import type { UstaSpot } from './layout'
import { P } from './palette'
import type { Wall } from './wall'
import { pencil, portrait } from './ustaArt'

/** What a throw will do: the shape it ends in and how many sets the gözleme touches, Naciye's own included. */
export interface Plan { shape: Shape; touches: number }

/** What would happen if Naciye threw now. She throws to the right along her own row. */
export function outcome(wall: Wall): Plan {
  const n = wall.find('naciye', 'body'), last = n && wall.at(wall.cols - 1, n.row)
  if (!last) return { shape: 'flat', touches: 1 }
  return { shape: shapeOf(last.who, last.part), touches: wall.cols - n.col }
}
export const same = (a: Plan, b: Plan, path: boolean): boolean => a.shape === b.shape && (!path || a.touches === b.touches)

/** Every plan that the people on the wall can carry out. The second moustache needs loose legs, and stays a secret until it was seen. */
export function possible(wall: Wall, moustache: boolean): Plan[] {
  const out: Plan[] = [{ shape: 'flat', touches: 1 }]
  const others = new Set(wall.pieces.filter(p => p.part !== 'legs' && p.who !== 'naciye').map(p => shapeOf(p.who)))
  if (moustache && wall.free) others.add('tache')
  for (const shape of others) for (let touches = 2; touches <= wall.cols; touches++) out.push({ shape, touches })
  return out
}
/** The next thing to put somewhere else for this plan, or null when Naciye may throw. */
export function towards(plan: Plan, wall: Wall, path: boolean): Move | null {
  const n = wall.find('naciye', 'body')!, end = wall.cols - 1, col = plan.shape === 'flat' ? end : wall.cols - plan.touches
  if (n.col !== col && (path || plan.shape === 'flat' || n.col === end)) return { drag: [n.s.sprite, wall.at(col, n.row)!.s.sprite] }
  const there = wall.at(end, n.row)!
  if (shapeOf(there.who, there.part) === plan.shape) return null
  const want = wall.pieces.find(p => p !== there && p !== n && shapeOf(p.who, p.part) === plan.shape)
  return want ? { drag: [want.s.sprite, there.s.sprite] } : null
}

/** Naciye's drawing of what she is up to, pinned up behind Nuri Usta's back. Turns into a photo when it comes true. */
export class Drawing {
  readonly s: Sprite
  plan: Plan
  done = false
  constructor(private g: Game, plan: Plan, private path: boolean, private spot: () => UstaSpot) {
    this.plan = plan
    this.s = g.add('', { layer: 'back', hitRect: [-64, -72, 128, 144] })
    g.onLayout(() => { if (!this.s.removed) { const p = this.spot(); this.s.stop(); this.s.at(p.x, p.y); this.s.rot = -4; this.s.scale = p.s } })
    this.draw()
    g.tap(this.s, () => this.flutter())
    void this.appear()
  }
  private async appear(): Promise<void> {
    const { s, g } = this, y = s.y, k = s.scale
    s.scale = 0.2 * k; s.y = y + 60; s.rot = 40
    g.sfx('rustle')
    await s.to({ scale: k, y, rot: -4 }, { d: 0.45, ease: 'back' })
  }
  redraw(plan: Plan): void {
    if (this.done || same(plan, this.plan, true)) return
    this.plan = plan
    this.draw()
    this.g.sfx('rustle', { vol: 0.6 }); void this.s.squash(0.12)
  }
  private draw(): void {
    const { shape, touches } = this.plan, photo = this.done
    // The dotted path bumps once for every set on the way.
    let way = ''
    if (this.path) {
      const w = 24, x0 = -(touches * w) / 2
      for (let i = 0; i < touches; i++) for (let k = 0; k <= 4; k++) { const t = k / 5; way += `<circle cx="${(x0 + (i + t) * w).toFixed(1)}" cy="${(56 - Math.sin(Math.PI * t) * 15).toFixed(1)}" r="3" fill="${P.doughSpot}"/>` }
      way = `<path d="M-54 36H54" stroke="#E4D3B4" stroke-width="3" stroke-linecap="round"/>${way}<g transform="translate(${x0 + touches * w} 55)">${crumb(8)}</g>`
    }
    // With a path below there is less room: everything stays above its line, a scarf with a shorter end.
    const [k, y] = (this.path ? { flat: [0.6, -18], beret: [0.55, -5], spin: [0.52, -5], scarf: [0.54, -27], chimney: [0.5, -1], tache: [0.6, -20] }
      : { flat: [0.7, 0], beret: [0.7, 12], spin: [0.7, 18], scarf: [0.62, -13], chimney: [0.62, 18], tache: [0.7, -2] })[shape]
    this.s.draw(
      cut.rect(-62, -70, 124, 140, 5, photo ? C.snow : '#FFF3D6', { sh: 6 }) +
      (photo ? `<rect x="-54" y="-62" width="108" height="${this.path ? 92 : 124}" fill="${P.sky}"/>` : '<path d="M-52 -58H40M-52 60H30" stroke="#F0DFBC" stroke-width="3" stroke-linecap="round"/>') +
      `<g transform="translate(0 ${y}) scale(${k})">${portrait(shape, photo ? undefined : pencil, this.path ? 0.42 : 1)}</g>${way}` +
      // Taped at the corner, clear of whatever he wears.
      `<g transform="translate(-50 -60) rotate(-44)"><rect x="-22" y="-9" width="44" height="18" fill="${C.marigold}" opacity=".85"/></g>`)
  }
  flutter(): void { this.g.sfx('rustle'); void this.s.wobble(14); void this.s.pop(1.12) }
  /** Şak! */
  develop(): void {
    if (this.done) return
    this.done = true
    const { g, s } = this
    g.sfx('click'); g.sfx('sparkle'); g.sfx('snap', { pitch: 0.8 })
    g.fx.ring(s.x, s.y, 170, C.snow, 0.5)
    this.draw()
    void s.pop(1.35); void s.wobble(10)
    g.burst(s.x, s.y, { n: 16, shape: ['star', 'paper'], power: 340 })
  }
  async leave(): Promise<void> {
    await this.s.to({ y: this.s.y + 40, rot: 30, alpha: 0 }, { d: 0.3, ease: 'in' })
    this.s.remove()
  }
}
