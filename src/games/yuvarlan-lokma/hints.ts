import type { Move, Pt } from '../../kit'
import type { Bench } from './bench'
import { layoutOf } from './layout'
import { L } from './lines'
import { type Part, partAt, spotsOf } from './parts'
import type { Thing } from './thing'

type IdeaName = 'push' | 'tug' | 'carry' | 'lift'
interface Idea { name: IdeaName; line: string; move: Move }

/**
 * Help for a child who is stuck: after a while without a touch, or when Tipi is tapped, the line and the ghost hand for
 * the first idea that applies, then the next one, and so on. A touch starts the ladder again.
 */
export class Hints {
  /** "Pull it off" is shown once per guest: some children like it where it is. */
  tugShown = false
  /** How long he has been showing off. */
  busy = 0
  private rung = 0
  private left = Infinity
  private showing: Move | null = null
  private said = ''
  /** What to show next, whatever else would be possible. */
  private wanted: IdeaName | null = null

  constructor(private bench: Bench) {
    bench.g.hintAfter = Infinity // the kit's own clock knows nothing about lines
    bench.g.onHelp(() => { this.help(); return true })
    bench.g.nextMove(() => this.showing ?? this.next())
  }
  /** What the child (or the test robot) would best do now. */
  private next(): Move | null {
    const b = this.bench
    return !b.idle || (b.acting && this.busy < 2.2) ? null : this.ideas()[0]?.move ?? null
  }

  // ------------------------------------------------------------------ when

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
    // A thumb has come to rest on the glass: that, too, is waiting, and the seconds it took to find out count.
    if (this.left === Infinity) this.start(Math.max(1.5, this.pause() - 3))
    this.left -= dt
    if (this.left <= 0) { this.show(); this.start() }
  }
  private help(): void { this.said = ''; this.bench.counter.remind(2); this.show(); this.start() }
  private show(): void {
    const ideas = this.ideas(), idea = ideas.find(i => i.name === this.wanted) ?? ideas[this.rung % Math.max(1, ideas.length)]
    if (!idea) return
    if (!this.wanted) this.rung++
    if (idea.name === 'tug') this.tugShown = true
    // While somebody is speaking, or when it has just been said, the hand alone has to do.
    if (!this.bench.talk.busy && (idea.line !== this.said || this.rung % 3 === 0)) { this.said = idea.line; this.bench.talk.say('tipi', idea.line) }
    this.ghost(idea.move)
  }
  showLift(): void { this.ghost(this.lift().move); this.start() }
  private ghost(move: Move): void {
    this.showing = move
    void this.bench.g.showHint() // asks for the move at once
    this.showing = null
  }

  // ------------------------------------------------------------------ what

  /** Everything that makes sense right now, best first. */
  private ideas(): Idea[] {
    const b = this.bench, { guest } = b
    if (b.mode !== 'rest' || b.closed || (b.rolled && !b.shelfReady && !b.lying.length)) return []
    const out: Idea[] = [], shelf = b.shelfReady ? b.onShelf.find(t => t.wished) ?? b.onShelf[0] : undefined
    const golden = b.stand.hasSieve, wrong = guest.worn.map(w => w.thing as Thing).find(t => t.wished)
    if (golden && shelf) out.push(this.carry(shelf))
    if (b.lying.length || (!b.rolled && !guest.worn.length)) out.push(this.push())
    if (wrong && !this.tugShown) out.push(this.tug(wrong))
    if (shelf && !golden) out.push(this.carry(shelf))
    if (guest.worn.length && b.shelfReady) out.push(this.lift())
    return out.length ? out : [this.push()]
  }
  private push(): Idea {
    const b = this.bench, c = b.guest.centre()
    return { name: 'push', line: b.lying.length ? L.tipi.roll : b.serving.prints ? L.tipi.start : L.tipi.noPrints, move: { drag: [c, { x: layoutOf(b.g).spots[4 - b.end], y: c.y }] } }
  }
  private carry(t: Thing): Idea {
    return { name: 'carry', line: L.tipi.shelf, move: { drag: [{ x: t.sprite.x, y: t.sprite.y + t.size.mid * t.sprite.sx }, this.inHisWay(t)] } }
  }
  private tug(t: Thing): Idea {
    const part = t.place.at === 'worn' ? t.place.part : 'head', b = this.bench, l = layoutOf(b.g)
    // It has gone wrong once: now he may see where it belongs.
    const right = spotsOf(b.guest.pose, t.wish!).find(i => i !== b.end) ?? 4 - b.end
    return { name: 'tug', line: L.tipi.tug, move: { drag: [...this.pullOff(part), { x: l.spots[right], y: l.ground - 24 }] } }
  }
  private lift(): Idea {
    const { guest, stand, g } = this.bench, c = guest.centre()
    return { name: 'lift', line: L.tipi.lift, move: { drag: [c, { x: c.x, y: layoutOf(g).catchY - 30 }, { x: stand.group.x, y: stand.group.y - 10 }] } }
  }
  /** On the print it is wished for. If that has faded: anywhere, without giving the answer away. */
  private inHisWay(t: Thing): Pt {
    const b = this.bench, l = layoutOf(b.g), { pose } = b.guest, print = t.wished ? b.counter.spotWith(t.wish!) : -1
    const taken = new Set(b.lying.map(o => (o.place as { i: number }).i)), others = new Set(b.things.filter(o => o.wished && o !== t).map(o => o.wish))
    const free = [1, 2, 3, 4 - b.end].filter(i => !taken.has(i))
    const i = print >= 0 && print !== b.end ? print : free.find(i => !others.has(partAt(pose, i)) && !b.guest.wears(partAt(pose, i))) ?? free[0] ?? 2
    return { x: l.spots[i], y: l.ground - 24 }
  }
  /** From a worn thing to where it has come off: away from him, along the counter from under him, or up when the edge of the stage is in the way. */
  pullOff(part: Part): Pt[] {
    const { guest, g, end } = this.bench, a = guest.thingPoint(part), id = guest.wears(part)?.id
    const onStage = (p: Pt) => ({ x: Math.min(g.W - 14, Math.max(14, p.x)), y: Math.min(g.H - 14, Math.max(132, p.y)) })
    const from = onStage(a), to = onStage(guest.partPoint(part, 190))
    if (part === 'face' && (id === 'glasses' || id === 'moustache')) return [from, onStage({ x: a.x, y: a.y + 84 })]
    if (part === guest.pose.rest) return [from, { x: from.x + (end ? -150 : 150), y: from.y }]
    return Math.hypot(to.x - from.x, to.y - from.y) > 84 ? [from, to] : [from, onStage({ x: from.x, y: from.y - 110 })]
  }
}
