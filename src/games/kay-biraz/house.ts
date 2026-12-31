import { el, type Control, type Game, type Move, type Pt, type Sprite } from '../../kit'
import { Dede, Guest, type Pose } from './actors'
import { openAlbum, type Photographer } from './album'
import { numeral } from './art'
import { layerHeight, layout, LAMP_W, type Lay, type Level } from './layout'
import { L } from './lines'
import { seatsOf, type Kind } from './people'
import { Room } from './room'
import { Sofa } from './sofa'
import { Sound } from './sound'
import { Speech } from './speech'

/** What the present scene makes of touches. Everything it leaves out gets the house's own reaction. */
export interface Scene {
  move: () => Move | null
  /** Seconds of quiet before the ghost hand shows the move. */
  hintAfter?: () => number
  /** The ghost hand has just started to show it. */
  hinted?: () => void
  handle?: () => void
  bell?: () => void
  glass?: () => void
  /** Cushion `i` (with whoever sits on it) is touched; `swept` when the finger came sliding. True = dealt with. */
  seat?: (i: number, who: Guest | null, swept: boolean) => boolean
  camera?: () => void
  clicked?: (dir: 1 | -1, tapped: boolean) => void
  rested?: () => void
  /** Lengths are shown but not spoken. */
  mute?: boolean
  /** Overrides for how far the arm may go. */
  min?: () => number; max?: () => number
  /** The arm is jammed. */
  jammed?: () => boolean
  /** A sideways finger on the cushions plays them instead of pulling the arm. */
  sweep?: () => boolean
  /** A finger moved on the arm itself, `dx` units since it landed there. True = the rest of the touch is over. */
  push?: (dx: number) => boolean
  tapArm?: () => boolean
  tipi?: () => void
}
interface Zone { sp: Sprite; box: Element }
export const cushionsFor = (kinds: readonly { seats: number }[] | readonly Kind[]): number =>
  (kinds as readonly (Kind | { seats: number })[]).reduce((n: number, k) => n + (typeof k === 'string' ? seatsOf(k) : k.seats), 0)
/** How far a hat reaches above the hips, in rig units. */
const TOP: Partial<Record<Kind, number>> = { dayi: 130, amca: 134, abi: 146, nil: 138, yenge: 158, babaanne: 128, dalgic: 122, ikiz: 90 }

/** The state of the parlour, and everything that is true in every scene. */
export class House {
  lay: Lay
  readonly snd: Sound; readonly voice: Speech; readonly room: Room; readonly sofa: Sofa; readonly dede: Dede
  /** On the sofa from left to right, those on laps last. */
  seated: Guest[] = []
  /** Behind the glass. */
  outside: Kind[] = []
  doorOpen = false
  /** Somebody is in the air: the arm only wobbles. */
  airborne = false
  /** First-try fits in a row; each one bounces higher. */
  chain = 0
  scene: Scene = { move: () => null }
  private zones = {} as Record<'cabinet' | 'baba' | 'glass' | 'dede' | 'lamp' | 'sofa' | 'shelf' | 'camera' | 'handle' | 'bell' | 'arm', Zone>
  private lampOn = true
  private night: Sprite
  private quiet = 0
  /** How quiet it had been when the ghost hand last came, -1 if it has not come since the last touch. */
  private hintedAt = -1
  private lastPuf = -1
  private asked = 0
  private speakers = new Set<Kind>()
  private numeralNow: Sprite | null = null

  constructor(readonly g: Game, public level: Level) {
    this.lay = layout(g.portrait, level)
    this.snd = new Sound(g); this.voice = new Speech(g)
    this.room = new Room(g, this.lay, this.snd)
    this.sofa = new Sofa(g, this.lay, this.snd, {
      min: () => this.scene.min?.() ?? Math.max(1, Math.min(this.sofa.n, this.taken)),
      max: () => this.scene.max?.() ?? this.lay.max,
      stuck: () => this.airborne || !!this.scene.jammed?.(),
      tapStep: () => (this.dede.where === 'gap' ? -1 : 1),
      touched: () => this.touched(),
      clicked: (dir, tapped) => { this.touched(); this.clicked(dir, tapped) },
      tapped: () => !!this.scene.tapArm?.(),
      refused: dir => this.refused(dir),
      rested: () => this.rested(),
    })
    this.dede = new Dede(g, this.sofa.floor, () => g.sfx('horlama', { pitch: 0.62, vol: this.voice.talking ? 0.12 : 0.3 }))
    this.dede.lie('sit')
    this.night = g.add('', { layer: 'front', inert: true, alpha: 0 })
    this.makeZones()
    g.onLayout(() => this.relay())
    g.tick(dt => this.frame(dt))
    g.nextMove(this.next)
    // The kit has no event for a tap on Tipi, so the game listens in on `help()`.
    const help = g.help.bind(g)
    g.help = () => { this.touched(); this.scene.tipi?.(); help() }
  }

  // ---------------------------------------------------------------- numbers

  get taken(): number { return cushionsFor(this.seated) }
  get coming(): number { return cushionsFor(this.outside) }
  get needed(): number { return this.taken + this.coming }
  get fits(): boolean { return this.sofa.n === this.taken }
  /** Seconds since the last touch. */
  get still(): number { return this.quiet }

  // ---------------------------------------------------------------- layout

  /** Put everything where the state says it is. */
  relay(): void {
    const g = this.g
    this.lay = layout(g.portrait, this.level)
    this.room.relay(this.lay); this.sofa.relay(this.lay); this.sofa.snap()
    this.arrange()
    for (const p of this.seated) { p.halt(); p.sp.stop(); p.place(this.poseOf(p)) }
    this.dede.halt(); this.placeDede()
    const v = g.view
    this.night.draw(`<rect x="${v.x - 60}" y="${v.y - 60}" width="${v.w + 120}" height="${v.h + 120}" fill="#2b2657"/>`)
    this.placeZones()
  }
  /** Other sizes for the relatives and the sofa; only while nobody sits on it. */
  resize(level: Level): void { if (level !== this.level) { this.level = level; this.relay() } }

  // ---------------------------------------------------------------- who sits where

  /** Work out cushions and laps from left to right. */
  arrange(): void {
    const n = this.sofa.n, spare: Guest[] = []
    let c = 0
    for (const p of this.seated) {
      p.layer = 0; p.load = 0; p.squeezed = false
      if (c + p.seats <= n) { p.seat = c; c += p.seats }
      else if (p.seats === 2 && n - c === 1) { p.seat = c - 1; p.squeezed = true; c = n }
      else spare.push(p)
    }
    spare.forEach((p, i) => { p.seat = n - 1 - (i % n); p.layer = 1 + Math.floor(i / n) })
    for (const p of this.seated) p.load = this.seated.filter(q => q.layer > p.layer && this.cushionOf(q) === this.cushionOf(p)).length
    // The one who sits lower is in front, so that every face can be seen; the skirt is in front of everybody.
    const order = [...this.seated].sort((a, b) => b.layer - a.layer || Number(a.seats === 2) - Number(b.seats === 2))
    for (const p of order) p.sp.toFront()
  }
  private cushionOf(p: Guest): number { return Math.max(0, p.squeezed ? p.seat + 1 : p.seat) }
  poseOf(p: Guest): Pose {
    const l = this.lay, k = l.scale, layers = Math.max(0, ...this.seated.map(q => q.layer)), press = Math.min(0.26, p.load * 0.075)
    const x = p.layer > 0 ? this.sofa.cushionX(p.seat) + p.layer * 12 * Math.min(1, k) + (p.layer % 2 ? 7 : -7) * k
      : l.left + (p.seat + p.seats / 2) * l.P
    // Without room for her skirt Büyük Yenge perches a little higher, and it covers her neighbour up to the eyes.
    const lift = p.squeezed ? -36 : p.layer ? 0 : p.seat % 2 ? -12 : 5
    return {
      x, y: l.hips - p.layer * layerHeight(l, layers) + lift * k,
      rot: p.squeezed ? 4 : p.layer ? (p.layer % 2 ? 5 : -5) : 0, sx: k * (1 + press * 0.5), sy: k * (1 - press),
    }
  }
  /** Everybody whose place has changed hops over; the others stay put. */
  reseat(d = 0.4): void {
    const moved: Guest[] = []
    this.arrange()
    for (const p of this.seated) {
      const to = this.poseOf(p)
      if (Math.hypot(p.sp.x - to.x, p.sp.y - to.y) > 3 || Math.abs(p.sp.sy - (to.sy ?? 1)) > 0.01) moved.push(p)
    }
    for (const p of moved) {
      const down = p.sp.y < this.poseOf(p).y - 20
      void p.fly(() => this.poseOf(p), { d, height: down ? 60 : 24 }).then(ok => {
        if (!ok || !down) return
        void p.sp.squash(0.22); this.g.sfx('thud', { pitch: 1.6, vol: 0.4 })
        this.sofa.bounceCushion(p.seat)
      })
    }
    this.faces()
  }
  /** Faces that fit the moment: squashed below, cheeky on top, content otherwise. */
  faces(look?: [number, number]): void {
    const skirt = this.seated.find(p => p.squeezed)
    for (const p of this.seated) {
      const squashed = p.load > 0 || p.squeezed || p.seat === skirt?.seat
      // Down in a high tower they take it differently, one by one.
      p.express(squashed ? { mood: p.load > 1 ? (['grumpy', 'wow', 'yum'] as const)[p.layer % 3] : 'wow', squashed: true, look } : p.layer > 0 ? { mood: p.layer % 2 ? 'happy' : 'cheeky', squashed: true, look } : { mood: 'smile', look })
    }
  }

  // ---------------------------------------------------------------- Dede

  private dedePose(): Pose {
    const l = this.lay, d = this.dede, k = l.portrait ? 0.95 : 1.02, lying = l.seat + 12
    switch (d.where) {
      case 'pouf': return { x: this.sofa.pouf.x, y: this.sofa.pouf.y - 50 * this.sofa.pouf.scale, sx: k * this.sofa.pouf.scale }
      case 'arm': return { x: this.sofa.armTop.x, y: this.sofa.armTop.y + 18, sx: l.portrait ? 0.98 : 1.06 }
      case 'sofa': return { x: this.sofa.cushionX(0), y: lying, sx: l.P / 84 }
      case 'gap': {
        const free = Math.max(1, this.sofa.n - this.taken)
        return { x: l.left + (this.taken + free / 2) * l.P, y: lying, sx: free === 1 ? Math.min(1.1, l.P / 84) : this.flatScale }
      }
    }
  }
  private get flatScale(): number { return Math.min(1.1, (this.lay.P * 2) / 124) }
  private lieDown(): void {
    const free = this.sofa.n - this.taken
    if (this.dede.where === 'pouf') this.dede.lie('sit')
    else if (this.dede.where === 'arm') this.dede.lie('drape')
    else if (this.dede.where === 'sofa' || free <= 1) this.dede.lie('curl')
    else this.dede.lie('flat', (free * this.lay.P) / this.flatScale - 8)
  }
  private placeDede(): void { this.lieDown(); this.dede.place(this.dedePose()) }
  /** Move Dede somewhere else, fast asleep. */
  sendDede(where: Dede['where'], o: { d?: number; height?: number } = {}): void {
    const d = this.dede, was = d.where
    d.where = where
    // Between the cushions he lies behind the arm; everywhere else in front of it.
    const layer = where === 'gap' || where === 'sofa' ? this.sofa.people : this.sofa.floor
    if (d.sp.el.parentNode !== layer) { d.sp.moveTo(layer) }
    if (where === 'gap' || where === 'sofa') d.sp.toBack()
    this.lieDown()
    void d.fly(() => this.dedePose(), { d: o.d ?? 0.5, height: o.height ?? (was === where ? 0 : 80) }).then(ok => { if (ok) { void d.sp.squash(0.2); this.g.sfx('drop', { pitch: 0.75, vol: 0.5 }) } })
    this.placeZones()
  }

  // ---------------------------------------------------------------- the arm

  private clicked(dir: 1 | -1, tapped: boolean): void {
    this.asked = this.g.clock.now
    this.placeZones()
    if (this.doorOpen && this.seated.length) {
      if (this.dede.where === 'gap') {
        if (this.sofa.n <= this.taken) this.sendDede('pouf', { height: 120 })
        else { this.lieDown(); void this.dede.fly(() => this.dedePose(), { d: 0.16, height: 0 }) }
      }
      this.reseat()
    }
    this.scene.clicked?.(dir, tapped)
  }
  private refused(dir: 1 | -1): void {
    const now = this.g.clock.now
    if (now - this.lastPuf < 0.3) return
    this.lastPuf = now
    this.sofa.budge()
    if (this.airborne || this.scene.jammed?.() || dir < 0) {
      this.snd.puf()
      const last = this.seated[this.seated.length - 1]
      if (dir < 0 && last && !this.airborne) { void last.sp.squash(-0.12); last.express({ ...last.mood, mood: 'wow' }); this.g.after(0.5, () => this.faces()) }
    } else this.snd.tik()
  }
  /** The arm has come to rest at a new length: say and show how many. */
  private rested(): void {
    if (!(this.doorOpen && this.fits)) { if (!this.scene.mute) this.voice.count(this.sofa.n); this.popNumeral(this.sofa.n) }
    this.scene.rested?.()
  }
  private popNumeral(n: number): void {
    // Over the last cushion while it is free, else over the arm: never over a face.
    const l = this.lay, h = l.portrait ? 84 : 90, x = n > this.taken ? this.sofa.cushionX(n - 1) : this.sofa.armX
    this.numeralNow?.remove()
    const s = this.numeralNow = this.g.add(numeral(n, h), { layer: 'front', inert: true, x, y: l.back + 10, scale: 0.3 })
    void s.to({ y: l.back - 46, scale: 1 }, { d: 0.35, ease: 'back' })
    this.g.after(1, () => void s.to({ scale: 0.4, alpha: 0, y: l.back - 90 }, { d: 0.22 }).then(() => s.remove()))
  }

  // ---------------------------------------------------------------- the door

  /** Everybody behind the glass charges in and drops onto cushions and laps. Resolves when the last has landed. */
  async chargeIn(): Promise<void> {
    const g = this.g, l = this.lay, kinds = this.outside
    this.numeralNow?.remove()
    this.outside = []
    this.airborne = true; this.doorOpen = true
    this.sofa.letGo(); this.sofa.clearMarks()
    this.room.swing(true)
    const news = kinds.map(k => { const p = new Guest(g, this.sofa.people, k); p.sp.visible = false; return p })
    this.seated.push(...news)
    this.arrange()
    const veil = this.room.laced
    if (veil) { news[0]?.veil(); this.room.setLace(false) }
    this.room.clearShapes()
    const gap = Math.min(0.11, 0.9 / Math.max(1, news.length))
    await Promise.all(news.map(async (p, i) => {
      await g.wait(0.1 + i * gap)
      p.sp.visible = true
      p.express({ mood: 'happy' })
      p.place({ x: l.door.x + l.door.w / 2, y: l.floor - 60 * l.scale, sx: l.scale * 0.55 })
      g.sfx('whoosh', { pitch: 1 + i * 0.06, vol: 0.5 })
      await p.fly(() => this.poseOf(p), { d: 0.52, height: l.portrait ? 150 : 110 })
      this.landed(p, i)
    }))
    this.faces()
    this.airborne = false
  }
  private landed(p: Guest, i: number): void {
    const n = this.cushionOf(p)
    void p.sp.squash(0.3); this.sofa.bounceCushion(n)
    this.snd.seat(n + p.seats + p.layer, 0.45)
    this.g.sfx('thud', { pitch: 1.3 + i * 0.05, vol: 0.45 })
    for (const q of this.seated) if (q !== p && !q.flying && Math.abs(q.seat - p.seat) < 2) void q.sp.squash(0.1)
    this.greet(p.kind)
  }
  /** Everybody has a noise of their own. */
  greet(kind: Kind): void {
    const g = this.g, wood = (ns: number[], gap: number) => ns.forEach((n, i) => g.note('wood', n, { vol: 0.5, delay: 0.06 + i * gap }))
    switch (kind) {
      case 'dayi': g.sfx('tuba', { pitch: 0.7, vol: 0.7 }); break
      case 'amca': g.sfx('makara', { vol: 0.7 }); break
      case 'hala': g.sfx('hart', { vol: 0.7 }); break
      case 'teyze': wood([48, 48], 0.13); break
      case 'abi': [0.08, 0.26].forEach(d => g.tone({ from: 190, to: 80, dur: 0.12, vol: 0.3, delay: d })); break
      case 'dalgic': g.sfx('bubble'); g.sfx('drip', { pitch: 0.8, vol: 0.6 }); break
      case 'nil': wood([67, 69, 67, 69], 0.07); break
      case 'ikiz': g.sfx('kikir'); break
      case 'yenge': this.snd.puf(); break
      case 'eniste': g.sfx('squeak', { pitch: 0.6, vol: 0.5 }); break
      default: g.sfx('ding', { pitch: 0.8, vol: 0.3 })
    }
  }
  /** Enişte and Komşu introduce themselves, once in a session. */
  introduction(): string | null {
    for (const [kind, text] of [['eniste', L.eniste.lands], ['komsu', L.komsu.lands]] as const) {
      if (this.speakers.has(kind) || !this.seated.some(p => p.kind === kind)) continue
      this.speakers.add(kind)
      return text
    }
    return null
  }
  /** Nobody there: a glance at the doormat, and shut again. */
  async emptyDoormat(): Promise<void> {
    if (this.airborne) return
    this.airborne = true
    this.room.swing(true)
    this.room.babaFace('wow', 1.2)
    await this.g.wait(0.75)
    this.room.swing(false)
    this.airborne = false
  }

  // ---------------------------------------------------------------- a misfit: the arm asks

  /** The way the arm has to go, 0 when everybody fits. */
  get way(): 1 | -1 | 0 { return this.sofa.n < this.taken ? 1 : this.sofa.n > this.taken ? -1 : 0 }
  /** All heads turn to the arm, and it jogs the way it has to go. */
  ask(): void {
    const dir = this.way
    if (!dir || this.airborne || !this.doorOpen) return
    this.asked = this.g.clock.now
    this.sofa.jog(dir)
    this.faces([1, 0.35])
    this.g.sfx('squeak', { pitch: 0.5, vol: 0.35 })
    const last = this.seated.filter(p => p.layer === 0).at(-1)
    if (dir > 0) for (const p of this.seated) { if (p.layer > 0 || p.squeezed) p.point() }
    else if (last) { last.point(); void this.dede.sp.shake(7) }
    this.g.after(1.1, () => { if (this.way) this.faces() })
  }
  /** Stay with the misfit until everybody has a cushion of their own and the arm is at rest. */
  async untilItFits(): Promise<void> {
    const { g } = this
    let since = g.clock.now, said = false
    this.asked = since - 1.3
    while (!(this.fits && !this.airborne && this.sofa.rest)) {
      await g.wait(0.05)
      const now = g.clock.now
      if (this.way < 0 && this.dede.where === 'pouf' && this.sofa.rest) { this.sendDede('gap'); since = now; said = false }
      if (!said && this.way && now - since > 1 && this.sofa.rest) {
        said = true
        this.voice.task(this.explain(), { queue: this.voice.talking && now - since < 1.6 })
      }
      if (this.way && now - this.asked > 2.5 && !this.sofa.held) this.ask()
    }
    this.sofa.letGo()
  }
  private explain(): string {
    if (this.way > 0) return this.seated.some(p => p.squeezed) ? L.tipi.skirt : L.tipi.squash
    return this.seated.some(p => p.kind === 'ikiz') && this.sofa.n === this.taken + 1 ? L.tipi.twins : L.tipi.gap
  }

  // ---------------------------------------------------------------- a fit

  /** Everybody goes up at once and comes down on a cushion of their own. */
  async bounce(): Promise<void> {
    const { g } = this, l = this.lay, k = this.chain++
    this.numeralNow?.remove()
    this.airborne = true
    this.snd.up([60, 130, 220][k] ?? 400)
    const ceiling = k > 2, d = ceiling ? 1.05 : 0.6 + k * 0.17
    for (const p of this.seated) {
      const room = p.sp.y - (TOP[p.kind] ?? 114) * l.scale - l.ceiling
      const h = ceiling ? room + 5 : Math.min(room, [60, 130, 220][k])
      p.express({ mood: k ? 'joy' : 'happy' })
      void p.sp.hop(h, d).then(() => { this.sofa.bounceCushion(this.cushionOf(p)) })
    }
    void this.dede.sp.hop(ceiling ? 210 : [40, 90, 150][k], d)
    void this.sofa.arm.squash(0.12)
    if (ceiling) g.after(d * 0.42, () => { g.sfx('rustle'); for (const p of this.seated) g.burst(p.sp.x, l.ceiling + 6, { n: 4, colors: ['#FFF8EC', '#F2C65C'], shape: 'paper', power: 150, size: 11, life: 0.7 }) })
    await g.wait(d)
    this.snd.pof()
    this.airborne = false
  }
  /** Tea for everybody, sipped in turn from left to right; the last sip speaks the total. */
  async tea(o: { total?: boolean } = {}): Promise<void> {
    const { g } = this, people = this.seated.filter(p => !p.sp.removed)
    this.room.pour()
    people.forEach((p, i) => p.pour(1, 0.3 + i * 0.02))
    await g.wait(0.5)
    for (const p of people) {
      this.snd.sip(this.cushionOf(p) + p.seats - 1)
      void p.sip()
      if (p === people[people.length - 1] && o.total !== false) this.voice.count(this.taken, { queue: true })
      await g.wait(0.15 * p.seats)
    }
    await g.wait(0.2)
    for (const p of people) if (this.seated.includes(p)) p.express({ mood: 'smile' })
  }
  shutDoor(): void { this.doorOpen = false; this.room.swing(false) }

  // ---------------------------------------------------------------- goodbye

  /** Hop off to the left, into the kitchen. */
  sendOff(who: Guest[]): void {
    const { g } = this, l = this.lay
    this.seated = this.seated.filter(p => !who.includes(p))
    who.forEach((p, i) => {
      const goal: Pose = l.portrait ? { x: g.view.x - 90, y: l.feet - 40, sx: l.scale } : { x: 66, y: l.floor - 44, sx: l.scale * 0.55 }
      p.express({ mood: 'happy', look: [-1, 0] })
      void p.fly(() => goal, { d: 0.5, height: 90, delay: i * 0.07 }).then(() => p.leave())
      g.after(i * 0.07, () => g.sfx('swish', { pitch: 1 + i * 0.07, vol: 0.5 }))
    })
    this.placeZones()
  }

  // ---------------------------------------------------------------- hints and light

  private next = (): Move | null => (this.reading ? { tap: this.bookmark } : this.scene.move())
  private frame(dt: number): void {
    const d = this.dede
    if (!d.flying && (d.where === 'pouf' || d.where === 'arm')) d.place(this.dedePose())
    if (this.g.input.busy) this.touched()
    const before = this.quiet, wait = this.scene.hintAfter?.() ?? 6.5
    this.quiet += dt
    // The kit's own hint comes after 6.5 s; asking for the move again keeps it back when a child needs longer to count.
    if (Math.floor(this.quiet / 5) > Math.floor(before / 5)) this.g.nextMove(this.next)
    if (this.quiet > (this.hintedAt < 0 ? wait : this.hintedAt + Math.max(9, wait)) && this.next()) {
      this.hintedAt = this.quiet
      void this.g.showHint()
      this.scene.hinted?.()
    }
  }
  touched(): void { this.quiet = 0; this.hintedAt = -1 }
  dim(on: boolean): void { void this.night.to({ alpha: on ? 0.36 : 0 }, { d: 0.6 }) }
  setLamp(on: boolean): void { this.lampOn = on; this.sofa.lamp.$('.glow')?.setAttribute('display', on ? '' : 'none') }

  /** The usual next moves. One click takes a little less than the finger's way per click, so that a hint never overshoots. */
  armMove(dir: 1 | -1): Move {
    const a = { x: this.sofa.armX, y: this.lay.feet - this.lay.arm.h * 0.42 }
    return { drag: [a, { x: a.x + dir * this.lay.S * 0.9, y: a.y }] }
  }
  tapOn(what: 'handle' | 'bell' | 'camera'): Move { return { tap: this.zones[what].sp } }
  get dedeMid(): Pt { return { x: this.dede.sp.x, y: this.dede.sp.y - 34 } }

  // ---------------------------------------------------------------- touch

  private makeZones(): void {
    // Later ones lie on top: arm, bell and handle win over the shelf, the shelf over people, people over the wall.
    const names = ['cabinet', 'baba', 'glass', 'dede', 'lamp', 'sofa', 'shelf', 'camera', 'handle', 'bell', 'arm'] as const
    for (const n of names) {
      const sp = this.g.add('', { parent: el('g', {}, this.g.layers.front), hitRect: [0, 0, 10, 10] })
      this.zones[n] = { sp, box: sp.el.querySelector('[data-hit]')! }
    }
    const tap = (n: (typeof names)[number], fn: () => void): Control => this.g.tap(this.zones[n].sp, () => { this.touched(); fn() })
    tap('cabinet', () => this.room.clink())
    tap('baba', () => this.room.pour())
    tap('lamp', () => { this.setLamp(!this.lampOn); this.g.sfx('click', { pitch: this.lampOn ? 1.2 : 0.9 }); void this.sofa.lamp.wobble(7); this.dimABit() })
    tap('dede', () => this.pokeDede())
    tap('glass', () => (this.scene.glass ?? (() => this.pokeGlass()))())
    tap('shelf', () => openAlbum(this))
    tap('camera', () => this.scene.camera?.())
    tap('handle', () => { this.room.rattle(); this.scene.handle?.() })
    tap('bell', () => (this.scene.bell ?? (() => this.pokeBell()))())
    this.pullable('arm', p => this.sofa.grab(p, true))
    this.pullable('sofa', p => this.onSofa(p, false))
    this.g.surface({ down: p => { this.touched(); this.elsewhere(p) } })
  }
  /** The album is open: the bell waits. */
  reading = false
  /** Beside the open album: a tap there shuts it. */
  bookmark: Pt = { x: 0, y: 0 }
  photographer: Photographer | null = null
  private dimABit(): void { void this.night.to({ alpha: this.lampOn ? 0 : 0.2 }, { d: 0.25 }) }

  /** Zones for a sliding finger. The sprite itself never moves. */
  private pullable(name: 'arm' | 'sofa', down: (p: Pt) => void): void {
    const z = this.zones[name].sp
    let from: Pt = { x: 0, y: 0 }, over = false, fresh = false
    this.g.drag(z, {
      limit: () => ({ x: z.x, y: z.y }), home: false, lift: 1, quiet: true,
      onGrab: p => { this.touched(); from = p; over = false; fresh = name === 'arm' && !!this.scene.push && !this.way; down(p) },
      onMove: p => {
        if (over) return
        if (name === 'arm') {
          // Only a fresh push from a fit shuts the sofa, never the end of a gesture that has moved cushions.
          fresh &&= this.sofa.n === this.taken
          this.sofa.lean = fresh && p.x < from.x ? p.x - from.x : null
          if (fresh && this.scene.push?.(p.x - from.x)) { over = true; this.sofa.letGo() }
        } else if (this.scene.sweep?.()) this.onSofa(p, true)
        // Sideways anywhere on the cushions pulls the arm, too.
        else if (!this.sofa.held && Math.abs(p.x - from.x) > 20) { this.sofa.grab(p, false) }
        this.sofa.drag(p)
      },
      onEnd: () => { this.touched(); this.sweptAt = -1; this.sofa.lean = null; this.sofa.drop() },
    })
  }
  private sweptAt = -1
  private onSofa(p: Pt, swept: boolean): void {
    const who = this.whoIsAt(p), i = who ? this.cushionOf(who) : this.sofa.cushionAt(p.x)
    if (swept && i === this.sweptAt) return
    this.sweptAt = i
    if (this.scene.seat?.(i, who, swept)) return
    this.playSeat(i, who, p)
  }
  /** The nearest person under the finger. */
  private whoIsAt(p: Pt): Guest | null {
    const k = this.lay.scale
    let best: Guest | null = null, d = 1
    for (const q of this.seated) {
      const e = Math.hypot((p.x - q.sp.x) / (40 * k * q.seats), (p.y - q.sp.y + 40 * k) / (100 * k))
      if (e < d) { d = e; best = q }
    }
    return best
  }
  /** Guests and empty cushions are a scale. */
  playSeat(i: number, who: Guest | null, p?: Pt): void {
    this.sofa.bounceCushion(i)
    this.snd.seat(i + 1, 0.55)
    if (this.dede.where === 'gap' && i >= this.taken) this.pokeDede()
    else if (this.dede.where === 'sofa' && i === 0) this.pokeDede()
    if (who) {
      who.hop(); this.greet(who.kind)
      if (!who.squeezed && !who.load && !who.layer) { who.express({ mood: 'joy' }); this.g.after(0.9, () => { if (who.mood.mood === 'joy' && !who.mood.hat) who.express({ mood: 'smile' }) }) }
    } else if (p) this.g.burst(p.x, p.y, { n: 3, shape: 'dot', colors: ['#FFF8EC'], power: 90, size: 8, life: 0.4 })
    if (this.doorOpen && this.way && (who?.layer || who?.squeezed || this.dede.where === 'gap')) this.ask()
  }
  pokeDede(): void {
    void this.dede.sp.wobble(this.dede.where === 'pouf' ? 8 : 4)
    this.g.sfx('horlama', { pitch: 0.95, vol: 0.55 })
    if (this.way < 0 && this.doorOpen) this.ask()
  }
  /** The bell, when the scene has no use for it. */
  pokeBell(): void {
    this.room.ring()
    if (this.doorOpen || !this.outside.length) this.seated.forEach((p, i) => this.g.after(i * 0.04, () => p.hop(18, 0.3)))
  }
  /** A nose on the glass, and its number, counted on from the cushions that are taken. */
  pokeGlass(): void {
    if (!this.outside.length || this.doorOpen) { this.g.sfx('knock', { pitch: 1.2, vol: 0.5 }); return }
    const i = this.room.nextToPress()
    this.room.press(i)
    this.g.sfx('squeak', { pitch: 0.7, vol: 0.5 })
    this.voice.count(this.taken + cushionsFor(this.outside.slice(0, i + 1)))
  }
  private elsewhere(p: Pt): void {
    this.snd.pit()
    this.g.fx.ring(p.x, p.y, 40, '#FFF8EC', 0.3)
    this.sofa.flutter(this.sofa.cushionAt(p.x))
  }

  /** Touch areas follow the state, never the pictures. */
  placeZones(): void {
    const l = this.lay, set = (n: keyof House['zones'], x: number, y: number, w: number, h: number, on = true) => {
      const z = this.zones[n]
      z.sp.at(x + w / 2, y + h / 2)
      for (const [k, v] of [['x', -w / 2], ['y', -h / 2], ['width', w], ['height', h]] as const) z.box.setAttribute(k, String(v))
      z.sp.touchable = on
    }
    const right = l.left + this.sofa.n * l.P, reach = Math.max(0, ...this.seated.map(p => l.hips - this.poseOf(p).y)) + 116 * l.scale
    const top = Math.min(l.back - 20, l.hips - (this.seated.length ? reach : 0)), rides = l.W - right - l.arm.w < 184
    set('cabinet', l.cabinet.x, l.cabinet.y, l.cabinet.w, l.cabinet.h)
    set('baba', l.baba.x - 62, l.baba.y - 200, 124, 250, this.room.baba.visible)
    set('glass', l.glass.x, l.glass.y, l.glass.w, l.glass.h)
    set('shelf', l.shelf.x - 4, l.shelf.y, l.shelf.w + 8, l.shelf.h + 10)
    set('camera', l.photo.x - 80, l.photo.y - 68, 160, 136, !!this.room.camera.data.grown)
    set('handle', l.handle.x - 56, l.handle.y - 60, 115, 122)
    set('bell', l.bell.x - 58, l.bell.y - 62, 116, 124)
    const left = Math.min(l.armLeft0, right - 104)
    set('sofa', left, top, right - left, l.feet - top)
    set('arm', right - 8, l.feet - l.arm.h - 14, l.arm.w + 16, l.arm.h + 22)
    const px = Math.max(l.pouf, right + l.arm.w + 4), lx = Math.min(l.W - LAMP_W, Math.max(l.lamp, px + 122))
    set('dede', px - 3, l.feet - 196, 124, 200, this.dede.where === 'pouf' && !rides)
    set('lamp', Math.min(lx - 28, l.W - 118), l.feet - 200, 118, 200, l.W - right - l.arm.w > LAMP_W + 40)
  }
}
