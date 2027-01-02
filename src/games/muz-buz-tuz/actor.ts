import type { Game, Mood, Pt, Sprite } from '../../kit'
import type { Body, Pose } from './body'
import { JOINS, type Shift } from './joins'
import { footing, moodOf, stackHeight } from './still'
import type { Thing } from './words'

/** One trick at work. `amp` 1 is the full show, `rest` is what goes on quietly afterwards. */
interface Part {
  id: Thing
  t: number; amp: number; beats: number
  /** To stand on: everything above it sits in `seat`. `up` grows from 0 to 1 while it slips under. */
  group?: Sprite; back: Sprite; front: Sprite; seat?: Sprite; up: number
}
const { min } = Math
/** A motion at `amp` of its strength. */
const soft = (s: Shift | undefined, amp: number): Required<Shift> => ({ x: (s?.x ?? 0) * amp, y: (s?.y ?? 0) * amp, rot: (s?.rot ?? 0) * amp, sx: 1 + ((s?.sx ?? 1) - 1) * amp, sy: 1 + ((s?.sy ?? 1) - 1) * amp })

/**
 * Anybody or anything on the stage, with any number of tricks going on at once. Things to stand on form a chain
 * of seats below the rider, things to wear hang on the rider, and every motion is added on its own level.
 */
export class Actor {
  /** Stands on the boards; its scale is the size. */
  readonly root: Sprite
  /** Body and everything worn. Pops and squashes go here. */
  readonly rider: Sprite
  private skin: Sprite
  private faceMark: Sprite
  private parts: Part[] = []
  private mood: Mood | null = null
  private pose: Pose = 'idle'
  private forced: Mood | null = null
  /** Looking up: -1, 0 or 1 for something above to the left, straight above, above to the right. */
  private gaze: number | null = null
  private tilt = { rot: 0 }
  private shown = ''
  /** Small noises of the tricks. Off for a pile that only stands in the background. */
  loud = true
  /** How far the eyebrow has lifted this one off the boards. */
  lift = 0
  private floor: Pt = { x: 0, y: 0 }
  /** A mere thing shows its own trick. */
  private solo: { id: Thing; t: number; amp: number } | null = null

  constructor(private g: Game, parent: Sprite, readonly body: Body, at: Pt & { s?: number }) {
    this.root = g.add('', { parent, scale: at.s ?? 1 })
    this.rider = g.add('', { parent: this.root })
    this.skin = g.add('', { parent: this.rider })
    this.faceMark = g.add('', { parent: this.rider, x: body.face.x, y: body.face.y, inert: true })
    this.stand(at)
    this.look()
    const off = g.tick(dt => (this.root.removed ? off() : this.tick(dt)))
  }
  get joins(): Thing[] { return this.parts.map(p => p.id) }
  /** The eyebrow sits here, in stage units. */
  faceAt(): Pt { return this.faceMark.center() }
  get place(): Pt { return this.floor }

  /** Put it somewhere at once. Whatever movement was going on is over. */
  stand(p: Pt): void { this.way++; this.g.clock.stop(this.floor); this.put(p) }
  private way = 0
  private put(p: Pt): void { this.floor.x = p.x; this.floor.y = p.y; this.raise(this.lift) }
  raise(lift: number): void { this.lift = lift; this.root.at(this.floor.x, this.floor.y - lift) }
  async walk(p: Pt, d = 0.4, ease: 'out' | 'in' | 'back' | 'inOut' = 'out'): Promise<void> {
    this.way++
    await this.g.tween(this.floor, { x: p.x, y: p.y }, { d, ease, onUpdate: () => this.raise(this.lift) })
  }
  async hopTo(p: Pt, height = 130, d = 0.5): Promise<void> {
    const way = ++this.way, from = { ...this.floor }, k = { t: 0 }
    this.g.clock.stop(this.floor)
    await this.g.tween(k, { t: 1 }, { d, ease: 'linear', onUpdate: () => { if (way === this.way) this.put({ x: from.x + (p.x - from.x) * k.t, y: from.y + (p.y - from.y) * k.t - Math.sin(k.t * Math.PI) * height }) } })
    if (way === this.way) { this.put(p); void this.rider.squash(0.22) }
  }

  // ------------------------------------------------------------------ face

  setPose(pose: Pose): void { this.pose = pose; this.look() }
  /** A mood that outranks the one of the tricks: surprise, or the fury under the eyebrow. */
  setMood(m: Mood | null): void { this.forced = m; this.look() }
  /** Everybody looks up at something above `x` and leans back a little. Null: that's over. */
  lookUp(x: number | null): void {
    const dx = x == null ? 0 : x - this.floor.x
    this.gaze = x == null ? null : Math.abs(dx) < 40 ? 0 : Math.sign(dx)
    void this.g.tween(this.tilt, { rot: -6 * (this.gaze ?? 0) }, { d: 0.22, ease: 'back' })
    this.look()
  }
  /** Leans over, or takes a bow, and stays like that until he is told to stand straight again. Turning `rider` itself does nothing: the tricks set it anew in every frame. */
  lean(rot: number, d = 0.25, ease: 'out' | 'in' | 'back' = 'out'): Promise<void> { return this.g.tween(this.tilt, { rot }, { d, ease }) }
  private look(): void {
    this.mood = this.forced ?? moodOf(this.joins)
    const key = `${this.mood}|${this.pose}|${this.gaze}`
    if (key === this.shown) return
    this.shown = key
    this.skin.draw(this.body.draw(this.mood, this.pose))
    if (this.gaze == null) return
    // Only the pupils move; whoever has white eyeballs keeps them where they are.
    for (const c of this.skin.el.querySelectorAll('.eyes circle')) for (const [k, d] of [['cx', this.gaze * 4], ['cy', -8]] as const) c.setAttribute(k, String(Number(c.getAttribute(k)) + d))
  }

  // ------------------------------------------------------------------ tricks

  has(id: Thing): boolean { return this.parts.some(p => p.id === id) }
  /** Something joins: it slips under the feet or lands on the head, and its trick begins. */
  join(id: Thing, o: { quick?: boolean } = {}): void {
    if (this.has(id)) return this.again(id)
    const { g } = this, j = JOINS[id], d = o.quick ? 0.001 : 0.32
    if (j.under) {
      const k = footing(this.body), group = g.add('', { parent: this.root, back: true })
      const back = g.add(j.under.back, { parent: group, scale: k }), seat = g.add('', { parent: group }), front = g.add(j.under.front ?? '', { parent: group, scale: k })
      const below = this.parts.filter(p => p.group).at(-1)
      ;(below?.group ?? this.rider).moveTo(seat)
      const part: Part = { id, t: 0, amp: 0, beats: 0, group, back, front, seat, up: 0 }
      this.parts.push(part)
      void g.tween(part, { up: 1 }, { d: d * 1.4, ease: 'back' })
    } else {
      const art = j.on!(this.body, false)
      const back = g.add(art.back ?? '', { parent: this.rider, back: true }), front = g.add(art.front, { parent: this.rider })
      for (const s of [back, front]) { s.y = -90; s.alpha = 0; void s.to({ alpha: 1 }, { d: d * 0.4 }); void s.to({ y: 0 }, { d, ease: 'bounce' }) }
      this.parts.push({ id, t: 0, amp: 0, beats: 0, back, front, up: 1 })
    }
    this.again(id)
    this.look()
  }
  /** Its trick once more with full force, then quietly on. */
  again(id: Thing, sec = 2.2): void {
    const p = this.parts.find(q => q.id === id)
    if (!p) return
    p.t = 0; p.beats = 0
    void this.g.tween(p, { amp: 1 }, { d: 0.18 }).then(() => this.g.wait(sec)).then(() => { if (p.t >= sec) void this.g.tween(p, { amp: JOINS[id].rest }, { d: 0.5 }) })
  }
  /** Take something off again. */
  leave(id: Thing, d = 0.2): void {
    const i = this.parts.findIndex(p => p.id === id)
    if (i < 0) return
    const p = this.parts[i]
    this.parts.splice(i, 1)
    if (p.group && p.seat) {
      const above = p.seat.art.firstElementChild, over = this.parts.find(q => q.group?.el === above)?.group ?? this.rider
      const belowIt = this.parts.find(q => q.seat && q.seat.art === p.group!.el.parentNode)
      over.moveTo(belowIt?.seat ?? this.root)
      void p.group.to({ alpha: 0, sx: 0.5, sy: 0.3 }, { d }).then(() => p.group!.remove())
    } else for (const s of [p.back, p.front]) void s.to({ alpha: 0, y: -70 }, { d }).then(() => s.remove())
    this.look()
  }
  /** Somebody without any tricks on him does the one he is good at. */
  perform(id: Thing): void {
    const s = (this.solo = { id, t: 0, amp: 1 })
    JOINS[id].noise(this.g)
    void this.g.wait(0.9).then(() => this.g.tween(s, { amp: 0 }, { d: 0.35 })).then(() => { if (this.solo === s) this.solo = null })
  }
  clear(d = 0.15): void { for (const id of this.joins) this.leave(id, d) }

  private tick(dt: number): void {
    const worn = { x: 0, y: 0, rot: this.tilt.rot, sx: 1, sy: 1 }
    const add = (r: Required<Shift>) => { worn.x += r.x; worn.y += r.y; worn.rot += r.rot; worn.sx *= r.sx; worn.sy *= r.sy }
    if (this.solo) { const m = JOINS[this.solo.id].motion((this.solo.t += dt)); add(soft(m.own, this.solo.amp)); add(soft(m.rider, this.solo.amp)) }
    for (const p of this.parts) {
      const j = JOINS[p.id]
      p.t += dt
      if (p.amp > 0.9 && this.loud && p.t > p.beats * j.beat + 0.06) { p.beats++; j.noise(this.g) }
      const m = j.motion(p.t), r = soft(m.rider, p.amp)
      if (p.group && p.seat) {
        const o = soft(m.own, p.amp), k = footing(this.body), up = Math.max(0, p.up), at = j.under!.seat
        p.group.at(o.x, o.y); p.group.rot = o.rot
        for (const s of [p.back, p.front]) { s.sx = k * o.sx * min(1, 0.3 + up * 0.7); s.sy = k * o.sy * Math.max(0.05, up) }
        p.seat.at(at.x * k * up + r.x, at.y * k * o.sy * p.up + r.y); p.seat.rot = r.rot; p.seat.sx = r.sx; p.seat.sy = r.sy
      } else add(r)
    }
    const s = this.rider
    s.at(worn.x, worn.y); s.rot = worn.rot; s.sx = worn.sx; s.sy = worn.sy
  }

  height(): number { return stackHeight(this.body, this.joins) }
  /** Scale at which it fits into a frame together with everything under and on it. */
  fit(w: number, h: number, joins: readonly Thing[] = this.joins): number {
    const s = min(w / this.body.w, h / stackHeight(this.body, joins), 1.16), palm = 112 / s
    this.root.setHit([-palm / 2, -palm, palm, palm])
    return s
  }
  remove(): void { this.root.remove() }
}
