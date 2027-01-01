import { C, cut, darken, face, lighten, type Game, type Sprite } from '../../kit'
import { P } from './palette'
import { headArt, type PersonId } from './people'

// The dolmuş drives to the right; it is 330 long and stands on y = 95.

const B = P.bus, BD = P.busDark
const WINDOWS: readonly [number, number, number][] = [[-142, -72, 60], [-74, -72, 60], [66, -72, 58]]
const windowClip = (i: number) => `sakalda-ne-var-window-${i}`
export const busDefs = WINDOWS.map(([x, y, w], i) => `<clipPath id="${windowClip(i)}"><rect x="${x}" y="${y}" width="${w}" height="62" rx="13"/></clipPath>`).join('')

const wheel = (x: number) => `<g transform="translate(${x} 68)"><path d="M-36 0A36 36 0 0 1 36 0Z" fill="${darken(B, 0.45)}"/>${cut.circle(0, 2, 27, C.ink, { sh: 3 })}<circle cy="2" r="14" fill="${P.chrome}"/><circle cy="2" r="6" fill="${C.tomato}"/></g>`
const top = 'M-164 2C-166 -60 -160 -96 -132 -98H98C124 -96 142 -46 148 2Z', low = 'M-164 0H148C162 4 166 20 166 40V64Q166 76 154 76H-154Q-166 76 -166 64Z'
const back = `<path d="${top}${low}" fill="${C.ink}" opacity=".16" transform="translate(3 8)"/>${WINDOWS.map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="62" rx="13" fill="#3C5A78"/>`).join('')}<rect x="-8" y="-76" width="66" height="146" rx="12" fill="#33304F"/><path d="M-8 52H58V70H-8Z" fill="${P.chromeDark}"/>`
/** The body with holes where the windows and the door are. */
const body = () => {
  const hole = (x: number, y: number, w: number, h: number, r: number) => `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`
  const windows = WINDOWS.map(([x, y, w]) => hole(x, y, w, 62, 13)).join('') + 'M-8 2V-64Q-8 -76 4 -76H46Q58 -76 58 -64V2Z', step = 'M-8 0H58V58Q58 70 46 70H4Q-8 70 -8 58Z'
  return `<path d="${top}${windows}" fill="${P.busRoof}" fill-rule="evenodd"/><path d="${low}${step}" fill="${B}" fill-rule="evenodd"/>
    <path d="M-166 44H-8V54H-166ZM58 44H166V54H58Z" fill="${C.snow}"/><path d="M-166 56H-8V76H-154Q-166 76 -166 64ZM58 56H166V64Q166 76 154 76H58Z" fill="${BD}"/><path d="M-128 -88H84" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
    <g transform="translate(-86 22)">${[0, 72, 144, 216, 288].map(a => `<ellipse cy="-9" rx="6.5" ry="9" fill="${C.snow}" transform="rotate(${a})"/>`).join('')}<circle r="5.5" fill="${C.marigold}"/></g>`
}
const front = `${cut.rect(140, 58, 38, 17, 8, P.chrome, { sh: 3 })}${cut.rect(-180, 58, 38, 17, 8, P.chrome, { sh: 3 })}${wheel(-98)}${wheel(104)}
  ${cut.circle(152, 24, 20, P.chrome, { sh: 3 })}<circle cx="153" cy="24" r="14" fill="#FFF3B8"/><path d="M172 6L250 -22V78L172 42Z" fill="#FFF0A8" opacity=".5"/>`
const roof = `${cut.rect(-132, -106, 120, 9, 4, P.chromeDark, { sh: 0 })}${cut.rect(-122, -142, 58, 38, 7, C.coral, { sh: 3 })}<path d="M-106 -142v38M-80 -142v38" stroke="${darken(C.coral, 0.25)}" stroke-width="6"/>${cut.rect(-58, -130, 40, 26, 9, C.grass, { sh: 3 })}`
/** A tuft of beard that has come along, like a wig. */
const wig = [-44, -28, -12, 4, 20, 36, 50].map((x, i) => cut.path(`M${x - 11} 8C${x - 16} ${-22 - (i % 3) * 9} ${x + (i - 3) * 5} ${-34 - (i % 2) * 12} ${x + (i - 3) * 11} ${-38 - (i % 3) * 8}C${x + 8 + (i - 3) * 5} -22 ${x + 15} -6 ${x + 11} 12Z`, [P.beard, P.combed, P.fluffy][i % 3], { sh: 2 })).join('')
const door = `${cut.rect(-8, -76, 66, 146, 12, B, { sh: 4 })}<path d="M-8 44H58V54H-8Z" fill="${C.snow}"/><path d="M-8 56H58V58Q58 70 46 70H4Q-8 70 -8 58Z" fill="${BD}"/><rect x="2" y="-66" width="46" height="62" rx="11" fill="#A9DCEC"/><path d="M10 -24L32 -58" stroke="#DFF5FB" stroke-width="8" stroke-linecap="round"/><rect x="38" y="6" width="12" height="25" rx="6" fill="${P.chrome}"/>`

const driver = `${cut.ellipse(0, 0, 40, 38, '#E9B48E', { sh: 0 })}<path d="M-42 -10C-44 -50 44 -50 42 -10L60 -4Q50 6 30 -2Q0 -14 -42 -10Z" fill="${C.ocean}"/>${face('happy', 0.95, { look: [1, 0] })}<path d="M-24 14C-12 4 -4 10 0 12C4 10 12 4 24 14C14 22 4 20 0 17C-4 20 -14 22 -24 14Z" fill="${C.cocoa}"/>`
/** There is always a hen on the dolmuş. */
const hen = `${cut.path('M-30 40C-40 0 -28 -36 0 -36S40 0 30 40Z', C.snow, { sh: 0 })}<path d="M-14 -34C-20 -52 -6 -54 -4 -44C-2 -58 12 -56 10 -42C22 -50 24 -36 14 -32Z" fill="${C.tomato}"/>${face('wow', 0.7, { cheeks: false })}<path d="M-10 0L0 12L10 0Q0 -6 -10 0Z" fill="${C.marigold}"/><path d="M-4 12Q-10 24 0 24T4 12Z" fill="${C.tomato}"/>`

/** The dolmuş with its driver, a hen and, behind the door, the customer who has been missing all day. */
export class Bus {
  readonly sprite: Sprite
  private heads: Sprite[]
  private chassis: Sprite; private door: Sprite
  constructor(private g: Game, who: PersonId) {
    g.defs(busDefs)
    this.sprite = g.add('')
    this.chassis = g.add('', { parent: this.sprite })
    g.add(back, { parent: this.chassis })
    const seat = (i: number, art: string, scale: number, y: number) => { const s = g.add(`<g clip-path="url(#${windowClip(i)})"><g class="head">${art}</g></g>`, { parent: this.chassis }); s.data = { x: WINDOWS[i][0] + WINDOWS[i][2] / 2, y, scale }; return s }
    this.heads = [seat(0, hen, 0.66, -32), seat(1, headArt(who, 'wow'), who === 'teyze' ? 0.7 : 0.55, who === 'melahat' ? -22 : -26), seat(2, driver, 0.62, -30)]
    this.lurch(0)
    g.add(body() + roof, { parent: this.chassis })
    this.door = g.add(door, { parent: this.chassis })
    g.add(front, { parent: this.chassis })
    g.add(wig, { parent: this.chassis, x: 62, y: -98 })
    this.sprite.setHit([-182, -130, 364, 230])
    this.sprite.touchable = false
  }
  /** Heads move against the movement of the bus. */
  lurch(dx: number): void {
    for (const s of this.heads) { const d = s.data as { x: number; y: number; scale: number }; s.$('.head')?.setAttribute('transform', `translate(${d.x + dx} ${d.y + Math.abs(dx) * 0.14}) rotate(${dx * 0.9}) scale(${d.scale})`) }
  }
  /** Everybody nods forward and falls back. */
  brake(): void {
    const v = { x: 0 }
    void this.g.tween(v, { x: 20 }, { d: 0.16, onUpdate: () => this.lurch(v.x) }).then(() => this.g.tween(v, { x: 0 }, { d: 0.9, ease: 'elastic', onUpdate: () => this.lurch(v.x) }))
    void this.chassis.to({ rot: 3.5, x: 8 }, { d: 0.14 }).then(() => this.chassis.to({ rot: 0, x: 0 }, { d: 0.8, ease: 'elastic' }))
  }
  rattle(): void { void this.chassis.squash(0.04) }
  knock(): void { void this.door.wobble(3); void this.chassis.squash(0.05) }
  open(): void { void this.door.to({ x: -62 }, { d: 0.24, ease: 'back' }); this.g.sfx('swish'); (this.heads[1]).visible = false }
  shut(): void { void this.door.to({ x: 0 }, { d: 0.18 }); this.g.sfx('knock') }
}

/** Its face from the front, pushing through the hair: about 250 wide, standing on y = 0. */
export const bumperArt = (): string => {
  const lamp = (x: number) => `${cut.circle(x, -52, 34, P.chrome, { sh: 4 })}<circle cx="${x}" cy="-52" r="25" fill="#FFF3B8"/><circle cx="${x - 7}" cy="-60" r="8" fill="#fff"/>`
  return `${cut.path('M-118 20V-60C-116 -96 -60 -108 0 -108S116 -96 118 -60V20Z', B, { sh: 6 })}<path d="M-70 -92Q0 -104 70 -92" stroke="${lighten(B, 0.45)}" stroke-width="8" fill="none" stroke-linecap="round"/>
    <rect x="-34" y="-74" width="68" height="36" rx="10" fill="${BD}"/><path d="M-26 -64H26M-26 -56H26M-26 -48H26" stroke="${P.chrome}" stroke-width="4" stroke-linecap="round"/>${lamp(-74)}${lamp(74)}${cut.rect(-132, -24, 264, 26, 13, P.chrome, { sh: 4 })}<rect x="-118" y="-18" width="200" height="6" rx="3" fill="#fff"/>`
}
/** A tiny one for the speech bubble. */
export const toyBus = (): string => `<g transform="scale(.3)">${back}<g transform="translate(95 -30) scale(.62)">${driver}</g><g transform="translate(-112 -34) scale(.56)">${hen}</g>${body()}${door}${front}</g>`
