import { C, cut, darken, lighten, mix, type Game, type Pt, type Sprite } from '../../kit'
import { fill, line, oval, put, type Body } from './body'
import { GUESTS } from './guests'
import type { Lay } from './layout'
import { P } from './palette'
import type { Sound } from './sound'
import { framed, pileArt } from './still'
import { THINGS } from './things'
import type { Thing, Who } from './words'
import { ZUHTU } from './zuhtu'

/** A show to remember: the pile and who wore the eyebrow last. */
export interface Poster { star: Thing | null; joins: Thing[]; wearer: 'pile' | 'zuhtu' | Who }

const SHEETS = [C.lemon, '#FFB9A3', C.mint, '#BFE3F7', '#E3CCF7'] as const
/** The theatre's own pelmet, printed along the top of every sheet. */
const SWAG = fill('M-84 -104H84V-82Q70 -66 56 -82Q42 -66 28 -82Q14 -66 0 -82Q-14 -66 -28 -82Q-42 -66 -56 -82Q-70 -66 -84 -82Z', P.velvet) + line('M-84 -82Q-70 -66 -56 -82Q-42 -66 -28 -82Q-14 -66 0 -82Q14 -66 28 -82Q42 -66 56 -82Q70 -66 84 -82', P.gold, 5)
/** One sheet, 190 × 230 around 0,0. */
export function posterArt(p: Poster, sheet = 0): string {
  const tint = SHEETS[sheet % SHEETS.length], clip = `muz-buz-tuz-sheet${sheet}`, body: Body | null = p.wearer === 'zuhtu' ? ZUHTU : p.wearer === 'pile' ? null : GUESTS[p.wearer]
  let rays = ''
  for (let i = 0; i < 16; i += 2) { const a = (i / 16) * Math.PI * 2; rays += `M0 20L${(Math.cos(a) * 230).toFixed(0)} ${(20 + Math.sin(a) * 230).toFixed(0)}L${(Math.cos(a + 0.39) * 230).toFixed(0)} ${(20 + Math.sin(a + 0.39) * 230).toFixed(0)}Z` }
  const pile = p.star && THINGS[p.star] ? put(body ? 20 : 0, 8, pileArt({ star: p.star, joins: p.joins }, body ? 132 : 152, 168, { brow: p.wearer === 'pile' })) : ''
  // on the left, because elephant and foal look to the right
  const who = body ? put(pile ? -44 : 0, pile ? 36 : 8, framed(body, [], pile ? 98 : 150, pile ? 124 : 168, { brow: true })) : ''
  return cut.rect(-95, -115, 190, 230, 8, P.paper, { sh: 5 }) + `<clipPath id="${clip}"><rect x="-84" y="-104" width="168" height="208" rx="5"/></clipPath><g clip-path="url(#${clip})"><rect x="-84" y="-104" width="168" height="208" fill="${tint}"/>${fill(rays, lighten(tint, 0.4))}${oval(0, 106, 124, 30, darken(tint, 0.16))}${SWAG}${pile}${who}</g>` +
    [[-84, -104], [84, -104]].map(([x, y]) => put(x, y, fill('M-13 -5L13 -5L10 6L-10 6Z', '#fff', 'opacity=".75"'), `rotate(${x > 0 ? 42 : -42})`)).join('')
}
const brush = (): string => put(0, 0, cut.rect(-9, -4, 18, 128, 9, P.woodDark, { sh: 4 }) + cut.rect(-44, -26, 88, 30, 8, C.tomato, { sh: 4 }) + cut.path('M-42 -26H42L36 -62Q0 -74 -36 -62Z', P.smoke, { sh: 3 }) + line('M-22 -34V-58M0 -34V-62M22 -34V-58', P.woodLight, 5))

/** Velvet in two halves. y = 0 is its lower edge; it is drawn far upwards and far to both sides. */
function curtainArt(l: Lay): string {
  const w = 74, mid = l.W / 2, n = Math.ceil((mid + 760) / w)
  let back = '', front = ''
  for (const s of [-1, 1]) for (let i = n; i >= 0; i--) {
    const x = mid + s * i * w, a = Math.min(x, x + s * (w + 5)), dip = 9 + (i % 2) * 6
    front += fill(`M${a} -1500H${a + w + 5}V${-26}Q${a + w / 2} ${dip} ${a} ${-26}Z`, i % 2 ? P.velvet : mix(P.velvet, P.fold, 0.28)) + fill(`M${a + w * 0.62} -1500H${a + w * 0.84}V${-22 + dip * 0.3}L${a + w * 0.62} ${-17 + dip * 0.4}Z`, P.fold, 'opacity=".5"') + fill(`M${a + w * 0.16} -1500H${a + w * 0.28}V-18H${a + w * 0.16}Z`, P.sheen, 'opacity=".55"')
    back += line(`M${a} ${-18}Q${a + w / 2} ${dip + 10} ${a + w + 5} ${-18}`, P.goldDark, 20) + line(`M${a} ${-24}Q${a + w / 2} ${dip + 2} ${a + w + 5} ${-24}`, P.gold, 15)
  }
  return fill(`M-800 -1500H1800V8H-800Z`, C.ink, 'opacity=".2" transform="translate(0 12)"') + back + front + line(`M${mid} -1500V-20`, darken(P.fold, 0.4), 7)
}

/** The curtain of the theatre, and the posters stuck to it. They go up and down with it. */
export class Curtain {
  readonly sheet: Sprite
  closed = false
  private posters: { sprite: Sprite; data: Poster; today: boolean }[] = []
  private l!: Lay
  /** 0 is closed, 1 is out of sight. */
  private up = 1
  /** Since when it has been out of the way. */
  private openAt: number | null = null
  constructor(private g: Game, parent: Sprite, private snd: Sound, private onTouch: () => void, private onPoster: (p: Poster) => void) {
    this.sheet = g.add('', { parent })
    g.tap(this.sheet, () => this.onTouch())
  }
  relayout(l: Lay): void {
    this.l = l
    this.sheet.draw('')
    this.sheet.draw(curtainArt(l))
    for (const p of this.posters) { this.sheet.art.appendChild(p.sprite.el); this.put(p) }
    this.set(this.up)
  }
  private put(p: { sprite: Sprite; today: boolean }): void {
    const { l } = this, i = this.posters.filter(q => !q.today).findIndex(q => q.sprite === p.sprite), at = p.today ? l.poster : l.old[i]
    p.sprite.at(at.x, at.y - l.curtain); p.sprite.scale = p.today ? l.poster.w / 190 : 120 / 190; p.sprite.rot = p.today ? -2 : [5, -4, 3, -6][i] ?? 0
  }
  set(up: number): void { this.up = up; this.openAt = up < 0.999 ? null : this.openAt ?? this.g.clock.now; this.sheet.visible = up < 0.999; this.sheet.at(0, this.l.curtain - up * (this.l.curtain + 260)) }
  /** For how many seconds the stage has been in full view. */
  get openFor(): number { return this.openAt == null ? 0 : this.g.clock.now - this.openAt }

  hang(list: readonly Poster[], today: Poster | null): void {
    for (const p of this.posters) p.sprite.remove()
    this.posters = []
    for (const [i, data] of list.slice(0, 4).entries()) this.stick(data, false, i + 1)
    if (today) this.stick(today, true, 0)
  }
  private stick(data: Poster, today: boolean, sheet: number): Sprite {
    const sprite = this.g.add(posterArt(data, sheet), { parent: this.sheet }), p = { sprite, data, today }
    this.posters.push(p); this.put(p)
    this.g.tap(sprite, () => { this.onTouch(); void sprite.pop(1.14); void sprite.wobble(today ? 7 : 12); this.onPoster(data) })
    return sprite
  }
  /** Slap: a wet brush, and today's poster is up. */
  async paste(data: Poster): Promise<Sprite> {
    // Measured from the poster, wherever that is by now.
    const { g } = this, at = (dx: number, dy: number) => ({ x: this.l.poster.x + dx, y: this.l.poster.y - this.l.curtain + dy }), b = g.add(brush(), { parent: this.sheet, ...at(260, 260), rot: 30, inert: true })
    void b.to({ ...at(40, -30), rot: -24 }, { d: 0.3 })
    await g.wait(0.3)
    g.sfx('squish', { pitch: 0.8 })
    const s = this.stick(data, true, 0), k = s.scale
    b.toFront()
    s.scale = k * 1.5; s.alpha = 0
    void s.to({ alpha: 1 }, { d: 0.08 }); void s.to({ scale: k }, { d: 0.16, ease: 'in' })
    await g.wait(0.16)
    this.snd.pat(1.2); void s.squash(0.14)
    await b.to({ ...at(-60, 70), rot: 20 }, { d: 0.22, ease: 'inOut' })
    void b.to({ ...at(300, 420), rot: 60 }, { d: 0.4, ease: 'in' }).then(() => b.remove())
    return s
  }
  get today(): Sprite | null { return this.posters.find(p => p.today)?.sprite ?? null }
  async raise(d = 0.9): Promise<void> { this.closed = false; this.g.sfx('whoosh', { pitch: 0.7 }); await this.move(1, d, 'inOut') }
  async move(up: number, d: number, ease: 'in' | 'out' | 'inOut' | 'back' | 'bounce'): Promise<void> {
    const k = { up: this.up }
    await this.g.tween(k, { up }, { d, ease, onUpdate: () => this.set(k.up) })
  }
  /** Its lower edge looks in from above and goes away again. */
  async dip(): Promise<void> { if (this.up < 1) return; await this.move(0.42, 0.3, 'out'); if (!this.closed) await this.move(1, 0.4, 'in') }
}

const cordArt = (): string =>
  line('M0 -58V0', P.goldDark, 9) + line('M0 -56V-2', P.gold, 5) + fill('M-7 -46L7 -38M-7 -30L7 -22', P.goldLight) + cut.circle(0, 2, 15, P.goldDark, { sh: 3 }) + cut.path('M-14 10H14L24 58Q12 66 0 62Q-12 66 -24 58Z', P.goldDark, { sh: 4 }) + line('M-11 22L-14 54M0 20V56M11 22L14 54', darken(P.goldDark, 0.22), 4) + cut.rect(-17, 8, 34, 12, 6, P.gold, { sh: 2 })
/** The way out: a dull cord in its own corner. It wants to be pulled down, which nothing else does. */
export class Cord {
  readonly sprite: Sprite
  private ring: Sprite; private rope: Sprite
  private at: Pt = { x: 0, y: 0 }
  private short = 0
  out = false
  enabled = false
  constructor(private g: Game, parent: Sprite, private o: { pulled: () => void; tugged: () => void; touch: () => void }) {
    this.ring = g.add(`<circle cx="0" cy="-58" r="12" fill="none" stroke="${P.goldDark}" stroke-width="7"/>`, { parent, inert: true })
    this.rope = g.add(line('M0 0V-100', P.goldDark, 9) + line('M0 0V-100', P.gold, 5), { parent, inert: true })
    this.sprite = g.add(cordArt(), { parent, hitRect: [-55, -65, 110, 135] })
    g.drag(this.sprite, {
      keep: true, lift: 1, front: false, quiet: true, home: false,
      limit: p => ({ x: this.at.x + Math.max(-14, Math.min(14, p.x - this.at.x)), y: Math.max(this.at.y - 4, Math.min(this.at.y + 130, p.y)) }),
      onGrab: () => { this.o.touch(); g.sfx('creak', { pitch: 1.4, vol: 0.6 }) },
      onEnd: () => this.release(),
    })
    this.show(false)
  }
  private show(on: boolean): void { for (const s of [this.ring, this.rope, this.sprite]) s.visible = on }
  relayout(l: Lay): void { this.at = { x: l.cord.x, y: l.cord.y }; this.ring.at(l.cord.x, l.cord.y); this.sprite.stop().at(l.cord.x, l.cord.y); this.sprite.scale = 1; this.stretch() }
  private stretch(): void { this.rope.at(this.sprite.x, this.sprite.y - 40); this.rope.sy = Math.max(0.1, (this.sprite.y - 40 - (this.at.y - 58)) / 100); this.rope.rot = 0 }
  unroll(): void {
    if (this.out) return
    this.out = this.enabled = true
    this.show(true)
    this.sprite.at(this.at.x, this.at.y - 60); this.sprite.sy = 0.2
    void this.sprite.to({ y: this.at.y, sy: 1 }, { d: 0.7, ease: 'bounce' })
    this.g.sfx('zip', { pitch: 0.6, vol: 0.5 })
    this.g.tick(() => this.stretch())
  }
  private release(): void {
    const down = this.sprite.y - this.at.y, enough = this.enabled && down >= (this.short >= 2 ? 45 : 90)
    void this.sprite.to({ x: this.at.x, y: this.at.y }, { d: 0.6, ease: 'elastic' })
    if (enough) { this.short = 0; this.g.sfx('ding', { pitch: 0.6 }); this.o.pulled(); return }
    if (down > 14) this.short++
    void this.sprite.wobble(16)
    this.g.sfx('ding', { pitch: 0.5, vol: 0.5 })
    this.o.tugged()
  }
}
