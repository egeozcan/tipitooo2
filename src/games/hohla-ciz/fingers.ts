import type { Game, Pt } from '../../kit'

/** A thing beside the glass that sinks under a finger and acts when it is let go. */
export interface Control {
  /** Touch area on the stage: x, y, width, height. */
  area: () => readonly [number, number, number, number]
  sink?: (down: boolean) => void
  act: () => void
  /** For the mitten: it can also be pulled off its hook. */
  pull?: (p: Pt) => void
}
interface Contact {
  id: number; from: Pt; p: Pt; at: number
  /** Last real movement, measured from an anchor so that a trembling palm counts as still. */
  anchor: Pt; movedAt: number; far: number
  control: Control | null; pulling: boolean
  /** Glass points since it touched the pane, until it has the line. */
  path: Pt[] | null
  /** Its dot under construction; a palm's dot fogs over again. */
  dot: { x: number; y: number; r: number; gone: boolean } | null
  /** It has landed on the mitten that lies on the pane. */
  mitten: boolean
  owner: boolean; inside: boolean
  /** End of the line drawn so far: halfway to the last point, so that the line bends smoothly round it. */
  tail: Pt; last: Pt
}
export interface Hands {
  toGlass: (p: Pt) => Pt
  onGlass: (glass: Pt) => boolean
  controls: () => readonly Control[]
  /** Any finger, anywhere. */
  touched: (p: Pt, glass: Pt | null, control: Control | null) => void
  begin: (p: Pt) => void
  line: (a: Pt, b: Pt) => void
  end: (p: Pt) => void
  dot: (p: Pt) => void
  /** Radius of the mark a still finger leaves, or 0 when taps do not draw. */
  dotSize: () => number
  /** Whether the mitten lies there, waiting for a hand. */
  onMitten: (stage: Pt) => boolean
  /** A tap on it: take it off. */
  tapMitten: () => void
  /** The finger that wiped, or pulled the mitten along, has been lifted here. `drew` = it has been on the glass. */
  laid: (stage: Pt, drew: boolean) => void
  /** The wall, a seat, a strap. */
  wall: (p: Pt) => void
  spring: () => void
}
const STILL = 0.4
/** Held no longer than this (seconds), moved no further than that: a tap. */
const TAP = 1.2, SLIP = 30
const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y)

/**
 * All fingers on the stage at once. The kit follows one finger and lets a tap fire on touch-down; here small
 * children lean a whole hand on the window while they draw, so:
 * a finger that moves on the glass takes the line away from any that lies still, together with its path so far,
 * the blot of the still one fogs over, and controls act on release and only if nobody was drawing.
 */
export class Fingers {
  private all = new Map<number, Contact>()
  private drawnAt = -9
  constructor(private g: Game, private h: Hands) {
    // Keeps the kit's own bookkeeping (idle time, sound unlocking) going and its "nothing here" ring away.
    g.surface({})
    const off = new AbortController(), on = (type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel', fn: (e: PointerEvent) => void) =>
      g.root.addEventListener(type, e => { if (g.disposed) off.abort(); else if (!g.finished) fn(e) }, { signal: off.signal })
    on('pointerdown', e => this.down(e))
    on('pointermove', e => this.move(e))
    on('pointerup', e => { this.move(e); this.up(e, false) })
    on('pointercancel', e => this.up(e, true))
    g.onLayout(() => this.release())
  }
  get dots(): { x: number; y: number; r: number }[] { return [...this.all.values()].flatMap(c => (c.dot && c.dot.r > 1 ? [c.dot] : [])) }
  /** The finger that draws right now, on the glass. */
  get drawing(): Pt | null { for (const c of this.all.values()) if (c.owner && c.inside) return this.h.toGlass(c.p); return null }
  /** Where the mitten belongs: under the finger that draws, pulls it or has just landed, on the stage. */
  get hand(): Pt | null { const c = [...this.all.values()].find(c => c.owner || c.pulling || (c.dot && !c.dot.gone)); return c ? c.p : null }
  /** Whether a finger is on the stage and doing something. A resting hand does not count. */
  get busy(): boolean { const now = this.g.clock.now; return [...this.all.values()].some(c => now - c.movedAt < 1.2) }

  private release(): void { for (const id of [...this.all.keys()]) this.finish(id, true) }
  private down(e: PointerEvent): void {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    this.finish(e.pointerId, true)
    try { this.g.root.setPointerCapture(e.pointerId) } catch { /* the pointer is already gone */ }
    const p = this.g.toStage(e.clientX, e.clientY), q = this.h.toGlass(p), now = this.g.clock.now, inside = this.h.onGlass(q)
    const inArea = (c: Control, more: number) => { const [x, y, w, h] = c.area(); return p.x > x - more && p.x < x + w + more && p.y > y - more && p.y < y + h + more }
    const drawing = [...this.all.values()].some(o => o.owner && now - o.movedAt < STILL), mitten = !drawing && this.h.onMitten(p)
    const control = inside || mitten ? null : this.h.controls().find(c => inArea(c, 0)) ?? this.h.controls().find(c => inArea(c, 16)) ?? null
    const c: Contact = { id: e.pointerId, from: p, p, at: now, anchor: p, movedAt: now, far: 0, control, pulling: false, path: null, dot: null, mitten, owner: false, inside, tail: q, last: q }
    this.all.set(c.id, c)
    this.h.touched(p, inside ? q : null, control)
    if (control) control.sink?.(true)
    else if (inside) {
      c.path = [q]
      const r = this.h.dotSize()
      if (!drawing && !mitten && r) c.dot = { ...q, r, gone: false }
    } else if (!mitten) this.h.wall(p)
  }
  private move(e: PointerEvent): void {
    const c = this.all.get(e.pointerId)
    if (!c) return
    const list = e.type === 'pointermove' ? e.getCoalescedEvents?.() ?? [] : []
    for (const ev of list.length ? list : [e]) this.step(c, this.g.toStage(ev.clientX, ev.clientY))
  }
  private step(c: Contact, p: Pt): void {
    if (dist(p, c.p) < 0.01) return
    const q = this.h.toGlass(p), was = c.inside
    c.p = p; c.far = Math.max(c.far, dist(p, c.from))
    if (dist(p, c.anchor) > 7) { c.anchor = p; c.movedAt = this.g.clock.now }
    c.inside = this.h.onGlass(q)
    if (c.control) {
      if (c.far <= SLIP) return
      if (c.control.pull && !c.pulling) { c.pulling = true; c.control.sink?.(false) }
      if (c.pulling) c.control.pull!(p)
      // Slid off: it springs back, and the finger may draw as soon as it reaches the glass.
      if (!c.pulling) { c.control.sink?.(false); this.h.spring(); c.control = null }
      else if (c.inside) { c.control = null; c.path = [q] }
      return
    }
    if (!c.inside) { if (was && c.owner) this.stop(c); return }
    if (c.owner) { if (was) this.draw(c, q); else this.start(c, q); return }
    (c.path ??= []).push(q)
    this.claim(c)
  }
  /** Give the line to a finger that really moves, unless another one is busy drawing. */
  private claim(c: Contact): void {
    const now = this.g.clock.now, others = [...this.all.values()].filter(o => o !== c && !o.control)
    if (!c.path || c.far < (c.mitten ? SLIP : others.length ? 20 : 7) || others.some(o => (o.owner || o.dot) && now - o.movedAt < STILL)) return
    for (const o of others) { o.owner = false; if (o.dot) o.dot.gone = true }
    c.owner = true; c.dot = null
    this.start(c, c.path[0])
    for (const q of c.path.slice(1)) this.draw(c, q)
    c.path = null
  }
  private start(c: Contact, q: Pt): void { c.tail = c.last = q; this.h.begin(q); this.draw(c, q) }
  /** A curve through the middles of the steps: a quick finger sends few points, but no child draws corners. */
  private draw(c: Contact, q: Pt): void {
    this.drawnAt = this.g.clock.now
    const a = c.tail, m = c.last, b = { x: (m.x + q.x) / 2, y: (m.y + q.y) / 2 }, n = Math.max(1, Math.ceil(dist(a, b) / 16))
    let from = a
    for (let i = 1; i <= n; i++) {
      const t = i / n, u = 1 - t, to = { x: u * u * a.x + 2 * u * t * m.x + t * t * b.x, y: u * u * a.y + 2 * u * t * m.y + t * t * b.y }
      this.h.line(from, to); from = to
    }
    c.tail = b; c.last = q
  }
  private stop(c: Contact): void { this.h.line(c.tail, c.last); this.h.end(c.last) }
  private up(e: PointerEvent, cancelled: boolean): void { this.finish(e.pointerId, cancelled) }
  private finish(id: number, cancelled: boolean): void {
    const c = this.all.get(id)
    if (!c) return
    this.all.delete(id)
    const now = this.g.clock.now
    if (c.control) {
      c.control.sink?.(false)
      if (c.pulling) this.h.laid(c.p, false)
      else if (!cancelled && now - c.at < TAP && c.far <= SLIP && this.drawnAt < c.at - 0.3) c.control.act()
      else this.h.spring()
    } else if (c.mitten && !c.owner) { if (!cancelled && now - c.at < TAP && c.far <= SLIP && this.drawnAt < c.at) this.h.tapMitten() } else {
      if (c.owner) { if (c.inside) this.stop(c) } else if (c.dot && !c.dot.gone) this.h.dot({ x: c.dot.x, y: c.dot.y }); else if (!c.pulling) return
      this.h.laid(c.p, true)
    }
  }
  tick(dt: number): void {
    for (const c of this.all.values()) {
      if (c.dot?.gone) c.dot.r = Math.max(0, c.dot.r - dt * 90)
      if (c.path && !c.owner && c.inside) this.claim(c)
    }
  }
}
