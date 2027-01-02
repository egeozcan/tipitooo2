import type { Game, Move, Paper, Pt } from '../../kit'
import { Bus } from './bus'
import { dress, SETS, WIPE } from './doodles'
import { Drops } from './drops'
import { Fingers, type Control } from './fingers'
import { ENOUGH, FINGER, GH, Glass, GW, MITTEN } from './glass'
import { Guest, type Kind } from './guest'
import { L } from './lines'
import { Outside } from './outside'
import { NAMES, type Name } from './passengers'
import { clearIn, dressed, MIDDLE_GAP, onHead, type Place } from './reading'
import { Sound } from './sound'
import { Speech } from './speech'
import { DISTRICTS, type District } from './street'
import { fine, sheet } from './shapes'

/** What happens while no window is being drawn on: a stop, or the fireworks. They take over bell, touches and hints. */
export interface Scene {
  /** Pressed bell. */
  bell: () => void
  bellLit: boolean
  move: () => Move | null
  /** Help of its own, `asked` for by a tap on Tipi or after a while without a touch; true = show the next move as well. */
  hint: (asked: boolean) => boolean
  touched?: (stage: Pt, glass: Pt | null) => void
  /** A touch on the glass has ended, or a breath has changed it. */
  drawn?: () => void
  /** Whether touches still draw and passengers still act. */
  playful: boolean
  tapsDraw: boolean
  /** Taps leave dots all the same, because there is nothing on the glass yet. */
  wantsDots?: boolean
}
/** Seconds without a touch before the bell lights up. In the tunnel children like to look for a while. */
const REST = [4, 4, 4, 6]

/** One bus ride: the pane, the city behind it, the passengers in front of it, and the drawing in between. */
export class Ride {
  readonly bus: Bus
  readonly glass: Glass
  readonly out: Outside
  readonly snd: Sound
  readonly speech: Speech
  readonly fingers: Fingers
  readonly drops: Drops
  private paper: Paper
  guests: Guest[] = []
  scene: Scene | null = null
  window = 0
  /** Someone has worn a line that was drawn on their face; nobody has to knock any more. */
  drawnOnFace = false
  /** The next guests' shadows in the fog, from the third ride on. */
  shadow: { guests: Guest[]; place: Place; t: number; fade: number } | null = null
  strokes = 0
  private touchedAt = -9
  private lastPoint: Pt = { x: GW / 2, y: GH / 2 }
  private lineAt = 0
  /** Distance rubbed since the last frame. */
  private rubbed = 0
  private open = Infinity
  private onRing: (() => void) | null = null
  private wearing = false
  /** The girl has been asked for breath and has not let it out yet. */
  private inhaling = false
  private wornAt = 0
  private rub = { x: 0, y: 0, len: 0 }
  private snores = 0
  private idle = 0
  private girlUntil = 0
  private girlShown = false
  private girlUsed = false
  private mittenUsed = false
  private clearRub = 0
  private firstDrip = false
  private ringTold = false
  /** When Tipi last explained the bell. */
  private ringAt = -99
  private askedAt = -9
  private lookIn = 0
  private frames = 0

  constructor(readonly g: Game, readonly rides: number, readonly districts: readonly District[]) {
    fine.share = g.paperShare
    this.glass = new Glass()
    this.out = new Outside(g)
    this.paper = g.paper(GW, GH)
    this.paper.el.style.borderRadius = `${(48 / GW) * 100}% / ${(48 / GH) * 100}%`
    this.bus = new Bus(g)
    this.snd = new Sound(g)
    this.speech = new Speech(g)
    this.drops = new Drops(g, this.glass)
    this.fingers = new Fingers(g, {
      toGlass: p => this.bus.toGlass(p),
      onGlass: q => q.x >= 0 && q.y >= 0 && q.x <= GW && q.y <= GH,
      controls: () => this.controls,
      touched: (p, q, c) => this.touched(p, q, c),
      begin: p => this.begin(p), line: (a, b) => this.line(a, b), end: p => this.end(p), dot: p => this.dot(p),
      dotSize: () => (this.scene && !this.scene.tapsDraw && !this.scene.wantsDots ? 0 : this.wearing ? MITTEN / 2 : 22),
      onMitten: p => this.bus.onMitten(p),
      tapMitten: () => this.takeOff(),
      laid: (p, drew) => this.laid(p, drew),
      wall: () => { if (!this.scene || this.scene.tapsDraw) { this.snd.tok(); this.bus.knock() } },
      spring: () => this.snd.tok(),
    })
    g.onLayout(() => { const { x, y, k } = this.bus.lay.glass; this.paper.place(x, y, k) })
    this.drops.onDrip = split => {
      this.snd.drip(split)
      if (this.rides < 3 && this.firstDrip && this.hasLines) this.speech.say(L.tipi.drop, { ride: true })
    }
    this.out.onCar = kind => {
      this.snd.car()
      if (kind === 'taxi' && this.rides < 3) g.after(0.7, () => { if (!this.scene && clearIn(this.glass.read(), 0, 170, 720, 330) > 25) this.speech.say(L.tipi.taxi, { ride: true }) })
    }
    this.controls = this.makeControls()
    g.nextMove(() => this.move())
    g.hintAfter = Infinity // hints with a voice of their own, see hint()
    g.onHelp(() => { this.hint(true); return true })
    g.tick((dt, now) => this.tick(dt, now))
  }

  // ------------------------------------------------------------------ one window
  /** Fresh fog on a new window; resolves when the bell is rung over a drawing. */
  async drawWindow(w: number, next: Kind[]): Promise<void> {
    const { g, bus, glass, out, speech } = this
    this.window = w; this.strokes = 0; this.scene = null
    this.girlUsed = this.girlShown = this.mittenUsed = this.ringTold = false
    speech.newWindow()
    this.shadow = null
    void g.instruct(L.tipi.draw, { silent: true })
    const fresh = (mouths: Pt[]) => { this.fog(mouths, true); this.snd.stop() }
    if (w === 0) {
      out.enter(this.districts[0]); out.go()
      this.open = g.clock.now + 1.4
      void bus.breath('girl', { onBlow: m => { g.sfx('hoh', { vol: 0.65 }); fresh([bus.toGlass(m)]) } })
      g.after(1.5, () => { if (!this.strokes) speech.say(L.kiz.opening, { ride: true }) })
      // Where a shadow is going to appear, the ghost finger waits for it and draws on its face.
      g.after(next.length && this.rides >= 2 ? 2.9 : 1.5, () => { if (!this.strokes && !this.scene) this.showMove() })
    } else {
      out.go(); g.sfx('motor', { vol: 0.7 }); bus.sway(-1)
      this.open = g.clock.now + 1.5
      let blown = false
      NAMES.forEach((n, i) => g.after(0.1 + i * 0.05, () => void bus.breath(n, {
        onBlow: () => { if (blown) return; blown = true; g.sfx('hoh', { vol: 0.65, pitch: 0.85 }); fresh(NAMES.map(k => bus.toGlass(bus.crew[k].mouth))) },
      })))
      // The city changes behind the thickest fog.
      g.after(1.62, () => { out.enter(this.districts[w]); if (w === 3) { this.snd.music('tunnel'); glass.opacity = 0.88 } })
    }
    if (next.length && this.rides >= 2) g.after(w ? 2.4 : 2.2, () => {
      if (this.window !== w || this.scene) return
      this.shadow = { guests: next.map(k => new Guest(k, g)), place: { x: g.rnd.float(260, 460), y: g.rnd.float(230, 330), rot: 0, scale: 1, gap: MIDDLE_GAP }, t: 0, fade: 1 }
      g.after(w ? 0.3 : 1.2, () => { if (!this.scene) speech.say(next.length > 1 ? L.tipi.four : L.tipi.shadow, { ride: true }) })
    })
    const mittenFrom = this.rides < 2 ? 2 : 0
    if (w === mittenFrom) g.after(1.9, () => {
      bus.offerMitten()
      if (this.rides < 2) speech.say(L.anneanne.mitten, { ride: true })
      g.after(5.5, () => { if (bus.mittenAt === 'offered') bus.hangMitten() })
    })
    await new Promise<void>(done => { this.onRing = done })
    this.onRing = null
  }

  // ------------------------------------------------------------------ drawing
  private touched(p: Pt, q: Pt | null, control: Control | null): void {
    this.idle = 0; this.touchedAt = this.g.clock.now
    this.glass.hideGhost()
    if (q) {
      this.lastPoint = q
      this.bus.shrink()
      if (this.drops.split(q)) return
    }
    this.scene?.touched?.(p, control && this.scene.tapsDraw ? null : q)
  }
  private begin(p: Pt): void {
    this.lineAt = this.g.clock.now
    this.rub = { ...p, len: 0 }
    if (this.wearing) this.glass.startWiping()
    this.snd.start(p, this.wearing)
    this.marked()
  }
  private marked(): void { if (!this.strokes++ && !this.scene) this.firstMark() }
  private line(a: Pt, b: Pt): void {
    const d = Math.hypot(b.x - a.x, b.y - a.y), now = this.g.clock.now
    this.glass.line(a, b, this.wearing ? MITTEN : FINGER)
    this.lineAt = this.touchedAt = this.wornAt = now; this.idle = 0; this.lastPoint = b
    this.rubbed += d
    // Rubbing on one spot gathers water.
    if (Math.hypot(b.x - this.rub.x, b.y - this.rub.y) > 90) this.rub = { ...b, len: 0 }
    else if ((this.rub.len += d) > 600 && !this.wearing) { this.rub.len = 0; this.drops.add({ x: b.x, y: b.y + 14 }) }
    this.onGuest(a, b, d)
    this.clearRub += d
  }
  private end(p: Pt): void {
    this.snd.stop()
    this.touchedAt = this.g.clock.now
    this.g.sfx('drip', { pitch: 0.7, vol: 0.25 })
    this.lastPoint = p
    this.scene?.drawn?.()
    // Whoever rubs glass that is clear already wants new fog.
    if (this.clearRub > 500 && !this.scene && this.glass.wipedShare > 0.7) this.askGirl()
    this.clearRub = 0
  }
  private dot(p: Pt): void {
    if (this.wearing) this.glass.startWiping()
    this.glass.dot(p, this.wearing ? MITTEN : 44)
    this.snd.dot(p)
    this.onGuest(p, p, 40)
    this.marked()
    this.touchedAt = this.wornAt = this.g.clock.now
    this.scene?.drawn?.()
  }
  private onFace = 0
  private onGuest(a: Pt, b: Pt, d: number): void {
    if (this.drawnOnFace || !this.scene) return
    if (this.guests.some(q => q.heads.some(h => !h.ox && Math.hypot(h.x - (a.x + b.x) / 2, h.y + h.oy - (a.y + b.y) / 2) < 165 * h.scale)) && (this.onFace += d) > 70) this.drawnOnFace = true
  }
  private firstMark(): void {
    const { g } = this
    this.out.firstMark(this.window === 0)
    // The first line of the second window sheds a drop by itself.
    if (this.window === 1 && this.rides < 2) g.after(0.9, () => {
      this.firstDrip = true
      if (!this.scene) this.drops.add({ x: this.lastPoint.x, y: Math.min(this.lastPoint.y + 12, 380) })
    })
  }

  /** Lines in the fog, and not a pane that has been wiped clean. */
  private get hasLines(): boolean { const { glass } = this; return glass.ink > 60 && !glass.page.wiped && glass.wipedShare < 0.4 }

  // ------------------------------------------------------------------ what can be touched beside the glass
  private readonly controls: Control[]
  private makeControls(): Control[] {
    const { bus, g } = this, box = (p: Pt, r: number) => [p.x - r, p.y - r, 2 * r, 2 * r] as const
    const seat = (i: number): Control => {
      const name = NAMES[i]
      return {
        area: () => { const p = bus.lay.seats[i], r = bus.lay.hit; return [p.x - r - 1, p.y - r + (bus.lay.portrait ? 0 : 4), 2 * r + 2, 2 * r] },
        sink: down => { const s = bus.crew[name].s; if (down) void s.squash(0.12) },
        act: () => this.passenger(name),
      }
    }
    return [
      { area: () => box(bus.lay.bell, bus.lay.bellR), sink: d => bus.pressBell(d), act: () => this.ring() },
      {
        area: () => (bus.mittenAt === 'offered' ? box(bus.offerSpot, 66) : box(bus.lay.hook, bus.lay.portrait ? 70 : 65)),
        sink: d => { if (d && bus.mittenAt !== 'away') void bus.mitten.squash(0.15) },
        act: () => this.tapMitten(),
        pull: () => { if (this.canWipe && (bus.mittenAt === 'hook' || bus.mittenAt === 'offered')) this.wear() },
      },
      ...[0, 1, 2, 3].map(seat),
      ...[0, 1, 2].map((i): Control => ({ area: () => box(bus.lay.pegs[i], 58), act: () => bus.zoom(i) })),
      { area: () => { const p = bus.lay.basket; return p ? box({ x: p.x, y: p.y - 14 }, 75) : [0, 0, -99, -99] }, sink: d => bus.basket.sink(d), act: () => void bus.basket.peek() },
    ]
  }
  /** At the last stop nothing may take the drawing away any more. */
  private get canWipe(): boolean { return !this.scene || (this.scene.playful && this.scene.tapsDraw) }
  private passenger(name: Name): void {
    const { bus, g, glass } = this, p = bus.crew[name]
    if (p.busy) { void p.s.squash(0.1); return }
    // At the last stop they only launch rockets.
    if (this.scene && !this.scene.tapsDraw) { p.bounce(); return }
    p.bounce()
    switch (name) {
      case 'girl': this.breathe(); break
      case 'baby':
        void bus.breath('baby', { rise: 46, quick: true, onBlow: () => { g.sfx('hohcuk'); glass.puff(this.lastPoint) } })
        break
      case 'man':
        if (++this.snores % 3 === 0) { void bus.tipHat(); if (this.speech.say(L.amca.there, { now: !g.isTalking })) g.after(3, () => { g.sfx('horlama'); bus.hatUp() }) } else { g.sfx('horlama'); bus.hatUp() }
        break
      case 'granny':
        if (bus.mittenAt === 'offered') { bus.shakeOffer(); this.speech.say(L.anneanne.mitten, { asked: true }); break }
        void bus.wave()
        if (glass.ink >= ENOUGH) { p.show('joy'); g.after(1.4, () => { if (p.pose === 'joy' && !p.busy) p.show('calm') }); this.speech.say(L.anneanne.praise); g.sfx('good', { vol: 0.5 }) } else g.sfx('squeak', { pitch: 0.8 })
        break
    }
  }
  /** The girl breathes: the drawing on the glass and the one in the fog change places. */
  private breathe(): void {
    const { bus, g, glass } = this
    if (glass.rolling) { this.snd.tok(); return }
    this.girlUsed = this.inhaling = true; this.girlUntil = 0; bus.puffUp(false)
    this.takeOff()
    void bus.breath('girl', { onBlow: m => { g.sfx('hoh', { vol: 0.65, pitch: g.rnd.float(0.95, 1.1) }); if (this.inhaling) this.changeSheet([bus.toGlass(m)]); this.inhaling = false } })
  }
  /** Whoever presses the bell means the picture that is on the glass now: a breath still on its way does not take it away any more. */
  settle(): void { if (this.glass.page.drawn) this.inhaling = false }
  /** Fog on the pane, whoever breathes. It is meant for a finger, so the mitten goes back to its hook, unless somebody is wiping right now. */
  fog(from: Pt[], fresh = false): void {
    if (!this.fingers.hand) this.takeOff()
    this.glass.breathe(from, fresh); this.drops.clear()
  }
  /** She also lends her breath to somebody outside who has none; resolves when it leaves her mouth. */
  girlBlows(): Promise<void> {
    const { bus, g } = this
    if (bus.crew.girl.busy) return g.wait(0.4)
    bus.puffUp(false)
    return new Promise(done => void bus.breath('girl', { onBlow: m => { g.sfx('hoh', { vol: 0.65 }); this.fog([bus.toGlass(m)]); done() } }))
  }
  changeSheet(from: Pt[]): void {
    this.fog(from)
    this.g.after(1.5, () => this.scene?.drawn?.())
  }
  /** She blows up her cheeks: touch me. */
  private askGirl(sec = 5): void {
    if (this.girlUntil > this.g.clock.now || this.bus.crew.girl.busy) return
    this.girlUntil = this.g.clock.now + sec
    this.bus.puffUp(true)
  }

  private tapMitten(): void {
    const { bus } = this
    if (bus.mittenAt === 'worn') this.takeOff()
    else if (bus.mittenAt === 'away') this.snd.tok()
    else if (this.canWipe) this.wear()
    else void bus.mitten.hop(30)
  }
  private wear(): void {
    this.wearing = true; this.mittenUsed = true; this.wornAt = this.g.clock.now
    this.bus.wearMitten(); this.g.sfx('squish', { pitch: 1.4, vol: 0.5 })
    if (!this.fingers.hand) this.bus.restMitten(this.bus.toStage({ x: GW * 0.75, y: GH * 0.35 }), 0.35)
  }
  /** The finger has let go of the mitten: at its hook it stays there, anywhere else it waits on the pane for the next touch. */
  private laid(p: Pt, drew: boolean): void {
    if (!this.wearing) return
    const { bus } = this, { hook: h, glass: { k } } = bus.lay, q = bus.toGlass(p), off = Math.max(-q.x, -q.y, q.x - GW, q.y - GH) * k
    // Who only slips over the edge while wiping the nearest corner goes on wiping.
    if (off > 25 && Math.hypot(p.x - h.x, p.y - h.y) < (drew ? 120 : 70)) this.takeOff()
    else bus.restMitten({ x: p.x, y: p.y + 14 })
  }
  takeOff(): void { if (this.wearing) { this.wearing = false; this.snd.stop(); this.bus.hangMitten(); this.g.sfx('swish') } }

  // ------------------------------------------------------------------ the bell
  /** Whether a press would add something to what is on the glass, or bring back what hides in the fog. */
  private get canRing(): boolean { return this.glass.ink >= ENOUGH || !!this.glass.hidden }
  private ring(): void {
    if (this.scene) { this.scene.bell(); return }
    if (!this.onRing || this.g.clock.now < this.open) { this.snd.dull(); return }
    if (!this.canRing) { this.snd.dull(); this.showMove(); return }
    if (this.glass.ink < ENOUGH) {
      // The picture in the fog is the one meant, and nobody else turns it over again.
      this.inhaling = false
      this.changeSheet([{ x: 360, y: 640 }])
    }
    this.settle()
    this.girlUntil = 0; this.bus.puffUp(false); this.glass.hideGhost()
    this.takeOff()
    if (this.bus.mittenAt === 'offered') this.bus.hangMitten()
    this.snd.bell()
    this.onRing()
  }
  private lights(): boolean {
    if (this.fingers.drawing) return false
    if (this.scene) return this.scene.bellLit
    const rest = this.g.clock.now - Math.max(this.touchedAt, this.girlUntil)
    return !!this.onRing && this.canRing && !this.girlPending && rest > REST[this.window]
  }
  /** In the second window of the first rides the girl shows her trick before the bell may tempt. */
  private get girlPending(): boolean { return this.window === 1 && this.rides < 2 && !this.girlUsed && !this.girlShown }

  // ------------------------------------------------------------------ hints
  private move(): Move | null {
    const { bus, glass, g } = this
    if (this.scene) return this.scene.move()
    if (!this.onRing || g.clock.now < this.open) return null
    const on = (pts: readonly Pt[]) => pts.map(p => bus.toStage(p)), empty = glass.ink < ENOUGH, asked = g.clock.now - this.askedAt < 5
    if (empty && glass.hidden) return glass.rolling ? null : { tap: bus.crew.girl.s }
    if (empty && this.mittenNew) return { drag: [bus.offerSpot, ...on(WIPE)] }
    if (!empty && (asked ? this.girlAsks : this.girlPending && this.strokes > 1)) return { tap: bus.crew.girl.s }
    if (empty || (!bus.bellDown && !this.bellOn && !asked && this.strokes < 3)) {
      const stroke = SETS[this.window][this.strokes % 3], s = this.shadow
      return { path: on(s ? dress(stroke, this.shadowFace(s)) : stroke) }
    }
    return { tap: bus.bell }
  }
  /** The face that the ghost finger dresses: the shadow's; one of the twins; or something in the middle when four take turns. */
  private shadowFace(s: { guests: Guest[]; place: Place }): Place {
    if (s.guests.length > 1) return s.place
    const [q] = s.guests, places = q.places(this.placeAt(q.kind, s.place))
    return places[this.strokes % places.length]
  }
  /** Anneanne holds out her mitten, and nobody knows yet what it is good for. */
  private get mittenNew(): boolean { return this.rides < 2 && !this.mittenUsed && this.bus.mittenAt === 'offered' }
  /** The girl waits for a tap: because it is her turn, or because she has just puffed up her cheeks. */
  private get girlAsks(): boolean { return this.girlPending || this.girlUntil > this.g.clock.now }
  /** Help with voice and hand: after a while without a touch, each line twice at most; or when Tipi is tapped, as often as the child likes. */
  hint(asked = false): void {
    const { bus, glass, speech, g } = this
    this.idle = -2
    if (asked) this.askedAt = g.clock.now
    if (this.scene) { if (this.scene.hint(asked)) this.showMove(); return }
    if (!this.onRing || g.clock.now < this.open) { if (asked) speech.say(L.tipi.draw, { asked }); return }
    if (!asked && !this.move()) return
    const say = (text: string) => speech.say(text, { times: 2, instruct: true, asked })
    if (glass.ink < ENOUGH) {
      if (glass.hidden) { say(L.tipi.again); glass.shimmer = 1; void g.tween(glass, { shimmer: 0 }, { d: 2.5, ease: 'in', onUpdate: () => { glass.dirty = true } }); this.askGirl(3) }
      else if (this.mittenNew) speech.say(L.anneanne.mitten, { times: 2, asked })
      else say(L.tipi.draw)
    } else if (asked && this.girlAsks) { say(L.tipi.girl); this.askGirl() } else { this.ringAt = g.clock.now; say(this.window === 3 ? L.tipi.ringEnd : L.tipi.ring); void bus.bell.wobble(16) }
    this.showMove()
  }
  /** The ghost hand shows the next move; where it draws, a line lights up under it for a moment. */
  showMove(): void {
    const m = this.move(), { g, bus } = this
    if (!m) return
    void g.showHint()
    if (!('path' in m) || g.input.busy) return
    let len = 0
    for (let i = 1; i < m.path.length; i++) len += Math.hypot(m.path[i].x - m.path[i - 1].x, m.path[i].y - m.path[i - 1].y)
    // In step with the kit's hand: 0.59 s to arrive and press, then its own speed.
    this.glass.showGhost(m.path.map(p => bus.toGlass(p)), Math.max(380, len / 2.6) / bus.lay.glass.k, 0.59)
  }

  // ------------------------------------------------------------------ every frame
  private bellOn = false
  private tick(dt: number, now: number): void {
    const { g, bus, glass, out, fingers } = this
    fingers.tick(dt); out.tick(dt); this.drops.tick(dt); glass.tick(dt)
    glass.dots = fingers.dots
    if (this.rubbed) { this.snd.follow(this.lastPoint, this.rubbed / Math.max(dt, 0.008), this.wearing); this.rubbed = 0 } else if (now - this.lineAt > 0.09) this.snd.idle()

    const lit = this.lights()
    if (lit !== this.bellOn) {
      this.bellOn = lit; bus.drawBell(lit)
      if (lit && !this.scene) { g.sfx('ding', { vol: 0.35 }); if (!this.ringTold && this.window < 2 && this.rides < 2) { this.ringTold = true; if (now - this.ringAt > 10) this.speech.say(L.tipi.ring, { times: 2, instruct: true }) } }
    }
    // The girl offers her breath the first time the child stops to look.
    if (this.girlPending && !this.scene && glass.ink >= ENOUGH && now - this.touchedAt > 3) { this.girlShown = true; this.askGirl(); this.speech.say(L.tipi.girl, { instruct: true }) }
    if (this.girlUntil && now > this.girlUntil) { this.girlUntil = 0; bus.puffUp(false) }

    if (this.wearing) {
      const at = fingers.hand
      if (at) { this.wornAt = now; bus.mitten.stop(); bus.mitten.x += (at.x - bus.mitten.x) * Math.min(1, dt * 26); bus.mitten.y += (at.y + 14 - bus.mitten.y) * Math.min(1, dt * 26) } else if (now - this.wornAt > 4) this.takeOff()
    }
    if (!fingers.busy && !g.isTalking && !bus.zoomed && this.move()) { if ((this.idle += dt) > 6.5) this.hint() } else if (this.idle > 0 && !g.isTalking) this.idle = 0

    const eye = fingers.drawing ?? (now - this.touchedAt < 1.2 ? this.lastPoint : null)
    for (const q of this.guests) for (const h of q.heads) { h.tick(dt); h.watch(eye, dt) }
    this.lookThrough(dt)
    this.turnShadows(dt)
    // A device that cannot keep up gets every second picture.
    if (!g.slow || this.frames++ % 2 === 0) this.paint(now)
  }
  /** Where the glass is wiped wide open, whoever stands behind it is seen as he is, and not only eyes and mouth. */
  private lookThrough(dt: number): void {
    const { glass, guests } = this
    // While breath rolls over the old picture, it still counts.
    if (!guests.length || glass.rolling) return
    if ((this.lookIn -= dt) < 0) {
      this.lookIn = 0.1
      const f = glass.read(), from = glass.page.wiped ? 0.5 : 0.75
      for (const q of guests) for (const h of q.heads) h.clear = Math.max(0, Math.min(1, (onHead(f, { x: h.x, y: h.y, rot: h.rot, scale: h.scale, gap: 0 }).share - from) * 6))
    }
    for (const q of guests) for (const h of q.heads) h.seen += (h.clear - h.seen) * Math.min(1, dt * 9)
  }
  /** Shadows take turns, two seconds each, and wait while somebody aims. */
  private turnShadows(dt: number): void {
    const s = this.shadow
    if (!s) return
    // The real head takes over.
    if (this.scene) s.fade = Math.max(0, s.fade - dt * 3)
    else if (s.guests.length < 2 || !this.fingers.drawing) s.t += dt
  }
  /** Where a guest of this kind puts itself on the spot its shadow has shown. */
  placeAt(kind: Kind, p: Place): Place { return { ...p, rot: kind === 'upside' ? 180 : 0, scale: ({ giant: 1.9, mouse: 0.52, twins: 0.62 } as Partial<Record<Kind, number>>)[kind] ?? 1 } }

  /** The window as it is this moment, for a photo. */
  repaint(): void { this.paint(this.g.clock.now) }
  private paint(now: number): void {
    const c = this.paper.c, { glass, out, shadow } = this
    // Nobody left behind the glass: wipe the last one out of the fog.
    if (glass.misty && !this.guests.length && !shadow) glass.dirty = true
    glass.misty = this.guests.length || shadow ? f => {
      if (shadow && shadow.fade > 0) {
        const n = shadow.guests.length, i = Math.floor(shadow.t / 2) % n, k = shadow.t % 2, q = shadow.guests[i]
        q.stand(this.placeAt(q.kind, shadow.place))
        const hop = q.kind === 'short' ? 330 * (1 - Math.max(0, Math.sin(shadow.t * 2.6))) : 0
        for (const h of q.heads) { h.oy = hop; h.paintShadow(f, shadow.fade * (n > 1 ? Math.min(1, k * 5, (2 - k) * 5) : Math.min(1, shadow.t * 2))) }
      }
      for (const q of this.guests) for (const h of q.heads) h.paintMisty(f)
    } : null
    out.paint(c, now)
    for (const q of this.guests) for (const h of q.heads) h.paintSeen(c)
    glass.paint(c)
    if (out.bay) out.paintGlow(c)
    for (const q of this.guests) for (const h of q.heads) h.paintTop(c)
    this.drops.paint(c)
  }

  // ------------------------------------------------------------------ pictures
  /** A cut-out of the window as it looks now, `w` units wide around a point, 360 × 280 pixels. */
  snap(x = GW / 2, y = GH / 2, w = GW): HTMLCanvasElement {
    const h = (w * 280) / 360, res = this.paper.el.width / GW, out = sheet(360, 280)
    const sx = Math.max(0, Math.min(GW - w, x - w / 2)), sy = Math.max(0, Math.min(GH - h, y - h / 2))
    out.drawImage(this.paper.el, sx * res, sy * res, w * res, h * res, 0, 0, 360, 280)
    return out.canvas
  }
  /** Keep the newest three pictures for the pole, also for the next ride. */
  keep(url: string): void { this.g.save('cards', [...this.g.load<string[]>('cards', []), url].slice(-3)) }
  /** Enough of the drawing lies where the shadow was. */
  hitsShadow(p: Place): boolean { return dressed(this.glass.read(), p) }
  static route(g: Game): District[] { return [...g.rnd.shuffle(DISTRICTS), 'tunnel'] }
}
