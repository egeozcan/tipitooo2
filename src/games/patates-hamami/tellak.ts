import type { Game, Sprite } from '../../kit'
import { layoutOf } from './layout'
import type { Machine } from './machine'
import { P } from './palette'
import type { Scene } from './scene'
import type { Hall } from './sound'
import { stoolArt, TELLAK_WORN, tellakArt, tellakFace, type TellakLook } from './tellak-art'
import { wearArt, type Wear } from './wear'

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

/** Tellak Havuç on his stool. Whatever happens, he does not blink. */
export class Tellak {
  readonly sprite: Sprite
  readonly stool: Sprite
  readonly pose = { armL: 6, armR: 6, legL: 0, legR: 0, spin: 0, sx: 1, sy: 1, dy: 0 }
  /** Mud on mitt, towel and cheek: one more in every round. */
  splats = 0
  clean = false
  /** Sitting on his stool: `false` while the finale has him. */
  seated = true
  /** The last gang's picture, modelled in foam. */
  copy: Wear | null = null
  private parts: Record<string, SVGElement> = {}
  private lastY = 0; private lag = 0; private lagV = 0; private t = 0
  private busy = 0
  /** Where his left arm rests. With a picture on the mitt he keeps it up: in landscape high above his neighbour on the plank. */
  private get rest(): number { return !this.copy ? 6 : layoutOf(this.g).portrait ? 34 : 148 }

  constructor(private g: Game, private scene: Scene, private machine: Machine, private hall: Hall) {
    const parent = scene.on.stand
    this.sprite = g.add(tellakArt(), { parent, hitRect: [-60, -152, 118, 152] })
    this.stool = g.add(stoolArt(), { parent, inert: true })
    for (const el of this.sprite.art.querySelectorAll<SVGElement>('[data-p]')) this.parts[el.dataset.p!] = el
    this.face('bored'); this.drawDirt()
    g.onLayout(() => { if (this.seated) this.sitDown() })
    g.tick(dt => this.frame(dt))
  }
  /** Back on the stool, at once. */
  sitDown(): void {
    const { tellak: { x, y }, tellakSize } = layoutOf(this.g), { stand } = this.scene.on
    this.seated = true
    this.sprite.stop(); this.stool.stop()
    this.sprite.moveTo(stand); this.stool.moveTo(stand)
    this.sprite.at(x, y + 2); this.stool.at(x, y + 2)
    this.sprite.scale = this.stool.scale = tellakSize; this.sprite.rot = this.stool.rot = 0
    this.sprite.visible = this.stool.visible = true
    Object.assign(this.pose, { armL: this.rest, armR: 6, legL: 0, legR: 0, spin: 0, sx: 1, sy: 1, dy: 0 })
  }
  face(look: TellakLook): void { this.parts.face.innerHTML = tellakFace(look) }
  private drawDirt(): void { for (const i of [0, 1, 2]) this.parts[`splat${i}`].style.display = !this.clean && i < this.splats ? '' : 'none' }
  /** For a moment, unless something newer happened. */
  private forNow(look: TellakLook, sec: number): void {
    const my = ++this.busy
    this.face(look)
    this.g.after(sec, () => { if (my === this.busy) this.face(this.clean ? 'smile' : 'bored') })
  }
  private frame(dt: number): void {
    if (!this.sprite.visible || !dt) return
    this.t += dt
    const m = this.pose, vy = (this.sprite.y - this.lastY) / dt
    this.lastY = this.sprite.y
    this.lagV += ((clamp(-vy * 0.05, -26, 14) - this.lag) * 260 - this.lagV * 13) * dt
    this.lag = clamp(this.lag + this.lagV * dt, -34, 18)
    const set = (name: string, v: string) => this.parts[name].setAttribute('transform', v), up = clamp(vy * 0.12, 0, 60), b = Math.sin(this.t * 1.3)
    set('spin', `translate(0 ${(m.dy - 78).toFixed(1)}) rotate(${m.spin.toFixed(1)}) translate(0 78)`)
    set('body', `scale(${m.sx.toFixed(3)} ${(m.sy * (1 + b * 0.006)).toFixed(3)})`)
    const spread = this.lag * 1.1 + b * 2
    set('leaf0', `translate(-8 -150) rotate(${(spread - 4).toFixed(1)})`); set('leaf1', `translate(8 -150) rotate(${(4 - spread).toFixed(1)})`)
    set('leaf2', `translate(0 -152) scale(1 ${(1 - this.lag * 0.012).toFixed(3)})`)
    set('armL', `translate(-39 -92) rotate(${(m.armL + up).toFixed(1)})`); set('armR', `translate(38 -92) rotate(${(-m.armR - up).toFixed(1)})`)
    set('legL', `translate(-12 0) rotate(${m.legL.toFixed(1)})`); set('legR', `translate(12 0) rotate(${(-m.legR).toFixed(1)})`)
    set('picture', `translate(-2 24) rotate(${(-m.armL - up - m.spin).toFixed(1)}) scale(.72)`)
  }

  // ------------------------------------------------------------------ on the stool

  /** Şap şap: he slaps his mitt against his side. */
  async pat(): Promise<void> {
    this.hall.play('sap', { pitch: 0.9 + this.g.rnd.next() * 0.2 }); this.forNow('side', 1)
    for (const a of [62, 0, 48, this.rest]) await this.g.tween(this.pose, { armL: a }, { d: 0.09 })
    void this.sprite.squash(0.05)
  }
  /** Not yet: the mitt says no. */
  async wag(): Promise<void> {
    this.forNow('side', 1.2)
    await this.g.tween(this.pose, { armL: 128 }, { d: 0.18 })
    for (const a of [104, 140, 104, 140]) await this.g.tween(this.pose, { armL: a }, { d: 0.13, ease: 'inOut' })
    await this.g.tween(this.pose, { armL: this.rest }, { d: 0.25 })
  }
  /** Mud in the face. He does not blink. */
  hit(): void {
    this.splats = Math.min(3, this.splats + 1); this.drawDirt()
    this.hall.play('slap')
    void this.sprite.squash(0.07); void this.sprite.shake(7)
    this.g.burst(this.sprite.x - 20, this.sprite.y - 90, { n: 7, shape: 'dot', colors: [P.mud, P.mud2], power: 220, size: 11, life: 0.5 })
    this.forNow('side', 1.6)
  }
  /** Holds up the last gang's picture, modelled in foam on his mitt. */
  async shape(w: Wear): Promise<void> {
    if (this.copy === w || !this.seated) return
    this.copy = w
    this.hall.play('fis'); this.forNow('side', 1.4)
    this.parts.picture.innerHTML = wearArt(w, { foam: true, shadow: false })
    void this.sprite.squash(0.05)
    // Down, and up with the new one.
    await this.g.tween(this.pose, { armL: 40 }, { d: 0.12 })
    await this.g.tween(this.pose, { armL: layoutOf(this.g).portrait ? 96 : 166 }, { d: 0.25, ease: 'back' })
    await this.g.wait(1.1)
    if (this.seated) void this.g.tween(this.pose, { armL: this.rest }, { d: 0.35 })
  }

  // ------------------------------------------------------------------ down he goes, stool and all

  async gulp(): Promise<void> {
    this.seated = false; this.busy++
    this.g.sfx('gluk', { pitch: 0.6 }); this.face('down')
    await this.g.tween(this.pose, { sx: 1.06, sy: 0.93 }, { d: 0.15 })
    void this.g.tween(this.pose, { sx: 1, sy: 1 }, { d: 0.4, ease: 'elastic' })
    await this.g.wait(0.42)
  }
  async fall(): Promise<void> {
    const { g, sprite: s, stool, scene } = this, l = layoutOf(g)
    this.hall.play('cat', { pitch: 0.7 }); this.machine.openTrap(true)
    if (l.tellakFall !== l.tellak.x) this.machine.open(4)
    this.face('bored')
    s.moveTo(scene.on.fall); stool.moveTo(scene.on.fall)
    // He hangs in the air long enough to look straight at the child.
    await g.wait(0.32)
    const to = layoutOf(g), y = to.pool + 180
    void stool.to({ x: to.tellakFall, y, rot: 26 }, { d: 0.56, ease: t => t * t }); void s.to({ rot: -7 }, { d: 0.5 })
    await s.to({ x: to.tellakFall, y }, { d: 0.58, ease: t => t * t })
    this.g.sfx('koca-lop', { pitch: 0.6 }); this.g.sfx('thud', { pitch: 0.7 }); this.hall.note('C2', 0.7); g.note('bass', 'C2', { vol: 0.7, dur: 0.8 })
    const x = layoutOf(g).tellakFall, foam = layoutOf(g).foamFront - 10
    for (const [power, size, n] of [[620, 46, 16], [380, 34, 14]]) g.burst(x, foam, { n, shape: 'dot', colors: ['#fff', '#fff', P.foam2], power, size, gravity: 900, life: 1, angle: -90, spread: 130 })
    g.burst(x, foam, { n: 14, shape: 'dot', colors: [P.mud, P.mud2], power: 480, size: 15, gravity: 900, life: 0.9, angle: -90, spread: 110 })
    g.fx.ring(x, foam, 190, '#ffffff', 0.6)
    s.visible = stool.visible = false
    this.machine.openTrap(false); this.machine.close(4)
  }
  /** Comes up spotless, wearing the foam copy, or a foam beard if there was no gang yet. */
  wash(): void {
    this.clean = true; this.drawDirt(); this.face('smile')
    const w = this.copy
    this.parts.picture.innerHTML = ''
    const puffs = [[-24, -100, 8], [-20, -88, 10], [-9, -80, 11], [6, -79, 11], [19, -87, 10], [24, -100, 8]]
    this.parts.beard.innerHTML = w ? '' : puffs.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${P.foam2}"/>`).join('') + puffs.map(([x, y, r]) => `<circle cx="${x - 1.5}" cy="${y - 2}" r="${r * 0.75}" fill="#fff"/>`).join('')
    this.parts.wear.innerHTML = w ? `<g transform="translate(${TELLAK_WORN[w][0]} ${TELLAK_WORN[w][1]}) rotate(${TELLAK_WORN[w][2]})">${wearArt(w, { foam: true })}</g>` : ''
  }
  /** Before the next bath the foam of the last one is gone. */
  dry(): void { this.parts.beard.innerHTML = ''; this.parts.wear.innerHTML = ''; this.copy = null; if (this.seated) void this.g.tween(this.pose, { armL: this.rest }, { d: 0.3 }) }
}
