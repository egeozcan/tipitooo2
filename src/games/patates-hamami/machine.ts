import type { Game, Pt, Sprite } from '../../kit'
import { HALF_DOOR, layoutOf } from './layout'
import { P } from './palette'
import { flapArt, sparkArt } from './props-art'
import { plankArt, type Scene } from './scene'

const tube = (d: string) => `<path d="${d}" fill="none" stroke="#2b2657" stroke-width="17" opacity=".14" transform="translate(2 6)" stroke-linecap="round" stroke-linejoin="round"/>` +
  [[P.brassDark, 17], [P.brass, 12]].map(([c, w]) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`).join('') +
  `<path d="${d}" fill="none" stroke="${P.brassLight}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" transform="translate(-2 -3)"/>`

/** Plank, brass pipes and trapdoors: what connects the ropes with the potatoes. */
export class Machine {
  private flaps: [Sprite, Sprite][]
  /** Counts the orders each door has had, so that a delayed "close" does not undo a newer "open". */
  private moves = [0, 0, 0, 0, 0, 0]
  private pipes: Sprite
  private trap: Sprite; private trapFlaps: Sprite[]

  constructor(private g: Game, private scene: Scene) {
    const deck = scene.on.deck
    this.pipes = g.add('', { parent: deck, inert: true })
    this.flaps = Array.from({ length: 6 }, () => [g.add(flapArt(1), { parent: deck, inert: true }), g.add(flapArt(-1), { parent: deck, inert: true })])
    const hidden = g.add('', { parent: deck, inert: true })
    this.trap = g.add(`<rect x="-46" y="0" width="92" height="28" rx="4" fill="${P.domeDark}"/>`, { parent: deck, inert: true, alpha: 0 })
    this.trapFlaps = [1, -1].map(s => g.add(`<rect x="${s > 0 ? 0 : -46}" y="0" width="46" height="13" rx="5" fill="${P.white}"/><rect x="${s > 0 ? 0 : -46}" y="9" width="46" height="5" rx="2" fill="${P.marble3}"/>`, { parent: this.trap, x: -46 * s, y: 3 }))
    g.onLayout(() => {
      const l = layoutOf(g)
      this.trap.at(l.tellak.x, l.tellak.y)
      // Tellak has a trapdoor of his own on the plank; only a thin seam gives it away.
      const seam = l.portrait ? '' : `<path d="M${l.tellakFall - 46} ${l.plank + 1}v17M${l.tellakFall} ${l.plank + 1}v17M${l.tellakFall + 46} ${l.plank + 1}v17" stroke="${P.marble2}" stroke-width="3"/>`
      hidden.draw(plankArt(l) + seam)
      this.pipes.draw(tube(`M${l.doors[0]} ${l.plank + 26}V${l.arm - 22}Q${l.doors[0]} ${l.arm} ${l.doors[0] + 22} ${l.arm}H${l.doors[5] - 22}Q${l.doors[5]} ${l.arm} ${l.doors[5]} ${l.arm - 22}V${l.plank + 26}`) +
        l.doors.slice(1, 5).map(x => tube(`M${x} ${l.arm}V${l.plank + 26}`)).join('') +
        l.doors.slice(1, 5).map(x => `<circle cx="${x}" cy="${l.arm}" r="12" fill="${P.brassDark}"/><circle cx="${x}" cy="${l.arm - 1}" r="9.500" fill="${P.brass}"/><circle cx="${x - 3}" cy="${l.arm - 4}" r="3" fill="${P.brassLight}"/>`).join('') +
        l.doors.map(x => `<rect x="${x - 15}" y="${l.plank + 22}" width="30" height="9" rx="4" fill="${P.brassDark}"/>`).join(''))
      this.flaps.forEach(([a, b], i) => { a.at(l.doors[i] - HALF_DOOR, l.plank + 2); b.at(l.doors[i] + HALF_DOOR, l.plank + 2) })
    })
  }
  /** Both leaves of trapdoor `i` swing down (or, `up`, out of a climber's way). */
  open(i: number, up = false): void {
    this.moves[i]++
    const [a, b] = this.flaps[i], r = up ? -112 : 84
    void a.to({ rot: r }, { d: up ? 0.16 : 0.3, ease: up ? 'out' : 'bounce' }); void b.to({ rot: -r }, { d: up ? 0.16 : 0.3, ease: up ? 'out' : 'bounce' })
  }
  close(i: number, delay = 0): void {
    const my = ++this.moves[i]
    this.g.after(delay, () => { if (my === this.moves[i]) for (const f of this.flaps[i]) void f.to({ rot: 0 }, { d: 0.28, ease: 'back' }) })
  }
  /** The trapdoor nobody knew about: under Tellak's own stool. */
  openTrap(open: boolean): void {
    this.trap.alpha = 1
    this.trapFlaps.forEach((f, i) => void f.to({ rot: open ? (i ? -86 : 86) : 0 }, { d: 0.3, ease: open ? 'bounce' : 'back' }))
    if (!open) this.g.after(0.32, () => { this.trap.alpha = 0 })
  }
  /** Empty doors clap: tak tak. */
  async clap(list: number[]): Promise<void> {
    for (const deg of [40, 22]) {
      this.g.sfx('knock', { pitch: deg > 30 ? 0.8 : 1 })
      for (const i of list) { const [a, b] = this.flaps[i]; void a.to({ rot: deg }, { d: 0.09 }); void b.to({ rot: -deg }, { d: 0.09 }) }
      await this.g.wait(0.1)
      for (const i of list) this.close(i)
      await this.g.wait(0.14)
    }
  }

  /** A spark runs along a line of points; the farthest one takes 0.3 s. */
  private async run(points: Pt[], arrive: () => void): Promise<void> {
    const s = this.g.add(sparkArt(), { parent: this.scene.on.ropes, inert: true, x: points[0].x, y: points[0].y })
    const speed = 2100
    for (let i = 1; i < points.length; i++) {
      const p = points[i], d = Math.hypot(p.x - points[i - 1].x, p.y - points[i - 1].y)
      await s.to({ x: p.x, y: p.y, rot: s.rot + 90 }, { d: Math.max(0.03, d / speed), ease: 'linear' })
    }
    arrive()
    await s.to({ scale: 2, alpha: 0 }, { d: 0.18 })
    s.remove()
  }
  /** From a rope to a trapdoor: "you belong to me". */
  toDoor(hookX: number, door: number, arrive: () => void): void {
    const l = layoutOf(this.g), x = l.doors[door]
    void this.run([{ x: hookX, y: l.arm }, { x, y: l.arm }, { x, y: l.plank + 4 }], arrive)
  }
  /** From a potato to a rope he obeys. */
  toRope(door: number, hookX: number, arrive: () => void): void {
    const l = layoutOf(this.g), x = l.doors[door]
    void this.run([{ x, y: l.plank + 4 }, { x, y: l.arm }, { x: hookX, y: l.arm }, { x: hookX, y: l.medal - 60 }], arrive)
  }
}
