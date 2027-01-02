import type { Game, Move } from '../../kit'
import { L } from './lines'
import { type Drawing, towards } from './plans'
import type { Still } from './still'
import type { DropResult, Piece, Wall } from './wall'

/** What is going on, as far as help is concerned. */
export type Task =
  | { kind: 'none' }
  /** Get everybody whole. `first`: the very first drag of all, shown early. */
  | { kind: 'fix'; first?: boolean }
  /** Whatever a later scene needs: its own next move and its own answer to Tipi and to a long pause. */
  | { kind: 'scene'; next: () => Move | null; help: () => void; idle?: { after: number; fn: () => void } }

/**
 * The one order of help: everyone whole, then the drawing, then Naciye. First the wall gives a sign
 * of its own, and only later the hand shows the move. A pause or fruitless drops bring both.
 */
export class Guide {
  task: Task = { kind: 'none' }
  drawing: Drawing | null = null
  private idle = 0
  private level = 0
  private drops = 0
  /** How often the hand came by itself; it only speaks every third time. */
  private hands = 0
  /** The opener pokes and slips again and again: the hand comes as soon as the finger rests. */
  private owed = false
  private spoke = -99
  private forced: Move | null = null
  private cancel: (() => void) | null = null
  /** After too many fruitless drops a sign is on its way: nobody starts a remark that it would cut off. */
  due = false

  /** `canThrow`: everybody is whole and Naciye has raised her pan. */
  constructor(private g: Game, private wall: Wall, private still: Still, private canThrow: () => boolean) {
    g.hintAfter = Infinity
    g.nextMove(() => this.forced ?? this.next())
    g.onHelp(() => { this.help(); return true })
    g.tick(dt => { if (this.g.input.busy) this.touched(); else this.wait(dt) })
  }
  set(task: Task): void { this.task = task; this.idle = 0; this.level = 0; this.drops = 0; this.hands = 0; this.owed = false; this.cancel?.() }
  touched(): void { this.idle = 0; this.level = 0; this.cancel?.() }
  /** Anything that was tried without a join. While there are legs to find, a mere touch is half a try; on the very first screen it counts in full. */
  dropped(r: DropResult): void {
    const { task, g } = this, before = this.drops
    if (task.kind !== 'fix') return
    if (r === 'join') { this.drops = 0; this.owed = false; return }
    this.drops += r === 'home' && !task.first && this.unfinished() ? 0.5 : 1
    if (task.first) {
      if (this.drops < 3) return
      this.drops = 0; this.owed = true
      // Words reach also a child whose finger never rests.
      if (g.clock.now - this.spoke > 8) { this.spoke = g.clock.now; void g.say(L.tipi.swap, { queue: true, still: () => this.task === task }) }
      return
    }
    if (before < 4 && this.drops >= 4) this.soon(() => this.sign())
    if (this.drops >= 6) { this.drops = 2; this.soon(() => this.hand()) }
  }
  private soon(fn: () => void): void { this.due = true; this.g.after(0.9, () => { this.due = false; fn() }) }
  /** Help that comes by itself speaks only as long as somebody seems to be there; the signs and the hand go on. */
  tell(line: string): void { if (this.still.sec < 45) void this.g.say(line) }
  /** Show one particular move with the ghost hand. */
  demo(m: Move | null): void { this.forced = m; void this.g.showHint(); this.forced = null }

  private next(): Move | null {
    const { task, wall } = this
    if (task.kind === 'none') return null
    if (task.kind === 'scene') return task.next()
    if (wall.locked || !wall.calm) return null
    const p = this.unfinished()
    if (p) return { drag: [p.s.sprite, wall.find(p.who, 'legs')!.s.sprite] }
    return this.canThrow() ? this.plan() ?? { tap: wall.find('naciye')!.s.sprite } : null
  }
  /** A body that still looks for its legs. */
  private unfinished(): Piece | undefined { return this.wall.pieces.find(p => p.part === 'body') }
  private plan(): Move | null { const d = this.drawing; return d && !d.done ? towards(d.plan, this.wall) : null }

  /** Both steps wait longer in black and white, where a child has to watch, and twice as long over a drawing. */
  private get pace(): [number, number] {
    const { task, wall } = this
    if (task.kind !== 'fix') return [Infinity, Infinity]
    if (task.first) return [Infinity, 3]
    if (this.unfinished()) return wall.bw ? [11, 19] : [6, 12]
    return this.plan() ? [12, 24] : [Infinity, 3]
  }
  /** Help that comes by itself lets everybody finish first. */
  private wait(dt: number): void {
    const { task } = this, quiet = !this.g.isTalking
    if (this.g.input.frozen || !this.next()) return
    this.idle += dt
    if (task.kind === 'scene') { if (task.idle && quiet && this.idle > task.idle.after) { this.idle = 0; task.idle.fn() } return }
    if (this.owed && this.idle > 0.9) { this.owed = false; this.idle = -2; this.hand(false); return }
    const [a, b] = this.pace
    if (quiet && this.level === 0 && this.idle > a) { this.level = 1; this.sign() }
    if (quiet && this.idle > b) { this.level = 0; this.idle = -3; this.hand(this.hands++ % 3 === 0) }
  }
  /** Step 1: the halves of one person hop together, or the drawing flutters. */
  private sign(): void {
    const { g, wall, task } = this, p = this.unfinished()
    if (task.kind !== 'fix' || !this.next() || g.input.busy) return
    if (p) { wall.hopTogether(p.who); g.after(0.6, () => { if (!g.input.busy) wall.hopTogether(p.who) }); this.tell(L.tipi.same); return }
    if (!this.plan()) { this.hand(); return }
    this.drawing!.flutter(); wall.lightColumn(wall.cols - 1, true)
    g.after(1.6, () => wall.lightColumn(wall.cols - 1, false))
    this.tell(L.tipi.last)
  }
  /** Step 2: the hand shows it. */
  private hand(aloud = true): void {
    const { g, task } = this, m = this.next()
    if (task.kind !== 'fix' || !m || g.input.busy) return
    if (aloud) { this.spoke = g.clock.now; this.tell(task.first ? L.tipi.swap : 'tap' in m ? L.tipi.pan : L.tipi.here) }
    void g.showHint()
  }
  private help(): void {
    const { task, g } = this
    this.idle = 0; this.still.touched()
    if (task.kind === 'scene') { task.help(); return }
    if (task.kind !== 'fix' || !this.next()) return
    if (task.first || (!this.unfinished() && !this.plan())) { this.answer(); return }
    this.sign()
    this.cancel?.()
    // Three seconds later, or as soon as Tipi has finished.
    const then = () => { if (g.isTalking) off = g.after(0.2, then); else this.answer() }
    let off = g.after(3, then)
    this.cancel = () => { off(); this.cancel = null }
  }
  /** The hand that was asked for. The next one that comes by itself takes its time and stays silent: this has just been said. */
  private answer(): void { this.hand(); this.level = 0; this.idle = -3; this.hands = 1 }
}
