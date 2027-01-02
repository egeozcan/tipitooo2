import type { Game, Move, Pt, Rect, Song } from '../../kit'
import { Captain } from './actor'
import { ROOMS, type Costume, type RoomId } from './deck'
import { inside } from './layout'
import { L } from './lines'
import { Roll } from './roll'
import { THEMES, type Theme } from './prints'
import { Ship } from './ship'
import { Speech } from './speech'
import { Trail } from './trail'
import { Waiter } from './waiter'

/** Three and three and two: a waltz that keeps stumbling, for a ship that sails in circles. */
export const TIPSY: Song = { track: 'tipsy', bpm: 132, root: 58, scale: [0, 2, 4, 5, 7, 9, 11], chords: [0, 4, 1, 4], bass: 'x..x..x.', arp: '.xx.xx.x', lead: 0.1, insts: { arp: 'accordion', lead: 'flute' }, vol: 0.8 }
export const MARCH: Song = { track: 'march', bpm: 116, root: 60, scale: [0, 2, 4, 5, 7, 9, 11], chords: [0, 3, 4, 0], bass: 'x...x...', arp: 'x.x.x.x.', snare: 'x.xxx.x.', kick: 'x...x...', lead: 0.18, insts: { arp: 'accordion', lead: 'flute' } }

/** Who feels the finger at the moment. Points are in stage units. */
export interface Hands { down?: (p: Pt) => void; move?: (p: Pt) => void; up?: (p: Pt) => void }

/** What is kept on the device. */
class Memory {
  /** Sessions finished. */
  sessions: number
  /** Whole galleries of captains completed. */
  rings: number
  frames: Costume[]
  last: Costume | null
  constructor(private g: Game) {
    this.sessions = g.load('sessions', 0)
    this.rings = g.load('rings', 0)
    this.frames = g.load<Costume[]>('frames', [])
    this.last = g.load<Costume | null>('last', null)
  }

  /** A captain has had his photo taken. True when he was new; the fourth completes a ring and empties the frames for next time. */
  photo(c: Costume): boolean {
    this.last = c; this.g.save('last', c)
    if (this.frames.includes(c)) return false
    this.frames.push(c)
    if (this.frames.length === 4) { this.frames = []; this.rings++; this.g.save('rings', this.rings) }
    this.g.save('frames', this.frames)
    return true
  }
  /** Called with the first blast of the horn: from here on a child may leave with everything won. */
  finished(): void { this.g.save('sessions', ++this.sessions) }
}

/** Everything the scenes share. */
export class World {
  readonly mem: Memory
  readonly say: Speech
  readonly ship: Ship
  readonly roll: Roll
  readonly trail: Trail
  readonly captain: Captain
  readonly waiter: Waiter
  hands: Hands | null = null
  move: () => Move | null = () => null
  /** What Tipi does when she is tapped. */
  help: () => void = () => {}
  /** What the gallery in the wheelhouse shows. It lags behind the memory while a full set is still being admired. */
  shown: Costume[]
  /** A ring that has been earned but not painted yet. */
  ringDue = false
  /** Tipi has mentioned that there are four captains to be found. */
  toldFour = false
  /** The lighthouse has said its line in this round. */
  greeted = false

  constructor(readonly g: Game, readonly themes: Record<RoomId, Theme>) {
    this.mem = new Memory(g)
    this.say = new Speech(g)
    this.ship = new Ship(g, themes)
    this.trail = new Trail(g, this.ship.layer.trail, () => this.ship.l, r => themes[r])
    this.waiter = new Waiter(g, this.ship)
    this.roll = new Roll(g, this.ship.layer.play)
    this.roll.body.visible = false
    this.captain = new Captain(g, this.ship.layer.top)
    this.captain.root.visible = false
    this.shown = [...this.mem.frames]
    this.ship.setFrames(this.shown); this.ship.setRings(this.mem.rings)
    this.ship.onPlace.add(() => { this.trail.redraw(); this.captain.root.scale = this.ship.l.size; this.captain.place() })
    this.ship.onLighthouse = () => { if (this.greeted || g.isTalking || !this.ship.circling) return; this.greeted = true; this.say.aside(L.fener.again) }
    g.hintAfter = Infinity
    g.nextMove(() => this.move())
    g.onHelp(() => { this.help(); return true })
    g.surface({ down: p => this.hands?.down?.(p), move: p => this.hands?.move?.(p), up: p => this.hands?.up?.(p) })
  }
  readonly doorstep = (): Pt => { const { door, deck } = this.ship.l; return { x: door.x + door.w / 2, y: deck } }
  readonly stage = (): Pt => this.ship.l.stand

  /** A pause in a show. A tap ends it early, but not before half a second has been seen. */
  beat(sec: number): Promise<void> {
    return new Promise(done => {
      const { g } = this, since = g.clock.now
      let over = false
      const end = () => { if (!over) { over = true; this.hands = null; done() } }
      this.move = () => null; this.help = () => {}
      this.hands = { down: () => { const seen = g.clock.now - since; if (seen >= 0.5) end(); else g.after(0.5 - seen, end) } }
      g.after(sec, end)
    })
  }
  /** Waits for a touch on `area` (stage units). The ghost hand helps after three seconds; after six it happens by itself. */
  ask(area: () => Rect, nudge: () => void, line?: string): Promise<void> {
    return new Promise(done => {
      const { g } = this, middle = (): Pt => { const a = area(); return { x: a.x + a.w / 2, y: a.y + a.h / 2 } }
      let still = 0, helped = false, missed = 0
      const end = () => { off(); this.hands = null; this.move = () => null; this.help = () => {}; done() }
      const off = g.tick(dt => {
        still += dt
        if (still > 3 && !helped) { helped = true; nudge(); void g.showHint() }
        if (still > 6) end()
      })
      this.move = () => ({ tap: middle() })
      this.help = () => { if (line) this.say.answer(line); nudge(); void g.showHint(); helped = true; still = 0 }
      this.hands = { down: p => {
        if (inside(p, area(), 12) || ++missed > 4) end()
        else { still = Math.min(still, 2); nudge() }
      } }
    })
  }
  /** Every room salutes, the ring paints itself round the funnel and the frames are empty again. */
  paintRing(): void {
    if (!this.ringDue) return
    this.ringDue = false
    this.ship.setRings(this.mem.rings, true)
    this.g.sfx('magic')
    this.ship.hopFrames(() => true)
    for (const r of ROOMS) { const p = this.ship.cabins[r].person; void p.root.hop(22, 0.4) }
    this.g.after(0.8, () => { this.shown = [...this.mem.frames]; this.ship.setFrames(this.shown) })
  }
}
/** The tea kitchen is always below the loo; everybody else moves house for every session. */
export const berths = (g: Game, first: boolean): Record<RoomId, Theme> => {
  const rest = THEMES.slice(1), mixed = first ? rest : g.rnd.shuffle(rest)
  return Object.fromEntries(ROOMS.map((r, i) => [r, i ? mixed[i - 1] : 'cay'])) as Record<RoomId, Theme>
}
