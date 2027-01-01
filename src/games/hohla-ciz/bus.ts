import { cut, darken, el, lighten, type Game, type Pt, type Sprite } from '../../kit'
import { Basket } from './basket'
import { GH, GW } from './glass'
import { manHat, NAMES, passenger, waveHand, type Name, type Pose } from './passengers'
import { INK, P } from './palette'

/** Where everything is, for the current orientation. `k` = size of a glass unit on the stage. */
export interface Lay {
  portrait: boolean
  glass: { x: number; y: number; k: number }
  seats: Pt[]; seat: number; hit: number
  bell: Pt; bellR: number; hook: Pt; pegs: Pt[]
  /** Where a basket finds room. */
  basket: Pt | null
}
const LANDSCAPE: Lay = {
  portrait: false, glass: { x: 140, y: 14, k: 1 }, seats: [215, 380, 545, 715].map(x => ({ x, y: 646 })), seat: 1, hit: 64,
  bell: { x: 930, y: 215 }, bellR: 65, hook: { x: 930, y: 600 }, pegs: [200, 325, 450].map(y => ({ x: 70, y })), basket: null,
}
const PORTRAIT: Lay = {
  portrait: true, glass: { x: 30, y: 150, k: 640 / GW }, seats: [110, 270, 430, 590].map(x => ({ x, y: 745 })), seat: 1.1, hit: 75,
  bell: { x: 350, y: 912 }, bellR: 72, hook: { x: 590, y: 912 }, pegs: [225, 350, 475].map(x => ({ x, y: 78 })), basket: { x: 130, y: 934 },
}

// ------------------------------------------------------------------------------------ art
const fogged = (x: number, y: number, w: number, h: number): string =>
  cut.rect(x - 20, y - 20, w + 40, h + 40, 62, lighten(P.wall, 0.45), { sh: 8 }) + `<rect x="${x - 7}" y="${y - 7}" width="${w + 14}" height="${h + 14}" rx="52" fill="#46557A"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="46" fill="#7F96AC"/>` +
  `<ellipse cx="${x + w * 0.3}" cy="${y + h * 0.3}" rx="${w * 0.22}" ry="${h * 0.12}" fill="#A9BBCA" opacity=".45"/><ellipse cx="${x + w * 0.68}" cy="${y + h * 0.62}" rx="${w * 0.24}" ry="${h * 0.14}" fill="#A9BBCA" opacity=".4"/>` +
  [[0.2, 0.55, '#FFB35C'], [0.45, 0.4, '#8FE3E8'], [0.82, 0.3, '#FF8FB1'], [0.6, 0.8, '#FFE79A']].map(([a, b, c]) => `<circle cx="${x + w * (a as number)}" cy="${y + h * (b as number)}" r="38" fill="${c}" opacity=".3"/>`).join('')
const seatBack = (x: number, y: number, w: number, h: number): string =>
  cut.rect(x - w / 2, y, w, h, 40, P.seat, { sh: 7 }) + `<rect x="${x - w / 2 + 12}" y="${y + 12}" width="${w - 24}" height="${h - 24}" rx="30" fill="${lighten(P.seat, 0.1)}"/>` +
  [0.25, 0.5, 0.75].map(k => `<path d="M${x - w / 2 + w * k} ${y + 34}V${y + h - 24}" stroke="${darken(P.seat, 0.16)}" stroke-width="5" stroke-linecap="round"/>`).join('')
const pole = (x1: number, y1: number, x2: number, y2: number, w = 24): string =>
  cut.line([[x1, y1], [x2, y2]], P.pole, w, { sh: 5 }) + `<path d="M${x1 - (x1 === x2 ? w * 0.22 : 0)} ${y1 - (y1 === y2 ? w * 0.22 : 0)}L${x2 - (x1 === x2 ? w * 0.22 : 0)} ${y2 - (y1 === y2 ? w * 0.22 : 0)}" stroke="${lighten(P.pole, 0.5)}" stroke-width="${w * 0.2}" stroke-linecap="round"/>`

function interior(g: Game, l: Lay): string {
  const { x: vx, y: vy, w: vw, h: vh } = g.view, x0 = vx - 40, w = vw + 80, y1 = vy + vh + 40
  const { x, y, k } = l.glass, gw = GW * k, gh = GH * k, sill = y + gh
  let s = `<rect x="${x0}" y="${vy - 40}" width="${w}" height="${vh + 80}" fill="${P.wall}"/>`
  // Panel seams and rivets, a paler band along the ceiling.
  s += `<rect x="${x0}" y="${sill + 34}" width="${w}" height="${y1 - sill}" fill="${P.wallDark}"/>`
  if (l.portrait) {
    s += `<rect x="${x0}" y="${vy - 40}" width="${w}" height="${-vy + 40 + 8}" fill="${lighten(P.wall, 0.4)}"/><rect x="${x0}" y="4" width="${w}" height="8" fill="${P.wallDark}"/>`
    s += pole(130, 22, 570, 22, 13)
  } else {
    for (const side of [-1, 1]) s += fogged(side < 0 ? -640 : 1030, y, 610, gh)
    s += pole(70, vy - 40, 70, y1) + pole(930, vy - 40, 930, y1)
  }
  s += cut.rect(x - 24, y - 24, gw + 48, gh + 48, 68, lighten(P.wall, 0.45), { sh: 9 }) + `<rect x="${x - 9}" y="${y - 9}" width="${gw + 18}" height="${gh + 18}" rx="56" fill="#3B486E"/>`
  if (!l.portrait) for (const side of [-1, 1]) for (const i of [0, 1, 2]) s += seatBack(side < 0 ? 50 - i * 165 : 880 + i * 165, 612, 152, y1 - 612)
  const top = l.seats[0].y - 44 * l.seat
  for (const p of l.seats) s += seatBack(p.x, top, 154 * l.seat - 6, y1 - top)
  return s
}
/** The shopping of the people in the next row, standing on the lower edge of a tall screen. */
const shopping = (x: number, y: number, k: number): string => {
  const leek = (a: number, d: number) => `<g transform="translate(${d} -96) rotate(${a})">${cut.path('M-9 0L-11 -62Q-34 -92 -40 -128Q-16 -112 -5 -84Q-4 -118 8 -140Q16 -110 8 -82Q22 -106 42 -116Q36 -84 11 -60L9 0Z', '#5FAE5B', { sh: 4 })}<path d="M-9 0L-10 -44H10L9 0Z" fill="#EFF6DC"/></g>`
  const tote = leek(-13, -34) + leek(6, 2) + `<g transform="translate(44 -92) rotate(17)">${cut.rect(-17, -108, 34, 130, 17, '#DDA15E', { sh: 4 })}${[-86, -60, -34].map(b => `<path d="M-9 ${b + 7}L9 ${b - 7}" stroke="#F6D09A" stroke-width="7" stroke-linecap="round"/>`).join('')}</g>` +
    `<path d="M-46 -108C-46 -60 46 -60 46 -108" fill="none" stroke="#C7B184" stroke-width="10"/>` + cut.path('M-82 -112H82L92 30H-92Z', '#EDDDBB', { sh: 7 }) + '<path d="M-84 -84H84L86 -56H-86Z" fill="#DB7566"/><path d="M-87 -44H87L88 -34H-88Z" fill="#DB7566"/>'
  const oranges = ([[-38, -104], [34, -106], [0, -128], [-4, -98]] as const).map(([a, b]) => cut.circle(a, b, 31, '#EE9A45', { sh: 4 }) + `<ellipse cx="${a - 10}" cy="${b - 11}" rx="9" ry="6" fill="#F9C07C"/>`).join('') + '<path d="M0 -158Q14 -184 38 -176Q28 -154 0 -158Z" fill="#5FAE5B"/>' +
    cut.path('M-74 -92L-58 -84L-40 -94L-20 -84L0 -94L20 -84L40 -94L58 -84L74 -92L70 30H-70Z', '#C79F6E', { sh: 7 }) + '<path d="M-46 -66V30M46 -66V30" stroke="#AE8553" stroke-width="5" stroke-linecap="round"/>'
  return `<g transform="translate(${x + 430} ${y}) scale(${k})">${tote}</g><g transform="translate(${x} ${y}) scale(${k}) translate(0 26)">${oranges}</g>`
}
/** Below the passengers: the backs of the next row, a handrail, and the bell's own post. */
function foreground(g: Game, l: Lay): string {
  const { x: vx, y: vy, w: vw, h: vh } = g.view, y1 = vy + vh + 40
  if (!l.portrait) return Array.from({ length: 13 }, (_, i) => seatBack(500 + (i - 6) * 178, 762, 168, Math.max(60, y1 - 762))).join('')
  const y = 826
  return `<rect x="${vx - 40}" y="${y}" width="${vw + 80}" height="${y1 - y}" fill="${darken(P.seat, 0.3)}"/>` + [-420, -120, 140, 560, 820, 1120].map(x => seatBack(x, y + 10, 274, y1 - y)).join('') +
    pole(vx - 40, y + 4, vx + vw + 40, y + 4, 22) + pole(350, y + 4, 350, y1, 24) + (vy + vh > 1110 ? shopping(130, vy + vh, Math.min(1.25, (vy + vh - 1010) / 190)) : '')
}
const bellArt = (lit: boolean, down: boolean): string => {
  const cap = lit ? P.bell : '#B4584F', dy = down ? 3 : -7
  return (lit ? `<circle r="104" fill="#FFE79A" opacity=".35"/><circle r="86" fill="#FFE79A" opacity=".6"/>` : '') + cut.rect(-66, -66, 132, 132, 34, lit ? '#FFD564' : '#D8B071', { sh: 7 }) + `<circle r="54" fill="${darken(cap, 0.38)}"/>` +
    `<g transform="translate(0 ${dy})"><circle r="50" fill="${cap}"/><ellipse cx="-16" cy="-24" rx="19" ry="10" fill="#fff" opacity="${lit ? 0.5 : 0.22}" transform="rotate(-24 -16 -24)"/><g fill="${lit ? '#FFFDF7' : '#E9D3C6'}"><path d="M0 -26C16 -26 20 -12 20 0C20 10 24 14 27 18H-27C-24 14 -20 10 -20 0C-20 -12 -16 -26 0 -26Z"/><circle cy="25" r="6.500"/><circle cy="-28" r="5"/></g></g>`
}
const mittenArt = (worn: boolean): string => {
  const c = P.mitten, d = darken(c, 0.2)
  return (worn ? '' : `<path d="M0 -84Q-16 -70 0 -58Q16 -70 0 -84Z" fill="none" stroke="${d}" stroke-width="6"/>`) + cut.path('M-40 40C-50 8 -50 -20 -44 -34C-34 -62 30 -62 40 -32C44 -20 44 -8 43 0C58 -18 76 -12 74 6C72 24 52 34 40 44Z', c, { sh: 7 }) + cut.rect(-46, 34, 92, 30, 13, '#FFF3DC', { sh: 5 }) +
    [-30, -14, 2, 18, 32].map(x => `<path d="M${x} 40V58" stroke="#E2CFA8" stroke-width="5" stroke-linecap="round"/>`).join('') + `<path d="M0 14C-12 4 -24 -4 -24 -16C-24 -28 -8 -30 0 -18C8 -30 24 -28 24 -16C24 -4 12 4 0 14Z" fill="#FFF3DC"/>`
}
/** Where the mitten belongs while somebody wears it: its loop and a dotted outline, like the empty pegs on the pole. */
const mittenSpot = `<path d="M-40 40C-50 8 -50 -20 -44 -34C-34 -62 30 -62 40 -32C44 -20 44 -8 43 0C58 -18 76 -12 74 6C72 24 52 34 40 44V62H-40Z" fill="${P.mitten}" fill-opacity=".2" stroke="${P.mitten}" stroke-width="6" stroke-dasharray="1 13" stroke-linecap="round" stroke-linejoin="round"/><path d="M0 -84Q-16 -70 0 -58Q16 -70 0 -84Z" fill="none" stroke="${P.mitten}" stroke-width="6"/>`
const peg = `<g>${cut.rect(-7, -13, 14, 34, 4, '#C98A4B', { sh: 3 })}<rect x="-7" y="0" width="14" height="4" fill="#8A5236"/></g>`
const strap = (len: number): string => `<path d="M0 0V${len}" stroke="#8A5236" stroke-width="14"/>${cut.path(`M-34 ${len + 62}Q-40 ${len + 74} -26 ${len + 76}H26Q40 ${len + 74} 34 ${len + 62}L10 ${len}H-10Z`, P.pole, { sh: 4 })}<path d="M-16 ${len + 58}H16L4 ${len + 20}H-4Z" fill="${P.wall}"/>`
/** Size of the mitten on the hand, as wide as what it wipes. */
const WORN = 1.25
export const CARD_W = 112
const CARD_H = 90

// ------------------------------------------------------------------------------------ the bus
class Passenger {
  pose: Pose = 'calm'
  readonly s: Sprite
  busy = false
  constructor(private g: Game, readonly name: Name, layer: Sprite) { this.s = g.add(passenger(name), { parent: layer, inert: true }).idle('breathe', 1.1, 2.6) }
  show(pose: Pose): void { if (pose !== this.pose) { this.pose = pose; this.s.draw(passenger(this.name, pose)); this.onDraw() } }
  onDraw: () => void = () => {}
  /** The mouth, on the stage. */
  get mouth(): Pt { return { x: this.s.x, y: this.s.y + 16 } }
  bounce(): void { void this.s.squash(0.16) }
}

/** Everything on this side of the glass. */
export class Bus {
  lay: Lay = LANDSCAPE
  readonly crew: Record<Name, Passenger>
  readonly bell: Sprite
  /** Behind the passengers, for what is stuck to the glass. */
  readonly onPane: Sprite
  readonly mitten: Sprite
  private mittenSpot: Sprite
  /** Where the mitten waits while it is worn and no finger is on the glass, in glass units. */
  private rest: Pt = { x: GW / 2, y: GH / 2 }
  readonly basket: Basket
  private front: Sprite
  private hat: Sprite
  private smallHat = false
  private hand: Sprite
  /** Counts what the one hand has been asked to do; whoever finds it changed leaves it alone. */
  private handTurn = 0
  private straps: Sprite[]
  private pegs: Sprite[]
  private cards: Sprite[]
  /** Newest picture of each peg, as data URLs. */
  pictures: (string | null)[] = [null, null, null]
  private nextPeg = 0
  private grown = -1
  private bellLit = false
  bellDown = false
  mittenAt: 'away' | 'hook' | 'offered' | 'worn' = 'away'

  constructor(readonly g: Game) {
    const lipLayer = g.add('', { inert: true })
    this.onPane = g.add('', { inert: true })
    const people = g.add('', { inert: true })
    this.crew = Object.fromEntries(NAMES.map(n => [n, new Passenger(g, n, people)])) as Record<Name, Passenger>
    this.hat = g.add(manHat(), { parent: this.crew.man.s, inert: true })
    this.crew.man.onDraw = () => { this.crew.man.s.art.appendChild(this.hat.el); this.sitHat() }
    this.hand = g.add(waveHand(P.lilac), { parent: people, inert: true, scale: 0 })
    this.front = g.add('', { inert: true })
    this.basket = new Basket(g)
    this.straps = [0, 1, 2, 3].map(() => g.add('', { inert: true }).idle('sway', 0.5, 3.1))
    this.cards = [0, 1, 2].map(() => g.add('', { inert: true }))
    this.pegs = [0, 1, 2].map(() => g.add(peg, { inert: true }))
    this.bell = g.add(bellArt(false, false), { inert: true })
    this.mittenSpot = g.add(mittenSpot, { inert: true, alpha: 0 })
    this.mitten = g.add(mittenArt(false), { inert: true, alpha: 0 })
    g.onLayout(() => this.layout(lipLayer))
    this.sitHat()
  }
  private sitHat(): void { const asleep = this.crew.man.pose === 'calm'; this.hat.stop(); this.hat.at(asleep ? 7 : 0, this.smallHat ? -50 : -42); this.hat.rot = asleep ? 9 : 0 }

  private layout(lip: Sprite): void {
    const { g } = this, l = this.lay = g.portrait ? PORTRAIT : LANDSCAPE, { x, y, k } = l.glass
    g.background(() => interior(g, l))
    // The rubber lip lies on the pane, and lets it look sunk in.
    lip.draw(`<rect x="${x - 2}" y="${y - 2}" width="${GW * k + 4}" height="${GH * k + 4}" rx="${50 * k}" fill="none" stroke="#3B486E" stroke-width="9"/><path d="M${x + 46 * k} ${y + 7}H${x + GW * k - 46 * k}" stroke="${INK}" stroke-width="7" opacity=".28" stroke-linecap="round"/>`)
    NAMES.forEach((n, i) => { const s = this.crew[n].s; s.stop(); s.at(l.seats[i].x, l.seats[i].y); s.scale = l.seat })
    this.hand.stop(); this.hand.scale = 0
    this.front.draw(foreground(g, l))
    this.bell.at(l.bell.x, l.bell.y); this.bell.scale = l.bellR / 65
    this.placeMitten()
    this.basket.place(l.basket)
    const tall = g.view.y < -100, wide = g.view.x < -225
    // Well away from the home button, the beads and Tipi; lying down there is only room for one on each side.
    this.straps.forEach((s, i) => {
      s.visible = l.portrait ? tall : wide && i < 2
      s.draw(strap(l.portrait ? 44 : 92))
      s.at(l.portrait ? [180, 272, 428, 520][i] : [-62, 1062][i % 2], l.portrait ? g.view.y - 6 : g.view.y - 20)
    })
    this.cards.forEach((c, i) => { c.stop(); c.scale = 1; this.hang(i) })
    this.grown = -1
  }
  /** Glass units → stage. */
  toStage(p: Pt): Pt { const { x, y, k } = this.lay.glass; return { x: x + p.x * k, y: y + p.y * k } }
  toGlass(p: Pt): Pt { const { x, y, k } = this.lay.glass; return { x: (p.x - x) / k, y: (p.y - y) / k } }

  // ------------------------------------------------------------------ bell and mitten
  drawBell(lit: boolean): void {
    if (lit === this.bellLit) return
    this.bellLit = lit
    this.bell.draw(bellArt(lit, this.bellDown))
    if (lit) { this.bell.idle('pulse', 0.35, 2.6); void this.bell.pop(1.1) } else this.bell.calm()
  }
  pressBell(down: boolean): void { this.bellDown = down; this.bell.draw(bellArt(this.bellLit, down)) }
  get offerSpot(): Pt { const p = this.lay.seats[3]; return this.lay.portrait ? { x: p.x - 82, y: p.y - 44 } : { x: p.x + 128, y: p.y - 30 } }
  private placeMitten(): void {
    const worn = this.mittenAt === 'worn', { hook: h } = this.lay, at = worn ? this.toStage(this.rest) : this.mittenAt === 'offered' ? this.offerSpot : h
    this.mittenSpot.stop(); this.mittenSpot.at(h.x, h.y); this.mittenSpot.scale = this.lay.portrait ? 1.1 : 1; this.mittenSpot.alpha = worn ? 1 : 0
    if (worn) { this.mitten.stop(); this.mitten.at(at.x, at.y); this.mitten.scale = WORN * this.lay.glass.k; return }
    this.mitten.stop(); this.mitten.at(at.x, at.y); this.mitten.rot = 0; this.mitten.scale = this.lay.portrait ? 1.1 : 1
    if (this.mittenAt === 'offered') this.holdOut()
  }
  /** Her hand under the mitten, whatever it has been doing. */
  private holdOut(): void { const p = this.offerSpot; this.handTurn++; this.hand.stop(); this.hand.at(p.x, p.y + 46); this.hand.rot = 0; this.hand.scale = 1 }
  /** Take it! */
  shakeOffer(): void { this.holdOut(); void this.hand.hop(16); void this.mitten.hop(16); void this.mitten.wobble(18); this.crew.granny.show('joy') }
  /** Anneanne holds the mitten out for a while before she hangs it up. */
  offerMitten(): void {
    if (this.mittenAt !== 'away') return
    this.mittenAt = 'offered'
    const p = this.offerSpot, a = this.crew.granny
    this.handTurn++; this.hand.stop(); this.hand.at(p.x, p.y + 78); this.hand.scale = 0.5; this.hand.rot = 0
    void this.hand.to({ scale: 1, y: p.y + 46 }, { d: 0.35, ease: 'back' })
    this.mitten.stop(); this.mitten.at(a.s.x, a.s.y + 40); this.mitten.alpha = 1; this.mitten.scale = 0.3
    void this.mitten.to({ x: p.x, y: p.y, scale: 1 }, { d: 0.45, ease: 'back' })
    this.mitten.idle('sway', 1.6, 1.1)
    a.show('joy')
  }
  private lowerHand(): void { this.handTurn++; void this.hand.to({ scale: 0 }, { d: 0.25, ease: 'in' }); this.crew.granny.show('calm') }
  hangMitten(): void {
    if (this.mittenAt === 'offered') this.lowerHand()
    this.mittenAt = 'hook'
    const { hook: h } = this.lay
    void this.mittenSpot.to({ alpha: 0 }, { d: 0.2, delay: 0.25 })
    this.mitten.draw(mittenArt(false)).idle('sway', 0.7, 2.7)
    this.mitten.alpha = 1
    void this.mitten.to({ x: h.x, y: h.y, rot: 0, scale: this.lay.portrait ? 1.1 : 1 }, { d: 0.45, ease: 'back' })
  }
  wearMitten(): void {
    if (this.mittenAt === 'offered') this.lowerHand()
    this.mittenAt = 'worn'
    this.mitten.stop(); this.mitten.calm(); this.mitten.draw(mittenArt(true))
    void this.mitten.to({ scale: WORN * this.lay.glass.k, alpha: 1 }, { d: 0.18 })
    void this.mitten.pop(1.15)
    void this.mittenSpot.to({ alpha: 1 }, { d: 0.2 })
  }
  /** No finger on it: it waits on the pane, whole, and never on somebody's face below it. */
  restMitten(stage: Pt, d = 0.25): void {
    const q = this.toGlass(stage)
    this.rest = { x: Math.max(70, Math.min(GW - 95, q.x)), y: Math.max(85, Math.min(GH - 100, q.y)) }
    void this.mitten.to(this.toStage(this.rest), { d, ease: d > 0.3 ? 'back' : 'out' })
  }
  /** Whether the worn mitten lies under this point of the stage. */
  onMitten(p: Pt): boolean { return this.mittenAt === 'worn' && Math.hypot(p.x - this.mitten.x - 6, p.y - this.mitten.y) < 74 * this.lay.glass.k }
  /** Anneanne waves: at a drawing, or at glass that is still empty. */
  async wave(): Promise<void> {
    const p = this.crew.granny, mine = ++this.handTurn
    this.hand.stop(); this.hand.at(p.s.x + 62, p.s.y - 4); this.hand.scale = 0; this.hand.rot = 20
    void this.hand.to({ scale: 0.95 }, { d: 0.2, ease: 'back' })
    for (const r of [-8, 24, -8, 20]) { await this.hand.to({ rot: r }, { d: 0.17, ease: 'inOut' }); if (mine !== this.handTurn) return }
    void this.hand.to({ scale: 0 }, { d: 0.2, ease: 'in' })
  }

  // ------------------------------------------------------------------ passengers
  /** One big breath. `onBlow` comes when the air leaves the mouth. */
  async breath(who: Name, o: { rise?: number; quick?: boolean; onBlow?: (mouth: Pt) => void } = {}): Promise<void> {
    const p = this.crew[who], { s } = p, home = this.lay.seats[NAMES.indexOf(who)], k = this.lay.seat
    p.busy = true
    p.show('puff')
    const up = o.quick ? 0.2 : 0.3
    void s.to({ y: home.y - (o.rise ?? 60), scale: k * 1.2 }, { d: up, ease: 'back' })
    await this.g.wait(up + 0.06)
    p.show('blow')
    void s.squash(-0.12)
    o.onBlow?.({ x: s.x, y: s.y + 12 })
    this.g.burst(s.x, s.y - 74 * k, { n: 8, colors: ['#FFFFFF', P.breath], shape: 'dot', power: 260, gravity: -160, angle: -90, spread: 130, life: 0.5, size: 20 })
    await s.to({ y: home.y - (o.rise ?? 60) * 0.7, scale: k * 1.05 }, { d: 0.42 })
    p.show('calm')
    const now = this.lay.seats[NAMES.indexOf(who)]
    await s.to({ x: now.x, y: now.y, scale: this.lay.seat }, { d: 0.32, ease: 'back' })
    p.busy = false
  }
  /** The girl shows what she could do. */
  puffUp(on: boolean): void {
    const p = this.crew.girl
    if (p.busy) return
    p.show(on ? 'puff' : 'calm')
    if (on) { p.s.idle('pulse', 1.3, 0.9); void p.s.hop(16) } else p.s.idle('breathe', 1.1, 2.6)
  }
  /** The sleeper's hat jumps with every snore; the third time he is woken he tips it. */
  hatUp(): void { void this.hat.hop(26, 0.7) }
  async tipHat(): Promise<void> {
    const p = this.crew.man
    p.busy = true; p.show('wake')
    this.smallHat = true; this.hat.draw(manHat(true)); this.sitHat()
    const big = this.g.add(manHat(), { parent: p.s, inert: true, x: 0, y: -42 })
    await big.to({ x: 46, y: -84, rot: 26 }, { d: 0.35, ease: 'back' })
    await this.g.wait(0.9)
    await big.to({ x: 0, y: -46, rot: 0 }, { d: 0.25, ease: 'in' })
    big.remove(); this.smallHat = false; this.hat.draw(manHat())
    p.show('calm'); void p.s.squash(0.12)
    p.busy = false
  }
  everybody(pose: Pose): void { if (pose === 'wow') void this.basket.peek('wow'); for (const n of NAMES) if (!this.crew[n].busy) this.crew[n].show(pose) }
  /** The bus brakes or pulls away: people and straps lean. */
  sway(dir: number): void {
    for (const s of this.straps) void s.wobble(18 * dir)
    NAMES.forEach((n, i) => { const s = this.crew[n].s; this.g.after(i * 0.03, () => void s.wobble(6 * dir)) })
    if (this.mittenAt === 'hook') void this.mitten.wobble(14 * dir)
    this.cards.forEach(c => void c.wobble(7 * dir))
    this.basket.swing(7 * dir)
  }
  knock(): void { for (const s of this.straps) void s.wobble(16) }

  // ------------------------------------------------------------------ pictures on the pole
  private fill(s: Sprite, url: string): void {
    s.draw(cut.rect(-CARD_W / 2, -CARD_H / 2, CARD_W, CARD_H, 5, '#FFFDF7', { sh: 5 }) + '<g class="pic"></g>')
    const pic = s.$('.pic')!
    el('image', { href: url, x: -CARD_W / 2 + 6, y: -CARD_H / 2 + 6, width: CARD_W - 12, height: CARD_H - 12, preserveAspectRatio: 'xMidYMid slice' }, pic)
  }
  private hang(i: number): void {
    const url = this.pictures[i], c = this.cards[i], at = this.lay.pegs[i]
    c.at(at.x, at.y); c.rot = [-5, 4, -3][i]
    if (url) this.fill(c, url); else c.draw(`<rect x="-38" y="-26" width="76" height="60" rx="8" fill="none" stroke="${darken(P.wallDark, 0.12)}" stroke-width="5" stroke-dasharray="2 12" stroke-linecap="round"/>`)
    this.pegs[i].at(at.x, at.y - CARD_H / 2)
  }
  /** Put pictures of earlier rides on the pole. */
  load(urls: string[]): void { urls.slice(-3).forEach((u, i) => { this.pictures[i] = u; this.hang(i) }); this.nextPeg = Math.min(urls.length, 3) % 3 }
  /** A new picture flies from the glass to the next peg. */
  async pin(url: string, from: Pt, size: number): Promise<void> {
    const i = this.nextPeg, fly = this.g.add('', { layer: 'front', inert: true, x: from.x, y: from.y, scale: size, rot: 3 })
    this.nextPeg = (i + 1) % 3
    this.fill(fly, url)
    this.g.sfx('deklansor')
    await fly.to({ scale: size * 1.06 }, { d: 0.12 })
    const to = this.lay.pegs[i]
    await fly.to({ x: to.x, y: to.y, scale: 1, rot: [-5, 4, -3][i] }, { d: 0.5, ease: 'inOut' })
    this.pictures[i] = url; this.hang(i)
    fly.remove(); this.g.sfx('snap'); void this.cards[i].pop(1.2); void this.pegs[i].pop(1.3)
  }
  /** Look at a picture closely, or put it back. */
  zoom(i: number): void {
    if (this.grown === i || i < 0) { this.shrink(); return }
    this.shrink()
    if (!this.pictures[i]) { this.g.sfx('click', { pitch: 1.2 }); void this.pegs[i].wobble(20); return }
    this.grown = i
    const c = this.cards[i], at = this.lay.pegs[i]
    c.toFront()
    void c.to({ scale: 2.2, rot: 0, x: this.lay.portrait ? Math.max(140, Math.min(560, at.x)) : at.x + 72, y: this.lay.portrait ? at.y + 74 : at.y }, { d: 0.3, ease: 'back' })
    this.g.sfx('whoosh', { pitch: 1.3, vol: 0.6 })
    this.g.after(2, () => { if (this.grown === i) this.shrink() })
  }
  shrink(): void {
    const i = this.grown
    if (i < 0) return
    this.grown = -1
    const at = this.lay.pegs[i]
    void this.cards[i].to({ scale: 1, x: at.x, y: at.y, rot: [-5, 4, -3][i] }, { d: 0.22 })
    this.pegs[i].toFront()
  }
  get zoomed(): boolean { return this.grown >= 0 }
}
