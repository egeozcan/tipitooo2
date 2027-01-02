import { C, cut, type Game, type Sprite } from '../../kit'
import { mouseArt } from './mice'
import { ENDS, thingArt, type ThingId } from './things'

const K = 0.42
/** How much of the picture the mice have eaten: nothing, the end that shows in the hair, all but the other end, everything. */
export type Nibbled = 0 | 1 | 2 | 3

const note = `<g transform="translate(-6 4)"><ellipse cx="-10" cy="20" rx="15" ry="11" fill="${C.ink}" transform="rotate(-20 -10 20)"/><path d="M3 18V-34Q20 -26 24 -8" stroke="${C.ink}" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`
const dots = (x: number, y: number, r: number, n: number, k: number, fill: string) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283 + 0.4; return `<circle cx="${(x + Math.cos(a) * r).toFixed(1)}" cy="${(y + Math.sin(a) * r).toFixed(1)}" r="${k}" fill="${fill}"/>` }).join('')

/** What is left of the card, as a mask: white stays. */
function leftOver(want: ThingId, which: number, n: Nibbled): string {
  const all = '<rect x="-90" y="-90" width="180" height="190" fill="#fff"/>'
  if (n === 1) {
    const b = ENDS[want][which].bite, x = b.x * K, y = b.y * K, d = Math.hypot(x, y) || 1
    let s = `<circle cx="${x}" cy="${y}" r="27" fill="#000"/>${dots(x, y, 22, 7, 13, '#000')}`
    for (let i = 1; i < 5; i++) s += `<circle cx="${(x + (x / d) * i * 20).toFixed(1)}" cy="${(y + (y / d) * i * 20).toFixed(1)}" r="${19 + (i % 2) * 5}" fill="#000"/>`
    return all + s
  }
  const e = n === 2 ? ENDS[want][1 - which].bite : { x: 0, y: 0 }, x = e.x * K, y = e.y * K
  return `<circle cx="${x}" cy="${y}" r="40" fill="#fff"/>${dots(x, y, 47, 11, 9.5, '#000')}`
}
/** Where the mouse sits: on the corner of the card, or on the rim of the round scrap that it has left. */
const SEAT = { 1: { x: 48, y: -58 }, 2: { x: 33, y: -42, rot: 32 }, 3: { x: 21, y: -27, rot: 32 } } as const
/** The bite it has just taken, in its paws. */
const crumb = `<path d="M-15 -24L-3 -31L13 -27L17 -13L5 -5L-11 -8Z" fill="${C.snow}"/><path d="M-9 -21L-1 -25L9 -22L11 -14L4 -10L-7 -12Z" fill="#D6EFF4"/><ellipse cx="-17" cy="-15" rx="8" ry="6.5" fill="#9C93B8"/><ellipse cx="18" cy="-17" rx="8" ry="6.5" fill="#9C93B8"/>`
let cards = 0
const cardArt = (want: ThingId, which: number, n: Nibbled): string => {
  const id = `sakalda-ne-var-bite-${++cards}`, paper = `${cut.rect(-75, -70, 150, 140, 16, C.snow, { sh: 7 })}<rect x="-64" y="-59" width="128" height="118" rx="10" fill="#D6EFF4"/>`
  const body = paper + (n === 3 ? note : `<g transform="scale(${K})">${thingArt(want)}</g>`)
  if (!n) return body
  // A single end that is left over is shown larger, in the middle.
  const e = ENDS[want][1 - which].bite, closer = n === 2 ? `transform="scale(1.5) translate(${-e.x * K} ${-e.y * K})"` : ''
  return `<mask id="${id}" maskUnits="userSpaceOnUse" x="-90" y="-90" width="180" height="190">${leftOver(want, which, n)}</mask><g ${closer}><g mask="url(#${id})">${body}</g></g><rect x="-75" y="-70" width="150" height="140" fill="transparent"/>`
}

/** The picture of what somebody has lost, on a pole. */
export class Card {
  readonly sprite: Sprite
  private mouse: Sprite | null = null
  constructor(private g: Game, parent: Sprite, private want: ThingId, private which: number, public nibbled: Nibbled) {
    this.sprite = g.add(cardArt(want, which, nibbled), { parent })
    if (nibbled) {
      this.mouse = g.add(mouseArt('yum') + crumb, { parent: this.sprite, ...SEAT[nibbled], scale: 0.62 })
      const chew = g.every(0.34, () => { if (!this.mouse || g.clock.now > until) { chew(); this.mouse?.draw(mouseArt('cheeky', [-0.6, 0]) + crumb) } else { void this.mouse.squash(0.1); g.sfx('kitir', { vol: 0.35 }) } }), until = g.clock.now + 2.6
    }
  }
  /** After a wrong try the mice give the piece back. */
  restore(): void {
    if (!this.nibbled) return
    this.nibbled = 0
    this.sprite.draw(cardArt(this.want, this.which, 0))
    void this.sprite.pop(1.25)
    this.g.sfx('kitir', { pitch: 1.3 }); this.g.sfx('snap')
    const m = this.mouse
    this.mouse = null
    if (!m) return
    m.moveTo(this.sprite); m.draw(mouseArt('wow')); void m.to({ rot: 0 }, { d: 0.2 })
    void m.leap(95, 120, { d: 0.6, height: 70 }).then(() => m.remove())
  }
}
