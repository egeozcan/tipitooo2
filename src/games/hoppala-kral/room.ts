import type { Game, Pt, Sprite } from '../../kit'
import { Guard, Harpist, PROPS, Rifki, type Actor } from './actors'
import { looseCrown } from './king-art'
import type { Palace, Scene, Thing } from './palace'
import { WALLS, type Wall } from './palette'
import type { Frame, Track } from './ride'
import { isStairs, type Plan, type Trouble } from './rules'
import { boardArt, canvasArt, chandelierArt, doorSteam, FRAME_UP, frameArt, frameGlow, gallery, LIP, riseAt, risers, ROPE, roomArt, stepGlow, type Decor, type Riser } from './scenery'

/** The board with the picture frame. It swings when a king meets it. */
class Board implements Frame {
  private board: Sprite
  private canvas: Sprite
  readonly slot: Sprite
  private border: Sprite
  private shine: Sprite
  size = 0
  constructor(private g: Game, parent: Sprite, private high: boolean) {
    this.board = g.add('', { parent })
    const art = g.add('', { parent: this.board })
    this.canvas = g.add('', { parent: this.board })
    const back = g.add('', { parent: this.canvas })
    this.slot = g.add('', { parent: this.canvas })
    this.border = g.add('', { parent: this.canvas })
    this.shine = g.add('', { parent: this.canvas, alpha: 0 })
    this.redraw = () => {
      art.draw(boardArt(high, this.size)); back.draw(canvasArt(this.size)); this.border.draw(frameArt(this.size)); this.shine.draw(frameGlow(this.size))
    }
    this.board.idle('sway', 0.12, 4)
  }
  private redraw: () => void
  place(x: number, bottom: number, size: number): void {
    if (size !== this.size) { this.size = size; this.redraw() }
    this.g.clock.stop(this.board); this.board.rot = 0
    this.board.at(x, bottom - ROPE); this.canvas.at(0, ROPE - FRAME_UP); this.canvas.sx = 1
  }
  bump(): void { this.board.rot = -4.5; void this.board.to({ rot: 0 }, { d: 1.5, ease: 'elastic' }) }
  async spin(): Promise<void> {
    const { g, canvas } = this, turn = { a: 0 }
    for (const d of [0, 0.16, 0.32, 0.5]) g.after(d, () => g.sfx('whoosh', { pitch: 1.1 + d, vol: 0.5 }))
    await g.tween(turn, { a: 3 }, { d: 0.75, ease: 'inOut', onUpdate: () => { canvas.sx = Math.cos(turn.a * Math.PI * 2) || 0.001 } })
    canvas.sx = 1
  }
  glow(on: boolean): void { void this.shine.to({ alpha: on ? 1 : 0 }, { d: 0.15 }) }
  hit(): void { this.bump(); this.g.sfx('creak', { pitch: 1.3 }); void this.canvas.wobble(this.high ? 5 : 7) }
  get at(): Pt { return this.canvas.center() }
}

const WALL_OF: Wall[] = [WALLS.green, WALLS.lilac, WALLS.blue]

/** One room of the corridor: obstacles, people and, at its end, Rıfkı in the door to breakfast. */
export class Room implements Scene, Track {
  readonly actors: Actor[] = []
  readonly rifki: Rifki
  readonly guard: Guard | null = null
  readonly frame: Board | null = null
  /** The crown on its medallion. */
  readonly crown: Sprite | null = null
  readonly chandelier: Sprite | null = null
  private back: Sprite
  private wall: Sprite
  private steam: Sprite
  private edges: Sprite
  private front: Sprite
  private list: Riser[] = []
  private dx = 0
  private spots: { actor: Actor; gap: number }[] = []
  private shining: Record<Trouble, number> = { arch: 0, step: 0, crown: 0 }

  constructor(private w: Palace, readonly plan: Plan, private nr: number) {
    const { g } = w
    this.back = g.add('', { layer: 'back' })
    this.wall = g.add('', { parent: this.back })
    this.steam = g.add(doorSteam(), { parent: this.back }).idle('sway', 1.6, 3.4)
    this.edges = g.add('', { parent: this.back, alpha: 0 })
    if (plan.arch) this.frame = new Board(g, this.back, plan.arch.high)
    if (!nr) this.chandelier = g.add('', { parent: this.back })
    this.front = g.add('', { parent: w.people })
    const free = [2, 3, 4, 1].filter(k => k !== plan.arch?.gap && k !== plan.step?.gap && !(isStairs(plan) && k === 4))
    const put = <A extends Actor>(make: (x: () => number) => A, gap: number): A => { const a = make(() => this.w.p.gap[gap] + this.dx); this.actors.push(a); this.spots.push({ actor: a, gap }); return a }
    const props = g.rnd.shuffle(PROPS), prop = (i: number, gap: number) => { const P = props[i]; put(x => new P(g, w.carpet, x, this.front), gap) }
    if (!nr) { put(x => new Harpist(g, w.carpet, x, this.front), 2); prop(0, 3); prop(1, 4) } else {
      const obstacle = plan.arch?.gap ?? plan.step?.gap ?? 1, near = [...free].sort((a, b) => Math.abs(a - obstacle) - Math.abs(b - obstacle))
      this.guard = put(x => new Guard(g, w.carpet, x, this.front), near[0])
      if (near[1]) prop(0, near[near.length - 1])
    }
    this.rifki = new Rifki(g, w.carpet, () => this.w.p.door.x + this.dx, this.front)
    this.actors.push(this.rifki)
    // Until it boings off his head there is only the one that he wears.
    if (plan.crown) { this.crown = g.add(looseCrown(), { parent: this.front }); this.crown.visible = false }
  }

  // ------------------------------------------------------------------ ground

  rise(x: number): number { return riseAt(this.list, x) }
  corners(): number[] { return this.list.flatMap(r => [r.x - LIP, r.x + LIP]) }
  get total(): number { return this.list[this.list.length - 1]?.to ?? 0 }
  medallions(): { x: number; glow: number }[] { return this.w.p.med.map((x, i) => ({ x, glow: i && i === this.plan.crown ? this.shining.crown : 0 })).filter((_, i) => !(isStairs(this.plan) && i === 3)) }

  layout(): void {
    const { g, p } = this.w, { plan } = this, base = p.line
    this.list = risers(plan, p)
    this.wall.draw(roomArt(g.view, p, plan, this.decor()))
    this.edges.draw(stepGlow(p, this.list))
    this.steam.at(p.door.x + 30, base - 44 - this.total - p.door.h - 26)
    if (this.frame && plan.arch) {
      // A high board over the upper floor of a wide screen would hang in the cornice: a little lower, with a smaller picture.
      const x = p.gap[plan.arch.gap], up = this.rise(x), tight = plan.arch.high && up > 100 && !g.portrait
      this.frame.place(x, base - up - (plan.arch.high ? p.high : p.low) + (tight ? 24 : 0), p.frame - (tight ? 12 : 0))
    }
    if (this.chandelier) { const drop = 320; this.chandelier.draw(chandelierArt(drop)); this.chandelier.at(p.chandelier.x - 106, p.chandelier.y - drop + 12) }
    for (const a of this.actors) a.layout()
    this.shift(this.dx, this.dy)
  }
  /** Windows stand where no board hangs; pictures fill what is left. */
  private decor(): Decor {
    const { g, p } = this.w, { plan, nr } = this, tall = g.portrait, free = [1, 2, 3, 4].filter(k => k !== plan.arch?.gap && !(plan.step && k >= plan.step.gap))
    const v = g.view, wall = nr ? WALL_OF[(nr - 1) % 3] : WALLS.hall, sun = nr / 4
    const size = tall ? { w: 150, h: 330, up: 190 } : { w: 150, h: 250, up: 150 }
// Beside the board, not behind it.
    const aside = plan.arch?.gap === free[0] + 1 ? (tall ? -70 : -50) : tall ? 42 : 55
    const xs = !nr ? [tall ? 196 : 340] : free.length ? [p.gap[free[0]] + aside] : []
    const windows = xs.map(x => ({ x, ...size }))
    const top = gallery(v, plan.arch ? p.gap[plan.arch.gap] : nr ? null : p.chandelier.x - 106), pictures = [{ x: tall ? 62 : 82, y: tall ? 420 : 232 }, ...top.pictures]
    if (!nr && !tall) pictures.push({ x: 196, y: 248 })
    for (let x = -130; x > v.x + 60; x -= 220) { windows.push({ x, ...size }); pictures.push({ x: x - 110, y: pictures[0].y }) }
    for (let x = p.door.x + (tall ? 190 : 200); x < v.x + v.w - 40; x += 220) windows.push({ x, ...size, up: size.up + this.total })
    return { wall, sun, windows, pictures, tall: top.tall }
  }

  private dy = 0
  shift(dx: number, dy: number): void {
    this.dx = dx; this.dy = dy
    this.back.at(dx, dy)
    this.placeCrown()
  }
  private placeCrown(): void {
    const k = this.crown, { p, carpet } = this.w
    if (!k || !k.visible || k.data.flying) return
    const x = p.med[this.plan.crown!] + this.dx
    k.at(x, p.line - carpet.rise(x) - carpet.lift(x) - 2); k.scale = p.king * 0.95; k.rot = carpet.slope(x) * 0.5
  }
  /** Called on every frame by the round. */
  live(): void { this.placeCrown() }

  // ------------------------------------------------------------------ signals

  /** The thing he missed shines while the lift is right. */
  shine(what: Trouble | null, on: boolean): void {
    for (const t of ['arch', 'step', 'crown'] as const) {
      const goal = on && t === what ? 1 : 0
      if (goal === this.shining[t]) continue
      if (t === 'arch') this.frame?.glow(!!goal)
      if (t === 'step') void this.edges.to({ alpha: goal }, { d: 0.15 })
      void this.w.g.tween(this.shining, { [t]: goal }, { d: 0.15 })
      if (t === 'crown' && goal) void this.crown?.pop(1.25)
    }
  }
  /** The guard topples to the side where everybody can see it: not behind the king in the door or behind somebody else. */
  salute(): void {
    const at = this.spots.find(s => s.actor === this.guard)?.gap ?? 1
    void this.guard?.salute(at === 4 || this.spots.some(s => s.gap === at + 1) ? -1 : 1)
  }
  crownHop(): void { const k = this.crown; if (k?.visible) { void k.hop(70); void k.wobble(20); this.w.sound.boing() } }

  things(): Thing[] {
    const { p, g } = this.w, out: Thing[] = []
    for (const a of this.actors) out.push({ x: a.root.x, y: a.root.y - (a.box.h * p.cast) / 1.6, w: Math.max(112, a.box.w * 2), h: a.box.h + 20, tap: () => a.tap() })
    if (this.frame) { const c = this.frame.at; out.push({ x: c.x, y: c.y, w: 150, h: 150, tap: () => this.frame!.hit() }) }
    if (this.crown?.visible && !this.crown.data.flying) out.push({ x: this.crown.x, y: this.crown.y - 30, w: 112, h: 112, tap: () => this.crownHop() })
    if (this.chandelier) out.push({ x: p.chandelier.x - 106, y: p.chandelier.y - 30, w: 230, h: 130, tap: () => this.jingle() })
    out.push({ x: p.door.x, y: p.line - this.total - p.door.h - 20, w: 130, h: 110, tap: () => { void this.steam.pop(1.5); g.sfx('bubble', { pitch: 1.3 }); g.noise({ from: 3000, to: 5000, dur: 0.4, vol: 0.06, attack: 0.1 }) } })
    return out
  }
  jingle(v = 7): void { const { g } = this.w; void this.chandelier?.wobble(v * 0.5); [93, 96, 100, 98].forEach((n, i) => g.note('bell', n, { vol: 0.13, delay: i * 0.05 })) }
  /** Where hands can hold the chandelier, with its swing. */
  get handle(): Pt { const { p } = this.w, c = this.chandelier!, a = (c.rot * Math.PI) / 180, d = { x: 100, y: 312 }; return { x: c.x + d.x * Math.cos(a) - d.y * Math.sin(a) || p.chandelier.x, y: c.y + d.x * Math.sin(a) + d.y * Math.cos(a) } }

  remove(): void { this.back.remove(); this.front.remove() }
}
