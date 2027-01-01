import { C, el, face, setMarkup, type Game, type Mood } from '../../kit'
import { goggles, HATS, lolly, LOOKS, newspaper, tutu } from './costume'
import { P } from './palette'
import { BODIES, footPath, J, limbPath, mixJoints, placeFoot, type Act, type Joints, type Who } from './rig'

const at = (x: number, y: number, rot = 0, k = 1) => `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)})${k === 1 ? '' : ` scale(${k.toFixed(3)})`}`

/**
 * The same figure as one flat shape, `grow` units bigger all round: holes in the paper, paper dolls and the cream
 * edge of the pictures. Made of overlapping parts, so colour it with an opaque fill.
 */
export function silhouette(who: Who, act: Act, colour: string, grow = 0, hat: Who | null = who): string {
  const b = BODIES[who], j = b.poses[act], look = LOOKS[who], limb = (i: number, w: number) => `<path d="${limbPath(j, i)}" fill="none" stroke-width="${w + grow * 2}" stroke-linecap="round"/>`
  const foot = `<path d="${footPath(b.foot)}"/>`, k = b.r / 24
  return `<g fill="${colour}" stroke="${colour}" stroke-width="${grow * 2}" stroke-linejoin="round">${limb(J.armL, b.arm)}${limb(J.armR, b.arm)}${limb(J.legL, b.leg)}${limb(J.legR, b.leg)}
    <g transform="${placeFoot(j, -1)}">${foot}</g><g transform="${placeFoot(j, 1)}">${foot}</g><ellipse cx="${j[J.body]}" cy="${j[J.body + 1]}" rx="${b.w}" ry="${b.h}" transform="rotate(${j[J.body + 2]})"/>
    <g transform="${at(j[0], j[1], j[2])}"><circle r="${b.r}"/>${look.solid}${hat ? `<g transform="scale(${k})">${HATS[hat].solid}</g>` : ''}</g></g>`
}
/** Pale goggles and a grin: who is looking out of the hole? */
export function maskFace(who: Who, act: Act, colour: string, lens: string = P.hole): string {
  const j = BODIES[who].poses[act], k = BODIES[who].r / 25
  return `<g transform="${at(j[0], j[1] + 3, j[2], k)}"><circle cx="-10" r="9" fill="${colour}"/><circle cx="10" r="9" fill="${colour}"/><circle cx="-9" cy="1" r="4.500" fill="${lens}"/><circle cx="11" cy="1" r="4.500" fill="${lens}"/><path d="M-9 12Q0 20 9 12" fill="none" stroke="${colour}" stroke-width="4" stroke-linecap="round"/></g>`
}

/** A jointed paper figure. `pose()` moves it from one act into another; the sprite around it does the flying. */
export class Figure {
  readonly el = el('g')
  act: Act
  private j: number[]
  private mood: Mood = 'smile'
  private look: [number, number] = [0, 0]
  private hat: Who | null
  private g: Record<'armL' | 'armR' | 'legL' | 'legR' | 'footL' | 'footR' | 'torso' | 'skirt' | 'head' | 'face' | 'hat' | 'top' | 'hands', SVGGElement>
  private order = ''

  constructor(readonly who: Who, act: Act = 'stand') {
    const b = BODIES[who], look = LOOKS[who]
    this.act = act; this.j = [...b.poses[act]]; this.hat = who
    const group = (parent: Element = this.el) => el('g', {}, parent)
    const limb = (w: number, legs?: [string, number]) => {
      const g = group(), path = (stroke: string, more: Record<string, string | number> = {}) => el('path', { fill: 'none', stroke, 'stroke-width': w, 'stroke-linecap': 'round', ...more }, g)
      path(C.ink, { opacity: 0.16, transform: 'translate(1 3)' }); path(b.skin)
      if (legs) path(legs[0], { pathLength: 1, 'stroke-dasharray': `${legs[1]} 2`, 'stroke-linecap': 'butt', 'stroke-width': w + 3 })
      return g
    }
    const foot = () => { const g = group(); setMarkup(g, `<path d="${footPath(b.foot)}" fill="${C.ink}" opacity=".16" transform="translate(0 3)"/><path d="${footPath(b.foot)}" fill="${b.skin}"/><path d="M${b.foot * 0.52} 2v4M${b.foot * 0.38} 2.500v3.500" stroke="${C.ink}" stroke-width="1.600" opacity=".35" stroke-linecap="round"/>`); return g }
    const armL = limb(b.arm), armR = limb(b.arm), legL = limb(b.leg, look.legs), legR = limb(b.leg, look.legs), footL = foot(), footR = foot()
    const torso = group(); setMarkup(torso, look.torso)
    const skirt = group(), head = group()
    setMarkup(head, `${look.back}<circle r="${b.r}" cx="1" cy="3" fill="${C.ink}" opacity=".16"/><circle r="${b.r}" fill="${b.skin}"/>${look.front}`)
    const faceG = group(head), hat = group(head), top = group(head), hands = group()
    this.g = { armL, armR, legL, legR, footL, footR, torso, skirt, head, face: faceG, hat, top, hands }
    this.drawHat(); this.drawFace(); this.apply()
  }

  /** Change into another act. Without a game it happens at once. */
  pose(act: Act, g?: Game, d = 0.24): void {
    this.act = act
    const to = BODIES[this.who].poses[act]
    this.tween.n++
    if (!g || d <= 0) { this.j = [...to]; this.apply(); return }
    const from = [...this.j], mine = this.tween.n, p = { t: 0 }
    void g.tween(p, { t: 1 }, { d, ease: 'back', onUpdate: () => { if (this.tween.n === mine) { this.j = mixJoints(from, to, p.t); this.apply() } } })
  }
  private tween = { n: 0 }
  /** A passing movement on top of the act, for idle loops: joints added to the pose. */
  sway(add: (j: number[]) => void): void {
    const j = [...BODIES[this.who].poses[this.act]]
    add(j); this.tween.n++; this.j = j; this.apply()
  }
  express(mood: Mood, look: [number, number] = [0, 0]): this {
    if (mood !== this.mood || look[0] !== this.look[0] || look[1] !== this.look[1]) { this.mood = mood; this.look = look; this.drawFace() }
    return this
  }
  get expression(): Mood { return this.mood }
  wear(hat: Who | null): this { this.hat = hat; this.drawHat(); return this }
  /** Something lands on the hat (a lolly), or `''`. */
  topping(markup: string): this { setMarkup(this.g.top, markup ? `<g transform="translate(0 ${-BODIES[this.who].r * 1.15})">${markup}</g>` : ''); return this }
  lolly(on: boolean): this { return this.topping(on ? `<g transform="rotate(10)">${lolly(0.8)}</g>` : '') }
  /** Amca's newspaper, held in front. */
  paper(on: boolean): this { setMarkup(this.g.hands, on ? `<g transform="translate(0 4)">${newspaper}</g>` : ''); return this }
  tutu(layers: number): this {
    const b = BODIES[this.who]
    setMarkup(this.g.skirt, Array.from({ length: layers }, (_, i) => tutu(b.w, i)).join(''))
    return this
  }
  /** Turn the spiral on the suit, in degrees. */
  spin(deg: number): void { this.g.torso.querySelector('.spiral')?.setAttribute('transform', `translate(0 7) rotate(${deg.toFixed(0)})`) }

  private drawHat(): void { setMarkup(this.g.hat, this.hat ? `<g transform="scale(${(BODIES[this.who].r / 24).toFixed(3)})">${HATS[this.hat].art}</g>` : '') }
  private drawFace(): void {
    const { face: f, over = '' } = LOOKS[this.who]
    const eyes = this.who === 'nine' ? `<g transform="translate(0 ${f.y - 6 * f.size})">${goggles(f.gap * f.size)}</g>` : ''
    setMarkup(this.g.face, `${eyes}<g transform="translate(${f.x ?? 0} ${f.y})">${face(this.mood, f.size, { gap: f.gap, look: this.look })}</g>${over}`)
  }
  private apply(): void {
    const { j, g } = this, tuck = this.act === 'ball', hands = tuck || this.act === 'teapot' || this.act === 'hold'
    // Hugged knees lie in front of the body and arms in front of the knees.
    const order = `${tuck} ${hands}`
    if (order !== this.order) {
      this.order = order
      const legs = [g.legL, g.legR, g.footL, g.footR], arms = [g.armL, g.armR]
      this.el.append(...(hands ? [] : arms), ...(tuck ? [] : legs), g.torso, g.skirt, ...(tuck ? legs : []), ...(tuck ? arms : []), g.head, ...(hands && !tuck ? arms : []), g.hands)
    }
    for (const [part, i] of [[g.armL, J.armL], [g.armR, J.armR], [g.legL, J.legL], [g.legR, J.legR]] as const) { const d = limbPath(j, i); for (const p of part.children) p.setAttribute('d', d) }
    g.footL.setAttribute('transform', placeFoot(j, -1)); g.footR.setAttribute('transform', placeFoot(j, 1))
    const body = at(j[J.body], j[J.body + 1], j[J.body + 2])
    g.torso.setAttribute('transform', body)
    g.skirt.setAttribute('transform', `${body} translate(0 ${BODIES[this.who].h * 0.45})`)
    g.head.setAttribute('transform', at(j[0], j[1], j[2]))
  }
  /** Where the right hand is, for things it holds. */
  hand(side: -1 | 1 = 1): { x: number; y: number } { const i = (side < 0 ? J.armL : J.armR) + 4; return { x: this.j[i], y: this.j[i + 1] } }
}
/** A figure as plain markup, for pictures, the tile and the sticker. */
export const still = (who: Who, act: Act, mood: Mood = 'smile', dress?: (f: Figure) => void): string => {
  const f = new Figure(who, act)
  f.express(mood); dress?.(f)
  return f.el.outerHTML
}
export type { Joints }
