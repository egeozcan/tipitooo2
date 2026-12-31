import { ease, type Game, type Mood, type Pt, type Sprite } from '../../kit'
import type { Layout } from './layout'
import { pamukArt, HEAD_TOP, type PamukPose } from './pamuk'
import { parcelArt, type Pattern } from './quilt'

const THICK = 36
interface Parcel { pattern: Pattern; sprite: Sprite; /** Still on its way to the pile. */ away: boolean }

/** Pamuk and the pile on his head, which sways after everything he does. */
export class Apprentice {
  readonly body: Sprite
  /** From his head upwards. */
  readonly pile: Parcel[] = []
  private readonly parcels: Sprite
  private sway = 0; private vSway = 0
  private dip = 0; private vDip = 0
  /** How far the pile has slid down over his eyes, 0 … 1. */
  private readonly slip = { v: 0 }
  private mood: Mood = 'smile'
  private pose: PamukPose = 'carry'
  busy = false

  constructor(private g: Game, private lay: () => Layout, parent: Sprite) {
    const group = g.add('', { parent })
    this.body = g.add(pamukArt(), { parent: group }).idle('breathe', 0.7)
    this.parcels = g.add('', { parent: group })
    this.home()
    g.tick(dt => this.frame(dt))
  }
  private home(): void { const p = this.lay().pamuk; this.body.at(p.x, p.y); this.body.sx = this.body.sy = p.s }
  look(mood: Mood, pose: PamukPose = 'carry'): void {
    if (mood === this.mood && pose === this.pose) return
    this.mood = mood; this.pose = pose
    this.body.draw(pamukArt(mood, pose))
  }
  private flash(mood: Mood, sec = 0.8): void { this.look(mood, this.pose); this.g.after(sec, () => { if (!this.busy && this.mood === mood) this.look('smile') }) }
  /** Where the lower edge of parcel `i` lies. */
  private level(i: number): number { return this.body.y - (HEAD_TOP - this.slip.v * 40) * this.lay().pamuk.s - i * THICK * this.lay().pamuk.s }

  /** Give him parcels without any fuss. */
  load(patterns: readonly Pattern[]): void { for (const p of patterns) this.pile.push({ pattern: p, sprite: this.g.add(parcelArt(p), { parent: this.parcels }), away: false }) }
  /** A whipped quilt comes flying: it lands on the pile as a parcel. Resolves when he has got it. */
  async catch(pattern: Pattern, from: Pt, d: number): Promise<void> {
    const { g } = this, s = g.add(parcelArt(pattern), { parent: this.parcels, x: from.x, y: from.y }), p: Parcel = { pattern, sprite: s, away: true }
    this.pile.push(p)
    const way = { t: 0 }, k = this.lay().pamuk.s
    s.sx = k * 2.4; s.sy = k * 2
    await g.tween(way, { t: 1 }, {
      d, ease: 'linear', onUpdate: () => {
        const t = way.t, x = this.body.x, y = this.level(this.pile.indexOf(p)), e = ease.out(t)
        s.at(from.x + (x - from.x) * e, from.y + (y - from.y) * t * t - Math.sin(Math.PI * t) * 60)
        s.rot = 360 * (1 - e) * (from.x < x ? -1 : 1)
        s.sx = k * (2.4 - 1.4 * e); s.sy = k * (2 - e)
      },
    })
    p.away = false
    s.rot = 0
    this.vDip += 260; this.vSway += (from.x < this.body.x ? 1 : -1) * 34
    void this.body.squash(0.16)
    if (!this.busy) this.flash(this.pile.length > 3 ? 'wow' : 'happy')
  }
  /** Take the top parcel off his pile; it is somebody else's now. Null while they are all in the air. */
  give(): { pattern: Pattern; sprite: Sprite } | null {
    const i = this.pile.findLastIndex(p => !p.away)
    if (i < 0) return null
    const [p] = this.pile.splice(i, 1)
    this.vDip -= 160; this.vSway += 12
    return { pattern: p.pattern, sprite: p.sprite }
  }
  poke(): void {
    this.vSway += (this.sway > 0 ? -1 : 1) * 62
    void this.body.wobble(6)
    this.flash('joy')
    this.g.sfx('creak', { vol: 0.6, pitch: 1.4 })
  }
  covers(p: Pt): boolean {
    const { x, y } = this.body, s = this.lay().pamuk.s
    return Math.abs(p.x - x) < 62 * s && p.y < y + 14 && p.y > this.level(this.pile.length) - 12
  }
  /** Blind under his pile he tiptoes to `to` and crashes into the shelf. */
  async stumble(to: Pt, d: number): Promise<void> {
    const { g } = this, from = { x: this.body.x, y: this.body.y }, way = { t: 0 }
    this.busy = true
    void g.tween(this.slip, { v: 1 }, { d: 0.25, ease: 'back' })
    this.look('smile')
    const steps = g.every(0.14, () => g.sfx('tap', { vol: 0.35, pitch: 0.6 + (this.body.rot > 0 ? 0.1 : 0) }))
    await g.tween(way, { t: 1 }, {
      d, ease: t => t * t * (1.6 - 0.6 * t), onUpdate: () => {
        const t = way.t
        this.body.at(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t - Math.abs(Math.sin(t * d * 22)) * 9)
        this.body.rot = Math.sin(t * d * 22) * 6
        this.vSway += Math.cos(t * d * 22) * 5
      },
    })
    steps()
    this.slip.v = 0
    this.body.rot = -14
    void this.body.squash(0.4)
    this.look('wow', 'push')
  }
  /** Back to his place at a run. */
  async back(): Promise<void> {
    this.look('joy')
    await this.g.wait(0.35)
    const p = this.lay().pamuk
    void this.body.to({ rot: 0 }, { d: 0.2 })
    await this.body.to({ x: p.x, y: p.y }, { d: 0.6, ease: 'inOut' })
    void this.body.squash(0.18)
    this.look('smile')
    this.busy = false
  }
  /** Take the whole pile away at once: in the crash every parcel flies by itself. */
  scatter(): { pattern: Pattern; sprite: Sprite }[] { return this.pile.splice(0) }
  async bow(): Promise<void> {
    this.busy = true
    this.look('happy')
    // The pile bows, too, a little later.
    this.vSway -= 90
    await this.body.to({ rot: -20 }, { d: 0.25, ease: 'back' })
    this.g.sfx('creak', { vol: 0.4 })
    await this.body.to({ rot: 0 }, { d: 0.35, ease: 'back', delay: 0.25 })
    this.vSway += 40
    this.look('smile')
    this.busy = false
  }
  private frame(dt: number): void {
    this.vSway += (-this.sway * 90 - this.vSway * 3.4) * dt; this.sway += this.vSway * dt
    this.vDip += (-this.dip * 300 - this.vDip * 9) * dt; this.dip += this.vDip * dt
    const k = this.lay().pamuk.s, lean = (this.body.rot * Math.PI) / 180
    this.pile.forEach((p, i) => {
      if (p.away) return
      const up = i + 1, h = this.body.y - this.level(i)
      p.sprite.at(this.body.x + Math.sin(lean) * h + this.sway * up * 0.55 + Math.sin(up * 2.1) * 3, this.level(i) + Math.max(-14, this.dip * (0.5 + 0.12 * up)))
      p.sprite.rot = this.body.rot * 0.8 + this.sway * 0.35 + Math.sin(up * 1.7) * 1.4
      p.sprite.sx = p.sprite.sy = k
    })
  }
  relayout(): void { if (!this.busy) this.body.stop(); this.home() }
}
