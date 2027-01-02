import { el, type Control, type Game, type Move, type Pt, type Rect, type Sprite } from '../../kit'
import { Dede, Guest, type Pose } from './actors'
import { openAlbum, type Photographer } from './album'
import { medal } from './art'
import { frameOf, layerHeight, layout, LAMP_W, leafOf, type Lay, type Level } from './layout'
import { L } from './lines'
import { seatsOf, type Kind } from './people'
import { Room } from './room'
import { Sofa } from './sofa'
import { Sound } from './sound'
import { Speech } from './speech'

/** What the child could do next, for the hand, and the words that go with it: Tipi never says one thing while the hand shows another. */
export interface Step { move: Move; say: string | null }
/** What the present scene makes of touches. Everything it leaves out gets the house's own reaction. */
export interface Scene {
  next: () => Step | null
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
  /** Numbers are shown but not spoken. */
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
  /** Tipi has been tapped. The words and the hand of the next step follow by themselves. */
  tipi?: () => void
}
interface Zone { sp: Sprite; box: Element }
export const cushionsFor = (kinds: readonly { seats: number }[] | readonly Kind[]): number =>
  (kinds as readonly (Kind | { seats: number })[]).reduce((n: number, k) => n + (typeof k === 'string' ? seatsOf(k) : k.seats), 0)
/** How far a hat reaches above the hips, in rig units. */
const TOP: Partial<Record<Kind, number>> = { dayi: 130, amca: 134, abi: 146, nil: 138, yenge: 158, babaanne: 128, dalgic: 122, ikiz: 90 }
const topOf = (k: Kind): number => TOP[k] ?? 114

/** Those who introduce themselves when they land, once in a session. */
const INTRO: Partial<Record<Kind, string>> = { eniste: L.eniste.lands, komsu: L.komsu.lands }
/** Dede's size when the sofa is his: a little bigger than on his pouf. */
const KING = 1.05
const inside = (p: Pt, r: Rect) => p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h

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
  scene: Scene = { next: () => null }
  private zones = {} as Record<'cabinet' | 'baba' | 'frame' | 'glass' | 'leaf' | 'dede' | 'lamp' | 'sofa' | 'shelf' | 'camera' | 'handle' | 'bell' | 'arm', Zone>
  private lampOn = true
  private night: Sprite
  private quiet = 0
  /** How quiet it had been when the ghost hand last came, -1 if it has not come since the last touch. */
  private hintedAt = -1
  private lastPuf = -1
  private asked = 0
  /** Until when a tap on Tipi may still be answered that came while there was nothing to do. */
  private helpUntil = 0
  private speakers = new Set<Kind>()
  private newcomers: Kind[] = []
  /** Somebody has introduced himself in this round. */
  introduced = false
  /** Taps on the glass or the wood in a row, and noses that wait for their number. */
  private pokes = 0; private noses = 0; private counting = false; private hushNoses = 0; private lastNose = -9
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
    g.nextMove(() => this.step()?.move)
    // Each scene has its own patience; the hand is shown from `frame`.
    g.hintAfter = Infinity
    g.onHelp(() => { this.touched(); if (!this.reading) this.scene.tipi?.(); this.suggest(); return true })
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
    this.setLamp(this.lampOn)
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
    // Where the arm carries Dede on his pouf and the cushions are narrow, those on laps keep clear of him.
    const aside = this.rides && this.lay.portrait ? 2 : 0
    spare.forEach((p, i) => { p.seat = (2 * n - 1 - aside - (i % n)) % n; p.layer = 1 + Math.floor(i / n) })
    for (const p of this.seated) p.load = this.seated.filter(q => q.layer > p.layer && this.cushionOf(q) === this.cushionOf(p)).length
    // The one who sits lower is in front, so that every face can be seen; the skirt is in front of everybody.
    const order = [...this.seated].sort((a, b) => b.layer - a.layer || Number(a.seats === 2) - Number(b.seats === 2))
    for (const p of order) p.sp.toFront()
    this.stackDede()
  }
  private cushionOf(p: Guest): number { return Math.max(0, p.squeezed ? p.seat + 1 : p.seat) }
  /** From one lap to the next: roomy, but no hat and no hair may leave the screen, whoever sits on top. */
  private get storey(): number {
    const l = this.lay, high = this.seated.filter(p => p.layer > 0)
    return Math.min(layerHeight(l, Math.max(0, ...high.map(p => p.layer))), ...high.map(p => (l.hips - l.ceiling + 6 - topOf(p.kind) * l.scale) / p.layer))
  }
  poseOf(p: Guest): Pose {
    const l = this.lay, k = l.scale, press = Math.min(0.26, p.load * 0.075)
    const x = p.layer > 0 ? this.sofa.cushionX(p.seat) + p.layer * 12 * Math.min(1, k) + (p.layer % 2 ? 7 : -7) * k
      : l.left + (p.seat + p.seats / 2) * l.P
    // Without room for her skirt Büyük Yenge perches a little higher, and it covers her neighbour up to the eyes.
    // With the feet in the air everybody rocks back, clear of the cushion fronts.
    const lift = p.squeezed ? -36 : p.layer ? 0 : p.up ? (p.seat % 2 ? -18 : -10) : p.seat % 2 ? -12 : 5
    return {
      x, y: l.hips - p.layer * this.storey + lift * k,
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
    const l = this.lay, d = this.dede, k = l.portrait ? 0.95 : 1.02, lying = l.seat + 12, { n } = this.sofa
    switch (d.where) {
      case 'pouf': return { x: this.sofa.pouf.x, y: this.sofa.pouf.y - 50 * this.sofa.pouf.scale, sx: k * this.sofa.pouf.scale }
      case 'arm': return { x: this.sofa.armTop.x, y: this.sofa.armTop.y + 18, sx: l.portrait ? 0.98 : 1.06 }
      // The sofa is all his. On a single cushion he spills over both arms, and his legs feel it when somebody tugs at one.
      case 'sofa': return n === 1 ? { x: this.throne + this.sofa.strain * 0.4, y: lying, sx: KING } : { x: l.left - 2 + (this.bed * KING) / 2, y: lying, sx: KING }
      case 'gap': {
        const free = Math.max(1, n - this.taken), right = l.left + (this.taken + free) * l.P
        if (free > 1) return { x: right - (free / 2) * l.P, y: lying, sx: this.flatScale }
        // Too big for a narrow cushion, he slides forward and slumps in front of his neighbour's knees.
        const s = this.curlScale, over = Math.max(0, s * 84 - l.P)
        return { x: right - l.P / 2 - over * 0.35, y: lying + over, sx: s }
      }
    }
  }
  /** However narrow the cushions are, Dede stays about as big as on his pouf. */
  private get curlScale(): number { return Math.max(0.92, Math.min(1.1, this.lay.P / 84)) }
  private get flatScale(): number { return Math.max(0.95, Math.min(1.1, (this.lay.P * 2) / 124)) }
  /** Where he sits on a sofa of one cushion. In portrait it stands at the very edge, and his doily needs room. */
  private get throne(): number { return this.sofa.cushionX(0) + (this.lay.portrait ? 8 : 0) }
  /** How long he stretches out when he has several cushions to himself. */
  private get bed(): number { return Math.max(120, Math.min(190, (this.sofa.n * this.lay.P) / KING)) }
  private lieDown(): void {
    const l = this.lay, free = this.sofa.n - this.taken
    switch (this.dede.where) {
      case 'pouf': this.dede.lie('sit'); break
      case 'arm': this.dede.lie('drape'); break
      // His head goes on the middle of the left arm, or as far left as the screen allows.
      case 'sofa': if (this.sofa.n === 1) this.dede.lie('lounge', (this.throne - Math.max(52, (l.armLeft0 + l.left) / 2)) / KING); else this.dede.lie('flat', this.bed); break
      case 'gap': if (free > 1) this.dede.lie('flat', (free * l.P) / this.flatScale - 8); else this.dede.lie('curl')
    }
    this.stackDede()
  }
  /** Among the family he lies behind everybody, unless his cushion is too narrow for him. */
  private stackDede(): void {
    const d = this.dede
    if (d?.where !== 'gap') return
    if (this.sofa.n - this.taken <= 1 && this.curlScale * 84 > this.lay.P) d.sp.toFront(); else d.sp.toBack()
  }
  private placeDede(): void { this.lieDown(); this.dede.place(this.dedePose()) }
  /** Move Dede somewhere else, fast asleep. */
  sendDede(where: Dede['where'], o: { d?: number; height?: number } = {}): void {
    const d = this.dede, was = d.where
    d.where = where
    // Between the cushions he lies behind the arm; everywhere else in front of it.
    const layer = where === 'gap' ? this.sofa.people : this.sofa.floor
    if (d.sp.el.parentNode !== layer) { d.sp.moveTo(layer) }
    this.lieDown()
    void d.fly(() => this.dedePose(), { d: o.d ?? 0.5, height: o.height ?? (was === where ? 0 : 80) }).then(ok => { if (ok) { void d.sp.squash(0.2); this.g.sfx('drop', { pitch: 0.75, vol: 0.5 }) } })
    this.placeZones()
  }

  // ---------------------------------------------------------------- the arm

  /** No floor is left for the pouf: it rides on the arm. */
  private get rides(): boolean { const l = this.lay; return l.W - (l.left + this.sofa.n * l.P) - l.arm.w < 184 }
  private clicked(dir: 1 | -1, tapped: boolean): void {
    this.asked = this.g.clock.now
    this.pokes = 0
    this.placeZones()
    if (this.doorOpen && this.seated.length) {
      if (this.dede.where === 'gap') {
        if (this.sofa.n <= this.taken) this.sendDede('pouf', { height: 120 })
        else { this.lieDown(); void this.dede.fly(() => this.dedePose(), { d: 0.16, height: 0 }) }
      }
      this.reseat()
    } else if (this.dede.where === 'sofa') { this.lieDown(); void this.dede.fly(() => this.dedePose(), { d: 0.2, height: 16 }) }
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
  popNumeral(n: number): void {
    // Over the last cushion while it is free, else over the arm, or over Dede if he rides on it: never over a face.
    const l = this.lay, free = n > this.taken, x = free ? this.sofa.cushionX(n - 1) : this.sofa.armX
    const y = !free && this.rides ? l.feet - l.arm.h - 180 : l.back - 46
    this.numeralNow?.remove()
    const s = this.numeralNow = this.g.add(medal(n, l.portrait ? 48 : 52, 4), { layer: 'front', inert: true, x, y: y + 56, scale: 0.3 })
    void s.to({ y, scale: 1 }, { d: 0.35, ease: 'back' })
    this.g.after(1, () => void s.to({ scale: 0.4, alpha: 0, y: y - 44 }, { d: 0.22 }).then(() => s.remove()))
  }

  // ---------------------------------------------------------------- the door

  /**
   * Everybody behind the glass charges in and drops onto cushions and laps. Resolves when the last has landed.
   * `meet`: one of them may introduce himself as he lands.
   */
  async chargeIn(meet = false): Promise<void> {
    const g = this.g, l = this.lay, kinds = this.outside
    const speaker = meet ? kinds.find(k => INTRO[k] && !this.speakers.has(k)) : undefined
    this.newcomers = kinds; this.introduced = false; this.pokes = 0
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
      if (p.kind === speaker) this.introduce(p.kind)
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
  private introduce(kind: Kind): void {
    this.speakers.add(kind); this.introduced = true
    this.voice.line(INTRO[kind]!)
  }
  /** One of those who have just come introduces himself now that he sits at last. False if there is nobody to do it. */
  introduction(): boolean {
    const kind = this.newcomers.find(k => INTRO[k] && !this.speakers.has(k))
    if (kind) this.introduce(kind)
    return !!kind
  }
  /** The first line of a new moment. It lets somebody who is still introducing himself finish, and the total after him. */
  begin(text: string): void { this.voice.line(text, { queue: this.introduced }) }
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
    if (!dir || this.airborne || !this.doorOpen || this.reading) return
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
      if (this.reading) { since = this.asked = now; continue }
      if (this.way < 0 && this.dede.where === 'pouf' && this.sofa.rest) { this.sendDede('gap'); since = now; said = false }
      if (!said && this.way && now - since > 1 && this.sofa.rest) {
        said = true
        this.voice.line(this.explain(), { queue: this.voice.talking && now - since < 1.6 })
      }
      if (this.way && now - this.asked > 2.5 && !this.sofa.held) this.ask()
    }
    this.sofa.letGo()
  }
  /** What is wrong, and which way the arm has to go. */
  explain(): string {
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
      const room = p.sp.y - topOf(p.kind) * l.scale - l.ceiling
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

  private step(): Step | null { return this.reading ? { move: { tap: this.bookmark }, say: null } : this.scene.next() }
  /** Say what comes next and show it, now or as soon as there is something to do again. */
  suggest(): void {
    const s = this.step()
    this.helpUntil = s ? 0 : this.g.clock.now + 2.5
    if (!s) return
    this.hintedAt = this.quiet
    if (s.say) this.voice.line(s.say)
    void this.g.showHint()
  }
  private frame(dt: number): void {
    const d = this.dede
    if (!d.flying && d.where !== 'gap') d.place(this.dedePose())
    if (this.g.input.busy) this.touched()
    const wait = this.reading ? 5 : this.scene.hintAfter?.() ?? 6.5
    this.quiet += dt
    if (this.helpUntil > this.g.clock.now && this.step()) this.suggest()
    if (this.quiet > (this.hintedAt < 0 ? wait : this.hintedAt + Math.max(9, wait)) && this.step()) {
      this.hintedAt = this.quiet
      void this.g.showHint()
      if (!this.reading) this.scene.hinted?.()
    }
  }
  touched(): void { this.quiet = 0; this.hintedAt = -1 }
  dim(on: boolean): void { void this.night.to({ alpha: on ? 0.36 : 0 }, { d: 0.6 }) }
  setLamp(on: boolean): void { this.lampOn = on; this.sofa.lamp.$('.glow')?.setAttribute('display', on ? '' : 'none') }

  /** The usual next moves. One click takes a little less than the finger's way per click, so that a hint never overshoots. */
  armStep(dir: 1 | -1, say: string): Step {
    const a = { x: this.sofa.armX, y: this.lay.feet - this.lay.arm.h * 0.42 }
    return { move: { drag: [a, { x: a.x + dir * this.lay.S * 0.9, y: a.y }] }, say }
  }
  tapOn(what: 'handle' | 'bell' | 'camera' | 'glass', say: string): Step { return { move: { tap: this.zones[what].sp }, say } }
  /** Where a doily would go: on top of Dede's cap. */
  get dedeCap(): Pt & { k: number } { const { x, y, k } = this.dede.head; return { x: x - 2 * k, y: y - 31 * k, k } }

  // ---------------------------------------------------------------- touch

  private makeZones(): void {
    // Later ones lie on top: arm, bell and handle win over the shelf, the shelf over people, people over the wall.
    const names = ['cabinet', 'baba', 'frame', 'glass', 'leaf', 'dede', 'lamp', 'sofa', 'shelf', 'camera', 'handle', 'bell', 'arm'] as const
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
    // An album without photos has nothing to show: the two of them only play for a moment.
    tap('shelf', () => { if (!openAlbum(this)) { this.room.snapshot(); this.nudge(4) } })
    tap('camera', () => this.scene.camera?.())
    // The whole door below the glass opens it. Beside the glass it only rattles and shows its handle.
    tap('handle', () => this.tryDoor())
    tap('leaf', () => this.tryDoor())
    tap('frame', () => { this.room.rattle(!!this.outside.length); this.nudge(2) })
    tap('bell', () => { this.pokes = 0; (this.scene.bell ?? (() => this.pokeBell()))() })
    this.pullable('arm', p => this.sofa.grab(p, true))
    this.pullable('sofa', p => this.onSofa(p, false))
    this.g.surface({ down: p => { this.touched(); this.elsewhere(p) } })
  }
  /** The album is open: whatever is behind it waits. */
  reading = false
  /** What shuts the open album. */
  bookmark: Pt = { x: 0, y: 0 }
  photographer: Photographer | null = null
  private dimABit(): void { void this.night.to({ alpha: this.lampOn ? 0 : 0.2 }, { d: 0.25 }) }

  private tryDoor(): void { this.pokes = 0; this.room.rattle(!!this.outside.length); this.scene.handle?.() }
  /** After so many taps in a row that lead nowhere, the hand shows what does, although the child has never been quiet. */
  private nudge(limit: number): void {
    if (++this.pokes < limit || this.doorOpen) return
    if (this.sofa.n === this.needed && this.outside.length) this.room.flash()
    this.g.after(0.6, () => {
      if (this.pokes < limit || this.quiet < 0.5 || !this.step()) return
      this.pokes = 0; this.hushNoses = this.g.clock.now + 2.6
      this.suggest()
    })
  }

  /** Zones for a sliding finger. The sprite itself never moves. */
  private pullable(name: 'arm' | 'sofa', down: (p: Pt) => void): void {
    const z = this.zones[name].sp
    let from: Pt = { x: 0, y: 0 }, over = false, fresh = false
    this.g.drag(z, {
      limit: () => ({ x: z.x, y: z.y }), home: false, lift: 1, quiet: true, front: false,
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
      onEnd: () => { this.touched(); this.sweptAt = -1; this.sofa.drop(); this.sofa.lean = null },
    })
  }
  private sweptAt = -1
  private onSofa(p: Pt, swept: boolean): void {
    const who = this.whoIsAt(p), i = who ? this.cushionOf(who) : this.sofa.cushionAt(p.x)
    const last = this.sweptAt
    if (swept && i === last) return
    this.sweptAt = i
    // A quick finger jumps over cushions between two frames: they have been touched as well.
    if (swept && last >= 0) {
      const dir = i > last ? 1 : -1
      let from = this.sitterOf(last)
      for (let j = last + dir; j !== i; j += dir) {
        const q = this.sitterOf(j)
        if (q && (q === from || q === who)) continue
        from = q
        if (!this.scene.seat?.(j, q, true)) this.playSeat(j, q)
      }
    }
    // Above the back of a long sofa, and nobody in the way: that finger means the door behind it.
    if (!who && !swept && p.y < this.lay.back && inside(p, leafOf(this.lay))) { this.tryDoor(); return }
    if (this.scene.seat?.(i, who, swept)) return
    this.playSeat(i, who, p)
  }
  private sitterOf(i: number): Guest | null { return this.seated.find(p => !p.layer && i >= p.seat && i < p.seat + p.seats) ?? null }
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
    else if (this.dede.where === 'sofa' && i * this.lay.P < this.bed) this.pokeDede()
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
  /**
   * A nose on the glass, and its number, counted on from the cushions that are taken. A quick finger is answered at once by
   * a squeak and a hop, but the noses follow the voice, so that no number is left out. `meet` is called for each nose.
   */
  pokeGlass(meet?: (i: number) => void): void {
    if (!this.outside.length || this.doorOpen) { this.g.sfx('knock', { pitch: 1.2, vol: 0.5 }); return }
    this.g.sfx('squeak', { pitch: 0.7, vol: 0.5 })
    // Whoever comes back to the glass after a while starts to count again.
    if (this.g.clock.now - this.lastNose > 4) this.room.firstNose()
    this.lastNose = this.g.clock.now
    this.noses = Math.min(2, this.noses + 1)
    if (this.counting) this.room.hopShape(this.g.rnd.int(0, this.outside.length - 1))
    else void this.countNoses(meet)
    // Enough noses to count them all, or a sofa that is long enough: what comes next is not behind the glass.
    this.nudge(this.sofa.n === this.needed ? 3 : this.outside.length + 2)
  }
  private async countNoses(meet?: (i: number) => void): Promise<void> {
    const { g, voice } = this
    this.counting = true
    while (this.noses > 0 && this.outside.length && !this.doorOpen) {
      this.noses--
      const i = this.room.nextToPress()
      meet?.(i)
      this.room.press(i)
      // While Tipi explains or the family whispers, noses are only noses; then the count starts again with the first.
      if (this.scene.mute || g.clock.now < this.hushNoses) this.room.firstNose()
      else voice.count(this.taken + cushionsFor(this.outside.slice(0, i + 1)), { each: true })
      await g.wait(0.3)
      while (voice.counting && !this.doorOpen) await g.wait(0.03)
    }
    this.noses = 0; this.counting = false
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
    const top = Math.min(l.back - 20, l.hips - (this.seated.length ? reach : 0)), rides = this.rides
    set('cabinet', l.cabinet.x, l.cabinet.y, l.cabinet.w, l.cabinet.h)
    set('baba', l.baba.x - 62, l.baba.y - 200, 124, 250, this.room.baba.visible)
    const frame = frameOf(l), leaf = leafOf(l)
    set('frame', frame.x, frame.y, frame.w, frame.h)
    set('leaf', leaf.x, leaf.y, leaf.w, leaf.h)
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
