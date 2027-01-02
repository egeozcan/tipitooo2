import type { Control, DragControl, Game, Pt, Sprite } from '../../kit'
import { hookOf, ingredientArt, type Kind, type Look } from './ingredient-art'

/** Where an ingredient belongs right now. On its way there it is already counted as being there. */
export type Place = 'pot' | 'surface' | 'line' | 'cloth' | 'hand' | 'basket' | 'away'
/** Its size in each place. */
export const SIZE: Record<Place, number> = { pot: 0.9, surface: 1.05, line: 0.84, cloth: 1, hand: 1.05, basket: 0.7, away: 0.84 }

interface Flight { t: number; d: number; h: number; from: Pt; spin: number; land?: () => void }

export class Ingredient {
  readonly sprite: Sprite
  place: Place = 'pot'
  /** Its step in the recipe, 0 = first; -1 while it is not part of the soup. */
  slot = -1
  /** Its place on the cloth, or -1. */
  seat = -1
  drag!: DragControl; touch!: Control
  flight: Flight | null = null
  /** The elastic it hangs on: how far it is stretched, and how fast. */
  dy = 0; vy = 0
  /** Seconds left of peeping out of the soup. */
  peek = 0
  /** Stands in the soup, cut off at the surface. */
  inSoup = false
  /** A stop on its way: it flies here first, and is not there yet when it arrives. */
  aim: (() => Pt) | null = null
  /** In a hand: where it was taken from, where the finger is, and whether letting go means anything. */
  before: { place: Place; slot: number; seat: number; p: number; turned: number } | null = null
  finger: Pt | null = null
  mayDrop = false
  /** Where it would rather be looked for: drawn with a sidelong glance. */
  private look: [number, number] = [0, 0]
  private mood: Look = 'smile'; private moodFor = 0; private rest: Look = 'smile'; private restLook: [number, number] = [0, 0]

  constructor(g: Game, readonly kind: Kind, parent: Sprite) {
    this.sprite = g.add(ingredientArt(kind), { parent })
    this.sprite.visible = false
  }
  /** Changes its face, for a while or for good. */
  feel(mood: Look, sec = 0, look: [number, number] = [0, 0]): void {
    if (!sec) { this.rest = mood; this.restLook = look }
    this.moodFor = sec
    if (mood === this.mood && look[0] === this.look[0] && look[1] === this.look[1]) return
    this.mood = mood; this.look = look
    this.sprite.draw(ingredientArt(this.kind, mood, look))
  }
  /** Whatever it was sulking about is over: a smile again, as soon as the short face it makes just now is gone. */
  cheerUp(): void { this.rest = 'smile'; this.restLook = [0, 0]; if (this.moodFor <= 0) this.feel('smile') }
  get hook(): number { return hookOf(this.kind) * SIZE.line }
  /** Starts an arc from wherever it is; the kitchen leads it to its place. */
  fly(d: number, h: number, land?: () => void, spin = 0): void { this.flight = { t: 0, d, h, from: { x: this.sprite.x, y: this.sprite.y }, spin, land } }
  get flying(): boolean { return !!this.flight }

  /** Moves towards `target`, which may itself be moving. */
  update(dt: number, target: Pt): void {
    if (this.moodFor > 0 && (this.moodFor -= dt) <= 0) this.feel(this.rest, 0, this.restLook)
    const f = this.flight, s = this.sprite
    if (f) {
      f.t = Math.min(1, f.t + dt / f.d)
      const e = f.t
      s.at(f.from.x + (target.x - f.from.x) * e, f.from.y + (target.y - f.from.y) * e - Math.sin(e * Math.PI) * f.h)
      s.rot = f.spin * (1 - (1 - e) ** 2) + Math.sin(e * Math.PI) * 10
      if (f.t >= 1) { this.flight = null; s.rot = 0; f.land?.() }
      return
    }
    s.at(target.x, target.y)
  }
  /** Bounces on its elastic. */
  spring(dt: number): void {
    const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n
    for (let i = 0; i < n; i++) { this.vy += (-190 * this.dy - 5.5 * this.vy) * h; this.dy += this.vy * h }
  }
}
