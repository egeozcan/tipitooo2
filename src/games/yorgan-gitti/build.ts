import type { Move, Pt } from '../../kit'
import { Dream, LONGEST } from './dream'
import { L } from './lines'
import { type LumpId } from './lumps'
import { sing } from './moves'
import { TAP, type Grip, type Play } from './play'
import { throughTheCeiling } from './rounds'
import type { Lump } from './shelf'
import { RANK } from './speech'
import type { Floor } from './tower'

/** The pin shows itself after this many quilts whipped here, but not before the child has put so many lumps in or so many seconds have gone by. */
const WHIPS = 10, CHOSEN = 3, LONG = 60
/** So many floors the hand builds before it starts to whip. */
const FLOORS = 4
/** For so long after the pin has opened a pull only makes the mattress flap: it may be nothing but habit. */
const HABIT = 1.8
/** So long after a whip a flick on the pin only rattles it. */
const SWING = 1.3
/** Seconds without a touch until the hand comes: usually, and before a child has put anybody in. */
const PATIENCE = 5.5, EAGER = 2.5
/** Seconds that a dream is left to the child, once it has been shown to the end. */
const PUZZLE = 13

/** The open round: lumps dive under her, quilts are whipped away, until somebody pulls out the mattress. */
export class Building {
  readonly dream: Dream
  /** Lumps by their latest dive, latest last: the mattress bounces them in again in this order. */
  private order: LumpId[] = []
  /** The tallest tower of this session, bottom first. */
  best: LumpId[] = []
  private bestByHand = false
  private whips = 0
  private jolts = 0
  private jolting = false
  private pinLines = 0
  private pinOpened = -99
  /** The loose corner has been touched since. */
  private tugged = false
  /** Whose turn it is: every second hint is about the pin, once it is out. */
  private pinTurn = false
  private phase: 'up' | 'down' = 'up'
  /** Has made a dream come true, today or on another day. */
  private expert: boolean
  /** Nobody has discovered yet what the bare mattress does. */
  private showJolt = false
  private waiting: { lump: Lump; jolted: boolean }[] = []
  private stopTune: (() => void) | null = null
  /** Until then the tower plays its tune, or is about to. */
  private tuneEnd = -1
  /** So many lumps the child has sent in. */
  private own = 0
  private began: number
  private lastDive = -9
  private over = false
  private resolve!: (dir: number) => void
  /** Resolves with the direction in which the mattress was pulled away. */
  readonly end = new Promise<number>(res => { this.resolve = res })

  constructor(private p: Play, private first: boolean) {
    const { g } = p
    this.began = g.clock.now
    this.dream = new Dream(p)
    this.expert = g.load('dream', 0) > 0
    this.dream.onTrue = () => {
      this.phase = p.tower.floors.length >= FLOORS ? 'down' : 'up'
      this.rest = this.expert = true
      g.save('dream', Math.max(g.load('dream', 0), this.dream.wanted.length))
      g.after(5.5, () => this.nextDream())
    }
    p.pick = at => this.pick(at)
    p.onShelf = l => this.grab(l)
    p.onHer = () => { p.tower.her.scratch(); this.tune(0.15) }
    p.onWhip = f => this.whipped(f)
    p.onBare = () => this.bare()
    p.onSnap = () => this.jolt()
    p.hint = () => this.hint()
    // The wall on one side belongs to the dream, so all heads look out on the other.
    if (!first) p.tower.sideOf = () => (p.lay.portrait ? -1 : 1)
    g.tick(() => this.tick())
  }
  /** Everything here stands still: the finale has begun. */
  private close(): void {
    const { p } = this
    this.over = true
    this.stopTune?.()
    p.shelf.act([])
    p.pick = () => null
    p.onWhip = p.onBare = p.onSnap = () => {}
  }

  start(): void {
    const { p } = this, { g } = p
    if (this.first) {
      p.speech.task(L.tipi.build)
      g.after(0.5, () => { this.send(p.shelf.get('trombone')) })
    } else {
      const longest = g.load('dream', 0)
      this.dream.begin(Math.max(1, Math.min(LONGEST, longest - 1)))
      p.speech.task(L.tipi.dream)
    }
  }

  // ------------------------------------------------------------------ touch

  private pick(at: Pt): Grip | null {
    const { p } = this
    if (this.over) return null
    if (p.bed.onPin(at)) return this.pinOrQuilt(at)
    if (this.dream.covers(at) && !p.tower.headAt(at)) { this.dream.replay(); return {} }
    if (p.bed.pin === 'open' && !p.tower.floors.length && p.bed.covers(at) && p.g.clock.now - this.pinOpened > HABIT) return this.corner(false)
    return null
  }
  /** The lowest quilt and whoever looks out of it reach into the pin's corner. There a flick is meant for them and a tap for the pin. */
  private pinOrQuilt(at: Pt): Grip {
    const { p } = this, floor = p.tower.floorAt(at), pin = () => (p.bed.pin === 'shut' ? this.openPin() : this.corner(true))
    // Right after a whip the next flick is often on its way already, though the last quilt has gone.
    if (!floor && p.sinceWhip > SWING) return pin()
    const quilt = floor && p.pinch(floor, at), head = p.tower.headAt(at)
    return {
      move: quilt?.move,
      up: t => {
        if (quilt && (head || t.d >= TAP)) return quilt.up?.(t)
        if (t.d >= TAP) return p.bed.rattle()
        p.tower.held = null
        pin().up?.(t)
      },
    }
  }
  private openPin(): Grip {
    const { p } = this
    p.bed.open()
    this.pinOpened = p.g.clock.now
    this.pinTurn = true
    this.tugged = false
    p.speech.task(L.tipi.mattress)
    return {}
  }
  /** The loose mattress: tapped it flaps, pulled it goes. */
  private corner(atCorner: boolean): Grip {
    const { p } = this
    this.tugged = true
    return {
      move: t => {
        if (this.over) return
        p.bed.held = Math.sign(t.dx) * (1 - Math.exp(-Math.abs(t.dx) / 160))
        if (Math.abs(t.dx) >= 60 && p.g.clock.now - this.pinOpened > HABIT) { this.close(); this.resolve(Math.sign(t.dx)) }
      },
      up: () => { if (this.over) return; if (atCorner) p.bed.flutter(); else { p.bed.twang(); p.tower.herBody.v = 260 } },
    }
  }
  /** A lump on the shelf: tapped, flicked or brought to the tower, in it goes. */
  private grab(l: Lump): Grip {
    const { p } = this, { g } = p, s = l.sprite
    if (l.where !== 'shelf' || this.over) return {}
    let carried = false
    void s.pop(1.15)
    g.sfx('grab', { vol: 0.7 })
    return {
      move: t => {
        if (l.where !== 'shelf' || (!carried && t.d < 14)) return
        if (!carried) { carried = true; s.held = true; s.toFront(); p.shelf.look(l, 'wow') }
        s.at(t.p.x, t.p.y + 50); s.rot = Math.max(-16, Math.min(16, (t.p.x - t.start.x) * 0.03))
      },
      up: t => {
        s.held = false
        if (l.where !== 'shelf') return
        if (!carried || t.speed > 420 || this.near(t.p)) { this.own++; this.send(l); return }
        const home = p.shelf.spot(l.id)
        p.shelf.look(l, 'smile')
        g.sfx('swish', { vol: 0.5 })
        void s.leap(home.x, home.y, { d: 0.35, height: 60 }).then(() => { if (l.where === 'shelf' && !s.held) p.shelf.settle(l) })
      },
    }
  }
  /** Within 150 of tower or mattress is near enough, unless that is still the shelf. */
  private near(q: Pt): boolean {
    const { bed } = this.p.lay, top = this.p.tower.tummy().y
    return !this.p.shelf.covers(q) && Math.hypot(Math.max(bed.left - q.x, 0, q.x - bed.right), Math.max(top - q.y, 0, q.y - bed.bottom)) < 150
  }

  // ------------------------------------------------------------------ in and out

  /** A lump goes under, right away or, while she is in mid-air, as soon as she has landed. */
  private send(l: Lump, jolted = false): void {
    if (this.over || l.where !== 'shelf' || this.dive(l, jolted)) return
    l.where = 'queued'
    this.waiting.push({ lump: l, jolted })
    void l.sprite.hop(30); this.p.shelf.look(l, 'joy')
  }
  /** False if it can't go now. */
  private dive(l: Lump, jolted: boolean): boolean {
    const { p } = this, { g } = p, parcel = p.tower.flying || g.clock.now - this.lastDive < 0.1 ? null : p.pamuk.give()
    if (!parcel) return false
    this.lastDive = g.clock.now
    this.stopTune?.()
    if (p.bed.pin === 'open') p.bed.shut()
    const under = () => ({ x: p.lay.cx, y: p.lay.bed.top - 14 }), s = parcel.sprite
    g.sfx('whoosh', { vol: 0.5, pitch: 1.2 })
    s.toFront()
    void s.to({ rot: -200, sx: 1.7, sy: 1.5 }, { d: 0.42, ease: 'in' })
    void s.leap(under().x, under().y, { d: 0.42, height: 130 }).then(() => s.remove())
    void p.shelf.dive(l, under).then(() => {
      if (this.over) { p.shelf.settle(l); return }
      const f = p.tuck(parcel.pattern, l.id, true, 20, undefined, jolted), n = p.tower.floors.length
      g.tone({ from: 230 - n * 14, to: 60, dur: 0.2, vol: 0.28 }); g.noise({ type: 'lowpass', from: 800, to: 260, dur: 0.25, vol: 0.24 })
      for (const side of [-1, 1]) g.burst(p.lay.cx + side * p.lay.quiltW * 0.5, p.lay.bed.top - 20, { n: 6, colors: ['#FFF9EE', '#F0E4F2'], shape: 'dot', power: 260, angle: side < 0 ? 200 : -20, spread: 70, size: 20, gravity: 100, life: 0.7 })
      sing(g, l.id, { full: true, vol: 0.5 })
      p.bed.thump(5)
      this.added(f)
    })
    return true
  }
  private added(f: Floor): void {
    const { p } = this, { floors } = p.tower
    this.order = [...this.order.filter(x => x !== f.lump), f.lump]
    this.showJolt = false
    if (floors.length >= FLOORS) this.phase = 'down'
    if (floors.length === 6) throughTheCeiling(p)
    this.remember()
    // The tune comes once nobody has dived in for a moment.
    this.tune(0.6)
  }
  /** Saved at once: the tallest tower of the session, the newest if there are several. One built by hand beats a bounced one. */
  private remember(): void {
    const { floors } = this.p.tower, n = floors.length, byHand = floors.filter(f => f.jolted).length * 2 < n
    if (n < this.best.length || (n === this.best.length && this.bestByHand && !byHand)) return
    this.best = floors.map(f => f.lump); this.bestByHand = byHand
    this.p.g.save('tower', this.best)
  }
  private nextDream(): void {
    if (this.over || !this.dream.waking) return
    this.dream.begin(Math.min(LONGEST, this.dream.wanted.length + 1))
    this.p.speech.say(RANK.tipi, L.tipi.dream, { every: 20 })
  }
  private whipped(f: Floor): void {
    const { p } = this, { g } = p
    this.whips++
    this.stopTune?.()
    if (f.lump === 'couple' && g.rnd.chance(0.5)) p.speech.say(RANK.tipi, L.tipi.peace, { every: 40 })
    else if (g.rnd.chance(0.3)) g.after(0.75, () => p.speech.say(RANK.lump, g.rnd.pick([L.yassi.relief, L.yassi.flat]), { every: 16 }))
  }
  private bare(): void {
    const { p } = this
    this.phase = 'up'; this.rest = false
    if (p.stork) p.storkLeaves()
    if (p.bed.pin === 'hidden' && this.whips >= WHIPS && (this.own >= CHOSEN || p.g.clock.now - this.began > LONG)) { void this.showPin(); return }
    if (p.bed.pin === 'shut') this.pinTurn = !this.pinTurn
    this.showJolt = !this.jolts
  }
  /** It shows itself and hangs still. Only whoever then does nothing for a while sees the hand open it. */
  private async showPin(): Promise<void> {
    const { p } = this
    this.pinTurn = true
    p.g.after(0.25, () => p.shelf.gape(p.lay.portrait ? 0.4 : 1))
    this.pinLine(true)
    await p.bed.reveal()
  }
  private pinLine(first = false): void {
    if (!first && (this.pinLines >= 4 || this.p.speech.since(L.tipi.pin) < 25)) return
    this.pinLines++
    this.p.speech.task(L.tipi.pin)
  }
  /** The mattress snapped back: three lumps bounce in, then four, five, and from then on all six. */
  private jolt(): void {
    const { p } = this, { g } = p
    if (this.over || this.jolting || p.bed.pin === 'open') return
    this.jolting = true
    this.jolts++
    const n = Math.min(6, 2 + this.jolts), never = g.rnd.shuffle(p.shelf.here.map(l => l.id).filter(x => !this.order.includes(x)))
    const list = [...never, ...this.order].slice(-n)
    list.forEach((id, i) => g.after(0.08 + i * 0.13, () => {
      this.send(p.shelf.get(id), true)
      if (i === list.length - 1) this.jolting = false
    }))
    if (p.bed.pin === 'shut' && this.jolts % 3 === 0) this.pinLine()
    else g.after(0.4, () => p.speech.say(RANK.lump, L.yassi.joined, { every: 12 }))
  }
  /** The tower plays what is in it, in the order in which they dived in: top to bottom. */
  private tune(wait: number): void {
    const { g, tower } = this.p, line = [...tower.floors].reverse()
    this.stopTune?.()
    if (line.length < 2) return
    this.tuneEnd = g.clock.now + wait + line.length * 0.28 + 0.2
    const stops = line.map((f, i) => g.after(wait + i * 0.28, () => {
      sing(g, f.lump, { full: true, vol: 0.45 })
      f.show = 1; f.body.vs -= 3
      void g.tween(f, { show: 0 }, { d: 0.4, ease: 'out' })
    }))
    this.stopTune = () => { for (const s of stops) s(); this.stopTune = null; this.tuneEnd = -1 }
  }

  // ------------------------------------------------------------------ time and help

  /** After a dream has come true the hand builds and whips freely until the bed is bare. */
  private rest = false
  private hinted = false
  private tick(): void {
    const { p } = this
    if (this.over) return
    const next = this.waiting[0]
    if (next && this.dive(next.lump, next.jolted)) this.waiting.shift()
    // Every second time the child has been idle for a while, the hint is about the pin.
    if (p.idle < 1) this.hinted = false
    else if (p.idle > p.g.hintAfter + 5 && !this.hinted) { this.hinted = true; p.idle = 1; if (p.bed.pin === 'shut') this.pinTurn = !this.pinTurn }
    if (this.pinTurn && p.bed.pin === 'shut' && !p.tower.floors.length && p.idle > 3) this.pinLine()
    this.guide()
  }
  /** The hand is about the dream now, not about the pin or playing freely. */
  private get dreaming(): boolean { return !this.dream.waking && !this.rest && !this.pinTurn && this.p.bed.pin !== 'open' }
  /** The hand is about the pin now. */
  private get atPin(): boolean { return this.pinTurn && !this.p.tower.floors.length && this.p.bed.pin === 'shut' }
  /** Two tries have just gone wrong: for the moment the hand is about how to whip. */
  private get teaching(): boolean { return this.p.g.clock.now < this.p.teach && this.p.tower.floors.length > 0 }
  /** Hand, lumps and Tipi all help with the same thing. */
  private guide(): void {
    const { p, dream, dreaming } = this, { g } = p
    void g.instruct(this.words(), { silent: true })
    // Whoever has solved a dream before only gets a hint at first: the missing lumps show their moves, and the hand comes much later.
    const expert = dreaming && this.expert
    p.shelf.act(expert && dream.shown > 0 && p.idle > 5 ? dream.missing : [])
    if (p.bed.pin === 'open') g.hintAfter = this.tugged ? 3 : 0.4
    else if (expert) g.hintAfter = dream.shown > PUZZLE ? PUZZLE : Infinity
    else if (dreaming) g.hintAfter = dream.shown > 1.5 ? PATIENCE : Infinity
    else g.hintAfter = this.first && !this.own ? EAGER : PATIENCE
  }
  /** What Tipi says when he is tapped: it has to fit what the hand shows. */
  private words(): string {
    const { p } = this
    if (p.bed.pin === 'open') return L.tipi.mattress
    if (this.teaching) return L.tipi.pull
    if (this.atPin) return L.tipi.pin
    if (this.dreaming) return L.tipi.dream
    return this.phase === 'down' && p.tower.floors.length ? L.tipi.pull : L.tipi.build
  }
  private hint(): Move | null {
    const { p } = this, { tower, bed, shelf } = p, l = p.lay, { floors } = tower, { now } = p.g.clock
    if (this.over || p.tower.flying || this.waiting.length || this.jolting || now < this.tuneEnd || shelf.lumps.some(x => x.where === 'flying')) return null
    const bring = (id: LumpId): Move => { const s = shelf.spot(id); return { drag: [{ x: s.x, y: s.y - 44 }, { x: l.cx, y: l.bed.top - 30 }] } }
    if (bed.pin === 'open') return now - this.pinOpened > HABIT ? { drag: [bed.corner, { x: bed.corner.x + (l.portrait ? 160 : 180), y: bed.corner.y - 6 }] } : null
    if (this.teaching) return p.showWhip(floors[0])
    if (this.atPin) return { tap: { x: l.pinZone.x, y: l.pinZone.y } }
    if (this.dreaming) {
      const next = this.dream.next()
      if (next) return 'whip' in next ? p.showWhip(next.whip) ?? p.showWhip(floors[0]) : bring(next.bring)
      if (tower.rest < 3) return null
    }
    if (this.showJolt && !floors.length) return { drag: [{ x: l.bed.left + 150, y: (l.bed.top + l.bed.bottom) / 2 }, { x: l.bed.left + 370, y: (l.bed.top + l.bed.bottom) / 2 }] }
    const free = shelf.here
    if (this.phase === 'up' && free.length) return bring((free.find(x => !this.order.includes(x.id)) ?? free[0]).id)
    return floors.length ? p.showWhip(floors[0]) : null
  }
}
