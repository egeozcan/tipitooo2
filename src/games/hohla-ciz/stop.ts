import { cut, el, type Move, type Pt, type Sprite } from '../../kit'
import { actorsFor, type Actor } from './acts'
import { CARD_W } from './bus'
import { onFace } from './doodles'
import { GH, GW } from './glass'
import { Guest, type Head, type Kind } from './guest'
import { L } from './lines'
import type { Umbrella } from './outside'
import { dressed, findDrawing, findForGiant, findForMouse, findForTwins, MIDDLE_GAP, onHead, react, type Place, type Reaction } from './reading'
import type { Ride, Scene } from './ride'
import { sheet } from './shapes'
import type { Pattern } from './street'

const HELLO: Partial<Record<Kind, string>> = { upside: L.ters.hello, short: L.kisa.hello, giant: L.dev.hello, mouse: L.fare.hello }
const LINES: Record<Reaction, string> = { oh: L.yuz.oh, frame: L.yuz.frame, bare: L.yuz.bare, rainbow: L.yuz.rainbow, hair: L.yuz.hair, beard: L.yuz.beard, who: L.yuz.who }
/** Points of the face where somebody may ask for more, in the order of the shapes in `onFace`. */
const SPOTS: readonly Pt[] = [{ x: 0, y: 58 }, { x: 0, y: -112 }, { x: 62, y: -20 }]
const ENTER = 0.6, SETTLE = 2.6

/** One bus stop: whoever waits there puts the drawing on. The bell brings the next one, and after the last the bus drives on. */
export class Stop implements Scene {
  readonly playful = true
  readonly tapsDraw = true
  private ready = false
  private landed = false
  private knocking = false
  private presses = 0
  private next: (() => void) | null = null
  private guest!: Guest
  private actors: Actor[] = []
  private umbrella!: Umbrella
  private peeking: Umbrella | null = null
  private index = 0
  private measure: (() => void) | null = null
  private hopping = false
  /** Somebody is breathing wiped glass full of fog. */
  private steaming = false
  /** The last guest of this stop is on the way out. */
  private over = false
  private photos: HTMLCanvasElement[] = []
  private anyBare = false
  private sheetOut: { close: () => void; at: Pt } | null = null

  constructor(private r: Ride, private kinds: readonly Kind[], private used: Set<Reaction>, private patterns: Pattern[]) {}

  get bellLit(): boolean { return this.ready }
  /** The mitten has been everywhere: no fog to be seen in, no drawing to wear. */
  private get clean(): boolean { const { glass } = this.r; return glass.page.wiped && glass.wipedShare > 0.5 }
  private place(h: Head): Place { return { x: h.x, y: h.y, rot: h.rot, scale: h.scale, gap: h.look.gap } }

  async run(): Promise<void> {
    const { r, kinds } = this, { g, bus, out } = r
    r.scene = this
    r.speech.say(L.kiz.stop, { ride: true, now: true })
    g.sfx('fren', { vol: 0.55 }); bus.sway(1); void out.brake()
    for (let i = 0; i < kinds.length; i++) {
      this.index = i
      await this.welcome(kinds[i], i)
      await new Promise<void>(done => { this.next = done })
      this.next = null
      await this.farewell(i === kinds.length - 1)
    }
    if (kinds.length > 1) await this.showPhotos()
  }

  // ------------------------------------------------------------------ coming and going
  private umbrellaAt(i: number): Umbrella {
    const pattern = this.patterns.shift() ?? 'dots', u: Umbrella = { pattern, x: GW + 720, y: 290, rot: i }
    this.patterns.push(pattern); this.r.out.umbrellas.push(u)
    return u
  }
  /** The drawing decides where the head goes, unless its shadow has shown the spot. */
  private find(kind: Kind): Place {
    const { r } = this, { rnd } = r.g, f = r.glass.read(), s = r.shadow
    if (s) { const p = r.placeAt(kind, s.place); if (r.hitsShadow(p)) return p }
    switch (kind) {
      case 'twins': return findForTwins(f)
      case 'giant': return findForGiant(f)
      case 'mouse': return findForMouse(f, rnd, 0.52)
      default: return findDrawing(f, rnd, kind === 'upside' ? 180 : 0)
    }
  }
  private async welcome(kind: Kind, i: number): Promise<void> {
    const { r } = this, { g } = r
    this.ready = this.landed = this.knocking = this.steaming = false; this.presses = 0
    const u = this.umbrella = this.peeking ?? this.umbrellaAt(i)
    this.peeking = null
    const guest = this.guest = new Guest(kind, g), squash = kind !== 'short' && (i ? this.clean : r.glass.wipedShare > 0.5)
    this.actors = actorsFor(g, guest, u)
    guest.stand(squash ? { x: 360, y: 285, rot: kind === 'upside' ? 180 : 0, scale: guest.heads.length > 1 ? 0.62 : 1, gap: MIDDLE_GAP } : this.find(kind))
    guest.hideAway(i ? 'right' : 'below')
    if (!i) await g.wait(0.3)
    void g.tween(u, { x: guest.x, y: Math.min(330, guest.y), rot: u.rot - 1.6 }, { d: i ? ENTER : 0.55, ease: 'out' })
    if (!i) await g.wait(0.3)
    r.guests.push(guest)
    g.sfx(i ? 'whoosh' : 'slideUp', { pitch: 1.1, vol: 0.5 })
    if (squash) { await this.squash(true, i > 0); this.settle(1.6); return }
    await guest.arrive(ENTER)
    this.landed = true
    for (const h of guest.heads) { h.sx = 1.06; h.sy = 0.94; void g.tween(h, { sx: 1, sy: 1 }, { d: 0.5, ease: 'elastic' }) }
    if (kind === 'short') this.jumpAgain()
    this.greet(true)
    this.settle(SETTLE)
  }
  private settle(sec: number): void {
    const guest = this.guest
    this.r.g.after(sec, () => {
      if (guest !== this.guest || this.ready || !this.landed) return
      if (this.index === 0 && !this.r.drawnOnFace && guest.kind !== 'short') { this.knocking = true; this.knock() } else this.makeReady()
    })
  }
  private makeReady(): void {
    this.knocking = false; this.ready = true
    if (this.index < this.kinds.length - 1 && !this.peeking) {
      const u = this.peeking = this.umbrellaAt(this.index + 1)
      void this.r.g.tween(u, { x: GW + 565 }, { d: 0.5, ease: 'back' })
    }
  }
  private async farewell(last: boolean): Promise<void> {
    const { r, guest } = this, { g, bus } = r, h = guest.heads[0], many = this.kinds.length > 1
    this.ready = this.landed = this.knocking = false; this.over = last; this.measure?.(); this.measure = null
    if (guest.kind === 'short') { this.hopping = false; g.clock.stop(h); void g.tween(h, { oy: 0 }, { d: 0.24 }); await g.wait(0.28) }
    const f = r.glass.read(), wide = Math.max(400, Math.min(GW, (guest.heads.length > 1 ? 520 : 470 * h.scale)))
    const clean = this.clean || this.steaming, bare = guest.heads.map(h => clean || !dressed(f, this.place(h)))
    if (bare.includes(true)) this.anyBare = true
    this.actors.forEach((a, k) => a.pose(bare[k]))
    r.repaint()
    const photo = r.snap(guest.x, guest.y - 10, wide)
    if (many) { this.photos.push(photo); g.sfx('deklansor') } else {
      const at = bus.toStage({ x: Math.max(wide / 2, Math.min(GW - wide / 2, guest.x)), y: guest.y })
      void bus.pin(photo.toDataURL('image/jpeg', 0.8), at, (wide * bus.lay.glass.k) / CARD_W)
    }
    // Whoever has the stop to himself waves, and slides out of the picture as the bus pulls away.
    const u = this.umbrella, late = many ? 0 : 0.3
    if (!many && guest.kind !== 'giant') this.actors.forEach((a, k, all) => void a.wave(all.length > 1 ? (k ? 1 : -1) : (guest.x < GW / 2) !== (guest.kind === 'upside') ? 1 : -1))
    void guest.leave(0.5, late).then(() => { r.guests = r.guests.filter(q => q !== guest); r.out.umbrellas = r.out.umbrellas.filter(v => v !== u) })
    void g.tween(u, { x: -760, rot: u.rot - 1.4 }, { d: 0.55, delay: late, ease: 'in' })
    g.after(late, () => g.sfx('swish'))
    // In a queue the drawing hangs there alone for a moment.
    await g.wait(last ? (many ? 0.55 : 0.35) : 0.4)
  }

  // ------------------------------------------------------------------ what they think of it
  private greet(first: boolean): void {
    const { r, guest, actors } = this, { speech } = r, f = r.glass.read()
    // Clear glass is nothing to have an opinion about: first the fog has to come back.
    const clean = this.clean
    if (clean && guest.kind !== 'short') { if (!this.steaming && !r.fingers.drawing) void this.squash(false, true, first); return }
    const hello = first ? HELLO[guest.kind] : undefined
    if (hello) speech.say(hello, { ride: true, now: true })
    if (clean) return
    if (first && guest.kind === 'twins' && guest.heads.every(h => dressed(f, this.place(h)))) speech.say(L.ikizler.both, { ride: true, now: true })
    guest.heads.forEach((h, k) => {
      const a = actors[k], thought = react(f, this.place(h)), bare = thought === 'bare'
      if (guest.thing) {
        if (bare) { void a.shrug(); speech.say(L.tipi.noFace, { ride: true, now: true }) } else { void a.show(); if (guest.kind === 'melon') speech.say(L.tipi.melon, { ride: true, now: true }) }
      } else if (guest.kind === 'twins' && bare) {
        a.sulk(k ? -1 : 1); speech.say(L.ikiz.bare, { ride: true, now: true })
      } else if (guest.kind !== 'twins' && (bare || (this.index === 0 && !this.used.has(thought)))) {
        this.used.add(thought); void a.react(thought)
        if (!hello) speech.say(LINES[thought], { ride: true, now: true })
      } else void a.show()
    })
  }
  /**
   * Clean glass has nothing to wear: the nose goes flat, and the breath brings the fog (and a hidden picture) back.
   * Arriving, or on the spot when the pane is wiped before their eyes; `quick` in the queue. Things have no breath, so the girl lends hers.
   */
  private async squash(arriving: boolean, quick: boolean, first = true): Promise<void> {
    const { r, guest } = this, { g, glass } = r, { heads, thing } = guest, gone = () => guest !== this.guest || !this.landed
    this.steaming = true
    if (!arriving) for (const a of this.actors) a.rest()
    for (const h of heads) { h.crisp = 1; h.look.eyes = 'open' }
    if (arriving) await guest.arrive(0.42)
    for (const h of heads) { h.look.eyes = 'wide'; h.look.mouth = 'oh'; void g.tween(h, { sx: 1.2, sy: 0.88 }, { d: 0.16 }); void g.tween(h.look, { flat: 1 }, { d: 0.12 }) }
    g.sfx('viyk')
    const told = !thing && r.speech.say(L.yuz.squash, { ride: true, now: true })
    this.landed = true
    await g.wait(quick ? 0.55 : 0.9)
    if (gone()) return
    if (!quick) for (const d of [-1, 1, -1]) { for (const h of heads) void g.tween(h, { tilt: d * 5 }, { d: 0.25, ease: 'inOut' }); g.sfx('squeak', { pitch: 0.7, vol: 0.5 }); await g.wait(0.27) }
    for (const h of heads) { h.look.eyes = 'shut'; h.look.mouth = 'blow'; void g.tween(h, { tilt: 0, sx: 1.05, sy: 0.98 }, { d: 0.2 }) }
    // Somebody else may have breathed meanwhile.
    if (!glass.rolling && glass.wipedShare > 0.5) {
      if (thing) { await r.girlBlows(); if (gone()) return } else { g.sfx('hoh', { vol: 0.65, pitch: 0.8 }); r.fog(heads.map(h => h.on(0, 85))) }
    }
    await g.wait(1.15)
    if (gone()) return
    const f = glass.read(), stay = !arriving && heads.some(h => dressed(f, this.place(h))), p = stay ? null : this.find(guest.kind), q = p && guest.places(p)
    heads.forEach((h, i) => {
      h.look.eyes = 'open'; h.look.mouth = 'smile'; h.look.flat = 0
      // Back into the fog while the last breath melts away.
      void g.tween(h, { crisp: 0 }, { d: 0.6, ease: 'linear' })
      if (p) h.look.gap = p.gap
      void g.tween(h, { ...(q && { x: q[i].x, y: q[i].y, rot: q[i].rot, scale: q[i].scale }), sx: 1, sy: 1 }, { d: 0.45, ease: 'back' })
    })
    if (p) void g.tween(this.umbrella, { x: p.x, y: Math.min(330, p.y) }, { d: 0.45 })
    await g.wait(0.75)
    if (gone()) return
    this.steaming = false
    this.greet(first && !told)
  }
  /** Tık tık: here is still room for something. */
  private knock(asked = false): void {
    const { r } = this, h = this.bareHead, a = this.actors[this.guest.heads.indexOf(h)], s = SPOTS[this.bareSpot(h)]
    r.speech.say(L.tipi.hat, { times: 2, instruct: true, asked })
    // First the knuckles, then the ghost finger on the same spot.
    void a.knock(s.x, s.y, () => r.snd.knock()).then(() => { if (this.knocking) r.showMove() })
  }
  private get bareHead(): Head {
    const f = this.r.glass.read()
    return [...this.guest.heads].sort((a, b) => onHead(f, this.place(a)).share - onHead(f, this.place(b)).share)[0]
  }
  private bareSpot(h: Head): number {
    const f = this.r.glass.read(), clear = SPOTS.map(s => { const p = h.on(s.x, s.y); return onHead(f, { x: p.x, y: p.y, rot: 0, scale: 0.4 * h.scale, gap: 0 }).share + (p.y < 40 || p.y > GH - 40 ? 1 : 0) })
    return clear.indexOf(Math.min(...clear))
  }
  /** Too short for the window: up, a look at the drawing, and down again. */
  private jumpAgain(): void {
    const { r, guest } = this, { g } = r, h = guest.heads[0]
    if (this.hopping || guest !== this.guest || !this.landed) return
    this.hopping = true
    g.sfx('boing', { pitch: 1.3 })
    void g.tween(h, { oy: 0 }, { d: 0.28, ease: 'out' }).then(async () => {
      if (!this.hopping) return
      // No fog? Then there is just time for one breath up here.
      const blow = this.clean && !r.glass.rolling && !r.fingers.drawing
      if (blow) {
        h.crisp = 1; h.look.eyes = 'shut'; h.look.mouth = 'blow'; g.sfx('hoh', { vol: 0.65, pitch: 1.15 })
        r.changeSheet([h.on(0, 78)])
      } else if (g.rnd.chance(0.5) && !this.clean) void this.actors[0].show()
      await g.wait(blow ? 1.25 : 0.9)
      if (!this.hopping) return
      if (blow) { h.look.eyes = 'open'; h.look.mouth = 'smile'; void g.tween(h, { crisp: 0 }, { d: 0.3 }) }
      await g.tween(h, { oy: guest.low }, { d: 0.26, ease: 'in' })
      if (!this.hopping) return
      this.hopping = false; r.snd.tok()
      g.after(1.1, () => this.jumpAgain())
    })
  }

  // ------------------------------------------------------------------ the scene's side of bell, touches and hints
  bell(): void {
    const { snd } = this.r
    if (this.sheetOut) { this.sheetOut.close(); return }
    if (this.next && (this.ready || (this.knocking && ++this.presses > 1))) { this.ready = this.knocking = false; this.r.settle(); snd.bell(); this.next(); return }
    snd.dull()
    if (this.knocking) this.knock()
    else if (this.landed) for (const a of this.actors) a.hop()
  }
  drawn(): void {
    if (this.knocking && this.r.drawnOnFace) { this.knocking = false; this.settle(SETTLE) }
    this.measure?.()
    this.measure = this.r.g.after(1, () => {
      this.measure = null
      if (!this.landed || this.steaming || this.r.fingers.drawing) return
      if (!this.knocking && !this.hopping) this.greet(false)
    })
  }
  touched(_: Pt, q: Pt | null): void {
    if (this.sheetOut) { this.sheetOut.close(); return }
    if (!q || !this.landed) return
    if (this.guest.kind === 'short') { this.jumpAgain(); return }
    this.guest.heads.forEach((h, i) => { const n = h.on(0, 30); if (!h.thing && !h.crisp && Math.hypot(n.x - q.x, n.y - q.y) < 60 * Math.max(0.7, h.scale)) void this.actors[i].giggle() })
  }
  move(): Move | null {
    const { r } = this
    if (this.sheetOut) return { tap: this.sheetOut.at }
    if (!this.next || !this.landed) return null
    if (this.ready) return { tap: r.bus.bell }
    if (!this.knocking) return null
    const h = this.bareHead
    return { path: onFace((x, y) => h.on(x, y), this.bareSpot(h)).map(p => r.bus.toStage({ x: Math.max(8, Math.min(GW - 8, p.x)), y: Math.max(8, Math.min(GH - 8, p.y)) })) }
  }
  hint(asked: boolean): boolean {
    const { r } = this, { g } = r, can = !this.sheetOut && !!this.move(), last = this.index === this.kinds.length - 1
    if (!can && !asked) return false
    if (this.knocking) { this.knock(asked); return false }
    // Whoever asks between two tasks hears what is coming next: the fresh pane, the bare spot, or the bell.
    const soon = this.over ? L.tipi.draw : !can && !this.index && !r.drawnOnFace && this.guest.kind !== 'short' ? L.tipi.hat : last ? L.tipi.ringEnd : L.tipi.ring
    r.speech.say(soon, { times: 2, instruct: true, asked })
    this.sheetOut?.close()
    if (!can) return false
    void r.bus.bell.wobble(16)
    if (this.peeking) { const u = this.peeking; void g.tween(u, { x: GW + 500 }, { d: 0.2 }).then(() => g.tween(u, { x: GW + 565 }, { d: 0.6, ease: 'elastic' })) }
    return true
  }

  // ------------------------------------------------------------------ the photo sheet
  /** Çat çat çat çat: one drawing on four faces. */
  private async showPhotos(): Promise<void> {
    const { r } = this, { g, bus } = r, w = 560, h = 440
    const at = () => bus.toStage({ x: GW / 2, y: GH / 2 }), card = g.add(cut.rect(-w / 2, -h / 2, w, h, 12, '#FFFDF7', { sh: 12 }), { layer: 'front', inert: true, ...at(), scale: 0.3, alpha: 0 })
    const cells: Sprite[] = [], pw = 252, ph = 196
    const cell = (i: number) => ({ x: (i % 2 ? 1 : -1) * (pw / 2 + 8), y: (i < 2 ? -1 : 1) * (ph / 2 + 8) })
    this.photos.forEach((p, i) => {
      g.add(`<rect x="${-pw / 2}" y="${-ph / 2}" width="${pw}" height="${ph}" rx="8" fill="#E3E0F0"/>`, { parent: card, inert: true, ...cell(i) })
      const s = g.add('', { parent: card, inert: true, ...cell(i), scale: 0 })
      el('image', { href: p.toDataURL('image/jpeg', 0.85), x: -pw / 2, y: -ph / 2, width: pw, height: ph, preserveAspectRatio: 'xMidYMid slice' }, s.art)
      cells.push(s)
    })
    const k = () => bus.lay.glass.k, off = g.onLayout(() => { card.stop(); card.at(at().x, at().y); card.scale = k(); card.alpha = 1 })
    card.at(at().x, at().y - 620); card.rot = -9
    void card.to({ ...at(), rot: -2 }, { d: 0.42, ease: 'back' })
    await g.wait(0.36)
    for (const s of cells) { void s.to({ scale: 1 }, { d: 0.2, ease: 'back' }); g.sfx('deklansor'); void card.pop(1.03); await g.wait(0.2) }
    g.sfx('good')
    if (!this.anyBare) r.speech.say(L.yuz.all, { ride: true, now: true })
    // Long enough to find all four, or until the next touch.
    await g.wait(0.7)
    await new Promise<void>(done => { this.sheetOut = { close: done, at: at() }; g.after(3.3, done) })
    this.sheetOut = null
    off()
    const url = this.printSheet()
    card.remove()
    r.keep(url)
    void bus.pin(url, at(), (w * k()) / CARD_W)
  }
  private printSheet(): string {
    const c = sheet(360, 280)
    c.fillStyle = '#FFFDF7'; c.fillRect(0, 0, 360, 280)
    this.photos.forEach((p, i) => c.drawImage(p, 8 + (i % 2) * 176, 8 + Math.floor(i / 2) * 136, 168, 128))
    return c.canvas.toDataURL('image/jpeg', 0.8)
  }
}
