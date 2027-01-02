import { type Game, type Pt, type Sprite } from '../../kit'
import { fromBeard, layout } from './layout'
import { Poke, thingLodger, type Lodger } from './poke'
import { voiceOf } from './sound'
import type { ThingId } from './things'

export type LodgerId = ThingId | 'mice' | 'bumper'
/** Somebody or something in the beard. It stays where it is until it is pulled; `cover` only hides it. */
export interface Hidden {
  id: LodgerId; which: number; x: number; y: number
  poke: Poke | null
  /** Passes of the comb while it was covered, and whether the comb is over it now. */
  passes: number; under: boolean
  /** A glimpse ends here (0: it stays out). */
  until: number
  /** Nothing needs choosing: the third stroke of the comb hooks it out. */
  easy: boolean; strokes: number
}
/** A sideways stroke shows an end only for a moment. */
const GLIMPSE = 0.75

export class Nest {
  readonly items: Hidden[] = []
  /** Art of lodgers that are not things. */
  readonly art: Partial<Record<LodgerId, Lodger>> = {}
  onShow: (h: Hidden) => void = () => {}
  /** Whoever was only out for a moment has gone inside again. */
  onHide: (h: Hidden) => void = () => {}
  private group: Sprite
  constructor(private g: Game) {
    this.group = g.add('', { inert: true })
    g.onLayout(() => { const b = layout(g).beard; this.group.at(b.x, b.y); this.group.scale = b.s })
    g.tick((_dt, now) => { for (const h of this.items) if (h.poke && h.until && now > h.until) this.slipBack(h) })
    // Everything that sticks out moves now and then, all alike: no end says "take me".
    g.every(3.4, () => { for (const h of this.items) if (h.poke && !h.until) h.poke.wiggle() })
  }
  add(id: LodgerId, which: number, at: Pt, easy = false): Hidden {
    const h: Hidden = { id, which, x: at.x, y: at.y, poke: null, passes: 0, under: false, until: 0, easy, strokes: 0 }
    this.items.push(h)
    return h
  }
  find(id: LodgerId): Hidden | undefined { return this.items.find(h => h.id === id) }
  /** Stage position of the middle of what shows. */
  where(h: Hidden): Pt { return fromBeard(this.g, { x: h.x, y: h.y - 22 }) }
  /** Nearest end that sticks out, within `r` beard units. */
  at(p: Pt, r: number): Hidden | null {
    let best: Hidden | null = null, bestD = r
    for (const h of this.items) {
      if (!h.poke || h.id === 'mice') continue
      const reach = h.id === 'bumper' ? 60 : 0, d = Math.max(0, Math.hypot(p.x - h.x, p.y - (h.y - 22)) - reach)
      if (d < bestD) { bestD = d; best = h }
    }
    return best
  }
  /** The mice, if they are out and `p` is on one of them, on their table or on their hole. */
  miceAt(p: Pt): Hidden | null {
    const h = this.find('mice')
    return h?.poke && Math.abs(p.x - h.x) < 92 && p.y > h.y - 112 && p.y < h.y + 40 ? h : null
  }
  /** Out it comes, and stays out until the beard goes "pof"; or only for a glimpse. */
  show(h: Hidden, glimpse = false, dark = false): void {
    // The mice come and go as they please: nobody holds their curtain open.
    if (h.poke && h.id === 'mice') return
    h.until = glimpse ? this.g.clock.now + GLIMPSE : 0
    if (h.poke) return
    const lodger = this.art[h.id] ?? thingLodger(h.id as ThingId, h.which)
    h.poke = new Poke(this.g, this.group, lodger, h, ((h.x * 7 + h.y * 3) % 17) - 8, dark)
    void h.poke.show()
    this.g.sfx('pop', { pitch: glimpse ? 1.5 : 1.1 })
    if (h.id !== 'mice' && h.id !== 'bumper') voiceOf(this.g, h.id, glimpse ? 0.5 : 1)
    this.onShow(h)
  }
  private slipBack(h: Hidden): void { void h.poke?.hide(); h.poke = null; h.until = 0; this.g.sfx('swish', { pitch: 1.5, vol: 0.5 }); this.onHide(h) }
  /** The comb is at `p`. Returns whatever it passes over anew. While the bumper is out, nobody else pushes in front of it. */
  passed(p: Pt, half: number): Hidden[] {
    const bumper = this.find('bumper')
    return (bumper ? [bumper] : this.items).filter(h => {
      const under = Math.abs(h.x - p.x) < half && Math.abs(h.y - p.y) < 56, news = under && !h.under
      h.under = under
      return news
    })
  }
  /** Somebody has tapped here on purpose. */
  stay(p: Pt, half: number): void { for (const h of this.items) if (h.until && h.id !== 'mice' && Math.abs(h.x - p.x) < half && Math.abs(h.y - p.y) < 56) h.until = 0 }
  lift(): void { for (const h of this.items) h.under = false }
  remove(h: Hidden): void { void h.poke?.sprite.remove(); h.poke = null; this.items.splice(this.items.indexOf(h), 1) }
  /** "Pof": all covered, nothing moved. */
  cover(): void { for (const h of this.items) { if (h.poke) void h.poke.hide(); h.poke = null; h.until = 0; h.passes = 0; h.strokes = 0 } }
}
