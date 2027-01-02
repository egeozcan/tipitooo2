import { cut, darken, smooth, type Game, type Sprite } from '../../kit'
import { maskFace, silhouette } from './figure'
import { garlandLine } from './layout'
import { PIC_COLOUR, P } from './palette'
import type { State } from './plan'
import type { Who } from './rig'

/** One paper doll, cut out by somebody who fell through a sheet. */
export interface Doll { who: Who; pose: State['pose']; flip: boolean }
const MOST = 9
const TUNE = { star: 79, ball: 72, pencil: 84, teapot: 76 } as const
const dollArt = (d: Doll) => {
  const c = PIC_COLOUR[d.pose]
  return `<g transform="scale(.5)${d.flip ? ' rotate(180)' : ''}"><g opacity=".16" transform="translate(3 9)">${silhouette(d.who, d.pose, P.navy, 5)}</g>${silhouette(d.who, d.pose, c, 5)}${maskFace(d.who, d.pose, P.cream, darken(c, 0.45))}</g><g transform="translate(0 -46)">${cut.rect(-5, -9, 10, 20, 3, P.wood, { sh: 1.5 })}</g>`
}

/** Small and sideways there is a gap in the row, because the diver on the board stands right below: four on the left, five on the right. */
const apart = (i: number) => (i < 4 ? 0.055 + i * 0.083 : 0.55 + (i - 4) * 0.085)

/** The string with the last nine cut-outs. Kept from visit to visit. */
export class Garland {
  /** 0 = small, overhead; 1 = full size in front of everything. */
  big = 0
  private dolls: { doll: Doll; sprite: Sprite; x: number; y: number; fly: number; swing: number; spin: number }[] = []
  private readonly root: Sprite; private readonly string: Sprite
  private playing = false

  /** `parent`: behind the tower, `front`: where it hangs while it is big. */
  constructor(private g: Game, private parent: Sprite, private front: Sprite, saved: Doll[], touched: () => void) {
    this.root = g.add('', { parent })
    this.string = g.add('', { parent: this.root, inert: true })
    for (const d of saved.slice(-MOST)) this.hang(d)
    this.root.visible = false
    // As far down as the dolls reach. The drop hangs in front of it.
    g.onLayout(() => this.root.setHit([-700, -40, 2400, g.pos(385, 440)]))
    this.root.touchable = false
    // Every doll is a key: touch one, or sweep along all of them. A mere touch is followed by the whole tune.
    let last: unknown = null
    const key = (x: number) => {
      const d = this.dolls.reduce<(typeof this.dolls)[number] | null>((a, e) => (!a || Math.abs(e.sprite.x - x) < Math.abs(a.sprite.x - x) ? e : a), null)
      if (d && d !== last) { last = d; this.strike(d) }
    }
    g.drag(this.root, { home: false, keep: true, quiet: true, lift: 1, front: false, limit: () => ({ x: 0, y: 0 }), onGrab: p => { touched(); last = null; key(p.x) }, onMove: p => { touched(); key(p.x) } })
    g.tap(this.root, () => { g.after(0.25, () => void this.play()) })
  }
  show(on: boolean): void { this.root.visible = on }
  get list(): Doll[] { return this.dolls.map(d => d.doll) }
  private hang(doll: Doll, from?: { x: number; y: number }): void {
    const sprite = this.g.add(dollArt(doll), { parent: this.root, inert: true }), d = { doll, sprite, x: from?.x ?? 0, y: from?.y ?? 0, fly: from ? 0 : 1, swing: 0, spin: 0 }
    this.dolls.push(d)
    while (this.dolls.length > MOST) { const old = this.dolls.shift()!; void old.sprite.to({ y: old.sprite.y + 300, alpha: 0, rot: 90 }, { d: 0.6, ease: 'in' }).then(() => old.sprite.remove()) }
    if (from) void this.g.tween(d, { fly: 1 }, { d: 0.75, ease: 'inOut' }).then(() => { d.spin = 240; this.g.sfx('click', { pitch: 1.4, vol: 0.5 }) })
  }
  /** A new doll sails up from the sheet it was cut out of. */
  add(doll: Doll, from: { x: number; y: number }): void { this.hang(doll, from) }
  /** Come down full size, or go back up. */
  async drop(down: boolean): Promise<void> {
    this.root.touchable = down
    if (down) this.root.moveTo(this.front)
    await this.g.tween<Garland>(this, { big: down ? 1 : 0 }, { d: down ? 0.9 : 0.5, ease: down ? 'bounce' : 'inOut' })
    if (!down) this.root.moveTo(this.parent)
  }
  private strike(d: { doll: Doll; sprite: Sprite; spin: number }): void {
    d.spin += 300; void d.sprite.hop(26, 0.3)
    this.g.note('marimba', TUNE[d.doll.pose] + (d.doll.flip ? -12 : 0), { vol: 0.6 }); this.g.note('bell', TUNE[d.doll.pose] + 12, { vol: 0.14 })
  }
  /** Every doll is a note. */
  async play(): Promise<void> {
    if (this.playing || this.big < 0.9) return
    this.playing = true
    for (const d of [...this.dolls]) {
      if (this.big < 0.9) break
      this.strike(d)
      await this.g.wait(0.2)
    }
    this.playing = false
  }

  tick(dt: number, now: number): void {
    if (!this.root.visible) return
    const { a, b, sag } = garlandLine(this.g.portrait), k = this.big, n = this.dolls.length, W = this.g.W, end = this.g.pos(178, 270), rise = this.g.pos(140, 90)
    const A = { x: a.x + (-30 - a.x) * k, y: a.y + (end - a.y) * k }, B = { x: b.x + (W + 30 - b.x) * k, y: b.y + (end - b.y) * k }
    // Small it is one long swag; big it is pinned up in the middle, which leaves room for the drop.
    const at = (u: number) => {
      const v = (2 * u) % 1
      return { x: A.x + (B.x - A.x) * u, y: A.y + (B.y - A.y) * u + sag * 4 * u * (1 - u) * (1 - k) + (40 * 4 * v * (1 - v) - rise * (1 - Math.abs(2 * u - 1))) * k }
    }
    const line = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => at(i / 8)).map(p => [p.x, p.y] as const)
    this.string.draw(`<path d="${smooth(line.slice(0, 5), false)}${smooth(line.slice(4), false)}" fill="none" stroke="${P.magenta}" stroke-width="${4 + k * 2}" stroke-linecap="round"/>`)
    const room = (B.x - A.x) / (MOST + 0.6), full = Math.min(1.5, (room * 1.28) / 92)
    this.dolls.forEach((d, i) => {
      const even = (i + 0.8 + (MOST - n) / 2) / (MOST + 0.6), u = even + (this.g.portrait ? 0 : apart(i + ((MOST - n) >> 1)) - even) * (1 - k), p = at(u), s = 0.62 + (full - 0.62) * k
      d.spin += (-d.swing * 60 - d.spin * 2.2) * dt; d.swing += d.spin * dt
      const t = d.fly, x = d.x + (p.x - d.x) * t, y = d.y + (p.y + 44 * s - d.y) * t - Math.sin(t * Math.PI) * 60
      d.sprite.at(x, y); d.sprite.scale = s * (1 + Math.sin(t * Math.PI) * 0.9)
      d.sprite.rot = d.swing + Math.sin(now * 1.4 + i * 1.3) * 4 + (1 - t) * 300
    })
  }
}
