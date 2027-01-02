import type { Game, Pt, Sprite } from '../../kit'
import { type RoomId } from './deck'
import { floorOf, type Lay } from './layout'
import { ribbon } from './paper'
import { at } from './palette'
import { print, type Theme } from './prints'

/** Which piece of paper lies where. `pass` counts how often it has been laid over the same link before. */
interface Piece { from: RoomId; to: RoomId; pass: number; part: number; sprite: Sprite }
const WIDTH = 28, MOST = 24

/** The paper behind the roll: one piece per link, each with the prints of the room it leaves. Rebuilt from the route whenever the ship is laid out anew. */
export class Trail {
  private pieces: Piece[] = []
  /** How far from the middle of a room the roll comes to rest. */
  aside: (r: RoomId) => number = () => 0
  constructor(private g: Game, private layer: Sprite, private lay: () => Lay, private theme: (r: RoomId) => Theme) {}

  /** A new piece from `from` to `to`, still rolled up. */
  add(from: RoomId, to: RoomId): Piece {
    const pass = this.pieces.filter(p => (p.from === from && p.to === to) || (p.from === to && p.to === from)).length
    const piece: Piece = { from, to, pass, part: 0, sprite: this.g.add('', { parent: this.layer, inert: true }) }
    this.pieces.push(piece)
    if (this.pieces.length > MOST) this.pieces.shift()!.sprite.remove()
    return piece
  }
  get last(): Piece | undefined { return this.pieces[this.pieces.length - 1] }
  /** How much of a piece lies on the floor, 0…1. */
  unroll(p: Piece, part: number): void { p.part = Math.max(0, Math.min(1, part)); this.draw(p) }
  pop(): void { this.pieces.pop()?.sprite.remove() }
  clear(): void { this.pieces.forEach(p => p.sprite.remove()); this.pieces = [] }
  /** All of it whips away: towards the picture strip or the bunting. */
  whipAway(to: Pt): void {
    for (const p of this.pieces) { const { sprite } = p; void sprite.to({ x: to.x * 0.1, y: -60, alpha: 0 }, { d: 0.3, ease: 'in' }).then(() => sprite.remove()) }
    this.pieces = []
  }
  redraw(): void { this.pieces.forEach(p => this.draw(p)) }

  private draw(p: Piece): void {
    if (p.part < 0.02) { p.sprite.draw(''); return }
    const pts = this.points(p), n = pts.length - 1, whole = Math.floor(p.part * n), shown = pts.slice(0, whole + 1)
    if (whole < n) { const a = pts[whole], b = pts[whole + 1], f = p.part * n - whole; shown.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }) }
    const d = 'M' + shown.map(q => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join('L')
    const mark = [0.24, 0.42, 0.6, 0.78].filter(t => t < p.part - 0.04).map((t, i) => { const q = pts[Math.round(t * n)]; return at(+q.x.toFixed(1), +q.y.toFixed(1), print(this.theme(p.from), 22, (i % 2 ? 14 : -12))) }).join('')
    p.sprite.draw(ribbon(d, WIDTH) + mark)
  }
  /** Crumpled along the floor, or hanging down a ladder. */
  private points({ from, to, pass }: Piece): Pt[] {
    const l = this.lay(), a = l.at[from], b = l.at[to], off = pass * 16, n = 16, sideways = Math.abs(a.x - b.x) > 10, a0 = this.aside(from), b0 = this.aside(to)
    return Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n, sag = Math.sin(t * Math.PI * 3) * (sideways ? 5 : 9) * (pass % 2 ? -1 : 1)
      return sideways
        ? { x: a.x + a0 + (b.x + b0 - a.x - a0) * t, y: floorOf(l, from) - WIDTH / 2 - off + sag }
        : { x: a.x + a0 * Math.max(0, 1 - t / 0.16) + b0 * Math.max(0, (t - 0.84) / 0.16) + sag + (pass ? (pass % 2 ? 1 : -1) * 16 * Math.ceil(pass / 2) : 0), y: floorOf(l, from) + (floorOf(l, to) - floorOf(l, from)) * t - WIDTH / 2 }
    })
  }
}
