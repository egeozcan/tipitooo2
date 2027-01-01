import { C, cut, face, lighten, setMarkup, smooth, type Game, type Sprite } from '../../kit'
import { DEPTH } from './layout'
import { P } from './palette'

type XY = readonly [number, number]
/** A wavy strip of paper along a line, `half` units wide to both sides. */
function ribbon(line: readonly XY[], half: (u: number) => number): string {
  const n = line.length - 1, right: XY[] = [], left: XY[] = []
  line.forEach(([x, y], i) => { const w = half(i / n); right.push([x + w, y]); left.unshift([x - w, y]) })
  return smooth([...right, ...left], true, 0.9)
}
/** The rubber duck that lives in the water. */
export const duckArt = cut.path('M-26 4C-28 -8 -16 -10 -8 -6C4 -2 12 -4 20 -12C30 -10 32 8 22 16C10 24 -18 22 -26 4Z', P.sun, { sh: 3 }) + cut.circle(-15, -14, 14, P.sun, { sh: 2 })
  + `<path d="M-28 -13C-38 -14 -42 -8 -38 -6Q-32 -3 -27 -7Z" fill="${P.coral}"/><path d="M2 2Q14 2 18 -4Q20 10 8 11Q0 10 2 2Z" fill="#F0AE2A"/><g transform="translate(-16 -13)">${face('smile', 0.3, { gap: 16, cheeks: false })}</g>`

/**
 * The pool, seen cut open. Its water may leave altogether: three columns shoot up and gather somewhere in the sky.
 * All heights are measured from the water line, which is y = 0 here.
 */
export class Pool {
  /** 1 = full, 0 = empty. */
  level = 1
  /** Extra height of the waves; calms down by itself. */
  rough = 0
  /** How far from the right wall the duck likes to be. */
  duckFrom = 104
  private left = -160; private right = 285
  private colour = { water: P.aqua as string, deep: P.deep as string }
  private jets: { rise: number; leave: number; to: () => { x: number; y: number } } | null = null
  private readonly water: SVGGElement
  private readonly duck: Sprite
  /** Everything that has to be moved to the water line. */
  readonly parts: { back: Sprite; front: Sprite; spray: Sprite }

  /** `back`: behind everybody, `front`: water in front of those who swim, `spray`: above all. */
  constructor(private g: Game, private back: Sprite, front: Sprite, private spray: Sprite) {
    this.parts = { back, front, spray }
    this.duck = g.add(duckArt, { parent: front, inert: true })
    this.water = front.art.insertBefore(document.createElementNS('http://www.w3.org/2000/svg', 'g'), front.art.firstChild)
    setMarkup(this.water, '<path class="w"/><path class="d"/><path class="f" fill="none" stroke-width="6" stroke-linecap="round"/>')
    this.paint()
  }
  get walls(): [number, number] { return [this.left, this.right] }
  setWalls(l: number, r: number): void { if (l !== this.left || r !== this.right) { this.left = l; this.right = r; this.paint() } }
  /** Three teapots in a row: tea. */
  setTea(tea: boolean): void { if (tea === this.isTea) return; this.colour = tea ? { water: P.tea, deep: '#7E2F10' } : { water: P.aqua, deep: P.deep }; this.paint() }
  get isTea(): boolean { return this.colour.water === P.tea }
  get tint(): string { return this.colour.water }
  splashColours(): string[] { return [this.colour.water, lighten(this.colour.water, 0.45), C.snow] }

  private paint(): void {
    const { left: l, right: r } = this, w = r - l
    const tiles = Array.from({ length: Math.ceil(w / 44) }, (_, i) => `M${l + i * 44} 0V${DEPTH}`).join('') + `M${l} 42H${r}M${l} 84H${r}`
    const ladder = `<g stroke="${C.snow}" stroke-width="7" fill="none" stroke-linecap="round"><path d="M${r - 54} 76V-26Q${r - 54} -40 ${r - 40} -40M${r - 24} 76V-26Q${r - 24} -40 ${r - 10} -40"/><path d="M${r - 54} 22H${r - 24}M${r - 54} 52H${r - 24}" stroke-width="6"/></g>`
    setMarkup(this.back.art, `${cut.path(`M${l - 20} -16H${r + 20}V${DEPTH}Q${r + 20} ${DEPTH + 22} ${r - 4} ${DEPTH + 22}H${l + 4}Q${l - 20} ${DEPTH + 22} ${l - 20} ${DEPTH}Z`, P.cream, { sh: 7 })}
      <path d="M${l} -4H${r}V${DEPTH}H${l}Z" fill="${this.isTea ? '#F3DDBE' : '#8FDDE2'}"/><path d="${tiles}" stroke="${C.snow}" stroke-width="3" opacity=".55"/><path d="M${l} -4H${r}V10H${l}Z" fill="${C.ink}" opacity=".1"/>
      <ellipse cx="0" cy="${DEPTH - 5}" rx="62" ry="6" fill="${this.colour.water}"/><ellipse cx="${(l + r) / 2 + 60}" cy="${DEPTH - 4}" rx="30" ry="4" fill="${this.colour.water}"/>${ladder}`)
    const [w1, d, f] = this.water.children
    w1.setAttribute('fill', this.colour.water); w1.setAttribute('opacity', '.8')
    d.setAttribute('fill', this.colour.deep); d.setAttribute('opacity', '.5'); f.setAttribute('stroke', C.snow); f.setAttribute('opacity', '.85')
  }

  tick(dt: number, now: number): void {
    this.rough *= Math.exp(-dt * 1.5)
    const { left: l, right: r, level } = this, n = 12, top = 6 + (1 - level) * (DEPTH + 30), amp = 3.5 + this.rough * 26
    const wave = (k: number, v: number, phase: number) => Array.from({ length: n + 1 }, (_, i): XY => {
      const u = i / n
      return [l + (r - l) * u, top + k + Math.sin(u * 9 * v + now * 2.4 + phase) * amp + Math.sin(u * 17 * v - now * 3.1) * amp * 0.35]
    })
    const shut = (pts: XY[]) => `${smooth(pts, false)}L${r} ${DEPTH}L${l} ${DEPTH}Z`
    const [w, d, f] = this.water.children, line = wave(0, 1, 0)
    this.water.style.display = level < 0.02 ? 'none' : ''
    if (level >= 0.02) { w.setAttribute('d', shut(line)); d.setAttribute('d', shut(wave(DEPTH * 0.42, 0.8, 1.7).map(([x, y]) => [x, Math.min(DEPTH, y)]))); f.setAttribute('d', smooth(line, false)) }
    this.duck.visible = level > 0.3
    const x = r - this.duckFrom + Math.sin(now * 0.5) * 12, u = (x - l) / (r - l)
    this.duck.at(x, top - 12 + Math.sin(u * 9 + now * 2.4) * amp); this.duck.rot = Math.cos(u * 9 + now * 2.4) * (3 + this.rough * 20)
    this.drawJets(now)
  }
  private drawJets(now: number): void {
    const j = this.jets
    if (!j) return
    const { left: l, right: r } = this, to = j.to(), w = (r - l) / 3
    const colours = [this.colour.water, lighten(this.colour.water, 0.22), this.colour.water]
    this.spray.art.innerHTML = [0, 2, 1].map(i => {
      const x = l + w * (i + 0.5), high = 1 - Math.abs(i - 1) * 0.12, y0 = DEPTH - j.leave * (DEPTH - to.y), y1 = 8 + (to.y - 60 - 8) * j.rise * high
      if (y0 - y1 < 6) return ''
      const line = Array.from({ length: 9 }, (_, k): XY => {
        const u = k / 8, pull = Math.min(1, j.leave * 1.15 + u * 0.35 * j.rise) ** 2
        return [x + (to.x - x) * pull + Math.sin(u * 6 + now * 11 + i * 2.1) * (4 + 16 * u), y0 + (y1 - y0) * u]
      })
      const shape = (k: number) => ribbon(line, u => w * 0.52 * k * (1 - j.leave * 0.5) * (1 - u * 0.3) * (1 + 0.13 * Math.sin(u * 10 - now * 14 + i)))
      const [hx, hy] = line[8], k = w / 130
      return `<path d="${shape(1)}" fill="${C.ink}" opacity=".13" transform="translate(5 10)"/><path d="${shape(1)}" fill="${colours[i]}"/><path d="${shape(0.42)}" fill="${lighten(colours[i], 0.35)}" transform="translate(${-w * 0.13} 0)"/>
        <g fill="${C.snow}" transform="translate(${hx.toFixed(0)} ${hy.toFixed(0)}) scale(${k.toFixed(2)})"><circle cx="-44" cy="14" r="24"/><circle cx="-16" cy="-12" r="30"/><circle cx="22" cy="-8" r="27"/><circle cx="48" cy="16" r="21"/><circle cx="0" cy="18" r="28"/></g>`
    }).join('')
  }
  /** The whole pool jumps out and gathers at `to`. Resolves when it hangs there. */
  async blow(to: () => { x: number; y: number }): Promise<void> {
    const j = (this.jets = { rise: 0, leave: 0, to })
    void this.g.tween<Pool>(this, { level: 0 }, { d: 0.28, ease: 'out' })
    this.rough = 0
    await this.g.tween(j, { rise: 1 }, { d: 0.42, ease: 'out' })
    await this.g.tween(j, { leave: 1 }, { d: 0.42, ease: 'in' })
    this.jets = null; this.spray.art.replaceChildren()
  }
  /** The water is back: it overshoots and sloshes. */
  refill(): void {
    this.rough = 1.1
    void this.g.tween<Pool>(this, { level: 1 }, { d: 0.5, ease: 'back' })
  }
}
