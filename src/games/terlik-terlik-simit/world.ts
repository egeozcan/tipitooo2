import type { Game, Move, Pt, Sprite } from '../../kit'
import { geo } from './layout'
import { L } from './lines'
import type { Memory } from './memory'
import { LURCH, type Kind, type Load } from './objects'
import { Barrier, type Cat, Dudu, Glow, type Rope, Sluice } from './props'
import { type Place, type Plug, Roller, type RollerEvents } from './roller'
import { Band, markSound } from './sound'
import { Street } from './street'
import { Tray } from './tray'

/** What a part of the game has to say about the child's touches. Everything else is the same everywhere. */
export interface Scene extends Partial<RollerEvents> {
  move(): Move | null
  /** Somebody takes hold of the machine. `false`: it is not for driving now. */
  grabbed?(): boolean
  /** The machine is about to be pushed or tapped on. `false`: not now. */
  pushed?(): boolean
  /** Pulled to the left with nowhere to go. */
  pulledBack?(): void
  /** May objects be changed now? */
  open?(): boolean
  plugged?(slot: number, kind: Kind, from: 'child' | 'help'): void
  unplugged?(slot: number): void
  /** Somebody wants to fill the hop. */
  domeTouched?(): void
  /** Show where the next move is; the ghost hand does the rest. `waiting`: nobody asked, it has only been quiet for long. */
  point?(waiting: boolean): void
  /** A tap on Tipi only brings the hand: nobody may be talked over now. */
  handOnly?(): boolean
  /** Still nothing: do a little of it for the child. */
  nudge?(): void
  /** A finger beside everything that can be touched, and a print that was touched. */
  ground?(p: Pt): void
  sang?(cell: number): void
  /** The cat was touched. `true`: she stays where she is. */
  catTouched?(): boolean
}
/** Seconds of quiet before help comes. */
export const PATIENCE = 6.5
interface Finger { x: number; y: number; want: number; far: number; live: boolean; going: boolean; strained: boolean }

/** The whole street with everybody on it, and the hands that play with them. */
export class World {
  readonly street: Street; readonly roller: Roller; readonly tray: Tray; readonly barrier: Barrier; readonly sluice: Sluice; readonly dudu: Dudu; readonly glow: Glow
  /** From back to front. */
  readonly layers: Record<'lamps' | 'board' | 'machine' | 'barrier' | 'cat' | 'dudu' | 'objects' | 'mayor' | 'rope' | 'tray', Sprite>
  cats: Cat[] = []
  /** Dudu Hanım has asked the cat's permission today. */
  askedCat = false
  rope: Rope | null = null
  scene: Scene = { move: () => null }
  private finger: Finger | null = null
  still = 0
  /** How often in a row help was needed, and how many touches there have been. */
  asked = 0
  touches = 0
  /** The same, unless somebody is waiting for something special. */
  patience = PATIENCE

  readonly band: Band

  constructor(readonly g: Game, readonly memory: Memory) {
    this.band = new Band(g)
    const layer = () => g.add('')
    this.layers = { lamps: layer(), board: layer(), machine: layer(), barrier: layer(), cat: layer(), dudu: layer(), objects: layer(), mayor: layer(), rope: layer(), tray: layer() }
    this.street = new Street(g, this.layers.lamps)
    this.roller = new Roller(g, this.street, this.layers.machine, this.layers.objects)
    this.barrier = new Barrier(g, this.street, this.roller, this.layers.barrier)
    this.sluice = new Sluice(g, this.street, this.layers.lamps)
    this.dudu = new Dudu(g, this.roller, this.layers.dudu)
    this.glow = new Glow(g, this.street, this.roller, this.layers.objects)
    this.tray = new Tray(g, this.layers.board, this.layers.tray)
    this.wire()
    g.hintAfter = Infinity // help is timed here, because it does more than show the hand
    g.nextMove(() => this.scene.move())
    g.tick(dt => {
      this.roller.drive(dt); this.street.show(); this.roller.draw(dt)
      this.barrier.update(); this.sluice.update(); this.dudu.update(); this.glow.update(dt)
      this.rope?.update(dt)
      for (const c of this.cats) c.update()
      this.cats = this.cats.filter(c => !c.art.removed)
      this.band.listen(this.roller.rolling, dt)
      this.wait(dt)
    })
  }

  // ------------------------------------------------------------------ waiting and helping

  /** Something was touched: the child does not need help. */
  touch(): void { this.still = 0; this.asked = 0; this.touches++; this.glow.off() }
  private wait(dt: number): void {
    if (this.g.input.busy) { this.still = 0; return }
    if (!this.scene.move()) { this.still = 0; return }
    this.still += dt
    if (this.still < this.patience) return
    this.still = -1.5
    if (++this.asked % 2 === 0 && this.scene.nudge) { this.scene.nudge(); return }
    this.scene.point?.(true)
    void this.g.showHint()
  }

  // ------------------------------------------------------------------ hands

  private wire(): void {
    const { g, roller, tray } = this
    const still = () => ({ x: roller.root.x, y: roller.root.y })
    g.drag(roller.root, { home: false, lift: 1, front: false, quiet: true, limit: still, onGrab: p => this.grab(p), onMove: p => this.push(p), onEnd: () => this.release() })
    roller.onPlug = p => this.wirePlug(p)
    roller.events = {
      mayPrint: c => this.scene.mayPrint?.(c) ?? true, braked: c => this.scene.braked?.(c), arrived: () => this.scene.arrived?.(),
      printed: (c, load) => { this.impact(roller.origin + c, load); this.scene.printed?.(c, load) },
      flattened: c => { this.street.flatten(roller.origin + c); g.tone({ wave: 'triangle', from: 260 - c * 12, to: 130, dur: 0.16, vol: 0.14, vib: [26, 0.12] }); this.scene.flattened?.(c) },
    }
    tray.hub = () => ({ x: roller.x, y: geo(g).hub })
    tray.events = {
      touched: () => this.touch(),
      tapped: (kind, from) => { this.touch(); return this.plugNext(kind, from) },
      dropped: (kind, at, from) => this.plugAt(kind, at, from),
    }
    g.tap(this.dudu.art, () => {
      this.touch(); g.sfx('pop', { pitch: 0.7 }); void this.dudu.art.hop(10, 0.25); this.dudu.show({ salute: true }, 1.4)
      if (!g.isTalking) void g.say(L.dudu.tapped)
    })
    g.tap(this.barrier.root, () => { this.touch(); this.barrier.boing() })
    this.street.onNeighbour = () => this.touch()
    g.surface({ down: p => this.ground(p) })
    g.onHelp(() => { this.still = 0; this.asked++; this.scene.point?.(false); if (!this.scene.handOnly?.()) return false; void g.showHint(); return true })
  }
  /** PAT! */
  private impact(cell: number, load: Load | null): void {
    const mark = load ?? 'hop'
    this.street.print(cell, mark, this.faces)
    if (load === 'baskan') this.faces++
    markSound(this.g, mark); this.street.splat(cell, load ? 7 : 4)
    void this.dudu.art.hop(LURCH[mark] * 0.9, 0.26)
  }
  /** The mayor's prints so far: each shows another face. */
  private faces = 0
  /** The road, the pavement and the sky. */
  private ground(p: Pt): void {
    this.touch()
    const i = this.street.cellAt(p), { g } = this
    this.scene.ground?.(p)
    if (i === null) { g.fx.ring(p.x, p.y, 46, '#fffdf7', 0.35); g.sfx('toy', { pitch: 0.8 + g.rnd.next() * 0.5, vol: 0.5 }); return }
    const q = geo(g)
    // The nearest print answers, so that a finger need not hit it exactly.
    const near = [i, p.x > this.street.middle(i).x ? i + 1 : i - 1].find(k => this.street.at(k).mark)
    if (near !== undefined) { this.street.sing(near); this.scene.sang?.(near) } else if (this.street.at(i).wet) { g.sfx('squish', { pitch: 0.9 + g.rnd.next() * 0.4 }); g.burst(p.x, p.y, { n: 6, shape: 'dot', colors: ['#D5CFE3', '#AAA2C0'], power: 150 * q.print, gravity: 700, life: 0.4, size: 8 }) } else { g.sfx('knock', { pitch: 1.2, vol: 0.5 }); g.fx.ring(p.x, p.y, 40, '#fffdf7', 0.3) }
  }

  private grab(p: Pt): void {
    this.touch()
    const { roller } = this
    this.finger = { x: p.x, y: p.y, want: roller.parked ? roller.pos : roller.want, far: 0, live: this.scene.grabbed?.() ?? true, going: false, strained: false }
    roller.jolt(4); roller.steam(3); this.g.sfx('tuf', { vol: 0.5, pitch: 1.2 })
  }
  private push(p: Pt): void {
    const f = this.finger; if (!f) return
    f.far = Math.max(f.far, Math.hypot(p.x - f.x, p.y - f.y))
    if (!f.live) return
    const dx = p.x - f.x
    if (!f.going) {
      if (Math.abs(dx) < 10) return
      f.going = true
      if (dx > 0 && this.scene.pushed && !this.scene.pushed()) { f.live = false; return }
    }
    const want = f.want + dx / geo(this.g).cell
    if (!f.strained && dx < -24 && want < -0.35) { f.strained = true; this.strain(); this.scene.pulledBack?.() }
    this.roller.pull(want)
  }
  private release(): void {
    const f = this.finger; this.finger = null
    if (!f?.live) return
    if (f.far < 20) { this.tapOn(); return }
    this.roller.settle()
  }
  /** The machine was only tapped: one cell on. */
  private tapOn(): void { if (!this.scene.pushed || this.scene.pushed()) this.roller.step() }
  /** Whatever the finger is doing, it has to start anew: the street moves on. */
  letGo(): void { if (this.finger) this.finger.live = false }
  /** Backwards out of the building site? It rocks and coughs steam. */
  private strain(): void {
    this.roller.rock(5); this.roller.steam(9, 190)
    for (const d of [0, 0.13]) this.g.noise({ type: 'lowpass', from: 900, to: 300, dur: 0.11, vol: 0.3, delay: d })
  }

  // ------------------------------------------------------------------ the drum's objects

  private wirePlug(p: Plug): void {
    const { g, roller } = this
    let start: Pt | null = null, decided: 'pull' | 'push' | null = null
    const quiet = () => { void p.art.squash(0.35); markSound(g, p.load, 0.7) }
    p.grip = g.drag(p.art, {
      home: false, lift: 1, quiet: true, limit: to => (p.held ? to : { x: p.art.x, y: p.art.y }),
      onGrab: at => { start = at; decided = null; this.grab(at) },
      onMove: at => {
        if (!start) return
        if (!decided) {
          const dx = at.x - start.x, dy = at.y - start.y
          if (Math.hypot(dx, dy) < 20) return
          const steep = Math.abs(dy) > Math.abs(dx) * 1.73
          decided = steep && p.load !== 'baskan' && (this.scene.open?.() ?? true) && roller.slots[p.slot] === p ? 'pull' : 'push'
          if (decided === 'pull') {
            this.finger = null
            roller.unplug(p.slot); p.held = true; p.slap = -1
            g.sfx('pop', { pitch: 0.8 }); void p.art.to({ scale: geo(g).tray.scale * 1.1, sy: geo(g).tray.scale * 1.1, rot: 0 }, { d: 0.2 }); roller.jolt(6)
            this.scene.unplugged?.(p.slot)
          }
        }
        if (decided === 'push') this.push(at)
      },
      onEnd: () => {
        start = null
        if (p.held) { p.held = false; this.putBack(p); return }
        if (!decided) {
          quiet()
          if (p.load === 'baskan' && !g.isTalking) void g.say(L.baskan.stuck)
          // On a full drum the objects cover most of the disc: a tap on them has to move the machine, too.
          if (!this.isFull) { this.finger = null; return }
        }
        this.release()
      },
    })
  }
  /** Is there something in every hole that takes an object? */
  get isFull(): boolean { return this.roller.slots.every((p, i) => p || i === this.roller.domeSlot) }
  /** An object that was pulled out has been let go. */
  private putBack(p: Plug): void {
    const hub = this.tray.hub(), kind = p.load as Kind, from: Place = { x: p.art.x, y: p.art.y, rot: p.art.rot, scale: p.art.scale }
    if (Math.hypot(p.art.x - hub.x, p.art.y - hub.y) < 200 && this.plugAt(kind, { x: p.art.x, y: p.art.y }, from)) { p.art.remove(); return }
    this.g.sfx('swish', { vol: 0.6 })
    void this.tray.takeHome(p.art, kind)
  }
  /** Tapped in the crate: into the next empty slot, or in place of the one that prints next. */
  private plugNext(kind: Kind, from: Place): boolean {
    if (!(this.scene.open?.() ?? true)) return false
    const { roller } = this, order = Array.from({ length: roller.count }, (_, i) => roller.slotFor(roller.done + i)).filter(s => s !== roller.domeSlot && roller.loadAt(s) !== 'baskan')
    const slot = order.find(s => !roller.slots[s]) ?? order[0]
    if (slot === undefined) return false
    this.insert(slot, kind, from, 'child')
    return true
  }
  /** Dropped on the drum: the nearest hole, unless it lies right on top of another object. */
  private plugAt(kind: Kind, at: Pt, from: Place): boolean {
    if (!(this.scene.open?.() ?? true)) return false
    const { roller } = this, far = (s: number) => { const p = roller.slotPoint(s); return Math.hypot(p.x - at.x, p.y - at.y) }
    const near = roller.slots.map((_, i) => i).sort((a, b) => far(a) - far(b))
    if (near[0] === roller.domeSlot && far(near[0]) < 60) { this.scene.domeTouched?.(); return false }
    const free = near.filter(s => s !== roller.domeSlot && roller.loadAt(s) !== 'baskan')
    const slot = free[0] !== undefined && roller.slots[free[0]] && far(free[0]) < 55 ? free[0] : free.find(s => !roller.slots[s]) ?? free[0]
    if (slot === undefined) return false
    this.insert(slot, kind, from, 'child')
    return true
  }
  insert(slot: number, kind: Kind, from: Place, by: 'child' | 'help'): void {
    this.sendHome(slot)
    this.g.sfx('whoosh', { pitch: 1.3, vol: 0.5 })
    this.roller.plug(slot, kind, from)
    this.g.hit()
    if (by === 'child' && this.patience < PATIENCE) this.patience = PATIENCE
    this.scene.plugged?.(slot, kind, by)
  }
  /** Take what is in this slot back to the crate. */
  sendHome(slot: number): void { const p = this.roller.unplug(slot); if (p) void this.tray.takeHome(p.art, p.load as Kind) }
  /** An object jumps into this slot by itself: out of the crate, or from below the screen if there is none in it. */
  jumpIn(slot: number, kind: Kind): void {
    const i = this.tray.item(kind), from = i?.art ?? { ...this.tray.below, rot: 0, scale: geo(this.g).tray.scale }
    this.g.sfx('boing', { pitch: 1.4, vol: 0.6 })
    this.insert(slot, kind, { x: from.x, y: from.y, rot: from.rot, scale: from.scale }, 'help')
    void i?.art.squash(0.3)
  }

  // ------------------------------------------------------------------ moves for the ghost hand

  /** Push the machine `cells` further. */
  pushMove(cells: number): Move {
    const y = geo(this.g).hub, x = this.roller.x
    return { drag: [{ x, y }, { x: x + cells * geo(this.g).cell, y }] }
  }
  plugMove(slot: number, kind: Kind): Move | null {
    const i = this.tray.item(kind), p = this.roller.slotPoint(slot)
    return i ? { drag: [i.art, { x: p.x, y: p.y }] } : null
  }
}
