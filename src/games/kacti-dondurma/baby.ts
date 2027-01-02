import { type Game, type Pt, type Sprite } from '../../kit'
import { Face } from './face'
import { dist } from './paths'
import { BABY_SKIN, babyHead, dummy, pramBack, pramFront } from './scenery'

/** Ponçik Bebek in the pram: always watches, never reaches. */
export class Baby {
  readonly sprite: Sprite
  private readonly head: Element; private readonly dummyG: SVGGElement
  private readonly face: Face
  private t = 0
  /** The dummy: where it is relative to the mouth, and how far it has fallen. */
  private plug = { x: 0, y: 0, r: 0, a: 1 }
  private bob = { y: 0, tilt: 0 }
  private sucking = true
  private readonly spokes: Element[]
  private wasAt: number | null = null
  private rolled = 0

  constructor(private readonly g: Game, parent: Sprite, private readonly scoop: () => Pt) {
    this.sprite = g.add(`${pramBack()}<g data-baby="">${babyHead()}</g><g data-dummy="">${dummy()}</g>${pramFront()}`, { parent, inert: true })
    this.head = this.sprite.$('[data-baby]')!; this.dummyG = this.sprite.$<SVGGElement>('[data-dummy]')!
    this.spokes = [...this.sprite.art.querySelectorAll('[data-spokes]')]
    this.face = new Face(this.head, BABY_SKIN, g.rnd)
    this.face.set({ mouth: 'none' })
    g.tick(dt => this.step(dt))
  }
  private get k(): number { return this.sprite.scale }
  get headAt(): Pt { return { x: this.sprite.x, y: this.sprite.y + (this.bob.y - 34) * this.k } }
  get mouthAt(): Pt { return { x: this.sprite.x, y: this.headAt.y + 34 * this.k } }
  covers(p: Pt): boolean { return dist(p, { x: this.sprite.x, y: this.sprite.y + 5 * this.k }) < 98 * this.k + 10 }

  private step(dt: number): void {
    this.t += dt
    const { x } = this.sprite
    if (this.wasAt != null && x !== this.wasAt) { this.rolled += ((x - this.wasAt) / (27 * this.k)) * 57; for (const w of this.spokes) w.setAttribute('transform', `rotate(${this.rolled.toFixed(0)})`) }
    this.wasAt = x
    const { bob, plug, face } = this, h = this.headAt, k = this.k * 0.9, s = this.scoop(), dx = s.x - h.x, dy = s.y - h.y, l = Math.hypot(dx, dy) || 1
    face.turn.x += (dx / l - face.turn.x) * Math.min(1, dt * 9); face.turn.y += ((dy / l) * 0.8 - face.turn.y) * Math.min(1, dt * 9)
    const y = -34 + bob.y + Math.sin(this.t * 2.2) * 1.5, tilt = face.turn.x * 7 + bob.tilt
    this.head.setAttribute('transform', `translate(0 ${y.toFixed(1)}) rotate(${tilt.toFixed(1)}) scale(.9)`)
    face.lookAt({ x: dx / k - face.turn.x * 13, y: dy / k - face.turn.y * 10 })
    face.step(dt)
    const suck = this.sucking ? Math.sin(this.t * 7) * 2.5 : 0
    this.dummyG.setAttribute('transform', `translate(${(face.turn.x * 12 + plug.x).toFixed(1)} ${(y + 34 + face.turn.y * 9 + plug.y).toFixed(1)}) rotate(${(tilt + plug.r).toFixed(1)}) scale(${(1 + suck * 0.02).toFixed(3)})`)
    this.dummyG.setAttribute('opacity', plug.a.toFixed(2))
  }
  /** The dummy is nudged and squeaks; she giggles. Once it is gone she only has her ice cream to giggle about. */
  bump(): void {
    const { g, plug, bob, face } = this
    if (!this.sucking) {
      g.sfx('kikirti')
      bob.tilt = this.g.rnd.pick([-14, 14]); void g.tween(bob, { tilt: 0 }, { d: 0.8, ease: 'elastic' })
      return
    }
    g.sfx('ciyk'); g.after(0.18, () => g.sfx('kikirti'))
    plug.r = 34; plug.y = -8
    void g.tween(plug, { r: 0, y: 0 }, { d: 0.7, ease: 'elastic' })
    bob.tilt = 14; void g.tween(bob, { tilt: 0 }, { d: 0.8, ease: 'elastic' })
    face.set({ eyes: 'happy' }); g.after(0.9, () => face.set({ eyes: 'open' }))
  }
  /** Pıt: the dummy falls, and the mouth simply opens. */
  open(): void {
    const { g, plug, face } = this
    this.sucking = false
    void g.tween(plug, { y: 120, r: 80, x: 14 }, { d: 0.3, ease: 'in' }).then(() => { g.sfx('drop', { pitch: 1.6 }); plug.a = 0 })
    face.set({ mouth: 'gape', open: 1, eyes: 'wide' })
  }
  async eat(): Promise<void> {
    const { g, bob, face } = this
    face.set({ mouth: 'snap', eyes: 'happy', nose: 'creamy' })
    bob.y = 10; void g.tween(bob, { y: 0 }, { d: 0.7, ease: 'elastic' })
    await g.wait(0.3)
    this.lick()
    await g.wait(0.8)
    face.set({ mouth: 'grin' }); g.sfx('kikirti')
  }
  lick(): void {
    const t = { t: 0 }
    this.face.set({ mouth: 'lick', eyes: 'happy' })
    void this.g.tween(t, { t: 1 }, { d: 0.6, ease: 'inOut', onUpdate: () => this.face.lick(t.t < 1 ? t.t : null) })
  }
}
