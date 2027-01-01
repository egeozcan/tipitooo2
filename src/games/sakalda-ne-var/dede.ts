import { C, cut, darken, face, lighten, type Game, type Mood, type Pt, type Sprite } from '../../kit'
import { layout } from './layout'
import { P } from './palette'

// All of Dede is drawn in beard units: the chin is 0,0.

const MO = P.beard, MO_DARK = darken(P.beard, 0.17), MO_LIGHT = lighten(P.beard, 0.16)

const gown = () => {
  const shape = 'M-62 -30C-120 -8 -196 24 -262 92C-322 156 -346 300 -338 470H338C346 300 322 156 262 92C196 24 120 -8 62 -30Z'
  const stripes = [-290, -226, -164, -102, 102, 164, 226, 290].map(x => `<path d="M${x * 0.42} -28C${x * 0.8} 40 ${x} 150 ${x * 1.06} 470" stroke="${P.gownStripe}" stroke-width="26" fill="none"/>`).join('')
  return `${cut.path(shape, P.gown, { sh: 8 })}<g clip-path="url(#sakalda-ne-var-gown)">${stripes}</g><path d="M-70 -34C-40 6 40 6 70 -34L84 -14C50 34 -50 34 -84 -14Z" fill="${P.gownStripe}"/>`
}
export const GOWN_CLIP = `<clipPath id="sakalda-ne-var-gown"><path d="M-62 -30C-120 -8 -196 24 -262 92C-322 156 -346 300 -338 470H338C346 300 322 156 262 92C196 24 120 -8 62 -30Z"/></clipPath>`

const chair = () => `${cut.rect(-180, -120, 360, 620, 90, P.leather, { sh: 10 })}<rect x="-150" y="-92" width="300" height="560" rx="70" fill="${P.leatherDark}"/>
  ${[-1, 1].map(s => `<g transform="translate(${s * 344} 300) scale(${s} 1)">${cut.rect(-26, 20, 30, 190, 14, P.chromeDark)}${cut.rect(-62, -22, 92, 50, 25, P.leather)}<rect x="-46" y="-12" width="60" height="13" rx="6.5" fill="${lighten(P.leather, 0.2)}"/></g>`).join('')}`

const head = () => `${[-1, 1].map(s => `<g transform="translate(${s * 103} -84) scale(${s} 1)">${cut.ellipse(4, 0, 24, 29, P.skin, { sh: 4 })}<path d="M0 -12Q16 -2 6 12" stroke="${P.skinDark}" stroke-width="7" fill="none" stroke-linecap="round"/>
    ${cut.path('M-16 -44C4 -60 24 -44 16 -30C34 -28 30 -2 14 -6C6 -20 -8 -24 -18 -22Z', P.fluffy, { sh: 3 })}</g>`).join('')}
  ${cut.path('M0 12C-62 10 -108 -40 -104 -98C-100 -158 -56 -196 0 -196S100 -158 104 -98C108 -40 62 10 0 12Z', P.skin, { sh: 7 })}
  <path d="M-62 -136C-52 -164 -28 -178 -6 -180" stroke="${lighten(P.skin, 0.55)}" stroke-width="15" stroke-linecap="round" fill="none"/>`

/** An eyebrow that is suspiciously like a caterpillar. Points to the right. */
const brow = () => `${[[-27, 5, 13], [-10, -3, 15], [9, -4, 15.5], [27, 3, 14]].map(([x, y, r], i) => `<g class="b${i}">${cut.circle(x, y, r, i % 2 ? MO : MO_DARK, { sh: 2.5 })}</g>`).join('')}
  <path d="M30 -9Q32 -22 40 -24M36 -6Q44 -14 51 -13" stroke="${MO_DARK}" stroke-width="3.5" fill="none" stroke-linecap="round"/><circle cx="40" cy="-24" r="3.6" fill="${MO_DARK}"/><circle cx="51" cy="-13" r="3.6" fill="${MO_DARK}"/><circle cx="32" cy="1" r="2.8" fill="${C.ink}"/>`

const curl = (s: number) => `<g transform="translate(${s * 100} -42) scale(${s} 1)"><path d="M-22 8C4 20 30 6 28 -18C26 -40 -4 -42 -6 -22C-7 -10 8 -6 13 -15" fill="none" stroke="${MO_DARK}" stroke-width="16" stroke-linecap="round"/><path d="M-22 5C4 17 30 3 28 -21C26 -42 -4 -44 -6 -25C-7 -13 8 -9 13 -18" fill="none" stroke="${MO}" stroke-width="13" stroke-linecap="round"/></g>`
const wing = (s: number, curled: boolean) => `<g transform="scale(${s} 1)">${cut.path(curled
  ? 'M-4 -62C30 -76 62 -62 84 -38C88 -32 92 -28 96 -28L92 -14C70 -8 30 -2 2 -22Z'
  : 'M-4 -62C30 -76 62 -62 82 -38C92 -24 104 -14 118 -10C104 4 84 4 66 -4C40 -2 20 -8 2 -22Z', MO, { sh: 5 })}
  <path d="M14 -50C34 -58 54 -48 68 -30" stroke="${MO_LIGHT}" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M12 -28C32 -20 50 -18 66 -18" stroke="${MO_DARK}" stroke-width="6" fill="none" stroke-linecap="round"/></g>`
/** Moustache and nose, with a curl for every wish that was guessed at once: left, right, and one on the bald head. */
const moustache = (curls: number) => `${curls > 0 ? curl(-1) : ''}${curls > 1 ? curl(1) : ''}${wing(-1, curls > 0)}${wing(1, curls > 1)}
  ${cut.ellipse(0, -74, 27, 23, P.skinDark, { sh: 4 })}<ellipse cx="-8" cy="-82" rx="9" ry="6.5" fill="${lighten(P.skinDark, 0.45)}"/>`
/** Tufts that cover the roots of the beard below the ears. */
const sideburns = [-1, 1].map(s => `<g transform="translate(${s * 99} -36) scale(${s} 1)">${cut.path('M-10 -34C10 -40 24 -24 22 -4C30 6 30 22 24 34C18 26 14 22 10 20C10 32 4 42 -4 48C-6 34 -10 26 -14 20C-20 2 -18 -18 -10 -34Z', P.fluffy, { sh: 4 })}<path d="M0 -22C8 -14 10 -4 9 8" stroke="#DB5E1E" stroke-width="7" fill="none" stroke-linecap="round"/></g>`).join('')
const topCurl = `<path d="M0 -190C-4 -222 30 -236 38 -214C43 -198 20 -192 18 -208" fill="none" stroke="${MO}" stroke-width="11" stroke-linecap="round"/>`
const mouth = (open: number) => open <= 0 ? '' : `<path d="M${-30 * open} -18Q0 -8 ${30 * open} -18Q${30 * open} ${14 * open} 0 ${20 * open}Q${-30 * open} ${14 * open} ${-30 * open} -18Z" fill="#7C2338"/><ellipse cx="0" cy="${10 * open}" rx="${17 * open}" ry="${7 * open}" fill="#FF8FA3"/>`

const shoe = (side: number) => `<g transform="scale(${side} 1)">${cut.path('M-44 -66C-48 -92 30 -96 34 -66L40 -40C86 -44 118 -22 116 8C116 22 104 26 90 26H-40C-58 26 -60 10 -56 -6Z', '#7B3F8C', { sh: 6 })}
  <path d="M-58 12H117C117 24 106 30 92 30H-40C-54 30 -60 24 -58 12Z" fill="${P.cream}"/><path d="M50 -38C84 -40 106 -24 106 -6" stroke="#A060B2" stroke-width="10" fill="none" stroke-linecap="round"/>
  <path d="M-8 -50L26 -30M-4 -28L30 -48" stroke="${C.marigold}" stroke-width="8" stroke-linecap="round"/><path d="M-46 -74Q-4 -96 34 -74L32 -92Q-6 -112 -44 -92Z" fill="${C.marigold}"/></g>`

const SHOE_Y = 466
const footrest = `${cut.rect(-318, 490, 636, 22, 11, P.chrome, { sh: 5 })}<rect x="-300" y="495" width="560" height="5" rx="2.5" fill="#fff" opacity=".7"/>`

/** Dede's head without the beard, for his portrait: what lies behind the hair and what lies in front of it. */
export const portraitHead = (curls: number): [string, string] => [
  `${head()}<g transform="translate(0 -98)">${face('cheeky', 1.5)}</g>${[-1, 1].map(s => `<g transform="translate(${s * 40} -142) scale(${s} 1)">${brow()}</g>`).join('')}${curls > 2 ? topCurl : ''}`, sideburns + moustache(curls),
]

/** Şükrü Dede: whole and enormous, in the barber's chair. The beard lies between `body` and `front`. */
export class Dede {
  readonly body: Sprite; readonly head: Sprite; readonly front: Sprite
  private face: Sprite; private brows: Sprite[]; private stash: Sprite; private mouthArt: Sprite; private top: Sprite
  private shoes: Sprite[]; private arm: Sprite
  curls = 0
  /** 1 … 0 while a laugh dies down. */
  private laughing = { v: 0 }
  private laughs = 0
  constructor(private g: Game) {
    g.defs(GOWN_CLIP)
    this.body = g.add('', { layer: 'back' })
    g.add(chair(), { parent: this.body, inert: true })
    g.add(gown(), { parent: this.body, inert: true })
    g.add(footrest, { parent: this.body, inert: true })
    this.shoes = [-1, 1].map(s => g.add(shoe(s), { parent: this.body, inert: true, x: s * 176, y: SHOE_Y }))
    this.arm = g.add('', { parent: this.body, inert: true })
    this.head = g.add(head(), { layer: 'back' })
    this.face = g.add(face('smile', 1.5), { parent: this.head, x: 0, y: -98 })
    this.brows = [-1, 1].map(s => g.add(brow(), { parent: this.head, x: s * 40, y: -142, sx: s, sy: 1 }))
    this.top = g.add(topCurl, { parent: this.head, sx: 0, sy: 0 })
    this.front = g.add('', { inert: true })
    g.add(sideburns, { parent: this.front })
    this.mouthArt = g.add('', { parent: this.front })
    this.stash = g.add(moustache(0), { parent: this.front })
    g.onLayout(() => {
      const b = layout(g).beard, c = layout(g).comb, side = Math.sign(c.x - b.x), hx = (c.x - b.x) / b.s, hy = (c.y - b.y) / b.s
      for (const s of [this.body, this.head, this.front]) { s.stop(); s.at(b.x, b.y); s.scale = b.s }
      this.arm.draw(cut.stroke(`M${side * 214} 150C${side * 262} 90 ${hx + side * 40} 60 ${hx + side * 6} ${hy + 40}`, P.gown, 62) + `<path d="M${side * 226} 96C${side * 246} 70 ${hx + side * 30} 52 ${hx + side * 8} ${hy + 50}" stroke="${P.gownStripe}" stroke-width="14" fill="none" stroke-linecap="round"/>`)
    })
    g.tick((_dt, t) => {
      const b = layout(g).beard, breath = Math.sin(t * 1.9) * 1.6, jolly = Math.abs(Math.sin(t * 15)) * 9 * this.laughing.v
      this.head.y = this.front.y = b.y + (breath - jolly) * b.s
      this.brows.forEach((s, i) => { s.y = -142 - Math.max(0, Math.sin(t * 0.9 + i * 2.4) - 0.86) * 60 - jolly * 0.8 })
    })
  }
  /** Any new feeling ends a laugh. */
  mood(m: Mood, look?: [number, number]): void {
    this.laughs++
    if (this.laughing.v) { this.g.clock.stop(this.laughing); this.laughing.v = 0; this.mouthArt.draw('') }
    this.face.draw(face(m, 1.5, { look }))
  }
  /** "Keh keh keh": shoulders, moustache and eyebrows all laugh. */
  laugh(sec = 0.9): void {
    const { g } = this
    this.mood('joy'); this.mouthArt.draw(mouth(1)); void this.mouthArt.squash(0.3)
    g.sfx('keh', { pitch: g.rnd.float(0.94, 1.06) })
    this.laughing.v = 1
    const n = this.laughs
    void this.stash.wobble(5)
    void g.tween(this.laughing, { v: 0 }, { d: sec, ease: 'in' }).then(() => { if (n === this.laughs) { this.mouthArt.draw(''); this.mood('smile') } })
  }
  setCurls(n: number): void {
    if (n === this.curls) return
    this.curls = n
    this.stash.draw(moustache(n)); void this.stash.squash(-0.25)
    void this.top.to({ scale: n > 2 ? 1 : 0 }, { d: 0.5, ease: 'back' })
    this.g.sfx('slideUp', { pitch: 1 + n * 0.12 })
  }
  /** A shoe that is touched squeaks and lifts its toe. */
  tickle(b: Pt): boolean {
    const i = b.x < 0 ? 0 : 1, x = Math.abs(b.x) - 176, s = this.shoes[i]
    if (x < -62 || x > 122 || b.y < SHOE_Y - 104 || b.y > SHOE_Y + 44) return false
    this.g.sfx('squeak', { pitch: i ? 1.15 : 0.9 })
    void s.to({ rot: i ? -20 : 20 }, { d: 0.1 }).then(() => s.to({ rot: 0 }, { d: 0.6, ease: 'elastic' }))
    void s.hop(16, 0.24)
    return true
  }
  twitch(): void { void this.stash.wobble(8) }
  /** The chair, the gown and the shoes feel it when something big is pulled. */
  strain(v: number): void { this.shoes.forEach((s, i) => { s.y = SHOE_Y - v * 52; s.rot = (i ? -1 : 1) * v * 16 }) }
  jolt(): void { for (const s of this.shoes) void s.hop(26, 0.3); void this.body.squash(0.03) }
}
