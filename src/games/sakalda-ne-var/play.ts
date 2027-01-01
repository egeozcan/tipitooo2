import { C, type DragControl, type Move, type Pt, type Sprite } from '../../kit'
import type { Customer } from './customer'
import { fromBeard, layout, toBeard } from './layout'
import { inBeard } from './hair'
import { L } from './lines'
import { Loose } from './loose'
import { P } from './palette'
import { keep, roomFor, type Memory, type Place } from './plan'
import { portraitArt } from './portrait'
import { frameArt, frameRim } from './props'
import type { Shop } from './shop'
import { voiceOf } from './sound'
import type { ThingId } from './things'

/** How much larger the frame is when it is held around Dede. */
const BIG = 2.7
/** Where the ghost hand hides things: two different places first. */
const HINTS: readonly Pt[] = [{ x: -130, y: 250 }, { x: 150, y: 300 }, { x: 0, y: 360 }, { x: -210, y: 300 }]

/** The beard is the child's: comb it into shapes, hide things, pull them out again, for as long as they like. Ends with the portrait on the wall. */
export class Play {
  /** What Dede holds up instead of his comb. */
  private held: Loose | null = null
  private combSlot = -1
  private strokes = 0; private hides = 0; private pulls = 0
  private frame: 'wall' | 'down' | 'hung' = 'wall'
  private since: number; private still = 0; private idle = 0; private idleHints = 0
  private bristled = false
  private peeking = 0
  private done!: () => void
  readonly end = new Promise<void>(r => { this.done = r })

  constructor(private shop: Shop, private guest: Customer, private memory: Memory) {
    const { g, combing, shelf, hair, talk } = shop
    this.since = g.clock.now
    g.music('dreamy')
    g.earn()
    hair.pof(); shop.spray()
    void g.tween(hair, { lining: 1 }, { d: 0.6 })
    combing.styling = true
    shop.taker = t => { this.pulls++; this.save(); void shop.toShelf(t) }
    shelf.onTap = t => this.touchThing(t)
    shelf.onLand = t => this.letDrag(t)
    for (const t of shelf.things) if (t.place === 'shelf') this.letDrag(t)
    combing.onTouch = b => this.touchHair(b)
    combing.onStroke = () => this.stroke()
    shop.onFrame = () => this.touchFrame()
    g.tap(combing.comb, () => { if (this.held) this.putBack() })
    this.hangUp()
    this.cover()
    talk.task(L.tipi.free)
    shop.advice = () => (this.ripe ? L.tipi.frame : L.tipi.free)
    shop.hint = () => this.next()
    g.tick(dt => this.watch(dt))
    g.onLayout(() => this.place())
  }

  // ------------------------------------------------------------------ hide and pull

  /** The telephone goes to the shelf, too, when there is little else to hide. */
  private hangUp(): void {
    const { shop } = this, { g } = shop, r = shop.receiver
    if (!r) return
    shop.receiver = null
    const at = r.center()
    r.remove()
    if (shop.shelf.things.length > 1) return
    const t = new Loose(g, 'phone', 0, { x: 0, y: 255 }), b = layout(g).beard
    t.sprite.at(at.x - Math.sign(layout(g).comb.x - b.x) * 100, b.y - 80); t.sprite.scale = 0.4
    void shop.shelf.put(t, { d: 0.7 })
  }
  private letDrag(t: Loose): void {
    const { shop } = this, { g } = shop, s = t.sprite
    if (s.data.drag) { (s.data.drag as DragControl).enabled = true; (s.data.drag as DragControl).home = undefined; return }
    s.data.drag = g.drag(s, {
      lift: 1.5,
      targets: () => { const c = shop.at({ x: 0, y: 250 }); return [{ ...c, r: 330 * layout(g).beard.s }] },
      onGrab: () => this.liftFrame(),
      onDrop: () => {
        const b = toBeard(g, { x: s.x, y: s.y })
        if (t.place !== 'shelf' || shop.inAir || !inBeard(b, 30)) return false
        shop.shelf.take(t); void this.hide(t, b)
        return true
      },
    })
  }
  private touchThing(t: Loose): void {
    const { shop } = this
    this.touched()
    if (this.frame === 'hung') return
    if (t === this.held) return this.putBack()
    if (shop.inAir || t.place !== 'shelf') return
    this.liftFrame()
    const slot = shop.shelf.slots.indexOf(t), before = this.held
    shop.shelf.take(t)
    ;(t.sprite.data.drag as DragControl).enabled = false
    this.held = t
    if (before) void shop.shelf.put(before)
    else {
      // Comb and thing change places.
      const c = shop.combing.comb
      shop.combing.combAway = true; this.combSlot = shop.shelf.reserved = slot
      c.stop(); c.moveTo(shop.g.layers.main); c.touchable = true; c.setHit([-120, -130, 240, 210])
      void c.to({ ...this.combPlace(), rot: 0, scale: 0.62 }, { d: 0.4, ease: 'back' })
    }
    voiceOf(shop.g, t.id)
    void t.fly(() => this.handPlace(), { d: 0.4, height: 110, scale: 0.5, rot: 8 }).then(() => {
      if (this.held !== t) return
      t.place = 'hand'; t.sprite.touchable = true; t.sprite.setHit(120)
      t.sprite.idle('bob', 0.7, 1.4); shop.g.sfx('snap')
    })
  }
  private combPlace(): Pt { const p = this.shop.shelf.spot(this.combSlot); return { x: p.x, y: p.y + 30 } }
  private handPlace(): Pt { const h = this.shop.combing.hand; return { x: h.x + 6, y: h.y - 46 } }
  private takeComb(): void {
    const { combing, shelf } = this.shop, c = combing.comb
    combing.combAway = false; this.combSlot = shelf.reserved = -1
    c.touchable = false; c.setHit(null)
    combing.rest()
  }
  private putBack(): void {
    const t = this.held
    if (!t) return
    this.held = null
    t.sprite.calm(); t.sprite.touchable = false
    this.takeComb()
    void this.shop.shelf.put(t)
  }
  /** Löp: gone. Only the child knows where. */
  private async hide(t: Loose, b: Pt): Promise<void> {
    const { shop } = this, { g, nest, hair } = shop, to = roomFor(b, nest.items)
    this.hides++
    const h = nest.add(t.id, t.which, to)
    t.sprite.calm(); t.sprite.touchable = false; t.sprite.setHit(null)
    if (t.sprite.data.drag) (t.sprite.data.drag as DragControl).off()
    this.save()
    await t.fly(() => shop.at(to), { d: 0.3, height: 50, scale: 0.34 })
    g.sfx('squish', { pitch: 0.8 }); g.sfx('bubble', { pitch: 0.7 })
    hair.kick(h, 420)
    const p = shop.at(to)
    g.burst(p.x, p.y, { n: 6, shape: 'leaf', colors: [P.beard, P.combed], power: 200, size: 18 })
    await t.sprite.to({ sx: 0.02, sy: 0.02, y: p.y + 20 }, { d: 0.14, ease: 'in' })
    t.remove()
    void this.lookWrong(to)
  }
  private touchHair(b: Pt): boolean {
    this.touched()
    if (this.frame === 'hung') return true
    this.liftFrame()
    const t = this.held
    if (!t) return false
    if (t.place !== 'hand') return true
    this.held = null
    this.takeComb()
    void this.hide(t, b)
    return true
  }
  private stroke(): void {
    const { g, hair, dede, talk } = this.shop
    this.strokes++; this.save()
    if (this.bristled || hair.spikes() < 3) return
    this.bristled = true
    dede.laugh(1.2); talk.wait(L.dede.hedgehog); g.sfx('sparkle')
  }

  // ------------------------------------------------------------------ the guest who counts behind their hands

  private cover(): void {
    const p = this.guest.person, f = p.facePoint, s = p.look.faceSize
    p.feel('smile'); p.openHands(true)
    void p.to({ lhx: f.x - 20 * s, lhy: f.y - 8 * s, rhx: f.x + 20 * s, rhy: f.y - 8 * s, headRot: 0, headY: 3, lean: 0 }, 0.3)
  }
  /** Between the fingers. */
  peek(): void {
    const p = this.guest.person, f = p.facePoint, s = p.look.faceSize, n = ++this.peeking
    p.feel('cheeky', [0.5, 0])
    void p.to({ rhx: f.x + 52 * s, rhy: f.y + 16, headRot: 7 }, 0.22)
    this.shop.g.sfx('giggle')
    this.shop.g.after(0.9, () => { if (n === this.peeking && this.frame !== 'hung') this.cover() })
  }
  /** Opens their eyes, looks in quite the wrong place, shrugs, and hides their eyes again. */
  private async lookWrong(at: Pt): Promise<void> {
    const { g } = this.shop, p = this.guest.person, l = p.look, n = ++this.peeking, mine = () => n === this.peeking && this.frame !== 'hung'
    await g.wait(0.45); if (!mine()) return
    p.openHands(false)
    void p.to({ lhx: -l.shoulderW - 20, lhy: -l.shoulder + 30, rhx: l.shoulderW + 10, rhy: -l.shoulder - 24, headRot: at.y > 250 ? 10 : -8 }, 0.25)
    p.feel('wow', [1, at.y > 250 ? -1 : 1]); g.sfx('chirp', { pitch: 0.7 })
    await g.wait(0.75); if (!mine()) return
    p.feel('joy')
    void p.to({ lhx: -l.shoulderW - 34, lhy: -l.shoulder + 6, rhx: l.shoulderW + 34, rhy: -l.shoulder + 6, headRot: -11 }, 0.25)
    g.sfx('hmm', { pitch: 1.3 })
    await g.wait(0.7); if (mine()) this.cover()
  }

  // ------------------------------------------------------------------ the golden frame

  /** Something has been made that is worth a frame. */
  private get worth(): boolean { return this.strokes >= 3 || this.hides >= 1 }
  /** Time to mention the frame: not in the first minute. */
  private get ripe(): boolean { return this.worth && this.shop.g.clock.now - this.since > 60 }
  private around(): Pt { const b = layout(this.shop.g).beard; return { x: b.x, y: b.y + 18 * b.s } }
  private touchFrame(): void {
    const { g, frame, dede, talk } = this.shop
    this.touched()
    if (this.frame === 'down') return this.hang()
    if (this.frame === 'hung') return
    if (!this.worth) { void frame.wobble(14); g.sfx('ding', { pitch: 0.8 }); return }
    if (this.held) this.putBack()
    this.frame = 'down'; this.still = 0
    frame.data.down = true
    frame.draw(frameRim(1)).toFront()
    // Only the lower edge can be touched now; the beard inside is still for combing.
    frame.setHit([-75, 40, 150, 62])
    const p = this.around()
    void frame.to({ x: p.x, y: p.y, scale: BIG }, { d: 0.5, ease: 'back' })
    g.sfx('whoosh', { pitch: 0.8 })
    g.after(0.38, () => { if (this.frame !== 'down') return; g.sfx('bell'); dede.mood('cheeky'); talk.wait(L.dede.handsome) })
  }
  /** Touching the hair takes the frame away again: play goes on. */
  private liftFrame(): void {
    if (this.frame !== 'down') return
    const { g, frame, dede } = this.shop, l = layout(g).frame
    this.frame = 'wall'
    frame.data.down = false
    frame.draw(frameArt()); frame.setHit([-78, -84, 156, 168])
    void frame.to({ x: l.x, y: l.y, scale: 1 }, { d: 0.35, ease: 'back' })
    g.sfx('swish'); dede.mood('smile')
  }
  private hang(): void {
    const { g, frame, hair, dede, nest, talk } = this.shop, l = layout(g).frame, p = this.guest.person
    this.frame = 'hung'
    talk.clear()
    this.save(true)
    frame.data.down = false
    frame.setHit([-78, -84, 156, 168])
    frame.draw(frameArt(portraitArt(hair, dede.curls, this.places(true))))
    g.sfx('sparkle'); g.sfx('snap')
    g.burst(frame.x, frame.y, { n: 18, shape: 'star', colors: [P.goldLight, C.snow, P.gold], power: 520 })
    void frame.to({ x: l.x, y: l.y, scale: 1.25 }, { d: 0.6, ease: 'inOut' }).then(() => { g.sfx('knock'); void frame.to({ scale: 1 }, { d: 0.3, ease: 'back' }); void frame.wobble(9) })
    dede.laugh(1.3)
    void nest
    p.openHands(false); p.feel('joy'); void p.to({ ...p.reach(p.top + 6, 34), headRot: 0 }, 0.3)
    g.after(1.2, () => this.done())
  }

  // ------------------------------------------------------------------ remembering, hints

  private places(shown: boolean): Place[] {
    return this.shop.nest.items.filter(h => !shown || h.poke).map(h => ({ id: h.id as ThingId, which: h.which, x: Math.round(h.x), y: Math.round(h.y) }))
  }
  private save(finished = false): void {
    const m = this.memory
    m.style = this.shop.hair.save(); m.hidden = this.places(false); m.shown = this.places(true); m.curls = this.shop.dede.curls
    if (finished) m.visits++
    keep(this.shop.g, m)
  }
  private touched(): void { this.idle = 0 }
  private watch(dt: number): void {
    const { g, talk, combing } = this.shop
    if (this.frame === 'hung') return
    if (combing.busy || g.input.busy) { this.idle = 0; this.still = 0 } else this.idle += dt
    // Left alone for a good while, the portrait hangs itself up.
    if (this.frame === 'down' && (this.still += dt) > 10) return this.hang()
    if (this.idle > 6.5) { this.idle = 0; if (++this.idleHints >= 3 && this.ripe) talk.say(L.tipi.frame) }
  }
  private place(): void {
    const { combing, frame } = this.shop
    if (this.combSlot >= 0) { const c = combing.comb, p = this.combPlace(); c.stop(); c.at(p.x, p.y); c.scale = 0.62; c.rot = 0 }
    if (this.held && this.held.place === 'hand') { const p = this.handPlace(); this.held.sprite.at(p.x, p.y) }
    if (this.frame === 'down') { const p = this.around(); frame.stop(); frame.at(p.x, p.y); frame.scale = BIG }
  }
  /** Hide something, comb a wave, pull something out; and when there is enough to see, the frame. */
  private next(): Move | null {
    const { shop } = this, { shelf, nest, frame } = shop, acts = this.strokes + this.hides + this.pulls
    if (this.frame === 'hung') return null
    if (this.frame === 'down') return frame.scale > BIG * 0.97 ? { tap: { x: frame.x, y: frame.y + 72 * BIG } } : null
    if (this.held) return this.held.place === 'hand' ? { tap: shop.at(HINTS[this.hides % HINTS.length]) } : null
    if (this.ripe && (this.idleHints >= 2 || acts >= 10)) return { tap: frame }
    const t: Sprite | undefined = shelf.things.find(x => x.place === 'shelf')?.sprite
    if (t && this.hides * 2 <= this.strokes) return { tap: t }
    const out = nest.items.find(h => h.poke)
    if (out && acts % 5 === 4) return { tap: nest.where(out) }
    return { path: this.wave(this.strokes) }
  }
  private wave(n: number): Pt[] {
    const s = n % 2 ? 1 : -1, y = 190 + (n % 3) * 70
    return [0, 1, 2, 3, 4, 5].map(i => fromBeard(this.shop.g, { x: s * (20 + i * 46), y: y + Math.sin(i * 1.5) * 42 + i * 8 }))
  }
}
