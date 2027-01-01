import type { Game, Mood, Pt, Sprite } from '../../kit'
import { armArt, capeArt, coatArt, hatArt, headArt, JOINT, legArt, maskArt, waistArt, type Outfit } from './captain'
import { bar, oval, P } from './palette'

/** Sefer Kaptan with joints. Feet on 0,0, 250 high at scale 1; he walks to the right and his cape trails to the left. */
export class Captain {
  readonly root: Sprite
  private readonly legL: Sprite; private readonly legR: Sprite
  readonly body: Sprite
  private readonly cape: Sprite; private readonly waist: Sprite
  readonly head: Sprite
  private readonly face: Sprite
  /** Paper, cap and lent thing: it can stay behind in the air when he runs. */
  readonly hat: Sprite
  private readonly mask: Sprite
  private readonly armL: Sprite; private readonly armR: Sprite
  private outfit: Outfit = { costume: 'tube', left: 0, prints: [], prop: null }
  /** Where he stands, always asked anew, so that he finds his place again when the screen turns. */
  private spot: () => Pt = () => ({ x: 0, y: 0 })
  private readonly off = { x: 0, y: 0 }

  constructor(private g: Game, parent: Sprite) {
    const part = (p: Sprite, [x, y]: readonly [number, number], art = '') => g.add(art, { parent: p, x, y })
    this.root = g.add('', { parent })
    this.cape = part(this.root, JOINT.body)
    this.legL = part(this.root, JOINT.legL, legArt(-1)); this.legR = part(this.root, JOINT.legR, legArt(1))
    this.body = part(this.root, JOINT.body)
    this.armL = part(this.body, [JOINT.armL[0], JOINT.armL[1] + 30], armArt())
    this.armR = part(this.body, [JOINT.armR[0], JOINT.armR[1] + 30], armArt())
    part(this.body, [0, 0], coatArt())
    this.waist = part(this.body, [0, 0])
    this.head = part(this.body, JOINT.head)
    this.face = part(this.head, [0, 0]); this.hat = part(this.head, [0, 0]); this.mask = part(this.head, [0, 0])
    this.mood('happy'); this.rest()
  }
  dress(o: Outfit): void {
    this.outfit = o
    this.cape.draw(capeArt(o)); this.hat.draw(hatArt(o)); this.mask.draw(maskArt(o)); this.waist.draw(waistArt(o))
    this.hat.at(0, 0); this.hat.rot = 0; this.hat.alpha = 1; this.hat.moveTo(this.head).toFront(); this.mask.toFront()
    // The arm with the telescope belongs in front of the coat.
    if (o.costume === 'tube') this.armR.toFront()
  }
  get wears(): Outfit['prop'] { return this.outfit.prop }
  mood(m: Mood, look: [number, number] = [0, 0]): void { this.face.draw(headArt(m, look)) }

  private arms(l: number, r: number, d: number, ease: 'out' | 'back' | 'elastic' = 'back'): void {
    const tube = this.outfit.costume === 'tube'
    void this.armL.to({ rot: l }, { d, ease })
    void this.armR.to({ rot: tube ? -176 : r, sx: 1, sy: tube ? 1.5 : 1 }, { d, ease })
  }
  rest(d = 0.25): void {
    this.arms(24, -24, d)
    void this.body.to({ rot: 0, sx: 1, sy: 1, y: JOINT.body[1] }, { d }); void this.head.to({ rot: 0, x: 0, y: JOINT.head[1] }, { d })
    void this.legL.to({ rot: 0, x: JOINT.legL[0] }, { d }); void this.legR.to({ rot: 0, x: JOINT.legR[0] }, { d })
  }
  /** Chest out, arms wide: look at me. */
  proud(): void {
    this.arms(68, -68, 0.4, 'elastic')
    void this.body.to({ sy: 1.06, sx: 0.97 }, { d: 0.2, ease: 'back' }).then(() => this.body.to({ sy: 1, sx: 1 }, { d: 0.5, ease: 'elastic' }))
    void this.hat.wobble(7)
  }
  salute(): void { void this.armL.to({ rot: 152 }, { d: 0.22, ease: 'back' }); void this.body.squash(-0.08) }
  /** Knees together, eyes wide. */
  squeeze(): void {
    void this.legL.to({ rot: -16, x: -13 }, { d: 0.18, ease: 'back' }); void this.legR.to({ rot: 16, x: 13 }, { d: 0.18, ease: 'back' })
    this.arms(-22, 22, 0.18)
    void this.body.to({ y: JOINT.body[1] + 8, sy: 0.94, sx: 1.04 }, { d: 0.18, ease: 'back' })
  }
  place(): void { const p = this.spot(); this.root.at(p.x + this.off.x, p.y + this.off.y) }
  stand(spot: () => Pt): void { this.spot = spot; this.off.x = this.off.y = 0; this.place() }
  /** Walk or run to another spot. The legs swing with the way that is covered. */
  async go(to: () => Pt, d: number, steps: number): Promise<void> {
    const from = this.spot, o = { t: 0 }
    this.spot = () => { const a = from(), b = to(); return { x: a.x + (b.x - a.x) * o.t, y: a.y + (b.y - a.y) * o.t } }
    const ahead = Math.sign(to().x - from().x)
    await this.g.tween(o, { t: 1 }, { d, ease: 'inOut', onUpdate: () => {
      const a = Math.sin(o.t * Math.PI * steps)
      this.off.y = -Math.abs(a) * 7
      this.legL.rot = a * 34; this.legR.rot = -a * 34
      this.body.rot = a * 3 + ahead * 5 * Math.sin(o.t * Math.PI)
      this.place()
    } })
    this.legL.rot = this.legR.rot = this.body.rot = 0
    this.stand(to)
  }
  /** Head back, glass to the moustache. */
  drink(on: boolean): void {
    void this.armL.to({ rot: on ? 148 : 24 }, { d: 0.18, ease: 'back' })
    void this.head.to({ rot: on ? 13 : 0, x: 0 }, { d: 0.2 })
  }
  /** Hopping in little circles with crossed legs. */
  async dance(d: number): Promise<void> {
    const o = { t: 0 }, k = this.root.scale
    this.legL.at(9, JOINT.legL[1]); this.legR.at(-9, JOINT.legR[1]); this.legL.rot = -14; this.legR.rot = 14
    this.arms(-26, 26, 0.12)
    await this.g.tween(o, { t: 1 }, { d, ease: 'linear', onUpdate: () => {
      const a = o.t * Math.PI * 4
      this.off.x = Math.sin(a) * 34 * k
      this.off.y = ((Math.cos(a) - 1) * 7 - Math.abs(Math.sin(o.t * Math.PI * 7)) * 30) * k
      this.body.rot = Math.sin(a) * 7
      this.place()
    } })
    this.off.x = this.off.y = 0
    this.rest(0.12)
  }
  /** Nose in the air, eyes shut, away from it all. */
  snub(on: boolean): void {
    if (on) this.mood('sleepy', [12, -5])
    void this.head.to({ rot: on ? 9 : 0, x: on ? 8 : 0, y: JOINT.head[1] - (on ? 5 : 0) }, { d: 0.22, ease: 'back' })
    void this.body.to({ rot: on ? 4 : 0 }, { d: 0.22, ease: 'back' })
    if (on) this.arms(8, -8, 0.2)
  }
  /** One hand sneaks out sideways, to the left as seen from outside. */
  sneak(out: boolean): void { void this.armL.to({ rot: out ? 96 : 24, sy: out ? 1.5 : 1 }, { d: 0.4, ease: out ? 'inOut' : 'out' }) }
}

/** An arm round a toilet door, shaking an empty tube. The door's edge is at 0,0; `hidden` is how much of the sleeve lies behind it. */
export const beggingArm = (sleeve: string, skin: string, hidden: number, stripes = false): string =>
  `<path d="M${-hidden} 7Q5 11 20 0" fill="none" stroke="${sleeve}" stroke-width="20"/>` + (stripes ? `<path d="M10 -4L17 11M17 -8L24 7" stroke="${P.gold}" stroke-width="4"/>` : '') +
  `<g transform="translate(30 -8) rotate(16)">${bar(-9, -27, 18, 50, 4, P.card)}${bar(-9, -27, 6, 50, 3, '#DDB98D')}${oval(0, -27, 9, 4, '#A37A4E')}${oval(0, -27, 6, 2.4, P.hole)}<circle r="10.500" fill="${skin}"/><path d="M-6 -4H7M-6 2H7" stroke="#00000022" stroke-width="3" stroke-linecap="round"/></g>`
export const thumbArm = (): string =>
  `<path d="M-16 6Q4 12 20 0" fill="none" stroke="${P.coat}" stroke-width="20" stroke-linecap="round"/><path d="M10 -4L17 11M17 -8L24 7" stroke="${P.gold}" stroke-width="4"/>` +
  `<g transform="translate(32 -8)"><path d="M-6 -4Q-10 -26 0 -28Q8 -27 5 -9Z" fill="${P.pale}"/>${bar(-9, -11, 23, 23, 9, P.pale)}<path d="M2 -4H12M2 2H12M2 8H11" stroke="#00000022" stroke-width="2.500" stroke-linecap="round"/></g>`
/** A long arm out of an occupied cabin. The palm is at 0,0 and the sleeve leads away to the right. */
export const longArm = (sleeve: string, skin: string): string =>
  bar(16, -13, 160, 34, 14, '#2b2657', 'class="sleeve" opacity=".16"') + bar(16, -16, 160, 32, 12, sleeve, 'class="sleeve"') + bar(14, -18, 18, 36, 7, '#fff') + `<circle cx="2" cy="0" r="17" fill="${skin}"/><ellipse cx="-4" cy="-17" rx="8" ry="11" fill="${skin}" transform="rotate(-30 -4 -17)"/>`
