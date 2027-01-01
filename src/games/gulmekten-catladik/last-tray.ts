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
  /** It lies on the big tray: take it from here. */
  chosen = false
  private tune = 0
  constructor(private g: Game, private board: Board, private nuts: Seated[], onTouch: () => void) {
    const moods = moodsOf(nuts.map(n => n.kind), nuts.map(n => n.seat), 'day')
    this.sprite = g.add(miniTray(nuts, moods), { hitRect: [-60, -106, 120, 214] })
    this.sprite.rot = -5
    this.sprite.idle('breathe', 0.5)
    g.tap(this.sprite, () => { onTouch(); this.play(); this.reach() })
    const drag = g.drag(this.sprite, {
      lift: 1.15, home: false, keep: true,
      // Only clearly on top of the big tray counts: a nudge with the ball of the thumb must not skip the game.
      targets: () => { const t = layout(g).tray, s = this.sprite; return Math.abs(s.x - t.x) < t.w / 2 - 45 && Math.abs(s.y - t.y) < t.h / 2 - 40 ? [{ x: s.x, y: s.y, r: 1e4 }] : [] },
      onGrab: onTouch,
      onMove: (_, on) => this.welcome(!!on),
      onEnd: () => this.welcome(false),
      onDrop: () => { if (board.locked) return false; this.chosen = true; drag.enabled = false; return true },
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
  private get at() { return layout(this.g).last }
  private back(): void { void this.sprite.to({ x: this.at.x, y: this.at.y }, { d: 0.4, ease: 'back' }) }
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
  leave(): void { void this.sprite.to({ x: -260 }, { d: 0.4, ease: 'inBack' }).then(() => this.sprite.remove()) }
}
