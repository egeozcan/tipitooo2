import type { Game, Mood, Pt, Sprite } from '../../kit'
import type { Beat } from './beat'
import { place, type Layout } from './layout'
import { lumpArt, LUMPS, type LumpId } from './lumps'
import { moveOf, sing } from './moves'

export type Where = 'nowhere' | 'shelf' | 'flying' | 'tower' | 'queued'
export interface Lump { id: LumpId; sprite: Sprite; where: Where; mood: Mood; /** Every squashing leaves it flatter. */ flat: number; known: boolean }

/** The six squashed things: they fly out of the tower, sit on the shelf and dive back in. */
export class Shelf {
  readonly lumps: Lump[]
  /** Shows its own shove, as a hint for a dream. */
  private acting = new Set<LumpId>()
  constructor(private g: Game, private lay: () => Layout, private beat: Beat, group: Sprite) {
    this.lumps = LUMPS.map(id => {
      const sprite = g.add(lumpArt(id), { parent: group })
      sprite.visible = false
      return { id, sprite, where: 'nowhere', mood: 'smile', flat: 1, known: false }
    })
    g.tick(() => this.sway())
  }
  get(id: LumpId): Lump { return this.lumps.find(l => l.id === id)! }
  get here(): Lump[] { return this.lumps.filter(l => l.where === 'shelf') }
  spot(id: LumpId): Pt { return place(this.lay(), LUMPS.indexOf(id)) }
  private get size(): number { return this.lay().portrait ? 0.92 : 0.94 }

  look(l: Lump, mood: Mood): void { if (l.mood !== mood) { l.mood = mood; l.sprite.draw(lumpArt(l.id, mood)) } }
  /** A face for a moment. */
  flash(l: Lump, mood: Mood, sec = 0.9): void { this.look(l, mood); this.g.after(sec, () => { if (l.mood === mood) this.look(l, 'smile') }) }

  /** Somersault out of the tower, over to the shelf. */
  async fly(id: LumpId, from: Pt, dir: number, o: { delay?: number } = {}): Promise<void> {
    const { g } = this, l = this.get(id), s = l.sprite, to = this.spot(id), way = { t: 0 }
    l.where = 'flying'; l.known = true
    // The rolling pin is low as it is.
    l.flat = Math.max(id === 'pin' ? 0.8 : 0.6, l.flat - 0.1)
    this.look(l, 'wow')
    s.stop(); s.visible = true; s.toFront()
    s.at(from.x, from.y + 30); s.rot = 0; s.sx = 1.25; s.sy = 0.35
    const turns = (to.x < from.x ? -1 : 1) * (Math.abs(to.x - from.x) > 250 ? 720 : 360), top = Math.min(from.y, to.y) - 210
    await g.tween(way, { t: 1 }, {
      d: 0.78, ease: 'linear', delay: o.delay, onUpdate: () => {
        const t = way.t, u = 1 - t, goal = this.spot(id)
        // Out sideways first, then over the top and down.
        const cx = from.x + dir * 170
        s.at(u * u * from.x + 2 * u * t * cx + t * t * goal.x, u * u * from.y + 2 * u * t * top + t * t * goal.y)
        s.rot = turns * (1 - (1 - t) ** 1.7)
        const grow = Math.min(1, t * 5), big = this.size * (1 + 0.3 * Math.sin(Math.PI * t))
        s.sx = big * (1.25 - 0.25 * grow); s.sy = big * (0.35 + (l.flat - 0.35) * grow)
      },
    })
    this.settle(l)
    void s.squash(0.45)
    sing(g, id, { vol: 0.35 })
    g.sfx('drop', { vol: 0.5, pitch: 0.9 + LUMPS.indexOf(id) * 0.08 })
    this.flash(l, 'joy', 1.1)
  }
  /** Standing in its place. */
  settle(l: Lump): void {
    const p = this.spot(l.id)
    l.where = 'shelf'
    l.sprite.stop(); l.sprite.visible = true
    l.sprite.at(p.x, p.y); l.sprite.rot = 0; l.sprite.sx = this.size; l.sprite.sy = this.size * l.flat
  }
  /** Head first under the tower. */
  async dive(l: Lump, to: () => Pt, d = 0.45): Promise<void> {
    const s = l.sprite, from = { x: s.x, y: s.y }, way = { t: 0 }
    l.where = 'flying'
    s.stop(); s.toFront()
    this.look(l, 'happy')
    await this.g.tween(way, { t: 1 }, {
      d, ease: 'linear', onUpdate: () => {
        const t = way.t, p = to(), e = t * t * (3 - 2 * t)
        s.at(from.x + (p.x - from.x) * e, from.y + (p.y - from.y) * e - Math.sin(Math.PI * t) * 130)
        s.rot = (p.x > from.x ? 1 : -1) * 90 * Math.min(1, t * 1.4)
        const squeeze = Math.max(0, (t - 0.7) / 0.3)
        s.sx = this.size * (1 + squeeze * 0.4); s.sy = this.size * l.flat * (1 - squeeze * 0.75)
      },
    })
    l.where = 'tower'
    s.visible = false; s.rot = 0
  }
  /** Touched without going anywhere: it sings. */
  poke(l: Lump): void {
    void l.sprite.pop(1.2); void l.sprite.wobble(8)
    sing(this.g, l.id, { full: true, vol: 0.5 })
    this.flash(l, 'joy')
  }
  /** The lump nearest to a point, among those that are here. */
  nearest(p: Pt): Lump | null {
    let best: Lump | null = null, d = Infinity
    for (const l of this.here) { const q = this.spot(l.id), e = Math.hypot(q.x - p.x, q.y - 48 - p.y); if (e < d) { d = e; best = l } }
    return best
  }
  /** On the shelf or its frame. */
  covers(p: Pt): boolean {
    const s = this.lay().shelf
    return p.x > s.x - 12 && p.x < s.x + s.cols * s.cw + 8 && p.y > s.y - 14 && p.y < s.y + s.rows * s.ch + 30
  }
  /** Lean over to look at something in direction `dir`. */
  gape(dir: number): void {
    for (const l of this.here) { this.flash(l, 'wow', 1.6); void l.sprite.to({ rot: dir * 13 }, { d: 0.3, ease: 'back' }).then(() => l.sprite.to({ rot: 0 }, { d: 0.5, delay: 1, ease: 'back' })) }
  }
  /** Those lumps show what they would do to a tower, until the next call. */
  act(ids: readonly LumpId[]): void {
    for (const id of this.acting) if (!ids.includes(id)) { const l = this.get(id); if (l.where === 'shelf' && !l.sprite.held) this.settle(l) }
    this.acting = new Set(ids)
  }
  private sway(): void {
    for (const id of this.acting) {
      const l = this.get(id)
      if (l.where !== 'shelf' || l.sprite.held) continue
      const p = this.spot(id), m = moveOf(id, this.beat.t)
      l.sprite.at(p.x + m.x * 0.7, p.y - m.y * 0.6); l.sprite.rot = m.r * 2.4
    }
  }
  relayout(): void { for (const l of this.lumps) if (l.where === 'shelf' || l.where === 'queued') { const w = l.where; this.settle(l); l.where = w } }
}
