import { C, type Game, type Pt, type Sprite } from '../../kit'
import { callSound, doorSound } from './band'
import { BumpRow } from './bumps'
import { ROLES, type Who } from './cast'
import type { LandingPlan } from './layout'
import { P } from './palette'
import { doorArt, doorOutline, doorway, ear, eye, flapArt, home, peephole, slotArt, type DoorKind } from './scenery'

/** So much smaller is a door on its neighbour's turn, measured from the doorstep. It opens and shuts at this size. */
export const THEIRS = 0.95

/** A closed door with somebody behind it: an eye in the peephole, a letterbox that talks, an ear that listens. */
export class Door {
  private frame: Sprite
  private leaf: Sprite
  /** Everything that swings with the leaf. Its 0,0 is the middle of the doorstep. */
  readonly swing: SVGGElement
  private face: SVGGElement
  private shade: Sprite
  private eye: Sprite
  private flap: Sprite
  private ear: Sprite
  readonly row: BumpRow
  private open = { k: 0 }
  private w = 1
  private plan!: LandingPlan
  private gold = false
  /** Number of the current speech: the ear or a slipper cuts it short. */
  private talking = 0
  private blinkOff: () => void

  constructor(private g: Game, private o: { kind: DoorKind; color: string; iris: string; who: Who; wall: string; under: Sprite; over: Sprite }) {
    const group = (parent: Element) => parent.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'g'))
    this.frame = g.add('', { parent: o.under, inert: true })
    this.leaf = g.add('', { parent: o.over, inert: true })
    this.swing = group(this.leaf.art)
    this.face = group(this.swing)
    const inLeaf = { parent: this.swing, inert: true }
    this.eye = g.add('', inLeaf)
    this.flap = g.add('', inLeaf)
    this.shade = g.add('', { ...inLeaf, alpha: 0 })
    this.ear = g.add(ear(ROLES[o.who].skin), { ...inLeaf, scale: 0 })
    this.row = new BumpRow(g, o.kind === 'tiny' ? o.under : this.swing, { color: o.kind === 'tiny' ? o.wall : o.color, width: 370, dents: o.kind === 'tiny' || o.kind === 'glass' })
    this.blinkOff = g.every(2.7, () => { if (this.eye.sy > 0.9 && g.rnd.chance(0.75)) this.blink() })
  }
  layout(plan: LandingPlan): void {
    this.plan = plan
    const { kind, color, iris } = this.o, d = plan.door, cx = d.x + d.w / 2, { peep, slot } = plan
    this.w = d.w
    this.frame.at(cx, plan.floor); this.leaf.at(cx, plan.floor)
    this.drawFrame()
    const put = (x: number, y: number, art: string) => `<g transform="translate(${x - cx} ${y - plan.floor})">${art}</g>`
    this.face.innerHTML = put(cx, d.y + d.h / 2, doorArt(kind, color, d.w, d.h)) + put(peep.x, peep.y, peephole(peep.r)) + put(slot.x + slot.w / 2, slot.y + slot.h / 2, slotArt(slot.w, slot.h))
    this.shade.draw(put(cx, d.y + d.h / 2, `<path d="${doorOutline(kind, d.w, d.h)}" fill="${C.ink}"/>`))
    this.eye.draw(eye(peep.r, iris)); this.eye.at(peep.x - cx, peep.y - plan.floor)
    this.flap.draw(flapArt(slot.w, slot.h)); this.flap.at(slot.x + slot.w / 2 - cx, slot.y - plan.floor)
    this.ear.at(slot.x + slot.w / 2 - cx, slot.y + slot.h * 0.7 - plan.floor)
    if (kind === 'tiny') this.row.root.at(plan.row.x, plan.row.y)
    else this.row.root.at(plan.row.x - cx, plan.row.y - plan.floor)
    this.hang()
  }
  private drawFrame(): void {
    const { door } = this.plan, cx = door.x + door.w / 2
    this.frame.draw(`<g transform="translate(${-cx} ${-this.plan.floor})">${doorway(door, this.o.kind, this.gold) + home(this.o.who, door)}</g>`)
  }
  /** The secret knock was knocked: the frame turns to gold. */
  gild(): void { this.gold = true; this.drawFrame(); void this.frame.pop(1.05) }

  private hang(): void {
    const { k } = this.open, h = this.w / 2
    this.swing.setAttribute('transform', `translate(${-h} 0) matrix(${1 - 0.86 * k} ${-0.13 * k} 0 1 0 0) translate(${h} 0)`)
  }
  swingTo(k: number, d: number, ease: 'back' | 'in' | 'out' = 'back'): Promise<void> {
    return this.g.tween(this.open, { k }, { d, ease, onUpdate: () => this.hang() })
  }
  /** Whose turn it is: the child's door is big, bright and watching; a neighbour's is smaller, darker and blind. */
  turn(to: 'child' | 'neighbour'): void {
    const mine = to === 'child'
    for (const s of [this.frame, this.leaf]) void s.to({ scale: mine ? 1 : THEIRS }, { d: mine ? 0.4 : 0.25, ease: mine ? 'back' : 'out' })
    void this.shade.to({ alpha: mine ? 0 : 0.17 }, { d: 0.2 })
    void this.eye.to({ sy: mine ? 1 : 0, alpha: mine ? 1 : 0 }, { d: 0.18 })
    this.look(null)
    if (mine) void this.leaf.pop(1.03)
  }
  /** A knock from outside. */
  hit(strength = 1): void {
    doorSound(this.g, this.o.kind, { vol: strength })
    void this.leaf.shake((this.g.rnd.chance(0.5) ? 7 : -7) * strength)
    void this.flap.wobble(5 * strength)
  }
  /** A knock from the other side pushes the door towards us. */
  bulge(i: number, vol = 0.85): void {
    doorSound(this.g, this.o.kind, { vol, pitch: 0.89 })
    this.row.grow(i)
    void this.leaf.pop(1.02)
  }
  look(p: Pt | null): void {
    const gaze = this.eye.$('.gaze'), { peep } = this.plan
    if (!p) { gaze?.setAttribute('transform', ''); return }
    const dx = p.x - peep.x, dy = p.y - peep.y, len = Math.hypot(dx, dy) || 1, far = peep.r * 0.3 * Math.min(1, len / 90)
    gaze?.setAttribute('transform', `translate(${((dx / len) * far).toFixed(1)} ${((dy / len) * far).toFixed(1)})`)
  }
  private blink(): void { void this.eye.to({ sy: 0.08 }, { d: 0.07 }).then(() => this.eye.to({ sy: 1 }, { d: 0.11 })) }
  /** Knocked while it isn't the child's turn: something flinches. */
  flinch(): void {
    doorSound(this.g, this.o.kind, { vol: 0.28 })
    if (this.ear.scale > 0.5) void this.ear.wobble(18)
    else void this.flap.wobble(8)
  }
  /** The letterbox moves like a mouth. */
  async talk(syllables: number): Promise<void> {
    const mine = ++this.talking
    for (let i = 0; i < syllables && mine === this.talking; i++) {
      await this.flap.to({ sy: 0.22 }, { d: 0.09 })
      if (mine === this.talking) await this.flap.to({ sy: 0.85 }, { d: 0.09 })
    }
    if (mine === this.talking) void this.flap.to({ sy: 1 }, { d: 0.15, ease: 'back' })
  }
  call(): void { callSound(this.g); void this.talk(3) }
  /** An ear comes out and waits for an answer. */
  async listen(sec: number): Promise<void> {
    this.talking++
    void this.flap.to({ sy: 0.12 }, { d: 0.12 })
    this.g.tone({ from: 380, to: 820, dur: 0.12, vol: 0.14 })
    await this.ear.to({ scale: 1 }, { d: 0.22, ease: 'back' })
    void this.ear.wobble(9)
    await this.g.wait(sec)
    void this.flap.to({ sy: 1 }, { d: 0.12 })
    await this.ear.to({ scale: 0 }, { d: 0.12 })
  }
  peek(open: boolean): void { this.talking++; void this.flap.to({ sy: open ? 0.12 : 1 }, { d: 0.14 }) }
  remove(): void { this.blinkOff(); this.row.remove() }
}
export const irisOf = (color: string): string => (color === P.teal || color === P.leaf ? '#8a5236' : P.teal)
