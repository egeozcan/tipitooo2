import type { Game, Move } from '../../kit'
import { L } from './lines'
import { type Drawing, same, outcome, towards } from './plans'
import type { Piece, Wall } from './wall'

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
  /** After two landed plans the drawing also shows the way. */
  path = false
  private idle = 0
  private level = 0
  private drops = 0
  /** How often the hand came by itself; it only speaks every third time. */
  private hands = 0
  private forced: Move | null = null
  private cancel: (() => void) | null = null

  /** `canThrow`: everybody is whole and Naciye has raised her pan. */
  constructor(private g: Game, private wall: Wall, private canThrow: () => boolean) {
    g.hintAfter = Infinity
    g.nextMove(() => this.forced ?? this.next())
    g.onHelp(() => { this.help(); return true })
    g.tick(dt => { if (this.g.input.busy) this.touched(); else this.wait(dt) })
  }
  set(task: Task): void { this.task = task; this.idle = 0; this.level = 0; this.drops = 0; this.hands = 0; this.cancel?.() }
  touched(): void { this.idle = 0; this.level = 0; this.cancel?.() }
  dropped(joined: boolean): void {
    if (joined) { this.drops = 0; return }
    this.drops++
    if (this.drops === 4) this.g.after(0.9, () => this.sign())
    if (this.drops >= 6) { this.drops = 3; this.g.after(0.9, () => this.hand()) }
  }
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
  private plan(): Move | null { const d = this.drawing; return d && !same(d.plan, outcome(this.wall), this.path) ? towards(d.plan, this.wall, this.path) : null }

  /** Both steps wait longer in black and white, where a child has to watch, and twice as long over a drawing. */
  private get pace(): [number, number] {
    const { task, wall } = this
    if (task.kind !== 'fix') return [Infinity, Infinity]
    if (task.first) return [Infinity, 3]
    if (this.unfinished()) return wall.bw ? [11, 19] : [6, 12]
    return this.plan() ? [12, 24] : [Infinity, 3]
  }
  private wait(dt: number): void {
    const { task } = this
    if (this.g.input.frozen || !this.next()) return
    this.idle += dt
    if (task.kind === 'scene') { if (task.idle && this.idle > task.idle.after) { this.idle = 0; task.idle.fn() } return }
    const [a, b] = this.pace
    if (this.level === 0 && this.idle > a) { this.level = 1; this.sign() }
    if (this.idle > b) { this.level = 0; this.idle = -3; this.hand(this.hands++ % 3 === 0) }
  }
  /** Step 1: the halves of one person hop together, or the drawing flutters. */
  private sign(): void {
    const { g, wall, task } = this, p = this.unfinished()
    if (task.kind !== 'fix' || !this.next() || g.input.busy) return
    if (p) { wall.hopTogether(p.who); g.after(0.6, () => { if (!g.input.busy) wall.hopTogether(p.who) }); void g.say(L.tipi.same); return }
    if (!this.plan()) { this.hand(); return }
    this.drawing!.flutter(); wall.lightColumn(wall.cols - 1, true)
    g.after(1.6, () => wall.lightColumn(wall.cols - 1, false))
    void g.say(L.tipi.last)
  }
  /** Step 2: the hand shows it. */
  private hand(aloud = true): void {
    const { g, task } = this, m = this.next()
    if (task.kind !== 'fix' || !m || g.input.busy) return
    if (aloud) void g.say(task.first ? L.tipi.swap : 'tap' in m ? L.tipi.pan : L.tipi.here)
    void g.showHint()
  }
  private help(): void {
    const { task, g } = this
    this.idle = 0
    if (task.kind === 'scene') { task.help(); return }
    if (task.kind !== 'fix' || !this.next()) return
    if (task.first || (!this.unfinished() && !this.plan())) { this.hand(); return }
    this.sign()
    this.cancel?.()
    const off = g.after(3, () => this.hand())
    this.cancel = () => { off(); this.cancel = null }
  }
}
