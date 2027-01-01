import type { Game, Sprite } from '../../kit'
import type { Board } from './board'
import { layout } from './layout'
import { miniTray, type Seated } from './props'
import { moodsOf, WAITING } from './rules'
import { STEP } from './sound'

const TUNE: Record<string, string> = { fistik: 'E5', leblebi: 'C6', ceviz: 'C4', badem: 'C5', kestane: 'A4', findik: 'G4' }

/** The child's own tray of the last visit, leaning at the left edge. Dragged onto the big tray it is played again. */
export class LastTray {
  readonly sprite: Sprite
  /** It lies on the big tray: take it from here. May happen at any time, also while the big tray is still celebrating. */
  chosen = false
  private tune = 0
  constructor(private g: Game, private board: Board, private nuts: Seated[]) {
    const moods = moodsOf(nuts.map(n => n.kind), nuts.map(n => n.seat), 'day')
    this.sprite = g.add(miniTray(nuts, moods), { hitRect: [-60, -106, 120, 214] })
    this.sprite.rot = -5
    this.sprite.idle('breathe', 0.5)
    g.tap(this.sprite, () => { this.play(); this.reach() })
    let cancelled = false
    const drag = g.drag(this.sprite, {
      lift: 1.15, home: false, keep: true,
      // Only clearly on top of the big tray counts: a nudge with the ball of the thumb must not skip the game.
      targets: () => { const t = layout(g).tray, s = this.sprite; return Math.abs(s.x - t.x) < t.w / 2 - 45 && Math.abs(s.y - t.y) < t.h / 2 - 40 ? [{ x: s.x, y: s.y, r: 1e4 }] : [] },
      onMove: (_, on) => this.welcome(!!on),
      onEnd: c => { cancelled = c; this.welcome(false) },
      // Taken away by the system or too late: the kit brings nothing back that may stay where it was dropped.
      onDrop: () => {
        if (cancelled || this.leaving) { this.back(); return false }
        this.chosen = true; drag.enabled = false; this.sprite.touchable = false
        g.sfx('drop'); void this.sprite.squash(0.12)
        return true
      },
      onMiss: () => this.back(),
    })
    drag.home = false
    g.onLayout(() => { if (!this.sprite.held && !this.sprite.removed) this.sprite.at(this.at.x, this.at.y) })
    this.sprite.x -= 220
    this.back()
    this.play()
  }
  /** The big tray ducks to take it. */
  private ducked = false
  private welcome(on: boolean): void {
    if (on === this.ducked) return
    this.ducked = on
    void this.board.tray.sprite.to({ scale: on ? 0.96 : 1 }, { d: 0.15 })
  }
  private get at() { const l = layout(this.g); return this.chosen ? l.tray : l.last }
  private back(): void { void this.sprite.to({ x: this.at.x, y: this.at.y, rot: -5 }, { d: 0.4, ease: 'back' }) }
  /** Hums what it sounded like. */
  private play(): void {
    const id = ++this.tune
    this.nuts.filter(n => n.seat !== WAITING).sort((a, b) => a.seat - b.seat).forEach((n, i) => this.g.after(0.1 + i * STEP, () => {
      if (id !== this.tune || this.sprite.removed) return
      this.g.note('kalimba', TUNE[n.kind], { vol: 0.35 }); void this.sprite.squash(0.05)
    }))
  }
  /** Stretches towards the big tray: that is where it wants to go. */
  private reach(): void {
    void this.sprite.to({ x: this.at.x + 46, rot: 9 }, { d: 0.25 }).then(() => { if (!this.sprite.held && !this.chosen) void this.sprite.to({ x: this.at.x, rot: -5 }, { d: 0.5, ease: 'elastic', delay: 0.15 }) })
  }
  /** Grows into the big tray. */
  async open(): Promise<void> {
    const t = layout(this.g).tray
    void this.sprite.to({ rot: this.g.portrait ? 0 : 90, scale: 2.4, alpha: 0 }, { d: 0.4 })
    await this.sprite.to({ x: t.x, y: t.y }, { d: 0.4 })
    this.sprite.remove()
  }
  private leaving = false
  /** Slides out of the picture; not out of a hand that holds it. */
  async leave(): Promise<void> {
    this.leaving = true
    await this.g.until(() => !this.sprite.held)
    void this.sprite.to({ x: -260 }, { d: 0.4, ease: 'inBack' }).then(() => this.sprite.remove())
  }
}
