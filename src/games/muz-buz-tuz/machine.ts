import type { DragControl, Game, Pt, Sprite } from '../../kit'
import { BLOCK, slot, type Lay } from './layout'
import { blockArt, blockBack, endingArt } from './letters'
import { P } from './palette'
import { REEL, reelShade, reelWindow, signArt } from './scenery'
import type { Sound } from './sound'
import { isThing, wordOf, type Ending, type Letter } from './words'

const IN_GAP = 0.84
interface Block {
  letter: Letter; sprite: Sprite; drag: DragControl
  /** On the magician's hat for a moment. */
  onHat: boolean
  /** Turned round, showing a picture. */
  back: boolean
}
export interface MachineEvents {
  /** The letter in the gap has changed. `null`: the gap is empty. `sec` until the block clicks in. */
  swap: (letter: Letter | null, sec: number) => void
  tapEnding: () => void
  /** Anything of the machine was touched. True: the touch is used up. */
  touch: () => boolean
  /** A block is being carried. */
  held: () => void
  /** Where a block lands that is dropped on the magician. */
  hat: () => Pt
  /** The empty gap was touched. True: it is wanted just like that, and no letter may hop back into it. */
  empty: () => boolean
}
/** Small fingers often tap twice. For so long the second tap must not undo what the first one has done. */
export const TWICE = 0.75
/**
 * The sign and the shelf: one gap, one reel with word endings, and the wooden letters. It knows nothing about the show.
 * `letter` is set the moment a block starts to fly, so the newest letter always wins and nothing is ever locked.
 */
export class Machine {
  letter: Letter | null = null
  ending: Ending = 'UZ'
  /** Letters that belong on the shelf, in this order. The one in the gap leaves its place empty. */
  letters: readonly Letter[] = []
  /** The letter that stood in the gap last. */
  last: Letter | null = null
  spinning = false
  private blocks = new Map<Letter, Block>()
  private shelf: Sprite[] = []
  private sign: Sprite; private gap: Sprite; private window: Sprite; private strip: Sprite
  private bulbs: SVGElement[]
  private clickedAt = -9
  /** The letter that left the gap last, and when. */
  private out: { letter: Letter | null; at: number } = { letter: null, at: -9 }
  /** Hangs over the gap. It may be taken from there. */
  private leaning: Letter | null = null
  private chase = { left: 0, step: 0, t: 0 }
  private l!: Lay

  constructor(private g: Game, private parent: Sprite, private snd: Sound, private on: MachineEvents) {
    this.sign = g.add(signArt(), { parent, inert: true })
    this.bulbs = [...this.sign.el.querySelectorAll<SVGElement>('.bulb')]
    this.gap = g.add('', { parent, hitRect: [-64, -64, 128, 128] })
    this.window = g.add(reelWindow(), { parent, hitRect: [-130, -65, 260, 130] })
    const r = REEL
    g.defs(`<clipPath id="muz-buz-tuz-reel"><rect x="${-r.w / 2}" y="${-r.h / 2}" width="${r.w}" height="${r.h}" rx="15"/></clipPath>`)
    g.add(reelShade(), { parent: this.window, inert: true })
    const clip = g.add('', { parent: this.window })
    clip.el.setAttribute('clip-path', 'url(#muz-buz-tuz-reel)')
    this.strip = g.add(endingArt(this.ending), { parent: clip })
    g.tap(this.gap, () => this.tapGap())
    g.tap(this.window, () => { if (!this.on.touch()) this.on.tapEnding() })
    for (let i = 0; i < 4; i++) {
      const s = g.add('', { parent, hitRect: [-60, -60, 120, 120] })
      g.tap(s, () => this.tapSlot(i))
      this.shelf.push(s)
    }
    g.tick(dt => this.flicker(dt))
  }

  // ------------------------------------------------------------------ where things are

  relayout(l: Lay): void {
    this.l = l; this.leaning = null
    this.sign.at(l.sign.x, l.sign.y); this.gap.at(l.gap.x, l.gap.y); this.window.at(l.ending.x, l.ending.y)
    this.shelf.forEach((s, i) => { const on = i < this.letters.length; s.touchable = on; if (on) { const p = slot(l, i, this.letters.length); s.at(p.x, p.y) } else s.at(-2000, 0) })
    for (const b of this.blocks.values()) if (!b.sprite.held) { b.sprite.stop(); const p = this.placeOf(b); b.sprite.at(p.x, p.y); b.sprite.scale = p.s; b.sprite.rot = 0 }
  }
  private placeOf(b: Block): Pt & { s: number } {
    if (b.onHat) return { ...this.on.hat(), s: 0.8 }
    if (b.letter === this.letter) return { ...this.l.gap, s: IN_GAP }
    const i = this.letters.indexOf(b.letter)
    return i < 0 ? { x: this.l.row.x + (b.sprite.x < this.l.row.x ? -1 : 1) * 260, y: this.l.H + 420, s: 1 } : { ...slot(this.l, i, this.letters.length), s: 1 }
  }
  block(l: Letter): Sprite { return this.make(l).sprite }
  get gapSprite(): Sprite { return this.letter ? this.block(this.letter) : this.gap }
  get signSprite(): Sprite { return this.sign }
  get endingSprite(): Sprite { return this.window }
  /** It lies where it belongs, or near enough to be taken. */
  ready(l: Letter): boolean { if (l === this.leaning) return true; const b = this.make(l), p = this.placeOf(b); return Math.hypot(b.sprite.x - p.x, b.sprite.y - p.y) < 60 }
  get held(): boolean { return [...this.blocks.values()].some(b => b.sprite.held) }

  // ------------------------------------------------------------------ blocks

  private make(letter: Letter): Block {
    const old = this.blocks.get(letter)
    if (old) return old
    const { g } = this, r = BLOCK / 2 + 2
    const sprite = g.add(blockArt(letter), { parent: this.parent, hitRect: [-r, -r, 2 * r, 2 * r], x: this.l.row.x + g.rnd.float(-200, 200), y: this.l.H + 420 })
    const b: Block = { letter, sprite, onHat: false, back: false, drag: null! }
    let carried = false
    g.tap(sprite, () => this.tapBlock(b))
    b.drag = g.drag(sprite, {
      home: false, keep: true, lift: 1.08,
      targets: () => {
        const from = this.letters.indexOf(letter), home = from < 0 ? this.l.row : slot(this.l, from, this.letters.length), inGap = this.letter === letter
        const half = Math.hypot(home.x - this.l.gap.x, home.y - this.l.gap.y) / 2
        return [{ ...this.l.gap, r: inGap ? 76 : Math.max(130, half), hat: false }, { ...this.on.hat(), y: this.on.hat().y + 70, r: 95, hat: true }]
      },
      onGrab: () => { carried = false; this.face(b, false); this.snd.letter(letter) },
      onMove: () => { const p = this.placeOf(b); if (!carried && Math.hypot(sprite.x - p.x, sprite.y - p.y) > 45) { carried = true; this.on.held() } },
      onEnd: () => this.settle(b, 0.18),
      onDrop: t => { if (this.nudged(b)) return true; if (t.hat) void this.balance(b); else if (!this.letters.includes(letter)) this.goHome(b); else if (this.letter !== letter && !this.on.touch() && !this.justOut(b)) this.insert(letter, 0.13); return true },
      onMiss: () => {
        if (this.nudged(b)) return
        if (this.letter === letter) this.eject()
        else { this.on.touch(); this.settle(b, 0.4, 'bounce'); g.after(0.2, () => this.snd.tok(0.5)) }
      },
    })
    this.blocks.set(letter, b)
    return b
  }
  /** A finger that hardly moved meant a tap. */
  private nudged(b: Block): boolean {
    const p = this.placeOf(b), moved = Math.hypot(b.sprite.x - p.x, b.sprite.y - p.y)
    if (moved > 20) return false
    this.tapBlock(b)
    return true
  }
  private settle(b: Block, d: number, ease: 'out' | 'back' | 'bounce' = 'back'): void {
    if (this.leaning === b.letter) this.leaning = null
    const p = this.placeOf(b)
    void b.sprite.to({ x: p.x, y: p.y, scale: p.s, rot: 0 }, { d, ease })
  }
  private tapBlock(b: Block): void {
    if (this.on.touch()) return
    if (this.letter === b.letter) { this.eject(); return }
    if (this.justOut(b)) { void b.sprite.wobble(9); return }
    if (this.letters.includes(b.letter) && !b.onHat) this.insert(b.letter, 0.3)
  }
  /** Still on its way home after it was taken out: caught by the second half of a fat double tap. */
  private justOut(b: Block): boolean { return this.out.letter === b.letter && this.g.clock.now - this.out.at < TWICE && !this.ready(b.letter) }
  private tapSlot(i: number): void {
    if (this.on.touch()) return
    // The second half of a fat double tap: its block is already up there.
    const l = this.letters[i]
    if (!l) return
    const b = this.make(l)
    if (l === this.letter) void b.sprite.wobble(9)
    // Pushed out by another letter and still on its way home: the newest wish counts.
    else if (!this.ready(l) && !this.justOut(b) && !b.sprite.held && !b.onHat) this.insert(l, 0.3)
  }
  private tapGap(): void {
    if (this.on.touch()) return
    if (this.letter) return
    if (this.g.clock.now - this.out.at < TWICE || this.on.empty()) { this.g.fx.ring(this.l.gap.x, this.l.gap.y, 66, P.goldLight); this.snd.tok(0.35); return }
    if (this.last && this.letters.includes(this.last)) this.insert(this.last, 0.3)
    else this.hopAll()
  }
  /** "Take me!" */
  hopAll(): void {
    let i = 0
    for (const l of this.letters) if (l !== this.letter) { const b = this.make(l); this.g.after(i++ * 0.09, () => { if (!b.sprite.held) { void b.sprite.hop(34, 0.34); this.snd.tok(0.35) } }) }
  }

  /** Put a letter into the gap. The old one boings home. */
  insert(letter: Letter, sec: number): void {
    const { g } = this, b = this.make(letter), old = this.letter
    if (old === letter) return
    this.letter = this.last = letter; this.leaning = null
    this.face(b, false)
    if (old) this.goHome(this.make(old))
    b.sprite.toFront()
    const p = this.l.gap
    if (sec > 0.2) { void b.sprite.leap(p.x, p.y, { d: sec, height: 90 }); void b.sprite.to({ scale: IN_GAP, rot: 0 }, { d: sec }) } else void b.sprite.to({ x: p.x, y: p.y, scale: IN_GAP, rot: 0 }, { d: sec, ease: 'back' })
    this.clickedAt = g.clock.now + sec
    this.on.swap(letter, sec)
    g.after(sec, () => {
      if (this.letter !== letter) return
      this.snd.tak(); void b.sprite.squash(0.16); void this.sign.squash(0.03)
      this.chase.left = 1.1
    })
  }
  /** Take the letter out: by hand (ignored right after it clicked in), or because it falls. */
  eject(falls = false): void {
    if (!this.letter || (!falls && this.g.clock.now - this.clickedAt < 0.6)) return
    const b = this.make(this.letter)
    this.letter = null; this.out = { letter: b.letter, at: this.g.clock.now }
    if (falls) {
      void b.sprite.to({ rot: 26 }, { d: 0.12 }).then(() => { if (this.letter === b.letter || b.sprite.held) return; const p = this.placeOf(b); void b.sprite.to({ x: p.x, y: p.y, rot: 0, scale: p.s }, { d: 0.45, ease: 'bounce' }); this.g.after(0.18, () => this.snd.tok()) })
    } else this.goHome(b)
    this.on.swap(null, 0)
  }
  private goHome(b: Block): void {
    if (b.sprite.held) return
    const p = this.placeOf(b)
    void b.sprite.leap(p.x, p.y, { d: 0.36, height: 70 }); void b.sprite.to({ scale: p.s, rot: 0 }, { d: 0.36 })
    this.g.sfx('boing', { pitch: 1.5, vol: 0.45 })
  }
  private async balance(b: Block): Promise<void> {
    if (this.on.touch()) return this.settle(b, 0.3)
    if (this.letter === b.letter) { this.letter = null; this.on.swap(null, 0) }
    b.onHat = true
    this.settle(b, 0.16)
    this.snd.tok()
    await this.g.wait(0.2)
    void b.sprite.wobble(22)
    await this.g.wait(0.75)
    b.onHat = false
    if (!b.sprite.held) this.goHome(b)
  }

  // ------------------------------------------------------------------ reel and shelf

  /** New letters on the shelf. Those that stay keep their block, the others hop away. */
  private deal(letters: readonly Letter[], skip: Block | null = null): void {
    this.letters = letters; this.leaning = null
    for (const l of letters) this.make(l)
    let n = 0
    for (const b of this.blocks.values()) {
      if (b.sprite.held || (b === skip && this.letter === b.letter)) continue
      const here = letters.includes(b.letter), p = this.placeOf(b)
      if (Math.hypot(p.x - b.sprite.x, p.y - b.sprite.y) < 4) continue
      this.face(b, false)
      this.g.after(here ? 0.14 + n++ * 0.07 : b === skip ? 0.2 : 0, () => {
        if (b.sprite.held || b.letter === this.letter) return
        const q = this.placeOf(b)
        if (!here) { void b.sprite.to({ x: q.x, y: q.y, rot: 30 }, { d: 0.38, ease: 'in' }); return }
        void b.sprite.leap(q.x, q.y, { d: 0.42, height: 60 }); void b.sprite.to({ scale: q.s, rot: 0 }, { d: 0.3 })
        this.g.after(0.4, () => this.snd.tok(0.3))
      })
    }
    this.relayShelf()
  }
  private relayShelf(): void { this.shelf.forEach((s, i) => { const on = i < this.letters.length; s.touchable = on; const p = on ? slot(this.l, i, this.letters.length) : { x: -2000, y: 0 }; s.at(p.x, p.y) }) }
  /** The first word ending and the first blocks. They hop onto the shelf and can be touched at once. */
  open(ending: Ending, letters: readonly Letter[]): void { this.ending = ending; this.strip.draw(endingArt(ending)); this.deal(letters) }
  /** More letters for the same ending. */
  add(letters: readonly Letter[]): void { this.deal(letters) }

  /**
   * The reel spins to another ending. The letter in the gap jumps clear first, so that nothing unplanned can be read
   * on the way, and comes back only if it makes a word again.
   */
  async spin(ending: Ending, letters: readonly Letter[]): Promise<void> {
    if (this.spinning) return
    const { g } = this, from = this.ending, up = this.letter ? this.make(this.letter) : null
    this.spinning = true
    this.ending = ending
    const stays = !!up && letters.includes(up.letter) && isThing(wordOf(up.letter, ending))
    if (up) {
      if (!stays) { this.letter = null; this.last = null }
      if (!up.sprite.held) void up.sprite.to({ y: this.l.gap.y - 150, rot: -14 }, { d: 0.2 })
    }
    this.deal(letters, up)
    void this.window.squash(0.1)
    // old ending down, three blurs, new ending with a bounce
    const H = REEL.h + 16, s = this.strip, blur = `<g opacity=".28">${[-34, 0, 34].map(y => `<rect x="-78" y="${y - 9}" width="156" height="18" rx="9" fill="${P.letter}"/>`).join('')}</g>`
    s.draw(`<g>${endingArt(from)}</g><g transform="translate(0 ${-H})">${blur}</g><g transform="translate(0 ${-2 * H})">${blur}</g><g transform="translate(0 ${-3 * H})">${blur}</g><g transform="translate(0 ${-4 * H})">${endingArt(ending)}</g>`)
    s.y = 0
    for (let i = 0; i < 6; i++) g.after(i * 0.075, () => this.snd.reel(i))
    await s.to({ y: 4 * H }, { d: 0.52, ease: 'inOut' })
    s.draw(endingArt(ending)); s.y = 0
    void this.strip.squash(0.3)
    g.sfx('ding', { pitch: 1.2, vol: 0.7 })
    this.chase.left = 0.7
    this.spinning = false
    if (up && stays && this.letter === up.letter) {
      if (!up.sprite.held) await up.sprite.to({ y: this.l.gap.y, rot: 0 }, { d: 0.16, ease: 'in' })
      if (this.letter !== up.letter) return
      this.clickedAt = g.clock.now
      this.snd.tak(); void up.sprite.squash(0.2)
      this.on.swap(this.letter, 0)
    } else if (!this.letter) this.on.swap(null, 0)
  }
  // ------------------------------------------------------------------ help

  /** Turn a block round: the picture on its back tells what it makes. */
  showBack(letter: Letter, picture: string | null): void { this.face(this.make(letter), !!picture, picture ?? '') }
  private face(b: Block, back: boolean, picture = ''): void {
    if (b.back === back) return
    b.back = back
    void b.sprite.to({ sx: 0.05 }, { d: 0.11, ease: 'in' }).then(() => {
      b.sprite.draw(b.back ? blockBack(picture) : blockArt(b.letter))
      void b.sprite.to({ sx: this.placeOf(b).s }, { d: 0.16, ease: 'back' })
    })
  }
  /** Lean over the gap: nearly there. */
  lean(letter: Letter): void {
    const b = this.make(letter), p = this.placeOf(b), q = this.l.gap
    if (b.sprite.held || this.letter === letter) return
    this.leaning = letter
    void b.sprite.to({ x: q.x + (p.x - q.x) * 0.2 + 20, y: q.y + 92, rot: -16 }, { d: 0.5, ease: 'back' })
  }
  /** Nobody leans any more: back to the shelf. */
  tidy(): void { for (const l of this.letters) { const b = this.make(l); if (!b.sprite.held && !b.onHat && l !== this.letter && !this.ready(l)) this.settle(b, 0.35) } }
  /** The bulbs run round. */
  lights(sec: number): void { this.chase.left = Math.max(this.chase.left, sec) }
  private flicker(dt: number): void {
    const c = this.chase
    c.t += dt; c.left = Math.max(0, c.left - dt)
    if (c.t < (c.left > 0 ? 0.07 : 0.55)) return
    c.t = 0; c.step++
    this.bulbs.forEach((b, i) => b.setAttribute('fill', c.left > 0 ? ((i + c.step) % 4 < 2 ? '#FFFBE6' : P.goldDark) : (i + c.step) % 2 ? P.light : P.gold))
    this.sign.$('.socket')?.setAttribute('opacity', this.letter ? '0' : c.step % 2 ? '1' : '.45')
  }
}
