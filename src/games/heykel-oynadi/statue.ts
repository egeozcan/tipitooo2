import type { Pt, Sprite } from '../../kit'
import { Figure, type Snapshot, type Worn } from './figure'
import type { Hall } from './hall'
import type { FaceItem, Item } from './items'
import { faceItemArt, itemArt, ITEM_HALF, ITEM_MIDDLE, itemLean } from './items'
import { places, type Places, type Spot } from './layout'
import { capsule, FEET, HEAD_TILT, PARTS, toLine, type Notch, type Part, type Pose } from './rig'
import { DUSTY, ghostly, type Light } from './palette'
import { plinthArt, shelfArt } from './scenery'
import type { Who } from './cast'

/** Distance in stage units from a point to a thing with its middle at `at`; long things are long for a finger too. */
export function alongItem(p: Pt, at: Pt, id: Item, rot: number, scale: number): number {
  const a = (rot * Math.PI) / 180, l = (ITEM_HALF[id] ?? 0) * scale, x = Math.sin(a) * l, y = -Math.cos(a) * l
  return toLine(p, { x: at.x - x, y: at.y - y }, { x: at.x + x, y: at.y + y })
}
/** A figure on its plinth. `notch` is the truth, the figure's joints follow it. */
export class Statue {
  readonly root: Sprite
  readonly body: Sprite
  readonly fig: Figure
  readonly plinth: Sprite
  notch: Pose
  /** How it stood when the cord was pulled. */
  home: Snapshot
  /** Limbs that always swing back. */
  readonly fixed = new Set<Part>()
  /** It stands in the guard's light: everything holds. */
  lit = false
  /** Horizontal distance from its place while it glides. */
  shift = 0
  private base = { light: 'day' as Light, high: false }
  private marks: Sprite
  private steps: Record<Part, 1 | -1> = { armL: 1, armR: 1, leg: 1, head: 1 }

  constructor(private h: Hall, readonly who: Who, look: Snapshot, public where: (p: Places) => Spot) {
    const { g } = h
    this.root = g.add('', { inert: true })
    this.plinth = g.add(plinthArt('day'), { parent: this.root })
    this.body = g.add('', { parent: this.root })
    this.fig = Figure.of(look)
    this.body.art.append(this.fig.el)
    this.marks = g.add('', { parent: this.root })
    this.notch = { ...look.pose }
    this.home = look
    h.adopt(this.fig)
  }
  get spot(): Spot { return this.where(places(this.h.g)) }
  place(): void { const s = this.spot; this.root.stop(); this.root.scale = s.s; this.root.at(s.x + this.shift, s.y); this.drawBase() }
  /** Jump over to where it belongs now. */
  hopOver(d = 0.42): void { const s = this.spot; void this.root.to({ x: s.x, y: s.y, scale: s.s }, { d, ease: 'inOut' }); void this.body.hop(130, d) }

  /** Stage point → figure units, and back. */
  local(p: Pt): Pt { const k = this.root.scale; return { x: (p.x - this.root.x) / k - this.body.x, y: (p.y - this.root.y) / k - this.body.y } }
  stage(p: Pt): Pt { const k = this.root.scale; return { x: this.root.x + (p.x + this.body.x) * k, y: this.root.y + (p.y + this.body.y) * k } }
  /** Stage point relative to a joint, x outwards. */
  fromJoint(part: Part, p: Pt): Pt {
    const q = this.local(p), j = this.fig.joint(part), side = part === 'armL' || part === 'leg' ? -1 : 1
    return { x: (q.x - j.x) * side, y: q.y - j.y }
  }
  /** Distance in stage units from a point to the outer half of a limb. The inner half with its ball joint counts only for a finger right on it: the belly is not a leg. */
  reach(part: Part, p: Pt): number {
    const [a, b, c] = this.fig.bones(part), q = this.local(p), k = this.root.scale
    if (part === 'head') return toLine(q, a, c) * k
    const outer = toLine(q, b, c) * k, inner = toLine(q, a, b)
    return inner < 26 ? Math.min(outer, inner * k + 24) : outer
  }
  /** Middle of the outer half: a good place for a finger. */
  handle(part: Part): Pt {
    const [, b, c] = this.fig.bones(part)
    return this.stage(part === 'head' ? b : { x: b.x * 0.35 + c.x * 0.65, y: b.y * 0.35 + c.y * 0.65 })
  }
  tip(part: Part, notch?: Notch): Pt { return this.stage(notch === undefined ? this.fig.bones(part)[2] : this.bonesAt(part, notch)[2]) }
  private bonesAt(part: Part, notch: Notch): [Pt, Pt, Pt] {
    const { fig } = this, was = { armL: fig.armL, armR: fig.armR, head: fig.head, footX: fig.footX, footY: fig.footY, limpL: fig.limpL, limpR: fig.limpR }
    fig.limpL = fig.limpR = 0
    if (part === 'leg') { fig.footX = FEET[notch].x; fig.footY = FEET[notch].y } else fig[part] = notch
    const b = fig.bones(part)
    Object.assign(fig, was)
    return b
  }
  /** Middle of the held thing, or of what it wears on its face. */
  thing(kind: Worn): Pt {
    if (kind === 'face') { const n = this.fig.joint('head'); return this.stage({ x: n.x, y: n.y + this.fig.cast.mouth }) }
    const h = this.fig.grip(), a = (h.rot * Math.PI) / 180
    return this.stage({ x: h.x - Math.sin(a) * ITEM_MIDDLE, y: h.y + Math.cos(a) * ITEM_MIDDLE })
  }
  /** Distance in stage units from a point to the thing in its hand. */
  toItem(p: Pt): number { const { item } = this.fig; return item ? alongItem(p, this.thing('item'), item, this.fig.grip().rot, this.root.scale) : Infinity }
  get middle(): Pt { return this.stage({ x: 0, y: -240 }) }
  /** A place beside it, now left, now right: where a dancer can be lured to. */
  beside(beat: number): Pt { return this.stage({ x: Math.floor(beat / 2) % 2 ? 200 : -200, y: -60 }) }
  isOver(p: Pt): boolean { const q = this.local(p); return Math.abs(q.x) < 115 && q.y > -500 && q.y < 84 }

  holds(part: Part): boolean { return this.lit || this.fixed.has(part) }
  /** Gold joints show what holds. */
  shine(): void { this.fig.setGold(PARTS.filter(p => this.holds(p))) }
  isHome(part: Part): boolean { return this.notch[part] === this.home.pose[part] }
  get wears(): { item: Item | null; faceItem: FaceItem | null } { return { item: this.fig.item, faceItem: this.fig.faceItem } }
  /** Next notch for a tap: back and forth, or straight home once help has come. */
  nextNotch(part: Part, towardsHome: boolean): Notch {
    const n = this.notch[part]
    if (towardsHome && !this.isHome(part)) return (n + Math.sign(this.home.pose[part] - n)) as Notch
    if (n + this.steps[part] > 2 || n + this.steps[part] < 0) this.steps[part] = -this.steps[part] as 1 | -1
    return (n + this.steps[part]) as Notch
  }

  /** A plinth stands on the floor; whoever is too high up on the wall for that gets a shelf. */
  drawBase(light = this.base.light): void {
    const s = this.spot, high = s.y + 84 * s.s < places(this.h.g).floor
    if (light === this.base.light && high === this.base.high) return
    this.base = { light, high }
    this.plinth.draw(high ? shelfArt(light) : plinthArt(light))
  }
  /** Nobody sees dust in the dark. */
  hideMarks(on: boolean): void { this.marks.visible = !on }
  /** Dusty outlines where limbs and things used to be. */
  drawMarks(what: (Part | Worn)[]): void {
    const { home: { pose, item, faceItem }, fig: { cast } } = this
    this.marks.draw(what.map(part => {
      if (part === 'item') { const h = this.bonesAt('armR', pose.armR)[2]; return item ? `<g transform="translate(${h.x} ${h.y}) rotate(${itemLean(item, pose.armR)})">${ghostly(p => itemArt(p, item))}</g>` : '' }
      const n = pose[part === 'face' ? 'head' : part], [a, b, c] = this.bonesAt(part === 'face' ? 'head' : part, n), head = `transform="translate(${a.x} ${a.y}) rotate(${(n - 1) * HEAD_TILT})"`
      if (part === 'face') return faceItem ? `<g ${head}><g transform="translate(${cast.face.x} ${cast.mouth})">${ghostly(p => faceItemArt(p, faceItem))}</g></g>` : ''
      if (part === 'head') return `<path d="${cast.outline}" ${head} ${DUSTY}/>`
      return `<path d="${capsule(a, b, c, part === 'leg' ? 33 : 28)}" ${DUSTY}/>`
    }).join(''))
  }
  remove(): void { this.h.forget(this.fig); this.root.remove() }
}
