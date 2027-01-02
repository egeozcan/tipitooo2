import { C, cut, darken, el, type Game, type Pt, type Sprite } from '../../kit'
import { nutMarkup, type Kind } from './nut-art'
import { P } from './palette'
import { WAITING, type Mood } from './rules'
import { tokenArt } from './tray'

const line = (d: string, c: string, w: number) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`

// ------------------------------------------------------------------------------------------ kernels

type KernelMood = 'nap' | 'awake' | 'joy'
/** A green pistachio kernel: dot eyes, two feet, 46 wide and 62 high, standing on y = 0. */
export function kernelArt(mood: KernelMood, tint = P.kernel as string): string {
  const eyes = mood === 'nap' ? `${line('M-13 -36Q-8 -31 -3 -36M5 -36Q10 -31 15 -36', C.ink, 3.6)}` : mood === 'awake' ? `<circle cx="-8" cy="-36" r="4.600" fill="${C.ink}"/><circle cx="10" cy="-36" r="4.600" fill="${C.ink}"/><circle cx="-6.500" cy="-37.700" r="1.600" fill="#fff"/><circle cx="11.500" cy="-37.700" r="1.600" fill="#fff"/>`
    : line('M-13 -33Q-8 -42 -3 -33M5 -33Q10 -42 15 -33', C.ink, 3.8)
  const mouth = mood === 'joy' ? `<path d="M-6 -27Q1 -25 8 -27Q7 -16 1 -16Q-5 -16 -6 -27Z" fill="${P.wine}"/>` : mood === 'awake' ? line('M-3 -25Q1 -21 5 -25', C.ink, 3.2) : ''
  return `<g class="feet">${line('M-9 -8V0H-15M9 -8V0H15', P.kernelDark, 6)}</g><path d="M2 -64C20 -62 24 -40 22 -24C20 -10 12 -4 0 -4C-14 -4 -23 -14 -22 -30C-21 -48 -14 -64 2 -64Z" fill="${C.ink}" opacity=".15" transform="translate(1 4)"/><path d="M2 -64C20 -62 24 -40 22 -24C20 -10 12 -4 0 -4C-14 -4 -23 -14 -22 -30C-21 -48 -14 -64 2 -64Z" fill="${tint}"/><path d="M2 -64C12 -63 17 -57 20 -49C8 -50 -6 -54 -14 -50C-10 -58 -5 -64 2 -64Z" fill="${P.kernelSkin}" opacity=".75"/><ellipse cx="-15" cy="-27" rx="4.500" ry="3" fill="${C.pink}" opacity=".8"/><ellipse cx="17" cy="-27" rx="4.500" ry="3" fill="${C.pink}" opacity=".8"/>${eyes}${mouth}`
}

/** Sits on 0,0. */
export const nightcapArt = (band = '#fff'): string => `${cut.path('M-34 4C-30 -26 -8 -42 18 -40C40 -38 52 -20 50 2C40 -8 32 -12 26 -12C32 -6 34 0 34 4Z', C.ocean, { sh: 4 })}<path d="M-14 -24l6 9M6 -30l4 10" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/><rect x="-40" y="-2" width="80" height="14" rx="7" fill="${band}"/><circle cx="50" cy="6" r="9" fill="${band}"/>`

// ------------------------------------------------------------------------------------------ jars

export type Catch = 'laugh' | 'snore'
/** A glass jar with two kernels inside. It catches the laughter of a round and keeps it for the finale. */
export class Jar {
  readonly sprite: Sprite
  private lid: Sprite
  private inside: Sprite
  private beans: Sprite[]
  full: Catch | null = null
  empty = false
  /** Rattles by itself, in the finale. */
  restless = false

  constructor(readonly g: Game, readonly index: number) {
    this.sprite = g.add('')
    const s = this.sprite
    g.add(`<ellipse cx="0" cy="56" rx="50" ry="6" fill="${C.ink}" opacity=".15"/><path d="M-36 -34H36Q50 -26 50 -10V40Q50 56 34 56H-34Q-50 56 -50 40V-10Q-50 -26 -36 -34Z" fill="#cfe7ea"/><path d="M-32 -30H32Q44 -23 44 -8V38Q44 50 32 50H-32Q-44 50 -44 38V-8Q-44 -23 -32 -30Z" fill="#e9f5f1"/>`, { parent: s })
    this.inside = g.add('', { parent: s })
    this.beans = [-19, 20].map((x, i) => g.add(kernelArt('nap'), { parent: s, x, y: 50, scale: 0.88, rot: i ? 7 : -8 }))
    g.add(`<path d="M-38 -10V30" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".85"/><path d="M-27 -14V2" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/><path d="M36 -34H-36Q-50 -26 -50 -10V40Q-50 56 -34 56H34Q50 56 50 40V-10Q50 -26 36 -34Z" fill="#fff" opacity=".14"/>`, { parent: s, inert: true })
    this.lid = g.add(`<rect x="-44" y="-46" width="88" height="20" rx="8" fill="${C.ink}" opacity=".14" transform="translate(1 5)"/><rect x="-44" y="-46" width="88" height="20" rx="8" fill="${P.honeyDark}"/><rect x="-44" y="-46" width="88" height="11" rx="5.500" fill="${P.honey}"/><circle cx="0" cy="-52" r="9" fill="${P.honeyDark}"/><circle cx="0" cy="-54" r="8.500" fill="${P.honeyLight}"/>`, { parent: s })
    g.tick(() => {
      if (!this.full || this.empty) return
      const t = g.clock.now * 24 + index * 2, k = this.restless ? 2.4 : 0.7
      this.beans.forEach((b, i) => { b.y = 50 - Math.abs(Math.sin(t * 0.5 + i * 1.7)) * 5 * k })
      if (this.restless) { this.lid.rot = Math.sin(t) * 2.5; this.lid.y = -Math.abs(Math.sin(t * 0.7)) * 5 }
    })
  }
  /** Bedtime: the jar that waits for the snore wears a nightcap. */
  nightcap(on: boolean): void {
    this.cap?.remove(); this.cap = null
    if (!on) return
    this.cap = this.g.add(`<g transform="translate(0 -48)">${nightcapArt()}</g>`, { parent: this.sprite, inert: true })
    void this.cap.pop(1.5)
  }
  private cap: Sprite | null = null

  /** The lid jumps open, the laugh falls in, the lid claps shut. */
  async take(what: Catch): Promise<void> {
    const { g, lid } = this
    void lid.to({ y: -34, rot: -24 }, { d: 0.14 })
    await g.wait(0.16)
    this.full = what
    this.glow()
    for (const b of this.beans) { b.draw(kernelArt(what === 'laugh' ? 'joy' : 'nap')); void b.pop(1.25) }
    await lid.to({ y: 0, rot: 0 }, { d: 0.12, ease: 'in' })
    g.note('wood', 'G4', { vol: 0.9 }); g.sfx('kavanoz', { vol: 0.5, pitch: 0.8 })
    void this.sprite.squash(0.16)
  }
  private glow(): void {
    this.inside.draw(this.full ? `<path d="M-32 -30H32Q44 -23 44 -8V38Q44 50 32 50H-32Q-44 50 -44 38V-8Q-44 -23 -32 -30Z" fill="${this.full === 'laugh' ? '#ffe28a' : '#b9d6ee'}"/>${[[-26, -14, -14], [2, -20, 10], [28, -12, 20]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})">${tokenArt(this.full === 'laugh' ? 'laugh' : 'yawn', 11)}</g>`).join('')}` : '')
  }
  /** The ones inside have something to say. */
  rattle(): void {
    void this.sprite.wobble(9)
    this.beans.forEach((b, i) => {
      if (this.empty) return
      b.draw(kernelArt(this.full === 'laugh' ? 'joy' : 'awake')); void b.hop(14, 0.25 + i * 0.06)
    })
    if (this.full === 'laugh') this.g.sfx('kavanoz', { vol: 0.5, pitch: 1 + this.index * 0.08 })
    else if (this.full) this.g.sfx('horla', { vol: 0.5, pitch: 1.5 })
    else { this.g.sfx('squeak', { pitch: 0.9 + this.index * 0.12, vol: 0.7 }); this.g.after(1.1, () => { if (!this.full && !this.empty) this.beans.forEach(b => b.draw(kernelArt('nap'))) }) }
  }
  /** Finale: the lid flies off. Returns where the kernels were, in stage units. */
  burst(): Pt[] {
    const { g, lid } = this, from = this.beans.map(b => b.center()), side = this.index % 2 ? 1 : -1
    this.empty = true; this.restless = false
    this.beans.forEach(b => { b.visible = false })
    this.inside.draw('')
    void lid.to({ x: side * 120, rot: side * 540 }, { d: 0.9, ease: 'linear' })
    void lid.to({ y: -170 }, { d: 0.4 }).then(() => lid.to({ y: 60, alpha: 0 }, { d: 0.5, ease: 'in' }))
    void this.sprite.squash(0.3)
    g.sfx('pop', { pitch: 0.7 }); g.sfx('ding', { pitch: 0.9 + this.index * 0.12 })
    return from
  }
}

// ------------------------------------------------------------------------------------------ Leblebi's cone

/** Lines of print: the cone is folded from yesterday's newspaper, as nut sellers do. */
const PRINT = line('M-44 -24L-26 30M-34 -26L-18 42M-24 -28L-15 -2M-11 10L-6 54M2 12L2 58M14 10L9 54M26 -28L17 -4M36 -26L20 40M45 -24L27 30', '#b9b7c4', 4)
/** A twisted paper cone in which Leblebi waits for his moment. */
export const coneShut = (): string => `<ellipse cy="64" rx="48" ry="10" fill="${C.ink}" opacity=".18"/>
  ${cut.path('M-58 -22C-62 2 -44 52 -14 64C-6 68 6 68 14 64C44 52 62 2 58 -22C50 -46 22 -48 14 -56H-14C-22 -48 -50 -46 -58 -22Z', P.paper)}${PRINT}
  <path d="M58 -22C62 2 44 52 14 64C10 66 4 67 0 67C22 40 34 2 30 -44C42 -40 54 -34 58 -22Z" fill="${P.night}" opacity=".14"/>
  <path d="M-33 -8C-26 -22 26 -24 34 -8C28 8 -26 10 -33 -8Z" fill="#5b3a25"/>${line('M-22 -4Q-14 -16 -6 -4M6 -4Q14 -16 22 -4', P.leblebi, 6)}
  <g class="twist">${cut.path('M-15 -54C-10 -64 -34 -80 -38 -96C-22 -92 -12 -102 -2 -100C8 -106 20 -92 36 -98C32 -80 12 -64 16 -54C8 -48 -8 -48 -15 -54Z', P.paper, { sh: 4 })}${line('M-6 -58L-18 -84M4 -58L2 -88M8 -60L22 -84', '#b9b7c4', 3.5)}<path d="M-18 -55Q0 -46 19 -55" fill="none" stroke="${C.tomato}" stroke-width="8" stroke-linecap="round"/></g>`
/** The same paper, sprung open into a crown of points. */
export const coneOpen = (): string => `<ellipse cy="62" rx="76" ry="12" fill="${C.ink}" opacity=".16"/>${cut.path('M-70 20L-98 -8L-62 -4L-62 -46L-32 -18L-4 -58L20 -20L54 -50L58 -8L98 -14L70 22C66 52 34 66 0 66C-34 66 -66 52 -70 20Z', P.paper)}<path d="M-56 24L-62 -4L-32 4L-4 -24L22 2L58 -8L56 24C50 44 26 54 0 54C-26 54 -50 44 -56 24Z" fill="#d9d5c8"/>${line('M-60 36Q-40 56 0 59Q40 56 60 36', '#b9b7c4', 4)}${line('M-84 4L-72 12M84 0L74 10', '#b9b7c4', 4)}`

// ------------------------------------------------------------------------------------------ weight on a chain

/** Brass bracket on the wall, a chain and a kitchen weight. Hangs from the bracket, clear of Tipi's corner. */
export const bracketArt = (): string => `${cut.rect(-34, -14, 68, 16, 7, P.honeyDark, { sh: 4 })}<path d="M-9 0A9 9 0 1 0 9 0" fill="none" stroke="${P.brassDark}" stroke-width="7"/>`
export const weightArt = (): string => `${cut.path('M-10 -34A17 17 0 1 1 10 -34L14 -24H-14Z', P.brassDark, { sh: 4 })}<circle cx="0" cy="-48" r="8" fill="${P.wall}"/>
  ${cut.path('M-27 -28H27Q34 -28 35 -20L46 34Q47 46 35 46H-35Q-47 46 -46 34L-35 -20Q-34 -28 -27 -28Z', P.brass)}<path d="M35 -20L46 34Q47 46 35 46H4Q26 14 22 -28H27Q34 -28 35 -20Z" fill="${P.brassDark}" opacity=".6"/><path d="M-26 -14L-33 24" stroke="${P.brassLight}" stroke-width="8" stroke-linecap="round"/>
  <circle cx="0" cy="12" r="15" fill="none" stroke="${P.brassDark}" stroke-width="4"/>`
/** Links between two heights, hanging at x = 0. */
export function chain(host: SVGElement, y0: number, y1: number): void {
  host.replaceChildren()
  const n = Math.max(1, Math.round((y1 - y0) / 15)), d = (y1 - y0) / n
  for (let i = 0; i < n; i++) el('ellipse', { cx: 0, cy: +(y0 + d * (i + 0.5)).toFixed(1), rx: i % 2 ? 2.6 : 5.4, ry: +(d * 0.66).toFixed(1), fill: 'none', stroke: i % 2 ? P.brassDark : P.brass, 'stroke-width': 3.6 }, host)
}

// ------------------------------------------------------------------------------------------ last visit's tray

export interface Seated { kind: Kind; look: number; seat: number }
const MINI: [number, number][] = [[-25, -62], [-25, -5], [-25, 52], [25, -34], [25, 23], [25, 78]]
/** The tray of the last visit, leaning on the wall: 118 × 210 and upright. */
export const miniTray = (nuts: Seated[], moods: Mood[]): string => `<rect x="-58" y="-102" width="118" height="214" rx="26" fill="${C.ink}" opacity=".18" transform="translate(4 8)"/><rect x="-60" y="-104" width="120" height="216" rx="26" fill="${P.honeyDark}"/><rect x="-60" y="-106" width="120" height="212" rx="26" fill="${P.honey}"/><rect x="-50" y="-96" width="100" height="194" rx="19" fill="${P.felt}"/>
  ${MINI.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="26" fill="${P.feltDark}"/>`).join('')}
  ${nuts.map((n, i) => (n.seat === WAITING ? '' : `<g transform="translate(${MINI[n.seat].join(' ')}) scale(.33)">${nutMarkup(n.kind, MINI_POSE[moods[i]], n.look)}</g>`)).join('')}`
const MINI_POSE = {
  shut: { browL: -0.5, browR: -0.5 }, laugh: { open: 1, eyes: 'joy' as const, browL: 0.5, browR: 0.5 }, sleep: { lidL: 1, lidR: 1, bubble: 1 }, sad: { smile: -1, browL: 1, browR: 1 }, calm: { smile: 0.8, lidL: 0.3, lidR: 0.3 },
}

// ------------------------------------------------------------------------------------------ Dede's scales

/** Brass dish on which Dede sits, with its foot. Top edge at y = 0, 260 wide. */
export const throneArt = (foot: number): string => `${cut.path(`M-13 20H13L18 ${foot - 12}H-18Z`, P.brassDark, { sh: 4 })}${cut.path(`M-78 ${foot}C-74 ${foot - 22} -40 ${foot - 26} 0 ${foot - 26}C40 ${foot - 26} 74 ${foot - 22} 78 ${foot}Z`, P.brass, { sh: 5 })}
  ${cut.path('M-112 -6H112C106 22 60 34 0 34C-60 34 -106 22 -112 -6Z', P.brass, { sh: 5 })}<path d="M112 -6C106 22 60 34 0 34C40 24 72 12 80 -6Z" fill="${P.brassDark}" opacity=".55"/><rect x="-118" y="-12" width="236" height="12" rx="6" fill="${P.brassLight}"/>`
/** A pan, its rim at y = 0, 200 wide. */
export const panArt = (): string => `${cut.path('M-98 0H98C92 42 50 58 0 58C-50 58 -92 42 -98 0Z', P.brass, { sh: 6 })}<path d="M98 0C92 42 50 58 0 58C40 46 66 26 72 0Z" fill="${P.brassDark}" opacity=".55"/><path d="M-80 16C-72 32 -54 42 -36 46" fill="none" stroke="${P.brassLight}" stroke-width="7" stroke-linecap="round"/><rect x="-104" y="-7" width="208" height="13" rx="6.500" fill="${P.brassLight}"/>`

/** The napkin with which the leader of a halay waves. */
export const napkinArt = (): string => `${cut.path('M-4 0C-26 -10 -44 -34 -36 -58C-20 -50 -6 -62 8 -56C26 -58 36 -44 44 -30C30 -24 16 -6 -4 0Z', P.white, { sh: 3 })}<path d="M-30 -48C-18 -42 -6 -52 8 -46C20 -48 28 -40 34 -30M-26 -38C-14 -32 -4 -42 8 -36C16 -36 20 -32 24 -26" fill="none" stroke="${C.tomato}" stroke-width="4.500" stroke-linecap="round"/><path d="M-4 0C-26 -10 -44 -34 -36 -58C-28 -40 -16 -16 -4 0Z" fill="${darken(P.white, 0.1)}"/>`
