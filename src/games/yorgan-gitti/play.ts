import { C, type Game, type Move, type Pt, type Sprite } from '../../kit'
import { Apprentice } from './apprentice'
import { Beat } from './beat'
import { layoutFor, type Layout } from './layout'
import { L } from './lines'
import type { LumpId } from './lumps'
import { Mattress } from './mattress'
import { HITS, sing } from './moves'
import { cottonArt, jellyArt, storkArt } from './props'
import { PATTERNS, type Pattern } from './quilt'
import { Room } from './room'
import { Shelf, type Lump } from './shelf'
import { RANK, Speech } from './speech'
import { scraps, Tower, type Floor } from './tower'
import { P } from './palette'

/** What one finger is doing. */
export interface Grip { move?: (t: Touch) => void; up?: (t: Touch) => void }
export interface Touch { p: Pt; start: Pt; /** Sideways and total travel. */ dx: number; d: number; /** Over the last 50 ms, in units per second. */ speed: number }

const FIRE = 30
/** Height of the jelly with its cherry. */
const JELLY = 88
/** A finger that has moved less than this has only tapped. */
export const TAP = 15
/** A flick has to be this fast at first; every flick that was too gentle makes it easier. */
const FAST = 420, EASIER = 80, SLOWEST = 180

/** Everything in the shop, and the one thing the child does here: whipping quilts away. */
export class Play {
  readonly speech: Speech
  readonly beat: Beat
  readonly room: Room
  readonly bed: Mattress
  readonly tower: Tower
  readonly pamuk: Apprentice
  readonly shelf: Shelf
  /** Behind Pamuk and the lumps: where she stands once she is up. */
  readonly floor: Sprite
  /** Things in flight, in front of everybody. */
  readonly air: Sprite
  /** What stands on her tummy. */
  jelly: Sprite | null = null
  stork: Sprite | null = null
  /** A stage of the game adds its own touchable things here; asked before anything else. */
  pick: (p: Pt) => Grip | null = () => null
  onWhip: (f: Floor) => void = () => {}
  /** She has landed on the bare mattress. */
  onBare: () => void = () => {}
  onShelf: (l: Lump) => Grip = l => { this.shelf.poke(l); return {} }
  onHer: () => void = () => this.tower.her.scratch()
  /** The bare mattress was pulled and snapped back. */
  onSnap: () => void = () => {}
  /** What the ghost hand would do now. */
  hint: () => Move | null = () => null
  /** Seconds since the last touch. */
  idle = 0
  /** Quilts whipped so far without letting her land. */
  streak = 0
  /** Two tries have just gone wrong: until this moment the hand should show how to whip, whatever else there is to do. */
  teach = -1

  private fast = FAST
  private gentle = 0
  private tapped: Floor | null = null
  private taps = 0
  private lastWhip = -9
  /** Who may take a quilt away: the child, nobody while the tower is being stuffed, and in the end only the story. */
  private rule: 'child' | 'nobody' | 'story' = 'child'
  /** Quilts flicked while nobody was allowed to, and which way. */
  private later = new Map<Floor, number>()
  private grip: Grip | null = null
  private strain: { set: (s: { pitch?: number; vol?: number }) => void; stop: () => void } | null = null
  private layout: Layout

  constructor(readonly g: Game) {
    this.layout = layoutFor(g.portrait, g.view)
    const lay = () => this.layout, plain = () => g.add('')
    this.beat = new Beat(g)
    this.speech = new Speech(g)
    this.room = new Room(g, lay)
    this.bed = new Mattress(g, lay, plain())
    this.tower = new Tower(g, lay, this.beat, plain())
    this.floor = plain()
    this.pamuk = new Apprentice(g, lay, plain())
    this.shelf = new Shelf(g, lay, this.beat, plain())
    this.air = plain()
    g.onLayout(() => {
      this.layout = layoutFor(g.portrait, g.view)
      this.room.relayout(); this.bed.relayout(); this.tower.relayout(); this.pamuk.relayout(); this.shelf.relayout()
    })
    // A resting tower hums: everybody in it softly marks their own shoves.
    this.beat.on(b => {
      const { floors, rest, still } = this.tower
      if (rest > 0.4 && !still && !g.isTalking) for (const f of floors) if (HITS[f.lump].includes(b)) sing(g, f.lump, { vol: 0.17 / Math.sqrt(floors.length) })
    })
    this.tower.onLand = (n, fall, y) => this.puff(n, fall, y)
    g.tick(dt => { this.idle += dt; this.carry(dt) })
    this.listen()
  }
  get lay(): Layout { return this.layout }
  get bare(): boolean { return !this.tower.floors.length }

  // ------------------------------------------------------------------ touch

  private listen(): void {
    const { g } = this
    let start: Pt = { x: 0, y: 0 }, trail: { x: number; y: number; t: number }[] = []
    const touch = (p: Pt): Touch => {
      const now = g.clock.now, i = Math.max(0, trail.findLastIndex(s => now - s.t >= 0.05)), old = trail[i]
      // A finger that has been resting only starts to move just before its next sample.
      const since = Math.max(old.t, (trail[i + 1]?.t ?? now) - 0.034)
      return { p, start, dx: p.x - start.x, d: Math.hypot(p.x - start.x, p.y - start.y), speed: Math.hypot(p.x - old.x, p.y - old.y) / Math.max(0.016, now - since) }
    }
    g.surface({
      down: p => {
        start = p; trail = [{ ...p, t: g.clock.now }]
        this.idle = 0
        this.beat.touched()
        this.grip = this.find(p)
      },
      move: p => { this.idle = 0; this.grip?.move?.(touch(p)); trail.push({ ...p, t: g.clock.now }); if (trail.length > 40) trail.shift() },
      up: p => { const grip = this.grip; this.grip = null; grip?.up?.(touch(p)); this.release() },
    })
  }
  /** Which thing lies under the finger, judged by where it is drawn at this moment. */
  private find(p: Pt): Grip {
    const own = this.pick(p)
    if (own) return own
    const { tower, bed } = this
    // Heads that look out of a quilt reach into other things' places: whoever is nearer gets the touch.
    const head = tower.headAt(p), nearer = (q: Pt) => !head || Math.hypot(q.x - p.x, q.y - p.y) < Math.hypot(head.at.x - p.x, head.at.y - p.y)
    if (this.pamuk.covers(p) && nearer({ x: this.pamuk.body.x, y: p.y })) { this.pamuk.poke(); this.speech.say(RANK.lump, L.pamuk.mine, { every: 5 }); return {} }
    const near = this.shelf.nearest(p), spot = near && this.shelf.spot(near.id)
    if (this.shelf.covers(p) && (spot ? nearer({ x: spot.x, y: spot.y - 48 }) : !head)) return near ? this.onShelf(near) : (this.g.sfx('knock', { vol: 0.5 }), {})
    const top = tower.tummy(), guest = this.stork ?? this.jelly
    if (guest && Math.abs(p.x - top.x) < 72 && p.y < top.y + 6 && p.y > top.y - 122) return this.greet()
    const f = tower.floorAt(p)
    if (this.rule === 'story' && (f || tower.onHer(p))) { this.squish(f); return {} }
    if (f) return this.pinch(f, p)
    if (this.bare && !tower.flying && (bed.covers(p) || (tower.onHer(p) && !bed.gone))) return this.stretch(p)
    if (tower.onHer(p)) return this.nudge()
    if (bed.covers(p) && tower.floors[0]) return this.pinch(tower.floors[0], p)
    this.room.poke(p)
    return {}
  }
  /** A finger on a quilt: a flick whips it out, anything gentler only bends the tower. */
  pinch(f: Floor, from: Pt): Grip {
    const side = from.x < f.body.at.x ? -1 : 1
    let gone = false
    const fire = (t: Touch) => { gone = this.whip(f, Math.abs(t.dx) < TAP ? side : Math.sign(t.dx)) }
    this.g.sfx('rustle', { vol: 0.35 })
    f.body.vs += 1.5
    return {
      move: t => {
        if (gone || !this.tower.floors.includes(f)) return
        if (t.d >= FIRE && t.speed >= this.fast) return fire(t)
        this.tower.held = { floor: f, pull: Math.sign(t.dx) * this.layout.lean * (1 - Math.exp(-Math.abs(t.dx) / 200)) }
        this.creak(Math.abs(t.dx))
        if (Math.abs(t.dx) > 70) this.mumble()
      },
      up: t => {
        this.tower.held = null
        if (gone || !this.tower.floors.includes(f)) return
        if (t.d < TAP) return this.tapQuilt(f, side)
        if (t.speed >= this.fast) return fire(t)
        this.boyng(f)
        this.fast = Math.max(SLOWEST, this.fast - EASIER)
        if (++this.gentle >= 3) { this.gentle = 0; this.g.after(0.12, () => { this.whip(f, Math.sign(t.dx) || side) }) } else this.missed()
      },
    }
  }
  /** The bare mattress, or she herself when she lies on it. */
  private stretch(from: Pt): Grip {
    const { bed, tower } = this, onHer = tower.onHer(from)
    let pulled = false
    return {
      move: t => {
        if (!pulled && t.d < TAP) return
        pulled = true
        bed.held = Math.sign(t.dx) * (1 - Math.exp(-Math.abs(t.dx) / 160)); tower.herPull = bed.held * 46
        this.creak(Math.abs(t.dx))
      },
      up: () => {
        tower.herPull = 0
        if (pulled) { bed.snap(); tower.herBody.v = 420; tower.her.jolt(420); this.onSnap(); return }
        if (onHer) return this.onHer()
        bed.twang(); tower.herBody.v = Math.max(tower.herBody.v, 260); tower.her.jolt(260)
      },
    }
  }
  /** She slides under the finger and springs back. */
  private nudge(): Grip {
    let slid = false
    return {
      move: t => {
        if (t.d < TAP && !slid) return
        slid = true
        this.tower.herPull = Math.sign(t.dx) * this.layout.lean * (1 - Math.exp(-Math.abs(t.dx) / 200))
        this.creak(Math.abs(t.dx))
        if (Math.abs(t.dx) > 60) this.mumble()
      },
      up: () => {
        this.tower.herPull = 0
        if (slid) this.g.sfx('boing', { pitch: 1.2, vol: 0.7 }); else this.onHer()
      },
    }
  }
  private greet(): Grip {
    if (this.stork) this.clatter(); else this.wobbleJelly(1.4)
    return {}
  }
  /** Cloth under strain, higher the further it is pulled. */
  private creak(pull: number): void {
    this.strain ??= this.g.steady({ wave: 'triangle', pitch: 120, vol: 0 })
    this.strain.set({ pitch: 110 + pull * 0.8, vol: Math.min(0.07, pull * 0.0006) })
  }
  private release(): void { this.strain?.stop(); this.strain = null; this.tower.held = null; this.bed.held = null; this.tower.herPull = 0 }
  private mumble(): void { if (this.speech.since(L.nuriye.stop) > 8) this.speech.say(RANK.sleep, L.nuriye.slow, { every: 9 }) }

  // ------------------------------------------------------------------ whipping

  private tapQuilt(f: Floor, side: number): void {
    this.taps = this.tapped === f ? this.taps + 1 : 1
    this.tapped = f
    if (this.taps >= 4) { this.whip(f, side); return }
    this.tower.poke(f)
    this.g.sfx('squish', { pitch: 0.9 + this.taps * 0.15, vol: 0.6 })
    this.wobbleJelly(0.8)
    this.missed()
  }
  /** Two tries that didn't work, and Tipi steps in. */
  private missed(): void {
    if (++this.tries % 2) return
    this.speech.say(RANK.tipi, L.tipi.fast, { every: 12 })
    this.teach = this.g.clock.now + 7
    // The hand only helps those who have stopped to look.
    this.g.after(0.8, () => { if (this.idle > 0.6 && this.tries) void this.g.showHint() })
  }
  private tries = 0
  private boyng(f: Floor): void {
    this.g.sfx('boing', { pitch: 0.75 + this.tower.floors.indexOf(f) * 0.06 })
    this.tower.her.jolt(300)
    this.wobbleJelly(1)
  }
  get sinceWhip(): number { return this.g.clock.now - this.lastWhip }
  /** Hop! False if the last whip was only a blink ago. */
  whip(f: Floor, dir: number): boolean {
    const now = this.g.clock.now, since = now - this.lastWhip
    if (!this.tower.floors.includes(f)) return false
    if (this.rule !== 'child') {
      if (this.rule === 'nobody') this.later.set(f, dir)
      this.tower.held = null
      this.squish(f)
      return true
    }
    if (since < 0.15) return false
    this.lastWhip = now
    this.launch(f, dir, since < 0.7)
    return true
  }
  /** A quilt that can't go right now answers all the same. */
  private squish(f: Floor | null): void {
    if (f) f.body.vs += 7
    this.g.sfx('squish', { pitch: 1.2, vol: 0.5 })
  }
  /** Nothing leaves the tower while it is being stuffed, or it would never be as tall as it should; flicks are kept for `stuffed`. */
  stuffing(): void { this.rule = 'nobody' }
  stuffed(): void {
    this.rule = 'child'
    let wait = 0.45
    for (const [f, dir] of this.later) { this.g.after(wait, () => { this.whip(f, dir) }); wait += 0.17 }
    this.later.clear()
  }
  /** The finale: from now on only `launch` takes quilts away. */
  close(): void { this.rule = 'story'; this.release() }
  /** `float`: what is above stays up there for a while. */
  launch(f: Floor, dir: number, float: boolean): void {
    const { g, tower } = this, at = tower.middle(f), rot = f.body.at.rot
    this.streak = float ? this.streak + 1 : 1
    this.gentle = this.taps = this.tries = 0; this.tapped = null; this.teach = -1
    const layers = tower.whip(f, float)
    tower.her.jolt(float ? 160 : 90)
    // Fışşt: satin, rising with the height of the tower.
    g.noise({ from: 1400, to: 6200, dur: 0.24, vol: 0.3, q: 1.1, attack: 0.02 })
    g.tone({ from: 420 - layers * 26, to: 1250 - layers * 60, dur: 0.16, vol: 0.09, wave: 'triangle' })
    this.flyOff(f, at, rot, dir)
    void this.shelf.fly(f.lump, at, -dir, { delay: float ? 0.02 : 0.1 })
    g.after(0.14, () => sing(g, f.lump, { full: true, vol: 0.5 }))
    this.wobbleJelly(1.6)
    if (float && this.streak >= 2) this.speech.say(RANK.tipi, L.tipi.midair, { every: 14 })
    if (this.streak === 6) this.starryHang()
    this.onWhip(f)
  }
  /** The quilt shoots away; whichever way it goes, it ends up as a parcel on Pamuk's head. */
  private flyOff(f: Floor, at: Pt, rot: number, dir: number): void {
    const { g } = this, s = f.row.moveTo(this.air), v = g.view, l = this.layout
    for (const h of [...f.heads, f.eyes]) h.remove()
    s.at(at.x, at.y + 40); s.rot = rot
    f.quilt.sx = 1.2; f.quilt.sy = 0.72
    g.burst(at.x - dir * l.quiltW * 0.4, at.y, { n: 12, colors: scraps(f.pattern), shape: ['paper', 'dot'], angle: dir > 0 ? 180 : 0, spread: 50, power: 520, gravity: 260, life: 0.55 })
    const land = () => {
      s.remove()
      g.sfx({ sun: 'pop', tulip: 'creak', fish: 'rustle', star: 'squish' }[f.pattern.motif], { pitch: 1, vol: 0.7 })
    }
    if (dir > 0) {
      const p = this.pamuk.body, top = p.y - (l.portrait ? 200 : 240)
      void f.quilt.to({ sx: 0.4, sy: 0.4 }, { d: 0.2, ease: 'in' })
      void s.to({ rot: 14, y: top }, { d: 0.2, ease: 'in' })
      void s.to({ x: p.x }, { d: 0.2, ease: 'linear' }).then(() => { s.remove(); void this.pamuk.catch(f.pattern, { x: p.x + 30, y: top - 30 }, 0.2).then(land) })
    } else {
      const far = v.x - 300
      void s.to({ x: far, rot: rot - 10 }, { d: Math.abs(far - at.x) / 2600, ease: 'linear' }).then(() => {
        s.visible = false
        void this.pamuk.catch(f.pattern, { x: v.x + v.w * 0.3, y: v.y - 160 }, 0.55).then(land)
      })
    }
  }
  /** PUF: deeper and thicker the more there is above. */
  puff(n: number, fall: number, y: number): void {
    const { g } = this, big = Math.min(1.6, 0.6 + n * 0.13 + fall / 900), l = this.layout
    g.tone({ from: 190 - n * 14, to: 46, dur: 0.26, vol: 0.34 }); g.noise({ type: 'lowpass', from: 900, to: 240, dur: 0.4 * big, vol: 0.28, attack: 0.02 })
    g.sfx('boing', { pitch: 1.05 - n * 0.08, vol: 0.5 })
    this.bed.thump(3 + n * 1.3)
    for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
      // Two fat tufts low down and two smaller ones that shoot off further up.
      const [ox, oy, k] = [[34, -4, 1.25], [74, 12, 0.95], [92, -44, 0.7], [140, -14, 0.5]][i], d = 0.4 + i * 0.07
      const c = g.add(cottonArt(34, i + side), { parent: this.air, x: l.cx + side * (l.quiltW / 2 - 34), y: y - 14, scale: 0.4 })
      void c.to({ x: c.x + side * ox * big, y: c.y + oy * big, scale: big * k, rot: side * 60 }, { d, ease: 'out' })
      void c.to({ alpha: 0 }, { d: d * 0.5, delay: d * 0.6, ease: 'in' }).then(() => c.remove())
    }
    g.burst(l.cx, y, { n: 6 + n * 2, colors: [P.cotton, '#F0E4F2'], shape: 'dot', power: 240 + n * 40, angle: -90, spread: 170, gravity: 120, size: 16, life: 0.9 })
    this.wobbleJelly(1.5)
    this.streak = 0
    if (this.bare) this.onBare()
  }
  /** Secret: all six whipped away before she comes down. */
  private starryHang(): void {
    const { x, y } = this.tower.tummy()
    this.g.sfx('magic')
    for (const s of [-1, 1]) this.g.burst(x + s * 150, y + 40, { n: 14, shape: 'star', colors: [P.gold, C.lemon, P.cotton], power: 260, gravity: -60, life: 1.4, size: 22 })
  }

  // ------------------------------------------------------------------ what stands on her

  giveJelly(): void {
    this.jelly = this.g.add(jellyArt(), { parent: this.tower.group })
    this.jelly.data = { w: 0, v: 0 }
  }
  private wobbleJelly(k: number): void {
    if (!this.jelly) return
    this.jelly.data.v += 9 * k * (this.jelly.data.w > 0 ? -1 : 1)
    this.g.sfx('squish', { pitch: 1.7, vol: 0.35 })
  }
  seatStork(): void { this.stork ??= this.g.add(storkArt(), { parent: this.tower.group }) }
  /** Leylek laklak: head thrown back, beak clattering. */
  clatter(): void {
    const s = this.stork
    if (!s || s.data.loud) return
    s.data.loud = true
    s.draw(storkArt(true))
    this.g.sfx('laklak')
    for (let i = 0; i < 7; i++) this.g.note('wood', 72 + (i % 2) * 3, { vol: 0.35, delay: i * 0.09 })
    void s.wobble(5)
    this.g.after(0.95, () => { s.data.loud = false; if (!s.removed) s.draw(storkArt()) })
  }
  /** It has had enough and leaves through the hole. */
  storkLeaves(): void {
    const s = this.stork
    if (!s) return
    this.stork = null
    const at = s.center()
    s.moveTo(this.air); s.at(at.x, at.y)
    this.g.sfx('laklak'); this.g.sfx('whoosh', { vol: 0.5 })
    this.g.burst(at.x, at.y - 40, { n: 8, colors: ['#fff', '#E6E9F2', C.ink], shape: 'leaf', power: 220, gravity: 160, life: 1.3 })
    void s.to({ x: at.x + 60, y: this.g.view.y - 220, rot: 16 }, { d: 1, ease: 'inBack' }).then(() => s.remove())
  }
  private carry(dt: number): void {
    const top = this.tower.tummy()
    if (this.jelly) {
      const d = this.jelly.data
      d.v += (-d.w * 260 - d.v * 5) * dt; d.w += d.v * dt
      this.jelly.at(top.x, top.y + 2); this.jelly.rot = top.rot
      // As long as the ceiling is whole, it is squashed flat against it rather than passing through.
      const free = this.room.broken ? 1 : Math.max(0.3, Math.min(1, (top.y - this.layout.ceiling - 6) / (JELLY * (1 + Math.max(0, d.w) * 0.35))))
      this.jelly.sy = free; this.jelly.sx = 1 + (1 - free) * 0.45
      if (free < 0.72 && !d.flat) this.g.sfx('squeak', { pitch: 1.5, vol: 0.5 })
      d.flat = free < (d.flat ? 0.85 : 0.72)
      this.jelly.$('.jelly')?.setAttribute('transform', `skewX(${(d.w * 34).toFixed(1)}) scale(${(1 - Math.abs(d.w) * 0.2).toFixed(3)} ${(1 + d.w * 0.35).toFixed(3)})`)
    }
    if (this.stork) { this.stork.at(top.x, top.y + 16); this.stork.rot = top.rot; this.stork.scale = 0.86 * this.layout.her }
  }

  // ------------------------------------------------------------------ building

  readonly patterns: readonly Pattern[] = PATTERNS
  /** Build a finished tower, bottom first, before anybody looks. */
  stack(list: readonly { lump: LumpId; known: boolean }[]): void {
    const used = this.patterns.slice(0, list.length)
    ;[...list].reverse().forEach((x, i) => this.tuck(used[list.length - 1 - i], x.lump, x.known, 0, i))
    for (const f of this.tower.floors) f.grow = 1
    this.pamuk.load(this.patterns.slice(list.length))
  }
  tuck(pattern: Pattern, id: LumpId, known: boolean, kick?: number, nth = this.tower.floors.length, jolted = false): Floor {
    const l = this.shelf.get(id)
    l.where = 'tower'; l.sprite.visible = false
    return this.tower.push(pattern, id, { peek: known ? 'out' : 'blink', side: nth % 2 ? -1 : 1, kick, jolted })
  }

  /** The hand's way to whip a quilt; null while that quilt is up behind the ceiling. */
  showWhip(f: Floor): Move | null {
    const l = this.layout, y = Math.max(this.tower.middle(f).y, l.ceiling + 30), dir = f.side
    if (y > f.body.at.y - 10) return null
    return { drag: [{ x: l.cx + dir * 60, y }, { x: l.cx + dir * (l.portrait ? 270 : 300), y: y - 8 }] }
  }
}
