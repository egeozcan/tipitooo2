import { C, cut, mix, smooth, type Game, type Sprite } from '../../kit'
import { dot, fill, line, rim } from './body'
import type { Lay } from './layout'
import { P } from './palette'
import { pileArt } from './still'
import type { Thing } from './words'

/** What a guest wants: one thing, or a pile of them. In a riddle only the marks of the helpers can be seen. */
export interface Order { star: Thing; helpers: readonly Thing[]; riddle: boolean; got: Thing[] }
export const wantedOf = (o: Order): Thing[] => [o.star, ...o.helpers]
export const missing = (o: Order): Thing[] => wantedOf(o).filter(t => !o.got.includes(t))

/** Not quite white, or salt and ice could not be seen in it. */
const SHEET = '#E7DCF6'
const shape = (w: number, h: number): string => smooth([[-w * 0.46, h * 0.24], [-w * 0.5, -h * 0.14], [-w * 0.3, -h * 0.44], [0, -h * 0.5], [w * 0.3, -h * 0.44], [w * 0.5, -h * 0.14], [w * 0.46, h * 0.24], [w * 0.22, h * 0.48], [-w * 0.22, h * 0.48]], true, 1)

/** The thought bubble of a guest. Whatever has come gets a golden edge, and a thing that is still missing turns pale. */
export class Bubble {
  readonly sprite: Sprite
  private order: Order | null = null
  private dots = false
  /** The helper of a riddle has been given away. */
  private told = false
  private l!: Lay
  constructor(private g: Game, parent: Sprite) { this.sprite = g.add('', { parent, scale: 0 }); this.sprite.visible = false }
  get shown(): boolean { return !!this.order }
  relayout(l: Lay): void { this.l = l; this.sprite.at(l.bubble.x, l.bubble.y); this.paint() }

  open(order: Order, dots = false): void {
    this.order = order; this.dots = dots; this.told = false
    this.paint()
    this.sprite.visible = true; this.sprite.scale = 0
    void this.sprite.to({ scale: 1 }, { d: 0.45, ease: 'back' })
    this.sprite.idle('bob', 0.6, 3)
    this.g.sfx('pop', { pitch: 0.8 })
  }
  /** Show the picture instead of the dots. */
  reveal(): void { if (!this.dots) return; this.dots = false; this.paint(); void this.sprite.pop(1.2); this.g.sfx('pop') }
  /** Shows the helper of a riddle. False if it was known already. */
  tell(): boolean { if (this.told) return false; this.told = true; this.paint(); void this.sprite.pop(1.12); return true }
  swell(): void { if (this.order) { void this.sprite.pop(1.3); this.reveal() } }
  got(): void { this.paint(); void this.sprite.pop(1.22) }
  async close(): Promise<void> {
    if (!this.order) return
    this.order = null
    await this.sprite.to({ scale: 0 }, { d: 0.25, ease: 'inBack' })
    if (!this.order) this.sprite.visible = false
  }
  private paint(): void {
    const o = this.order
    if (!o) return
    const { l } = this, all = wantedOf(o), w = all.length > 1 ? l.bubble.wide : l.bubble.w, h = l.bubble.h * (all.length > 1 ? 1.1 : 1), clip = 'muz-buz-tuz-bubble', d = shape(w, h)
    const tail = l.bubble.tail.map((p, i) => cut.circle(p.x - l.bubble.x, p.y - l.bubble.y, i ? 7 : 10, SHEET, { sh: 3 })).join('')
    const some = o.got.length > 0, full = o.got.length === all.length
    // The marks of a riddle stay as they are: they are small, and they still have to be recognised.
    const part = (t: Thing | null, art: string) => (o.got.includes(t ?? o.star) ? rim(art, P.gold, 24) + art : some && !(t && o.riddle && !this.told) ? `<g opacity=".42">${art}</g>` : art)
    // One dot for every thing, filled from the left.
    const ticks = all.length > 1 ? all.map((_, i) => { const x = (w / all.length) * (i + 0.5) - w / 2; return i < o.got.length ? dot(x, h * 0.4, 9, C.grass) + line(`M${x - 4} ${h * 0.4}l3 4l6 -8`, SHEET, 3.5) : dot(x, h * 0.4, 7, mix(SHEET, P.velvet, 0.25)) }).join('') : ''
    const inside = this.dots ? [-34, 0, 34].map(x => dot(x, 4, 11, P.velvet)).join('') : pileArt({ star: o.star, joins: o.helpers }, w * (all.length > 1 ? 0.8 : 0.76), h * (all.length > 1 ? 0.8 : 0.84), { marks: o.riddle && !this.told, middle: true, part })
    this.sprite.draw(tail + cut.path(d, full ? P.goldLight : SHEET) + `<clipPath id="${clip}"><path d="${d}"/></clipPath><g clip-path="url(#${clip})">${fill(`M${-w / 2} ${h * 0.34}Q0 ${h * 0.2} ${w / 2} ${h * 0.34}V${h}H${-w / 2}Z`, P.velvet, 'opacity=".07"')}</g><g transform="translate(0 ${all.length > 1 ? -8 : 0})">${inside}</g>${ticks}`)
  }
}
