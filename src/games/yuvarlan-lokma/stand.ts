import { C, cut, darken, face, type Game, heart, lighten, type Mood, type Pt, Sprite, star } from '../../kit'
import type { Guest } from './guest'
import { edges } from './layout'
import { P } from './palette'
import type { Part } from './parts'

const dot = (x: number, y: number, r: number, fill: string, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`
const line = (d: string, color: string, w: number, more = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const RAD = Math.PI / 180

// ------------------------------------------------------------------ art, in plate units (the plate is 740 wide)

const RX = 370
function plateArt(ry: number, golden: boolean, foot: number): string {
  const base = golden ? '#ffe7a3' : '#fffdf8', rim = golden ? P.gold : P.mint, dark = golden ? P.gold3 : P.mint2, low = ry + 34
  const scallops = range(19).map(i => { const a = (i / 18) * Math.PI, x = -Math.cos(a) * (RX + 2), y = Math.sin(a) * ry + 20; return dot(+x.toFixed(1), +y.toFixed(1), 27, i % 2 ? rim : base) }).join('')
  const end = low + foot, edge = end - 22
  return cut.path(`M-54 ${low - 20}C-44 ${edge - 24} -74 ${edge - 14} -130 ${edge}Q-132 ${end} 0 ${end}Q132 ${end} 130 ${edge}C74 ${edge - 14} 44 ${edge - 24} 54 ${low - 20}Z`, rim, { sh: 8 }) +
    `<path d="M-130 ${edge}Q0 ${edge + 16} 130 ${edge}Q132 ${end} 0 ${end}Q-132 ${end} -130 ${edge}Z" fill="${dark}"/>` +
    `<g transform="translate(0 6)">${scallops}</g><ellipse cy="14" rx="${RX + 14}" ry="${ry + 12}" fill="${dark}"/><ellipse rx="${RX + 14}" ry="${ry + 12}" fill="${base}"/><ellipse rx="${RX - 16}" ry="${ry - 5}" fill="none" stroke="${rim}" stroke-width="6"/>`
}
/** The cake in the middle; taller (`tiers` 2) where there is room above it. */
function cakeArt(tiers: number, golden: boolean): string {
  const icing = golden ? P.gold2 : '#fffdf8', soft = golden ? P.gold : '#ffd3dd', under = golden ? P.gold3 : '#f6b3c3'
  const tier = (y: number, w: number, h: number) => {
    const n = 7, step = (w * 2) / n
    let drip = `M${-w} ${y - h}`
    for (let i = 0; i < n; i++) { const len = [26, 44, 30, 50, 28, 42, 24][i], x = -w + i * step; drip += `V${y - h + len - step / 2}A${step / 2} ${step / 2} 0 0 0 ${x + step} ${y - h + len - step / 2}` }
    return `<path d="M${-w} ${y - h}V${y}A${w} ${w * 0.22} 0 0 0 ${w} ${y}V${y - h}Z" fill="${under}"/>` + `<path d="M${w * 0.55} ${y - h}V${y + w * 0.18}A${w} ${w * 0.22} 0 0 0 ${w} ${y}V${y - h}Z" fill="${darken(under, 0.1)}" opacity=".6"/>` +
      `<path d="${drip}V${y - h}Z" fill="${icing}"/><ellipse cy="${y - h}" rx="${w}" ry="${w * 0.22}" fill="${icing}"/><ellipse cy="${y - h}" rx="${w * 0.84}" ry="${w * 0.17}" fill="${soft}" opacity=".55"/>` +
      range(7).map(i => { const a = (i / 6) * Math.PI; return dot(+(-Math.cos(a) * w * 0.97).toFixed(1), +(y + Math.sin(a) * w * 0.22 - 2).toFixed(1), 13, icing) }).join('')
  }
  return tiers > 1 ? tier(0, 146, 84) + tier(-88, 116, 80) : tier(0, 140, 92)
}
const CAKE_TOP = (tiers: number) => (tiers > 1 ? -164 : -90)

/** Open at the front, so that her face looks out. */
const veilArt = (): string => `<path d="M-46 2C-62 30 -66 72 -58 104C-46 96 -40 102 -30 94C-38 74 -42 46 -34 24C-24 2 24 2 34 24C42 46 38 74 30 94C40 102 46 96 58 104C66 72 62 30 46 2C30 -24 -30 -24 -46 2Z" fill="#fff" opacity=".94"/>` +
  line('M-50 84L-38 80M50 84L38 80', '#dfe6fb', 4) + [-32, -11, 11, 32].map((x, i) => cut.circle(x, -6 - (i === 1 || i === 2 ? 9 : 0), 12, i % 2 ? '#ff9fb9' : P.gold2, { sh: 2 })).join('')
const topHatArt = (): string => cut.path('M-34 0C-30 -24 -38 -52 -36 -66Q0 -78 36 -66C38 -52 30 -24 34 0Z', P.liquorice, { sh: 4 }) + `<path d="M-34 -4C-32 -12 -32 -18 -33 -24Q0 -16 33 -24C32 -18 32 -12 34 -4Z" fill="${P.cherry}"/>` + cut.ellipse(0, 0, 56, 11, P.liquorice, { sh: 4 }) + line('M-24 -58C-22 -50 -22 -44 -23 -36', P.liquorice2, 6)
const figureFace = (mood: Mood) => face(mood, 1.05, { gap: 17 })
const brideArt = (): string => cut.path('M-26 -98C-40 -60 -62 -30 -66 -6Q-44 8 -22 -2Q0 10 22 -2Q44 8 66 -6C62 -30 40 -60 26 -98Z', '#fffdf8', { sh: 5 }) + line('M-52 -30Q-28 -16 0 -26Q28 -16 52 -30', '#ffd3dd', 7) + `<path d="${heart(9)}" transform="translate(0 -72)" fill="${C.rose}"/>` +
  cut.circle(0, -172, 17, '#a9603a', { sh: 3 }) + cut.circle(0, -124, 42, '#ffe3cf', { sh: 4 }) +
  `<path d="M-50 -104C-54 -184 54 -184 50 -104C48 -96 38 -98 38 -108C40 -130 24 -140 8 -148C-6 -136 -40 -134 -38 -108C-38 -98 -48 -96 -50 -104Z" fill="#a9603a"/><path d="M-36 -142C-30 -158 -14 -164 0 -164" fill="none" stroke="#c98054" stroke-width="5" stroke-linecap="round"/>` + `<g class="f" transform="translate(2 -120)"></g>`
const groomArt = (): string => cut.path('M-30 -98C-40 -70 -44 -36 -40 -6H-4L0 -24L4 -6H40C44 -36 40 -70 30 -98Z', P.liquorice, { sh: 5 }) + `<path d="M-14 -98L0 -52L14 -98Z" fill="#fffdf8"/><path d="M-12 -86L0 -79L12 -86V-70L0 -77L-12 -70Z" fill="${P.cherry}"/>` + cut.ellipse(-20, -4, 20, 9, darken(P.liquorice, 0.4), { sh: 3 }) + cut.ellipse(20, -4, 20, 9, darken(P.liquorice, 0.4), { sh: 3 }) +
  cut.circle(0, -124, 42, '#f9d0ae', { sh: 4 }) + `<path d="M-42 -126C-44 -172 44 -172 42 -126C40 -138 30 -146 18 -146C2 -140 -20 -138 -34 -142C-38 -138 -41 -132 -42 -126Z" fill="${P.chocolate}"/>` + `<g class="f" transform="translate(-2 -120)"></g>`
const sieveArt = (): string => line('M60 0H124', P.wood, 15) + line('M64 -4H120', '#9a6650', 4) + cut.path('M-64 -4C-62 52 -30 64 0 64C30 64 62 52 64 -4Z', lighten(P.gold2, 0.2), { sh: 5 }) +
  line('M-44 6L-20 58M-22 2L6 62M2 2L32 56M26 2L50 40M44 6L20 58M22 2L-6 62M-2 2L-32 56M-26 2L-50 40', P.gold, 4) + cut.ellipse(0, -4, 70, 16, P.gold, { sh: 3 }) + `<ellipse cy="-4" rx="57" ry="9.500" fill="${P.gold3}"/><ellipse cy="-5" rx="52" ry="8" fill="#fff3c0"/>`

/** Where the hat of a figure goes when it copies a guest: place and turn, in the figure's own units (looking right). */
const COPY: Record<Part, [number, number, number]> = { head: [0, -160, 0], face: [36, -112, 80], popo: [-46, -40, -74], feet: [0, 4, 180] }

/** One half of the sugar couple. */
class Figure {
  readonly sprite: Sprite
  readonly hat: Sprite
  constructor(g: Game, parent: Sprite, readonly bride: boolean) {
    this.sprite = g.add(bride ? brideArt() : groomArt(), { parent, inert: true })
    this.hat = new Sprite(g.clock, this.sprite.art, bride ? veilArt() : topHatArt(), { inert: true })
    this.wear('head'); this.mood('smile')
  }
  get side(): number { return this.bride ? -1 : 1 }
  /** They look at each other, so the bride's nose points to the right and the groom's to the left. */
  spot(part: Part): { x: number; y: number; rot: number } { const [x, y, r] = COPY[part], s = -this.side; return { x: x * s, y: part === 'head' && this.bride ? y + 6 : y, rot: r * s } }
  wear(part: Part): void { const s = this.spot(part); this.hat.at(s.x, s.y); this.hat.rot = s.rot; this.hat.scale = 1 }
  /** The gag of the hat, as the couple understand it: the part goes up and the hat is lifted from it. */
  async copy(part: Part): Promise<void> {
    const s = -this.side, { sprite, hat } = this, home = { x: this.side * 52, y: 0 }, at = this.spot(part)
    const out = { head: [0, -1], face: [s, 0], popo: [-s, 0], feet: [0, 1] }[part]
    const [turn, x, y] = { head: [s * 14, home.x, 0], face: [s * -10, home.x, 0], popo: [s * 58, home.x + this.side * 34, -12], feet: [s * 180, home.x + this.side * 20, -166] }[part]
    sprite.toFront()
    await sprite.to({ rot: turn, x, y }, { d: 0.3, ease: 'back' })
    await hat.to({ x: at.x + out[0] * 40, y: at.y + out[1] * 40 }, { d: 0.2, ease: 'back' })
    await hat.to({ x: at.x, y: at.y }, { d: 0.2, delay: 0.25, ease: 'in' })
    await sprite.to({ rot: 0, ...home }, { d: 0.3, ease: 'back' })
  }
  mood(m: Mood): void { const f = this.sprite.$('.f'); if (f && f.getAttribute('data-m') !== m) { f.setAttribute('data-m', m); f.innerHTML = figureFace(m) } }
}

// ------------------------------------------------------------------

/** Depth of the plate, tiers of the cake, height of the foot, size of the guests, and how far from the middle they stand. */
interface StandLook { ry: number; tiers: number; foot: number; guests: number; seat: number }
const MARKS = 14

/**
 * The cake stand on the window sill: the sugar couple on top, their golden sieve, and the guests who are ready.
 * At the end the very same stand grows until it fills the stage.
 */
export class Stand {
  /** Everything, in plate units: the middle of the plate is 0,0. */
  readonly group: Sprite
  readonly couple: Figure[]
  readonly sieve: Sprite
  readonly guests: Guest[] = []
  golden = false
  /** Turn of the plate in degrees; the guest at 0° stands in front. */
  turn = 0
  private plate: Sprite
  private cake: Sprite
  private top: Sprite
  private look: StandLook = { ry: 80, tiers: 1, foot: 44, guests: 1, seat: 266 }
  private sieveUp = false

  constructor(private g: Game) {
    this.group = g.add('')
    this.plate = g.add('', { parent: this.group })
    this.cake = g.add('', { parent: this.group, inert: true })
    this.top = g.add('', { parent: this.cake, inert: true })
    this.sieve = g.add(sieveArt(), { parent: this.top, inert: true, alpha: 0, y: -150, scale: 1.25 })
    this.couple = [new Figure(g, this.top, true), new Figure(g, this.top, false)]
    this.couple.forEach((f, i) => f.sprite.at(i ? 52 : -52, 0).idle('breathe', 1, 2.1 + i * 0.4))
    this.group.setHit([-400, -380, 800, 560])
    this.draw()
  }
  reshape(look: StandLook): void { if (JSON.stringify(look) !== JSON.stringify(this.look)) { this.look = look; this.draw() } }
  gild(): void { this.golden = true; this.draw() }
  private draw(): void {
    this.plate.draw(plateArt(this.look.ry, this.golden, this.look.foot) + `<g>${Array.from({ length: MARKS }, (_, i) => `<path class="mark" d="${i % 2 ? heart(13) : star(13)}" fill="${this.golden ? P.gold : i % 2 ? '#ff9fb9' : P.mint2}"/>`).join('')}</g>`)
    // The cake art goes in front of its own children otherwise.
    this.cake.$('.cake')?.remove()
    this.cake.art.insertAdjacentHTML('afterbegin', `<g class="cake">${cakeArt(this.look.tiers, this.golden)}</g>`)
    this.top.y = CAKE_TOP(this.look.tiers)
  }

  /** Place of guest `i` of three, in plate units. `depth`: -1 behind the cake … 1 in front. */
  seat(i: number): { x: number; y: number; depth: number; k: number } {
    const a = (this.turn + i * 120) * RAD, depth = Math.cos(a)
    return { x: Math.sin(a) * this.look.seat, y: depth * (this.look.ry - 12), depth, k: (0.78 + depth * 0.12) * this.look.guests }
  }
  /** A guest has landed on the plate and belongs to it from now on. */
  welcome(s: Guest): void { s.lean = 0; s.sprite.moveTo(this.group); this.guests.push(s); this.orderKey = '' }
  /** Plate units → stage. */
  toStage(p: Pt): Pt { return { x: this.group.x + p.x * this.group.scale, y: this.group.y + p.y * this.group.scale } }

  /** Everybody on the plate at their place, the back ones behind the cake. */
  render(dt: number): void {
    this.plate.art.querySelectorAll('.mark').forEach((n, i) => {
      const a = (this.turn + (i * 360) / MARKS) * RAD
      n.setAttribute('transform', `translate(${(Math.sin(a) * (RX - 32)).toFixed(1)} ${(Math.cos(a) * (this.look.ry - 14)).toFixed(1)}) scale(1 .5)`)
    })
    const { left, right } = edges(this.g), inPlate = (x: number) => (x - this.group.x) / this.group.scale
    for (const [i, s] of this.guests.entries()) {
      const p = this.seat(i)
      s.x = p.x; s.ground = p.y; s.k = p.k
      s.keepIn(inPlate(left), inPlate(right), dt)
      s.render(dt)
    }
    const order = [...this.guests.entries()].sort((a, b) => this.seat(a[0]).depth - this.seat(b[0]).depth), key = order.map(([i]) => i + (this.seat(i).depth < 0 ? 'b' : 'f')).join()
    if (key !== this.orderKey) {
      this.orderKey = key
      const back = order.filter(([i]) => this.seat(i).depth < 0), front = order.filter(([i]) => this.seat(i).depth >= 0)
      for (const [, s] of back) s.sprite.toFront()
      this.cake.toFront()
      for (const [, s] of front) s.sprite.toFront()
    }
  }
  private orderKey = ''

  /** The sieve goes up when one roll could still do it all. */
  showSieve(on: boolean): void {
    if (on === this.sieveUp) return
    this.sieveUp = on
    void this.sieve.to({ y: on ? -250 : -150, alpha: on ? 1 : 0 }, { d: on ? 0.5 : 0.35, ease: on ? 'back' : 'in' })
    for (const f of this.couple) f.mood(on ? 'happy' : 'smile')
    if (on) this.g.sfx('sparkle', { vol: 0.6 })
  }
  /** The couple grow while everybody should look at them. */
  spotlight(on: boolean): void { void this.top.to({ scale: on ? 1.34 : 1 }, { d: 0.4, ease: 'back' }) }
  get hasSieve(): boolean { return this.sieveUp }
  shakeSieve(): void { if (this.sieveUp) { void this.sieve.wobble(16); for (const f of this.couple) void f.sprite.squash(0.12) } }
  clap(): void {
    this.couple.forEach((f, i) => { f.mood('joy'); this.g.after(i * 0.08, () => { void f.sprite.hop(34, 0.36) }); this.g.after(1.3, () => f.mood(this.sieveUp ? 'happy' : 'smile')) })
  }
  sigh(): void { for (const f of this.couple) { f.mood('sad'); void f.sprite.squash(0.14); this.g.after(1.4, () => f.mood('smile')) } }
  tinkle(): void { this.g.sfx('ding', { pitch: this.g.rnd.pick([1, 1.19, 1.33]) }); void this.group.wobble(3); for (const f of this.couple) void f.sprite.squash(0.15) }
}
