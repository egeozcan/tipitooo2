import type { Game, Pt, Sprite } from '../../kit'
import { frillArt, mattressArt } from './bed'
import type { Layout } from './layout'
import { pinArt } from './props'

export type PinState = 'hidden' | 'shut' | 'open'

/** The mattress on the floor and the safety pin that holds its right corner. */
export class Mattress {
  pin: PinState = 'hidden'
  /** How far a finger pulls it, −1 … 1, or null. */
  held: number | null = null
  gone = false
  private readonly slab: Sprite
  private readonly frill: Sprite
  private readonly needle: Sprite
  private pull = 0; private vPull = 0
  private sag = 0; private vSag = 0
  private flap = 0; private vFlap = 0
  private drawn = ''

  constructor(private g: Game, private lay: () => Layout, readonly group: Sprite) {
    this.slab = g.add('', { parent: group })
    this.needle = g.add(pinArt(), { parent: group, scale: 1.22 })
    this.needle.visible = false
    this.frill = g.add(frillArt(), { parent: group })
    this.relayout()
    g.tick(dt => this.frame(dt))
  }
  relayout(): void {
    const l = this.lay()
    this.needle.at(l.pin.x, l.pin.y)
    this.hangFrill()
    this.drawn = ''
  }
  /** Over the pin, or flopped down beside it. */
  private get frillPlace() { const { right, top } = this.lay().bed, down = this.pin !== 'hidden'; return { x: right - (down ? 86 : 56), y: top + (down ? 40 : 14), rot: down ? 24 : 0 } }
  private hangFrill(): void { const { x, y, rot } = this.frillPlace; this.frill.stop(); this.frill.at(x, y); this.frill.rot = rot }
  covers(p: Pt): boolean {
    const b = this.lay().bed
    return !this.gone && p.x > b.left - 34 && p.x < b.right + 34 && p.y > b.top - 34 && p.y < b.bottom + 34
  }
  onPin(p: Pt): boolean {
    const z = this.lay().pinZone
    return this.pin !== 'hidden' && !this.gone && Math.abs(p.x - z.x) < z.r && Math.abs(p.y - z.y) < z.r + 8
  }
  /** Something heavy lands on it. */
  thump(v: number): void { this.vSag += v }
  /** Tapped: *tınn*. */
  twang(): void {
    this.vSag += 9
    this.g.tone({ wave: 'triangle', from: 330, to: 318, dur: 0.7, vol: 0.2, vib: [11, 0.02] })
    this.g.sfx('boing', { vol: 0.35, pitch: 1.5 })
  }
  /** Let go of a stretched mattress. */
  snap(): void {
    this.held = null
    this.vSag += 6
    this.g.sfx('boing', { pitch: 0.8 })
    this.g.tone({ wave: 'triangle', from: 247, to: 240, dur: 0.8, vol: 0.2, vib: [9, 0.03] })
    if (this.pin === 'shut') this.rattle()
  }
  /** The pin or its loose corner was brushed in passing. */
  rattle(): void { if (this.pin === 'open') this.flutter(); else { void this.needle.wobble(26); this.jingle() } }
  jingle(): void { [0, 0.09, 0.2, 0.27].forEach((d, i) => this.g.note('bell', [93, 98, 91, 96][i], { vol: 0.13, delay: d, dur: 0.35 })) }

  /** The frill flops down and the pin swings into view, twice, then hangs still. */
  async reveal(): Promise<void> {
    if (this.pin !== 'hidden') return
    const { g, needle: n } = this
    this.pin = 'shut'
    g.sfx('swish')
    void this.frill.to(this.frillPlace, { d: 0.35, ease: 'bounce' })
    n.visible = true; n.rot = -95
    this.jingle()
    await n.to({ rot: 34 }, { d: 0.3, ease: 'inOut' })
    await n.to({ rot: -20 }, { d: 0.34, ease: 'inOut' })
    this.jingle()
    await n.to({ rot: 9 }, { d: 0.3, ease: 'inOut' })
    await n.to({ rot: 0 }, { d: 0.25, ease: 'inOut' })
  }
  open(): void {
    this.pin = 'open'
    this.needle.draw(pinArt(true))
    this.g.sfx('click', { pitch: 0.8 }); this.g.sfx('snap')
    void this.needle.wobble(30); void this.needle.pop(1.15)
    this.vFlap += 9
  }
  shut(): void {
    this.pin = 'shut'
    this.needle.draw(pinArt())
    this.g.sfx('click'); void this.needle.wobble(14)
  }
  /** The loose corner, tapped. */
  flutter(): void { this.vFlap += 7; this.g.sfx('rustle'); this.g.sfx('swish', { vol: 0.5 }) }
  /** Where the hand takes hold of the loose corner. */
  get corner(): Pt { const l = this.lay(); return { x: l.pinZone.x - 10, y: l.pinZone.y + 8 } }

  /** Out from under everything, never to be seen again. */
  shoot(dir: number): void {
    this.gone = true; this.held = null
    const v = this.g.view, far = dir > 0 ? v.x + v.w + 400 : v.x - 900
    void this.group.to({ x: far, rot: dir * 5 }, { d: Math.abs(far) / 2600 + 0.1, ease: 'linear' }).then(() => { this.group.visible = false })
  }

  private frame(dt: number): void {
    if (this.gone) return
    const spring = (x: number, v: number, to: number, k: number, c: number) => (v + (to - x) * k * dt) * Math.exp(-c * dt)
    this.vPull = spring(this.pull, this.vPull, this.held ?? 0, this.held == null ? 520 : 700, this.held == null ? 7 : 30); this.pull += this.vPull * dt
    this.vSag = spring(this.sag, this.vSag, 0, 420, 8); this.sag += this.vSag * dt
    const loose = this.pin === 'open'
    this.vFlap = spring(this.flap, this.vFlap, loose ? 0.55 + 0.12 * Math.sin(this.g.clock.now * 2.4) : 0, 160, 5); this.flap += this.vFlap * dt
    const shape = [this.pull.toFixed(3), loose, this.flap.toFixed(2), this.sag.toFixed(2)].join()
    if (shape === this.drawn) return
    this.drawn = shape
    this.slab.draw(mattressArt({ ...this.lay().bed, pull: this.pull, loose, flap: this.flap, sag: this.sag }))
    if (loose) this.needle.at(this.lay().pin.x + this.pull * 60, this.lay().pin.y - this.flap * 30)
  }
}
