import type { Control, Game, Sprite } from '../../kit'
import { geo, SPAN } from './layout'
import { printArt, PAINT, type Mark } from './objects'
import { P } from './palette'
import { NEIGHBOURS, neighbourArt } from './people'
import { chalkArt, houseArt, lampArt, sillArt, skyArt, slabArt } from './scenery'
import { markSound, noteFor } from './sound'

/** One cell of road. Cells are numbered along the whole street, also into the past. */
export interface Cell { wet?: boolean; mark?: Mark; paint?: boolean; /** Which face the mayor pulls. */ look?: number }
interface Column { slab: Sprite; mark: Sprite; paint: Sprite; shown: string }
interface House { box: Sprite; who: Sprite; tap: Control }

const mod = (a: number, n: number) => ((a % n) + n) % n
/** Houses stand further away: while six cells pass, one house does. */
const CELLS_PER_HOUSE = 6
/** How far left and right of its post a lamp's arm and the chalk beside it reach. */
const LAMP_REACH = 410, LAMP_RIGHT = 170

/**
 * The street: a long row of cells of which only the visible ones exist as pictures. `scroll` is the cell at the left
 * edge of the stage; houses, lamps and everything anchored to a cell follow it.
 */
export class Street {
  scroll = 0
  private cells = new Map<number, Cell>()
  private columns = new Map<number, Column>()
  private houses = new Map<number, House>()
  private lamps = new Map<number, Sprite>()
  private tongues = new Set<Sprite>()
  private drawn = NaN
  private layers: Record<'houses' | 'slabs' | 'stream' | 'marks' | 'lamps', Sprite>
  /** Called when a neighbour is tapped. */
  onNeighbour: () => void = () => {}

  constructor(private g: Game, lampLayer: Sprite) {
    const add = () => g.add('', { layer: 'back' })
    this.layers = { houses: add(), slabs: add(), stream: add(), marks: add(), lamps: lampLayer }
    g.background(g => skyArt(g, geo(g)))
    g.onLayout(() => { this.clear(); this.show() })
  }

  // ------------------------------------------------------------------ cells
  at(i: number): Cell { return this.cells.get(i) ?? {} }
  /** Describe a cell. Shows at once if it is in view. */
  set(i: number, cell: Cell): void { this.cells.set(i, cell); this.redraw(i) }
  /** Stage x of a place on the road, in cells. */
  x(cell: number): number { return (cell - this.scroll) * geo(this.g).cell }
  /** The middle of a cell on the stage. */
  middle(i: number): { x: number; y: number } { return { x: this.x(i + 0.5), y: geo(this.g).mid } }

  /** Something hits the cement and leaves its shape. */
  print(i: number, mark: Mark, look = 0): void {
    this.set(i, { wet: true, mark, look })
    const c = this.columns.get(i); if (!c) return
    if (mark === 'hop') { c.mark.sx = c.mark.sy = 0.2; void c.mark.to({ sx: geo(this.g).print, sy: geo(this.g).print }, { d: 0.35, ease: 'elastic' }) } else void c.mark.squash(0.12)
  }
  /** The drum rolls back and leaves the cell smooth. */
  flatten(i: number): void {
    const c = this.columns.get(i), old = this.at(i)
    this.cells.set(i, { wet: true })
    if (!c || !old.mark) return
    c.shown = ''
    void c.mark.to({ sy: 0.02, alpha: 0 }, { d: 0.12 }).then(() => { if (!this.at(i).mark) this.redraw(i) })
  }
  /** Paint wells up in a print. `quiet` for the many at once of a skipped show. */
  fill(i: number, step: number, delay = 0): void {
    const cell = this.at(i); if (!cell.mark) return
    this.cells.set(i, { ...cell, paint: true })
    noteFor(this.g, cell.mark, step, delay)
    this.stream(i)
    const c = this.columns.get(i); if (!c) return
    if (cell.mark === 'hop') { void c.mark.hop(16, 0.3); return }
    c.shown = this.key(i)
    c.paint.draw(printArt(cell.mark, true, cell.look)); c.paint.alpha = 1; c.paint.scale = 0.35
    void c.paint.to({ scale: 1 }, { d: 0.38, ease: 'back' }); void c.mark.pop(1.1)
    const p = this.middle(i)
    this.g.burst(p.x, p.y, { n: 5, shape: 'drop', colors: [PAINT[cell.mark]], power: 190, gravity: 700, life: 0.5, size: 9, angle: -90, spread: 130 })
  }
  /** The paint goes back where it came from. */
  drain(i: number): void {
    const cell = this.at(i); if (!cell.paint) return
    this.cells.set(i, { ...cell, paint: false })
    const c = this.columns.get(i); if (!c) return
    c.shown = this.key(i)
    void c.paint.to({ scale: 0.2, alpha: 0 }, { d: 0.16, ease: 'in' })
  }
  /** A tongue of paint licks over from the cell before. */
  private stream(i: number): void {
    const before = this.at(i - 1).mark, q = geo(this.g)
    if (!before || before === 'hop') return
    const s = this.g.add(`<path d="M0 -17C${q.cell * 0.5} -25 ${q.cell} -12 ${q.cell} 0C${q.cell} 12 ${q.cell * 0.5} 25 0 17Z" fill="${PAINT[before]}"/>`, { parent: this.layers.stream, x: this.x(i - 0.5), y: q.mid, sx: 0.1, sy: q.print })
    this.tongues.add(s)
    void s.to({ sx: 1 }, { d: 0.13, ease: 'linear' }).then(() => s.to({ sy: 0 }, { d: 0.25 })).then(() => { s.remove(); this.tongues.delete(s) })
  }
  /** Touched: the print jumps and makes itself heard. */
  sing(i: number): void {
    const cell = this.at(i), c = this.columns.get(i)
    if (!cell.mark || !c) return
    if (cell.paint) noteFor(this.g, cell.mark, mod(i, 8)); else markSound(this.g, cell.mark, 0.8)
    void c.mark.hop(18, 0.32); void c.mark.wobble(7)
  }
  /** The cell under a stage point, or null beside the road. */
  cellAt(p: { x: number; y: number }): number | null {
    const q = geo(this.g)
    return p.y > q.top - 8 && p.y < q.front + 8 ? Math.floor(p.x / q.cell + this.scroll) : null
  }

  // ------------------------------------------------------------------ the whole street
  /** Move along until `to` is the first cell on the stage. */
  async slide(to: number, d = 1.2): Promise<void> { await this.g.tween(this as Street, { scroll: to }, { d, ease: 'inOut' }) }

  /** Everybody at a window who can be seen. */
  neighbours(): Sprite[] { return [...this.houses.values()].map(h => h.who) }
  /** All windows pull the same face for a while. */
  mood(mood: 'smile' | 'joy' | 'wow' | 'happy', sec = 2, wave = false): void {
    const run = (this.moodRun = {})
    for (const [k, h] of this.houses) this.look(h, k, mood, wave)
    this.g.after(sec, () => { if (run === this.moodRun) for (const [k, h] of this.houses) this.look(h, k, 'smile', false) })
  }
  private moodRun = {}
  private look(h: House, k: number, mood: 'smile' | 'joy' | 'wow' | 'happy', wave: boolean): void {
    h.who.draw(neighbourArt(NEIGHBOURS[mod(k, 3)], mood, wave, [0, mood === 'smile' ? 0 : 0.8]))
    if (mood !== 'smile') void h.who.squash(-0.1)
  }

  private clear(): void {
    for (const c of this.columns.values()) { c.slab.remove(); c.mark.remove() }
    for (const h of this.houses.values()) { h.tap.off(); h.box.remove() }
    for (const l of this.lamps.values()) l.remove()
    for (const s of this.tongues) s.remove()
    this.columns.clear(); this.houses.clear(); this.lamps.clear(); this.drawn = NaN
  }
  /** Create what has come into view, drop what has left it, put everything in its place. Called on every frame. */
  show(): void {
    if (this.drawn === this.scroll) return
    this.drawn = this.scroll
    const { g } = this, q = geo(g), v = g.view, lo = Math.floor(this.scroll + v.x / q.cell), hi = Math.floor(this.scroll + (v.x + v.w) / q.cell)
    sync(this.columns, lo, hi, i => this.column(i), c => { c.slab.remove(); c.mark.remove() })
    for (const [i, c] of this.columns) { c.slab.x = this.x(i); c.mark.x = this.x(i + 0.5) }

    const hx = (k: number) => q.houseX + (k - this.scroll / CELLS_PER_HOUSE) * q.house
    const first = (v.x - q.houseX) / q.house + this.scroll / CELLS_PER_HOUSE
    sync(this.houses, Math.floor(first + 0.5), Math.floor(first + v.w / q.house + 0.5), k => this.house(k), h => { h.tap.off(); h.box.remove() })
    for (const [k, h] of this.houses) h.box.x = hx(k)

    const lampOf = (x: number) => (x - q.lamp) / (q.cell * SPAN / 2) + this.scroll / (SPAN / 2)
    sync(this.lamps, Math.ceil(lampOf(v.x - LAMP_RIGHT)), Math.floor(lampOf(v.x + v.w + LAMP_REACH)), k => this.lamp(k), s => s.remove())
    for (const [k, s] of this.lamps) s.x = q.lamp + (k * (SPAN / 2) - this.scroll) * q.cell
  }
  /**
   * A lamp post, and what is chalked on the pavement beside it: on the child's own street, left of the works, and
   * everywhere below the crate if the glass is tall enough.
   */
  private lamp(k: number): Sprite {
    const { g } = this, q = geo(g), y = q.top - 8, s = g.add(lampArt(y - q.rope.from, q.lamp - q.rope.x), { parent: this.layers.lamps, y, inert: true })
    const low = g.view.y + g.view.h, tall = low - q.tray.y > 190, top = tall ? q.tray.y + 82 : q.front
    if (tall || k < -2) g.add(chalkArt(mod(k, 2) === 0), { parent: s, x: q.chalk, y: (top + low) / 2 - y })
    return s
  }
  private column(i: number): Column {
    const q = geo(this.g), slab = this.g.add('', { parent: this.layers.slabs, inert: true })
    const mark = this.g.add('', { parent: this.layers.marks, y: q.mid, scale: q.print, inert: true }), paint = this.g.add('', { parent: mark, alpha: 0 })
    const c: Column = { slab, mark, paint, shown: '' }
    this.paintColumn(i, c)
    return c
  }
  private key(i: number): string { const c = this.at(i); return `${c.wet ? 'w' : ''}${c.mark ?? ''}${c.look ?? 0}${c.paint ? 'p' : ''}` }
  private redraw(i: number): void { const c = this.columns.get(i); if (c && c.shown !== this.key(i)) this.paintColumn(i, c) }
  private paintColumn(i: number, c: Column): void {
    const cell = this.at(i), q = geo(this.g)
    c.shown = this.key(i)
    c.slab.draw(slabArt(q, !!cell.wet, i))
    c.mark.stop(); c.mark.alpha = 1; c.mark.scale = q.print
    c.mark.draw(cell.mark ? printArt(cell.mark, false, cell.look) : '')
    c.paint = this.g.add(cell.mark && cell.paint && cell.mark !== 'hop' ? printArt(cell.mark, true, cell.look) : '', { parent: c.mark })
  }
  private house(k: number): House {
    const q = geo(this.g), { g } = this, box = g.add(houseArt(q, k), { parent: this.layers.houses })
    const who = g.add(neighbourArt(NEIGHBOURS[mod(k, 3)]), { parent: box, y: q.winBottom - 4, hitRect: [-60, -126, 120, 130] }).idle('sway', 0.5, 3)
    g.add(sillArt(q, k), { parent: box, inert: true })
    const h: House = { box, who, tap: g.tap(who, () => {
      this.onNeighbour()
      this.look(h, k, 'happy', true); void who.hop(14, 0.3); g.sfx('chirp', { pitch: [0.6, 0.85, 1.2][mod(k, 3)] })
      g.after(1.1, () => { if (!who.removed) this.look(h, k, 'smile', false) })
    }) }
    return h
  }
  /** Crumbs of wet cement. */
  splat(i: number, n = 7): void {
    const p = this.middle(i), q = geo(this.g)
    this.g.burst(p.x, p.y + 50 * q.print, { n, shape: 'dot', colors: [P.sheen, P.wetDeep, P.dome], power: 240, gravity: 900, life: 0.45, size: 8, angle: -90, spread: 150 })
  }
}
/** Keep exactly the items lo…hi in the map. */
function sync<T>(map: Map<number, T>, lo: number, hi: number, make: (k: number) => T, drop: (t: T) => void): void {
  for (const [k, t] of map) if (k < lo || k > hi) { drop(t); map.delete(k) }
  for (let k = lo; k <= hi; k++) if (!map.has(k)) map.set(k, make(k))
}
