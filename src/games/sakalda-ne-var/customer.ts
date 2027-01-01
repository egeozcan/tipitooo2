import { C, cut, type Control, type Game, type Sprite } from '../../kit'
import { Card, type Nibbled } from './card'
import { layout } from './layout'
import type { Loose } from './loose'
import { Person, type PersonId } from './people'
import type { ThingId } from './things'
import { boardArt } from './dough'

/** A customer with a wish: a person, the picture on its pole, and whatever they are trying out. Local units: feet at 0,0, grown-ups are 315 high. */
export class Customer {
  readonly stand: Sprite
  /** Behind the person: things to sit on or to carry overhead. */
  readonly behind: Sprite
  readonly person: Person
  readonly card: Card | null
  /** Drawn for one act only. */
  extras: Sprite[] = []
  /** What they are trying out now. */
  trying: Loose | null = null
  /** Called when they turn to the door. */
  onExit: () => void = () => {}
  state: 'coming' | 'waiting' | 'happy' | 'gone' = 'coming'
  private pole: Sprite
  private board: Sprite | null = null
  private turn = 0
  private zone: Control

  constructor(readonly g: Game, readonly who: PersonId, readonly want: ThingId | null, which = 0, nibbled: Nibbled = 0, onTap: () => void = () => {}) {
    this.stand = g.add('')
    this.pole = g.add('', { parent: this.stand, inert: true })
    this.card = want ? new Card(g, this.stand, want, which, nibbled) : null
    this.behind = g.add('', { parent: this.stand, inert: true })
    this.person = new Person(g, who, this.stand)
    if (who === 'hamdi') this.board = g.add(boardArt(), { parent: this.person.holding, inert: true })
    const h = this.person.top + 20
    this.stand.setHit([-95, -h, 190, h + 8])
    this.zone = g.tap(this.stand, onTap)
    this.relax(0)
    g.onLayout(() => this.place())
    g.tick(() => this.drawPole())
  }
  get scale(): number { return layout(this.g).customer.s }
  /** Local x that lies outside the screen on the left. */
  get away(): number { const l = layout(this.g).customer; return (this.g.view.x - 230 - l.x) / l.s }
  private place(): void {
    if (this.state === 'gone') return
    const l = layout(this.g), c = l.customer
    this.stand.at(c.x, c.y); this.stand.scale = c.s
    this.card?.sprite.at((l.card.x - c.x) / c.s, this.cardY)
    if (this.card) this.card.sprite.scale = 1 / c.s
  }
  private drawPole(): void {
    const s = this.card?.sprite
    if (!s || this.stand.removed) return
    const p = this.person.pose, k = s.scale * this.scale
    this.pole.visible = k > 0.4 && this.state !== 'happy'
    if (this.pole.visible) this.pole.draw(cut.stroke(`M${p.rhx} ${p.rhy + 26}L${s.x + (this.g.portrait ? -30 : 8)} ${s.y}`, C.cocoa, 9, { sh: 3 }))
  }

  /** The pose for waiting: one hand on the pole. */
  relax(d = 0.35): void {
    const p = this.person, r = p.rest(), l = p.look
    if (this.card) { r.rhx = l.shoulderW + (this.g.portrait ? 24 : 20); r.rhy = -l.shoulder - (l.hip < 50 ? 0 : 6) }
    if (this.board) { r.lhx = -46; r.lhy = -98 }
    if (d) void p.to(r, d); else Object.assign(p.pose, r)
    p.feel('smile')
    if (d && !this.g.portrait) void this.card?.sprite.to({ y: this.cardY }, { d })
  }
  private get cardY(): number { const l = layout(this.g); return (l.card.y - l.customer.y) / l.customer.s }
  /** Makes room for a head that comes up: somebody sits on something. */
  raiseCard(): void { if (!this.g.portrait) void this.card?.sprite.to({ y: this.cardY - 48 }, { d: 0.25, ease: 'back' }) }
  async enter(): Promise<void> {
    const p = this.person.root
    this.behind.x = 0
    this.stand.touchable = false
    for (const s of [p, this.pole]) s.x = this.away
    if (this.card) { const s = this.card.sprite, x = s.x; s.x = x + this.away; void s.to({ x }, { d: 0.8, ease: 'out' }) }
    void this.pole.to({ x: 0 }, { d: 0.8, ease: 'out' })
    this.person.stride = this.who === 'teyze' ? 22 : 46
    await p.to({ x: 0 }, { d: 0.8, ease: 'out' })
    this.person.stride = 0
    void this.card?.sprite.wobble(8)
    this.stand.touchable = true
    if (this.state === 'coming') this.state = 'waiting'
  }

  // ------------------------------------------------------------------ one act at a time

  /** Starts an act; the function tells whether it is still the current one. */
  begin(): () => boolean { const t = ++this.turn; return () => t === this.turn && this.state !== 'gone' }
  extra(markup: string, parent: Sprite | 'front' = this.stand): Sprite {
    const s = parent === 'front' ? this.g.add(markup, { layer: 'front', inert: true }) : this.g.add(markup, { parent, inert: true })
    this.extras.push(s)
    return s
  }
  /** Ends the running act at once. */
  cut(): Loose | null {
    this.turn++
    const t = this.trying
    this.trying = null
    for (const s of this.extras.splice(0)) s.remove()
    const r = this.person.root
    r.stop(); r.rot = 0; r.at(0, 0); this.person.stride = 0; this.person.stopPose()
    this.board?.$('.ball')?.setAttribute('opacity', '1')
    if (this.state === 'waiting') this.relax(0.2)
    return t
  }
  get hands(): Sprite { return this.person.holding }
  hideBall(): void { this.board?.$('.ball')?.setAttribute('opacity', '0') }
  dropBoard(): void { this.board?.remove(); this.board = null }
  /** The wish has come true: the picture is not needed any more. */
  dropCard(): void { const s = this.card?.sprite; if (s) { void s.to({ scale: 0, rot: 200 }, { d: 0.4, ease: 'inBack' }) } }
  leave(): void {
    this.state = 'gone'; this.zone.off()
    for (const s of this.extras.splice(0)) s.remove()
    this.person.remove(); this.trying?.remove(); this.stand.remove()
  }
}
