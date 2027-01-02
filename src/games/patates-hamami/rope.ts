import { darken, type DragControl, type Game, type Sprite } from '../../kit'
import { layoutOf } from './layout'
import { P } from './palette'
import { coil, goldenMedallion, medallion } from './props-art'
import type { RopeKind } from './rules'
import type { Scene } from './scene'

/** Pulled this far down it fires at once, without waiting for the finger to lift. */
const FIRE_AT = 80, DEEPEST = 100, SAG = 20
/** Size of the golden disc while its rope is still wound up. */
const WOUND = 0.66

export interface RopeCalls {
  /** Finger down: show who belongs to it. */
  press: (r: Rope) => void
  /** A full pull. */
  fire: (r: Rope) => void
  /** The finger slid away: nothing happens after all. */
  slip: (r: Rope) => void
  /** The finger is gone, whatever came before. */
  release: (r: Rope) => void
}
/** One rope with its picture. It hangs on a spring and a pendulum, so every touch makes it move. */
export class Rope {
  readonly sprite: Sprite
  readonly drag: DragControl
  /** This pull is waiting for the one before: the disc stays down. */
  waiting = false
  /** Finger on it, and still meaning it. */
  pressed = false
  gone = false
  private line: Sprite; private wheel: Sprite
  private dy = 0; private vy = 0; private ang = 0; private va = 0
  private want = 0; private side = 0; private spent = false
  /** 0 = rolled up at the pipe, 1 = hanging. */
  private out = { t: 0 }

  constructor(private g: Game, scene: Scene, readonly rule: RopeKind | 'everybody', readonly hook: number, calls: RopeCalls) {
    const layer = scene.on.ropes, golden = rule === 'everybody'
    this.line = g.add('', { parent: layer, inert: true })
    this.sprite = g.add(golden ? goldenMedallion() : medallion(rule), { parent: layer, hitRect: golden ? [-80, -112, 160, 200] : [-75, -112, 150, 196] })
    this.wheel = g.add(`<circle r="19" cy="4" fill="#2b2657" opacity=".16"/><circle r="18" fill="${P.brassDark}"/><circle r="14.500" fill="${golden ? P.gold : P.brass}"/><path d="M0 -10V10M-10 0H10" stroke="${P.brassDark}" stroke-width="4" stroke-linecap="round"/>`, { parent: layer, inert: true })
    if (golden) { this.sprite.scale = WOUND; this.out.t = WOUND }
    const finish = () => { this.pressed = false; this.want = 0; this.side = 0; calls.release(this) }
    this.drag = g.drag(this.sprite, {
      lift: 1, quiet: true, front: false, home: false,
      // The spring decides where the disc is; the finger only says how far it pulls.
      limit: p => { this.want = p.y - this.rest.y; this.side = p.x - this.rest.x; return { x: this.sprite.x, y: this.sprite.y } },
      onGrab: () => { this.pressed = true; this.spent = false; this.want = this.side = 0; g.sfx('gicirt', { pitch: 1.1 + hook * 0.12 }); calls.press(this) },
      onMove: pt => {
        if (this.spent) return
        if (Math.abs(this.side) > 120 || pt.y < layoutOf(g).plank) { this.spent = true; finish(); calls.slip(this) }
        else if (this.want > FIRE_AT) { this.spent = true; calls.fire(this) }
      },
      // A touch that was taken away (palm, resting thumb, turned screen) is no pull.
      onEnd: cancelled => {
        const pull = !this.spent && !cancelled
        this.spent = true
        finish()
        if (pull) { this.tug(); calls.fire(this) }
      },
    })
    const stop = g.tick(dt => { if (this.gone) return stop(); this.move(dt) })
    g.onLayout(() => { if (!this.gone) this.move(0) })
  }
  get golden(): boolean { return this.rule === 'everybody' }
  get wound(): boolean { return this.golden && this.out.t < 0.95 }
  get x(): number { const l = layoutOf(this.g); return this.golden ? l.gold.x : l.hooks[this.hook] }
  private get rest() {
    const l = layoutOf(this.g), hang = this.golden ? l.gold.y : l.medal
    return { x: this.x, y: this.golden ? l.goldWound + (hang - l.goldWound) * ((this.out.t - WOUND) / (1 - WOUND)) : l.arm + 30 + (hang - l.arm - 30) * this.out.t }
  }
  private move(dt: number): void {
    const l = layoutOf(this.g), rest = this.rest
    const goal = this.pressed ? Math.max(SAG, Math.min(DEEPEST, this.want)) : this.waiting ? 42 : 0
    if (this.pressed) { this.dy += (goal - this.dy) * Math.min(1, dt * 24); this.vy = 0 } else { this.vy += ((goal - this.dy) * 260 - this.vy * 9) * dt; this.dy += this.vy * dt }
    const lean = this.pressed ? Math.max(-0.35, Math.min(0.35, this.side / 260)) : 0
    this.va += ((lean - this.ang) * 70 - this.va * 2.6) * dt; this.ang += this.va * dt
    const len = rest.y - l.arm + this.dy, x = rest.x + Math.sin(this.ang) * len, y = l.arm + Math.cos(this.ang) * len
    this.sprite.at(x, y); this.sprite.rot = -this.ang * 38
    this.sprite.alpha = Math.min(1, this.out.t * 4)
    const top = y - (this.golden ? 90 : 78) * this.sprite.scale, colour = this.golden ? P.gold : '#ead3a4'
    this.line.draw(`<path d="M${rest.x} ${l.arm}L${x.toFixed(1)} ${top.toFixed(1)}" stroke="${darken(colour, 0.3)}" stroke-width="11" stroke-linecap="round"/><path d="M${rest.x} ${l.arm}L${x.toFixed(1)} ${top.toFixed(1)}" stroke="${colour}" stroke-width="7.500" stroke-linecap="round" stroke-dasharray="8 3"/>` +
      (this.wound ? `<g transform="translate(${rest.x} ${l.arm + 74})">${coil()}</g>` : ''))
    this.wheel.at(rest.x, l.arm); this.wheel.rot = (this.dy + this.out.t * 160) * 2.4
  }
  /** One strong pull that nobody's finger makes: after a mere press. */
  private tug(): void { this.vy = 900 }
  swing(push = 1): void { this.va += 2.4 * push; void this.sprite.pop(1.07) }
  /** Let the rope down from its wheel. */
  async unroll(delay = 0): Promise<void> {
    if (delay) await this.g.wait(delay)
    this.g.sfx('zip', { pitch: 0.8 })
    if (this.golden) void this.sprite.to({ scale: 1 }, { d: 0.7, ease: 'back' })
    await this.g.tween(this.out, { t: 1 }, { d: this.golden ? 0.7 : 0.45, ease: 'back' })
  }
  hangNow(): void { this.out.t = 1 }
  /** A finger may still hold a rope whose round is over. Letting go of it must not pull it in the next one. */
  private forget(): void { this.spent = true; this.pressed = false; this.want = this.side = 0 }
  /** Golden rim while everybody wears its picture. */
  gild(on: boolean): void { if (this.rule !== 'everybody') this.sprite.draw(medallion(this.rule, on)) }
  /** Up to the wheel and away. */
  async rollUp(): Promise<void> {
    this.drag.enabled = false; this.sprite.touchable = false
    this.forget()
    await this.g.tween(this.out, { t: 0 }, { d: 0.25, ease: 'in' })
    this.cut()
  }
  cut(): void { this.gone = true; this.forget(); this.sprite.remove(); this.line.remove(); this.wheel.remove() }
}
