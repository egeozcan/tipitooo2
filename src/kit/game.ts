import * as audio from './audio'
import * as art from './art'
import { Clock } from './clock'
import { C } from './color'
import { Fx, type BurstOpts } from './fx'
import { Input, type DragControl, type DragOpts, type HoldOpts, type Control, type SurfaceOpts, type Target, type Trace, type TraceOpts } from './input'
import { Rnd } from './random'
import { store } from './store'
import { el, fromMarkup, setMarkup, Sprite, type SpriteOpts } from './svg'
import type { Pt, Rect, VoiceName } from './types'
import * as voice from './voice'
import { SHARED } from '../shared-lines'

export type Thing = Pt | Sprite
/** What a child could do right now. */
export type Move =
  | { tap: Thing }
  | { drag: Thing[] }
  | { path: Pt[] }
  | { hold: Thing; sec: number }
export type GameStart = (g: Game) => void | Promise<void>
export const defineGame = (start: GameStart): GameStart => start

export interface Paper {
  readonly el: HTMLCanvasElement
  /** Draw here in paper units: 0…w and 0…h. */
  readonly c: CanvasRenderingContext2D
  readonly w: number; readonly h: number
  /** Put its top-left corner somewhere on the stage. The painting survives. */
  place: (x: number, y: number, scale?: number) => void
  /** Stage point → paper point. */
  local: (p: Pt) => Pt
  clear: () => void
  remove: () => void
}
export interface GameHost {
  id: string
  sounds: Record<string, { like?: string }>
  /** Who speaks which line; everything else is Tipi. */
  roles: Map<string, VoiceName>
  /** Called once when the game is over: shows the sticker, "again" and "home". */
  onFinish: (g: Game) => void
  onEarn: () => void
  onProgress: (done: number, total: number) => void
  onCaption: (text: string | null, who: VoiceName) => void
  onTipi: (pose: art.TipiPose) => void
  seed?: number
  /** Which session this is since the game was opened, starting at 0. */
  round: number
}

const way = (m: Move): Thing[] => ('tap' in m ? [m.tap] : 'hold' in m ? [m.hold] : 'drag' in m ? [...m.drag] : [...m.path])

/** Everything a game can use. One instance lives as long as one session of one game. */
export class Game {
  readonly id: string
  /** Pixel size etc. change with the window; W and H are 1000×700 (landscape) or 700×1000 (portrait). */
  W = 1000; H = 700
  portrait = false
  /** Everything visible, in stage units. Always contains 0…W × 0…H and usually more: let scenery bleed. */
  view: Rect = { x: 0, y: 0, w: 1000, h: 700 }
  readonly clock = new Clock()
  readonly rnd: Rnd
  readonly fx: Fx
  readonly input: Input
  /** Session number since the game was opened (0, 1, 2 …): use it to vary replays. */
  readonly session: number
  readonly layers: { back: SVGGElement; main: SVGGElement; front: SVGGElement }
  finished = false
  disposed = false
  /** Seconds without a touch before the ghost hand shows the next move. Raise it for a moment that needs thought. */
  hintAfter = 6.5
  // For the test harness.
  readonly log = { said: [] as string[], sfx: [] as string[], progress: [] as string[], cheers: 0, misses: 0 }

  private bgG: SVGGElement
  private defsEl: SVGDefsElement
  private backSvg: SVGSVGElement; private mainSvg: SVGSVGElement; private topSvg: SVGSVGElement
  private papersEl = document.createElement('div')
  private papers = new Set<{ apply: () => void }>()
  private layoutFns = new Set<() => void>()
  private scale = 1
  private bgFn: string | ((g: Game) => string) = ''
  private moveFn: (() => Move | null | undefined | false) | null = null
  private instruction = ''
  private idleFor = 0
  private missesInARow = 0
  private ghost: Sprite
  private ghosting = 0
  private ghostRuns = 0
  private shown: Move | null = null
  private talking = 0
  private sayQueue: Promise<void> = Promise.resolve()
  private ro: ResizeObserver

  constructor(readonly root: HTMLElement, private host: GameHost) {
    this.id = host.id
    this.rnd = new Rnd(host.seed)
    this.session = host.round
    root.replaceChildren()
    const svg = (cls: string) => {
      const s = el('svg', { class: `layer ${cls}`, preserveAspectRatio: 'none' })
      root.appendChild(s)
      return s
    }
    this.backSvg = svg('back')
    this.defsEl = el('defs', {}, this.backSvg)
    this.bgG = el('g', { class: 'bg' }, this.backSvg)
    const back = el('g', {}, this.backSvg)
    this.papersEl.className = 'papers'; root.appendChild(this.papersEl)
    this.mainSvg = svg('main')
    const main = el('g', {}, this.mainSvg), front = el('g', {}, this.mainSvg)
    this.layers = { back, main, front }
    this.fx = new Fx(this.clock)
    root.appendChild(this.fx.el)
    this.topSvg = svg('top')
    this.ghost = new Sprite(this.clock, this.topSvg, art.hand(), { alpha: 0, inert: true })
    this.input = new Input(root, {
      clock: this.clock,
      toStage: (x, y) => this.toStage(x, y),
      sfx: (n, o) => this.sfx(n, o),
      touched: (p, used) => {
        this.idleFor = 0
        this.hideGhost()
        if (!used) { this.fx.ring(p.x, p.y, 46, C.snow, 0.35); if (!this.input.frozen) this.sfx('toy', { pitch: 0.8 + this.rnd.next() * 0.5, vol: 0.5 }) }
      },
    })
    this.measure()
    this.ro = new ResizeObserver(() => { if (!this.disposed) this.resize() })
    this.ro.observe(root)
    this.clock.tick(dt => this.watchIdle(dt))
  }

  // ------------------------------------------------------------------ stage

  private insets(): [number, number, number, number] {
    const s = getComputedStyle(this.root)
    const v = (n: string) => parseFloat(s.getPropertyValue(n)) || 0
    return [v('padding-top'), v('padding-right'), v('padding-bottom'), v('padding-left')]
  }
  private measure(): void {
    const w = this.root.clientWidth || innerWidth, h = this.root.clientHeight || innerHeight
    const [t, r, b, l] = this.insets(), uw = Math.max(50, w - l - r), uh = Math.max(50, h - t - b)
    this.portrait = uh > uw
    this.W = this.portrait ? 700 : 1000; this.H = this.portrait ? 1000 : 700
    this.scale = Math.min(uw / this.W, uh / this.H)
    const ox = l + (uw - this.W * this.scale) / 2, oy = t + (uh - this.H * this.scale) / 2
    this.view = { x: -ox / this.scale, y: -oy / this.scale, w: w / this.scale, h: h / this.scale }
    const vb = `${this.view.x} ${this.view.y} ${this.view.w} ${this.view.h}`
    for (const s of [this.backSvg, this.mainSvg, this.topSvg]) s.setAttribute('viewBox', vb)
    this.fx.resize(this.view, w, h)
    this.root.style.setProperty('--u', `${this.scale}px`)
  }
  private resize(): void {
    this.input.release()
    this.hideGhost()
    this.measure()
    if (this.bgFn) this.background(this.bgFn)
    this.clock.relaying = true
    for (const fn of [...this.layoutFns]) { try { fn() } catch (e) { reportError(e) } }
    this.clock.relaying = false
    for (const p of this.papers) p.apply()
  }
  toStage(clientX: number, clientY: number): Pt {
    const b = this.root.getBoundingClientRect()
    return { x: (clientX - b.left) / this.scale + this.view.x, y: (clientY - b.top) / this.scale + this.view.y }
  }
  toClient(x: number, y: number): Pt {
    const b = this.root.getBoundingClientRect()
    return { x: (x - this.view.x) * this.scale + b.left, y: (y - this.view.y) * this.scale + b.top }
  }
  /** Runs now and after every change of size or orientation. Move things here; keep progress in variables. */
  onLayout(fn: () => void): () => void {
    this.layoutFns.add(fn); fn()
    return () => { this.layoutFns.delete(fn) }
  }
  /** Picks the value for the current orientation. */
  pos<T>(landscape: T, portrait: T): T { return this.portrait ? portrait : landscape }
  /** Static scenery behind everything. As a function it is redrawn when the screen turns. */
  background(markup: string | ((g: Game) => string)): SVGGElement {
    this.bgFn = markup
    setMarkup(this.bgG, typeof markup === 'function' ? markup(this) : markup)
    return this.bgG
  }
  /** Gradients, patterns, clip paths. Prefix their ids with the game id. */
  defs(markup: string): void { this.defsEl.append(...fromMarkup(markup).childNodes) }
  /** New sprite. Default layer: `main`. */
  add(markup: string, o: SpriteOpts & { layer?: 'back' | 'main' | 'front'; parent?: Element | Sprite } = {}): Sprite {
    return new Sprite(this.clock, o.parent ?? this.layers[o.layer ?? 'main'], markup, o)
  }
  /** The device shows fewer than 24 frames a second at the moment: leave out what nobody misses, e.g. paint a big canvas only in every second frame. */
  get slow(): boolean { return this.clock.pace > 0.042 }
  /** Every `paper` gets this share of its pixels: 1, or less on a device that has been slow before. Use it for canvases of your own, too. */
  paperShare = 1
  /** A canvas between the `back` and `main` layers, for painting. `res` = pixels per unit (default 1.5). */
  paper(w: number, h: number, o: { x?: number; y?: number; scale?: number; res?: number } = {}): Paper {
    const cv = document.createElement('canvas'), res = (o.res ?? 1.5) * this.paperShare
    cv.width = Math.round(w * res); cv.height = Math.round(h * res)
    this.papersEl.appendChild(cv)
    const c = cv.getContext('2d', { willReadFrequently: false })!
    c.scale(res, res)
    let x = o.x ?? 0, y = o.y ?? 0, s = o.scale ?? 1
    const apply = () => {
      const k = this.scale
      cv.style.width = `${w * s * k}px`; cv.style.height = `${h * s * k}px`
      cv.style.transform = `translate(${(x - this.view.x) * k}px, ${(y - this.view.y) * k}px)`
    }
    const entry = { apply }
    this.papers.add(entry); apply()
    return {
      el: cv, c, w, h,
      place: (nx, ny, ns = s) => { x = nx; y = ny; s = ns; apply() },
      local: p => ({ x: (p.x - x) / s, y: (p.y - y) / s }),
      clear: () => c.clearRect(0, 0, w, h),
      remove: () => { this.papers.delete(entry); cv.remove() },
    }
  }

  // ------------------------------------------------------------------ time

  /** `await g.wait(0.5)` (seconds). Never resolves after the game was left. */
  wait = (sec: number): Promise<void> => this.clock.wait(sec)
  /** Resolves on the first frame on which `fn` returns true. Never resolves after the game was left. */
  until = (fn: () => boolean): Promise<void> => new Promise(done => { const off = this.clock.tick(() => { if (fn()) { off(); done() } }) })
  after = (sec: number, fn: () => void): (() => void) => this.clock.after(sec, fn)
  every = (sec: number, fn: () => void): (() => void) => this.clock.every(sec, fn)
  tick = (fn: (dt: number, now: number) => void): (() => void) => this.clock.tick(fn)
  tween: Clock['tween'] = (t, goal, o) => this.clock.tween(t, goal, o)

  // ------------------------------------------------------------------ touch

  /** Fires the moment the finger touches down. */
  tap = (s: Sprite, fn: () => void): Control => this.input.tap(s, fn)
  drag = <T extends Target>(s: Sprite, o: DragOpts<T> = {}): DragControl => this.input.drag(s, o)
  hold = (s: Sprite, o: HoldOpts): Control => this.input.hold(s, o)
  /** Raw finger on the stage, wherever no sprite takes the touch: painting, steering, scrubbing. */
  surface = (o: SurfaceOpts): Control => this.input.surface(o)
  /** Follow a line with the finger. Draws nothing itself. Lifting keeps the progress. */
  trace = (o: TraceOpts): Trace => this.input.trace(o)
  /** Ignore touches, for very short moments only (under 1.5 s). */
  freeze(): void { this.input.release(); this.input.frozen = true }
  thaw(): void { this.input.frozen = false }

  // ------------------------------------------------------------------ helping

  /**
   * Required. `fn` returns the best thing the child can do right now, or null while there is nothing to do.
   * No side effects: it is asked often. It drives the ghost hand and the test robot.
   */
  nextMove(fn: () => Move | null | undefined | false): void { this.moveFn = fn; this.idleFor = 0 }
  currentMove(): Move | null {
    if (this.finished || !this.moveFn) return null
    return this.moveFn() || null
  }
  /** A try that did not work. Soft sound, gentle shake; two in a row bring the ghost hand. Add your own funny reaction. */
  miss(s?: Sprite, o: { quiet?: boolean } = {}): void {
    this.log.misses++
    if (!o.quiet) this.sfx('hmm')
    void s?.shake()
    if (++this.missesInARow >= 2) { this.missesInARow = 0; this.after(0.7, () => this.showHint()) }
  }
  /** Something worked: resets the count of misses. */
  hit(): void { this.missesInARow = 0 }
  private watchIdle(dt: number): void {
    if (this.talking > 0) this.talking -= dt
    // Nothing to do right now: no hand, and the wait for the next one starts afresh.
    if (!this.currentMove()) { this.idleFor = 0; this.hideGhost(); return }
    // A finger at work, also one that had only been resting until now.
    if (this.input.busy) { this.idleFor = 0; this.hideGhost(); return }
    if (this.input.frozen || this.ghosting) return
    this.idleFor += dt
    if (this.idleFor > this.hintAfter) { this.idleFor = -1.5; this.showHint() }
  }
  private hideGhost(): void {
    if (!this.ghosting) return
    this.ghosting = 0
    void this.ghost.to({ alpha: 0 }, { d: 0.15 })
  }
  private where(t: Thing): Pt { return t instanceof Sprite ? t.center() : t }
  private sameMove(a: Move | null, b: Move): boolean {
    if (!a || Object.keys(a).join() !== Object.keys(b).join()) return false
    const p = way(a), q = way(b)
    return p.length === q.length && p.every((t, i) => {
      const u = q[i]
      if (t instanceof Sprite && u instanceof Sprite) return t === u
      const s = this.where(t), e = this.where(u)
      return Math.hypot(s.x - e.x, s.y - e.y) < 40
    })
  }
  /** The hand hangs below its fingertip. At the lower or right edge, where that would be off the screen, it reaches in from the side instead. */
  private handTurn(m: Move): number {
    const v = this.view, ps = way(m).map(t => this.where(t)), low = ps.some(p => p.y > v.y + v.h - 95), right = Math.max(...ps.map(p => p.x)) > v.x + v.w - (low ? 190 : 80)
    return low ? (right ? 133 : -97) : right ? 36 : 0
  }
  /** Demonstrate the current move with the ghost hand, now. A hand that still shows something else is replaced. */
  async showHint(): Promise<void> {
    const move = this.currentMove()
    if (!move || this.input.busy || (this.ghosting && this.sameMove(this.shown, move))) return
    const run = (this.ghosting = ++this.ghostRuns), h = this.ghost, alive = () => this.ghosting === run
    this.shown = move
    const turn = this.handTurn(move), a = ((72 + turn) * Math.PI) / 180
    const show = async (p: Pt) => {
      h.stop(); h.at(p.x + 67 * Math.cos(a), p.y + 67 * Math.sin(a)); h.rot = turn; h.scale = 1.12
      void h.to({ alpha: 0.95 }, { d: 0.25 })
      await h.to({ x: p.x, y: p.y }, { d: 0.45, ease: 'inOut' })
    }
    const press = () => { this.fx.ring(h.x, h.y, 60, C.marigold, 0.5); return h.to({ scale: 0.98 }, { d: 0.14 }) }
    const lift = () => h.to({ scale: 1.12 }, { d: 0.16 })
    for (let i = 0; i < 2 && alive(); i++) {
      if ('tap' in move) {
        await show(this.where(move.tap)); if (!alive()) return
        await press(); await this.wait(0.12); if (!alive()) return
        await lift(); await this.wait(0.3)
      } else if ('hold' in move) {
        await show(this.where(move.hold)); if (!alive()) return
        await press(); await this.wait(Math.min(2, move.sec)); if (!alive()) return
        await lift(); i = 2
      } else {
        const pts = ('drag' in move ? move.drag : move.path).map(p => this.where(p))
        await show(pts[0]); if (!alive()) return
        await press()
        let len = 0
        for (let k = 1; k < pts.length; k++) len += Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y)
        const speed = Math.max(380, len / 2.6)
        for (let k = 1; k < pts.length; k++) {
          if (!alive()) return
          const d = Math.hypot(pts[k].x - pts[k - 1].x, pts[k].y - pts[k - 1].y)
          if (d > 1) await h.to({ x: pts[k].x, y: pts[k].y }, { d: d / speed, ease: pts.length > 2 ? 'linear' : 'inOut' })
        }
        if (!alive()) return
        await lift(); await this.wait(0.35)
      }
      if (alive()) await h.to({ alpha: 0 }, { d: 0.2 })
    }
    if (alive()) { this.ghosting = 0; h.alpha = 0 }
  }
  private helpFn: ((times: number) => boolean | void) | null = null
  private helped = 0
  /** Called when Tipi is tapped, with how often this session. Return true if the game helped itself; otherwise the kit repeats the instruction and shows the next move. */
  onHelp(fn: (times: number) => boolean | void): void { this.helpFn = fn }
  /** Tipi was tapped: say it again and show it. */
  help(): void {
    this.idleFor = 0
    if (this.helpFn?.(++this.helped)) return
    if (this.instruction) void this.say(this.instruction)
    this.hideGhost()
    this.after(0.05, () => void this.showHint())
  }

  // ------------------------------------------------------------------ voice and sound

  /**
   * Somebody says a line, with a caption: Tipi, or the character it belongs to in `lines.ts`.
   * Cuts off the previous line and drops everything queued behind it, unless `queue`: then it waits its turn.
   * `still` is asked when a queued line's turn comes: if the child has moved on and it is no longer true, it is left out.
   * The promise resolves when it is over (or was cut or left out). Do not make the child wait for it.
   */
  say(text: string, o: { queue?: boolean; still?: () => boolean } = {}): Promise<void> {
    if (this.disposed) return new Promise(() => {})
    const who = this.host.roles.get(text) ?? 'tipi'
    const waits = o.queue && this.talking > 0, turn = waits ? this.sayTurn : ++this.sayTurn
    const run = () => new Promise<void>(res => {
      if (this.disposed) return
      if (turn !== this.sayTurn || (waits && o.still?.() === false)) return res() // something newer has been said meanwhile, or this has come too late
      this.log.said.push(text)
      this.talking = voice.seconds(this.id, text)
      this.host.onCaption(text, who); this.host.onTipi(who === 'tipi' ? 'talk' : 'idle')
      const over = () => {
        if (this.disposed) return
        res()
        if (this.lastLine === mine) { this.talking = 0; this.host.onCaption(null, who); this.host.onTipi(this.finished ? 'joy' : 'idle') }
      }
      const mine = ++this.lastLine
      if (audio.audioOff) this.after(this.talking, over)
      else voice.speak(audio.hasLine(this.id, text) ? this.id : 'shared', text, over, who)
    })
    const q = waits ? this.sayQueue.then(run) : run()
    this.sayQueue = q
    return q
  }
  private lastLine = 0
  private sayTurn = 0
  /** Say it and make it what Tipi repeats when tapped. Use it whenever the task changes. */
  instruct(text: string, o: { queue?: boolean; still?: () => boolean; silent?: boolean } = {}): Promise<void> {
    this.instruction = text
    return o.silent ? Promise.resolve() : this.say(text, o)
  }
  get isTalking(): boolean { return this.talking > 0 }
  /** A named sound: one of the game's own (`sounds.json`) or of the kit. */
  sfx(name: string, o: { pitch?: number; vol?: number } = {}): void {
    this.log.sfx.push(name)
    audio.sfx(name, { ...o, game: this.id, like: this.host.sounds[name]?.like })
  }
  note = audio.note
  tone = audio.tone
  noise = audio.noise
  steady = audio.steady
  music = audio.music
  musicLevel = audio.musicLevel

  // ------------------------------------------------------------------ reward

  /** The beads at the top: how far this session is. */
  progress(done: number, total: number): void {
    this.log.progress.push(`${done}/${total}`)
    this.host.onProgress(done, total)
  }
  /** End of a round: jingle, sparkles, a short line (random praise if none is given). Resolves after about a second. */
  async cheer(text?: string): Promise<void> {
    this.log.cheers++; this.hit()
    this.sfx('good')
    this.host.onTipi('joy')
    const v = this.view
    for (const x of [0.2, 0.8]) this.fx.burst(v.x + v.w * x, v.y + v.h * 0.25, { n: 16, shape: ['star', 'paper'], power: 380 })
    void this.say(text ?? this.rnd.pick(SHARED.praise))
    await this.wait(1.1)
  }
  burst(x: number, y: number, o?: BurstOpts): void { this.fx.burst(x, y, o) }
  confetti(): void { this.fx.confetti() }
  /** Give the sticker now, without ending anything. For open play that the child may leave through the home button; `finish()` does it by itself. */
  earn(): void { this.host.onEarn() }
  /** The end. Call once, after the game's own finale: confetti, sticker, "again" and "home". */
  finish(): void {
    if (this.finished || this.disposed) return
    this.finished = true
    this.hideGhost()
    this.host.onFinish(this)
  }

  // ------------------------------------------------------------------ memory

  save(key: string, value: unknown): void { store.set(`game:${this.id}:${key}`, value) }
  load<T>(key: string, fallback: T): T { return store.get(`game:${this.id}:${key}`, fallback) }

  dispose(): void {
    if (this.disposed) return
    this.disposed = true
    this.ro.disconnect()
    this.input.dispose()
    this.clock.dispose()
    voice.hush()
    audio.stopSteadies()
    audio.music(null)
    audio.musicLevel(1)
    this.layoutFns.clear()
  }
}
