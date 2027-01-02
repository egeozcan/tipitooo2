import { C, cut, darken, face, type Game, type Mood, type Pt, type Sprite } from '../../kit'
import { P } from './palette'

export type PersonId = 'tarik' | 'hamdi' | 'teyze' | 'melahat'
export const PEOPLE: readonly PersonId[] = ['tarik', 'hamdi', 'teyze', 'melahat']

interface Look {
  /** Heights above the floor, in the 315-high drawing. */
  hip: number; shoulder: number; neck: number
  hipW: number; shoulderW: number
  leg: { colour: string; stripe?: string; w: number }; arm: { colour: string; w: number }
  hand: number; faceSize: number
  shoe: string; torso: string
  /** Behind and around the face. The face itself sits at 0,0 of the head. */
  head: string; over: string
  /** From the neck up to the middle of the face. */
  faceUp: number
}
const hand = (r: number) => `${cut.circle(0, 0, r, P.skin, { sh: 3 })}<ellipse cx="${-r * 0.55}" cy="${-r * 0.5}" rx="${r * 0.42}" ry="${r * 0.66}" fill="${P.skin}" transform="rotate(-38)"/>`
/** Flat in front of the eyes, with fingers that could be spread. */
const openHand = (r: number) => `${cut.path(`M${-r} ${r * 0.5}C${-r * 1.1} ${r * 1.5} ${r * 1.1} ${r * 1.5} ${r} ${r * 0.5}V${-r * 0.9}H${-r}Z`, P.skin, { sh: 4 })}${[-0.72, 0, 0.72].map(k => `<path d="M${r * k} ${-r * 0.1}V${-r * (1.35 - Math.abs(k) * 0.35)}" stroke="${P.skinDark}" stroke-width="${r * 0.82}" stroke-linecap="round"/><path d="M${r * k} ${r * 0.1}V${-r * (1.35 - Math.abs(k) * 0.35)}" stroke="${P.skin}" stroke-width="${r * 0.66}" stroke-linecap="round"/>`).join('')}<path d="M${-r * 0.36} ${r * 0.1}V${-r * 0.9}M${r * 0.36} ${r * 0.1}V${-r * 0.9}" stroke="${P.skinDark}" stroke-width="2.5" stroke-linecap="round"/>`
const shoe = (c: string, w = 44) => `${cut.path(`M-14 -20H10C14 -12 ${w * 0.9} -14 ${w * 0.95} -2C${w * 0.95} 2 ${w * 0.9} 3 ${w * 0.85} 3H-12C-18 3 -18 -14 -14 -20Z`, c, { sh: 3 })}<rect x="-15" y="-2" width="${w * 0.95 + 14}" height="6" rx="3" fill="${C.snow}"/>`

const LOOKS: Record<PersonId, Look> = {
  // All legs: the striped socks never end.
  tarik: {
    hip: 158, shoulder: 224, neck: 230, hipW: 17, shoulderW: 32, leg: { colour: C.snow, stripe: C.tomato, w: 22 }, arm: { colour: '#3FAF74', w: 21 }, hand: 13, faceSize: 0.95, faceUp: 32,
    shoe: shoe(C.navy), torso: cut.path('M-38 -72C-20 -84 20 -84 38 -72C42 -40 36 -10 34 4H-34C-36 -10 -42 -40 -38 -72Z', '#3FAF74') + `<path d="M-39 -46H39V-28H-37Z" fill="${C.lemon}"/><path d="M-35 -12H35L36 10Q0 22 -36 10Z" fill="${C.navy}"/>`,
    head: cut.ellipse(0, 0, 42, 40, P.skin) + `<path d="M-38 10C-30 40 30 40 38 10" stroke="${C.navy}" stroke-width="5" fill="none"/>`,
    over: `${cut.path('M-48 -10C-52 -60 52 -60 48 -10C30 -20 -30 -20 -48 -10Z', C.marigold, { sh: 4 })}<path d="M-20 -48C-22 -36 -22 -26 -22 -17M0 -50V-18M20 -48C22 -36 22 -26 22 -17" stroke="${P.goldDark}" stroke-width="8" stroke-linecap="round"/><path d="M-50 -12Q0 -28 50 -12" stroke="${C.tomato}" stroke-width="8" fill="none" stroke-linecap="round"/>`,
  },
  // The hat has risen like a loaf.
  hamdi: {
    hip: 62, shoulder: 142, neck: 146, hipW: 26, shoulderW: 50, leg: { colour: '#5B6FA8', w: 30 }, arm: { colour: '#F08A6A', w: 26 }, hand: 16, faceSize: 1.1, faceUp: 38,
    shoe: shoe(C.cocoa, 48), torso: cut.path('M-52 -74C-28 -92 28 -92 52 -74C74 -46 74 -8 62 8H-62C-74 -8 -74 -46 -52 -74Z', '#F08A6A') + cut.path('M-32 -78L-26 -46H26L32 -78L40 -74C44 -50 60 -10 54 14H-54C-60 -10 -44 -50 -40 -74Z', C.snow, { sh: 3 }) + `<path d="M-24 -18H24V0Q0 12 -24 0Z" fill="#EADFCB"/><path d="M-58 -30Q0 -22 58 -30" stroke="#EADFCB" stroke-width="6" fill="none"/>`,
    head: cut.ellipse(0, 0, 50, 45, P.skin) + `<path d="M-50 -6C-56 10 -46 22 -42 24L-40 -10ZM50 -6C56 10 46 22 42 24L40 -10Z" fill="${C.cocoa}"/>`,
    over: `${cut.path('M-46 -26C-84 -46 -74 -96 -36 -92C-26 -122 26 -122 36 -94C76 -98 86 -48 46 -26Z', C.snow)}<path d="M-30 -84C-26 -66 -26 -56 -22 -46M8 -92C6 -70 8 -60 6 -48M42 -78C34 -66 32 -58 28 -46" stroke="#E6DDCB" stroke-width="6" stroke-linecap="round" fill="none"/>${cut.rect(-50, -44, 100, 24, 10, '#F4ECDC', { sh: 3 })}
      <path d="M-30 15C-16 4 -6 10 0 14C6 10 16 4 30 15C18 24 6 22 0 18C-6 22 -18 24 -30 15Z" fill="${C.cocoa}"/><ellipse cx="0" cy="5" rx="10" ry="8" fill="${P.skinDark}"/><ellipse cx="36" cy="-4" rx="9" ry="6" fill="${C.snow}" opacity=".9"/>`,
  },
  // As big as a teapot, glasses as big as saucers.
  teyze: {
    hip: 26, shoulder: 60, neck: 62, hipW: 11, shoulderW: 24, leg: { colour: '#E9C6A0', w: 12 }, arm: { colour: C.rose, w: 14 }, hand: 9, faceSize: 0.66, faceUp: 27,
    shoe: shoe('#8E3B5E', 24), torso: cut.path('M-24 -34C-12 -42 12 -42 24 -34C34 -20 40 0 40 12H-40C-40 0 -34 -20 -24 -34Z', C.rose, { sh: 4 }) + `<path d="M-37 -2C-20 6 20 6 37 -2L42 16Q0 28 -42 16Z" fill="${C.grape}"/><circle cy="-26" r="3.5" fill="${C.snow}"/><circle cy="-13" r="3.5" fill="${C.snow}"/>`,
    head: cut.path('M-34 2C-46 -12 -38 -38 -18 -36C-20 -56 20 -56 18 -36C38 -38 46 -12 34 2Z', '#EDEAF4', { sh: 4 }) + cut.ellipse(0, 2, 31, 28, P.skin, { sh: 0 }) + `<path d="M-31 -6C-26 -24 26 -24 31 -6C20 -16 -20 -16 -31 -6Z" fill="#EDEAF4"/>`,
    over: `<g fill="#DDF4FA" fill-opacity=".16" stroke="#7A4FBF" stroke-width="5"><circle cx="-16" cy="-3" r="16"/><circle cx="16" cy="-3" r="16"/></g><path d="M-31 -6L-36 -10M31 -6L36 -10" stroke="#7A4FBF" stroke-width="4"/>`,
  },
  // The bun is taller than the singer's face; a fork holds it.
  melahat: {
    hip: 70, shoulder: 168, neck: 172, hipW: 16, shoulderW: 38, leg: { colour: P.skin, w: 15 }, arm: { colour: P.skin, w: 20 }, hand: 14, faceSize: 0.95, faceUp: 33,
    shoe: shoe(C.marigold, 36), torso: cut.path('M-40 -96C-20 -110 20 -110 40 -96C42 -66 28 -48 32 -30C40 0 62 30 72 58Q0 76 -72 58C-62 30 -40 0 -32 -30C-28 -48 -42 -66 -40 -96Z', C.grape) + `<path d="M-32 -30Q0 -18 32 -30L36 -14Q0 0 -36 -14Z" fill="${C.marigold}"/><path d="M-20 4C-30 24 -36 40 -40 60M22 4C32 24 38 40 42 60" stroke="${darken(C.grape, 0.18)}" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M-26 -100Q0 -72 26 -100" stroke="${C.snow}" stroke-width="9" stroke-dasharray="0.1 10" stroke-linecap="round" fill="none"/>`,
    head: cut.path('M-32 -18C-56 -60 -46 -112 0 -114S56 -60 32 -18Z', '#6B2F3A', { sh: 5 }) + `<path d="M-34 -52Q0 -36 34 -52M-36 -78Q0 -62 36 -78M-22 -100Q0 -90 22 -100" stroke="#8C4450" stroke-width="7" fill="none" stroke-linecap="round"/>` + cut.ellipse(0, 0, 40, 38, P.skin, { sh: 3 }) + `<path d="M-41 2C-44 -36 -16 -38 0 -36S44 -36 41 2C34 -16 20 -24 0 -24S-34 -16 -41 2Z" fill="#6B2F3A"/>`,
    over: `<circle cx="18" cy="14" r="2.6" fill="${C.ink}"/><circle cx="-39" cy="16" r="6.5" fill="${C.marigold}"/><circle cx="39" cy="16" r="6.5" fill="${C.marigold}"/><g transform="translate(36 -84) rotate(52)"><path d="M0 34V-12M-8 -32V-18Q-8 -10 0 -10T8 -18V-32M0 -32V-12" stroke="${P.chrome}" stroke-width="4.5" fill="none" stroke-linecap="round"/></g>`,
  },
}

/** Just the head, for a seat in the dolmuş. */
export const headArt = (id: PersonId, mood: Mood = 'smile'): string => LOOKS[id].head + face(mood, LOOKS[id].faceSize, { gap: id === 'teyze' ? 24 : 22 }) + LOOKS[id].over

/** Everything that moves in a person, tweenable. Coordinates have the floor at y = 0 and y pointing down. */
export interface Pose { hipX: number; hipY: number; lean: number; headRot: number; headX: number; headY: number; lhx: number; lhy: number; rhx: number; rhy: number; lfx: number; lfy: number; rfx: number; rfy: number }

/** Two-part limb as one bent stroke. */
function limb(ax: number, ay: number, bx: number, by: number, len: number, bend: number): string {
  const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1, k = Math.sqrt(Math.max(0, (len / 2) ** 2 - (Math.min(d, len) / 2) ** 2)) * bend
  return `M${ax.toFixed(1)} ${ay.toFixed(1)}Q${((ax + bx) / 2 - (dy / d) * k * 1.7).toFixed(1)} ${((ay + by) / 2 + (dx / d) * k * 1.7).toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}`
}

/** Which way an elbow bends: outwards or down, never across the face. It straightens on its way from one side to the other. */
const elbow = (dx: number, dy: number, side: number): number => Math.max(-1, Math.min(1, (2 * (dx - dy * side)) / (Math.hypot(dx, dy) || 1)))

/** A customer: one rig for all four. Feet stand at 0,0; the drawing is 315 high (Teyze a good deal less). */
export class Person {
  readonly root: Sprite
  readonly pose: Pose
  readonly look: Look
  /** What they hold is drawn in front of the body and behind the arms. */
  readonly holding: Sprite
  private body: Sprite; private head: Sprite; private face: Sprite
  private limbs: { base: SVGPathElement; stripe: SVGPathElement | null }[] = []
  private ends: Sprite[] = []
  private mood: Mood = 'smile'
  private gaze: [number, number] = [0, 0]
  private breath = 0
  /** Length of a step while walking; 0 = standing. */
  stride = 0
  private phase = 0
  constructor(private g: Game, readonly id: PersonId, parent?: Sprite) {
    const l = (this.look = LOOKS[id])
    this.root = g.add('', { inert: true, parent })
    const arms = (i: number, s: Sprite) => { const a = this.stroke(s, l.arm.colour, l.arm.w); this.limbs[i] = a }
    const legs = g.add('', { parent: this.root })
    for (const i of [0, 1]) this.limbs[i] = this.stroke(legs, l.leg.colour, l.leg.w, l.leg.stripe)
    for (const i of [0, 1]) this.ends[i] = g.add(l.shoe, { parent: legs, sx: i ? 1 : -1, sy: 1 })
    this.body = g.add(l.torso, { parent: this.root })
    this.head = g.add(l.head, { parent: this.root })
    this.face = g.add(face('smile', l.faceSize), { parent: this.head })
    g.add(l.over, { parent: this.head })
    this.holding = g.add('', { parent: this.root })
    const arm = g.add('', { parent: this.root })
    for (const i of [2, 3]) { arms(i, arm); this.ends[i] = g.add(hand(l.hand), { parent: arm, sx: i === 3 ? 1 : -1, sy: 1 }) }
    this.pose = this.rest()
    g.tick((dt, t) => { if (!this.root.removed && this.root.visible) { this.phase += dt * 13; this.breath = Math.sin(t * 2.3 + this.root.id) * 1.6; this.render() } })
    this.render()
  }
  private stroke(s: Sprite, colour: string, w: number, stripe?: string) {
    const make = (c: string, extra = '') => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('style', `fill:none;stroke:${c};stroke-width:${w}px;${extra}`); s.art.appendChild(p); return p }
    return { base: make(colour, 'stroke-linecap:round'), stripe: stripe ? make(stripe, `stroke-dasharray:13 13`) : null }
  }
  /** Standing, arms down. */
  rest(): Pose {
    const l = this.look, r = l.leg.w
    return { hipX: 0, hipY: -l.hip, lean: 0, headRot: 0, headX: 0, headY: 0, lhx: -l.shoulderW - 14, lhy: -l.hip - 4, rhx: l.shoulderW + 14, rhy: -l.hip - 4, lfx: -l.hipW - 2, lfy: -r * 0.3, rfx: l.hipW + 2, rfy: -r * 0.3 }
  }
  feel(m: Mood, look: [number, number] = [0, 0]): void {
    if (m === this.mood && look[0] === this.gaze[0] && look[1] === this.gaze[1]) return
    this.mood = m; this.gaze = look
    this.face.draw(face(m, this.look.faceSize, { look, gap: this.id === 'teyze' ? 24 : 22 }))
  }
  to(goal: Partial<Pose>, d = 0.3, e: 'out' | 'back' | 'inOut' | 'in' | 'linear' | 'elastic' = 'back'): Promise<void> { return this.g.tween(this.pose, goal, { d, ease: e }) }
  private get armLength(): number { const l = this.look; return Math.max(70, (l.shoulder - l.hip) * 1.25) * (l.hip < 50 ? 0.62 : 1) }
  /** Both arms straight up, past the head and never across the face. */
  hooray(): Partial<Pose> {
    const w = this.look.shoulderW + this.armLength * 0.3, h = Math.max(this.top - 4, this.look.shoulder + this.armLength * 0.92)
    return { lhx: -w, lhy: -h, rhx: w, rhy: -h, headRot: 0 }
  }
  /** Open hands for covering the eyes, closed ones for everything else. */
  openHands(on: boolean): void { for (const i of [2, 3]) this.ends[i].draw((on ? openHand : hand)(this.look.hand)) }
  /** Top of the head. */
  get top(): number { return this.look.neck + this.look.faceUp + 40 * this.look.faceSize }
  /** Middle of the face, in the coordinates of `root`. */
  get facePoint(): Pt { const p = this.pose, l = this.look; return { x: p.hipX + p.headX, y: p.hipY - (l.neck - l.hip) - l.faceUp + p.headY } }
  stopPose(): void { this.g.clock.stop(this.pose) }
  remove(): void { this.stopPose(); this.root.remove() }

  private render(): void {
    const p = this.pose, l = this.look, up = l.shoulder - l.hip, a = (p.lean * Math.PI) / 180, b = this.breath * (l.hip < 50 ? 0.5 : 1)
    const from = (x: number, y: number): Pt => ({ x: p.hipX + x * Math.cos(a) - y * Math.sin(a), y: p.hipY + x * Math.sin(a) + y * Math.cos(a) })
    this.body.at(p.hipX, p.hipY - (this.stride ? Math.abs(Math.sin(this.phase)) * this.stride * 0.16 : 0)); this.body.rot = p.lean; this.body.sy = 1 + b * 0.008
    const bob = this.stride ? Math.abs(Math.sin(this.phase)) * this.stride * 0.16 : 0, neck = from(0, l.hip - l.neck - b - bob)
    this.head.at(neck.x + p.headX + Math.sin((p.headRot * Math.PI) / 180) * l.faceUp, neck.y + p.headY - Math.cos((p.headRot * Math.PI) / 180) * l.faceUp); this.head.rot = p.headRot + p.lean * 0.5
    const set = (i: number, d: string) => { this.limbs[i].base.setAttribute('d', d); this.limbs[i].stripe?.setAttribute('d', d) }
    for (const i of [0, 1]) {
      const s = i ? 1 : -1, h = from(s * l.hipW, -2), w = this.phase + i * Math.PI, step = this.stride
      const fx = (i ? p.rfx : p.lfx) + Math.cos(w) * step * 0.5, fy = (i ? p.rfy : p.lfy) - Math.max(0, Math.sin(w)) * step * 0.6
      set(i, limb(h.x, h.y, fx, fy - 12 * (l.leg.w / 22), l.hip * 1.015, -s))
      this.ends[i].at(fx, fy)
      const sh = from(s * l.shoulderW, -up + l.arm.w * 0.4 - b), hx = i ? p.rhx : p.lhx, hy = i ? p.rhy : p.lhy
      set(i + 2, limb(sh.x, sh.y, hx, hy, this.armLength, elbow(hx - sh.x, hy - sh.y, s)))
      this.ends[i + 2].at(hx, hy)
    }
  }
}
