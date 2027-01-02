import type { Move } from '../../kit'
import { TWICE } from './machine'
import { THINGS } from './things'
import { framed } from './still'
import { spell, type Thing } from './words'
import type { World } from './world'

/** What the child is being led to: one letter in the gap, another word ending, or no letter at all. */
export type Goal = { do: 'letter'; word: Thing } | { do: 'ending' } | { do: 'empty' }
export interface Led {
  goal: () => Goal | null
  /** What the ghost hand shows and the line that goes with it. */
  move: () => Move | null
  line: () => string | null
  /** What Tipi says when he is tapped, where that changes with every move. Null: what he said last still holds. */
  task?: () => string | null
  /** Gives the helper of a riddle away, faintly. True if there was something to tell. */
  tell?: () => boolean
  /** Nobody waits for anything: only the hand may help, nothing turns round. */
  loose?: boolean
  /** Changes the word ending. */
  spin?: () => void
  /** A block had to be turned round. */
  turned?: () => void
  /** Seconds of quiet before the hand comes. */
  after?: () => number
  /** True: show the very first move now, whoever is talking. */
  early?: () => boolean
}

/** Helps in steps: the hand, the picture on the back of the right block, and at last the next touch does it. */
export class Guide {
  private led: Led | null = null
  /** 0 nothing, 1 the hand has been shown, 2 the block has turned round, 3 it leans over the gap. */
  private level = 0
  private turns = 0
  private since = 0
  /** Seconds since this task began. After a while the steps come faster. */
  private spent = 0
  private get late(): boolean { return this.spent > 45 }
  private others = 0
  private counted = false
  private key = ''
  private nextTurn = 0
  /** How often the hand has shown this step, and how many steps ago the line that goes with it was said. */
  private hands = 0
  private mute = 9
  /** How quiet it was when the hand came last. */
  private shownAt = 0
  /** When the job was finished for the child. */
  private doneAt = -9
  constructor(private w: World) {
    const { g } = w
    g.hintAfter = Infinity
    g.tick(dt => this.tick(dt))
    // Tipi was tapped. In the middle of a show the hand has nothing to point at: it comes later by itself.
    g.onHelp(() => { w.say.task = this.led?.task?.() ?? w.say.task; if (this.level < 2 && !this.led?.move()) w.say.repeat(); else this.stronger(); if (!g.isTalking) w.say.repeat(); return true })
    // A second tap right behind the one that did it must not undo it.
    w.helped = () => g.clock.now - this.doneAt < TWICE || this.finish()
  }
  /** A new task: whatever quiet there was belongs to the old one. */
  lead(led: Led | null): void { this.led = led; this.reset(); this.turns = 0; this.spent = 0; this.counted = false; this.w.quiet = 0 }
  private reset(): void { this.level = 0; this.since = 0; this.others = 0; this.nextTurn = 0; this.hands = 0 }
  /** A word has come up. `wanted`: it was a step in the right direction. */
  word(wanted: boolean): void { this.since = 0; if (wanted) this.reset(); else this.others++ }

  private tick(dt: number): void {
    const { w, led } = this, goal = led?.goal()
    if (!led || !goal) { this.key = ''; return }
    this.spent += dt
    const key = goal.do + (goal.do === 'letter' ? goal.word : '')
    if (key !== this.key) { this.key = key; this.level = this.hands = 0; this.nextTurn = 0; this.mute = 9 }
    // Whoever taps everything at once never has a quiet moment: his next touch does it.
    if (this.others >= 6 && !led.loose && this.level < 3) { this.level = 3; if (goal.do === 'letter') w.machine.lean(spell(goal.word).letter!) }
    if (led.early?.() && !this.hands) { this.level = this.hands = 1; void w.g.showHint(); return }
    if (w.isBusy || w.g.input.busy) return
    if (!w.g.isTalking) this.since += dt
    const first = led.after?.() ?? 6
    if (led.loose) {
      if (w.quiet < this.shownAt) this.shownAt = 0
      if (w.quiet - this.shownAt > first) { this.hand(); this.shownAt = w.quiet }
      return
    }
    if (this.level < 1 && w.quiet > first) { this.hand(); return }
    // The very first move of the evening is shown early, and once more.
    if (first < 3 && this.level === 1 && this.hands === 1 && w.quiet > first + 5) { this.hand(); return }
    if (this.level < 2 && (w.quiet > 12 || this.since > (this.late ? 9 : 20) || this.others >= (this.late ? 1 : 2))) { this.stronger(); return }
    if (this.level >= 2) { this.nextTurn -= dt; if (this.nextTurn <= 0) this.turn(goal) }
  }
  private hand(): void {
    const { w } = this, line = w.say.quiet && this.led?.line()
    this.level = Math.max(1, this.level); this.hands++
    if (line) { if (!w.say.fresh(line)) w.say.now(line); this.mute = 0 }
    void w.g.showHint()
  }
  /** Tipi was tapped, or the hand was not enough. */
  private stronger(): void {
    const { led, w } = this, goal = led?.goal()
    if (!led || !goal) { w.say.repeat(); return }
    if (this.level < 1 || led.loose) { this.level = 1; w.say.repeat(); void w.g.showHint(); return }
    if (led.tell?.()) { this.since = 0; this.others = 0; w.quiet = 0; void w.g.showHint(); return }
    if (this.level < 2) { this.level = 2; this.nextTurn = 0; return }
    w.say.repeat(); this.nextTurn = 0
  }
  /** One step of the strong help, every six seconds. With every second one somebody says again what it is all about. */
  private turn(goal: Goal): void {
    const { w, led } = this, { g, machine } = w
    this.nextTurn = 6
    this.turns++
    if (this.turns > (this.late ? 0 : 2)) this.level = 3
    if (goal.do === 'ending') { void machine.endingSprite.pop(1.1); void g.showHint(); if (++this.mute > 2 && w.say.quiet) { this.mute = 0; w.say.soon(led!.line() ?? '', 1) } return }
    if (!this.counted) { this.counted = true; led!.turned?.() }
    const speaks = this.turns % 2 === 0
    if (goal.do === 'empty') {
      const s = machine.gapSprite
      void s.to({ rot: this.level > 2 ? 24 : 0 }, { d: 0.3, ease: 'back' }); void s.wobble(18); w.snd.tok(0.5)
      if (speaks && w.say.quiet) { const line = this.turns % 4 ? null : led!.line(); if (line) w.say.now(line); else w.say.repeat() }
      if (this.level < 3 || !speaks) void g.showHint()
      return
    }
    if (speaks && w.say.quiet) w.say.repeat()
    const letter = spell(goal.word).letter!
    w.snd.letter(letter)
    if (this.level > 2) { machine.lean(letter); if (!speaks) g.after(0.6, () => { if (this.level > 2) void g.showHint() }); return }
    machine.showBack(letter, framed(THINGS[goal.word], [], 88, 84, { middle: true }))
    g.after(2, () => machine.showBack(letter, null))
  }
  /** The block hangs over the gap: whatever is touched now lets it drop. The same goes for the reel. */
  private finish(): boolean {
    const goal = this.led?.goal()
    if (this.level < 3 || !goal) return false
    const { machine } = this.w
    this.reset(); this.doneAt = this.w.g.clock.now
    if (goal.do === 'ending') this.led?.spin?.()
    else if (goal.do === 'empty') machine.eject(true)
    else { const l = spell(goal.word).letter!; if (machine.letter !== l) machine.insert(l, 0.2) }
    return true
  }
}
