import { darken, type Game, type Sprite } from '../../kit'
import { ownSound, stepSound } from './band'
import { foam, kamilHead } from './cast'
import type { Box, Spot } from './layout'
import { P } from './palette'
import { basketBack, basketFront, bell as bellArt, bellButton, egg as eggArt, footShadow, hatchFrame, shutter, slipper as slipperArt, underDoor } from './scenery'

/** Touch plate for things that must win against the big door below them. */
export function plate(g: Game, parent: Sprite, w: number, h: number, fn: () => void) {
  const sprite = g.add('', { parent, hitRect: [-w / 2, -h / 2, w, h] }), ctl = g.tap(sprite, fn)
  return { sprite, ctl }
}

const HIDDEN = -760
/** The basket on its rope, with the egg that knocks from inside. */
export class Basket {
  readonly at: Sprite
  private body: Sprite
  readonly egg: Sprite
  private plate: ReturnType<typeof plate>
  private busy = 0
  private swing = { a: 0 }
  private spot: Spot = { x: 0, y: 0 }
  /** So far below its usual place it has fallen. */
  private fallen = 0

  constructor(private g: Game, parent: Sprite, plates: Sprite, touched: () => void, private down = false) {
    this.at = g.add('', { parent, inert: true })
    this.body = g.add('', { parent: this.at, y: down ? 0 : HIDDEN })
    g.add(basketBack(), { parent: this.body })
    this.egg = g.add(eggArt(), { parent: this.body, y: -34 })
    g.add(basketFront(), { parent: this.body })
    this.plate = plate(g, plates, 140, 130, () => { touched(); if (this.egg.visible) this.tik(2); else this.dangle() })
    this.plate.ctl.enabled = false
  }
  place(p: Spot): void { this.spot = p; this.at.at(p.x, p.y); this.placePlate() }
  private placePlate(): void { this.plate.sprite.at(this.spot.x, this.spot.y + this.fallen) }
  enable(): void { this.plate.ctl.enabled = true }
  /** Nobody in it: it only swings on its rope, and the wicker creaks. Whoever knocks must be somewhere else. */
  private dangle(): void {
    const { g, body } = this
    g.sfx('creak', { pitch: 1.6, vol: 0.6 }); g.sfx('rustle', { vol: 0.5 })
    this.swing.a = 1
    void g.tween(this.swing, { a: 0 }, { d: 1.3, ease: 'linear', onUpdate: () => {
      const { a } = this.swing, s = Math.sin((1 - a) * Math.PI * 4) * a
      body.x = 30 * s; body.rot = -3 * s
    } })
  }
  /** The egg answers: tiny, from inside. */
  tik(times = 1): void {
    for (let i = 0; i < times; i++) this.g.after(i * 0.17, () => {
      this.g.note('wood', 88, { vol: 0.5 })
      this.g.tone({ from: 1700, to: 1150, dur: 0.04, vol: 0.1 })
      void this.egg.wobble(i % 2 ? -13 : 13)
      void this.body.wobble(i % 2 ? 2 : -2)
    })
  }
  private async lower(y: number, d: number): Promise<void> {
    this.fallen = 0; this.placePlate()
    this.down = true; this.plate.ctl.enabled = true
    await this.body.to({ y }, { d, ease: 'back' })
  }
  /** One knock too many: it dips in for a look. */
  async dip(): Promise<void> {
    const run = ++this.busy
    await this.lower(0, 0.35)
    this.tik()
    await this.g.wait(1.6)
    if (run === this.busy) this.rise()
  }
  /** Far too many: it comes rattling down, and the egg hops out and back in. */
  async drop(floor: number): Promise<void> {
    const { g } = this, run = ++this.busy, low = floor - this.at.y - 60
    g.sfx('slideDown', { vol: 0.8 })
    this.down = true; this.plate.ctl.enabled = true
    await this.body.to({ y: low }, { d: 0.42, ease: 'in' })
    if (run !== this.busy) return
    this.fallen = low; this.placePlate()
    g.sfx('thud', { vol: 0.7 }); void this.body.squash(0.3)
    void this.egg.to({ rot: 360 }, { d: 0.62, ease: 'linear' })
    await this.egg.to({ y: -230 }, { d: 0.3 })
    await this.egg.to({ y: -34 }, { d: 0.3, ease: 'in' })
    this.egg.rot = 0
    // Somebody lives in there: a muffled "cik", and not a scratch on the shell.
    void this.egg.squash(0.2); void this.body.squash(0.14)
    g.tone({ from: 1500, to: 2100, dur: 0.07, vol: 0.12, lp: 1900 }); g.tone({ from: 1600, to: 2200, dur: 0.07, vol: 0.12, lp: 1900, delay: 0.1 })
    await g.wait(0.5)
    if (run === this.busy) this.rise()
  }
  rise(): void {
    if (!this.down) return
    this.busy++
    this.down = false; this.plate.ctl.enabled = false
    this.fallen = 0; this.placePlate()
    void this.body.to({ y: HIDDEN }, { d: 0.6, ease: 'inBack' })
  }
  /** From now on the egg is somebody else's business. */
  retire(): void { this.plate.ctl.enabled = false }
}

/** Offered through the letterbox to anybody who dawdles at the door. */
export class Slipper {
  private at: Sprite
  private body: Sprite
  private plate: ReturnType<typeof plate>
  private out = false
  private from: Spot = { x: 0, y: 0 }

  constructor(private g: Game, parent: Sprite, plates: Sprite, touched: () => void) {
    this.at = g.add('', { parent, inert: true })
    this.body = g.add(slipperArt(), { parent: this.at, scale: 0 })
    this.plate = plate(g, plates, 170, 110, () => {
      touched()
      g.sfx('drop', { pitch: 0.8 }); void this.body.hop(70, 0.4)
      void this.body.to({ rot: this.body.rot + 360 }, { d: 0.4, ease: 'inOut' })
    })
    this.plate.ctl.enabled = false
  }
  place(slot: Box, mat: Spot): void {
    this.from = { x: slot.x + slot.w / 2 - mat.x, y: slot.y + slot.h / 2 - mat.y }
    this.at.at(mat.x, mat.y - 14); this.plate.sprite.at(mat.x, mat.y - 14)
  }
  async offer(): Promise<void> {
    const { g, body } = this
    this.out = true
    body.stop().at(this.from.x, this.from.y); body.scale = 0.2; body.rot = -8
    g.sfx('zip', { vol: 0.6 })
    await body.to({ scale: 0.95 }, { d: 0.3, ease: 'back' })
    void body.wobble(12)
    await g.wait(0.75)
    await body.to({ x: 0, y: 0, rot: 0 }, { d: 0.26, ease: 'in' })
    g.sfx('drop', { pitch: 0.7 }); void body.squash(0.3)
    this.plate.ctl.enabled = this.out
  }
  away(): void {
    if (!this.out) return
    this.out = false; this.plate.ctl.enabled = false
    void this.body.to({ scale: 0 }, { d: 0.2 })
  }
}

/** The little window of Kâmil's bathroom. Every time he is called, he has more foam on. */
export class Hatch {
  private at: Sprite
  private way: SVGElement | null = null
  private head: Sprite
  private doors: readonly [Sprite, Sprite]
  private plate: ReturnType<typeof plate>
  private calls = 0
  private open = false
  private box: Box = { x: 0, y: 0, w: 1, h: 1 }

  constructor(private g: Game, parent: Sprite, plates: Sprite, private clip: string, poked: () => void) {
    this.at = g.add(`<g class="frame"></g><clipPath id="tik-tik-kim-o-hatch-${clip}"><rect/></clipPath><g class="in" clip-path="url(#tik-tik-kim-o-hatch-${clip})"></g>`, { parent, inert: true })
    this.way = this.at.$('.in')
    this.head = g.add('', { parent: this.way! })
    this.doors = [g.add('', { parent: this.at }), g.add('', { parent: this.at })]
    this.plate = plate(g, plates, 150, 130, () => { poked(); if (this.open) this.tickle(); else void this.peep(1.3) })
    this.plate.ctl.enabled = false
  }
  place(b: Box): void {
    this.box = b
    this.at.$('.frame')!.innerHTML = hatchFrame(b)
    const r = this.at.$('clipPath rect')!
    for (const k of ['x', 'y'] as const) r.setAttribute(k, String(b[k] - (k === 'y' ? 40 : 0)))
    r.setAttribute('width', String(b.w)); r.setAttribute('height', String(b.h + 40))
    this.plate.sprite.at(b.x + b.w / 2, b.y + b.h / 2)
    this.doors.forEach((s, i) => { s.draw(shutter(b.w / 2, b.h)); s.at(i ? b.x + b.w : b.x, b.y); s.sx = i ? -this.shut : this.shut })
    this.head.at(b.x + b.w / 2, b.y + b.h + (this.open ? -this.rise : 120))
  }
  private get shut(): number { return this.open ? 0.16 : 1 }
  private get rise(): number { return this.box.h > 130 ? 52 : 34 }
  private set(open: boolean): Promise<void> {
    this.open = open
    this.doors.forEach((s, i) => void s.to({ sx: i ? -this.shut : this.shut }, { d: open ? 0.22 : 0.18, ease: open ? 'back' : 'in' }))
    return this.head.to({ y: this.box.y + this.box.h + (open ? -this.rise : 120) }, { d: open ? 0.3 : 0.16, ease: open ? 'back' : 'in' })
  }
  /** Tapped on the nose while he looks out. */
  private tickle(): void {
    const { g } = this
    ownSound(g, 'kamil'); g.sfx('bubble', { pitch: 1.3, vol: 0.6 })
    void this.head.hop(14, 0.25); void this.head.wobble(12)
    this.bubbles(5)
  }
  private bubbles(n: number): void {
    const p = this.plate.sprite.center()
    this.g.burst(p.x, p.y, { n, shape: 'bubble', colors: ['#fff', P.foam], gravity: -140, power: 200, size: 24, life: 1.3 })
  }
  async peep(sec: number): Promise<void> {
    const { g } = this, much = Math.min(3, this.calls++)
    this.head.draw(`<g transform="scale(${this.box.h > 130 ? 1 : 0.82})"><path d="M-54 60C-54 20 -20 14 0 14S54 20 54 60V120H-54Z" fill="${darken(P.pale, 0.06)}"/>${kamilHead(much > 1 ? 'wow' : 'smile', much)}${foam([[-50, 60, 14], [-34, 66, 11]])}</g>`)
    g.sfx('creak', { pitch: 1.5 })
    await this.set(true)
    g.sfx('bubble'); void this.head.wobble(8)
    this.bubbles(6 + much * 4)
    await g.wait(sec)
    await this.set(false)
    g.sfx('click')
  }
  enable(): void { this.plate.ctl.enabled = true }
}

/** The bell beside the door has been broken for years. */
export class Bell {
  private at: Sprite
  private button: Sprite
  private plate: ReturnType<typeof plate>
  constructor(private g: Game, parent: Sprite, plates: Sprite, rung: () => void) {
    this.at = g.add(bellArt(), { parent, inert: true })
    this.button = g.add(bellButton(), { parent: this.at, y: 20 })
    this.plate = plate(g, plates, 120, 130, () => { this.ring(); rung() })
    this.plate.ctl.enabled = false
  }
  place(p: Spot): void { this.at.at(p.x, p.y); this.plate.sprite.at(p.x, p.y) }
  enable(): void { this.plate.ctl.enabled = true }
  private ring(): void {
    const { g, button } = this
    g.sfx('cizirt', { vol: 0.7 })
    for (let i = 0; i < 5; i++) g.tone({ wave: 'square', from: 240 - i * 26, dur: 0.05, vol: 0.05, delay: i * 0.08, lp: 1400 })
    void this.at.shake(5)
    button.stop()
    void button.to({ y: 62, rot: 24 }, { d: 0.18, ease: 'in' }).then(() => button.wobble(40))
    void button.to({ y: 20, rot: 0 }, { d: 0.35, delay: 1.3, ease: 'back' })
  }
}

/** From here somebody walks up to the middle of the door: just beside it. */
const FAR = 205
/** Under the closed door of the party there is light, and in it one sees the feet of whoever has come up the stairs. */
export class Doorstep {
  readonly at: Sprite
  private callers: Sprite
  private feet: Sprite[] = []
  private run = 0

  constructor(private g: Game, parent: Sprite) {
    this.at = g.add('<clipPath id="tik-tik-kim-o-under"><path/></clipPath><path class="light" fill="#FFE9AE" opacity=".85"/><g class="in" clip-path="url(#tik-tik-kim-o-under)"></g>', { parent, inert: true, alpha: 0 })
    this.callers = g.add('', { parent: this.at.$('.in')! })
  }
  place(p: Spot, w: number): void {
    this.at.at(p.x, p.y)
    for (const path of this.at.el.querySelectorAll('clipPath path, .light')) path.setAttribute('d', underDoor(w))
  }
  /** `count` people walk up to the door from the side of its handle, louder with every step. With 0 there is light, and nobody in it. */
  async come(count: number, sec: number): Promise<void> {
    const { g } = this, run = ++this.run, steps = Math.round(sec / 0.15)
    this.callers.draw('')
    this.feet = Array.from({ length: count * 2 }, () => g.add(footShadow(), { parent: this.callers, x: FAR }))
    void this.at.stop().to({ alpha: 1 }, { d: 0.15 })
    for (let s = 1; count && s <= steps; s++) {
      await g.wait(sec / (steps + 0.5))
      if (run !== this.run) return
      stepSound(g, 0.35 + (0.65 * s) / steps)
      this.feet.forEach((foot, i) => {
        // The feet of one pair take turns; whoever leads walks through to the far side.
        const goal = ((i >> 1) - (count - 1) / 2) * 128 + (i % 2 ? 23 : -23), on = s === steps ? 1 : Math.min(1, (s + (i % 2 === s % 2 ? 0.5 : -0.5)) / steps)
        void foot.to({ x: FAR + (goal - FAR) * on }, { d: 0.11 })
        if (i % 2 === s % 2) void foot.hop(12, 0.12)
      })
    }
  }
  /** They knock, or have heard something: a little hop. */
  hop(): void { this.feet.forEach((f, i) => { if (i % 2) void f.hop(9, 0.16) }) }
  leave(): void { this.run++; void this.at.stop().to({ alpha: 0 }, { d: 0.12 }) }
}
