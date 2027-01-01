import { C, cut, setMarkup, type Sprite } from '../../kit'
import { ASIDE, FIT, SHEET_H, SHEET_W } from './layout'
import { P } from './palette'
import type { State } from './plan'
import { maskFace, silhouette } from './figure'
import { BODIES, type Who } from './rig'

/** A hole in the paper: whose shape, and how far beside the fall line. `torn`: ripped open, not cut. */
export interface Opening { who: Who; state: State; dx: number; size?: number; torn?: boolean }

const W = SHEET_W / 2, H = SHEET_H / 2
const PAPER = `M${-W} ${-H + 3}C${-W * 0.5} ${-H - 3} ${W * 0.4} ${-H + 4} ${W} ${-H}L${W - 3} ${H - 4}C${W * 0.5} ${H + 3} ${-W * 0.4} ${H - 4} ${-W + 3} ${H}Z`
const turned = (o: Opening, art: string) => `<g transform="translate(${o.dx} 0) scale(${o.size ?? FIT})${o.state.flip ? ' rotate(180)' : ''}">${art}</g>`
/** Rips that run away from a torn hole. To the left is the hole that was cut: only two nicks there, or both would grow together. */
const rips = (colour: string) => `<g fill="${colour}">${[[-44, -54, -54, -82], [56, -50, 74, -84], [60, 8, 88, 0], [-46, 54, -58, 82], [50, 54, 74, 82]].map(([x, y, tx, ty]) => {
  const n = Math.hypot(tx - x, ty - y), ax = (-(ty - y) / n) * 13, ay = ((tx - x) / n) * 13
  return `<path d="M${x * 0.5 + ax} ${y * 0.5 + ay}L${tx} ${ty}L${x * 0.5 - ax} ${y * 0.5 - ay}Z"/>`
}).join('')}</g>`
/** One opening as a flat shape, `grow` units bigger all round. */
export const openingArt = (o: Opening, colour: string, grow: number): string => turned(o, silhouette(o.who, o.state.pose, colour, grow)) + (o.torn ? `<g transform="translate(${o.dx} 0) scale(${FIT})">${rips(colour)}</g>` : '')
let uid = 0

/**
 * One paper sheet. Its parts lie in three layers, so that a diver can go through it: in front of the paper until she
 * covers the hole, between paper and card afterwards. The change is invisible because she fills the hole just then.
 */
export class Sheet {
  private readonly id = `cumburlop-hole-${++uid}`
  private openings: Opening[] = []
  /** Taped over after an earlier tear. */
  private patches: Opening[] = []
  constructor(readonly card: Sprite, readonly slot: Sprite, readonly front: Sprite, private colour: string) { this.paint() }

  set(openings: Opening[], colour = this.colour): void { this.openings = [...openings]; this.patches = []; this.colour = colour; this.paint() }
  punch(o: Opening): void {
    this.openings.push(o)
    this.patches = this.patches.filter(p => p.dx !== o.dx)
    this.paint()
    void this.front.wobble(o.torn ? 5 : 2.5); void this.card.wobble(o.torn ? 5 : 2.5)
  }
  /** Tape over everything that was torn. */
  patch(): boolean {
    const torn = this.openings.filter(o => o.torn)
    if (!torn.length) return false
    this.openings = this.openings.filter(o => !o.torn); this.patches = torn
    this.paint(); void this.front.squash(0.05)
    return true
  }
  get holes(): readonly Opening[] { return this.openings }
  /** The paper gives way a little: somebody is stuck on it. */
  bulge(): void { void this.front.squash(0.06); void this.card.squash(0.06) }

  private paint(): void {
    // What was torn lies below what was cut, so that the hole to fit through always shows its whole shape.
    const inOrder = [...this.openings.filter(o => o.torn), ...this.openings.filter(o => !o.torn)]
    const all = (colour: (o: Opening) => string, grow: number) => inOrder.map(o => openingArt(o, colour(o), grow)).join('')
    // Where several people went through the same hole, the last one looks out.
    const faces = this.openings.filter((o, i) => !o.torn && !this.openings.some((p, k) => k > i && p.dx === o.dx)).map(o => turned(o, maskFace(o.who, o.state.pose, P.sky))).join('')
    // The card shows through the holes: a bright paper edge, and the dark moved a little, so that the paper looks thick.
    setMarkup(this.card.art, `<path d="${PAPER}" fill="${C.ink}" opacity=".16" transform="translate(3 9)"/><rect x="${-W + 6}" y="${-H + 5}" width="${SHEET_W - 12}" height="${SHEET_H - 10}" rx="6" fill="${P.edge}"/><g transform="translate(1.5 5)">${all(o => (o.torn ? P.torn : P.hole), 7)}</g>${faces}`)
    const band = (s: -1 | 1) => `<path d="M${s * W} ${-H + 1}L${s * (W - 34)} ${-H + 1}L${s * (W - 28)} ${H - 2}L${s * (W - 2)} ${H - 2}Z" fill="${this.colour}"/><circle cx="${s * (W - 17)}" cy="${-H + 26}" r="8" fill="${C.snow}"/><circle cx="${s * (W - 17)}" cy="${-H + 26}" r="4" fill="${P.navy}"/><circle cx="${s * (W - 15)}" cy="${H - 26}" r="8" fill="${C.snow}"/><circle cx="${s * (W - 15)}" cy="${H - 26}" r="4" fill="${P.navy}"/>`
    const tape = (x: number, y: number, r: number, c: string) => cut.rect(x - 30, y - 9, 60, 18, 3, c, { sh: 1.5, attrs: `transform="rotate(${r} ${x} ${y})" opacity=".92"` })
    const patches = this.patches.map(o => turned(o, silhouette(o.who, o.state.pose, '#FFE3B8', 12)) + tape(o.dx - 44, -42, -35, P.coral) + tape(o.dx + 42, 40, -35, P.coral) + tape(o.dx + 46, -46, 38, P.aqua) + tape(o.dx - 46, 44, 38, P.aqua)).join('')
    const holed = this.openings.length ? `mask="url(#${this.id})"` : ''
    setMarkup(this.front.art, `${holed ? `<defs><mask id="${this.id}" maskUnits="userSpaceOnUse" x="${-W - 12}" y="${-H - 12}" width="${SHEET_W + 24}" height="${SHEET_H + 24}"><rect x="${-W - 12}" y="${-H - 12}" width="${SHEET_W + 24}" height="${SHEET_H + 24}" fill="#fff"/>${all(() => '#000', 8)}</mask></defs>` : ''}
      <g ${holed}><path d="${PAPER}" fill="${P.cream}"/><path d="M${-W + 30} ${-H + 2}L${-W + 190} ${-H + 1}L${-W + 90} ${H - 1}L${-W + 28} ${H - 1}Z" fill="#fff" opacity=".55"/><path d="M${W - 30} ${H - 2}L${W - 150} ${H - 1}L${W - 30} ${-H + 60}Z" fill="${P.edge}" opacity=".28"/>${band(-1)}${band(1)}${patches}</g>`)
  }
}
/** Where a diver tears her own hole: to the side with the pole, far enough to leave both shapes in view. */
export const aside = (who: Who): number => ASIDE + (BODIES[who].w > 40 ? 4 : 0)
