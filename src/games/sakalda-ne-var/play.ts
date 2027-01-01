import { C, type Move, type Pt, type Sprite } from '../../kit'
import type { Customer } from './customer'
import { layout, toBeard } from './layout'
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

/** How much larger the frame is when it is held around Dede, and how wide its gold is then. */
const BIG = 4.4, GOLD = 8
/** Seconds without a touch until the ghost hand comes, and from one hint to the next: it needs a while itself. */
const SILENCE = 6.5, NEXT = 11.5
/** So often in one visit does Tipi mention the golden frame by himself. After that only the gold glints. */
const MENTIONS = 3
/** Where the ghost hand hides things: two different places first, and none near another, so that nothing has to slide over. */
const HINTS: readonly Pt[] = [{ x: -130, y: 250 }, { x: 150, y: 300 }, { x: 0, y: 360 }, { x: 10, y: 150 }]

/** The beard is the child's: comb it into shapes, hide things, pull them out again, for as long as they like. Ends with the portrait on the wall. */
export class Play {
  /** What Dede holds up instead of his comb. */
  private held: Loose | null = null
  private combSlot = -1
  private strokes = 0; private hides = 0; private pulls = 0
  private frame: 'wall' | 'down' | 'hung' = 'wall'
  private since: number; private framedAt = 0; private still = 0
  /** Seconds since the last touch, and how many hints there have been since then. */
  private idle = 0; private hints = 0
  /** What the ghost hand is asked to show just now. */
  private show: 'hide' | 'comb' | 'frame' | null = null
  private lessons = 0; private told = 0
  private bristled = false
  private tickledAt = -9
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
    for (const t of shelf.things) if (t.place === 'shelf') { this.letDrag(t); t.touch(true) }
    combing.onTouch = b => this.touchHair(b)
    combing.onStroke = () => this.stroke()
    // A stroke may come in from the wall or the floor.
    combing.onComb = () => this.liftFrame()
    shop.onFrame = () => this.touchFrame()
    shop.onHead = () => this.tickle()
    // Hair may be combed as far as the guest, so they are only touched by a finger that lands and lifts again.
    guest.stand.touchable = false
    combing.fronts.push({ at: p => guest.covers(p), press: () => this.peek() })
    g.tap(combing.comb, () => { if (this.held) this.putBack() })
    this.hangUp()
    this.cover()
    talk.task(L.tipi.free)
    shop.advice = () => (this.ripe ? L.tipi.frame : L.tipi.free)
    shop.hint = () => this.next()
    // The ghost hand comes when the play says so: it takes turns, and a touch starts it all over again.
    g.hintAfter = Infinity
    shop.onAsk = () => this.touched()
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
    if (t.drag) { t.drag.home = undefined; return }
    t.drag = g.drag(s, {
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
      t.place = 'hand'; t.touch(true, false); t.sprite.setHit(120)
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
    t.sprite.calm(); t.touch(false)
    this.takeComb()
    void this.shop.shelf.put(t)
  }
  /** Löp: gone. Only the child knows where. */
  private async hide(t: Loose, b: Pt): Promise<void> {
    const { shop } = this, { g, nest, hair } = shop, to = roomFor(t.id, b, nest.items)
    this.hides++
    const h = nest.add(t.id, t.which, to)
    t.sprite.calm(); t.touch(false); t.sprite.setHit(null)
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
    if (this.bristled || (hair.spikes() < 3 && hair.raised < 0.5)) return
    this.bristled = true
    dede.laugh(1.2); talk.wait(L.dede.hedgehog); g.sfx('sparkle')
  }

  /** Touched once, Dede laughs and his beard shakes. Tickled again while he is still laughing, or when hardly any hair hangs down, he bursts: "pof", and it is as full as ever. */
  private tickle(): void {
    const { shop } = this, { g, hair } = shop, now = g.clock.now, again = now - this.tickledAt < 1.6
    this.touched()
    this.tickledAt = now
    if (this.frame !== 'wall') return
    if (!again && hair.bare < 0.65) return hair.kick({ x: 0, y: 40 }, 620)
    this.tickledAt = -9; this.bristled = false
    shop.pof(true); this.save()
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
    this.touched()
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
  private around(): Pt { const { g } = this.shop, b = layout(g).beard; return { x: b.x, y: b.y + (g.portrait ? 145 : 110) } }
  private touchFrame(): void {
    const { g, frame, dede, talk, combing } = this.shop
    this.touched()
    if (this.frame !== 'wall') return
    if (!this.worth) { void frame.wobble(14); g.sfx('ding', { pitch: 0.8 }); return }
    if (this.held) this.putBack()
    this.frame = 'down'; this.still = 0; this.framedAt = g.clock.now
    frame.data.down = true
    frame.draw(frameRim(GOLD)).toFront()
    // Now the hair shows through it, and the finger belongs to the comb: only a tap on the gold hangs it up.
    let seen = false
    combing.gold = {
      at: q => this.onGold(q),
      // A finger that drums on the frame should not end the game before the picture was seen.
      press: () => { seen = g.clock.now - this.framedAt > 1.5; void frame.wobble(2); g.sfx('ding') },
      tap: () => { if (seen) this.hang() },
    }
    const p = this.around()
    void frame.to({ x: p.x, y: p.y, scale: BIG }, { d: 0.5, ease: 'back' })
    g.sfx('whoosh', { pitch: 0.8 })
    g.after(0.38, () => { if (this.frame !== 'down') return; g.sfx('bell'); dede.mood('cheeky'); talk.wait(L.dede.handsome) })
  }
  /** On the gold, or just below it where nothing else is. Hair that hangs over it is hair. */
  private onGold(q: Pt): boolean {
    const c = this.around(), x = Math.abs(q.x - c.x) / BIG, y = (q.y - c.y) / BIG
    return x < 80 && y > -84 && y < 98 && (x > 65 || y < -70 || y > 64) && !inBeard(toBeard(this.shop.g, q))
  }
  /** Touching the hair takes the frame away again: play goes on. */
  private liftFrame(): void {
    if (this.frame !== 'down') return
    const { g, frame, dede, combing } = this.shop, l = layout(g).frame
    this.frame = 'wall'
    frame.data.down = false; combing.gold = null
    frame.draw(frameArt(this.shop.portrait))
    void frame.to({ x: l.x, y: l.y, scale: 1 }, { d: 0.35, ease: 'back' })
    g.sfx('swish'); dede.mood('smile')
  }
  private hang(): void {
    const { g, frame, hair, dede, talk, combing } = this.shop, l = layout(g).frame, p = this.guest.person
    this.frame = 'hung'
    combing.gold = null
    talk.clear()
    this.save()
    frame.data.down = false
    frame.draw(frameArt((this.shop.portrait = portraitArt(hair, dede.curls, this.places(true)))))
    g.sfx('sparkle'); g.sfx('snap')
    g.burst(frame.x, frame.y, { n: 18, shape: 'star', colors: [P.goldLight, C.snow, P.gold], power: 520 })
    void frame.to({ x: l.x, y: l.y, scale: 1.25 }, { d: 0.6, ease: 'inOut' }).then(() => { g.sfx('knock'); void frame.to({ scale: 1 }, { d: 0.3, ease: 'back' }); void frame.wobble(9) })
    dede.laugh(1.3)
    p.openHands(false); p.feel('joy'); void p.to(p.hooray(), 0.3)
    g.after(1.2, () => this.done())
  }

  // ------------------------------------------------------------------ remembering, hints

  private places(shown: boolean): Place[] {
    return this.shop.nest.items.filter(h => !shown || h.poke).map(h => ({ id: h.id as ThingId, which: h.which, x: Math.round(h.x), y: Math.round(h.y) }))
  }
  private save(): void {
    const m = this.memory
    m.style = this.shop.hair.save(); m.hidden = this.places(false); m.shown = this.places(true); m.curls = this.shop.dede.curls
    keep(this.shop.g, m)
  }
  private touched(): void { this.idle = this.hints = 0 }
  private watch(dt: number): void {
    const { g, combing } = this.shop
    if (this.frame === 'hung') return
    if (combing.busy || g.input.busy) { this.touched(); this.still = 0 } else this.idle += dt
    // Left alone for a good while, the portrait hangs itself up.
    if (this.frame === 'down' && (this.still += dt) > 10) return this.hang()
    if (this.idle > SILENCE) { this.idle = SILENCE - NEXT; this.remind() }
  }
  /** Hide something, comb a wave; and only who has not touched anything for three hints in a row may have had enough. */
  private remind(): void {
    const { g, talk } = this.shop
    if (++this.hints % 3 === 0 && this.ripe && this.frame === 'wall' && !this.held) {
      this.show = 'frame'
      if (this.told < MENTIONS && !g.isTalking) { this.told++; talk.say(L.tipi.frame) }
      this.glint()
    } else this.show = this.lessons++ % 2 ? 'comb' : 'hide'
    void g.showHint()
    this.show = null
  }
  /** Look at me, says the gold, and says nothing. */
  private glint(): void {
    const { g, frame } = this.shop
    void frame.wobble(3)
    for (const [i, [x, y]] of [[-62, -66], [64, 20], [-10, 72]].entries()) g.after(i * 0.16, () => { if (this.frame === 'wall') g.burst(frame.x + x, frame.y + y, { n: 2, shape: 'star', colors: [C.snow, P.goldLight], power: 40, gravity: 0, size: 24, life: 0.6 }) })
  }
  private place(): void {
    const { combing, frame } = this.shop
    if (this.combSlot >= 0) { const c = combing.comb, p = this.combPlace(); c.stop(); c.at(p.x, p.y); c.scale = 0.62; c.rot = 0 }
    if (this.held && this.held.place === 'hand') { const p = this.handPlace(); this.held.sprite.at(p.x, p.y) }
    if (this.frame === 'down') { const p = this.around(); frame.stop(); frame.at(p.x, p.y); frame.scale = BIG }
  }
  /** Hide something, comb a wave, pull something out; and when there is enough to see, the frame. */
  private next(): Move | null {
    const { shop, show } = this, { shelf, nest, frame, hair } = shop, acts = this.strokes + this.hides + this.pulls
    if (this.frame === 'hung') return null
    if (this.frame === 'down') return this.shop.g.clock.now - this.framedAt > 1.6 ? { tap: { x: frame.x, y: frame.y + 76 * BIG } } : null
    if (this.held) return this.held.place === 'hand' ? { tap: shop.at(HINTS[this.hides % HINTS.length]) } : null
    if (show ? show === 'frame' : this.ripe) return { tap: frame }
    const t: Sprite | undefined = shelf.things.find(x => x.place === 'shelf')?.sprite, out = nest.items.find(h => h.poke)
    if (t && (show ? show === 'hide' : this.hides * 2 <= this.strokes)) return { tap: t }
    if (out && (show ? show === 'hide' : acts % 5 === 4)) return { tap: nest.where(out) }
    // Where the hair has been combed away, the comb also brings it back.
    return hair.bare > 0.5 ? shop.column(hair.barest()) : { path: this.wave(this.strokes) }
  }
  /** The ghost hand combs horns, a pointed chin and two wings, one stroke after the other. */
  private wave(n: number): Pt[] {
    const k = n % 5, s = k === 1 || k === 4 ? 1 : -1
    const path = k === 2 ? [[0, 220], [0, 330], [0, 445]] : k < 2 ? [[60, 120], [180, 200], [320, 150]] : [[120, 300], [200, 380], [310, 355]]
    return path.map(([x, y]) => this.shop.at({ x: s * x, y }))
  }
}
