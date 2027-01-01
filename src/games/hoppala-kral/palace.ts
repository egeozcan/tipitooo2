import type { Game, Pt, Sprite } from '../../kit'
import type { Actor } from './actors'
import { Carpet } from './carpet'
import { King } from './king'
import { places, type Places } from './layout'
import { Lift } from './lift'
import { Sounds } from './sound'
import { Talk } from './talk'
import { P } from './palette'

/** A finger that holds something. */
export interface Grip { move(p: Pt): void; up(p: Pt, cancelled: boolean): void }
/** Something on the stage that answers a touch. The box is in stage units. */
export interface Thing {
  x: number; y: number; w: number; h: number
  tap?: () => void
  /** Can be carried or pushed. */
  grab?: (p: Pt) => Grip
  /** Wins over the king: something that he wears. */
  first?: boolean
}
/** One part of the palace that fills the screen. Its x runs like the stage's, its ground is 0 on the left. */
export interface Scene {
  /** Ground height at x, its corners, and the height at the right end. */
  rise(x: number): number
  corners(): number[]
  readonly total: number
  medallions(): { x: number; glow: number }[]
  readonly actors: Actor[]
  things(): Thing[]
  /** Draw and place everything for the current screen. */
  layout(): void
  /** How far it is pushed aside while the view moves. */
  shift(dx: number, dy: number): void
  remove(): void
}

/** The palace: the endless carpet, the king on it, the child's end of it, and the rooms that pass by. */
export class Palace {
  readonly carpet: Carpet
  readonly king: King
  readonly lift: Lift
  readonly sound: Sounds
  readonly talk: Talk
  scene: Scene | null = null
  private next: Scene | null = null
  private pan = { t: 0 }
  /** Draws between carpet and king: rooms put their people here. */
  readonly people: Sprite
  onKingTap: () => void = () => {}
  /** Something that everybody must see; otherwise they watch the waves. */
  focus: () => Pt | null = () => null
  /** Seconds since the last touch. */
  quiet = 0
  private grip: Grip | null = null

  constructor(readonly g: Game) {
    this.sound = new Sounds(g); this.talk = new Talk(g)
    this.carpet = new Carpet(g)
    this.people = g.add('')
    this.king = new King(g, places(g).king)
    this.lift = new Lift(g, this.carpet)
    this.king.talking = () => this.talk.kingTalks
    this.king.watch = () => this.eyes()
    const { carpet } = this
    carpet.rise = x => this.rise(x)
    carpet.corners = () => this.parts().flatMap(s => s.scene.corners().map(x => x + s.dx))
    carpet.medallions = () => this.parts().flatMap(s => s.scene.medallions().map(m => ({ ...m, x: m.x + s.dx })))
    carpet.shift = () => (this.next ? -this.pan.t * this.width : 0)
    g.surface({
      down: p => { this.quiet = 0; if (this.lift.inZone(p) && this.lift.enabled) this.lift.down(p); else this.touch(p) },
      move: p => { this.quiet = 0; if (this.grip) this.grip.move(p); else this.lift.move(p) },
      up: (p, cancelled) => { if (this.grip) { this.grip.up(p, cancelled); this.grip = null } else this.lift.up(p, cancelled) },
    })
    g.onLayout(() => {
      this.king.root.scale = this.p.king
      this.endPan()
      this.scene?.layout(); this.scene?.shift(0, 0)
    })
    g.tick((dt, now) => {
      this.quiet += dt
      if (this.lift.active || this.grip) this.quiet = 0
      if (this.next) this.place()
      const look = this.eyes()
      for (const { scene } of this.parts()) for (const a of scene.actors) a.update(dt, now, look)
    })
  }
  get p(): Places { return places(this.g) }
  private get width(): number { return this.g.view.w }

  /** Everybody watches the wave, or the hand that makes the next one. */
  private eyes(): Pt | null {
    const focus = this.focus(), h = this.carpet.busiest
    if (focus) return focus
    if (h && h.size > 0 && h.x < this.g.view.x + this.g.view.w) return { x: h.x, y: this.carpet.top(h.x) - 20 }
    return this.lift.active ? { x: this.p.end, y: this.carpet.top(this.p.end) - 20 } : null
  }

  // ------------------------------------------------------------------ rooms

  private parts(): { scene: Scene; dx: number; dy: number }[] {
    const { scene, next, pan, width } = this
    if (!scene) return []
    if (!next) return [{ scene, dx: 0, dy: 0 }]
    return [{ scene, dx: -pan.t * width, dy: pan.t * scene.total }, { scene: next, dx: (1 - pan.t) * width, dy: (pan.t - 1) * scene.total }]
  }
  private rise(x: number): number {
    const [a, b] = this.parts()
    if (!a) return 0
    const s = b && x >= this.g.view.x + b.dx ? b : a
    return s.scene.rise(x - s.dx) - s.dy
  }
  /** Stage x of something in a scene, also while the view moves. */
  toStage(scene: Scene, x: number): number { return x + (this.parts().find(s => s.scene === scene)?.dx ?? 0) }
  private place(): void { for (const s of this.parts()) s.scene.shift(s.dx, s.dy) }
  enter(scene: Scene): void { this.scene?.remove(); this.scene = scene; scene.layout(); scene.shift(0, 0) }
  /** The view moves on into the next room; it starts at the height where the last one ended. */
  async panTo(next: Scene, d = 1.25): Promise<void> {
    this.next = next; this.pan.t = 0
    next.layout(); this.place()
    await this.g.tween(this.pan, { t: 1 }, { d, ease: 'inOut' })
    this.endPan()
  }
  get panning(): number { return this.next ? this.pan.t : 1 }
  private endPan(): void {
    const { next } = this
    if (!next) return
    this.next = null
    this.g.clock.stop(this.pan)
    this.scene?.remove(); this.scene = next
    next.layout(); next.shift(0, 0)
  }

  // ------------------------------------------------------------------ touch

  private touch(p: Pt): void {
    const { king, g } = this, k = king.root, things = this.scene?.things() ?? []
    const nearest = (list: Thing[]): Thing | null => {
      let best: Thing | null = null, near = 1
      for (const t of list) {
        const d = Math.max(Math.abs(p.x - t.x) / (t.w / 2), Math.abs(p.y - t.y) / (t.h / 2))
        if (d < near) { near = d; best = t }
      }
      return best
    }
    const worn = nearest(things.filter(t => t.first))
    if (!worn && Math.abs(p.x - k.x) < 78 * k.scale + 12 && p.y > k.y - 215 * k.scale && p.y < k.y + 26) { this.onKingTap(); return }
    const best = worn ?? nearest(things)
    if (best?.grab) { this.grip = best.grab(p); return }
    if (best) best.tap?.()
    else {
      // Pof: a dimple, and the tassel says: over here.
      this.sound.dimple()
      const y = p.x > this.p.end ? this.carpet.top(p.x) : 1e4
      if (Math.abs(p.y - y) < 60) g.fx.ring(p.x, y, 44, P.goldLight, 0.35)
      else g.fx.ring(p.x, p.y, 34, '#ffffff', 0.3)
    }
    this.lift.beckon()
  }
}
