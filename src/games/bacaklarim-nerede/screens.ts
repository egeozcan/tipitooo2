import { C, cut, type Game, Sprite } from '../../kit'
import { BEAT, grey, H, ID, P, url, W } from './palette'
import { PATTERNS, type Part, type Who } from './people'
import { Rig } from './rig'

/** Figures are drawn a little smaller than the column, around the cut, so that hats and shoes stay inside the glass. */
export const FIT = 0.95
const SIDE = 16, TOP = 13, BOTTOM = 25

/** Glass of a set, `n` columns wide and `h` high: a rectangle that bulges a little. */
const glass = (n: number, h: number, grow = 0): string => {
  const x = (n * W) / 2 - SIDE + grow, t = -h / 2 + TOP - grow, b = h / 2 - BOTTOM + grow, r = 24 + grow, m = (t + b) / 2
  return `M${-x + r} ${t}Q0 ${t - 3} ${x - r} ${t}Q${x} ${t} ${x} ${t + r}Q${x + 3} ${m} ${x} ${b - r}Q${x} ${b} ${x - r} ${b}Q0 ${b + 3} ${-x + r} ${b}Q${-x} ${b} ${-x} ${b - r}Q${-x - 3} ${m} ${-x} ${t + r}Q${-x} ${t} ${-x + r} ${t}Z`
}
const clipId = (n: number, h: number) => `glass-${n}-${h}`

export const screenDefs = (): string => PATTERNS(ID) +
  `<pattern id="${ID}-lines" width="12" height="7" patternUnits="userSpaceOnUse"><rect width="12" height="2.5" fill="#0B3B3A"/></pattern>` +
  [[1, H], [2, H], [3, H], [1, H * 2], [2, H * 2], [3, H * 2], [4, H * 2]].map(([n, h]) => `<clipPath id="${ID}-${clipId(n, h)}"><path d="${glass(n, h)}"/></clipPath>`).join('')

/** The one landscape of all programmes. It repeats with the width of a set, so neighbours always fit together. */
export function world(bw: boolean): string {
  const w = W / 2 / FIT + 1, [sky, haze, hill, ground] = bw ? [P.greySky, P.greyHaze, P.greyHill, P.greyGround] : [P.sky, P.haze, P.hill, P.ground]
  return `<rect x="${-w}" y="-270" width="${w * 2}" height="540" fill="${sky}"/><path d="M${-w} -96Q${-w / 2} -118 0 -96T${w} -96V-44Q${w / 2} -22 0 -44T${-w} -44Z" fill="${haze}" opacity=".45"/>` +
    `<path d="M${-w} 128Q${-w / 2} 92 0 128T${w} 128V200H${-w}Z" fill="${hill}"/><rect x="${-w}" y="176" width="${w * 2}" height="100" fill="${ground}"/><path d="M${-w} 178H${w}" stroke="${haze}" stroke-width="5" opacity=".5"/>`
}

/** Walnut box, cream lip, brass knobs. */
function box(n: number, h: number): string {
  const x = (n * W) / 2, y = h / 2
  const grain = [-1, 1].map(s => `<path d="M${s * (x - 7)} ${-y + 26}Q${s * (x - 10)} 0 ${s * (x - 7)} ${y - 30}" fill="none" stroke="${P.walnutLight}" stroke-width="2.5" stroke-linecap="round" opacity=".8"/>`).join('')
  const knob = (kx: number) => `<circle cx="${kx}" cy="${y - 11}" r="7" fill="${P.brassDark}"/><circle cx="${kx - 0.5}" cy="${y - 12.500}" r="6" fill="${P.brass}"/><path d="M${kx - 3} ${y - 15}L${kx + 2} ${y - 10}" stroke="${P.walnutDark}" stroke-width="2.200" stroke-linecap="round"/>`
  const slots = Array.from({ length: 6 }, (_, i) => `M${-x + 26 + i * 7} ${y - 15}V${y - 8}`).join('')
  return cut.rect(-x + 1, -y + 1, n * W - 2, h - 2, 20, P.walnutDark, { sh: 7 }) + `<rect x="${-x + 1}" y="${-y + 1}" width="${n * W - 2}" height="${h - 7}" rx="19" fill="${P.walnut}"/>` +
    `<path d="M${-x + 20} ${-y + 5}H${x - 20}" stroke="${P.walnutLight}" stroke-width="4" stroke-linecap="round"/>${grain}` +
    `<path d="${glass(n, h, 6)}" fill="${P.lip}"/><path d="${slots}" stroke="${P.walnutDark}" stroke-width="3" stroke-linecap="round"/>${knob(x - 27)}${knob(x - 47)}`
}
const AERIALS = `<g class="aerials">${cut.stroke('M-8 -112L-30 -142Q-34 -150 -46 -153', '#B9B4BE', 5, { sh: 2 })}${cut.stroke('M8 -112L20 -146L38 -160', '#B9B4BE', 5, { sh: 2 })}<circle cx="-47" cy="-153" r="6.500" fill="${C.tomato}"/><circle cx="39" cy="-161" r="6.500" fill="${C.marigold}"/><path d="M-20 -119Q0 -134 20 -119Z" fill="${P.walnutDark}"/></g>`

export interface Cell { who: Who; part: Part | 'whole' }

/** One lit screen in its box: a half, a whole person two sets high, or a whole row that melted together. */
export class Screen {
  readonly sprite: Sprite
  readonly rigs: Rig[]
  readonly n: number
  readonly h: number
  /** Anything that lives behind the glass, in figure units of the first cell's row. */
  readonly inside: SVGGElement
  private snow: SVGPathElement[]
  private snowLeft = 0
  private nextFlake = 0
  private glowEl: SVGPathElement
  private bars: SVGPathElement[]
  private aerialUp = { v: 0 }
  private aerialEl: SVGGElement | null
  /** Follow-through: the picture swings after its box. */
  private swing = 0; private swingV = 0; private lastX = 0; private lastY = 0
  lean = 0

  constructor(readonly g: Game, parent: Sprite, readonly cells: readonly Cell[], readonly bw = false, crossbar = false) {
    const n = (this.n = cells.length), tall = cells[0].part === 'whole', h = (this.h = tall ? H * 2 : H)
    this.rigs = cells.map(c => new Rig(c.who, c.part, bw))
    const x0 = (i: number) => (i - (n - 1) / 2) * W, y0 = (p: Cell['part']) => (p === 'body' ? H / 2 : p === 'legs' ? -H / 2 : 0)
    const edge = `<path fill="none" stroke="${C.lemon}" stroke-width="9" opacity="0" data-s="glow" d="${glass(n, h, 5)}"/>`
    // Wooden bars that are about to melt: between the columns of a row, or across a person who just found their legs.
    const bars = crossbar ? '<path data-s="bar"/>' : cells.slice(1).map(() => '<path data-s="bar"/>').join('')
    this.sprite = g.add(
      (tall || n > 1 ? '' : AERIALS) + box(n, h) +
      `<g clip-path="${url(clipId(n, h))}"><g data-s="cells">${cells.map((c, i) => `<g transform="translate(${x0(i)} ${y0(c.part)}) scale(${FIT})">${n > 1 && !tall ? `<svg x="${-W / 2 / FIT}" y="-300" width="${W / FIT}" height="600" viewBox="${-W / 2 / FIT} -300 ${W / FIT} 600">${world(bw)}</svg>` : world(bw)}</g>`).join('')}` +
      `${cells.map((c, i) => `<g transform="translate(${x0(i)} ${y0(c.part)}) scale(${FIT})"><g data-s="lean"><g data-s="rig">${this.rigs[i].markup}</g></g></g>`).join('')}</g><g data-s="inside"></g>${bars}` +
      `<path data-s="snow" fill="none" stroke="${bw ? grey('#FFFFFF') : '#F4FFFB'}" stroke-width="6" stroke-linecap="round"/><path data-s="snow" fill="none" stroke="#17484A" stroke-width="6" stroke-linecap="round"/>` +
      `<rect x="${(-n * W) / 2}" y="${-h / 2}" width="${n * W}" height="${h}" fill="${url('lines')}" opacity=".09"/>` +
      `<path d="M${(-n * W) / 2 + 26} ${-h / 2 + 62}Q${(-n * W) / 2 + 28} ${-h / 2 + 26} ${(-n * W) / 2 + 66} ${-h / 2 + 24}" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".5"/></g>${edge}`,
      { parent })
    const all = <T extends SVGElement>(s: string) => [...this.sprite.art.querySelectorAll<T>(`[data-s=${s}]`)]
    all('rig').forEach((e, i) => this.rigs[i].bind(e))
    this.leans = all('lean')
    this.inside = all<SVGGElement>('inside')[0]
    this.snow = all<SVGPathElement>('snow')
    this.bars = all<SVGPathElement>('bar')
    this.glowEl = all<SVGPathElement>('glow')[0]
    this.aerialEl = this.sprite.$<SVGGElement>('.aerials')
    if (this.aerialEl) this.raise(false, true)
    if (this.bars.length) this.melt(0)
  }
  private leans: SVGElement[]

  /** Bent aerials stand up on the top row only. */
  raise(up: boolean, now = false): void {
    const e = this.aerialEl, a = this.aerialUp, v = up ? 1 : 0
    if (!e) return
    const show = () => e.setAttribute('transform', `translate(0 -112) scale(1 ${Math.max(0.001, a.v).toFixed(3)}) translate(0 112)`)
    if (now) { a.v = v; show() } else void this.g.tween(a, { v }, { d: up ? 0.6 : 0.15, ease: up ? 'elastic' : 'out', delay: up ? 0.1 : 0, onUpdate: show })
  }
  glow(v: number): void { this.glowEl.setAttribute('opacity', String(v)) }
  fizz(sec = 0.35): void { this.snowLeft = Math.max(this.snowLeft, sec) }

  /** Draw the wooden bars, from 0 (solid) to 1 (gone). They go soft, drip and are pulled aside. */
  melt(t: number): void {
    const { n, h } = this, soft = Math.sin(Math.PI * Math.min(1, t * 1.15))
    this.bars.forEach((e, i) => {
      if (t >= 1) { e.setAttribute('d', ''); return }
      const k = (1 - t) ** 1.5
      e.setAttribute('fill', P.walnut); e.setAttribute('stroke', P.lip); e.setAttribute('stroke-width', String(6 * k + 0.5))
      if (h > H && n === 1) {
        // Across the middle, with four drips.
        const x = W / 2 + 8, a = -BOTTOM * k - 2 + 26 * t, b = TOP * k + 2 + 26 * t, tip = [0.9, 0.35, 1, 0.55]
        let d = `M${-x} ${a}Q0 ${a + 30 * soft} ${x} ${a}V${b}`
        for (let q = 0; q < 4; q++) { const s = (x * 2) / 4, x1 = x - s * q; d += `C${x1 - s * 0.25} ${b} ${x1 - s * 0.32} ${b + 74 * soft * tip[q]} ${x1 - s * 0.5} ${b + 74 * soft * tip[q]}S${x1 - s * 0.75} ${b} ${x1 - s} ${b}` }
        e.setAttribute('d', d + 'Z')
      } else {
        const x = (i + 1 - n / 2) * W, w = SIDE * k, y = h / 2 + 8, sag = 16 * soft
        e.setAttribute('d', `M${x - w} ${-y}Q${x - w + sag * 0.7} 0 ${x - w - sag * 0.4} ${y}H${x + w + sag * 0.4}Q${x + w - sag * 0.7} 0 ${x + w} ${-y}Z`)
      }
    })
  }

  /** Call every frame, after posing. */
  frame(dt: number): void {
    const s = this.sprite, vx = (s.x - this.lastX) / Math.max(dt, 0.001), vy = (s.y - this.lastY) / Math.max(dt, 0.001)
    this.lastX = s.x; this.lastY = s.y
    const pull = Math.max(-16, Math.min(16, -vx * 0.016 - vy * 0.004))
    this.swingV += ((pull - this.swing) * 130 - this.swingV * 11) * dt
    this.swing += this.swingV * dt
    const r = this.swing + this.lean
    if (Math.abs(r) > 0.05 || this.leaning) {
      this.leaning = Math.abs(r) > 0.05
      this.leans.forEach((e, i) => e.setAttribute('transform', this.leaning ? `rotate(${r.toFixed(2)} 0 ${this.cells[i].part === 'legs' ? 0 : 200})` : ''))
    }
    if (this.snowLeft <= 0) return
    this.snowLeft -= dt; this.nextFlake -= dt
    if (this.snowLeft <= 0) { this.snow.forEach(e => e.setAttribute('d', '')); return }
    if (this.nextFlake > 0) return
    this.nextFlake = 0.045
    const R = this.g.rnd, x = (this.n * W) / 2 - 10, y = this.h / 2 - 10, part = Math.min(1, this.snowLeft * 5)
    for (const e of this.snow) {
      let d = ''
      for (let i = 0; i < 15 * part * this.n; i++) d += `M${R.int(-x, x)} ${R.int(-y, y)}h${R.int(8, 46)}`
      e.setAttribute('d', d)
    }
  }
  private leaning = false
  remove(): void { this.sprite.remove() }
}
export const beatOf = (now: number): number => now / BEAT
