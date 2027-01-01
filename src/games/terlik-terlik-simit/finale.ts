import type { Move, Pt, Sprite } from '../../kit'
import { C } from '../../kit'
import { geo, OLD, SPAN } from './layout'
import { L } from './lines'
import { Mayor } from './mayor'
import type { Saved } from './memory'
import type { Kind, Load } from './objects'
import { P } from './palette'
import { ribbonBow, ribbonHalf, ribbonPost } from './scenery'
import { addCat, flood, Show } from './show'
import type { Scene, World } from './world'

/** Cells per second while the brakes don't hold. */
const WILD = 1 / 0.3
/** Prints of the runaway: at least, for every tap more, at most, and if nobody taps at all. */
const MIN = 12, PER_TAP = 3, MAX = 27, UNTOUCHED = 24
/** So many prints before the end the ribbon comes into view; after that nothing can be added. */
const LOCK = 6
/** Cells from the left edge of the stage when everything stands still: the cat's and the ribbon's. */
const CAT_AT = 10, RIBBON_AT = 11

/** The mayor sticks to the drum, the brakes fail, and his face is printed all down the street. */
export class Finale implements Scene {
  private stage: 'arriving' | 'printing' | 'wild' | 'stopping' | 'wonder' | 'cut' | 'play' | 'closing' = 'arriving'
  private arrival: Show
  private mayor: Mayor | null = null
  private taps = 0
  /** Street position where everything stops; known once it is near. */
  private stop: number | null = null
  private ribbon: { top: Sprite; bottom: Sprite; bow: Sprite; posts: Sprite[] } | null = null
  private faces = 0
  private quiet = 0
  private snipped: () => void = () => {}
  private ended: () => void = () => {}

  constructor(private w: World, private base: number) { this.arrival = new Show(w.g) }

  async play(): Promise<void> {
    const { w } = this, { roller } = w
    roller.rebuild(3); roller.max = 3
    for (const s of [0, 1]) w.jumpIn(s, 'terlik')
    roller.parked = false
    const over = new Promise<void>(r => { this.ended = r })
    void this.arrive()
    await over
  }

  // ------------------------------------------------------------------ he comes, and sticks

  private async arrive(): Promise<void> {
    const { w, arrival } = this, { g } = w, q = geo(g), out = g.view.x + g.view.w + 90
    const wary = w.memory.session === 2 || (w.memory.session > 2 && g.rnd.chance(0.5))
    const m = (this.mayor = new Mayor(g, w.layers.mayor, 'arrive', 'stroll'))
    g.tap(m.art, () => { w.touch(); g.sfx('oksuruk'); void m.art.squash(0.15) })
    g.sfx('oksuruk')
    void g.say(wary ? L.baskan.wary : L.baskan.admire)
    const near = q.mayor.arrive, far = near + 120
    await Promise.race([m.walk(out, wary ? far : near, 1.5), arrival.wait(1.5)])
    if (wary) {
      const cat = w.cats.find(c => c.onRoad)
      if (!arrival.skipped) { m.act('wary'); await arrival.wait(0.9); void m.art.to({ x: far + 62 }, { d: 0.5, ease: 'inOut' }); await arrival.wait(0.5) }
      // Backwards into the cat. She does not mind.
      g.sfx('boing'); void cat?.art.squash(0.4); m.act('dizzy'); await arrival.wait(0.12)
    } else if (!arrival.skipped) { m.act('admire'); w.roller.steam(6); await arrival.wait(1.5); void m.art.to({ x: near - 24, rot: -10 }, { d: 0.3 }); await arrival.wait(0.3) }
    await this.stick(m)
  }
  /** LÖP. */
  private async stick(m: Mayor): Promise<void> {
    const { w } = this, { g, roller } = w
    let slot = roller.slots.findIndex(s => !s)
    if (slot < 0) { slot = 2; w.sendHome(2) }
    m.art.stop(); m.art.touchable = false
    const hole = roller.slotPoint(slot)
    g.sfx('slideUp', { pitch: 1.2, vol: 0.7 })
    void m.art.to({ scale: 0.34, rot: -200 }, { d: 0.26, ease: 'in' })
    await m.art.to({ x: hole.x, y: hole.y + 30 }, { d: 0.26, ease: 'in' })
    const from = { x: hole.x, y: hole.y, rot: hole.rot, scale: 0.5 }
    m.art.remove(); this.mayor = null
    roller.plug(slot, 'baskan', from)
    g.sfx('mmf'); g.sfx('squish', { pitch: 0.7 }); roller.jolt(26); roller.rock(8); roller.steam(8)
    g.burst(hole.x, hole.y, { n: 14, shape: ['star', 'paper'], colors: [C.marigold, P.sash, C.snow] })
    w.street.mood('wow', 2); w.dudu.show({ look: [0, 1] }, 1.6)
    void g.instruct(L.tipi.stuck)
    this.stage = 'printing'
  }

  // ------------------------------------------------------------------ touches

  move(): Move | null {
    const { w } = this, { roller, tray } = w, q = geo(w.g)
    switch (this.stage) {
      case 'arriving': case 'printing': return roller.atRest && !roller.parked ? w.pushMove(roller.max - roller.done) : null
      case 'wild': { const k = tray.kinds.find(k => !roller.loads.includes(k)) ?? tray.kinds[0]; return this.stop === null && !this.taps ? { tap: tray.item(k)!.art } : null }
      case 'cut': return { tap: { x: q.ribbon, y: q.mid } }
      case 'play': return this.faces < 5 ? this.faceMove() : null
      case 'wonder': case 'closing': return this.faceMove()
      default: return null
    }
  }
  /** The newest of his faces on the road. */
  private faceMove(): Move | null {
    const { street } = this.w, left = Math.round(street.scroll)
    for (let i = left + 5; i >= left; i--) if (street.at(i).mark === 'baskan') return { tap: street.middle(i) }
    return null
  }
  grabbed(): boolean {
    const { w } = this, { roller } = w
    if (this.stage === 'arriving') { this.arrival.skip(); return false }
    if (this.stage === 'printing') return true
    // The habit of pushing is not dead at the wildest moment: the whole street surges.
    if (this.stage === 'wild' && roller.cruise) { this.surge = 0.55; roller.jolt(26); roller.steam(8, 200); w.g.sfx('whoosh', { pitch: 1.3 }) }
    return false
  }
  private surge = 0
  open(): boolean { return this.stage === 'printing' || (this.stage === 'wild' && this.stop === null) }
  plugged(): void { if (this.stage === 'wild') this.taps++ }
  arrived(): void { if (this.stage === 'printing') void this.runAway() }
  printed(cell: number, load: Load | null): void {
    const { w } = this
    if (this.stage === 'printing' && load === 'baskan') {
      w.street.mood('joy', 2.5); w.g.sfx('kikir')
      if (w.roller.loads.filter(l => l === 'terlik').length === 2) void w.g.say(L.cocuk.mayor)
    }
    if (this.stage === 'wild' && cell === w.roller.max + 2 && !this.taps) void w.g.showHint()
  }

  // ------------------------------------------------------------------ the brakes don't hold

  private async runAway(): Promise<void> {
    const { w } = this, { g, roller, dudu, street } = w
    this.stage = 'wild'
    w.letGo(); roller.parked = true
    await g.wait(0.75)
    roller.lever.visible = false; g.sfx('pop', { pitch: 0.6 }); dudu.usually({ lever: 'hand', look: [1, -0.6] }); void dudu.art.hop(26, 0.4); roller.rock(10)
    g.instruct(L.tipi.runaway, { silent: true })
    void g.say(L.dudu.brakes).then(() => { if (this.stage === 'wild' && !this.taps) void g.say(L.tipi.runaway) })
    await g.wait(0.45)
    const start = roller.pos
    void g.tween(roller, { cruise: WILD }, { d: 0.5, ease: 'in' })
    roller.cruise = 0.4
    const off = g.tick(dt => {
      if (this.surge > 0) { this.surge -= dt; roller.cruise = WILD * 1.8; if (this.surge <= 0) roller.cruise = WILD }
      const length = this.taps ? Math.min(MAX, MIN + PER_TAP * this.taps) : UNTOUCHED
      if (this.stop === null && roller.pos - start > length - LOCK) this.prepare(Math.ceil(roller.pos - start + LOCK - 0.5))
      if (this.stop !== null && street.scroll > this.stop - 1) { off(); void this.halt() }
      if (g.rnd.chance(dt * 5)) roller.steam(2, 200)
    })
  }
  /** The end of the road comes into view: the ribbon, and a cat where no cat should be. */
  private prepare(prints: number): void {
    const { w } = this, at = (this.stop = this.base + prints)
    for (let i = RIBBON_AT; i < RIBBON_AT + 12; i++) w.street.set(at + i, {})
    addCat(w, at + CAT_AT)
    const { g } = w, q = geo(g), h = q.front - q.top + 14, parent = w.layers.lamps
    const s = { top: g.add(ribbonHalf(h, -1), { parent, inert: true }), bottom: g.add(ribbonHalf(h, 1), { parent, inert: true }), posts: [0, 1].map(() => g.add(ribbonPost(), { parent, inert: true })), bow: g.add(ribbonBow(), { parent, inert: true }) }
    this.ribbon = s
    const place = () => {
      if (s.top.data.cut) return
      const k = geo(g), x = w.street.x(at + RIBBON_AT) + (k.ribbon - RIBBON_AT * k.cell), y = (k.top + k.front) / 2
      s.top.at(x, y); s.bottom.at(x, y); s.bow.at(x, y); s.posts[0].at(x, k.top - 4); s.posts[1].at(x, k.front + 12)
    }
    place(); g.tick(place)
    g.onLayout(() => { const k = geo(g), h = k.front - k.top + 14; s.top.draw(ribbonHalf(h, -1)); s.bottom.draw(ribbonHalf(h, 1)) })
  }
  private async halt(): Promise<void> {
    const { w } = this, { g, roller, street } = w, left = this.stop! - street.scroll
    this.stage = 'stopping'
    g.clock.stop(roller); roller.cruise = 0
    g.sfx('fren')
    await roller.coast(roller.pos + left, 0.55)
    street.scroll = this.stop!
    roller.rock(12); w.dudu.show({ look: [0, 0] }, 2)
    await g.wait(0.25)
    await this.dropOff()
    await this.wonder()
  }
  /** Lop: he falls off and lands on his feet, more or less. */
  private async dropOff(): Promise<void> {
    const { w } = this, { g, roller } = w, slot = roller.slots.findIndex(p => p?.load === 'baskan'), from = roller.slotPoint(Math.max(0, slot))
    if (slot >= 0) roller.unplug(slot)?.art.remove()
    g.sfx('pop', { pitch: 0.5 }); roller.jolt(14)
    const m = (this.mayor = new Mayor(g, w.layers.mayor, 'land', 'dizzy')), k = geo(g).mayor
    g.tap(m.art, () => { w.touch(); if (this.stage === 'cut') this.snipped(); else { g.sfx('oksuruk'); void m.art.squash(0.15) } })
    m.art.at(from.x, from.y); m.art.scale = 0.4; m.art.rot = -200
    void m.art.to({ scale: k.scale, rot: 0 }, { d: 0.5, ease: 'out' })
    await m.art.leap(m.spot, k.feet, { d: 0.55, height: 110 })
    g.sfx('thud'); g.sfx('squish', { pitch: 0.8 }); void m.art.squash(0.35)
  }

  // ------------------------------------------------------------------ is that … me?

  private async wonder(): Promise<void> {
    const { w } = this, { g } = w, m = this.mayor!
    this.stage = 'wonder'
    await g.wait(0.35)
    m.act('notice')
    await g.wait(0.35)
    await g.say(L.baskan.me)
    m.act('stroke'); w.street.mood('happy', 3)
    await g.wait(0.45)
    const proud = g.say(L.baskan.handsome)
    await g.wait(0.7); m.act('proud', 0.2); g.sfx('squeak', { pitch: 0.7, vol: 0.5 })
    await proud
    m.act('offer'); this.stage = 'cut'
    const cut = new Promise<void>(r => { this.snipped = r })
    const asked = g.instruct(L.baskan.cut)
    void asked.then(() => g.wait(6)).then(() => this.snipped())
    await cut
    await this.snip(m)
  }
  /** Anything right of the drum cuts the ribbon, but not the crate that was mashed a moment ago. */
  road(): void { if (this.stage === 'play' || this.stage === 'wonder' || this.stage === 'closing') return }
  ground(p: Pt): void { const { w } = this; if (this.stage === 'cut' && p.x > w.roller.x + 125 && p.y < geo(w.g).front + 20) this.snipped() }
  sang(cell: number): void {
    const { street } = this.w, c = street.at(cell)
    if (this.stage === 'play') { this.faces++; this.quiet = 0 }
    if (c.mark === 'baskan' && this.mayor && ['wonder', 'play', 'closing', 'cut'].includes(this.stage)) this.mayor.imitate(c.look ?? 0)
  }

  /** ŞAK! */
  private async snip(m: Mayor): Promise<void> {
    const { w } = this, { g, street } = w, r = this.ribbon!, q = geo(g)
    this.stage = 'stopping'
    m.act('snip'); g.sfx('makas')
    r.top.data.cut = true
    g.burst(q.ribbon, q.mid, { n: 20, colors: [P.ribbon, C.marigold, C.snow] })
    void r.top.to({ sy: 0.15, rot: 24 }, { d: 0.4, ease: 'back' }); void r.bottom.to({ sy: 0.15, rot: -24 }, { d: 0.4, ease: 'back' })
    void r.bow.leap(r.bow.x + 30, q.front + 30, { d: 0.5, height: 90 })
    await g.wait(0.3)
    g.sfx('alkis'); g.music('parade'); street.mood('joy', 5, true); w.dudu.show({ salute: true }, 4)
    const left = this.stop!
    await flood(w, left + Math.floor(g.view.x / q.cell), left + 5, new Show(g), 0.1)
    g.confetti(); m.act('proud', 0.2)
    w.memory.addFinale(Array.from({ length: 5 }, (_, i): Saved => street.at(left + 1 + i).mark ?? null))
    this.stage = 'play'
    const off = g.tick(dt => { if (g.input.busy) return; this.quiet += dt; if (this.quiet > (this.faces < 5 ? 6 : 3.5)) { off(); void this.close(m) } })
  }

  // ------------------------------------------------------------------ the road is open

  private async close(m: Mayor): Promise<void> {
    const { w } = this, { g, street } = w, cat = w.cats[w.cats.length - 1], cell = this.stop! + CAT_AT
    this.stage = 'closing'
    m.act('bow')
    await g.say(L.baskan.open)
    cat?.lift()
    await g.wait(0.35)
    street.print(cell, 'kedi'); g.sfx('squish', { pitch: 1.2 })
    await g.wait(0.45)
    street.fill(cell, 7)
    g.burst(street.middle(cell).x, geo(g).mid, { n: 12, shape: 'heart', colors: [C.pink, C.rose, P.cream] })
    void g.say(L.tipi.cat)
    await g.wait(2.1)
    this.ended()
  }
}
/** Fresh cement as far as the drum may run. */
export function layFinale(w: World, base: number): void { for (let i = OLD; i < MAX + SPAN + 24; i++) w.street.set(base + i, { wet: true }) }
export const FINALE_TRAY = (kinds: Kind[]): Kind[] => kinds
