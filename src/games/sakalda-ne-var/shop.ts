import { C, type Game, type Move, type Pt, type Sprite } from '../../kit'
import type { Stage } from './acts'
import { Combing } from './combing'
import { Customer } from './customer'
import { Dede } from './dede'
import { Hair } from './hair'
import { fromBeard, headPoint, layout, toBeard } from './layout'
import { Loose } from './loose'
import { miceLodger, miceStartled } from './mice'
import { Nest, type Hidden } from './nest'
import { P } from './palette'
import { pokeDefs } from './poke'
import { cologneArt, frameArt } from './props'
import { stir, twinkle } from './scenery'
import { Shelf } from './shelf'
import { Talk } from './talk'
import { ENDS, type ThingId } from './things'
import { L } from './lines'

/** Ends above the lower edge of the gold: a finger just below it wants to comb. */
const FRAME_HIT = [-78, -84, 156, 152] as const, COLOGNE_HIT = [-64, -62, 124, 112] as const
/** The mice speak up this often at most, in seconds, and so many times in one visit without having been poked. In between they squeak. */
const GRUMBLE = 15, GRUMBLES = 2
/** The columns in which the ghost hand combs, from left to right. */
const COLUMNS = [-250, -125, 0, 125, 250]

/** The barber shop: everything that stays from the first stroke to the last. */
export class Shop implements Stage {
  readonly dede: Dede; readonly hair: Hair; readonly nest: Nest; readonly shelf: Shelf; readonly combing: Combing; readonly talk: Talk
  readonly cologne: Sprite; readonly frame: Sprite
  customer: Customer | null = null
  /** What hangs in the golden frame. */
  portrait: string | undefined
  /** The telephone at Dede's ear. */
  receiver: Sprite | null = null
  /** Gets a thing that has just sprung out. Nobody there: it goes to the shelf. */
  taker: ((t: Loose, sure: boolean) => void) | null = null
  /** The bumper of the dolmuş has been pulled. */
  onBumper: () => void = () => {}
  onFrame: () => void = () => {}
  /** Somebody tickles Dede's face: he laughs anyway. */
  onHead: () => void = () => {}
  /** Somebody asks Tipi. */
  onAsk: () => void = () => {}
  hint: () => Move | null = () => null
  /** What Tipi says when he is tapped, if it is not the task. */
  advice: () => string | null = () => null
  /** One thing in the air at a time. */
  private air = false
  private grumbles = 0; private grumbledAt = -GRUMBLE

  constructor(readonly g: Game, private wall: SVGGElement) {
    g.defs(pokeDefs)
    this.dede = new Dede(g)
    this.hair = new Hair(g)
    this.nest = new Nest(g)
    this.nest.art.mice = miceLodger
    this.dede.front.toFront()
    this.talk = new Talk(g)
    this.cologne = g.add(cologneArt(), { inert: true })
    this.frame = g.add(frameArt(), { inert: true })
    this.combing = new Combing(g, this.hair, this.nest, v => this.dede.strain(v))
    this.shelf = new Shelf(g)
    g.onLayout(() => {
      const l = layout(g)
      this.cologne.at(l.cologne.x, l.cologne.y)
      if (!this.frame.data.down) { this.frame.stop(); this.frame.at(l.frame.x, l.frame.y) }
    })

    this.combing.onPull = (h, sure) => this.pull(h, sure)
    this.nest.onShow = this.onShow
    this.nest.onHide = h => { if (h.id === 'mice') { this.hair.shut(h, 130); this.hair.kick(h, 200); g.sfx('swish') } }
    this.combing.onMice = (h, touched) => this.bother(h, touched)
    this.combing.onShoe = b => this.dede.tickle(b)
    this.combing.onNothing = p => this.knockOn(p)
    this.shelf.onTap = t => { void t.sprite.hop(30); g.sfx('tap') }
    this.shelf.onEvict = t => this.goHome(t)
    // Hair may lie behind and beside these, so a stroke of the comb may begin on them: they answer a finger that lands and lifts again.
    const inside = (s: Sprite, [x, y, w, h]: readonly number[]) => (p: Pt) => p.x > s.x + x && p.x < s.x + x + w && p.y > s.y + y && p.y < s.y + y + h
    const onFrame = inside(this.frame, FRAME_HIT), onCologne = inside(this.cologne, COLOGNE_HIT)
    this.combing.fronts.push(
      { at: p => !this.frame.data.down && onFrame(p), press: () => { void this.frame.wobble(6); g.sfx('tap') }, tap: () => this.onFrame() },
      { at: onCologne, press: () => { void this.cologne.squash(0.12); g.sfx('tap') }, tap: () => this.spray() },
      { at: p => { const b = toBeard(g, p); return (b.x / 126) ** 2 + ((b.y + 90) / 108) ** 2 < 1 && !this.nest.at(b, 85) }, press: () => this.dede.laugh(), tap: () => this.onHead() },
    )
    g.nextMove(() => (this.air ? null : this.hint()))
    g.onHelp(() => { this.onAsk(); const s = this.advice(); if (s) void g.instruct(s, { silent: true }) })
  }

  /** What the shop itself does when an end or the mice appear. */
  readonly onShow = (h: Hidden): void => { if (h.id === 'mice') this.scold(h) }

  // ------------------------------------------------------------------ pulling

  get inAir(): boolean { return this.air }
  private pull(h: Hidden, sure: boolean): boolean {
    if (h.id === 'bumper') { this.onBumper(); return true }
    if (this.air || h.id === 'mice') return false
    this.air = true
    // Found already: nobody needs to hear any more that the beard is ringing.
    if (h.id === 'phone') this.talk.clear()
    void this.spring(h.id, h, sure)
    return true
  }
  /** Boyoyoyng: out of the hole, three overshoots, and off to whoever waits for it. */
  private async spring(id: ThingId, h: Hidden, sure: boolean): Promise<void> {
    const { g, hair, nest, dede } = this, e = ENDS[id][h.which], from = nest.where(h), b = layout(g).beard
    nest.remove(h)
    const t = new Loose(g, id, h.which, { x: h.x, y: h.y }), s = t.sprite
    s.at(from.x, from.y + 20); s.rot = -90 - e.dir; s.sx = 0.22; s.sy = 0.5
    hair.kick(h, 1150); g.sfx('boyoyoyng'); dede.mood('wow', [0, 1]); dede.jolt()
    g.burst(from.x, from.y, { n: 12, shape: 'leaf', colors: [P.beard, P.combed, P.fluffy], power: 520, angle: -90, spread: 150, size: 24 })
    g.fx.ring(from.x, from.y, 130, C.lemon, 0.45)
    const turn = ((s.rot % 360) + 540) % 360 - 180
    s.rot = turn
    void s.to({ rot: 0 }, { d: 0.6, ease: 'back' })
    void s.to({ x: b.x + (from.x - b.x) * 0.72, y: Math.max(230, from.y - 95) }, { d: 0.42, ease: 'back' })
    await s.to({ sx: 1, sy: 1 }, { d: 0.68, ease: 'elastic' })
    g.after(0.2, () => dede.mood('smile'))
    await (this.taker ? this.taker(t, sure) : this.toShelf(t))
  }
  /** Something takes off from the shelf. */
  launch(t: Loose): void { this.air = true; this.shelf.take(t) }
  /** The thing has arrived somewhere: the next one may spring. */
  landed(): void { this.air = false }
  toShelf(t: Loose): Promise<void> {
    this.g.sfx('whoosh', { pitch: 1.1 })
    const flying = this.shelf.put(t)
    this.g.after(0.35, () => this.landed())
    return flying
  }
  /** Takes something out of a customer's hands. */
  reclaim(t: Loose): void {
    const at = t.sprite.center(), k = this.customer?.scale ?? 1
    t.adopt(this.g.layers.front, 0, 0, 1, { x: 0, y: 0, k })
    t.sprite.at(at.x, at.y)
    void this.shelf.put(t)
  }
  private async goHome(t: Loose): Promise<void> {
    await t.fly(() => fromBeard(this.g, t.home), { d: 0.5, height: 160, scale: 0.2, spin: 200 })
    this.hair.kick(t.home, 300); this.g.sfx('squish')
    t.remove()
    this.nest.add(t.id, t.which, t.home)
  }

  // ------------------------------------------------------------------ the shop reacts

  /** Dede laughs, and the beard is fluffy and dark again. Whatever is in it is hidden. */
  pof(laughing = false): void {
    const { g } = this, c = fromBeard(g, { x: 0, y: 230 })
    if (!laughing) this.dede.laugh()
    this.nest.cover(); this.hair.pof()
    if (this.combing.styling) this.hair.fixed = true; else this.hair.lining = 0
    g.sfx('pof')
    for (const x of [-200, 0, 200]) g.burst(c.x + x, c.y, { n: 6, shape: 'dot', colors: ['#FFD9B0', P.combed], power: 260, gravity: -40, size: 30, life: 0.7 })
  }
  shake(power: number): void {
    for (const t of this.shelf.things) if (t.place === 'shelf') void t.sprite.hop(34 * power, 0.26)
    void this.cologne.hop(26 * power, 0.26); void this.frame.wobble(7 * power); this.dede.jolt()
  }
  dance(): void {
    const all = [this.cologne, ...this.shelf.things.map(t => t.sprite)]
    for (let i = 0; i < 5; i++) this.g.after(i * 0.2, () => all.forEach((s, k) => { void s.hop(22, 0.2); void s.wobble((i + k) % 2 ? 12 : -12) }))
  }
  /** Lemon cologne on the beard: what is parted stays parted. */
  spray(): void {
    const { g } = this, p = { x: this.cologne.x + 40, y: this.cologne.y - 40 }, b = fromBeard(g, { x: 0, y: 200 }), a = (Math.atan2(b.y - p.y, b.x - p.x) * 180) / Math.PI
    this.hair.fixed = true
    void this.cologne.squash(0.25); g.sfx('fis')
    g.burst(p.x - 40, p.y, { n: 16, shape: 'dot', colors: ['#F4FBC4', C.snow, C.lemon], angle: a, spread: 44, power: 760, gravity: 120, size: 15, life: 0.8 })
    g.after(0.28, () => {
      for (let i = 0; i < 4; i++) {
        const q = this.at({ x: g.rnd.float(-230, 230), y: g.rnd.float(120, 380) })
        g.burst(q.x, q.y, { n: 2, shape: 'star', colors: [C.snow, C.lemon], power: 60, gravity: 0, size: 20, life: 0.6 })
      }
    })
  }
  /** The comb takes every touch on the glass, so the ring and the tick for places where nothing is come from here. The mirror has more to say. */
  private knockOn(p: Pt): void {
    const { g } = this, m = headPoint(g), glass = Math.hypot(p.x - m.x, p.y - m.y) < layout(g).mirror + 30
    g.fx.ring(p.x, p.y, 46, C.snow, 0.35)
    if (!glass) { if (!stir(g, this.wall, p)) g.sfx('toy', { pitch: g.rnd.float(0.8, 1.3), vol: 0.5 }); return }
    g.sfx('ding', { pitch: 1.3, vol: 0.6 })
    twinkle(g, this.wall)
  }
  /** Tea time is over: the mice complain, and after a moment they pull their curtain. */
  private scold(h: Hidden): void {
    this.g.sfx('kitir', { pitch: 1.5 })
    if (this.grumbles >= GRUMBLES || !this.grumble()) this.g.sfx('squeak', { pitch: 1.9, vol: 0.8 })
    h.until = this.g.clock.now + 1.7
  }
  /** In words: funny now and then, and a nuisance every time. */
  private grumble(): boolean {
    const { g, talk } = this
    if (!talk.quiet || g.clock.now - this.grumbledAt < GRUMBLE) return false
    this.grumbledAt = g.clock.now; this.grumbles++
    talk.say(L.fare.draught)
    return true
  }
  /** A comb over their heads makes them duck and squeak. Somebody who pokes them gets a piece of their mind, and the curtain at once. */
  private bother(h: Hidden, touched: boolean): void {
    const { g } = this
    g.sfx('squeak', { pitch: 1.6 }); g.after(0.1, () => g.sfx('squeak', { pitch: 2.1, vol: 0.8 }))
    h.poke?.duck(miceStartled)
    if (!touched) return
    g.sfx('kitir', { pitch: 1.5 })
    this.grumble()
    h.until = Math.min(h.until, g.clock.now + 0.6)
  }

  // ------------------------------------------------------------------ hints

  at = (p: Pt): Pt => fromBeard(this.g, p)
  /** A downward stroke through the beard, past `x`, fanning out with the hair and ending where the hair does. */
  column(x: number, y0 = 88, y1 = 420): Move {
    const end = Math.min(y1, 440 - 90 * (Math.abs(x) / 250) ** 2)
    return { path: [0, 0.25, 0.5, 0.75, 1].map(t => this.at({ x: x * (0.82 + 0.18 * Math.min(1, t * 2)), y: y0 + (end - y0) * t })) }
  }
  /** The best next step to get hold of something: take it, pull it, or comb the leftmost dark column. */
  seek(id: ThingId): Move | null {
    const t = this.shelf.find(id)
    if (t) return t.place === 'shelf' ? { tap: t.sprite } : null
    const h = this.nest.find(id)
    if (!h) return null
    if (h.poke) return { tap: this.nest.where(h) }
    return this.column(COLUMNS.find(x => this.hair.darkness(x) > 0.5) ?? h.x)
  }
}
