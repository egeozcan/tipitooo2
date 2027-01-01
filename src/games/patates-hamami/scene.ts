import { cut, mix, star, type Game, type Pt, type Sprite } from '../../kit'
import { HALF_DOOR, layoutOf, type Layout } from './layout'
import { P } from './palette'
import { bowlArt, doorFrame, foamBand, lidArt, nicheArt, puffArt, soapArt, starWindow, windowRim } from './props-art'

const FAR = 700
const dot = (x: number, y: number, r: number, c: string, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${more}/>`
const at = (p: Pt, art: string, more = '') => `<g transform="translate(${p.x} ${p.y}) ${more}">${art}</g>`

// ------------------------------------------------------------------ the still picture behind everything

/** Marble arches, paler than anything that can be touched. */
const arches = (l: Layout, w: number): string => {
  const step = l.portrait ? 262 : 268, tone = mix(P.marble, P.marble2, 0.5), top = l.cornice + (l.portrait ? 200 : 46), foot = l.foamBack
  let s = ''
  for (let x = l.middle - step * 4; x <= l.middle + step * 4; x += step) {
    const r = step * 0.4
    s += `<path d="M${x - r} ${foot}V${top + r}A${r} ${r} 0 0 1 ${x + r} ${top + r}V${foot}Z" fill="${tone}"/><path d="M${x - r + 14} ${foot}V${top + r + 2}A${r - 14} ${r - 14} 0 0 1 ${x + r - 14} ${top + r + 2}V${foot}Z" fill="${mix(P.marble, '#ffffff', 0.35)}"/>`
  }
  return s + `<rect x="${-FAR}" y="${foot - 50}" width="${w}" height="30" fill="${P.white}"/>` +
    Array.from({ length: 48 }, (_, i) => `<path d="${star(11, 8, 0.72, 1)}" fill="${i % 2 ? P.marble3 : P.marble2}" transform="translate(${-FAR + 26 + i * 50} ${foot - 35})"/>`).join('')
}
/** The dome with its small round skylights ("elephant eyes"). Three of the holes are star windows. */
const dome = (l: Layout, top: number): string => {
  const c = l.middle, y = l.cornice, holes: string[] = []
  // Where the progress beads hang, at the top edge of the screen (`top`), the dome stays plain: a bead must not look like one more skylight.
  const beads = top + (l.portrait ? 120 : 60)
  const rows = l.portrait ? [[68, 17], [-8, 14], [-66, 12], [-116, 10], [-160, 8]] : [[60, 17], [-8, 12], [-50, 10]]
  rows.forEach(([hy, r], n) => {
    const step = n ? 96 - n * 8 : 70
    for (let i = -9; i <= 9; i++) {
      const x = c + (i + (n % 2 ? 0.5 : 0)) * step
      if ((n === 0 && l.windows.some(w => Math.abs(w.x - x) < 76 * l.windowSize)) || (Math.abs(x - c) < 84 + r && hy - r - 5 < beads)) continue
      holes.push(dot(x, hy, r + 5, P.domeDark) + dot(x, hy, r, '#9fd6c4') + dot(x - r * 0.25, hy - r * 0.25, r * 0.45, '#d9f5e6'))
    }
  })
  const ribs = Array.from({ length: 17 }, (_, i) => { const a = (i - 8) * 118; return i % 2 ? `<path d="M${c + a * 0.45} ${-FAR}L${c + (a + 118) * 0.45} ${-FAR}L${c + a + 118} ${y}L${c + a} ${y}Z" fill="${P.domeLight}" opacity=".28"/>` : '' }).join('')
  const drops = Array.from({ length: 62 }, (_, i) => `<path d="M${-FAR + i * 40} ${y + 6}h40a20 20 0 0 1 -40 0Z" fill="${i % 2 ? P.marble2 : P.white}"/>`).join('')
  return `<rect x="${-FAR}" y="${-FAR}" width="2400" height="${FAR + y}" fill="${P.dome}"/>${ribs}${holes.join('')}
    <rect x="${-FAR}" y="${y + 6}" width="2400" height="22" fill="${P.marble3}" opacity=".28"/>${drops}<rect x="${-FAR}" y="${y - 8}" width="2400" height="16" fill="${P.white}"/><rect x="${-FAR}" y="${y + 5}" width="2400" height="4" fill="${P.marble2}"/>`
}
/** A marble basin with a brass tap and a copper bowl, for the sides of wide screens. */
const basin = (x: number, y: number): string => at({ x, y },
  cut.rect(-14, -150, 28, 74, 8, P.marble2, { sh: 0 }) + cut.path('M-9 -132H9V-118H34Q42 -118 42 -108V-98H28V-106H-9Z', P.brass, { sh: 3 }) + cut.rect(-20, -142, 18, 9, 4, P.brassDark, { sh: 0 }) +
  cut.path('M-76 -70H76Q70 -8 30 0H-30Q-70 -8 -76 -70Z', P.white) + `<path d="M-60 -52H60Q54 -14 24 -8H-24Q-54 -14 -60 -52Z" fill="${P.marble2}"/>` + cut.rect(-84, -82, 168, 20, 10, P.white, { sh: 4 }) +
  cut.path('M-62 -100H-10Q-12 -78 -26 -77H-46Q-60 -78 -62 -100Z', '#d8743c', { sh: 3 }) + `<ellipse cx="-36" cy="-100" rx="26" ry="5" fill="#a94f22"/>`)

const scenery = (g: Game): string => {
  const l = layoutOf(g), w = 2400
  const niches = l.niches.map(n => at(n, nicheArt())).join('')
  const walls = l.portrait
    ? cut.rect(-FAR, 262, w, 20, 0, P.white) + `<rect x="${-FAR}" y="278" width="${w}" height="8" fill="${P.marble3}"/>`
    : cut.rect(6, l.cornice + 24, 138, l.foamBack - l.cornice, 0, mix(P.marble, P.marble2, 0.75), { sh: 5 }) + basin(-150, l.foamBack - 20) + basin(1190, l.foamBack - 20) +
      cut.rect(l.exit.x - 92, l.exit.y + 70, 184, 16, 7, P.white, { sh: 4 }) + cut.rect(l.exit.x - 112, l.exit.y + 85, 224, 40, 7, P.marble2, { sh: 0 })
  return `<rect x="${-FAR}" y="${-FAR}" width="${w}" height="${w}" fill="${P.marble}"/>${arches(l, w)}${dome(l, g.view.y)}${walls}${niches}${at(l.exit, doorFrame())}
    <rect x="${-FAR}" y="${l.foamBack - 22}" width="${w}" height="26" fill="${P.white}"/><rect x="${-FAR}" y="${l.foamBack + 2}" width="${w}" height="1400" fill="${P.water}"/>`
}

// ------------------------------------------------------------------ the parts that move

type LayerName = 'wall' | 'machine' | 'climb' | 'deck' | 'stand' | 'ropes' | 'fall' | 'pool' | 'props' | 'top'
/** The stage set: layers for the actors, foam, light and steam. */
export class Scene {
  /** `machine` holds plank, ropes and everybody who stands or climbs, so that it can be hoisted out of sight at once. */
  readonly on: Record<LayerName, Sprite>
  /** How far each of the three lids is open, 0…1. */
  readonly open = [0, 0, 0]
  private lids: Sprite[]; private windows: Sprite[]; private rims: Sprite[]
  private floats: Sprite[]
  private beam: Sprite; private spot: Sprite; private bands: Sprite[]
  /** Which window lights the foam at the moment. */
  private lit = 0

  constructor(private g: Game) {
    g.background(scenery)
    this.windows = [0, 1, 2].map(() => g.add(starWindow(), { layer: 'back', inert: true }))
    this.lids = [0, 1, 2].map(() => g.add(lidArt(), { layer: 'back', inert: true }))
    this.rims = [0, 1, 2].map(() => g.add(windowRim(), { layer: 'back', inert: true }))
    this.beam = g.add('', { layer: 'back', inert: true })
    const back = g.add('', { layer: 'back', inert: true })
    this.spot = g.add(`<g transform="scale(1 .42)"><path d="${star(150, 5, 0.55, 16)}" fill="${P.light}"/><path d="${star(96, 5, 0.55, 10)}" fill="#fff" opacity=".75"/></g>`, { layer: 'back', inert: true, scale: 0 })
    const group = (parent?: Sprite, inert = false) => g.add('', { parent, inert })
    const wall = group(), machine = group()
    this.on = { wall, machine, climb: group(machine), deck: group(machine), stand: group(machine), ropes: group(machine), fall: group(), pool: group(), props: null!, top: null! }
    const front = group(undefined, true)
    // Three layers: a ridge, what floats behind the last one, and the last one.
    const drift = group(undefined, true), last = group(undefined, true)
    this.floats = [bowlArt(), soapArt()].map((art, i) => g.add(art, { parent: drift, inert: true }).idle('sway', 2, 2.6 + i * 0.7))
    this.on.props = group(); this.on.top = group(undefined, true)
    this.bands = [back, front, last]
    g.onLayout(() => this.place())
    g.tick((_, now) => {
      back.x = Math.sin(now * 0.5) * 14; front.x = drift.x = Math.sin(now * 0.42 + 2) * 18; last.x = Math.sin(now * 0.36) * 22
      back.y = Math.sin(now * 0.9) * 3; front.y = Math.sin(now * 0.75 + 1) * 4; last.y = Math.sin(now * 0.66 + 2) * 4
    })
    // A few bubbles let go of the foam now and then.
    g.every(1.7, () => { const l = layoutOf(g); g.burst(g.view.x + g.rnd.next() * g.view.w, l.foamBack + 14, { n: 1, shape: 'bubble', colors: ['#fff'], power: 60, gravity: -34, life: 3, size: 22, angle: -90, spread: 50 }) })
  }
  private place(): void {
    const l = layoutOf(this.g)
    this.windows.forEach((w, i) => { w.at(l.windows[i].x, l.windows[i].y); this.rims[i].at(l.windows[i].x, l.windows[i].y); w.scale = this.rims[i].scale = this.lids[i].scale = l.windowSize })
    this.bands[0].draw(foamBand(-FAR, 1700, 34, 900, P.foam3, P.foam2, 3) + `<g transform="translate(0 40)">${foamBand(-FAR, 1700, 40, 900, '#cfe6ec', '#e9f5f8', 8)}</g>`)
    this.bands[0].art.setAttribute('transform', `translate(0 ${l.foamBack})`)
    this.bands[1].draw(`<g transform="translate(0 ${l.foamFront + 18})">${foamBand(-FAR, 1700, 50, 900, P.foam2, P.foam, 5)}</g><g transform="translate(20 ${l.foamFront + 84})">${foamBand(-FAR - 60, 1700, 56, 900, P.foam2, P.foam, 11)}</g>`)
    // They need room beside the machine or below it; a mere edge of them would look like litter.
    const room = l.portrait || this.g.view.x < -190
    this.floats.forEach((f, i) => { f.at([l.bowl, l.soap][i].x, [l.bowl, l.soap][i].y); f.visible = room })
    this.bands[2].draw(`<g transform="translate(0 ${l.bowl.y + 50})">${foamBand(-FAR, 1700, 60, 900, P.foam2, P.foam, 3)}</g><g transform="translate(-40 ${l.bowl.y + 134})">${foamBand(-FAR, 1700, 66, 900, P.foam2, P.foam, 6)}</g>`)
    this.light()
  }
  /** Draw lids, beam and star of light from `open`. */
  private light(): void {
    const l = layoutOf(this.g)
    this.lids.forEach((lid, i) => lid.at(l.windows[i].x + this.open[i] * l.lidWay.x, l.windows[i].y + this.open[i] * l.lidWay.y))
    this.beam.draw(this.open.map((o, i) => {
      const w = l.windows[i], k = i === this.lit ? 1 : 0.35, half = (i === this.lit ? 150 : 60) * o, x = i === this.lit ? l.glow.x : w.x + (l.glow.x - w.x) * 1.6
      return o < 0.02 ? '' : `<path d="M${w.x - 24 * o} ${w.y}L${w.x + 24 * o} ${w.y}L${x + half} ${l.glow.y}L${x - half} ${l.glow.y}Z" fill="${P.light}" opacity="${(0.34 * k * Math.min(1, o + 0.3)).toFixed(2)}"/>`
    }).join(''))
    const o = this.open[this.lit]
    this.spot.at(l.glow.x, l.glow.y); this.spot.scale = o; this.spot.alpha = o < 0.02 ? 0 : 0.95
  }
  /** From now on window `i` lights the foam; the ones won before only keep a thin beam. */
  watch(i: number): void { this.lit = i; this.light() }
  /** Slide one lid. The star of light on the foam grows and shrinks with it. */
  slide(i: number, to: number, d = 0.35): Promise<void> {
    return this.g.tween(this.open, { [i]: to } as Partial<number[]>, { d, ease: 'back', onUpdate: () => this.light() })
  }
  /** Somebody tapped a window: it rings and the lid jumps. */
  nudge(i: number): void { void this.windows[i].wobble(16); void this.lids[i].hop(8, 0.25); const w = layoutOf(this.g).windows[i]; this.g.fx.ring(w.x, w.y, 62, P.light, 0.5) }
  /** Steam rolls across the screen; `swap` runs while nothing can be seen. Resolves as soon as it starts to clear. */
  async steam(swap: () => void): Promise<void> {
    const { g } = this, v = g.view, r = 150, cols = Math.ceil(v.w / 150) + 3, rows = Math.ceil(v.h / 170) + 1
    let art = ''
    for (let c = 0; c < cols; c++) for (let n = 0; n < rows; n++) art += at({ x: c * 150 + (n % 2) * 70, y: v.y + n * 170 }, puffArt(r, (c + n) % 3))
    const s = g.add(art, { layer: 'front', inert: true, x: v.x - cols * 150 - 160 })
    g.sfx('whoosh', { pitch: 0.7 })
    await s.to({ x: v.x - 140 }, { d: 0.42, ease: 'out' })
    swap()
    await g.wait(0.1)
    void s.to({ x: v.x + v.w + 160 }, { d: 0.42, ease: 'in' }).then(() => s.remove())
  }
}
/** The marble between the trapdoors. */
export const plankArt = (l: Layout): string => {
  const y = l.plank, ends = [l.plankFrom, ...l.doors.flatMap(x => [x - HALF_DOOR, x + HALF_DOOR]), 1700]
  let s = ''
  for (let i = 0; i < ends.length; i += 2) s += cut.rect(ends[i], y, ends[i + 1] - ends[i], 26, 5, P.white, { sh: 5 }) + `<rect x="${ends[i]}" y="${y + 19}" width="${ends[i + 1] - ends[i]}" height="7" rx="3" fill="${P.marble3}"/>`
  return s
}
