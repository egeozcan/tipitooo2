import { cut, darken, el, lighten, type Game, type Mood, type Sprite } from '../../kit'
import { Actor } from './actor'
import { lolly, newspaper } from './costume'
import { silhouette } from './figure'
import { BATHER_SIZE, deckSpots } from './layout'
import { P } from './palette'
import type { State } from './plan'
import { BATHERS, type Who } from './rig'
import type { World } from './world'

type Bather = (typeof BATHERS)[number]
const CANOPY: Record<Bather, string> = { amca: P.coral, defne: P.sun, hanim: P.magenta }
const soup = cut.path('M-44 -22Q0 -12 44 -24C50 0 52 18 46 42Q40 52 36 38Q30 26 25 40Q18 62 12 40Q6 28 0 42Q-8 58 -13 40Q-20 26 -26 42Q-34 58 -38 40Q-52 14 -44 -22Z', '#C9CDD3', { sh: 3 }) + `<path d="M-34 -6Q-18 4 -6 -2M8 -3Q22 4 36 -6M-34 8Q-20 18 -6 11M8 11Q22 18 36 8" stroke="#8F96A3" stroke-width="3.500" fill="none" stroke-linecap="round"/>`
/** An umbrella whose handle is held at 0,0. Through the hole shines the sky. */
const umbrella = (who: Bather, open: number, hole: { who: Who; state: State } | null) => {
  const c = CANOPY[who], r = 66
  if (open < 0.5) return `<path d="M0 8V-96" stroke="${P.navy}" stroke-width="5" stroke-linecap="round"/>${cut.path('M-9 -36Q-12 -70 0 -104Q12 -70 9 -36Q0 -28 -9 -36Z', c, { sh: 3 })}`
  const shape = `M${-r} -66C${-r + 4} -112 -34 -128 0 -128C34 -128 ${r - 4} -112 ${r} -66Q${r * 0.66} -82 ${r * 0.33} -66Q0 -82 ${-r * 0.33} -66Q${-r * 0.66} -82 ${-r} -66Z`
  const cutOut = (d: number, c2: string) => hole ? `<g transform="translate(${4 + d} ${-97 + d}) scale(.37)${hole.state.flip ? ' rotate(180)' : ''}">${silhouette(hole.who, hole.state.pose, c2, 6)}</g>` : ''
  return `<path d="M0 8V-120" stroke="${P.navy}" stroke-width="5" stroke-linecap="round"/><path d="M0 8Q0 16 8 14" stroke="${P.navy}" stroke-width="5" fill="none" stroke-linecap="round"/>${cut.path(shape, c, { sh: 3 })}<path d="M${-r * 0.33} -66C-20 -110 -8 -126 0 -128C8 -126 20 -110 ${r * 0.33} -66Q0 -82 ${-r * 0.33} -66Z" fill="${lighten(c, 0.35)}"/>${cutOut(0, darken(c, 0.35))}${cutOut(2.5, '#D3F5F3')}<circle cy="-130" r="4.500" fill="${P.navy}"/>`
}
const glass = `${cut.path('M-12 -30C-10 -18 -8 -14 -8 -8C-8 0 -12 4 -12 10H12C12 4 8 0 8 -8C8 -14 10 -18 12 -30Z', '#FFFFFF', { sh: 2 })}<path d="M-9 -22C-8 -16 -6 -12 -6 -8C-6 0 -9 3 -9 8H9C9 3 6 0 6 -8C6 -12 8 -16 9 -22Z" fill="${P.tea}"/><ellipse cy="12" rx="17" ry="4" fill="${P.cream}"/>`

/** Three people who only wanted to sit in the sun. */
export class Folk {
  readonly actor: Actor
  private readonly prop: Sprite; private readonly brolly: Sprite; private readonly drips: SVGGElement
  /** How wet: 1 = dripping. */
  wet = 0
  /** In the queue or on the tower: the deck routine stops. */
  away = false
  private lookingUp = false
  private ducked = 0
  private readonly phase: number

  constructor(private g: Game, private world: World, readonly who: Bather, private index: number, private tapped: (a: Actor) => boolean) {
    this.actor = new Actor(g, world, who, world.deckSlot, this.deck)
    this.phase = index * 1.7
    this.prop = g.add('', { parent: this.actor.sprite }); this.brolly = g.add('', { parent: this.actor.sprite, inert: true })
    this.drips = el('g', {}, this.actor.sprite.art)
    for (let i = 0; i < 6; i++) el('path', { d: 'M0 -7Q7 3 0 6Q-7 3 0 -7Z' }, this.drips)
    this.actor.sprite.setHit([-86, -88, 172, 176])
    g.tap(this.actor.sprite, () => this.duck())
    this.rest()
  }
  /** Its place on the deck, measured on the glass so that it is always big enough to touch. */
  deck = (): { x: number; y: number; s: number } => {
    const cam = this.world.rest, p = deckSpots(this.g.portrait)[this.index], s = BATHER_SIZE / cam.s
    const q = this.world.toColumn(p, cam)
    // The water line is further down while the sheets are apart: they stay beside the pool.
    return { x: q.x, y: q.y - 80 * s + this.world.waterY - 200 * (this.world.waterY / this.world.gap), s }
  }
  /** Everything as on a quiet morning. */
  rest(): void {
    this.lookingUp = false; this.away = false
    this.fold(0)
    this.actor.fig.topping('').wear(this.who).express('smile')
    this.actor.act(this.who === 'amca' ? 'hold' : 'stand', 0.2)
    this.carry('own')
  }
  carry(what: 'own' | 'soup' | 'glass' | null): void {
    const own = this.who === 'amca' ? `<g transform="translate(0 6)">${newspaper}</g>` : this.who === 'defne' ? `<g transform="translate(26 30) rotate(8)">${lolly(0.95)}</g>` : ''
    this.prop.draw(what === 'own' ? own : what === 'soup' ? `<g transform="translate(0 10)">${soup}</g>` : what === 'glass' ? `<g transform="translate(${this.who === 'defne' ? 46 : 62} ${this.who === 'defne' ? -22 : -62})">${glass}</g>` : '')
    this.prop.at(0, 0); this.prop.alpha = 1; this.prop.rot = 0
  }
  /** Where the lolly starts from, in column units. */
  get hand(): { x: number; y: number } { const a = this.actor.at; return { x: a.x + 26 * a.s, y: a.y + 10 * a.s } }
  mood(m: Mood, look: [number, number] = [0, 0]): void { this.actor.fig.express(m, look) }

  private duck(): void {
    if (this.tapped(this.actor)) return
    this.g.sfx('squeak', { pitch: [0.7, 1.5, 1.1][this.index] })
    if (this.away) { this.shakeOff(); return }
    this.ducked = 1
    void this.actor.sprite.squash(0.34)
    this.mood('wow', this.lookingUp ? [0, -1] : [0, 0])
  }
  /** Somebody who waits in a queue hops and shakes the water off, like a dog. */
  shakeOff(): void {
    const { g, actor: a } = this, p = a.glass()
    void a.sprite.hop(24, 0.34); void a.sprite.wobble(16)
    this.mood('joy'); this.ducked = 1.2
    g.burst(p.x, p.y - 20, { n: this.wet > 0.04 ? 14 : 5, shape: 'drop', colors: this.world.pool.splashColours(), power: 330, angle: -90, spread: 170, gravity: 900, life: 0.6, size: 15 })
    this.wet *= 0.6
  }
  /** Something enormous hangs in the sky. */
  gaze(): void { this.lookingUp = true; this.mood('wow', [0, -1]); if (this.who !== 'amca') this.actor.act('stand') }
  startle(): void { void this.actor.sprite.hop(40, 0.4); this.mood('wow'); if (this.who !== 'amca') this.actor.act('cheer') }
  shelter(hole: { who: Who; state: State } | null): void {
    if (this.who === 'amca') this.carry(null)
    this.actor.act('hold')
    this.brolly.draw(umbrella(this.who, 1, hole)); this.place(); this.brolly.sx = 0.15; this.brolly.alpha = 1
    void this.brolly.to({ sx: 1 }, { d: 0.4, ease: 'elastic' })
    this.g.sfx('whoosh', { pitch: 1.2 + this.index * 0.15 })
  }
  /** Shut the umbrella (0.5) or put it away (0). */
  fold(open: 0 | 0.5): void {
    if (open) { this.brolly.draw(umbrella(this.who, 0, null)); void this.brolly.squash(-0.15) } else this.brolly.draw('')
  }
  private place(): void { this.brolly.at(this.who === 'defne' ? 22 : 30, this.who === 'defne' ? 26 : 2) }
  /** Foooş. */
  drench(): void {
    this.wet = 1; this.lookingUp = false
    void this.actor.sprite.squash(0.45)
    this.mood(this.who === 'amca' ? 'grumpy' : this.who === 'defne' ? 'joy' : 'sad')
    this.actor.act('bow', 0.1)
    this.g.after(0.5, () => { if (!this.away) this.actor.act(this.who === 'amca' ? 'hold' : 'stand') })
  }
  surrender(): void { this.lookingUp = true; this.actor.act('cheer'); this.mood('sleepy') }

  tick(dt: number, now: number): void {
    const t = now + this.phase, a = this.actor
    if (this.ducked > 0 && (this.ducked -= dt * 1.4) <= 0 && !this.lookingUp) this.mood('smile')
    if (!this.away) {
      a.tilt = Math.sin(t * 1.1) * 1.6
      a.up = this.ducked > 0 ? -Math.sin(Math.min(1, this.ducked) * Math.PI) * 14 : Math.abs(Math.sin(t * 1.5)) * 1.5
      this.prop.y = Math.sin(t * 2.1) * 2
    }
    this.wet = Math.max(0, this.wet - dt * 0.06)
    // Water runs down in little beads.
    this.drips.style.display = this.wet > 0.04 ? '' : 'none'
    if (this.wet <= 0.04) return
    this.drips.setAttribute('fill', this.world.pool.isTea ? P.tea : '#7FE0E6')
    ;[...this.drips.children].forEach((bead, i) => {
      const u = (now * (0.5 + (i % 3) * 0.14) + i * 0.37) % 1
      bead.setAttribute('transform', `translate(${[-26, 18, -8, 30, -34, 8][i]} ${(-62 + u * 132).toFixed(1)})`)
      bead.setAttribute('opacity', (Math.sin(u * Math.PI) * Math.min(1, this.wet * 4)).toFixed(2))
    })
  }
}
