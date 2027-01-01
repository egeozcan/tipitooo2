import { cut, darken, lighten, type Game, type Pt, type Sprite } from '../../kit'
import { HOLLOW, layout, TOUCHING } from './layout'
import { P } from './palette'

type Token = 'laugh' | 'yawn'
const halfMoon = (r: number) => `<path d="M${-r} ${-r * 0.35}Q0 ${r * 0.15} ${r} ${-r * 0.35}Q${r * 0.95} ${r * 0.85} 0 ${r * 0.85}Q${-r * 0.95} ${r * 0.85} ${-r} ${-r * 0.35}Z" fill="#2b2657" opacity=".16" transform="translate(1 4)"/><path d="M${-r} ${-r * 0.35}Q0 ${r * 0.15} ${r} ${-r * 0.35}Q${r * 0.95} ${r * 0.85} 0 ${r * 0.85}Q${-r * 0.95} ${r * 0.85} ${-r} ${-r * 0.35}Z" fill="${P.moon}"/><path d="M${-r * 0.66} ${r * 0.16}Q${-r * 0.4} ${r * 0.56} 0 ${r * 0.58}" fill="none" stroke="#fff3c4" stroke-width="${r * 0.17}" stroke-linecap="round"/>`
const sleepBubble = (r: number) => `<circle r="${r}" fill="${P.yawn}" opacity=".85"/><path d="M${-r * 0.55} ${-r * 0.1}Q${-r * 0.45} ${-r * 0.55} 0 ${-r * 0.6}" fill="none" stroke="#fff" stroke-width="${r * 0.24}" stroke-linecap="round"/>`
export const tokenArt = (t: Token, r = 20): string => (t === 'laugh' ? halfMoon(r) : sleepBubble(r * 0.86))

/** The wooden tray with six hollows. Channels join the hollows that touch. Seated nuts live inside it, so they hop along. */
export class Tray {
  readonly sprite: Sprite
  /** Seated nuts hang in here, in tray units (0,0 = its middle). */
  readonly seats: Sprite
  /** Above the nuts: the scarf between two, flying moods, the shade. */
  private over: Sprite
  private wood: Sprite
  private underside: Sprite
  private shade: Sprite
  /** Touch areas of the hollows, below the nuts. */
  readonly wells: Sprite[] = []
  private lights: Sprite[] = []
  private leftovers: Sprite[] = []
  private shown: string[] = Array(6).fill('')
  flipping = false
  /** Has ducked behind the counter for good. */
  gone = false

  constructor(private g: Game) {
    this.sprite = g.add('')
    this.wood = g.add('', { parent: this.sprite, hitRect: [-365, -195, 730, 390] })
    for (let i = 0; i < 6; i++) {
      this.lights.push(g.add(`<circle r="${HOLLOW - 5}" fill="${P.lit}"/><circle r="${HOLLOW - 20}" fill="${lighten(P.lit, 0.45)}"/>`, { parent: this.sprite, inert: true, alpha: 0 }))
      this.leftovers.push(g.add('', { parent: this.sprite, inert: true }))
      this.wells.push(g.add('', { parent: this.sprite, hit: HOLLOW - 8 }))
    }
    this.seats = g.add('', { parent: this.sprite })
    this.over = g.add('', { parent: this.sprite, inert: true })
    this.shade = g.add('', { parent: this.sprite, inert: true, alpha: 0 })
    this.underside = g.add('', { parent: this.sprite, inert: true })
    this.underside.visible = false
    g.onLayout(() => this.draw())
  }
  get rim(): Sprite { return this.wood }

  /** Stage point → tray point. */
  local(p: Pt): Pt { const t = layout(this.g).tray; return { x: p.x - t.x, y: p.y - t.y } }
  hollow(i: number): Pt { return this.local(layout(this.g).hollows[i]) }

  private draw(): void {
    const { tray: t, hollows } = layout(this.g), w = t.w, h = t.h
    this.sprite.at(t.x, this.gone ? this.g.H + 620 : t.y)
    const at = hollows.map((_, i) => this.hollow(i)), board = (c: string, in_: number, r: number) => `<rect x="${-w / 2 + in_}" y="${-h / 2 + in_}" width="${w - 2 * in_}" height="${h - 2 * in_}" rx="${r}" fill="${c}"/>`
    const joins = (c: string, width: number, dy = 0) => TOUCHING.flatMap((list, a) => list.filter(b => b > a).map(b => `<path d="M${at[a].x} ${at[a].y + dy}L${at[b].x} ${at[b].y + dy}" stroke="${c}" stroke-width="${width}"/>`)).join('')
    const discs = (r: number, c: string, dy = 0) => at.map(p => `<circle cx="${p.x}" cy="${p.y + dy}" r="${r}" fill="${c}"/>`).join('')
    const grain = Array.from({ length: 7 }, (_, i) => `<path d="M${-w / 2 + 40 + i * 13} ${-h / 2 + 8}h${w * 0.2 + ((i * 97) % 5) * 34}" transform="translate(${((i * 53) % 7) * w * 0.07} ${i % 2 ? h - 17 : 0})" stroke="${P.honeyDark}" stroke-width="3" stroke-linecap="round" opacity=".5"/>`).join('')
    const leaf = (x: number, y: number, r: number) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 0C10 -24 34 -30 54 -22C48 -4 26 10 0 0Z" fill="${darken(P.felt, 0.1)}"/><path d="M0 0C-18 -18 -42 -14 -52 2C-38 14 -16 14 0 0Z" fill="${darken(P.felt, 0.1)}"/><path d="M6 -4Q24 -12 44 -18M-6 0Q-24 2 -42 1" stroke="${P.felt}" stroke-width="3.500" fill="none" stroke-linecap="round"/></g>`
    const empty = this.g.portrait ? [leaf(104, -262, 8), leaf(-102, 268, 188)] : [leaf(276, -104, 12), leaf(-276, 108, 192)]
    this.wood.draw(`<rect x="${-w / 2 + 8}" y="${-h / 2 + 18}" width="${w}" height="${h}" rx="58" fill="#2b2657" opacity=".18"/>
      ${board(P.honeyDark, -4, 60)}<g transform="translate(0 -6)">${board(P.honey, 0, 56)}<rect x="${-w / 2 + 5}" y="${-h / 2 + 4}" width="${w - 10}" height="${h - 10}" rx="52" fill="none" stroke="${P.honeyLight}" stroke-width="5"/>${grain}</g>
      ${board(darken(P.honeyDark, 0.18), 17, 46)}${board(P.felt, 21, 43)}${empty.join('')}
      ${discs(HOLLOW - 2, lighten(P.felt, 0.16), 4)}${joins(lighten(P.felt, 0.16), 50, 3)}${joins(P.feltDeep, 44)}${discs(HOLLOW - 5, P.feltDeep)}${joins(P.feltDark, 36, 4)}${discs(HOLLOW - 9, P.feltDark, 4)}`)
    this.wood.setHit([-w / 2, -h / 2, w, h])
    this.lights.forEach((s, i) => s.at(at[i].x, at[i].y))
    this.leftovers.forEach((s, i) => s.at(at[i].x, at[i].y))
    this.wells.forEach((s, i) => s.at(at[i].x, at[i].y))
    this.shade.draw(board(P.night, -4, 60))
    this.underside.draw(`${board(P.honeyDark, -4, 60)}${board(P.honey, 2, 54)}${[-0.3, 0.02, 0.33].map(k => `<path d="M${-w / 2 + 50} ${h * k}Q0 ${h * k + 16} ${w / 2 - 50} ${h * k - 6}" stroke="${P.honeyDark}" stroke-width="5" fill="none" stroke-linecap="round" opacity=".55"/>`).join('')}
      <g transform="scale(1 -1)">${cut.ellipse(0, 0, 92, 74, P.honeyLight, { sh: 0 })}<path d="M-46 -6Q-30 -30 -14 -6M14 -6Q30 -30 46 -6M-40 16Q0 52 40 16" fill="none" stroke="${P.honeyDark}" stroke-width="9" stroke-linecap="round"/></g>`)
  }

  // ------------------------------------------------------------------ hollows

  light(i: number | null): void {
    this.lights.forEach((s, k) => {
      const on = k === i
      if (on === s.data.on) return
      s.data.on = on
      void s.to({ alpha: on ? 1 : 0 }, { d: on ? 0.08 : 0.2 })
      if (on) { s.scale = 0.82; void s.to({ scale: 1 }, { d: 0.35, ease: 'back' }) }
    })
  }
  knock(i: number): void {
    const s = this.lights[i]
    s.alpha = 0.7; s.scale = 0.9; s.data.on = false
    void s.to({ alpha: 0, scale: 1 }, { d: 0.4 })
    this.g.note('wood', 55 + i * 2, { vol: 0.9 })
  }
  /** What lies in an empty hollow: one half-moon per laughing neighbour, one bubble per sleeping one. */
  lie(i: number, laughs: number, yawns: number): void {
    const key = `${laughs}/${yawns}`
    if (this.shown[i] === key) return
    const more = this.shown[i] !== ''
    this.shown[i] = key
    const all: Token[] = [...Array<Token>(laughs).fill('laugh'), ...Array<Token>(yawns).fill('yawn')]
    const spots: [number, number][][] = [[], [[0, 6]], [[-25, 2], [25, 12]], [[-28, -12], [28, -6], [0, 28]], [[-28, -20], [28, -18], [-26, 26], [28, 28]]]
    this.leftovers[i].draw(all.map((t, k) => `<g transform="translate(${spots[all.length][k].join(' ')}) rotate(${k % 2 ? 14 : -12})">${tokenArt(t, 21)}</g>`).join(''))
    if (more && all.length) void this.leftovers[i].pop(1.25)
  }
  /** A mood flies from one hollow into another. */
  toss(from: number, to: number, t: Token): void {
    const a = this.hollow(from), b = this.hollow(to)
    const s = this.g.add(tokenArt(t, 24), { parent: this.over, x: a.x, y: a.y, scale: 0.4, inert: true })
    void s.to({ scale: 1, rot: t === 'laugh' ? 200 : 20 }, { d: 0.3 })
    void s.leap(b.x, b.y, { d: 0.3, height: 46 }).then(async () => {
      await s.to({ alpha: 0, scale: 1.5 }, { d: 0.18 })
      s.remove()
    })
  }
  /** A brick-red loop from Fındık round Kestane, or nothing. */
  private scarf: Sprite | null = null
  tie(from: number | null, to = 0): void {
    if (from == null) {
      const old = this.scarf
      this.scarf = null
      void old?.to({ alpha: 0 }, { d: 0.15 }).then(() => old.remove())
      return
    }
    this.scarf?.remove()
    const a = this.hollow(from), b = this.hollow(to), dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy), s = Math.sign(dx) || 1
    // It leaves his neck on her side, runs round both faces, never across them, and ends with a fringe on her far side.
    const side = Math.abs(dx) > 60 ? -s : s, far = dx - side * 62
    const way = dy < -60 ? [s * 56, 30, s * 102, dy * 0.4] : dy > 60 ? (dx ? [s * 5, 58, dx - s * 108, dy - 30] : [s * 40, 48, s * 112, dy - 40]) : [s * 56, 30, dx / 2, 62]
    const d = `M${way[0]} ${way[1]}Q${way[2]} ${way[3]} ${dx + side * 62} ${dy + 36}Q${dx} ${dy + 92} ${far} ${dy + 32}`, band = (c: string, w: number, o = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" pathLength="100" stroke-dasharray="100 200" opacity="${o}"/>`
    const sc = (this.scarf = this.g.add(`<g transform="translate(2 6)">${band('#2b2657', 27, 0.15)}</g>${band(P.scarf, 27)}${band('#f1d9a8', 5)}<g class="end" transform="translate(${far} ${dy + 32}) rotate(${side * 18})"><path d="M-13 -4H13L15 26H-15Z" fill="${P.scarf}"/><path d="M-14 18H15" stroke="#f1d9a8" stroke-width="5"/><path d="M-12 26V36M-4 26V37M4 26V37M12 26V36" stroke="${P.scarfDark}" stroke-width="4" stroke-linecap="round"/></g>`, { parent: this.over, x: a.x, y: a.y, inert: true }))
    const t = { v: 0 }, end = sc.$('.end')!
    end.setAttribute('opacity', '0')
    void this.g.tween(t, { v: 100 }, { d: 0.45, ease: 'inOut', onUpdate: () => sc.art.querySelectorAll('[pathLength]').forEach(p => p.setAttribute('stroke-dasharray', `${t.v.toFixed(0)} 200`)) }).then(() => end.setAttribute('opacity', '1'))
    this.g.sfx('swish', { pitch: 0.8 + len / 2000 })
  }

  // ------------------------------------------------------------------ the whole tray

  hop(height = 16): void { void this.sprite.hop(height, 0.3) }
  rattle(deg = 2.2): void { void this.sprite.wobble(deg) }
  dim(on: boolean): void { void this.shade.to({ alpha: on ? 0.34 : 0 }, { d: 0.4 }) }
  async duck(): Promise<void> {
    this.gone = true
    await this.sprite.to({ y: this.g.H + 620 }, { d: 0.55, ease: 'inBack', delay: 0.55 })
    this.sprite.visible = false
  }
  /** Rocks like a cradle. */
  async cradle(sec: number): Promise<void> {
    const t = { v: 0 }
    await this.g.tween(t, { v: 1 }, { d: sec, ease: 'linear', onUpdate: () => { this.sprite.rot = Math.sin(t.v * Math.PI * 4) * 3.4 * Math.sin(t.v * Math.PI) } })
    this.sprite.rot = 0
  }
  /** Tossed like a pancake: `times` somersaults, with everybody holding on tight. */
  async somersault(times: number): Promise<void> {
    if (this.flipping) return
    this.flipping = true
    this.seats.touchable = false
    const s = this.sprite, t = { a: 0 }, total = times * Math.PI * 2, d = 0.34 + times * 0.34
    this.g.sfx('whoosh'); this.g.sfx('slideUp', { pitch: 1.2 })
    void s.squash(0.08)
    await this.g.tween(t, { a: total }, {
      d, ease: 'inOut',
      onUpdate: () => {
        const c = Math.cos(t.a), up = Math.sin((t.a / total) * Math.PI), y = layout(this.g).tray.y
        s.sy = (Math.abs(c) < 0.03 ? 0.03 : c) * (1 - up * 0.14); s.sx = 1 - up * 0.14; s.y = y - up * 46
        this.underside.visible = c < 0
      },
    })
    s.scale = 1; s.y = layout(this.g).tray.y
    this.underside.visible = false
    this.flipping = false
    this.seats.touchable = true
    this.g.sfx('thud'); this.g.sfx('ding', { pitch: 1.2 })
    void s.squash(0.07)
  }
}
