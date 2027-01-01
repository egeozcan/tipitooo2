import type { Move } from '../../kit'
import type { Bench } from './bench'

/**
 * Help for a child who is stuck: after a while without a touch, or when Tipi is tapped, the line and the ghost hand for
 * the first idea that applies, then the next one, and so on. A touch starts the ladder again.
 */
export class Hints {
  /** "Pull it off" is shown once per guest: some children like it where it is. */
  tugShown = false
  private rung = 0
  private left = Infinity
  private showing: Move | null = null
  constructor(private bench: Bench) {
    bench.g.hintAfter = Infinity // the kit's own clock knows nothing about lines
    bench.g.onHelp(() => { this.help(); return true })
    bench.g.nextMove(() => this.showing ?? this.next())
  }
  /** What the child (or the test robot) would best do now. */
  private next(): Move | null {
    const b = this.bench
    return !b.idle || (b.acting && this.left > this.pause() - 2.6) ? null : b.ideas()[0]?.move ?? null
  }
  newGuest(): void { this.tugShown = false }
  /** Thinking ahead takes longer: nobody is hurried while one roll could still do it all. */
  private pause(): number { const b = this.bench; return b.stand.hasSieve && b.serving.wishes > 1 ? 12 : 6.5 }
  start(sec = this.pause()): void { this.left = sec }
  touched(): void { this.rung = 0; this.left = Infinity }
  tick(dt: number): void {
    const b = this.bench
    if (!b.idle || b.acting) return
    this.left -= dt
    if (this.left <= 0) { this.show(); this.start() }
  }
  private help(): void { this.bench.counter.remind(2); this.show(); this.start() }
  private show(): void {
    const ideas = this.bench.ideas(), idea = ideas[this.rung % Math.max(1, ideas.length)]
    if (!idea) return
    this.rung++
    if (idea.name === 'tug') this.tugShown = true
    this.bench.talk.say('tipi', idea.line)
    this.ghost(idea.move)
  }
  showLift(): void { this.ghost(this.bench.liftIdea().move); this.start() }
  private ghost(move: Move): void {
    this.showing = move
    void this.bench.g.showHint() // asks for the move at once
    this.showing = null
  }
}
