import type { DragControl, Game, Sprite } from '../../kit'
import { layoutFor, onWheel, radiusOf, COUNTER } from './layout'
import { bakedWheel, crankArt, hookArt, organArt, paddleArt, pinArt } from './props'
import type { Shape } from './shapes'
import type { Wheel } from './wheel'

/** The rolling pin behind the last seat. It lies on the dough, hops over fresh lumps and rolls ridden ones flat. */
export class Pin {
  readonly sprite: Sprite
  /** 1 = on the right, −1 = on the left. */
  readonly side: { n: 1 | -1 } = { n: 1 }
  /** 0 in place … 1 swung away. */
  readonly away = { n: 1 }
  private h = 0; private v = 0; private roll = 0
  constructor(private g: Game) { this.sprite = g.add(pinArt(), { inert: true }) }
  tick(dt: number, wheel: Wheel): void {
    // Swung away, it lies further down the rim, behind the front of the stage: no screen is so wide or so tall that it shows there.
    const l = layoutFor(this.g.portrait), deg = (l.pinAngle + this.away.n * 62) * this.side.n, floor = Math.max(-20, wheel.height(deg))
    this.v += ((floor - this.h) * 600 - this.v * 22) * dt; this.h = Math.max(floor - 4, this.h + this.v * dt)
    const p = onWheel(l, deg, l.R + 20 + this.h)
    this.sprite.at(p.x, p.y); this.sprite.rot = deg; this.sprite.scale = l.portrait ? 0.86 : 1; this.sprite.visible = this.away.n < 1
    this.roll = (this.roll + wheel.turned * l.R * 0.0175) % 40
    this.sprite.$('.grain')?.setAttribute('transform', `translate(0 ${this.roll.toFixed(1)})`)
  }
}

/** The barrel organ. Its handle only works in the open play; before that it coughs. */
export class Organ {
  readonly sprite: Sprite
  readonly crank: Sprite
  private glow = 0
  /** The handle wants to be pulled. */
  ready = false
  /** Degrees per second while the big ride is on. */
  speed = 0
  constructor(private g: Game) {
    this.sprite = g.add(organArt(), { hitRect: [-82, -130, 164, 264] })
    this.crank = g.add(crankArt(), { parent: this.sprite, x: 52, y: 30 })
  }
  place(): void { const { organ: o } = layoutFor(this.g.portrait); this.sprite.at(o.x, o.y); this.sprite.scale = o.scale }
  tick(dt: number): void {
    this.glow += ((this.ready && !this.speed ? 0.75 + Math.sin(this.g.clock.now * 4) * 0.25 : 0) - this.glow) * Math.min(1, dt * 6)
    this.crank.$('.halo')?.setAttribute('opacity', this.glow.toFixed(2))
    if (this.speed) { this.crank.rot += this.speed * dt; this.sprite.$('.pipes')?.setAttribute('transform', `translate(0 ${(Math.sin(this.g.clock.now * 20) * 2.5).toFixed(1)})`) }
  }
  /** A dusty chord. */
  cough(): void {
    const { g, sprite } = this
    for (const [i, n] of [53, 56, 59].entries()) g.note('accordion', n, { dur: 0.16 + i * 0.05, vol: 0.4 })
    g.noise({ from: 700, to: 300, dur: 0.16, vol: 0.18, delay: 0.1 })
    void sprite.squash(0.14)
    g.burst(sprite.x, sprite.y - 130 * sprite.scale, { n: 9, shape: 'dot', colors: ['#EADCC8', '#D8C6B2'], power: 150, size: 22, angle: -90, spread: 70, gravity: -60 })
  }
  /** Pull the handle: round it goes, or back it pops when there is nothing to play. */
  async pull(works: boolean): Promise<void> {
    const { g, crank } = this, turns = Math.round(crank.rot / 360) * 360
    g.sfx('creak', { pitch: 1.2 })
    await crank.to({ rot: turns + (works ? 200 : 60) }, { d: works ? 0.3 : 0.16 })
    if (works) return
    g.sfx('boing', { pitch: 1.4 }); this.cough()
    await crank.to({ rot: turns }, { d: 0.5, ease: 'elastic' })
  }
  async stop(): Promise<void> { this.speed = 0; this.sprite.$('.pipes')?.setAttribute('transform', ''); await this.crank.to({ rot: Math.ceil(this.crank.rot / 360) * 360 }, { d: 0.7, ease: 'back' }) }
}

/** The hook for the wheel baked last time, or for the one that will be baked today. */
export class Hook {
  readonly sprite: Sprite
  readonly wheel: Sprite
  shapes: (Shape | null)[] | null = null
  constructor(private g: Game) {
    this.sprite = g.add(hookArt(), { hit: 66 })
    this.wheel = g.add('', { parent: this.sprite, inert: true })
  }
  place(): void { const { hook } = layoutFor(this.g.portrait); this.sprite.at(hook.x, hook.y) }
  hang(shapes: (Shape | null)[] | null): void { this.shapes = shapes; this.wheel.draw(shapes ? bakedWheel(shapes, 46) : '') }
  /** It spins and plays itself, one button after the other. */
  toot(read: (s: Shape) => void): void {
    const { g } = this
    if (!this.shapes) { g.sfx('snap', { pitch: 0.6 }); g.note('bell', 62, { vol: 0.25, dur: 0.5 }); void this.sprite.wobble(8); return }
    void this.wheel.to({ rot: Math.round(this.wheel.rot / 360) * 360 + 360 }, { d: 1.3, ease: 'inOut' })
    this.shapes.forEach((s, i) => { if (s) g.after(i * 0.15, () => read(s)) })
  }
}

/** Şaziye's oven peel. Dropped on the dough in the open play, it takes the wheel to the oven: the only way out of the fair. */
export class Paddle {
  readonly sprite: Sprite
  readonly drag: DragControl
  /** It carries the wheel to the oven. */
  private working = false
  /** `open`: may it bake now? `early`: it has been laid on the dough, but it is not time for that yet. */
  constructor(private g: Game, o: { open: () => boolean; early: () => void; grabbed: () => void; bake: () => void }) {
    this.sprite = g.add(paddleArt(), { hitRect: [-62, -92, 124, 184] })
    this.drag = g.drag(this.sprite, {
      targets: () => { const { hub, R } = layoutFor(g.portrait); return [{ ...hub, r: R + 40 }] },
      onGrab: () => { g.sfx('knock', { pitch: 1.2 }); void this.sprite.wobble(10); o.grabbed() },
      // In portrait it hangs in front of the wheel, so being near is not enough: it has to lie on the visible dough.
      onDrop: () => {
        const l = layoutFor(g.portrait), at = this.sprite, far = Math.hypot(at.x - l.paddle.x, at.y - l.paddle.y) > g.pos(300, 175)
        if (!far || radiusOf(l, at) > l.R + 40 || (l.portrait && at.y > COUNTER)) return false
        if (!o.open()) { o.early(); return false }
        this.working = true
        o.bake()
        return true
      },
    })
  }
  place(): void {
    const { paddle } = layoutFor(this.g.portrait)
    this.drag.home = { x: paddle.x, y: paddle.y }
    if (!this.sprite.held && !this.working) { this.sprite.stop(); this.sprite.at(paddle.x, paddle.y); this.sprite.rot = paddle.rot; this.sprite.scale = paddle.rot ? 0.86 : 0.96 }
  }
  /** Back to its nail. `again`: it can be taken once more. */
  async home(again = true): Promise<void> {
    const { paddle } = layoutFor(this.g.portrait)
    await this.sprite.to({ x: paddle.x, y: paddle.y, rot: paddle.rot, scale: paddle.rot ? 0.86 : 0.96, alpha: 1 }, { d: 0.45, ease: 'back' })
    this.working = false
    this.drag.enabled = again
    this.place()
  }
}
