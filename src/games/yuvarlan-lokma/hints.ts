import type { Move } from '../../kit'
import type { Bench, IdeaName } from './bench'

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
  /** What to show next, whatever else would be possible. */
  private wanted: IdeaName | null = null
  /** How long he has been showing off. */
  busy = 0
  constructor(private bench: Bench) {
    bench.g.hintAfter = Infinity // the kit's own clock knows nothing about lines
    bench.g.onHelp(() => { this.help(); return true })
    bench.g.nextMove(() => this.showing ?? this.next())
  }
  /** What the child (or the test robot) would best do now. */
  private next(): Move | null {
    const b = this.bench
    return !b.idle || (b.acting && this.busy < 2.2) ? null : b.ideas()[0]?.move ?? null
  }
  /** Thinking ahead takes longer: nobody is hurried while one roll could still do it all. Who has nothing left to lay out sees soon how it goes on. */
  private pause(): number {
    const b = this.bench, sec = b.stand.hasSieve && b.serving.wishes > 1 ? 12 : b.shelfReady && !b.onShelf.length && !b.lying.length ? 4.8 : 6.5
    return this.rung > 3 ? sec * 1.7 : sec
  }
  start(sec = this.pause(), wanted: IdeaName | null = null): void { this.left = sec; this.wanted = wanted }
  touched(): void { this.rung = 0; this.left = Infinity; this.wanted = null }
  tick(dt: number): void {
    const b = this.bench
    this.busy = b.acting ? this.busy + dt : 0
    if (!b.idle || b.acting) return
    this.left -= dt
    if (this.left <= 0) { this.show(); this.start() }
  }
  private help(): void { this.bench.counter.remind(2); this.show(); this.start() }
  private show(): void {
    const ideas = this.bench.ideas(), idea = ideas.find(i => i.name === this.wanted) ?? ideas[this.rung % Math.max(1, ideas.length)]
    if (!idea) return
    if (!this.wanted) this.rung++
    if (idea.name === 'tug') this.tugShown = true
    // While somebody is speaking the hand alone has to do.
    if (!this.bench.talk.busy) this.bench.talk.say('tipi', idea.line)
    this.ghost(idea.move)
  }
  showLift(): void { this.ghost(this.bench.liftIdea().move); this.start() }
  private ghost(move: Move): void {
    this.showing = move
    void this.bench.g.showHint() // asks for the move at once
    this.showing = null
  }
}
