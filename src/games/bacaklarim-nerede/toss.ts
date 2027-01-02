import { C, type Game, type Pt, type Sprite } from '../../kit'
import type { Band } from './band'
import { flying, plastered, shapeOf, type Shape } from './dough'
import { H, P, W } from './palette'
import { mixPose, ownBody, ownLegs, ownRoot, panHip, trick, type Body } from './poses'
import { beatOf, FIT, Screen, type Cell } from './screens'
import type { Usta } from './usta'
import type { Wall } from './wall'

/** Seconds the gözleme spends on each set. */
const HOP = 0.4
type V = readonly [number, number]

/** The frames of a row melted into one wide picture. Shows the same people as the sets behind it. */
class Wide {
  readonly s: Screen
  readonly at: Sprite
  private acts: { t: number }[]
  /** Naciye's throwing arm. `hip`: how far she still pushes her hip out for the pan. */
  readonly arm = { rx: 27, ry: -99, prop: 0, r: -2, hip: 1 }
  private stop: () => void
  constructor(private g: Game, wall: Wall, cells: Cell[], y: number, private thrower: number) {
    this.s = new Screen(g, wall.root, cells)
    this.at = this.s.sprite
    this.at.at(0, y)
    this.acts = cells.map(() => ({ t: 1 }))
    this.stop = g.tick(dt => this.frame(dt))
    this.frame(0)
  }
  x(i: number): number { return (i - (this.s.n - 1) / 2) * W }
  /** Somebody plays with the gözleme, or was touched. */
  perform(i: number): void { this.acts[i].t = 0; void this.g.tween(this.acts[i], { t: 1 }, { d: 0.75, ease: 'inOut' }) }
  private frame(dt: number): void {
    const b = beatOf(this.g.clock.now)
    this.s.cells.forEach((c, i) => {
      const rig = this.s.rigs[i], t = this.acts[i].t, k = Math.sin(Math.PI * t), a = trick(c.who, t)
      let root = ownRoot(c.who, b), body = ownBody(c.who, b), legs = ownLegs(c.who, b)
      if (t < 1) { root = { x: root.x + a.root.x, y: root.y + a.root.y * 0.6, r: root.r * (1 - k) + a.root.r * 0.6, px: a.root.px, sx: a.root.sx }; body = mixPose(body, { ...body, ...a.body } as Body, k) }
      if (i === this.thrower) {
        const { arm } = this, x = body.x + (panHip(b) - body.x) * arm.hip
        legs = { ...legs, hip: x }
        body = { ...body, x, r: arm.r, hr: -4, rx: arm.rx, ry: arm.ry, prop: arm.prop }
      }
      rig.root(root); rig.body(body); rig.legs(legs); rig.mood(t < 1 ? 'joy' : 'happy', [0, i === this.thrower ? 0 : -0.6])
    })
    this.s.frame(dt)
  }
  remove(): void { this.stop(); this.s.remove() }
}

export interface TossOpts {
  /** Where it ends: against the inside of the glass, or out in the world on Nuri Usta. */
  end: 'glass' | 'usta'
  /** Runs when it lands on him. */
  landed?: (shape: Shape) => void
  /** Row that throws, for the shop window; whole people throw along both. */
  row?: number
  /** Somebody in this column has touched it, Naciye first of all. */
  touched?: (col: number) => void
}

/** Naciye throws. Everybody to her right gets it for a moment, and every touch reshapes it. */
export async function toss(g: Game, wall: Wall, usta: Usta, band: Band, o: TossOpts): Promise<Shape> {
  const row = o.row ?? 0, whole = o.row == null
  const people = Array.from({ length: wall.cols }, (_, c) => wall.at(c, row)!), from = people.findIndex(p => p?.who === 'naciye' && p.part !== 'legs')
  // Without her, or with a gap in the row, there is nothing to throw; the story goes on all the same.
  if (from < 0 || people.some(p => !p)) { o.landed?.('flat'); return 'flat' }
  const y0 = whole ? 0 : wall.slot(0, row).y, cells = people.map(p => ({ who: p.who, part: p.part }))
  const wide = new Wide(g, wall, cells, y0, from)
  for (const p of people) p.s.sprite.visible = false
  // Big fingers want to play during the flight as well: every column still answers.
  const zones = people.map((p, i) => {
    const z = g.add('', { parent: wall.root, x: wide.x(i), y: y0, hitRect: [-W / 2, whole ? -H : -H / 2, W, whole ? H * 2 : H] })
    g.tap(z, () => { wide.perform(i); band.note(p.who); band.foot(p.who) })
    return z
  })
  const m = { t: 0 }, bars = (t: number, d: number) => g.tween(m, { t }, { d, ease: 'inOut', onUpdate: () => wide.s.melt(m.t) })
  void bars(1, 0.4)
  g.sfx('squish', { pitch: 0.7, vol: 0.5 })

  const row0 = (p: Cell['part']) => (p === 'body' ? H / 2 : p === 'legs' ? -H / 2 : 0)
  // Wind up low, then up it goes.
  const thrower = wide.s.rigs[from], arm = wide.arm
  await g.tween(arm, { rx: 6, ry: -34, prop: 26, r: 7 }, { d: 0.2, ease: 'out' })
  void g.tween(arm, { rx: 40, ry: -112, prop: -48, r: -8 }, { d: 0.13, ease: 'in' })
  await g.wait(0.11)
  thrower.dough(null)
  g.sfx('whoosh', { pitch: 1.2 }); band.note('naciye')
  o.touched?.(from)
  g.after(0.35, () => void g.tween(arm, { rx: 14, ry: -44, prop: 0, r: 0, hip: 0 }, { d: 0.3 }))

  const px = (i: number, fx: number) => wide.x(i) + fx * FIT, py = (i: number, fy: number) => row0(cells[i].part) + fy * FIT
  const dough = g.add(flying('raw'), { parent: wide.s.inside, x: px(from, 66), y: py(from, -140), inert: true })
  let shape: Shape = 'flat'
  const hop = async (to: V, high: number, d: number, turn: number) => {
    const a = { x: dough.x, y: dough.y, r: dough.rot }, t = { v: 0 }
    await g.tween(t, { v: 1 }, { d, ease: 'linear', onUpdate: () => {
      dough.at(a.x + (to[0] - a.x) * t.v, a.y + (to[1] - a.y) * t.v - Math.sin(Math.PI * t.v) * high); dough.rot = a.r + turn * t.v
    } })
  }
  for (let i = from + 1; i < cells.length; i++) {
    const c = cells[i], legs = c.part === 'legs'
    await hop(legs ? [px(i, 20), py(i, 120)] : [px(i, 4), py(i, -188)], legs ? 60 : 26, HOP, 360)
    shape = shapeOf(c.who, c.part)
    dough.draw(flying(shape)); dough.rot = shape === 'chimney' ? -20 : 0
    void dough.pop(1.5)
    wide.perform(i)
    o.touched?.(i)
    sound(g, c, i)
    const q = wall.toStage({ x: dough.x, y: y0 + dough.y })
    g.burst(q.x, q.y, { n: 6, shape: 'dot', colors: ['#FFF6E2', P.dough, C.lemon], power: 200, life: 0.45, size: 10 })
    await g.wait(0.07)
  }

  const finish = () => { for (const z of zones) z.remove(); for (const p of people) p.s.sprite.visible = true; wide.remove() }
  if (o.end === 'glass') {
    // Straight at the child: şap! And slowly down.
    const last = cells.length - 1
    await dough.to({ x: px(last, -W / 2 + 10), y: -70, scale: 2.5, rot: 40 }, { d: 0.3, ease: 'in' })
    dough.draw(`<g transform="scale(.8)">${plastered()}</g>`); void dough.squash(0.35)
    g.sfx('lop'); g.sfx('gum', { pitch: 1.4, vol: 0.6 }); void wide.at.shake(10)
    void usta.blink(2)
    await g.wait(0.3)
    g.sfx('cam')
    await dough.to({ y: 330, rot: 52 }, { d: 0.7, ease: 'in' })
  } else {
    // Out over the right-hand frame, into the real world.
    const q = wall.toStage({ x: dough.x, y: y0 + dough.y }), out = g.add(flying(shape), { layer: 'front', x: q.x, y: q.y, scale: wall.root.scale, inert: true })
    dough.remove()
    if (shape === 'tache') {
      // Kicked out of sight. Silence. Then it comes down again, as a second moustache.
      g.sfx('slideUp')
      await out.to({ x: usta.crown.x, y: g.view.y - 160, rot: 900 }, { d: 0.5, ease: 'out' })
      usta.lookAt(0, -1, 0.4)
      await g.wait(0.75)
      out.rot = 0; out.scale = usta.s.scale
      g.sfx('slideDown', { vol: 0.6 })
      await out.to(usta.crown, { d: 0.32, ease: 'in' })
    } else {
      g.sfx('whoosh')
      const a = { x: out.x, y: out.y }, to = usta.crown, small = out.scale, big = usta.s.scale * 1.15, t = { v: 0 }
      // Always out over the top edge. Held upright, he stands below the sets: there it has to rise higher, and comes a little nearer to the child, because all of it must be seen.
      const below = g.portrait && to.y > a.y, near = g.pos(0, 0.3), c = { x: (a.x + to.x) / 2 + (below ? 0 : g.pos(30, 80)), y: Math.min(a.y, to.y) - (below ? 330 : 190) }
      await g.tween(t, { v: 1 }, { d: below ? 0.56 : 0.52, ease: 'linear', onUpdate: () => {
        const u = 1 - t.v, p: Pt = usta.crown
        out.at(u * u * a.x + 2 * u * t.v * c.x + t.v * t.v * p.x, u * u * a.y + 2 * u * t.v * c.y + t.v * t.v * p.y); out.rot = shape === 'spin' ? 8 : 360 * t.v
        out.scale = (small + (big - small) * t.v) * (1 + near * Math.sin(Math.PI * t.v))
      } })
    }
    out.remove()
    usta.land(shape)
    o.landed?.(shape)
  }
  dough.remove()
  void bars(0, 0.22).then(finish)
  return shape
}

/** tın, vın, fır, çuf: everybody plays with it in their own way. */
function sound(g: Game, c: Cell, i: number): void {
  g.note('marimba', 72 + i * 4, { vol: 0.4 })
  if (c.part === 'legs') { g.sfx('thud', { pitch: 1.5 }); return }
  if (c.who === 'suna') g.sfx('ding', { pitch: 1.2 })
  else if (c.who === 'ece') g.tone({ from: 420, to: 1250, dur: 0.3, vol: 0.18, vib: [22, 0.08] })
  else if (c.who === 'can') g.sfx('zip', { pitch: 0.8 })
  else if (c.who === 'riza') g.sfx('cuf')
}
