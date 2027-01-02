import type { DragControl, Game, Move, Sprite } from '../../kit'
import type { Band, Voice } from './band'
import type { Guide } from './guide'
import { drawingInWindow, passerAt, strapAt, ustaInWindow, wallWindow } from './layout'
import { L } from './lines'
import { KINDS, Passer } from './passers'
import { H } from './palette'
import type { Who } from './people'
import { Drawing, outcome, possible, towards, type Plan } from './plans'
import type { Memory } from './memory'
import type { Still } from './still'
import { awning, chain, dusk, shutter, sill, strap, street } from './street'
import type { Talk } from './talk'
import { toss } from './toss'
import type { Usta } from './usta'
import type { Piece, Wall } from './wall'

/** Seconds of free play before the shutter's strap comes down. */
const OPEN = 60
interface Stage { g: Game; band: Band; wall: Wall; usta: Usta; guide: Guide; talk: Talk; memory: Memory; still: Still }

/**
 * The shop window, seen from the pavement. Everything is a toy here: halves swap freely, passers-by
 * copy every muddle, Naciye throws whenever she is touched. It is over when the child pulls the shutter down.
 */
export class ShopWindow {
  private passers: Passer[] = []
  private seen: string[] = ['', '', '']
  /** Who has come up to the window and looks at it. */
  private there = [false, false, false]
  private scratching: (() => void)[] = []
  private flying = false
  private throws = 0
  private swaps = 0
  private hinted = false
  /** How often the child has made everybody whole again, as in all the rounds before, and whether Tipi has said that here it is the other way round. */
  private repairs = 0
  private mended = true
  private told = false
  /** Seconds that everybody has been whole for, counted once the old lady has looked in. */
  private wholeFor = 0
  private begun = false
  private drawing: Drawing | null = null
  private lastPlan: Plan | null = null
  private awningS!: Sprite; private shutterS!: Sprite; private duskS!: Sprite; private chainS!: Sprite; private strapS: Sprite | null = null
  private strapCtl: DragControl | null = null
  /** Counts the times the strap has shown what it is for, so that only the last one goes on; when that was; and whether it was done for a child who sits still. */
  private shows = 0
  private strapSeen = false
  private shownAt = 0
  private reminded = false
  private pauses = 0
  /** How far the shutter is down, and whether it has to be drawn again for a new layout. */
  private t = 0
  private stale = true
  private closed = false
  private turns = 0
  private asked = false
  private done!: () => void

  constructor(private s: Stage) {}

  /** Change the scenery. Runs while something covers the screen. */
  build(cast: readonly Who[]): void {
    const { g, wall, usta } = this.s
    g.background(street)
    this.duskS = g.add('', { layer: 'back', inert: true, alpha: 0 })
    wall.clear(); wall.free = true; wall.bw = false; wall.cols = 3
    wall.moveTo(() => wallWindow(g))
    cast.forEach((w, c) => { wall.add(w, 'body', c, 0); wall.add(w, 'legs', c, 1) })
    usta.moveTo(() => ustaInWindow(g))
    // Beside the sets he has the sill in front of him, above them the lid of the upper one.
    usta.table = () => { const p = wallWindow(g); return g.portrait ? p.y - p.s * H : sill(g) }
    g.onLayout(() => { const p = ustaInWindow(g); usta.standBehind((sill(g) - p.y) / p.s) })
    this.shutterS = g.add('', { layer: 'front', inert: true })
    this.chainS = g.add('', { layer: 'front', inert: true, alpha: 0 })
    this.awningS = g.add('', { layer: 'front', inert: true })
    this.passers = KINDS.map((k, c) => new Passer(g, k, () => passerAt(g, c)))
    g.onLayout(() => { this.duskS.draw(dusk(g)); this.stale = true; this.pull(this.t) })
  }

  /** Resolves when the shutter is down. */
  async open(): Promise<void> {
    const { g, wall, usta, talk, guide } = this.s
    wall.hooks = {
      grabbed: () => guide.touched(),
      dropped: r => { if (r === 'swap') this.swaps++ },
      performs: (body, other) => talk.stack(body, other),
      touched: p => this.touched(p),
    }
    wall.pieces.forEach(p => { if (p.who === 'naciye' && p.part === 'body') void g.tween(p, { pan: 1 }, { d: 0.5 }) })
    // In single file, so that nobody walks through anybody. They look first, and only then find it dull.
    const come = this.passers.map(async (p, c) => { await p.arrive([-110, 5, 120][c]); await g.wait(0.45); this.there[c] = true })
    // Nuri Usta may still be praising the cheese, or asking. She lets him finish, and his pat waits for her.
    const begin = () => { if (this.closed || this.begun) return; this.begun = true; this.wholeFor = 1; if (!this.swaps && !this.throws && !this.flying) void talk.now(L.topuzlu.bored) }
    void come[0].then(() => g.until(() => !g.isTalking)).then(begin)
    guide.set({ kind: 'scene', next: () => this.next(), help: () => this.help(), idle: { after: 5, fn: () => { if (this.swaps || this.hinted) return; this.hinted = true; void g.say(L.tipi.mix); guide.demo(this.swapMove()) } } })
    g.tick(dt => this.frame(dt))
    g.after(OPEN, () => this.wantStrap())
    await new Promise<void>(r => { this.done = r })
  }

  // ------------------------------------------------------------------ passers-by

  private frame(dt: number): void {
    const { g, wall, band, usta, still, guide } = this.s
    if (this.closed) return
    const voices: Voice[] = []
    this.passers.forEach((p, c) => {
      if (!this.there[c]) return
      const low = wall.at(c, 1)!, sig = wall.calm || !(low.busy || low.held || wall.at(c, 0)!.busy || wall.at(c, 0)!.held) ? wall.pieces.filter(q => q.col === c).map(q => q.who + q.part + q.row).sort().join() : this.seen[c]
      if (sig !== this.seen[c]) { this.seen[c] = sig; this.look(p, c) }
      if (p.dancing) voices.push((['left', 'middle', 'right'] as const)[c])
    })
    band.play(voices)
    const all = [0, 1, 2].every(c => wall.matches(c)), whole = all && wall.calm && !this.flying
    this.wholeFor = !whole ? 0 : this.begun ? this.wholeFor + dt : this.wholeFor
    if (all && !this.mended) this.repairs++
    this.mended = all
    // Whoever keeps putting everybody right hears it once, just before he pats again and shows it.
    if (this.repairs >= 2 && !this.told && this.wholeFor > 0.9) { this.told = true; void g.say(L.tipi.mix, { queue: true, still: () => !this.closed }) }
    // The first pat comes after one second and shows the joke; a child who was quicker needs no showing.
    if (this.wholeFor > 2 && !usta.eating) { this.wholeFor = 0; void this.pat() }
    if (still.sec < 1) this.reminded = false
    else if (this.strapS && !this.reminded && Math.min(still.sec, g.clock.now - this.shownAt) > 12 && wall.calm && !wall.locked) {
      this.reminded = true
      // The way out shows itself once. Later pauses are for what can be played here.
      if (!this.pauses++) void this.showStrap(true)
      else guide.demo(this.pauses % 2 ? this.swapMove() : this.naciyeMove())
    }
  }
  /** Somebody sees a new picture: boredom under a whole person, else a scratch of the head, and off they go. */
  private look(p: Passer, c: number): void {
    const { g, wall, talk } = this.s
    this.scratching[c]?.()
    if (wall.matches(c)) { this.scratching[c] = g.after(0.35, () => p.bored()); return }
    p.do('scratch')
    this.scratching[c] = g.after(0.75, () => {
      const low = wall.at(c, 1)!
      p.do(low.part === 'body' ? 'cover' : low.who)
      void p.s.squash(0.15)
      talk.comment(L.kasketli.what, this.swaps ? 4 : 1)
    })
  }

  // ------------------------------------------------------------------ Nuri Usta

  /** His proud pat swaps two pairs of legs. */
  private async pat(): Promise<void> {
    const { g, wall, usta } = this.s
    if (this.closed || this.flying || g.input.busy) return
    wall.lock('pat', true)
    const cols = g.rnd.sample([0, 1, 2], 2), at = wall.toStage({ x: 3 * 104 - 4, y: -90 })
    await usta.pat(g.portrait ? wall.toStage({ x: 225, y: -238 }) : at, () => {
      wall.jolt()
      const a = wall.at(cols[0], 1)!, b = wall.at(cols[1], 1)!
      wall.lock('pat', false)
      wall.swap(a, b)
    })
  }

  // ------------------------------------------------------------------ gözleme

  private touched(p: Piece): boolean {
    this.s.guide.touched()
    if (p.who !== 'naciye' || p.part !== 'body') return false
    if (this.flying || this.closed || this.s.wall.locked || !this.s.wall.calm) return false
    void this.throw(p)
    return true
  }
  private async throw(n: Piece): Promise<void> {
    const { g, wall, usta, band, talk, memory } = this.s, plan = outcome(wall)
    if (!wall.calm) return
    this.flying = true
    wall.lock('toss', true)
    const last = wall.at(2, n.row)!
    g.clock.stop(n, ['pan']); n.pan = 0
    const d = this.drawing
    d?.watch()
    const shape = await toss(g, wall, usta, band, { end: 'usta', row: n.row, touched: c => d?.touch(c) })
    n.s.rigs[0].dough(null)
    wall.lock('toss', false)
    this.throws++
    for (const p of this.passers) void p.s.hop(16, 0.3)
    if (d?.landed(plan)) { memory.landed++; this.lastPlan = d.plan; wall.hopTogether('naciye', n) } else if (d) wall.hopTogether(last.who, last)
    if (shape === 'tache') memory.moustache = true
    void usta.wonder()
    await g.wait(1.5)
    // Whoever never went back to the bench still gets to see him bite and smile once in a while.
    if (this.throws % 5 === 0) await usta.bite('head', () => talk.now(L.usta.cheese))
    else await usta.pocket()
    n.pan = 0.001; n.s.rigs[0].dough(0)
    g.sfx('tava', { vol: 0.5 })
    void g.tween(n, { pan: 1 }, { d: 0.35, ease: 'back' })
    this.flying = false
    if (memory.plans) void this.nextDrawing()
  }
  /** Every match asks for another one, never for what the next throw would do anyway. */
  private async nextDrawing(): Promise<void> {
    const { g, wall, memory } = this.s
    if (this.drawing && !this.drawing.done) return
    if (this.drawing) { await g.wait(0.9); await this.drawing.leave(); this.drawing = null }
    if (this.closed) return
    const now = outcome(wall), list = possible(wall, memory.moustache).filter(p => p.shape !== now.shape && p.shape !== this.lastPlan?.shape)
    const old = memory.missed && list.find(p => p.shape === memory.missed!.shape)
    memory.missed = null
    this.drawing = new Drawing(g, old || g.rnd.pick(list), memory.path ? wall.cols : 0, () => drawingInWindow(g), () => wall.hopTogether('naciye'))
  }

  // ------------------------------------------------------------------ help

  /** A muddle for the one who yawns, or any other swap that makes a new picture. */
  private swapMove(): Move | null {
    const { wall } = this.s, c = [0, 1, 2].find(i => wall.matches(i)) ?? this.swaps % 3, o = [1, 2].map(k => (c + k) % 3).find(i => !wall.matches(i)) ?? (c + 1) % 3
    return { drag: [wall.at(c, 1)!.s.sprite, wall.at(o, 1)!.s.sprite] }
  }
  private naciyeMove(): Move { return { tap: this.s.wall.find('naciye', 'body')!.s.sprite } }
  private get plan(): Move | null { const { wall } = this.s, d = this.drawing; return d && !d.done ? towards(d.plan, wall) : null }
  private next(): Move | null {
    const { wall } = this.s
    if (this.closed || wall.locked || !wall.calm) return null
    if (this.strapS && this.strapCtl?.enabled) { const s = strapAt(this.s.g); return { drag: [this.strapS, { x: s.x, y: s.to }] } }
    const n = wall.find('naciye', 'body')!
    if (!this.flying && this.swaps > this.throws) return this.plan ?? { tap: n.s.sprite }
    return this.swapMove()
  }
  /** Tipi, touched again and again: a swap, then Naciye, then the strap, even if it is not there yet. */
  private help(): void {
    const { g, guide, wall, talk } = this.s
    if (this.closed) return
    // In the middle of a pat or a throw the answer comes as soon as that is over.
    if (!wall.calm || wall.locked) { if (!this.asked) { this.asked = true; g.after(0.2, () => { this.asked = false; this.help() }) } return }
    // Who already stands as in the drawing needs Naciye, not another swap.
    if (this.turns % 3 === 0 && this.drawing && !this.drawing.done && !this.plan) this.turns++
    const turn = this.turns++ % 3
    // One thing at a time: a strap that is just showing itself goes home.
    if (turn < 2 && this.strapS && !this.strapS.held) { this.shows++; void this.strapS.to({ y: strapAt(g).from }, { d: 0.25 }) }
    if (turn === 0) { this.hinted = true; void g.say(L.tipi.mix); guide.demo(this.plan ?? this.swapMove()) }
    else if (turn === 1) { void g.say(L.tipi.pan); guide.demo(this.naciyeMove()) }
    else { void talk.now(L.usta.close); this.bringStrap(); void this.showStrap(true) }
  }

  // ------------------------------------------------------------------ closing time

  /** The strap comes when nothing is held and nothing flies, so that no finger closes the shop by accident. */
  private wantStrap(): void {
    const { g, talk } = this.s
    if (this.strapS) return
    if (g.input.busy || this.flying || g.isTalking) { g.after(0.5, () => this.wantStrap()); return }
    this.bringStrap()
    void talk.now(L.usta.close)
    // A new thing that only hangs there tells nobody that it wants to be pulled. It shows that as soon as no finger is at work.
    const first = () => { if (this.strapSeen) return; if (g.input.busy) g.after(0.3, first); else void this.showStrap() }
    g.after(1.1, first)
  }
  private bringStrap(): void {
    const { g } = this.s
    if (this.strapS) return
    const p = strapAt(g), s = (this.strapS = g.add(strap(), { layer: 'front', x: p.x, y: -80, hitRect: [-70, -58, 140, 118] }))
    this.chainS.alpha = 1
    this.shownAt = g.clock.now
    g.sfx('creak', { pitch: 0.8, vol: 0.7 })
    void s.to({ y: p.from }, { d: 0.7, ease: 'back' })
    const ctl = (this.strapCtl = g.drag(s, {
      quiet: true, lift: 1.04, keep: true, home: { x: p.x, y: p.from },
      limit: q => { const a = strapAt(g); return { x: a.x, y: Math.max(a.from, Math.min(a.to, q.y)) } },
      targets: () => { const a = strapAt(g); return s.y > a.from + (a.to - a.from) * 0.8 ? [{ x: a.x, y: s.y, r: 1e6 }] : [] },
      onGrab: () => { g.sfx('creak'); this.s.guide.touched() },
      onMove: () => this.pull(this.along()),
      onDrop: () => { void this.close(); return true },
      // Hardly moved: it glides home and shows how far it can go.
      onMiss: () => { const short = this.along() < 0.3; g.sfx('creak', { pitch: 1.5 }); if (short) g.after(0.4, () => void this.showStrap()) },
    }))
    g.tap(s, () => { void s.wobble(8); g.sfx('creak', { pitch: 1.3, vol: 0.6 }); void this.showStrap() })
    g.onLayout(() => { if (this.closed) return; if (this.shows) this.shows++; const a = strapAt(g); ctl.home = { x: a.x, y: a.from }; s.stop(); s.at(a.x, a.from); this.pull(0) })
    g.tick(() => { if (!this.closed && !s.held) this.pull(this.along()); this.chainS.draw(chain(g, s.y)) })
  }
  private along(): number { const a = strapAt(this.s.g); return Math.max(0, Math.min(1, (this.strapS!.y - a.from) / (a.to - a.from))) }
  /** Pulled down a little, and it rolls back by itself. With `hand` the helping hand does the pulling, twice, as it does with every other drag. */
  private async showStrap(hand = false): Promise<void> {
    const s = this.strapS!, { g, guide } = this.s, a = strapAt(g), low = a.from + (a.to - a.from) * (hand ? 0.45 : 0.3)
    // The helping hand leaves as soon as a finger is at work.
    const alone = () => !(hand && g.input.busy)
    if (s.held || this.closed || !alone()) return
    this.strapSeen = true
    const run = ++this.shows, mine = () => run === this.shows && !s.held && !this.closed
    this.shownAt = g.clock.now
    if (hand) guide.demo({ drag: [{ x: a.x, y: a.from }, { x: a.x, y: low }] })
    for (let i = 0; i < (hand ? 2 : 1); i++) {
      // In step with the hand: it comes, presses, pulls at its own speed and lets go.
      if (hand) {
        await g.wait(0.59)
        if (!mine()) return
        if (!alone()) { void s.to({ y: a.from }, { d: 0.3 }); return }
        g.sfx('creak', { vol: 0.6 })
      }
      await s.to({ y: low }, { d: hand ? (low - a.from) / 380 : 0.55, ease: 'inOut' })
      if (!mine()) return
      if (hand) { await g.wait(0.12); if (!mine()) return }
      g.sfx('creak', { pitch: 1.4, vol: 0.6 })
      await s.to({ y: a.from }, { d: 0.59, ease: 'back' })
      if (!mine() || !alone()) return
    }
  }
  private pull(t: number): void {
    if (t === this.t && !this.stale) return
    this.t = t; this.stale = false
    this.awningS.draw(awning(this.s.g, t))
    this.shutterS.draw(shutter(this.s.g, t))
    this.duskS.alpha = 0.62 * t
  }
  /** Down it comes. The child's own muddle goes on shining behind the bars. */
  private async close(): Promise<void> {
    if (this.closed) return
    this.closed = true
    const { g, wall, guide, talk } = this.s, s = this.strapS!, a = strapAt(g), v = { t: this.t }
    this.strapCtl!.enabled = false; s.touchable = false
    guide.set({ kind: 'none' })
    wall.lock('closed', true)
    this.scratching.forEach(off => off())
    g.sfx('kepenk')
    void s.to({ y: a.to }, { d: 0.25, ease: 'in' })
    await g.tween(v, { t: 1 }, { d: 0.35, ease: 'bounce', onUpdate: () => this.pull(v.t) })
    g.sfx('thud'); wall.jolt(0.6)
    const [bun, ...rest] = this.passers
    // Whoever stands nearest to the corner goes first, so that nobody walks through anybody.
    rest.reverse().forEach((p, i) => g.after(0.3 + i * 0.25, () => p.leave()))
    void bun.walk(g.portrait ? 80 : 0, 0.35)
    await g.wait(0.35)
    bun.show('front'); bun.do('knees')
    void talk.now(L.topuzlu.phew)
    g.note('wood', 72, { delay: 0.3 }); g.note('wood', 72, { delay: 0.6 }); g.note('wood', 76, { delay: 0.9 })
    await g.wait(1.7)
    bun.do('walk'); void bun.walk(1100, 3)
    await g.wait(0.9)
    this.done()
  }
}
