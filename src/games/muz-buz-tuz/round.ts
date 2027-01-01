import type { Move } from '../../kit'
import type { Actor } from './actor'
import { missing, wantedOf, type Order } from './bubble'
import type { Goal, Guide } from './guide'
import { L } from './lines'
import type { Memory, RoundPlan } from './memory'
import { isLump, spell, wordOf, type Letter, type Lump, type Thing, type Wish, type Word } from './words'
import { type Mode, type World } from './world'

/** A line for everything that joins a pile; three pairs have one of their own. */
export function pileLine(newest: Thing, all: readonly Thing[]): string {
  const { golden, piles } = L.tipi
  for (const [line, a, b] of [[golden.tuzbuz, 'tuz', 'buz'], [golden.filzil, 'fil', 'zil'], [golden.şalsal, 'şal', 'sal']] as const)
    if ((newest === a && all.includes(b)) || (newest === b && all.includes(a))) return line
  return piles[newest]
}

/** So many words in one round mean tapping at random: then the right one counts at once, without having to stand for a while. */
const HASTY = 8

/**
 * One guest with one need. A single thing is a wish; two or three things from different word endings are an act, and they
 * stay on the podium until all are there. Everything else happens to Zühtü.
 */
export class Round implements Mode {
  private order: Order | null = null
  /** Stands on the podium, but not yet long enough to count. */
  private trial: Thing | null = null
  private seen = new Set<Word>()
  private swaps = 0
  /** When the first word of this round came. */
  private began = 0
  private heard = false
  private granted = false
  private moons = 0
  private over = false
  constructor(private w: World, private guide: Guide, private mem: Memory, private plan: RoundPlan) {}
  private get isAct(): boolean { return this.plan.act.helpers.length > 0 }

  /** Plays it from the new letters to the happy guest. */
  async play(): Promise<void> {
    const { w, plan, guide, mem } = this, { g, machine: m } = w, first = plan.act.endings[0]
    w.mode = this
    this.lead()
    const spins = m.ending !== first && !plan.play
    w.say.task = spins ? L.tipi.guide.turned : ''
    // An act begins with an empty podium, and nothing that stands there may be read with the wrong ending.
    if (spins || this.isAct) { if (m.letter) { m.eject(true); await g.wait(0.3) } w.sink() }
    if (spins) {
      await this.letGo()
      void m.spin(first, plan.letters(first))
      w.say.now(L.tipi.guide.turned)
      await g.wait(0.7)
    } else if (!plan.play) { await this.letGo(); m.add(plan.letters(first)) }
    mem.meet(first)
    if (plan.open) m.insert(plan.open, 0.3)
    if (plan.play) {
      w.say.invite(L.tipi.guide.start)
      // Somebody who can't stop swapping keeps what he has made, and the guest joins in.
      if (await this.tryOut()) {
        // The moon stays: it would only come down again.
        if (m.letter) m.eject(true)
        w.calm()
        await g.wait(0.2)
      }
      m.tidy()
    }
    await this.ask()
    await g.until(() => this.over)
    guide.lead(null)
    await this.untried()
  }
  private lead(): void { this.guide.lead({ goal: () => this.goal(), move: () => this.move(), line: () => this.line(), tell: () => this.tell(), spin: () => this.ending(), turned: () => this.mem.turned++, after: () => (this.order ? 6 : this.tried.length ? 4.5 : 1.5), early: () => !!this.plan.play && !this.w.touches && this.w.curtain.openFor > 1.5 }) }
  /** Until nobody holds a block. */
  private async letGo(): Promise<void> { const { w } = this; if (w.machine.held) await w.g.until(() => !w.machine.held) }

  /**
   * No task yet: both letters once, and a little more if the child likes it. However long it takes, the newest thing has its
   * whole show first. True: everything has been seen and may go. False: new things keep coming and nobody waits for the end.
   */
  private async tryOut(): Promise<boolean> {
    const { w, plan } = this, { g } = w, all = plan.letters(plan.act.endings[0]).length
    const since = () => (this.seen.size ? g.clock.now - this.began : 0)
    const enough = () => (this.tried.length >= all ? w.sinceTouch > 1.6 || this.swaps >= 6 : since() > 26 && !g.isTalking)
    await g.until(() => !w.machine.held && ((enough() && w.shown) || this.swaps >= 11 || since() > 42))
    return w.shown
  }
  /** The newest thing has had its show, unless the child goes on and on. Before this nothing may be taken away from him. */
  private async shown(): Promise<void> { const { w } = this, { g } = w, from = g.clock.now; await g.until(() => !w.machine.held && (w.shown || g.clock.now - from > 8)) }
  /** The guest slides in and thinks of what he needs. */
  private async ask(): Promise<void> {
    const { w, plan } = this, { act } = plan
    await w.enter(plan.who, act.riddle || this.isAct ? undefined : act.star)
    this.lead()
    this.order = { star: act.star, helpers: act.helpers, riddle: act.riddle, got: [] }
    this.swaps = 0
    w.bubble.open(this.order, plan.dots)
    w.say.want(act.riddle ? L.tipi.guide.riddle : this.isAct ? L.tipi.guide.both : L.tipi.wishes[act.star as Wish])
    if (plan.dots) w.g.after(5, () => w.bubble.reveal())
    // It is there already: the child has been faster than the guest.
    const now = w.pile?.root.data.word as Word | undefined
    if (now && this.needs(now)) this.accept(now as Thing, false)
  }
  /** A lump that nobody has tried hops in by itself: it would be a pity to miss it. */
  private async untried(): Promise<void> {
    const { w, plan } = this, { lump } = plan
    if (!lump || this.seen.has(lump)) return
    await this.letGo()
    if (this.seen.has(lump)) return
    w.machine.insert(spell(lump).letter!, 0.3)
    await w.g.wait(0.9); this.offer(w.pile)
    await w.g.wait(2.4)
    await this.shown()
  }

  // ------------------------------------------------------------------ words

  needs(word: Word): boolean { return !!this.order && !this.over && !this.granted && missing(this.order).includes(word as Thing) }
  gone(): void {
    const { w, trial } = this, { pile } = w
    this.trial = null
    if (!w.machine.letter && !this.granted) w.calm()
    if (w.side) w.sweep()
    if (this.granted || !this.order?.got.length) { w.sink(); return }
    // Something ordered stays; only what has just come goes again.
    if (!trial || !pile) return
    if (pile.root.data.word !== trial) pile.leave(trial)
    else this.assemble(this.order.got, false)
  }
  word(word: Word): void {
    const { w } = this
    if (!this.seen.size) this.began = w.g.clock.now
    this.swaps++; this.seen.add(word)
    if (word === 'ay' && !w.machine.letter) this.moons++
    if (this.needs(word)) { this.guide.word(true); this.accept(word as Thing, true); return }
    this.guide.word(!this.order)
    if (!this.order) { w.quiet = 0; if (this.tried.length) w.say.task = L.tipi.guide.other }
    const kept = !!this.order?.got.length && !this.granted
    if (kept && w.pile && (w.pile.has(word as Thing) || w.pile.root.data.word === word)) { w.show(w.pile); return }
    w.pof(word as Thing | Lump, kept)
    if (isLump(word)) void w.lump(word)
    else void w.trick(word as Thing)
    if (!this.order || this.granted) return
    w.g.after(0.5, () => { w.bubble.swell(); w.giggle() })
    if (!this.heard) { this.heard = true; w.say.owe() }
  }
  /** Puts together what has come so far, always the way the bubble shows it, whichever came first. */
  private assemble(have: readonly Thing[], fresh: boolean): void {
    const { w } = this, { star, helpers } = this.order!, base = have.includes(star) ? star : have[0], rest = (have.includes(star) ? helpers : have).filter(h => h !== base && have.includes(h)), v = w.version
    const pile = w.pof(base)
    rest.forEach((h, i) => w.g.after(fresh ? 0.5 + i * 0.3 : 0.1, () => { if (w.pile === pile && v === w.version && !pile.has(h)) { pile.join(h); w.refit() } }))
  }
  private accept(word: Thing, fresh: boolean): void {
    const { w } = this, { g, pile } = w, o = this.order!, v = w.version
    this.trial = word
    if (fresh) {
      if (o.got.length && pile && word !== o.star) { w.snd.pof(); void w.fly(word, pile, 0.45).then(() => { if (v === w.version && w.pile === pile) { pile.join(word); w.refit() } }) }
      else this.assemble([...o.got, word], true)
    }
    w.calm(true)
    const last = missing(o).length === 1, stand = o.got.length ? 1.5 : fresh ? 1 : 2 // somebody who finds it there already must be heard first
    const counts = () => {
      if (!this.needs(word)) return
      this.trial = null
      o.got.push(word)
      w.bubble.got()
      g.sfx('ding', { pitch: o.got.length > 1 ? 1.25 : 1 })
      if (!missing(o).length) void this.grant(word)
      // Nothing has joined anything yet: the lines of the piles would not be true.
      else if (missing(o).length === 1) w.say.soon(L.tipi.guide.other, 1)
    }
    w.busy(stand + (last ? 1 : 0.1))
    if (this.swaps >= HASTY) { counts(); return }
    void (async () => {
      await g.wait(stand)
      // Made while the guest was still saying what he needs: he finishes his sentence, a new thing gets its name, and then it is his.
      if (w.say.opening) { await g.until(() => !w.say.opening); await g.wait(fresh ? 0.6 : 0.1) }
      if (v === w.version) counts()
    })()
  }

  /** The guest gets the trick, and Zühtü takes the bow. */
  private async grant(last: Thing): Promise<void> {
    const { w, mem, plan } = this, { g, guest } = w, { star, helpers } = plan.act
    this.granted = true
    if (plan.act.riddle) mem.solved()
    if (this.isAct) { w.say.soon(pileLine(last === star ? helpers[0] : last, wantedOf(this.order!)), 2); if (w.pile) w.show(w.pile) }
    const gift = this.isAct ? helpers[helpers.length - 1] : star
    if (guest) {
      await w.fly(gift, guest)
      guest.setPose('proud'); guest.join(gift)
      // Whoever wished for it is happy, even with honey running over his face.
      if (gift !== 'ay' && gift !== 'çay') guest.setMood('joy')
      w.snd.land(gift, 0.5)
      if (gift === 'yay' && !this.isAct) void w.outOfSight(guest)
    }
    w.refit()
    // The old wish has come true: Tipi must not go on asking for it.
    w.say.forget(); w.say.task = L.misafir.relief
    if (!this.isAct) void w.say.cheer(L.misafir.relief); else { g.sfx('good'); w.say.soon(L.misafir.relief, 4) }
    const { x, y } = w.l.guest
    g.burst(x, y - 220, { n: 16, shape: ['heart', 'star'], power: 320, life: 0.9 })
    void w.bubble.close()
    await g.wait(0.9)
    w.zuhtu.setPose('proud'); void w.zuhtu.lean(16).then(() => w.zuhtu.lean(0, 0.3, 'back'))
    const until = g.clock.now + 4.4
    this.offer(guest)
    await g.wait(1.3)
    await g.until(() => !w.machine.held && !g.input.busy && (w.sinceTouch > 2 || g.clock.now > until))
    await this.shown()
    w.zuhtu.setPose('idle')
    this.over = true
  }

  // ------------------------------------------------------------------ touches

  ending(): void {
    const { w, plan } = this, { machine: m, g } = w, { endings } = plan.act
    if (endings.length > 1 && this.order && !this.granted) {
      if (m.spinning || m.held) return
      const next = endings[(endings.indexOf(m.ending) + 1) % endings.length]
      this.moons = 0
      void m.spin(next, plan.letters(next))
      return
    }
    void m.endingSprite.pop(1.08)
    const word = w.wordNow()
    if (word && word !== 'kaş' && w.pile) { w.snd.rhyme(m.letter, m.ending); w.say.now(L.tipi.words[word]); w.show(w.pile) } else { g.sfx('tap'); m.hopAll() }
  }
  /** The moon comes down by itself. Nobody has asked for it? Then only once, and after some thinking. */
  moonAfter(): number | null {
    const { w } = this
    if (w.pile?.root.data.word === 'ay' || w.pile?.has('ay') || w.side?.root.data.word === 'ay' || this.granted) return null
    if (!this.isAct || this.needs('ay')) return 1.2
    return this.moons ? null : 3
  }
  /** Who wishes for the moon keeps it, too: nobody puts a letter in front of it by touching the gap. */
  wantsEmpty(): boolean { return !!this.order && wantedOf(this.order).includes('ay') && (!this.isAct || this.granted || this.needs('ay')) }
  tapPile(): void { this.w.blow() }
  tapGuest(): void {
    const { w } = this
    w.giggle()
    if (!this.order || this.granted) return
    w.bubble.swell(); w.say.repeat()
  }

  // ------------------------------------------------------------------ help

  goal(): Goal | null {
    const { w, order: o, plan } = this, { machine: m } = w
    if (this.granted || this.over || this.trial) return null
    if (!o) { const l = plan.play && this.untouched(); return l ? { do: 'letter', word: wordOf(l, m.ending) as Thing } : null }
    const need = missing(o).sort((a, b) => Number(spell(b).ending === m.ending) - Number(spell(a).ending === m.ending))[0]
    if (!need) return null
    const s = spell(need)
    return s.ending !== m.ending ? { do: 'ending' } : s.letter ? { do: 'letter', word: need } : m.letter ? { do: 'empty' } : null
  }
  /** Words that the child has made with a letter. The moon comes without one. */
  private get tried(): Word[] { return [...this.seen].filter(word => spell(word).letter) }
  /** A letter that has not been in the gap yet. */
  private untouched(): Letter | undefined { const { machine: m } = this.w; return m.letters.find(x => m.letter !== x && ![...this.seen].some(word => spell(word).letter === x)) }
  private tell(): boolean { const { order: o, w } = this; return !!o?.riddle && w.bubble.tell() }
  private line(): string | null {
    const goal = this.goal(), { guide } = L.tipi
    if (!this.order) return this.tried.length ? guide.other : guide.start
    return goal?.do === 'ending' ? guide.ending : goal?.do === 'empty' ? guide.take : this.w.say.task
  }
  /** While everybody is happy there is nothing to do; whoever wants to touch something may tickle somebody, once. */
  private offer(who: Actor | null): void { this.tickle = who && { who, touches: this.w.touches } }
  private tickle: { who: Actor; touches: number } | null = null
  /** The best thing to do now. Before anybody wants anything, that is a letter which has not been tried. */
  move(): Move | null {
    const { w } = this, { machine: m } = w, at = w.l.gap
    if (this.tickle) { const { who, touches } = this.tickle; return touches === w.touches && !who.root.removed && who.place.y > 0 ? { tap: who.root } : null }
    if (!w.settled || this.trial) return null
    if (!this.order) {
      if (!this.plan.play) return null
      const l = this.untouched()
      return l && m.ready(l) ? { drag: [m.block(l), at] } : null
    }
    const goal = this.goal()
    if (!goal) return null
    if (goal.do === 'ending') return { tap: m.endingSprite }
    if (goal.do === 'empty') return { tap: m.gapSprite }
    const l = spell(goal.word).letter!
    return m.ready(l) ? { drag: [m.block(l), at] } : null
  }
}
