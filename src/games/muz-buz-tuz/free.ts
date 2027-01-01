import type { Move } from '../../kit'
import type { Actor } from './actor'
import type { Poster } from './curtain'
import type { Goal, Guide } from './guide'
import { L } from './lines'
import type { Memory } from './memory'
import { pileLine } from './round'
import { isThing, realLetters, wordOf, type Ending, type Letter, type Thing, type Word } from './words'
import type { Mode, World } from './world'

const ROUND: readonly Ending[] = ['UZ', 'AL', 'İL', 'AY', 'AŞ']
/** Waiting for the eyebrow, playing with it, or the curtain is down. */
type Phase = 'pile' | 'falling' | 'brow' | 'curtain'

/** The open end: everything that comes now stays, and then the eyebrow falls out of the sky. */
export class FreeStage implements Mode {
  private phase: Phase = 'pile'
  private things = 0
  /** AŞ has been on the reel. */
  private as = false
  private asAt = 0; private asTouches = 0
  /** The boulder may stand under a full pile once, when AŞ turns up by itself. */
  private stone = false
  private moons = 0
  private lifted = false; private spun = false; private told = ''
  private sinceCord = 0
  /** Nobody else than Zühtü, as soon as it is lifted for the first time. */
  private aim: Actor | null = null
  private done = false
  constructor(private w: World, private guide: Guide, private mem: Memory) {}

  /** Plays until the cord is pulled and the poster has been admired. */
  async play(): Promise<void> {
    const { w, guide } = this, { g, machine: m } = w
    w.mode = this
    w.onDrop = up => this.drop(up)
    w.browLanded = (a, hard) => this.landed(a, hard)
    w.onCord = () => void this.close()
    w.onSign = () => void this.reopen()
    guide.lead({ goal: () => this.goal(), move: () => this.move(), line: () => this.line(), loose: true, after: () => this.patience() })
    if (w.guest) { w.guest.setPose('idle'); w.guest.setMood(null); w.guest.clear() }
    if (w.pile && isThing(w.pile.root.data.word)) this.things = 1 + w.pile.joins.length; else w.sink()
    if (m.letters.some(l => !realLetters(m.ending).includes(l))) m.add(realLetters(m.ending))
    w.say.task = ''
    w.say.soon(L.zuhtu.stage, 6)
    w.zuhtu.setPose('proud'); g.after(2, () => this.calmDown())
    void this.surprise()
    await g.until(() => this.done)
  }

  // ------------------------------------------------------------------ AŞ, the boulder and the eyebrow

  /** They come by themselves, however busy the child is. */
  private async surprise(): Promise<void> {
    const { w, mem } = this, { g, machine: m } = w, began = g.clock.now, need = mem.knowsBrow ? 5 : 3
    /** A quiet moment; whoever never stops tapping does not have to grant one for ever. */
    const free = (since: number, calm: number, most: number) => !m.held && !m.spinning && (g.clock.now - since > most || (!w.isBusy && !g.isTalking && w.sinceTouch > calm))
    await g.until(() => (this.as && !m.spinning) || ((this.things >= need || g.clock.now - began > 24) && free(began, 0.8, 32)))
    if (!this.as) {
      this.stone = true
      w.say.now(L.tipi.guide.turned)
      await this.spin('AŞ')
    }
    this.asAt = g.clock.now; this.asTouches = w.touches
    await g.until(() => this.phase !== 'pile' || ((g.clock.now - this.asAt > 10 || w.touches - this.asTouches >= 4) && free(this.asAt, 0, 16)))
    if (this.phase !== 'pile') return
    if (m.ending !== 'AŞ') { await this.spin('AŞ'); await g.wait(0.4) }
    if (this.phase !== 'pile') return
    m.insert('K', 0.3)
  }
  private async spin(e: Ending): Promise<void> {
    const { w, mem } = this
    this.moons = 0
    if (e === 'AŞ') this.as = true
    mem.meet(e)
    await w.machine.spin(e, realLetters(e))
  }

  /** Nothing. Everybody looks up. Then it comes. */
  private async fall(): Promise<void> {
    const { w, mem } = this, { g } = w
    this.phase = 'falling'
    g.musicLevel(0, 0.2)
    w.busy(3)
    w.say.forget()
    w.zuhtu.setPose('magic')
    g.sfx('drumroll')
    await g.wait(1.15)
    w.zuhtu.setPose('idle')
    await g.wait(0.45)
    for (const a of [w.zuhtu, w.guest, w.pile, w.side]) if (a) { a.setMood('wow'); void a.rider.squash(-0.1) }
    const smug = mem.knowsBrow, victims = [w.guest, w.pile].filter(a => !!a), on = smug && victims.length ? g.rnd.pick(victims) : w.zuhtu
    if (smug) this.aim = w.zuhtu
    g.sfx('islik'); w.shadowOn(on, 1)
    // One after the other they see it coming.
    const all = [w.zuhtu, w.guest, w.pile, w.side].filter(a => !!a)
    all.forEach((a, i) => g.after(i * 0.07, () => a.lookUp(on.place.x)))
    await g.wait(0.6)
    await w.brow.fall(on, w.l)
    for (const a of all) a.lookUp(null)
    mem.count(); g.earn(); this.keep()
    for (const a of [w.zuhtu, w.guest, w.pile, w.side]) if (a && a !== on) a.setMood('wow')
    await g.wait(0.3)
    g.sfx('ooo')
    await g.wait(0.35)
    // From here on it can be grabbed.
    this.phase = 'brow'
    g.musicLevel(1, 1)
    w.say.now(L.tipi.words.kaş)
    w.say.task = L.tipi.guide.lift
    void w.brow.twitch()
    await g.wait(0.9)
    if (on === w.zuhtu) { if (w.brow.on === on) w.zuhtu.setPose('shocked'); w.say.soon(L.zuhtu.never, 2) } else { w.zuhtu.setPose('proud'); w.say.soon(L.zuhtu.pleased, 2) }
    for (const a of [w.zuhtu, w.guest, w.pile, w.side]) if (a && a !== w.brow.on) a.setMood(null)
    g.after(2.6, () => this.calmDown())
    g.after(20, () => this.unroll())
  }
  private calmDown(): void { if (this.phase !== 'falling') this.w.zuhtu.setPose('idle') }
  private unroll(): void {
    const { w } = this
    if (this.phase !== 'brow') { w.g.after(2, () => this.unroll()); return }
    w.cord.unroll()
    this.sinceCord = 0
    w.say.soon(L.tipi.guide.cord, 10)
  }

  // ------------------------------------------------------------------ words: everything stays

  gone(): void {}
  needs(): boolean { return false }
  word(word: Word): void {
    const { w } = this
    this.sinceCord++
    if (word === 'kaş') {
      if (this.phase === 'pile') { void this.fall(); return }
      w.say.word(L.tipi.words.kaş, () => true)
      if (this.phase === 'brow' && !w.brow.flying) void w.brow.fling()
      return
    }
    if (!isThing(word)) return
    if (word === 'ay' && !w.machine.letter) this.moons++
    const { pile } = w, all = pile ? [pile.root.data.word as Thing, ...pile.joins] : []
    if (pile && all.includes(word)) { w.blow(); return }
    this.things++
    w.busy(1.6)
    w.g.after(1.1, () => this.calmDown())
    if (!pile) { w.pof(word); return }
    if (all.length < 3 || (word === 'taş' && this.stone && all.length === 3)) {
      if (word === 'taş') this.stone = false
      w.snd.pof()
      void w.fly(word, pile, 0.3).then(() => {
        // Two quick letters can both be in the air.
        if (w.pile !== pile) return
        pile.join(word); w.snd.land(word, 0.5); w.refit(); w.jolt()
        w.g.burst(w.l.podium.x, w.l.podium.y - 20, { n: 8, shape: 'star', power: 260, life: 0.6 })
        if ((word === 'tuz' && all.includes('buz')) || (word === 'buz' && all.includes('tuz'))) w.shatter()
        this.keep()
      })
      w.say.soon(pileLine(word, all), 3, () => w.pile === pile)
      return
    }
    w.clearPodium()
    w.g.after(0.25, () => { if (!w.pile) { w.pof(word); this.keep() } })
  }
  ending(): void {
    const { machine: m, g } = this.w, known = ROUND.filter(e => e === 'AŞ' || e === m.ending || this.mem.data.met.includes(e))
    if (m.spinning || m.held || this.phase === 'falling') { g.sfx('tap'); return }
    this.spun = true; this.sinceCord++
    void this.spin(known[(known.indexOf(m.ending) + 1) % known.length])
  }
  moonAfter(): number | null { const { pile } = this.w; return this.moons || this.phase === 'falling' || this.phase === 'curtain' || pile?.root.data.word === 'ay' || pile?.has('ay') ? null : 3 }
  tapPile(): void { this.w.blow() }
  tapGuest(): void { this.w.giggle() }

  // ------------------------------------------------------------------ the eyebrow toy

  private drop(up: number): void {
    const { w } = this
    if (this.phase === 'curtain') { if (up > 0.5) void this.reopen(); else void w.curtain.move(0, 0.3, 'bounce'); return }
    if (this.phase !== 'brow') return
    this.sinceCord++
    if (up > 0) { this.lifted = true; void w.dropAll() }
    void w.brow.fling({ high: up > 0, prefer: this.aim ?? undefined })
    this.aim = null
  }
  private landed(a: Actor, hard: boolean): void {
    const { w } = this, { g } = w
    w.snd.pat(hard ? 1.3 : 0.8)
    void a.rider.squash(hard ? 0.4 : 0.25)
    if (hard) w.quake()
    if (a === w.zuhtu && !hard) { a.setPose('shocked'); g.after(1.4, () => this.calmDown()) } else if (this.phase === 'brow') this.calmDown()
    this.keep()
  }
  /** Tonight's poster follows whatever stands there now. */
  private keep(): void { this.mem.poster(this.poster()) }
  private poster(): Poster {
    const { w } = this, p = w.pile ?? w.side, on = w.brow.on
    return { star: (p?.root.data.word as Thing | undefined) ?? null, joins: p?.joins ?? [], wearer: !on || on === w.zuhtu ? 'zuhtu' : on === w.guest ? w.who! : on === p ? 'pile' : 'zuhtu' }
  }

  // ------------------------------------------------------------------ curtain

  private closing = 0
  private async close(): Promise<void> {
    const { w, mem } = this, { g, l } = w
    if (this.phase !== 'brow') return
    this.phase = 'curtain'
    const run = ++this.closing, still = () => run === this.closing
    this.keep()
    w.say.forget(); w.say.task = ''
    g.progress(4, 4)
    w.curtain.hang(mem.data.posters.slice(1), null)
    w.curtain.closed = true
    g.sfx('whoosh', { pitch: 0.6 })
    await w.curtain.move(0, 0.55, 'bounce'); if (!still()) return
    w.snd.gum()
    await w.brow.poke(l.peep); if (!still()) return
    await w.curtain.paste(mem.data.posters[0]); if (!still()) return
    g.sfx('alkis')
    w.say.now(L.tipi.guide.poster)
    w.quiet = 0
    // A child who shows his poster around gets all the time he wants.
    await g.until(() => !still() || (w.quiet > 12 && !g.input.busy)); if (!still()) return
    this.done = true
  }
  /** Up again: the show goes on. */
  private async reopen(): Promise<void> {
    const { w } = this
    if (this.phase !== 'curtain' || this.done) return
    this.closing++
    this.phase = 'brow'
    this.sinceCord = 0
    w.curtain.closed = false
    w.brow.peep = null
    void w.brow.fling({ high: true })
    await w.curtain.raise(0.6)
  }

  // ------------------------------------------------------------------ help

  goal(): Goal | null { return this.phase === 'falling' ? null : { do: 'ending' } }
  /** Seconds of quiet before the hand comes. */
  private patience(): number {
    if (this.phase === 'curtain') return Infinity
    if (this.phase === 'pile') return 6
    return !this.lifted && !this.told ? 1.5 : !this.lifted || !this.spun ? 8 : 25
  }
  private line(): string | null {
    const { guide } = L.tipi, { w } = this
    if (this.phase !== 'brow') return null
    const line = !this.lifted ? guide.lift : !this.spun ? guide.ending : w.cord.out ? guide.cord : null
    if (!line || line === this.told) return this.lifted && this.spun ? line : null
    return (this.told = line)
  }
  move(): Move | null {
    const { w } = this, { machine: m, brow, cord, l } = w
    if (this.phase === 'falling' || this.done) return null
    if (this.phase === 'curtain') { const p = w.curtain.today; return p && w.touches === this.posterTouches() ? { tap: p } : null }
    if (w.isBusy || m.spinning || brow.flying) return null
    if (this.phase === 'brow') {
      if (!this.lifted) { const { x, y } = brow.sprite; return { drag: [brow.sprite, { x, y: Math.max(62, y - 110) }] } }
      if (!this.spun) return { tap: m.endingSprite }
      if (cord.out && (this.sinceCord >= 3 || w.quiet > 20)) return { drag: [cord.sprite, { x: l.cord.x, y: l.cord.y + 118 }] }
    }
    const fresh = (x: Letter) => { const word = wordOf(x, m.ending); return x !== m.letter && !!word && (word !== 'kaş' || this.phase === 'pile') && !this.onPile(word) }
    const next = m.letters.find(fresh)
    if (next) return m.ready(next) ? { drag: [m.block(next), l.gap] } : null
    return { tap: m.endingSprite }
  }
  private closedTouches = -1
  /** The robot and the hand tap the poster once; after that it is time for the celebration. */
  private posterTouches(): number { if (this.closedTouches < 0) this.closedTouches = this.w.touches; return this.closedTouches }
  private onPile(word: Word): boolean { const { pile } = this.w; return !!pile && (pile.root.data.word === word || pile.has(word as Thing)) }
}
