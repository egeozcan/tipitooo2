import { C, cut, darken, face, type Game, lighten, type Sprite } from '../../kit'
import type { Who } from './people'
import { mixPose } from './poses'
import { bend } from './rig'
import { beatOf } from './screens'

/*
 * Three people on the pavement who only wanted to look at a shop window. About 150 × 155, feet at
 * y 74. Seen from behind they copy what they see; under a whole person they are bored, side-on.
 */
export type Kind = 'bun' | 'cap' | 'hat'
export const KINDS: readonly Kind[] = ['bun', 'cap', 'hat']
interface Clothes { coat: string; dark: string; skin: string; hair: string; leg: string; shoe: string; long: boolean }
const CLOTHES: Record<Kind, Clothes> = {
  bun: { coat: '#D98C3F', dark: '#B06A28', skin: '#EDB893', hair: '#CFC6D2', leg: '#7E5A72', shoe: '#5A3748', long: true },
  cap: { coat: '#4E7CA8', dark: '#365C82', skin: '#D59A70', hair: '#3A2A2E', leg: '#6C5F58', shoe: '#F0E2C8', long: false },
  hat: { coat: '#5F8A64', dark: '#436A4A', skin: '#F0C09A', hair: '#8C5A3A', leg: '#4B4560', shoe: '#6B4226', long: true },
}
const p = (d: string, c: string) => `<path d="${d}" fill="${c}"/>`
const ln = (d: string, c: string, w: number) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const HATS: Record<Kind, { back: string; side: string }> = {
  bun: { back: cut.circle(0, -30, 13, '#CFC6D2', { sh: 2 }) + ln('M-6 -34Q0 -27 7 -33', '#A79CAC', 3) + p('M-22 8Q0 20 22 8L18 24H-18Z', '#C2476B'), side: cut.circle(-16, -24, 12, '#CFC6D2', { sh: 2 }) },
  cap: { back: cut.path('M-27 -4C-29 -28 -14 -32 0 -32C14 -32 29 -28 27 -4Q0 -12 -27 -4Z', C.tomato, { sh: 3 }) + p('M-10 -7Q0 -18 10 -7Z', '#3A2A2E') + ln('M0 -32V-20', darken(C.tomato, 0.2), 3), side: cut.path('M-27 -6C-28 -30 -8 -33 4 -32C20 -30 25 -20 25 -8Z', C.tomato, { sh: 3 }) + ln('M22 -8H42', darken(C.tomato, 0.15), 8) },
  hat: { back: cut.path('M-20 -14L-16 -36Q0 -44 16 -36L20 -14Z', '#8A5A3C', { sh: 0 }) + cut.ellipse(0, -13, 36, 8, '#74482E', { sh: 3 }) + ln('M-19 -20Q0 -14 19 -20', C.marigold, 5), side: cut.path('M-18 -16L-15 -37Q2 -45 15 -36L20 -16Z', '#8A5A3C', { sh: 0 }) + cut.ellipse(2, -15, 34, 7, '#74482E', { sh: 3 }) + ln('M-17 -21Q0 -16 19 -21', C.marigold, 5) },
}
const coatD = (long: boolean) => (long ? 'M-19 -22Q0 -30 19 -22Q29 -14 31 14L36 34Q0 44 -36 34L-31 14Q-29 -14 -19 -22Z' : 'M-19 -22Q0 -30 19 -22Q29 -14 28 14V28Q0 36 -28 28V14Q-29 -14 -19 -22Z')
const shoe = (c: string) => cut.path('M-10 -7Q0 -12 10 -7Q14 4 10 7H-10Q-14 4 -10 -7Z', c, { sh: 0 })

const joint = (n: string, art = '') => `<g data-j="${n}">${art}</g>`
const limb = (n: string, c: string, w: number) => `<path data-j="${n}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
function back(k: Kind): string {
  const c = CLOTHES[k]
  return `<ellipse cx="0" cy="76" rx="40" ry="8" fill="${C.ink}" opacity=".18"/>` + joint('root',
    limb('legL', c.leg, 17) + limb('legR', c.leg, 17) + joint('footL', shoe(c.shoe)) + joint('footR', shoe(c.shoe)) +
    joint('body', cut.path(coatD(c.long), c.coat, { sh: 4 }) + ln(c.long ? 'M0 4V34' : 'M-20 26Q0 32 20 26', c.dark, 4) + (k === 'cap' ? cut.rect(-17, -16, 34, 36, 10, '#E0B04A', { sh: 2 }) + ln('M-9 4H9', '#B4822A', 4) : ln('M-13 -2H13', c.dark, 5)) +
      joint('head', `<circle cx="-25" cy="3" r="6" fill="${c.skin}"/><circle cx="25" cy="3" r="6" fill="${c.skin}"/>` + cut.circle(0, 0, 25, k === 'bun' ? c.hair : c.skin, { sh: 3 }) + (k === 'bun' ? ln('M-14 -12Q-4 0 -8 14M14 -12Q4 0 8 14', '#B3A9B8', 3) : p('M-25 -5C-27 14 -16 27 -9 23Q0 29 9 23C16 27 27 14 25 -5Z', c.hair)) + HATS[k].back) +
      limb('armL', c.coat, 15) + limb('armR', c.coat, 15) + joint('handL', `<circle r="8" fill="${c.skin}"/>`) + joint('handR', `<circle r="8" fill="${c.skin}"/>`)))
}
/** Slumped, side-on, with a yawn that `.yawn` opens. `.far` and `.near` are the legs: that is also how they trudge along. */
function side(k: Kind): string {
  const c = CLOTHES[k]
  return `<ellipse cx="0" cy="76" rx="38" ry="8" fill="${C.ink}" opacity=".18"/>` + `<g class="far">${ln('M-6 34L-2 52L-8 66', c.leg, 17)}${p('M-18 62H6Q14 66 13 75H-18Z', c.shoe)}</g><g class="near">${ln('M8 34L10 52L4 66', darken(c.leg, 0.12), 17)}${p('M-4 62H18Q27 66 26 75H-4Z', darken(c.shoe, 0.1))}</g><g class="top">` +
    cut.path('M-10 -18C-30 -8 -32 24 -24 42H24C30 20 24 -12 8 -20Z', c.coat, { sh: 4 }) + ln('M2 -8Q18 14 16 40', darken(c.coat, 0.14), 16) + `<circle cx="16" cy="46" r="8" fill="${c.skin}"/>` + (k === 'bun' ? p('M-16 -14Q4 -24 14 -16L10 -4H-14Z', '#C2476B') : '') +
    `<g transform="translate(12 -36) rotate(16)"><g class="nod">` + cut.circle(0, 0, 25, c.skin, { sh: 3 }) + p(k === 'bun' ? 'M4 -25C-20 -28 -30 -8 -24 10C-20 20 -12 24 -6 22C-12 4 -8 -10 12 -22Z' : 'M-4 -25C-24 -24 -30 -4 -22 12L-10 10V-6Z', c.hair) +
    `<circle cx="26" cy="3" r="6.500" fill="${darken(c.skin, 0.06)}"/>` + ln('M8 -4Q13 0 18 -4', C.ink, 4) + `<ellipse class="yawn" cx="14" cy="13" rx="7" ry="8" fill="#8c2f45"/><ellipse cx="3" cy="8" rx="6" ry="4" fill="${C.pink}" opacity=".7"/>` + HATS[k].side + '</g></g></g>'
}
/** The lady with the bun, from the front: only at the very end. */
function front(): string {
  const c = CLOTHES.bun
  return `<ellipse cx="0" cy="76" rx="40" ry="8" fill="${C.ink}" opacity=".18"/>` + joint('root',
    limb('legL', c.leg, 17) + limb('legR', c.leg, 17) + joint('footL', shoe(c.shoe)) + joint('footR', shoe(c.shoe)) +
    joint('body', cut.path(coatD(true), c.coat, { sh: 4 }) + ln('M0 -6V37', c.dark, 4) + `<circle cx="8" cy="8" r="4" fill="${c.dark}"/><circle cx="8" cy="26" r="4" fill="${c.dark}"/>` + p('M-22 -24Q0 -12 22 -24L16 0L0 -8L-16 0Z', '#C2476B') +
      joint('head', cut.circle(0, -30, 13, c.hair, { sh: 2 }) + cut.circle(0, 0, 25, c.hair, { sh: 3 }) + `<circle cy="4" r="21" fill="${lighten(c.skin, 0.1)}"/>` + p('M-22 -2Q-14 -20 0 -18Q14 -20 22 -2Q10 -12 0 -10Q-10 -12 -22 -2Z', c.hair) + `<g class="face" transform="translate(0 6)">${face('happy', 0.56, { gap: 17 })}</g>`) +
      limb('armL', darken(c.coat, 0.08), 15) + limb('armR', darken(c.coat, 0.08), 15) + joint('handL', `<circle r="8" fill="${c.skin}"/>`) + joint('handR', `<circle r="8" fill="${c.skin}"/>`)))
}

interface Pose { x: number; y: number; r: number; by: number; hx: number; hy: number; hr: number; lx: number; ly: number; rx: number; ry: number; flx: number; fly: number; frx: number; fry: number }
const stand = (o: Partial<Pose> = {}): Pose => ({ x: 0, y: 0, r: 0, by: 0, hx: 0, hy: 0, hr: 0, lx: -31, ly: 22, rx: 31, ry: 22, flx: -12, fly: 68, frx: 12, fry: 68, ...o })
export type Act = 'walk' | 'stand' | 'scratch' | 'cover' | 'knees' | Who
const { sin, cos, abs, max, PI, floor } = Math
function poseOf(a: Act, b: number): Pose {
  const s = sin(PI * b), up = max(0, s), dn = max(0, -s)
  switch (a) {
    case 'walk': return stand({ y: -3 * abs(sin(PI * 2 * b)), r: 2 * sin(PI * 2 * b), hy: 3, hr: 4 * sin(PI * 2 * b), fly: 68 - 12 * max(0, sin(PI * 2 * b)), fry: 68 - 12 * max(0, -sin(PI * 2 * b)), ly: 24, ry: 24 })
    case 'scratch': return stand({ hr: 9, hx: 3, rx: 21 + 3 * sin(b * 26), ry: -58 + 3 * cos(b * 26), lx: -30, ly: 18 })
    case 'cover': return stand({ by: 10 + 4 * abs(s), hy: 6 + 4 * abs(s), lx: -15, ly: -58, rx: 15, ry: -58, flx: -18, frx: 18 })
    case 'knees': { const k = abs(sin(PI * 2 * b)); return stand({ by: 8, hy: 4, lx: -14, ly: 42 + 8 * k, rx: 14, ry: 42 + 8 * k }) }
    case 'suna': return stand({ y: -3 * abs(s), by: 4, r: 3 * s, lx: -22, ly: -8, rx: 22, ry: -8, flx: -18, fly: 68 - 30 * up, frx: 18, fry: 68 - 30 * dn, hr: -4 * s })
    case 'riza': { const f = b - floor(b), j = f < 0.12 ? f / 0.12 : Math.exp(-5 * (f - 0.12)), q = PI * 2 * b; return stand({ x: 9 * j, y: -5 * j, hy: -4 * j, lx: -34 + 8 * cos(q), ly: 0 + 11 * sin(q), rx: 34 + 8 * cos(q), ry: 0 + 11 * sin(q), fly: 68 - 9 * up, fry: 68 - 9 * dn }) }
    case 'naciye': return stand({ x: 8 * s, r: 5 * s, hr: -8 * s, y: -5 * abs(s), lx: -33, ly: 8 - 14 * up, rx: 33, ry: 8 - 14 * dn, flx: -14 - 8 * s, frx: 14 - 8 * s, fly: 68 - 9 * up, fry: 68 - 9 * dn })
    case 'ece': case 'can': {
      const wide = a === 'can', q = wide ? PI * b / 2 : PI * b, v = cos(q), amp = wide ? 24 : 12, k = wide ? 1 : 0.55
      return stand({ x: amp * sin(q), r: (wide ? 11 : 5) * v, lx: -46, ly: -26 - 18 * v * k, rx: 46, ry: -26 + 18 * v * k, flx: -12 - 24 * k * max(0, v), fly: 68 - 22 * k * max(0, v), frx: 12 + 24 * k * max(0, -v), fry: 68 - 22 * k * max(0, -v), hr: -6 * v * k })
    }
    default: return stand({ by: 1.5 * s })
  }
}
const f1 = (v: number) => +v.toFixed(1)

export class Passer {
  readonly s: Sprite
  private view: 'back' | 'side' | 'front' = 'back'
  private joints = new Map<string, SVGElement>()
  private act: Act = 'walk'; private was: Act = 'walk'; private blend = 1
  private yawnT = 0
  /** Counts the walks, so that whoever is sent off meanwhile does not stop. */
  private ways = 0
  /** Where they stand, and how far from there they still are on their way in or out. */
  readonly away = { x: 0 }
  constructor(private g: Game, readonly kind: Kind, private spot: () => { x: number; y: number }) {
    this.s = g.add('', { layer: 'front', hitRect: [-62, -80, 124, 160] })
    this.away.x = -900
    this.show('back', true)
    g.onLayout(() => this.place())
    g.tick((dt, now) => { this.place(); this.frame(dt, now) })
    g.tap(this.s, () => this.shrug())
  }
  private place(): void { const q = this.spot(); this.s.at(q.x + this.away.x, q.y) }
  walk(x: number, d: number): Promise<void> { this.ways++; return this.g.tween(this.away, { x }, { d, ease: 'inOut' }) }
  /** Along the pavement from the left, `ahead` of the edge of the screen. Looks up at the window only when it is reached. */
  async arrive(ahead: number): Promise<void> {
    const { g } = this, x = g.view.x + ahead - this.spot().x, way = ++this.ways
    this.away.x = x; this.act = this.was = 'walk'
    this.show('side', true)
    await g.tween(this.away, { x: 0 }, { d: Math.max(0.3, -x / 400), ease: t => t * (1.3 - 0.3 * t) })
    if (way === this.ways) this.do('stand')
  }
  /** Trudges off to the right. */
  leave(): void {
    this.ways++
    this.act = this.was = 'walk'
    this.show('side')
    void this.g.tween(this.away, { x: this.away.x + 1300 }, { d: 3, ease: t => t * (0.7 + 0.3 * t) })
  }
  /** Turn round, with a quick flip. */
  show(v: 'back' | 'side' | 'front', now = false): void {
    if (v === this.view && !now) return
    this.view = v
    const change = () => {
      this.s.draw(v === 'back' ? back(this.kind) : v === 'side' ? side(this.kind) : front())
      this.joints.clear()
      for (const n of this.s.art.querySelectorAll<SVGElement>('[data-j]')) this.joints.set(n.dataset.j!, n)
      this.frame(0, this.g.clock.now)
    }
    if (now) { change(); return }
    void this.s.to({ sx: 0.05 }, { d: 0.09, ease: 'in' }).then(() => { change(); void this.s.to({ sx: 1 }, { d: 0.22, ease: 'back' }) })
  }
  do(a: Act): void {
    if (this.view === 'side') this.show('back')
    if (a === this.act) return
    this.was = this.act; this.act = a; this.blend = 0
  }
  bored(): void { this.yawnT = 0.5; this.show('side') }
  shrug(): void { this.g.sfx('hmm', { pitch: this.kind === 'cap' ? 0.8 : 1.1 }); void this.s.hop(22, 0.32); void this.s.wobble(8) }

  private frame(dt: number, now: number): void {
    const b = beatOf(now)
    if (this.view === 'side' && this.act === 'walk') {
      const s = sin(PI * 2.4 * b), turn = (c: string, r: number, x: number) => this.s.$(c)?.setAttribute('transform', `translate(0 ${f1(-5 * max(0, r))}) rotate(${f1(-26 * r)} ${x} 34)`)
      turn('.far', s, -6); turn('.near', -s, 8)
      this.s.$('.top')?.setAttribute('transform', `translate(0 ${f1(-5 * (1 - abs(s)))}) rotate(${f1(3 + 2 * s)} 0 40)`)
      this.s.$('.yawn')?.setAttribute('transform', 'translate(14 13) scale(.5 .12) translate(-14 -13)')
      return
    }
    if (this.view === 'side') {
      this.yawnT -= dt
      if (this.yawnT < -1.8) { this.yawnT = 4.5 }
      const open = this.yawnT < 0 ? sin(PI * Math.min(1, -this.yawnT / 1.8)) : 0
      if (this.yawnT < 0 && this.yawnT + dt >= 0) this.g.sfx('esneme', { pitch: this.kind === 'bun' ? 1.2 : 0.8, vol: 0.5 })
      this.s.$('.yawn')?.setAttribute('transform', `translate(14 13) scale(${f1(0.5 + open * 0.7)} ${(0.12 + open * 1.3).toFixed(2)}) translate(-14 -13)`)
      this.s.$('.nod')?.setAttribute('transform', `rotate(${f1(3 * sin(now * 1.6) - 20 * open)})`)
      return
    }
    this.blend = Math.min(1, this.blend + dt * 5)
    const q = mixPose(poseOf(this.was, b), poseOf(this.act, b), this.blend), set = (n: string, t: string) => this.joints.get(n)?.setAttribute('transform', t)
    set('root', `translate(${f1(q.x)} ${f1(q.y)}) rotate(${f1(q.r)} 0 74)`)
    set('body', `translate(0 ${f1(q.by)})`)
    set('head', `translate(${f1(q.hx)} ${f1(-46 + q.hy)}) rotate(${f1(q.hr)} 0 20)`)
    const arm = (n: 'L' | 'R', x0: number, x: number, y: number) => {
      const out = n === 'L' ? 1 : -1, k = Math.tanh(((x - x0) * out * -0.75 - (y + 13)) / 7), e = bend([x0, -13], x, y, 21, 21, k * out)
      this.joints.get(`arm${n}`)?.setAttribute('d', `M${x0} -13Q${f1(e.mid[0] * 1.5 - (x0 + e.end[0]) / 4)} ${f1(e.mid[1] * 1.5 - (-13 + e.end[1]) / 4)} ${f1(e.end[0])} ${f1(e.end[1])}`)
      set(`hand${n}`, `translate(${f1(e.end[0])} ${f1(e.end[1])})`)
    }
    arm('L', -21, q.lx, q.ly); arm('R', 21, q.rx, q.ry)
    const leg = (n: 'L' | 'R', x0: number, x: number, y: number) => {
      const y0 = 26 + q.by, e = bend([x0, y0], x, y, 22, 22, n === 'L' ? 1 : -1)
      this.joints.get(`leg${n}`)?.setAttribute('d', `M${x0} ${f1(y0)}L${f1(e.mid[0])} ${f1(e.mid[1])}L${f1(e.end[0])} ${f1(e.end[1])}`)
      set(`foot${n}`, `translate(${f1(e.end[0])} ${f1(e.end[1])})`)
    }
    leg('L', -11, q.flx, q.fly); leg('R', 11, q.frx, q.fry)
    if (this.act === 'riza' && this.blend === 1 && floor(b) !== floor(b - dt / 0.577)) this.g.burst(this.s.x + 6, this.s.y - 88, { n: 2, shape: 'dot', colors: ['#FFFDF7'], power: 60, angle: -90, spread: 50, gravity: -90, life: 0.7, size: 17 })
  }
  /** The tune gets one more instrument while somebody copies. */
  get dancing(): boolean { return this.view === 'back' && this.act !== 'walk' && this.act !== 'stand' && this.act !== 'scratch' && this.act !== 'knees' }
}
