import type { Clock } from './clock'
import { type Sprite } from './svg'
import type { Pt } from './types'

/** Switch a handler on and off, or remove it. */
export interface Control { enabled: boolean; off: () => void }
export interface Target { x: number; y: number; r: number; [key: string]: any }
export interface DragOpts<T extends Target = Target> {
  /** Drop zones in stage units. The nearest one whose radius contains the finger or the sprite's centre wins. */
  targets?: () => T[]
  /** Return true to accept. The game then places the sprite, and the drag switches itself off unless `keep`. */
  onDrop?: (target: T, cancelled: boolean) => boolean | void
  onGrab?: (pt: Pt) => void
  /** `near` is the target it would drop on now. */
  onMove?: (pt: Pt, near: T | null) => void
  /** Let go outside every target, or the touch was taken away there (`cancelled`, see onEnd): tidy up in both cases, but only a real release is a decision. */
  onMiss?: (cancelled: boolean) => void
  /** Whenever the finger lets go, before onDrop / onMiss. `cancelled`: the system took the touch away (palm, swipe, call), the child did not let go. */
  onEnd?: (cancelled: boolean) => void
  /** Where it glides back to. Default: where it was grabbed. `false`: it stays where it is dropped. */
  home?: Pt | false
  /** Limit or bend the movement: gets the wanted position (in the sprite's parent units), returns the real one. */
  limit?: (p: Pt) => Pt
  /** Scale while held. Default 1.1. */
  lift?: number
  keep?: boolean
  /** No kit sounds for grab, drop and glide back. */
  quiet?: boolean
  /** `false`: keep its place among its neighbours instead of coming to the front. */
  front?: boolean
}
export interface DragControl extends Control { home: Pt | false | undefined }
export interface HoldOpts { onStart?: () => void; onTick?: (dt: number, sec: number) => void; onEnd?: (sec: number, cancelled: boolean) => void }
export interface SurfaceOpts {
  down?: (p: Pt) => void
  /** Called for every sampled point, also those between two frames. */
  move?: (p: Pt, prev: Pt) => void
  up?: (p: Pt, cancelled: boolean) => void
  /** A finger that lands a hair's breadth (12 px) beside a touchable sprite goes to the sprite. Off by default, so that painting is never interrupted. */
  yields?: boolean
}
export interface TraceOpts {
  /** Path data in stage units, or points. */
  path: string | readonly Pt[]
  /** How far the finger may stray. Default 75. */
  tolerance?: number
  onStart?: () => void
  /** `t` goes from 0 to 1. */
  onProgress?: (t: number, p: Pt) => void
  onDone?: () => void
}
export interface Trace extends Control {
  t: number
  readonly length: number
  pointAt: (t: number) => Pt
  /** The rest of the path, ready for `nextMove`. */
  rest: () => Pt[]
}

interface Reg {
  sprite: Sprite
  tap?: { fn: () => void; last: number; ctl: Control }
  drag?: { o: DragOpts<any>; ctl: DragControl }
  hold?: { o: HoldOpts; ctl: Control }
}
interface Active {
  id: number
  kind: 'drag' | 'hold' | 'surface' | 'trace'
  reg?: Reg
  surface?: SurfaceOpts
  trace?: { move: (p: Pt) => void }
  start: Pt; last: Pt; moved: number; at: number
  /** When it last got anywhere, and where that was: a finger that only trembles is resting. */
  movedAt: number; mark: Pt
  grab?: Pt; from?: Pt; scale?: number
  end: (cancelled: boolean) => void
}
export interface InputHost {
  clock: Clock
  toStage: (cx: number, cy: number) => Pt
  sfx: (name: string, o?: { pitch?: number; vol?: number }) => void
  /** Any touch on the stage. `used` tells whether something reacted. */
  touched: (p: Pt, used: boolean) => void
}
const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y)
/** A finger that has moved less than this has only touched. */
const STILL = 14

/** One-finger input for the whole stage. A resting palm never blocks: a still finger gives way to a new one. */
export class Input {
  frozen = false
  private regs = new Map<Element, Reg>()
  private surfaces: { o: SurfaceOpts; ctl: Control }[] = []
  private traces: { near: (p: Pt) => boolean; move: (p: Pt) => void; ctl: Trace }[] = []
  private active: Active | null = null
  /** A finger that landed on the surface while another one was there. */
  private late: { id: number; p: Pt } | null = null
  private abort = new AbortController()

  constructor(private root: HTMLElement, private host: InputHost) {
    const o = { signal: this.abort.signal }
    root.addEventListener('pointerdown', this.down, o)
    root.addEventListener('pointermove', this.move, o)
    root.addEventListener('pointerup', e => this.up(e, false), o)
    root.addEventListener('pointercancel', e => this.up(e, true), o)
    // A touch is first captured by the element it landed on; moving the capture to the root fires this for that element.
    root.addEventListener('lostpointercapture', e => { if (e.target === root) this.up(e, true) }, o)
    root.addEventListener('contextmenu', e => e.preventDefault(), o)
    window.addEventListener('blur', () => this.release(), o)
    host.clock.tick(dt => {
      const a = this.active
      if (a?.kind === 'hold') a.reg!.hold!.o.onTick?.(dt, host.clock.now - a.at)
    })
  }
  /** True while a finger is doing something. A thumb that only lies on a drawing surface (no movement for 3 s) is not; whoever holds a thing always is. */
  get busy(): boolean {
    const a = this.active
    return !!a && (a.kind === 'drag' || a.kind === 'hold' || this.host.clock.now - a.movedAt < 3)
  }
  /** Let go of whatever is held. */
  release(): void { this.late = null; this.drop() }
  private drop(): void { const a = this.active; if (a) { this.active = null; a.end(true) } }
  dispose(): void { this.active = null; this.abort.abort(); this.regs.clear(); this.surfaces = []; this.traces = [] }

  private reg(s: Sprite): Reg {
    let r = this.regs.get(s.el)
    if (!r) {
      // Sprites that are gone would pile up over a long session.
      if (this.regs.size > 32) for (const [el, old] of this.regs) if (old.sprite.removed && this.active?.reg !== old) this.regs.delete(el)
      r = { sprite: s }; this.regs.set(s.el, r); s.el.classList.add('touchable')
    }
    return r
  }
  private prune(s: Sprite): void {
    const r = this.regs.get(s.el)
    if (r && !r.tap && !r.drag && !r.hold) { this.regs.delete(s.el); s.el.classList.remove('touchable') }
  }

  tap(s: Sprite, fn: () => void): Control {
    const r = this.reg(s)
    const ctl: Control = { enabled: true, off: () => { if (r.tap?.ctl === ctl) { delete r.tap; this.prune(s) } } }
    r.tap = { fn, last: -1, ctl }
    return ctl
  }
  hold(s: Sprite, o: HoldOpts): Control {
    const r = this.reg(s)
    const ctl: Control = { enabled: true, off: () => { if (r.hold?.ctl === ctl) { delete r.hold; this.prune(s) } } }
    r.hold = { o, ctl }
    return ctl
  }
  drag<T extends Target>(s: Sprite, o: DragOpts<T>): DragControl {
    const r = this.reg(s)
    const ctl: DragControl = { enabled: true, home: o.home, off: () => { if (r.drag?.ctl === ctl) { delete r.drag; this.prune(s) } } }
    r.drag = { o, ctl }
    return ctl
  }
  surface(o: SurfaceOpts): Control {
    const entry = { o, ctl: { enabled: true, off: () => { this.surfaces = this.surfaces.filter(x => x !== entry) } } as Control }
    this.surfaces.push(entry)
    return entry.ctl
  }
  trace(o: TraceOpts): Trace {
    const tol = o.tolerance ?? 75, pts: Pt[] = []
    if (typeof o.path === 'string') {
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path')
      p.setAttribute('d', o.path)
      const len = p.getTotalLength(), n = Math.max(2, Math.ceil(len / 8))
      for (let i = 0; i <= n; i++) { const q = p.getPointAtLength((len * i) / n); pts.push({ x: q.x, y: q.y }) }
    } else {
      for (let i = 0; i < o.path.length - 1; i++) {
        const a = o.path[i], b = o.path[i + 1], n = Math.max(1, Math.ceil(dist(a, b) / 8))
        for (let j = 0; j < n; j++) pts.push({ x: a.x + ((b.x - a.x) * j) / n, y: a.y + ((b.y - a.y) * j) / n })
      }
      pts.push(o.path[o.path.length - 1])
    }
    const cum = [0]
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(pts[i - 1], pts[i]))
    const length = cum[cum.length - 1] || 1
    let i = 0, started = false
    const ctl: Trace = {
      enabled: true, t: 0, length,
      pointAt: t => {
        const want = Math.max(0, Math.min(1, t)) * length
        let k = 0
        while (k < cum.length - 2 && cum[k + 1] < want) k++
        const f = (want - cum[k]) / (cum[k + 1] - cum[k] || 1), a = pts[k], b = pts[k + 1] ?? a
        return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }
      },
      rest: () => pts.slice(i).filter((_, k, all) => k % 5 === 0 || k === all.length - 1),
      off: () => { this.traces = this.traces.filter(x => x !== entry) },
    }
    const entry = {
      ctl,
      near: (p: Pt) => dist(p, pts[i]) < tol * 1.5,
      move: (p: Pt) => {
        if (!ctl.enabled) return
        // Look a little ahead along the path only, so that crossing lines can't be short-cut.
        let best = -1, bestD = tol
        for (let k = i; k < pts.length && cum[k] - cum[i] <= tol * 1.7; k++) {
          const d = dist(p, pts[k])
          if (d <= bestD) { bestD = d; best = k }
        }
        if (best <= i) return
        if (!started) { started = true; o.onStart?.() }
        i = best
        if (length - cum[i] < Math.min(tol * 0.4, length * 0.1)) i = pts.length - 1
        ctl.t = cum[i] / length
        o.onProgress?.(ctl.t, pts[i])
        if (i === pts.length - 1) { ctl.enabled = false; entry.ctl.off(); o.onDone?.() }
      },
    }
    this.traces.push(entry)
    return ctl
  }

  private usable(r: Reg | undefined): r is Reg {
    return !!r && !r.sprite.removed && !!(r.tap?.ctl.enabled || r.drag?.ctl.enabled || r.hold?.ctl.enabled)
  }
  private hit(e: PointerEvent): Reg | null {
    for (let n = e.target as Element | null; n && n !== this.root; n = n.parentElement) {
      const r = this.regs.get(n)
      if (this.usable(r)) return r
    }
    return null
  }
  /** Small fingers land beside things: take the closest thing within a few millimetres. */
  private nearest(e: PointerEvent, reach: number): Reg | null {
    let best: Reg | null = null, bestD = reach
    for (const r of this.regs.values()) {
      if (!this.usable(r) || r.sprite.el.closest('[pointer-events=none]')) continue
      const b = r.sprite.el.getBoundingClientRect()
      if (!b.width || !b.height) continue
      const d = Math.hypot(Math.max(b.left - e.clientX, 0, e.clientX - b.right), Math.max(b.top - e.clientY, 0, e.clientY - b.bottom))
      if (d < bestD) { bestD = d; best = r }
    }
    return best
  }

  private begin(a: Active): void {
    this.active = a
    try { this.root.setPointerCapture(a.id) } catch { /* pointer already gone */ }
  }
  private down = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    const p = this.host.toStage(e.clientX, e.clientY)
    if (this.frozen) { this.host.touched(p, false); return }
    const { clock } = this.host
    const base = { id: e.pointerId, start: p, last: p, moved: 0, at: clock.now, movedAt: clock.now, mark: p }
    // A finger that has been resting without moving gives way to the new one. A thumb that has only just touched the surface does so at once if the new finger takes hold of something: a small hand lands all at the same time.
    // If both lie on the surface, whoever moves first is the one that plays: see `move`.
    const cur = this.active, taken = this.hit(e)
    if (cur) {
      const resting = clock.now - cur.movedAt > 0.6 && cur.kind !== 'hold'
      const thumb = (cur.kind === 'surface' || cur.kind === 'trace') && cur.moved < STILL && !!(taken?.drag?.ctl.enabled || taken?.hold?.ctl.enabled)
      if (resting || thumb) this.drop()
    }
    const surface = this.surfaces.find(s => s.ctl.enabled)
    const trace = this.traces.find(t => t.ctl.enabled && t.near(p))
    let r = taken
    // A surface that yields has something under the finger itself, so only a very near thing may take the touch.
    if (!r && !trace && (!surface || surface.o.yields)) r = this.nearest(e, surface ? 12 : 26)
    if (r) {
      this.host.touched(p, true)
      if (r.drag?.ctl.enabled && !this.active) return this.startDrag(r, e, base)
      if (r.hold?.ctl.enabled && !this.active) {
        const h = r.hold
        this.begin({ ...base, kind: 'hold', reg: r, end: cancelled => h.o.onEnd?.(clock.now - base.at, cancelled) })
        h.o.onStart?.()
        return
      }
      if (r.tap?.ctl.enabled) this.fire(r)
      return
    }
    if (this.active) { this.late = { id: e.pointerId, p }; this.host.touched(p, false); return }
    this.glass(p, base)
  }
  /** A finger on the open surface or on a ribbon. */
  private glass(p: Pt, base: Omit<Active, 'kind' | 'end'>): void {
    const surface = this.surfaces.find(s => s.ctl.enabled), trace = this.traces.find(t => t.ctl.enabled && t.near(p))
    if (trace) {
      this.host.touched(p, true)
      this.begin({ ...base, kind: 'trace', trace, end: () => {} })
      trace.move(p)
    } else if (surface) {
      this.host.touched(p, true)
      const a: Active = { ...base, kind: 'surface', surface: surface.o, end: cancelled => surface.o.up?.(a.last, cancelled) }
      this.begin(a)
      surface.o.down?.(p)
    } else this.host.touched(p, false)
  }
  private fire(r: Reg): void {
    const t = r.tap!, now = this.host.clock.now
    if (now - t.last < 0.12) return
    t.last = now
    t.fn()
  }

  private startDrag(r: Reg, e: PointerEvent, base: Omit<Active, 'kind' | 'end'>): void {
    const s = r.sprite, { o, ctl } = r.drag!
    const local = this.local(s, e.clientX, e.clientY)
    // Caught again while it is still gliding back: it belongs where it was gliding to.
    const rest = s.data.__scale ?? s.restScale, back: Pt | undefined = s.data.__back
    s.seize()
    const from = ctl.home || back || { x: s.x, y: s.y }
    const a: Active = {
      ...base, kind: 'drag', reg: r, from, scale: rest,
      grab: { x: s.x - local.x, y: s.y - local.y },
      end: cancelled => {
        s.held = false
        delete s.data.__scale
        // Cleared away under the finger, by the next round for example: it lands nowhere.
        if (s.removed) { o.onEnd?.(true); return }
        void s.to({ scale: a.scale! }, { d: 0.18 })
        o.onEnd?.(cancelled)
        // A mere touch is a tap, never a drop.
        const isTap = a.moved < STILL
        if (!isTap) {
          const near = this.near(o, a.last, s)
          if (near && o.onDrop?.(near, cancelled) === true) { if (!o.keep) ctl.enabled = false; return }
          if (!near) o.onMiss?.(cancelled)
        }
        const goHome = (but?: Pt): Pt | undefined => {
          if (ctl.home === false || s.removed || s.held) return
          const h = ctl.home || from
          if (but && dist(h, but) < 1) return
          if (dist(h, s) > 6 && !o.quiet) this.host.sfx('swish', { vol: 0.6 })
          s.data.__back = h
          void s.to({ x: h.x, y: h.y }, { d: 0.35, ease: 'back' }).then(() => { if (s.data.__back === h) delete s.data.__back })
          return { x: h.x, y: h.y }
        }
        const home = goHome()
        // After the glide has begun: whatever movement the tap starts must win. Unless the tap gives it another home.
        if (!isTap || cancelled || !r.tap?.ctl.enabled) return
        this.fire(r)
        if (!home) return
        if (ctl.home === false) { for (const k of ['x', 'y'] as const) if (this.host.clock.heading(s, k) === home[k]) this.host.clock.stop(s, [k]) } else goHome(home)
      },
    }
    s.data.__scale = a.scale
    s.held = true
    if (o.front !== false) s.toFront()
    this.begin(a)
    void s.to({ scale: a.scale! * (o.lift ?? 1.1) }, { d: 0.12 })
    if (!o.quiet) this.host.sfx('grab')
    o.onGrab?.(base.start)
  }
  /** Client pixels → units of the sprite's parent. */
  private local(s: Sprite, cx: number, cy: number): Pt {
    const m = (s.el.parentNode as SVGGraphicsElement | null)?.getScreenCTM?.()
    if (!m) return this.host.toStage(cx, cy)
    const q = new DOMPoint(cx, cy).matrixTransform(m.inverse())
    return { x: q.x, y: q.y }
  }
  private near(o: DragOpts<any>, finger: Pt, s: Sprite): Target | null {
    const c = s.removed ? finger : s.center()
    let best: Target | null = null, bestD = Infinity
    for (const t of o.targets?.() ?? []) {
      const d = Math.min(dist(finger, t), dist(c, t))
      if (d <= t.r && d < bestD) { bestD = d; best = t }
    }
    return best
  }

  private move = (e: PointerEvent): void => {
    const l = this.late
    if (l && l.id === e.pointerId && !this.frozen) {
      const first = this.active, now = this.host.clock.now
      if (first && (first.moved >= STILL || (first.kind !== 'surface' && first.kind !== 'trace'))) return
      if (dist(l.p, this.host.toStage(e.clientX, e.clientY)) < STILL) return
      this.late = null; this.drop()
      this.glass(l.p, { id: l.id, start: l.p, last: l.p, moved: 0, at: now, movedAt: now, mark: l.p })
    }
    const a = this.active
    if (!a || a.id !== e.pointerId) return
    const events = a.kind === 'surface' || a.kind === 'trace' ? (e.getCoalescedEvents?.() ?? []) : []
    for (const ev of events.length ? events : [e]) {
      if (this.active !== a) return
      const p = this.host.toStage(ev.clientX, ev.clientY), prev = a.last
      const step = dist(p, prev)
      if (step < 0.01) continue
      a.moved += step
      if (dist(p, a.mark) > 8) { a.movedAt = this.host.clock.now; a.mark = p }
      a.last = p
      if (a.kind === 'surface') a.surface!.move?.(p, prev)
      else if (a.kind === 'trace') a.trace!.move(p)
      else if (a.kind === 'drag') {
        const s = a.reg!.sprite, { o } = a.reg!.drag ?? { o: {} as DragOpts<any> }
        if (s.removed) continue
        const l = this.local(s, ev.clientX, ev.clientY)
        let to = { x: l.x + a.grab!.x, y: l.y + a.grab!.y }
        if (o.limit) to = o.limit(to)
        s.at(to.x, to.y)
        o.onMove?.(p, o.targets ? this.near(o, p, s) : null)
      }
    }
  }
  private up(e: PointerEvent, cancelled: boolean): void {
    if (this.late?.id === e.pointerId) this.late = null
    const a = this.active
    if (!a || a.id !== e.pointerId) return
    if (!cancelled) this.move(e)
    if (this.active !== a) return
    this.active = null
    a.end(cancelled)
  }
}
