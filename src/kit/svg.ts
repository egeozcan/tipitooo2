import { ease, type Clock, type TweenOpts } from './clock'
import { C } from './color'

export const NS = 'http://www.w3.org/2000/svg'

/** Create one SVG element. */
export function el<K extends keyof SVGElementTagNameMap>(
  tag: K, attrs: Record<string, string | number> = {}, parent?: Element,
): SVGElementTagNameMap[K] {
  const e = document.createElementNS(NS, tag)
  for (const k in attrs) e.setAttribute(k, String(attrs[k]))
  parent?.appendChild(e)
  return e
}
/** Parse SVG markup into one `<g>`. */
export function fromMarkup(markup: string): SVGGElement {
  const t = document.createElementNS(NS, 'svg')
  t.innerHTML = `<g>${markup}</g>`
  return t.firstElementChild as SVGGElement
}
/** Replace the contents of an element with new markup. It always builds everything anew: for something that is drawn in every frame, remember the last markup and leave it alone while it is the same, or move it with a transform. */
export function setMarkup(target: Element, markup: string): void {
  target.replaceChildren(...fromMarkup(markup).childNodes)
}

export interface SpriteOpts {
  x?: number; y?: number; rot?: number; scale?: number; sx?: number; sy?: number; alpha?: number
  /** Radius of an invisible circle that enlarges the touch area. At least 55 for anything touchable. */
  hit?: number
  /** Invisible rectangular touch area `[x, y, w, h]` in local coordinates. */
  hitRect?: [number, number, number, number]
  /** Decoration: touches pass through to whatever is below. */
  inert?: boolean
  /** Insert behind the existing children of the parent. */
  back?: boolean
}
export interface SpriteGoal { x?: number; y?: number; rot?: number; scale?: number; sx?: number; sy?: number; alpha?: number }

let spriteId = 0
const f2 = (v: number) => +v.toFixed(2)
const f4 = (v: number) => +v.toFixed(4)

/**
 * A movable group of SVG shapes. `x`, `y`, `rot` (degrees), `scale`, `sx`, `sy`, `alpha` are plain
 * properties that can be set or tweened with `to()`. Draw the artwork centred on 0,0.
 */
export class Sprite {
  readonly el: SVGGElement
  /** Inner group that holds the artwork. Pops and idle loops animate this one, so they never fight `to()`. */
  readonly art: SVGGElement
  readonly id = ++spriteId
  /** Free slot for the game's own data. */
  data: any = {}
  /** True while a child is dragging it. */
  held = false
  removed = false
  private _x: number; private _y: number; private _r: number; private _sx: number; private _sy: number; private _a: number
  private f = { s: 1, sx: 1, sy: 1, r: 0, dx: 0, dy: 0, ls: 1, lsx: 1, lsy: 1, lr: 0, ldy: 0 }
  private loopStop: (() => void) | null = null
  private flat = false

  constructor(readonly clock: Clock, parent: Element | Sprite, markup = '', o: SpriteOpts = {}) {
    this.el = el('g')
    this.art = markup ? fromMarkup(markup) : el('g')
    this.el.appendChild(this.art)
    if (o.hit) this.setHit(o.hit)
    if (o.hitRect) this.setHit(o.hitRect)
    if (o.inert) this.el.setAttribute('pointer-events', 'none')
    this._x = o.x ?? 0; this._y = o.y ?? 0; this._r = o.rot ?? 0
    this._sx = o.sx ?? o.scale ?? 1; this._sy = o.sy ?? o.scale ?? 1
    this._a = 1
    this.apply()
    if (o.alpha != null) this.alpha = o.alpha
    const p = parent instanceof Sprite ? parent.art : parent
    if (o.back) p.insertBefore(this.el, p.firstChild)
    else p.appendChild(this.el)
  }

  /** Invisible touch area: a radius, or `[x, y, w, h]` in local coordinates. Replaces the earlier one; `null` removes it. */
  setHit(area: number | [number, number, number, number] | null): void {
    for (const n of this.el.querySelectorAll(':scope > [data-hit]')) n.remove()
    if (typeof area === 'number') el('circle', { r: area, fill: 'transparent', 'data-hit': '' }, this.el)
    else if (area) el('rect', { x: area[0], y: area[1], width: area[2], height: area[3], fill: 'transparent', 'data-hit': '' }, this.el)
  }
  private apply(): void {
    // A scale of exactly 0 makes Safari drop hit testing for siblings; keep it barely above.
    const nz = (v: number) => (Math.abs(v) < 0.0005 ? 0.0005 : f4(v))
    this.el.setAttribute('transform', `translate(${f2(this._x)} ${f2(this._y)}) rotate(${f2(this._r)}) scale(${nz(this._sx)} ${nz(this._sy)})`)
  }
  private applyFx = (): void => {
    const f = this.f
    this.art.setAttribute('transform',
      `translate(${f2(f.dx)} ${f2(f.dy + f.ldy)}) rotate(${f2(f.r + f.lr)}) scale(${f4(f.s * f.ls * f.sx * f.lsx)} ${f4(f.s * f.ls * f.sy * f.lsy)})`)
  }
  get x() { return this._x } set x(v) { this._x = v; this.apply() }
  get y() { return this._y } set y(v) { this._y = v; this.apply() }
  get rot() { return this._r } set rot(v) { this._r = v; this.apply() }
  get sx() { return this._sx } set sx(v) { this._sx = v; this.apply() }
  get sy() { return this._sy } set sy(v) { this._sy = v; this.apply() }
  get scale() { return this._sx } set scale(v) { this._sx = this._sy = v; this.apply() }
  get alpha() { return this._a }
  set alpha(v) { this._a = v; this.el.setAttribute('opacity', String(Math.max(0, Math.min(1, +v.toFixed(3))))) }
  get visible() { return this.el.style.display !== 'none' }
  set visible(v) { this.el.style.display = v ? '' : 'none' }
  get touchable(): boolean { return this.el.getAttribute('pointer-events') !== 'none' }
  /** false = touches pass through. */
  set touchable(v: boolean) { v ? this.el.removeAttribute('pointer-events') : this.el.setAttribute('pointer-events', 'none') }

  /** Jump to a position. */
  at(x: number, y: number): this {
    if (this.clock.relaying) { this.endLeap(); this.clock.stop(this, ['x', 'y']) }
    this._x = x; this._y = y; this.apply(); return this
  }
  /** Tween position, `rot`, `scale`, `sx`, `sy` or `alpha`. Resolves when it arrives. */
  to(goal: SpriteGoal, o: TweenOpts = {}): Promise<void> {
    if (goal.x != null || goal.y != null) this.endLeap()
    return this.clock.tween(this as Sprite, goal, o)
  }
  private leaping: { t: number } | null = null
  private endLeap(): void { if (this.leaping) { const p = this.leaping; this.leaping = null; this.clock.stop(p) } }
  /** Jump to a point in an arc. Turning and growing with `to()` can go on meanwhile; a newer movement or a grab ends the leap. */
  async leap(x: number, y: number, o: { d?: number; height?: number } = {}): Promise<void> {
    this.endLeap()
    this.clock.stop(this, ['x', 'y'])
    const d = o.d ?? 0.55, h = o.height ?? 120, x0 = this._x, y0 = this._y, p = (this.leaping = { t: 0 })
    await this.clock.tween(p, { t: 1 }, {
      d, ease: 'linear',
      onUpdate: () => { if (!this.removed) this.at(x0 + (x - x0) * p.t, y0 + (y - y0) * p.t - Math.sin(p.t * Math.PI) * h) },
    })
    if (this.leaping !== p) return
    this.leaping = null
    void this.squash(0.2)
  }
  /** Stop all movement where it is. */
  stop(): this { this.endLeap(); this.clock.stop(this); return this }
  /** The kit's own: a finger takes over. Fading in or out goes on. */
  seize(): void { this.endLeap(); this.clock.stop(this, ['x', 'y', 'rot', 'scale', 'sx', 'sy']) }
  /** The kit's own: its size at rest, also while it is still growing. */
  get restScale(): number { const to = this.clock.heading(this, 'scale'); return to && to > 0.05 ? to : this._sx }
  toFront(): this { this.el.parentNode?.appendChild(this.el); return this }
  toBack(): this { const p = this.el.parentNode; p?.insertBefore(this.el, p.firstChild); return this }
  /** Move into another parent. Local coordinates stay the same. */
  moveTo(parent: Element | Sprite): this { (parent instanceof Sprite ? parent.art : parent).appendChild(this.el); return this }
  /** Replace the artwork. Handlers and position stay. */
  draw(markup: string): this { setMarkup(this.art, markup); return this }
  /** First element inside the artwork that matches a selector, e.g. `sprite.$('.eye')`. */
  $<T extends SVGElement = SVGElement>(sel: string): T | null { return this.art.querySelector<T>(sel) }

  // --- Short reactions. They animate the inner art, so they can overlap any `to()` and be spammed. ---
  private fx(goal: Partial<Sprite['f']>, d: number, e: TweenOpts['ease'] = 'out') {
    return this.clock.tween(this.f, goal, { d, ease: e, onUpdate: this.applyFx })
  }
  /** Quick swell: "you touched me". */
  pop(amount = 1.18): Promise<void> { this.f.s = amount; return this.fx({ s: 1 }, 0.5, 'elastic') }
  /** Flatten and spring back. Negative amounts stretch tall. */
  squash(amount = 0.25): Promise<void> {
    this.f.sx = 1 + amount; this.f.sy = 1 - amount
    return this.fx({ sx: 1, sy: 1 }, 0.6, 'elastic')
  }
  /** Rotate back and forth: a friendly "hmm". */
  wobble(deg = 12): Promise<void> { this.f.r = deg; return this.fx({ r: 0 }, 0.8, 'elastic') }
  /** Side-to-side shake. */
  shake(amount = 14): Promise<void> { this.f.dx = amount; return this.fx({ dx: 0 }, 0.6, 'elastic') }
  /** Jump on the spot. */
  async hop(height = 60, d = 0.45): Promise<void> {
    await this.fx({ dy: -height }, d * 0.45, 'out')
    await this.fx({ dy: 0 }, d * 0.55, ease.in)
    void this.squash(0.18)
  }
  /** Endless gentle idle motion that overlaps everything else. Stop it with `calm()`. */
  idle(kind: 'bob' | 'sway' | 'breathe' | 'pulse' = 'breathe', amount = 1, period = 2.4): this {
    this.loopStop?.()
    let t = ((this.id * 0.37) % 1) * period
    this.loopStop = this.clock.tick(dt => {
      t += dt
      const w = Math.sin((t / period) * Math.PI * 2), f = this.f
      if (kind === 'bob') f.ldy = w * 7 * amount
      else if (kind === 'sway') f.lr = w * 4 * amount
      else if (kind === 'breathe') { f.lsy = 1 + w * 0.025 * amount; f.lsx = 1 - w * 0.018 * amount }
      else f.ls = 1 + (w * 0.5 + 0.5) * 0.09 * amount
      this.applyFx()
    })
    return this
  }
  calm(): this {
    this.loopStop?.(); this.loopStop = null
    void this.fx({ ls: 1, lsx: 1, lsy: 1, lr: 0, ldy: 0 }, 0.2)
    return this
  }
  /** Position in stage units, also for sprites nested in a moved, scaled or rotated parent. */
  center(): { x: number; y: number } {
    const svg = this.el.ownerSVGElement
    if (!svg || this.el.parentNode?.parentNode === svg) return { x: this._x, y: this._y }
    const a = svg.getScreenCTM(), b = this.el.getScreenCTM()
    if (!a || !b) return { x: this._x, y: this._y }
    const m = a.inverse().multiply(b)
    return { x: m.e, y: m.f }
  }
  remove(): void {
    if (this.removed) return
    this.removed = true
    this.loopStop?.()
    this.stop(); this.clock.stop(this.f)
    this.el.remove()
  }
}

// ---------------------------------------------------------------------------------------------
// Paper-cut drawing helpers. All return SVG markup strings, so they compose in template strings.

type N = number
export type Pts = readonly (readonly [N, N])[]
export interface CutOpts {
  /** Shadow offset in units, 0 for none. Default 6. */
  sh?: number
  /** Extra attributes on the wrapping group, e.g. `class="wing"` or `transform="rotate(10)"`. */
  attrs?: string
}
const wrap = (shape: (fill: string, extra: string) => string, fill: string, o: CutOpts = {}) => {
  const sh = o.sh ?? 6
  const shadow = sh ? shape(C.ink, `opacity="0.16" transform="translate(${f2(sh * 0.35)} ${sh})"`) : ''
  return `<g ${o.attrs ?? ''}>${shadow}${shape(fill, '')}</g>`
}
/** Paper shapes with a soft offset shadow. */
export const cut = {
  path: (d: string, fill: string, o?: CutOpts) => wrap((f, x) => `<path d="${d}" fill="${f}" ${x}/>`, fill, o),
  circle: (cx: N, cy: N, r: N, fill: string, o?: CutOpts) =>
    wrap((f, x) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${f}" ${x}/>`, fill, o),
  ellipse: (cx: N, cy: N, rx: N, ry: N, fill: string, o?: CutOpts) =>
    wrap((f, x) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${f}" ${x}/>`, fill, o),
  rect: (x0: N, y0: N, w: N, h: N, r: N, fill: string, o?: CutOpts) =>
    wrap((f, x) => `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${x}/>`, fill, o),
  /** Polygon with rounded corners. */
  poly: (pts: Pts, fill: string, round = 12, o?: CutOpts) => cut.path(roundPoly(pts, round), fill, o),
  /** Thick rounded line through points. */
  line: (pts: Pts, color: string, width = 12, o?: CutOpts) => cut.stroke('M' + pts.map(p => p.join(' ')).join('L'), color, width, o),
  /** Thick rounded stroke along any path data. */
  stroke: (d: string, color: string, width = 12, o?: CutOpts) =>
    wrap((f, x) => `<path d="${d}" fill="none" stroke="${f}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`, color, o),
}

/** Path data of a polygon whose corners are rounded by `r`. */
export function roundPoly(pts: Pts, r = 12): string {
  const n = pts.length
  let d = ''
  for (let i = 0; i < n; i++) {
    const [px, py] = pts[(i - 1 + n) % n], [x, y] = pts[i], [nx, ny] = pts[(i + 1) % n]
    const a = Math.hypot(px - x, py - y) || 1, b = Math.hypot(nx - x, ny - y) || 1
    const ra = Math.min(r, a / 2), rb = Math.min(r, b / 2)
    const ax = x + ((px - x) / a) * ra, ay = y + ((py - y) / a) * ra
    const bx = x + ((nx - x) / b) * rb, by = y + ((ny - y) / b) * rb
    d += `${i ? 'L' : 'M'}${ax.toFixed(1)} ${ay.toFixed(1)}Q${f2(x)} ${f2(y)} ${bx.toFixed(1)} ${by.toFixed(1)}`
  }
  return d + 'Z'
}
/** Smooth closed (or open) curve through points, as path data. */
export function smooth(pts: Pts, closed = true, tension = 1): string {
  const n = pts.length
  if (n < 2) return ''
  const p = (i: number) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))])
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [x0, y0] = p(i - 1), [x1, y1] = p(i), [x2, y2] = p(i + 1), [x3, y3] = p(i + 2)
    const k = tension / 6
    d += `C${(x1 + (x2 - x0) * k).toFixed(1)} ${(y1 + (y2 - y0) * k).toFixed(1)} ${(x2 - (x3 - x1) * k).toFixed(1)} ${(y2 - (y3 - y1) * k).toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`
  }
  return d + (closed ? 'Z' : '')
}
/** Path data of a hand-cut looking blob around 0,0. The same `seed` gives the same blob. */
export function blob(rx: N, ry = rx, bumps = 8, wobble = 0.08, seed = 1): string {
  const pts: [N, N][] = []
  for (let i = 0; i < bumps; i++) {
    const a = (i / bumps) * Math.PI * 2
    const k = 1 + Math.sin(seed * 12.9898 + i * 78.233) * wobble
    pts.push([Math.cos(a) * rx * k, Math.sin(a) * ry * k])
  }
  return smooth(pts)
}
/** Path data of a star centred on 0,0. */
export function star(r: N, points = 5, inner = 0.5, round = r * 0.12): string {
  const pts: [N, N][] = []
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2
    const k = i % 2 ? r * inner : r
    pts.push([Math.cos(a) * k, Math.sin(a) * k])
  }
  return roundPoly(pts, round)
}
/** Path data of a heart centred on 0,0, about 2r wide. */
export const heart = (r: N): string => {
  const s = (v: number) => (v * r).toFixed(1)
  return `M0 ${s(0.95)}C${s(-0.5)} ${s(0.6)} ${s(-1.05)} ${s(0.2)} ${s(-1)} ${s(-0.3)}C${s(-0.95)} ${s(-0.8)} ${s(-0.3)} ${s(-0.95)} 0 ${s(-0.4)}C${s(0.3)} ${s(-0.95)} ${s(0.95)} ${s(-0.8)} ${s(1)} ${s(-0.3)}C${s(1.05)} ${s(0.2)} ${s(0.5)} ${s(0.6)} 0 ${s(0.95)}Z`
}
