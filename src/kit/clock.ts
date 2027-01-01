/** Time for one game session: ticks, timers and tweens that all stop together on dispose. */
export type Ease = (t: number) => number
const c1 = 1.70158
export const ease = {
  linear: (t: number) => t,
  in: (t: number) => t * t * t,
  out: (t: number) => 1 - (1 - t) ** 3,
  inOut: (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  /** Overshoots a little, then settles. Good for things that arrive. */
  back: (t: number) => 1 + (c1 + 1) * (t - 1) ** 3 + c1 * (t - 1) ** 2,
  inBack: (t: number) => (c1 + 1) * t ** 3 - c1 * t * t,
  elastic: (t: number) =>
    t === 0 || t === 1 ? t : 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1,
  bounce: (t: number) => {
    const n = 7.5625, d = 2.75
    if (t < 1 / d) return n * t * t
    if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75
    if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375
    return n * (t -= 2.625 / d) * t + 0.984375
  },
} satisfies Record<string, Ease>
export type EaseName = keyof typeof ease

export interface TweenOpts {
  /** Duration in seconds. Default 0.35. */
  d?: number
  delay?: number
  ease?: EaseName | Ease
  onUpdate?: () => void
}
interface Tween {
  target: any
  props: { key: string; from: number; to: number }[] | null
  goal: Record<string, number>
  t: number
  d: number
  delay: number
  ease: Ease
  onUpdate?: () => void
  resolve: () => void
  done?: boolean
}
interface Timer { at: number; every: number; fn: () => void }

export class Clock {
  /** Seconds since the session started. */
  now = 0
  /** Test hook: how much faster than real time everything runs. */
  speed = 1
  dead = false
  /** True while the screen is being laid out anew: a sprite that is placed now must not go on to where it was heading. */
  relaying = false
  /** Seconds between two real frames, averaged over the last second or two. */
  pace = 1 / 60
  private raf = 0
  private last = 0
  private tweens: Tween[] = []
  private ticks = new Set<(dt: number, now: number) => void>()
  private timers = new Set<Timer>()

  start(): void {
    this.last = performance.now()
    const frame = (t: number) => {
      if (this.dead) return
      this.raf = requestAnimationFrame(frame)
      // A long gap (tab in the background, slow device) becomes one short frame rather than a jump.
      const gap = Math.max(0, (t - this.last) / 1000), real = Math.min(0.05, gap)
      if (gap < 0.3) this.pace += (gap - this.pace) * 0.025
      this.last = t
      // Under test speed-up, advance in several normal-sized steps so physics stays stable.
      const steps = Math.max(1, Math.ceil(this.speed))
      for (let i = 0; i < steps && !this.dead; i++) this.step((real * this.speed) / steps)
    }
    this.raf = requestAnimationFrame(frame)
  }

  private guard(fn: () => void): void {
    try { fn() } catch (e) { reportError(e) }
  }

  private step(dt: number): void {
    this.now += dt
    for (const t of [...this.timers]) {
      if (this.now < t.at || !this.timers.has(t)) continue
      if (t.every > 0) t.at = this.now + t.every
      else this.timers.delete(t)
      this.guard(t.fn)
      if (this.dead) return
    }
    for (const w of [...this.tweens]) this.advance(w, dt)
    for (const fn of [...this.ticks]) if (this.ticks.has(fn)) this.guard(() => fn(dt, this.now))
  }

  private finish(w: Tween): void {
    if (w.done) return
    w.done = true
    const i = this.tweens.indexOf(w)
    if (i >= 0) this.tweens.splice(i, 1)
    w.resolve()
  }

  private advance(w: Tween, dt: number): void {
    if (w.done) return
    if (w.delay > 0) { w.delay -= dt; if (w.delay > 0) return }
    if (!w.props) this.stop(w.target, Object.keys(w.goal), o => !!o.props)
    if (!w.props) w.props = Object.entries(w.goal).map(([key, to]) => ({ key, from: +w.target[key] || 0, to }))
    w.t = Math.min(1, w.t + dt / Math.max(0.001, w.d))
    const e = w.t >= 1 ? 1 : w.ease(w.t)
    for (const p of w.props) w.target[p.key] = p.from + (p.to - p.from) * e
    if (w.onUpdate) this.guard(w.onUpdate)
    if (w.t >= 1) this.finish(w)
  }

  /**
   * Animate numeric properties of any object. A newer tween on the same property replaces the
   * older one (whose promise then resolves). One with a delay replaces another that is still waiting
   * at once, but a running one only when it starts itself. Resolves when finished.
   */
  tween<T extends object>(target: T, goal: { [K in keyof T]?: number }, o: TweenOpts = {}): Promise<void> {
    if (this.dead) return new Promise(() => {})
    this.stop(target, Object.keys(goal), w => !o.delay || w.delay > 0)
    const e = typeof o.ease === 'function' ? o.ease : ease[o.ease ?? 'out']
    return new Promise(resolve => {
      this.tweens.push({
        target, goal: { ...(goal as Record<string, number>) }, props: null, t: 0,
        d: o.d ?? 0.35, delay: o.delay ?? 0, ease: e, onUpdate: o.onUpdate, resolve,
      })
    })
  }
  /** Stop the tweens of a target where they are, all or only those of some properties. Their promises resolve. */
  stop(target: object, keys?: string[], which: (w: Tween) => boolean = () => true): void {
    for (const w of this.tweens.filter(w => w.target === target && which(w))) {
      for (const k of keys ?? []) {
        delete w.goal[k]
        if (w.props) w.props = w.props.filter(p => p.key !== k)
      }
      if (!keys || !Object.keys(w.goal).length) this.finish(w)
    }
  }
  /** Where a property is heading right now, if something is moving it. */
  heading(target: object, key: string): number | undefined { return this.tweens.find(w => w.target === target && w.delay <= 0 && key in w.goal)?.goal[key] }
  isTweening = (target: object): boolean => this.tweens.some(w => w.target === target)

  /** Run once after `sec` seconds. Returns a cancel function. */
  after(sec: number, fn: () => void): () => void {
    const t: Timer = { at: this.now + sec, every: 0, fn }
    this.timers.add(t)
    return () => { this.timers.delete(t) }
  }
  /** Run repeatedly. Returns a cancel function. */
  every(sec: number, fn: () => void): () => void {
    const t: Timer = { at: this.now + sec, every: Math.max(0.01, sec), fn }
    this.timers.add(t)
    return () => { this.timers.delete(t) }
  }
  /** `await wait(0.5)`. Never resolves once the game has been left, so async flows simply stop. */
  wait = (sec: number): Promise<void> => new Promise(res => { this.after(sec, res) })
  /** Call on every frame with the frame time in seconds. Returns a stop function. */
  tick(fn: (dt: number, now: number) => void): () => void {
    this.ticks.add(fn)
    return () => { this.ticks.delete(fn) }
  }

  dispose(): void {
    this.dead = true
    cancelAnimationFrame(this.raf)
    this.tweens = []
    this.ticks.clear()
    this.timers.clear()
  }
}
