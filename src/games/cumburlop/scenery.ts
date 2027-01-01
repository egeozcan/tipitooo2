import { C, cloud, cut, darken, lighten, mix, smooth, type Game, type Sprite } from '../../kit'
import { P } from './palette'
import type { World } from './world'

const hut = (x: number, h: number, c: string) => {
  const w = h * 0.62
  return `<g transform="translate(${x} 0)">${cut.rect(-w / 2, -h * 0.68, w, h * 0.7, 3, P.cream, { sh: 4 })}${[-0.36, 0, 0.36].map(k => `<rect x="${w * k - w * 0.09}" y="${-h * 0.68}" width="${w * 0.18}" height="${h * 0.68}" fill="${c}"/>`).join('')}
    <rect x="${-w * 0.19}" y="${-h * 0.46}" width="${w * 0.38}" height="${h * 0.46}" rx="4" fill="${darken(c, 0.18)}"/><circle cx="${w * 0.1}" cy="${-h * 0.22}" r="3" fill="${P.cream}"/>${cut.poly([[-w * 0.66, -h * 0.64], [0, -h], [w * 0.66, -h * 0.64]], c, 8, { sh: 4 })}</g>`
}
const shade = (x: number, h: number, a: string, b: string) => `<g transform="translate(${x} 0)"><path d="M0 0V${-h}" stroke="${darken(P.sand, 0.15)}" stroke-width="6" stroke-linecap="round"/><path d="M${-h * 0.62} ${-h * 0.72}Q0 ${-h * 1.35} ${h * 0.62} ${-h * 0.72}Q${h * 0.42} ${-h * 0.82} ${h * 0.21} ${-h * 0.72}Q0 ${-h * 0.82} ${-h * 0.21} ${-h * 0.72}Q${-h * 0.42} ${-h * 0.82} ${-h * 0.62} ${-h * 0.72}Z" fill="${a}"/><path d="M${-h * 0.21} ${-h * 0.72}Q${-h * 0.14} ${-h * 0.98} 0 ${-h * 1.03}Q${h * 0.14} ${-h * 0.98} ${h * 0.21} ${-h * 0.72}Q0 ${-h * 0.82} ${-h * 0.21} ${-h * 0.72}Z" fill="${b}"/></g>`
const boat = (x: number, y: number, k: number) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-30 0H30L20 13H-20Z" fill="${P.coral}"/><path d="M-2 -4V-50L-26 -4Z" fill="${C.snow}"/><path d="M3 -4V-42L22 -4Z" fill="${P.sun}"/></g>`
const palm = (x: number, h: number, flip = 1) => `<g transform="translate(${x} 0) scale(${flip} 1)"><path d="M-7 0Q-2 ${-h * 0.5} 14 ${-h}L22 ${-h}Q10 ${-h * 0.5} 9 0Z" fill="${mix('#B98252', P.sand, 0.35)}"/>${[-160, -125, -75, -30, 5].map((a, i) => `<path transform="translate(17 ${-h}) rotate(${a})" d="M0 0C26 -22 62 -22 88 4C60 -4 30 4 0 7Z" fill="${i % 2 ? '#6CC79B' : '#54B88A'}"/>`).join('')}</g>`

const gull = (x: number, y: number, k: number, rot: number) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${k})"><path d="M0 4C-14 -14 -34 -20 -58 -10C-40 -8 -24 0 -12 12Q0 20 14 11C26 -2 42 -8 60 -12C36 -20 14 -14 0 4Z" fill="${C.snow}"/><path d="M-58 -10Q-50 -14 -43 -15L-38 -8ZM60 -12Q52 -15 45 -16L42 -8Z" fill="#8FA6BC"/><path d="M8 8L24 9L11 14Z" fill="${P.sun}"/></g>`

/** Sky, sea, a strip of beach. Paler than everything that can be touched; moves slower than the tower when the camera falls. */
export class Scenery {
  /** 0 = noon, 1 = evening. */
  dusk = 0
  private readonly far: Sprite; private readonly clouds: Sprite; private readonly night: Sprite; private readonly veil: Sprite
  private readonly wind = { gust: 0 }
  constructor(private g: Game, private world: World, veilLayer: Sprite) {
    g.defs(`<linearGradient id="cumburlop-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A9E6EE"/><stop offset=".7" stop-color="#E4F9F3"/></linearGradient><linearGradient id="cumburlop-dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4B3F8F"/><stop offset=".45" stop-color="#E2719A"/><stop offset=".75" stop-color="#FFC27A"/></linearGradient>`)
    g.background(({ view: v }) => {
      const [x, y] = g.pos([646, 150], [120, 262])
      return `<rect x="${v.x}" y="${v.y}" width="${v.w}" height="${v.h}" fill="url(#cumburlop-sky)"/><g transform="translate(${x} ${y})"><circle r="104" fill="#fff" opacity=".22"/><circle r="78" fill="#FFF3BE" opacity=".6"/><circle r="52" fill="#FFE27A"/></g>`
    })
    this.night = g.add('', { layer: 'back', inert: true, alpha: 0 })
    this.clouds = g.add('', { layer: 'back', inert: true })
    this.far = g.add('', { layer: 'back', inert: true })
    this.veil = g.add('', { parent: veilLayer, inert: true, alpha: 0 })
    g.onLayout(() => this.draw())
  }
  private draw(): void {
    const { view: v } = this.g, l = v.x - 60, r = v.x + v.w + 60, W = this.g.W, mid = W / 2
    this.night.draw(`<rect x="${v.x}" y="${v.y}" width="${v.w}" height="${v.h}" fill="url(#cumburlop-dusk)"/>${Array.from({ length: 16 }, (_, i) => `<circle cx="${v.x + ((i * 0.618) % 1) * v.w}" cy="${v.y + ((i * 0.377) % 1) * v.h * 0.4}" r="${2 + (i % 3)}" fill="#fff" opacity=".85"/>`).join('')}${this.lights()}`)
    this.veil.draw(`<rect x="${v.x}" y="${v.y}" width="${v.w}" height="${v.h}" fill="#5A3FA0"/>`)
    const puffs = this.g.pos([[250, 150, 170], [840, 330, 150], [1160, 120, 210], [-110, 260, 200], [520, -160, 220], [60, -330, 170], [900, -420, 200]], [[560, 250, 170], [60, 470, 150], [330, 60, 180], [630, 560, 130], [250, -200, 200], [600, -380, 170]])
    this.clouds.draw(puffs.map(([x, y, w]) => `<g transform="translate(${x} ${y})" opacity=".8">${cloud(w, C.snow, { sh: 0 })}</g>`).join('') + this.g.pos(gull(560, 108, 0.62, -8) + gull(-120, 140, 0.8, 6) + gull(1120, 300, 0.7, -5), gull(300, 210, 0.75, -6) + gull(410, 268, 0.5, 8) + gull(200, -40, 0.9, 5)))
    const waves = Array.from({ length: 14 }, (_, i) => { const x = l + ((i * 0.618) % 1) * (r - l), y = -82 + (i % 4) * 14; return `<path d="M${x} ${y}q9 -6 18 0t18 0" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/>` }).join('')
    const huts = this.g.portrait
      ? hut(40, 104, '#F7A99C') + hut(112, 118, '#FBD98A') + hut(186, 100, '#A6DDE0') + shade(688, 92, '#F4B3C8', P.cream)
      : hut(-214, 150, '#A6DDE0') + hut(-112, 168, '#FBD98A') + palm(-16, 190) + hut(1062, 158, '#F7A99C') + hut(1170, 176, '#A6DDE0') + palm(1262, 210, -1) + shade(238, 96, '#F4B3C8', P.cream)
    this.far.draw(`<path d="M${l} -96Q${l + (r - l) * 0.16} -150 ${l + (r - l) * 0.3} -112T${r} -126V-60H${l}Z" fill="#BFE8D2"/><rect x="${l}" y="-98" width="${r - l}" height="90" fill="#8ADCE4"/><rect x="${l}" y="-98" width="${r - l}" height="8" fill="#C8F1F0"/>${waves}${boat(mid + 20, -88, 0.8)}${boat(mid - 330, -92, 0.55)}
      <path d="M${l} -34Q${mid - 200} -46 ${mid} -34T${r} -36V4000H${l}Z" fill="${lighten(P.sand, 0.42)}"/>${huts}`)
  }
  /** The moon and a string of coloured bulbs, for closing time. */
  private lights(): string {
    const { g } = this, { view: v } = g, [mx, my] = g.pos([204, 268], [150, 250]), y = g.pos(300, 330), n = 13, colours = [P.sun, '#FF9E8F', P.cream, '#8FF0EA']
    const at = (i: number): [number, number] => { const u = i / (n - 1), k = (2 * u) % 1; return [v.x - 20 + u * (v.w + 40), y + 90 * 4 * k * (1 - k) * (u === 1 ? 0 : 1)] }
    const bulbs = Array.from({ length: n }, (_, i) => { const [x, by] = at(i), c = colours[i % 4]; return `<circle cx="${x}" cy="${by + 12}" r="30" fill="${c}" opacity=".2"/><circle cx="${x}" cy="${by + 12}" r="17" fill="${c}" opacity=".35"/><circle cx="${x}" cy="${by + 12}" r="9" fill="${c}"/>` }).join('')
    return `<circle cx="${mx}" cy="${my}" r="86" fill="#FFF1C9" opacity=".16"/><circle cx="${mx}" cy="${my}" r="56" fill="#FFF1C9"/><g fill="#EFD9A4"><circle cx="${mx - 20}" cy="${my - 16}" r="11"/><circle cx="${mx + 22}" cy="${my + 8}" r="15"/><circle cx="${mx - 12}" cy="${my + 26}" r="7"/></g>
      <path d="${smooth(Array.from({ length: n }, (_, i) => at(i)), false)}" fill="none" stroke="#2F2766" stroke-width="4"/>${bulbs}`
  }
  /** Somebody touched the sky: gulls and clouds are blown aside for a moment. */
  breeze(): void { void this.g.tween(this.wind, { gust: 1 }, { d: 0.25, ease: 'out' }).then(() => this.g.tween(this.wind, { gust: 0 }, { d: 1.2, ease: 'elastic' })) }
  tick(now: number): void {
    const w = this.world, rest = w.rest, deck = rest.y + rest.s * w.waterY * (200 / w.gap), here = w.cam.y + w.cam.s * w.waterY
    this.far.at(0, deck + (here - deck) * 0.55 - 6)
    this.clouds.at(Math.sin(now * 0.05) * 26 + this.wind.gust * 30, (here - deck) * 0.25)
    this.night.alpha = this.dusk; this.veil.alpha = this.dusk * 0.24
  }
}
