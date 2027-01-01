import type { Move } from '../../kit'
import { geo, OLD, SPAN, WET } from './layout'
import { L } from './lines'
import { PAINT, type Kind } from './objects'
import { bestOffset, chantFor, expected, goodCells, misfits, type Need, needOf, type Task, type Unit, unitAt } from './rules'
import { flood, makeWay, Show } from './show'
import type { Scene, World } from './world'

/**
 * One road to finish. Nobody judges the drum: when the machine reaches the barrier, the six prints either go on
 * like the old ones, and the paint runs, or the road is daft and the springs throw the machine back.
 */
export class Round implements Scene {
  /** Help has had to plug something by itself. */
  helped = false
  private state: 'open' | 'daft' | 'paint' = 'open'
  private show: Show
  private tries = 0
  /** Drum too small for the pattern: objects have to be swapped on the way. */
  private readonly small: boolean
  /** The cell before which the machine has braked, and whether it has ever done so. */
  private stopped = -1
  private braking = false
  private wrongHere = false
  /** How often the machine has been pushed on although the hole in front of it is still empty. */
  private begged = 0
  /** The empty hole has to be asked for aloud at the next stop. */
  private askAloud = true
  private finished: () => void = () => {}
  private smoothed = false

  constructor(private w: World, readonly task: Task, readonly base: number, private o: { daftLine: () => string; onBack?: () => void }) {
    this.show = new Show(w.g)
    this.small = task.slots < task.unit.length
  }
  /** Resolves when the whole road is painted. */
  play(): Promise<void> { return new Promise(r => { this.finished = r; this.refresh() }) }

  // ------------------------------------------------------------------ what is wanted

  private get offset(): number {
    const { roller } = this.w
    return this.free ? bestOffset(this.task.unit, roller.loads, roller.offset) : roller.offset
  }
  /** At the left end the drum may still click round, unless a dome marks one of its slots. */
  private get free(): boolean { return this.w.roller.done === 0 && this.w.roller.domeSlot === null }
  private need(): Need | null { return needOf(this.task.unit, this.w.roller.loads, this.offset, this.w.roller.done) }
  move(): Move | null {
    const { w } = this, { roller } = w
    if (this.state !== 'open' || roller.parked) return null
    if (!roller.atRest) return w.pushMove(WET - roller.pos)
    const need = this.need()
    if (need) return w.plugMove(need.slot, need.kind)
    return w.pushMove(this.small ? goodCells(this.task.unit, roller.loads, this.offset, roller.done) : WET - roller.done)
  }
  /** After everything that changes drum or road. */
  private refresh(): void {
    const { w } = this, needs: Need[] = [], loads = [...w.roller.loads]
    for (let n = this.need(); n; n = needOf(this.task.unit, loads, this.offset, w.roller.done)) { needs.push(n); loads[n.slot] = n.kind }
    w.tray.wanted = new Set(this.state !== 'open' ? [] : (this.tries >= 2 ? needs : this.begged >= 2 ? needs.slice(0, 1) : []).map(n => n.kind))
    if (!needs.length) void w.g.instruct(L.tipi.push, { silent: true })
  }

  // ------------------------------------------------------------------ touches

  grabbed(): boolean { if (this.state === 'open') return true; this.show.skip(); return false }
  open(): boolean { return this.state === 'open' }
  pushed(): boolean {
    if (this.state !== 'open') return false
    if (this.free) this.w.roller.align(this.offset)
    return true
  }
  pulledBack(): void { if (this.w.roller.done === 0) this.o.onBack?.() }
  plugged(slot: number, kind: Kind, from: 'child' | 'help'): void {
    const { roller } = this.w
    if (from === 'child' && this.stopped === roller.done && slot === roller.slotFor(roller.done)) this.wrongHere = kind !== expected(this.task.unit, roller.done)
    this.refresh()
  }
  unplugged(): void { this.refresh() }
  domeTouched(): void { const { g, roller } = this.w; g.sfx('boing', { pitch: 1.5, vol: 0.7 }); roller.jolt(8); void g.say(L.tipi.hop) }

  printed(cell: number): void {
    const { w } = this
    makeWay(w, cell)
    if (cell === this.stopped) { this.stopped = -1; this.wrongHere = false }
    this.begged = 0
    w.glow.off()
    this.refresh()
  }
  flattened(): void {
    const { g } = this.w
    if (this.state === 'open' && !this.smoothed && !g.isTalking) { this.smoothed = true; void g.say(L.tipi.smooth) }
    this.refresh()
  }

  // ------------------------------------------------------------------ the brake of the small drum

  /** After one daft road Dudu Hanım brakes before every cell that the drum would spoil. */
  mayPrint(cell: number): boolean {
    const { roller } = this.w
    return !this.small || this.tries === 0 || roller.loadAt(roller.slotFor(cell)) === expected(this.task.unit, cell)
  }
  braked(cell: number): void {
    const { w } = this, { g, roller } = w, slot = roller.slotFor(cell)
    w.letGo()
    g.sfx('fren', { vol: 0.8 }); roller.rock(6); roller.steam(5); w.dudu.show({ look: [1, 0.6] }, 1.5)
    const first = this.stopped === -1 && this.tries === 1 && !this.braking
    this.braking = true
    // Stopping is part of this drum and never counts. Only an object that the child has put in here and that is wrong does.
    if (this.wrongHere) { this.tries++; this.wrongHere = false; this.askAloud = true }
    else if (this.stopped === cell && !roller.slots[slot]) { g.miss(); this.begged++ }
    this.stopped = cell
    if (roller.slots[slot]) w.sendHome(slot)
    // Once said, the squeaking brake and the glowing hole ask for themselves until something goes wrong.
    if (first) void g.instruct(L.tipi.swap)
    else { void g.instruct(L.tipi.empty, { silent: !this.askAloud }); this.askAloud = false }
    w.glow.show(slot, roller.origin + cell, 2.2)
    // Whoever only ever pushes gets the jiggle after two tries, too, and after four the object itself.
    const need = this.begged >= 4 ? this.need() : null
    if (need) { this.begged = 0; this.helped = true; w.jumpIn(need.slot, need.kind) }
    void this.rescue()
  }

  // ------------------------------------------------------------------ the end of the road

  arrived(): void {
    const { w, task } = this, { roller } = w
    w.letGo()
    const odd = Array.from({ length: WET }, (_, i) => i).find(i => (w.street.at(roller.origin + i).mark ?? null) !== (expected(task.unit, i) ?? 'hop'))
    if (odd === undefined) void this.win(); else void this.daft(odd)
  }
  private async win(): Promise<void> {
    const { w, base, task } = this, { g } = w
    this.state = 'paint'; this.show = new Show(g)
    w.tray.wanted.clear(); w.glow.off()
    void g.say(chantFor(task.unit))
    w.barrier.open(); w.sluice.lift(1); g.sfx('splash')
    w.street.mood('joy', 3, true); w.dudu.show({ salute: true }, 2)
    await flood(w, base + OLD, base + SPAN - 1, this.show)
    this.finished()
  }
  /** Everybody giggles, the paint takes one look at the first odd print, and BOINGG. */
  private async daft(odd: number): Promise<void> {
    const { w, task } = this, { g, roller, street } = w, first = roller.origin
    const show = (this.show = new Show(g))
    this.state = 'daft'; this.tries++
    w.tray.wanted.clear(); w.glow.off()
    w.barrier.boing(); w.street.mood('joy', 2.4); g.sfx('kikir'); w.dudu.show({ lids: 0.55 }, 2.4)
    void g.say(this.o.daftLine())
    w.sluice.lift(0.045)
    await show.wait(0.3)
    for (let i = 0; i < odd && !show.skipped; i++) { street.fill(first + i, i); await show.wait(0.11) }
    // The colour of the last paint that has flowed; a hop has none.
    let k = OLD + odd - 1
    while (k > 0 && !unitAt(task.unit, k)) k--
    await this.gulp(first + odd, unitAt(task.unit, k), show)
    for (let i = odd - 1; i >= 0; i--) { street.drain(first + i); await show.wait(0.05) }
    w.sluice.lift(0)
    w.barrier.boing(true); w.dudu.show({ mouth: 'speak' }, 0.5); roller.steam(10, 200)
    await roller.fling(odd, 0.5)
    roller.rock(7)
    const wrong = misfits(task.unit, roller.loads, this.offset, roller.done)
    wrong.forEach(s => w.sendHome(s))
    if (task.step === 5 && roller.domeSlot === null) this.markHop()
    await show.wait(0.35)
    this.state = 'open'; roller.parked = false
    this.ask()
  }
  /** The slot of the hop shows its dome. From now on the drum is not turned any more. */
  markHop(): void {
    const { roller } = this.w
    roller.align(this.offset)
    for (let i = 0; i < roller.count; i++) if (expected(this.task.unit, i) === null) roller.domeSlot = roller.slotFor(i)
  }
  /** The paint swells in front of the odd print: gluk? And back it goes. */
  private async gulp(cell: number, before: Kind | null, show: Show): Promise<void> {
    const { g, street } = this.w, at = { x: -0.55, size: 0.1 } // in cells from the middle of its own, wherever that is on the stage
    const c = PAINT[before ?? 'terlik'], drop = g.add(`<path d="M-34 4C-38 -26 -14 -36 4 -34C30 -32 40 -12 35 8C30 30 -28 32 -34 4Z" fill="${c}"/><ellipse cx="-10" cy="-16" rx="11" ry="6" fill="#fff" opacity=".6" transform="rotate(-24 -10 -16)"/>`, { layer: 'back', inert: true })
    const stay = () => { const q = geo(g), p = street.middle(cell); drop.at(p.x + at.x * q.cell, p.y); drop.scale = at.size * q.print }, off = g.tick(stay)
    stay()
    g.tone({ from: 170, to: 520, dur: 0.3, vol: 0.24, vib: [9, 0.08] })
    void g.tween(at, { x: 0, size: 1.15 }, { d: 0.32, ease: 'back' })
    await show.wait(0.36)
    void drop.squash(0.35); g.sfx('bubble', { pitch: 0.7 })
    await show.wait(0.24)
    g.sfx('slideDown', { pitch: 1.3, vol: 0.7 })
    void g.tween(at, { x: -1, size: 0 }, { d: 0.16, ease: 'in' }).then(() => { off(); drop.remove() })
    await show.wait(0.1)
  }
  /** The empty slot is the question. */
  private ask(): void {
    const { g, roller, glow } = this.w, need = this.need()
    if (need) {
      void g.instruct(L.tipi.empty, { queue: true, still: () => !!this.need() })
      glow.show(need.slot, roller.origin + need.cell, 2.5)
    } else if (this.task.step === 5) void g.say(L.tipi.hop, { queue: true })
    void this.rescue()
  }
  /** After the third try the right objects jump in by themselves. */
  private async rescue(): Promise<void> {
    if (this.tries < 3) { this.refresh(); return }
    this.helped = true; this.tries = 2
    for (let n = this.need(); n && this.state === 'open'; n = this.small ? null : this.need()) { this.w.jumpIn(n.slot, n.kind); await this.w.g.wait(0.28) }
    this.refresh()
  }

  // ------------------------------------------------------------------ help

  point(): void {
    const n = this.need(), { roller, glow } = this.w
    if (n) glow.show(n.slot, roller.origin + n.cell); else glow.show(null, roller.origin + roller.done)
  }
  nudge(): void { const n = this.need(); if (n) this.w.jumpIn(n.slot, n.kind); else if (this.pushed()) this.w.roller.step() }
}
/** One object is already in the drum when a step is new: the first one the road asks for. */
export function preload(w: World, unit: Unit): void {
  const first = needOf(unit, w.roller.loads, w.roller.offset, 0)
  if (first) w.jumpIn(first.slot, first.kind)
}
