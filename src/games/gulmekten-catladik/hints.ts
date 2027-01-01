import type { Game, Move } from '../../kit'
import type { Board, DropInfo } from './board'
import { layout } from './layout'
import { L } from './lines'
import type { Talk } from './speech'

/**
 * How long a child may think before help comes, in seconds without a touch or since the last drop.
 * `look`: an earlier nudge that only shows who is still unhappy.
 */
export interface Patience { idle: number; drop: number; misses: number; taps: number; look?: number }
export const QUICK: Patience = { idle: 6.5, drop: 10, misses: 2, taps: 3 }
const THINK: Patience = { idle: 22, drop: 30, misses: 3, taps: 7, look: 11 }
const DEEP: Patience = { idle: 26, drop: 36, misses: 4, taps: 9, look: 13 }
export const patienceAt = (step: number): Patience => [QUICK, THINK, DEEP][step - 1] ?? DEEP

/** The ghost hand of rounds 1–4. It shows the first drop of the shortest win, and Tipi's line fits the nut in the hand. */
export class Hints {
  /** The child asked for the hand, or missed until it came. Waiting for it by doing nothing doesn't count. */
  asked = false
  private on = false
  private patience = QUICK
  private line = ''
  /** The round's own line is the better one for every drop (bedtime, Leblebi last). */
  private always = false
  private idle = 0
  private sinceDrop = 0
  private taps = 0
  private misses = 0
  private looked = false
  private soft = false

  constructor(private g: Game, private board: Board, private talk: Talk) {
    g.hintAfter = Infinity
    g.nextMove(() => this.move())
    g.onHelp(() => this.help())
    board.onTap = () => { if (this.on && ++this.taps >= this.patience.taps) this.hand(false) }
    g.tick(dt => this.watch(dt))
  }
  start(patience: Patience, line: string, always = false): void {
    Object.assign(this, { on: true, patience, line, always, idle: 0, sinceDrop: 0, taps: 0, misses: 0, looked: false, soft: false, asked: false })
  }
  stop(): void { this.on = false }

  move(): Move | null | false {
    const { board } = this
    if (!this.on || board.locked || board.held) return null
    const s = board.best()
    return s && board.nuts[s.nut].arrived && { drag: [board.nuts[s.nut].sprite, layout(this.g).hollows[s.to]] }
  }
  dropped(d: DropInfo): void {
    this.sinceDrop = this.taps = 0; this.looked = this.soft = false
    if (!this.on) return
    if (d.better) { this.misses = 0; return }
    this.g.miss(undefined, { quiet: true }); this.g.hit() // The kit would show its hand after two; here it depends on the step.
    if (++this.misses >= this.patience.misses) { this.misses = 0; this.g.after(1.4, () => this.hand(true)) }
  }
  private watch(dt: number): void {
    if (!this.on || this.board.locked || this.board.left <= 0 && !this.move()) { this.idle = this.sinceDrop = 0; return }
    if (this.g.input.busy) { this.idle = 0; return }
    this.idle += dt; this.sinceDrop += dt
    const { idle, drop, look } = this.patience
    if (look && !this.looked && this.idle > look) { this.looked = true; this.board.showUnhappy() }
    if (this.idle > idle || this.sinceDrop > drop) this.hand(false)
  }
  /** Tipi was tapped. While there is something to think about, the first tap only shows who needs help. */
  private help(): boolean {
    if (!this.on) return false
    if (this.patience.look && !this.soft) { this.soft = true; this.board.showUnhappy(); this.talk.task(this.sayFor()) } else this.hand(true)
    return true
  }
  /** Its nut hops twice towards the hollow, then the hand comes. */
  hand(asked: boolean): void {
    this.idle = -5; this.sinceDrop = -5; this.taps = 0
    const s = this.on && !this.board.locked && !this.board.held ? this.board.best() : null
    if (!s) return
    this.asked ||= asked
    const n = this.board.nuts[s.nut], to = layout(this.g).hollows[s.to], side = Math.sign(to.x - n.sprite.center().x) || 1
    this.talk.task(this.sayFor())
    void n.sprite.hop(30, 0.34).then(() => { void n.sprite.hop(30, 0.34); void this.g.showHint() })
    void this.g.tween(n.body, { rot: side * 13 }, { d: 0.2 }).then(() => this.g.tween(n.body, { rot: 0 }, { d: 0.4, delay: 0.3 }))
  }
  private sayFor(): string {
    const { board } = this, s = board.best(), t = L.tipi
    if (this.always || !s) return this.line
    const n = board.nuts[s.nut], other = board.at(s.to), beside = (kind: string) => board.nuts.some(m => m.kind === kind && m !== n && board.touches(m, s.to))
    if (other && other !== n) return t.swap
    if (n.kind === 'badem') return t.moveBadem
    const kestane = board.nuts.find(m => m.kind === 'kestane')
    if (kestane?.mood === 'sad' && (n.kind === 'findik' || n.kind === 'kestane')) return t.kestane
    if (kestane?.mood === 'calm' && n.kind !== 'kestane' && beside('kestane')) return t.nowLaugh
    if (beside('ceviz')) return t.ceviz
    if (n.kind === 'fistik' && n.seat < 6) return t.join
    return this.line
  }
}
