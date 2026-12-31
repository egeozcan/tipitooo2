import { C, cut, darken, lighten, setMarkup, type Pt } from '../../kit'
import { clamp } from './paths'
import { P } from './palette'

/*
 * The house face with eyeballs, so that pupils can follow a cone and cross, and with a big nose that can be pinched.
 * Drawn for a head of radius 66 around 0,0.
 */
export type Eyes = 'open' | 'wide' | 'half' | 'happy' | 'shut' | 'asleep' | 'dizzy'
export type Mouth = 'smile' | 'want' | 'gape' | 'snap' | 'pinched' | 'aaa' | 'oo' | 'grin' | 'lick' | 'none'
export type Nose = 'pale' | 'red' | 'creamy'

const GAP = 21, EYE_Y = -15, WHITE_R = 16, PUPIL_R = 8, ROAM = 8
const RED = '#E5343F'
const ink = (d: string, w = 5.5) => `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`

export function eyesArt(mode: Eyes, skin: string, look: readonly [Pt, Pt] = [{ x: 0, y: 0 }, { x: 0, y: 0 }]): string {
  return [-1, 1].map((side, i) => {
    const at = (art: string) => `<g transform="translate(${side * GAP} ${EYE_Y})">${art}</g>`
    if (mode === 'happy') return at(ink('M-13 5Q0 -13 13 5'))
    if (mode === 'asleep') return at(ink('M-14 -2Q0 13 14 -2'))
    if (mode === 'shut') return at(ink(side < 0 ? 'M-10 -9L8 0L-10 9' : 'M10 -9L-8 0L10 9'))
    const r = mode === 'wide' ? WHITE_R + 4 : WHITE_R, white = `<circle r="${r}" fill="${C.snow}"/>`
    if (mode === 'dizzy') return at(`${white}<g data-swirl="">${ink('M0 0C3 -3 7 1 3 5C-2 9 -9 4 -7 -3C-5 -10 5 -11 10 -4', 3.6)}</g>`)
    const lid = mode === 'half' ? `<path d="M${-r - 1} 0A${r + 1} ${r + 1} 0 0 1 ${r + 1} 0Q0 5 ${-r - 1} 0Z" fill="${darken(skin, 0.12)}"/>` : ''
    return at(`${white}<g data-pupil="${i}" transform="translate(${look[i].x * ROAM} ${look[i].y * ROAM})"><circle r="${PUPIL_R}" fill="${C.ink}"/><circle cx="2.700" cy="-3" r="2.700" fill="#fff"/></g>${lid}`)
  }).join('')
}
/** `open` 0…1 is only used by `gape`. */
export function mouthArt(mode: Mouth, open = 1): string {
  const hole = (w: number, y: number, h: number) =>
    `<path d="M${-w} ${y}Q0 ${y + h * 0.12} ${w} ${y}Q${w * 1.02} ${y + h} 0 ${y + h}Q${-w * 1.02} ${y + h} ${-w} ${y}Z" fill="${P.mouth}"/>`
  const tongue = (w: number, y: number, h: number) => `<ellipse cx="0" cy="${y}" rx="${w}" ry="${h}" fill="${P.tongue}"/>`
  switch (mode) {
    case 'smile': return ink('M-14 37Q0 50 14 37')
    case 'want': return hole(17, 34, 17) + tongue(9, 47, 5) + `<path d="M9 40Q14 56 23 50Q27 42 19 35Z" fill="${P.tongue}"/>`
    case 'gape': {
      const w = 13 + 21 * open, y = 36 - 8 * open, h = 9 + 32 * open
      return hole(w, y, h) + tongue(w * 0.62, y + h * 0.78, h * 0.2) + (open > 0.4 ? `<path d="M${-w * 0.72} ${y + 1.5}Q0 ${y + h * 0.12 + 1.5} ${w * 0.72} ${y + 1.5}L${w * 0.62} ${y + 9}Q0 ${y + 13} ${-w * 0.62} ${y + 9}Z" fill="${C.snow}"/>` : '')
    }
    case 'snap': return ink('M-18 40L-9 36L0 41L9 36L18 40')
    case 'pinched': return ink('M-13 44Q-6 36 0 42Q6 48 13 40')
    case 'aaa': return `<ellipse cx="0" cy="44" rx="14" ry="17" fill="${P.mouth}"/>` + tongue(8, 55, 5)
    case 'oo': return `<ellipse cx="4" cy="42" rx="7" ry="8" fill="${P.mouth}"/>`
    case 'grin': return hole(20, 33, 20) + tongue(11, 48, 5)
    case 'lick': return hole(20, 33, 18)
    case 'none': return ''
  }
}
const noseArt = (state: Nose, skin: string): string => {
  const base = state === 'red' ? RED : darken(skin, 0.16)
  return `<circle r="16.500" fill="${base}"/><ellipse cx="-5" cy="-6" rx="5.500" ry="4" fill="${lighten(base, 0.4)}"/>` +
    (state === 'creamy' ? cut.path('M-17 -1C-22 -14 -8 -24 2 -21C8 -30 20 -20 17 -10C24 -2 14 6 8 1C2 8 -4 2 -6 3C-12 8 -18 5 -17 -1Z', P.cream, { sh: 2 }) : '')
}
const cheeks = `<ellipse cx="-43" cy="13" rx="10" ry="7" fill="${C.pink}" opacity=".7"/><ellipse cx="43" cy="13" rx="10" ry="7" fill="${C.pink}" opacity=".7"/>`
const nosePlace = (sx: number, sy: number) => `translate(0 12) scale(${sx} ${sy})`

/** A still picture of a face, for the menu tile. */
export const still = (skin: string, eyes: Eyes, look: [Pt, Pt], mouth: Mouth, nose: Nose, squeeze = 1): string =>
  `${cheeks}${eyesArt(eyes, skin, look)}${mouthArt(mouth)}<g transform="${nosePlace(squeeze, 2 - squeeze)}">${noseArt(nose, skin)}</g>`

const PARTS = `${cheeks}<g data-eyes=""></g><g data-mouth=""></g><g data-tongue="" style="display:none"><path d="M-13 0C-14 -30 -12 -58 0 -58C12 -58 14 -30 13 0Z" fill="${P.tongue}"/><path d="M0 -8V-42" stroke="${darken(P.tongue, 0.14)}" stroke-width="4" stroke-linecap="round"/></g><g data-nose=""></g>`

/** The living face. It redraws a part only when that part changes. */
export class Face {
  static readonly markup = `<g data-face="">${PARTS}</g>`
  private readonly root: Element
  private readonly parts: Record<'eyes' | 'mouth' | 'tongue' | 'nose', SVGGElement>
  private shown = { eyes: '', mouth: '', nose: '', turn: '', squeeze: '' }
  private pupils: Element[] = []
  private swirls: Element[] = []
  private swirl = 0
  private blinkIn = 1.5
  private now: { eyes: Eyes; mouth: Mouth; open: number; nose: Nose } = { eyes: 'open', mouth: 'smile', open: 0, nose: 'pale' }
  /** How far the face has turned on the round head, each −1…1. */
  turn: Pt = { x: 0, y: 0 }
  squeeze = 1

  constructor(owner: Element, private readonly skin: string, private readonly rnd: { float: (a: number, b: number) => number }) {
    const find = (name: string) => owner.querySelector<SVGGElement>(`[data-${name}]`)!
    this.root = find('face')
    this.parts = { eyes: find('eyes'), mouth: find('mouth'), tongue: find('tongue'), nose: find('nose') }
    this.blinkIn = rnd.float(0.5, 4)
    this.set({})
  }
  get nose(): Nose { return this.now.nose }
  set(next: Partial<Face['now']>): void {
    Object.assign(this.now, next)
    const { eyes, mouth, nose } = this.now, open = mouth === 'gape' ? Math.round(this.now.open * 16) / 16 : 0, key = mouth + open, { shown, parts } = this
    if (shown.eyes !== eyes) { shown.eyes = eyes; setMarkup(parts.eyes, eyesArt(eyes, this.skin)); this.pupils = [...parts.eyes.querySelectorAll('[data-pupil]')]; this.swirls = [...parts.eyes.querySelectorAll('[data-swirl]')] }
    if (shown.mouth !== key) { shown.mouth = key; setMarkup(parts.mouth, mouthArt(mouth, open)) }
    if (shown.nose !== nose) { shown.nose = nose; setMarkup(parts.nose, noseArt(nose, this.skin)) }
  }
  /** `at` in the face's own units: both pupils turn towards it, so they cross when it is close. */
  lookAt(at: Pt): void {
    this.pupils.forEach((p, i) => {
      const dx = at.x - (i ? GAP : -GAP), dy = at.y - EYE_Y, d = Math.hypot(dx, dy) || 1, k = (Math.min(1, d / 40) * ROAM) / d
      p.setAttribute('transform', `translate(${(dx * k).toFixed(1)} ${(dy * k).toFixed(1)})`)
    })
  }
  /** The tongue goes once round the mouth: `t` 0…1, or null to put it away. */
  lick(t: number | null): void {
    const { tongue } = this.parts
    tongue.style.display = t == null ? 'none' : ''
    if (t != null) tongue.setAttribute('transform', `translate(${(Math.sin((t - 0.5) * Math.PI) * 13).toFixed(1)} 43) rotate(${((t - 0.5) * 150).toFixed(1)}) scale(1 ${(0.55 + 0.45 * Math.sin(t * Math.PI)).toFixed(2)})`)
  }
  step(dt: number): void {
    this.swirl += dt * 400
    this.swirls.forEach((e, i) => e.setAttribute('transform', `rotate(${(i ? -this.swirl : this.swirl).toFixed(0)})`))
    this.blinkIn -= dt
    if (this.blinkIn < -0.11) this.blinkIn = this.rnd.float(1.6, 5)
    const open = this.now.eyes === 'open' || this.now.eyes === 'half', turn = `translate(${(clamp(this.turn.x, -1, 1) * 13).toFixed(1)} ${(clamp(this.turn.y, -1, 1) * 10).toFixed(1)})`
    if (turn !== this.shown.turn) { this.shown.turn = turn; this.root.setAttribute('transform', turn) }
    this.parts.eyes.setAttribute('transform', open && this.blinkIn < 0 ? `translate(0 ${EYE_Y}) scale(1 .1) translate(0 ${-EYE_Y})` : '')
    const squeeze = nosePlace(+this.squeeze.toFixed(2), +(2 - this.squeeze).toFixed(2))
    if (squeeze !== this.shown.squeeze) { this.shown.squeeze = squeeze; this.parts.nose.setAttribute('transform', squeeze) }
  }
}
