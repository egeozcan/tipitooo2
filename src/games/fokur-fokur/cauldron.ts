import { cut, el, heart, mix, setMarkup, type Game, type Pt, type Sprite } from '../../kit'
import { RASCALS, type Kind, type Rascal } from './ingredient-art'
import { P, SOUP } from './palette'
import { GIRTH, MOUTH, SOUP_RX, SOUP_RY, SOUP_Y, bandArt, flameArt, foamArt, frostArt, hearthArt, hollowArt, littleLid, potBack, potFace, potFront, potPatch, potRim, soupArt, spillArt, type PotMood } from './pot-art'
import { puffArt } from './scenery'
import { spoonArt } from './people-art'
import type { Tune } from './tune'

export type Habits = Record<Rascal, number>
const none = (): Habits => ({ trumpet: 0, top: 0, ice: 0, balloon: 0, feather: 0 })
let pots = 0

export interface CauldronOpts {
  /** 1 for the big one. */
  size: number
  /** Layer for the pot and for what floats above it. */
  parent: Sprite; air: Sprite
  tune: Tune
  /** A little pot: lid with its first ingredient as the knob, ribbon in the colour of its soup. */
  little?: { knob: Kind | null; band: string | null }
}

/**
 * A copper pot with a face. Every rascal gives it a habit, and each habit has a channel of its own, so that any mix works:
 * trumpet = steam rings, top = the face slides round, ice = sideways shiver and frost, balloon = height, feather = rocking.
 */
export class Cauldron {
  /** Stands on the ground. */
  readonly sprite: Sprite
  /** Shivers, rocks and floats; pops and squashes live on it, too. */
  readonly rig: Sprite
  /** Whoever bobs in the soup stands in here, cut off at the surface. */
  readonly bobs: SVGGElement
  /** The darkness inside an empty pot, behind its front rim; whoever hides in there stands in it. */
  readonly hollow: SVGGElement
  /** How strongly each habit is wanted, 0…1, and how strong it is now. */
  readonly want = none()
  readonly amp = none()
  readonly little: boolean
  /** Tipped over to one side, in degrees. Something round rolls while it tips, and is lifted to pour. */
  tilt = 0
  private readonly lid: Sprite | null = null
  private readonly fire: Sprite | null = null
  private readonly jet: Sprite
  private mood: PotMood = 'smile'; private shownMood = ''
  private glance: PotMood | null = null; private glanceFor = 0
  private phase = { top: 0, ice: 0, balloon: 0, feather: 0, toot: 0 }
  private face: SVGGElement; private patch: SVGGElement; private frost: SVGGElement; private soup: SVGGElement; private eddy: SVGGElement
  private bubbles: SVGGElement[] = []
  private shownSoup = ''
  private homing = false
  private level = 1
  private wig: Sprite | null = null
  /** Cools the steam rings of the trumpet. */
  get freezing(): boolean { return this.amp.ice > 0.3 }

  constructor(private g: Game, private o: CauldronOpts) {
    const id = `fokur-fokur-pot${++pots}`
    this.little = !!o.little
    this.sprite = g.add('', { parent: o.parent, scale: o.size })
    if (!o.little) g.add(hearthArt(), { parent: this.sprite, y: 8, inert: true })
    this.jet = g.add([[-158, 14, 42], [158, 14, 42], [-86, 2, 56], [86, 2, 56], [0, 6, 62]].map(([x, y, r]) => `<g transform="translate(${x} ${y})">${puffArt(r, P.steam)}</g>`).join(''), { parent: this.sprite, inert: true, alpha: 0 })
    this.rig = g.add(this.markup(id), { parent: this.sprite })
    const find = (s: string) => this.rig.$<SVGGElement>(s)!
    this.bobs = find('.bobs'); this.hollow = find('.hollow'); this.face = find('.face'); this.patch = find('.patch'); this.frost = find('.frost'); this.soup = find('.soup'); this.eddy = find('.eddy')
    for (const [x, y] of [[-112, -14], [-58, 26], [20, -36], [128, 22], [-20, 2]]) {
      const b = el('g', { transform: `translate(${x} ${SOUP_Y + y}) scale(0)` }, find('.bubbles'))
      setMarkup(b, `<ellipse rx="17" ry="13" fill="#fff" opacity=".5"/><ellipse cx="-5" cy="-4" rx="6" ry="4" fill="#fff" opacity=".8"/>`)
      b.dataset.at = `${x} ${SOUP_Y + y}`; this.bubbles.push(b)
    }
    this.bobAt(0)
    if (o.little) this.lid = g.add(littleLid(o.little.knob), { parent: this.rig, y: MOUTH.y, inert: true })
    else this.fire = g.add([[-92, 66], [2, 50], [98, 60]].map(([x, h]) => `<g transform="translate(${x} 0)"><g class="flame">${flameArt(h)}</g></g>`).join(''), { parent: this.sprite, y: 16, inert: true })
    this.drawFace()
  }
  private markup(clip: string): string {
    const { little } = this.o
    return potBack() + soupArt(SOUP.water) + `<g class="hollow" visibility="hidden">${hollowArt()}</g><g class="bubbles"></g>${little ? '' : `<g class="spoon">${spoonArt()}</g>`} <g class="wake" opacity="0"><ellipse cy="${SOUP_Y + 10}" rx="74" ry="21" fill="none" stroke="#fff" stroke-width="7" opacity=".5"/></g>
      <clipPath id="${clip}"><path class="water"/></clipPath><g class="bobs" clip-path="url(#${clip})"></g><g class="foam" visibility="hidden">${foamArt()}</g><g class="belly">${potFront(0)}</g>${little?.band ? bandArt(little.band) : ''}
      <g class="patch" visibility="hidden">${potPatch()}</g><g class="face"></g>${potRim()}<g class="frost" opacity="0">${frostArt()}</g><g class="spill" visibility="hidden">${spillArt()}</g>`
  }

  /** Where whoever is in its soup looks out of it, left or right of the middle. */
  bobAt(x: number): void {
    const surface = SOUP_Y + 4
    this.rig.$('.water')!.setAttribute('d', `M-900 -1400H900V${surface}H${x + 66}Q${x} ${surface + 34} ${x - 66} ${surface}H-900Z`)
    this.rig.$('.wake')!.setAttribute('transform', `translate(${x} 0)`)
  }

  // ------------------------------------------------------------------ looks

  /** Its mood until something else happens. */
  feel(mood: PotMood): void { this.mood = mood }
  /** A short change of expression. */
  flash(mood: PotMood, sec = 0.6): void { this.glance = mood; this.glanceFor = sec; this.drawFace() }
  private drawFace(): void {
    const mood = this.glance ?? (this.amp.ice > 0.55 ? 'brr' : this.amp.feather > 0.5 ? 'joy' : this.mood)
    if (mood === this.shownMood) return
    this.shownMood = mood
    setMarkup(this.face, potFace(mood, this.little ? 3.1 : 2.4))
  }
  /** One size rounder, 0…4. */
  grow(tummy: number): void { setMarkup(this.rig.$('.belly')!, potFront(tummy)) }
  soupColour(colour: string): void {
    if (colour === this.shownSoup) return
    this.shownSoup = colour
    this.soup.firstElementChild!.setAttribute('fill', colour)
  }
  /** How full it is, 1 = to the brim. */
  fill(level: number): void {
    this.level = level
    const k = 0.3 + level * 0.7, e = this.soup.firstElementChild!
    e.setAttribute('rx', String(SOUP_RX * k)); e.setAttribute('ry', String(SOUP_RY * k)); e.setAttribute('cy', String(SOUP_Y + (1 - level) * 34))
    this.soup.setAttribute('opacity', level < 0.02 ? '0' : '1'); this.eddy.setAttribute('opacity', String(level > 0.9 ? 0.42 : 0))
  }
  get fullness(): number { return this.level }
  /** Foam climbs out of the soup, 0…1, and runs over the rim before it is too late. */
  foam(level: number): void {
    const heap = this.rig.$('.foam')!, spill = this.rig.$('.spill')!, over = Math.max(0, level * 1.9 - 0.9)
    heap.setAttribute('visibility', level > 0.03 ? 'visible' : 'hidden'); spill.setAttribute('visibility', over > 0.25 ? 'visible' : 'hidden')
    if (level > 0.03) heap.setAttribute('transform', `translate(0 ${(SOUP_Y + 18 - level * 34).toFixed(1)}) scale(${(0.35 + level * 0.8).toFixed(3)} ${(0.2 + level * 1.05).toFixed(3)})`)
    if (over > 0.25) spill.setAttribute('transform', `translate(0 ${(MOUTH.y + 24 * over - 20).toFixed(1)}) scale(1 ${Math.min(1, over).toFixed(3)})`)
  }
  /** Shows nothing but darkness inside, or the tin again. */
  darken(on: boolean): void { this.hollow.setAttribute('visibility', on ? 'visible' : 'hidden') }
  /** Rings round whoever bobs. */
  wake(on: boolean): void { this.rig.$('.wake')!.setAttribute('opacity', on ? '1' : '0') }

  // ------------------------------------------------------------------ performing

  /** All habits off. */
  quiet(): void { Object.assign(this.want, none()) }
  /** Does one thing now. `level` is how strongly it goes on afterwards. */
  act(kind: Kind, level = 1): void {
    if (kind === 'pea' || kind === 'carrot' || kind === 'tomato') {
      this.puff(SOUP[kind]); this.flash('wow', 0.35); void this.rig.squash(-0.1)
      this.g.sfx(kind === 'pea' ? 'pop' : kind === 'carrot' ? 'bubble' : 'squish', { pitch: this.little ? 1.5 : 1 })
      return
    }
    this.want[kind] = level
    this.amp[kind] = Math.max(this.amp[kind], level * 0.6)
    if (kind === 'trumpet') this.phase.toot = 1
    else if (kind === 'top') { this.g.sfx('whoosh', { pitch: this.little ? 1.6 : 1.1, vol: 0.7 }); void this.rig.squash(0.08) }
    else if (kind === 'ice') this.g.sfx('rustle', { pitch: this.little ? 1.5 : 1.1 })
    else if (kind === 'balloon') { this.g.sfx('slideUp', { pitch: this.little ? 1.2 : 0.7, vol: 0.7 }); void this.rig.squash(0.14) }
    else { this.g.sfx(this.little ? 'minik-kikir' : 'kikir'); this.flash('joy', 0.7) }
  }
  /** A point on it in stage units. */
  at(x: number, y: number): Pt {
    const a = (this.rig.rot * Math.PI) / 180, k = this.sprite.scale
    return { x: this.sprite.x + (this.rig.x + x * Math.cos(a) - y * Math.sin(a)) * k, y: this.sprite.y + (this.rig.y + x * Math.sin(a) + y * Math.cos(a)) * k }
  }
  /** And back: a stage point as the pot sees it. */
  local(p: Pt): Pt {
    const a = (-this.rig.rot * Math.PI) / 180, k = this.sprite.scale, x = (p.x - this.sprite.x) / k - this.rig.x, y = (p.y - this.sprite.y) / k - this.rig.y
    return { x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a) }
  }
  get mouth(): Pt { return this.at(0, MOUTH.y) }
  /** Things above a little pot are a bit bigger than its size says, or nobody could read them. */
  private get airScale(): number { return this.little ? this.sprite.scale * 1.5 : 1 }

  /** A coloured puff of steam. */
  puff(colour: string): void {
    const m = this.mouth, k = this.airScale
    for (const [i, [dx, r]] of [[-62, 40], [60, 46], [0, 62]].entries()) {
      const s = this.g.add(puffArt(r, i === 1 ? mix(colour, '#ffffff', 0.35) : colour), { parent: this.o.air, x: m.x + dx * 0.4 * k, y: m.y, scale: 0.3 * k, inert: true })
      void s.to({ x: m.x + dx * k, y: m.y - (120 + i * 26) * k, scale: 1.1 * k }, { d: 0.55 })
      void s.to({ alpha: 0 }, { d: 0.4, delay: 0.4 + i * 0.05 }).then(() => s.remove())
    }
  }
  /** One toot: a ring of steam, or one that freezes and falls. */
  toot(loud: number): void {
    const { g } = this, m = this.at(0, MOUTH.y - 20), k = this.airScale, cold = this.freezing
    this.flash('toot', 0.3); void this.rig.squash(0.05 + 0.1 * loud)
    g.sfx('melodi-duut', { pitch: (this.little ? 1.9 : 0.85) * g.rnd.float(0.95, 1.06), vol: (this.little ? 0.55 : 0.35 + 0.5 * loud) })
    const art = cold ? `<ellipse rx="52" ry="23" fill="none" stroke="${P.iceDark}" stroke-width="20"/><ellipse rx="52" ry="23" fill="none" stroke="${P.frost}" stroke-width="12"/><path d="M-50 -6A52 23 0 0 1 -10 -23" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>`
      : `<ellipse rx="52" ry="23" fill="none" stroke="${P.steam}" stroke-width="19"/><path d="M-50 8A52 23 0 0 0 44 13" stroke="${mix(P.steam, P.hill1, 0.45)}" stroke-width="6" fill="none" stroke-linecap="round"/>`
    const s = g.add(art, { parent: this.o.air, x: m.x, y: m.y, scale: 0.35 * k, inert: true })
    if (!cold) {
      void s.to({ x: m.x + g.rnd.float(-26, 26) * k, y: m.y - g.rnd.float(190, 250) * k, scale: (1.1 + 0.5 * loud) * k }, { d: 1.25 })
      void s.to({ alpha: 0 }, { d: 0.5, delay: 0.75 }).then(() => s.remove())
      return
    }
    // Tın tın tın: it turns to ice in mid-air and hops away over the grass.
    const side = g.rnd.chance(0.5) ? 1 : -1, land = this.sprite.y + 6
    void (async () => {
      await s.to({ y: m.y - 120 * k, scale: 1.15 * k }, { d: 0.38 })
      this.g.sfx('sparkle', { pitch: 1.5, vol: 0.5 })
      void s.to({ x: m.x + side * 330 * k, rot: side * 340 }, { d: 1.3, ease: 'linear' })
      for (const d of [0.47, 0.84, 1.1]) g.after(d, () => this.o.tune.tin(1 + d * 0.5, this.little ? 0.5 : 0.9))
      await s.to({ y: land }, { d: 1.3, ease: 'bounce' })
      await s.to({ alpha: 0 }, { d: 0.25 }); s.remove()
    })()
  }
  /** A heart of steam: it feels better. */
  sigh(): void {
    const m = this.mouth, s = this.g.add(cut.path(heart(64), P.steam, { sh: 7 }) + `<path d="M-36 -28C-30 -42 -16 -42 -10 -32" stroke="${P.raspberryLight}" stroke-width="8" stroke-linecap="round" fill="none"/>`, { parent: this.o.air, x: m.x, y: m.y, scale: 0.2, inert: true })
    this.g.noise({ from: 700, to: 1700, dur: 0.7, attack: 0.3, vol: 0.14, q: 0.7 })
    void s.to({ scale: 1.25 }, { d: 0.8, ease: 'back' }); void s.to({ x: m.x + 34, y: m.y - 190 }, { d: 1.9 })
    s.idle('sway', 2, 1.4)
    void s.to({ alpha: 0 }, { d: 0.5, delay: 1.5 }).then(() => s.remove())
  }
  /** It drilled into a cloud and wears the rest as a wig. */
  wearWig(on: boolean): void {
    if (!on) {
      const w = this.wig
      this.wig = null
      if (w) { void w.to({ y: w.y - 90, scale: 0.4, alpha: 0 }, { d: 0.3 }).then(() => w.remove()); this.puff(P.steam) }
      return
    }
    if (this.wig) return
    const curl = (x: number, y: number, r: number) => `<g transform="translate(${x} ${y})">${cut.circle(0, 0, r, P.steam, { sh: 5 })}<path d="M${-r * 0.5} ${r * 0.1}a${r * 0.45} ${r * 0.45} 0 1 1 ${r * 0.5} ${r * 0.4}" fill="none" stroke="${P.tin}" stroke-width="6" stroke-linecap="round"/></g>`
    this.wig = this.g.add([[-96, -60, 46], [96, -60, 46], [-50, -96, 52], [50, -98, 54], [0, -62, 62], [-164, -26, 42], [164, -26, 42], [-208, 18, 36], [208, 18, 36]].map(([x, y, r]) => curl(x, y, r)).join(''), { parent: this.rig, y: MOUTH.y - 10, scale: 0.1, inert: true })
    void this.wig.to({ scale: 1 }, { d: 0.45, ease: 'back' })
    this.g.sfx('squish', { pitch: 1.4 }); this.flash('cheeky', 1.4)
  }
  /** After a spin: turns its face to the front without dawdling, and resolves when it is there. */
  async faceUs(): Promise<void> { this.homing = true; await this.g.until(() => this.phase.top < 0.01); this.homing = false }
  get wigged(): boolean { return !!this.wig }
  /** Opens (1) or closes (0) the lid of a little pot. */
  lift(open: number): void { void this.lid?.to({ rot: open * 32, x: open * 92, y: MOUTH.y - open * 66 }, { d: 0.25, ease: 'back' }) }

  // ------------------------------------------------------------------ every frame

  /** `tape` is the time of the world, which runs backwards when somebody stirs backwards. */
  update(dt: number, tape: number, eddy: number): void {
    const { amp, want, phase } = this, k = this.sprite.scale || 1
    for (const r of RASCALS) amp[r] += (want[r] - amp[r]) * Math.min(1, dt * (want[r] > amp[r] ? 12 : 5))
    if (this.glanceFor > 0 && (this.glanceFor -= dt) <= 0) this.glance = null
    this.drawFace()
    // Toot, toot: often when it performs, now and then when it only can't help it.
    if (amp.trumpet > 0.08) { phase.toot += dt * (amp.trumpet > 0.5 ? 2.6 : 0.62); if (phase.toot >= 1) { phase.toot %= 1; this.toot(amp.trumpet) } }
    phase.ice += dt * 52; phase.feather += dt * 9.5; phase.balloon += dt * 4
    // The face goes on round until it is in front again.
    if (want.top > 0.02 || phase.top % 360 > 0.01) {
      const was = phase.top
      phase.top += dt * 430 * Math.max(this.homing ? 1.3 : 0.3, amp.top)
      if (want.top < 0.02 && Math.floor(phase.top / 360) > Math.floor(was / 360)) phase.top = 0
    }
    this.slide(this.face, phase.top, -112); this.slide(this.patch, phase.top + 180, -100)
    const big = this.little ? 1.6 : 1, high = amp.balloon * (this.little ? 46 / k : 70)
    this.rig.x = (Math.sin(phase.ice) * 6.5 * amp.ice * (this.little ? 1 / k : 1))
    this.rig.y = -high + Math.sin(phase.balloon) * 7 * amp.balloon / (this.little ? k : 1)
    this.rig.rot = Math.sin(phase.feather) * 8 * amp.feather * big
    if (this.tilt) { const a = (this.tilt * Math.PI) / 180; this.rig.rot += this.tilt; this.rig.x -= Math.sin(a) * 110; this.rig.y -= (1 - Math.cos(a)) * 128 + Math.abs(Math.sin(a)) * (this.little ? 96 : 150) }
    this.jet.alpha = Math.min(1, amp.balloon * 1.6); this.jet.y = -high * 0.5; this.jet.sy = Math.max(0.05, Math.min(1, high / 70))
    this.frost.setAttribute('opacity', String(+Math.min(1, amp.ice * 1.5).toFixed(2)))
    if (this.level > 0.9) this.eddy.setAttribute('transform', `rotate(${eddy.toFixed(1)})`)
    this.bubbles.forEach((b, i) => {
      // Each bubble swells for most of its time and bursts at the end; run backwards, it un-bursts.
      const t = (((tape * 0.55 + i * 0.37) % 1) + 1) % 1, s = this.level < 0.9 ? 0 : t < 0.85 ? t * 1.15 : t < 0.92 ? 1.25 : 0
      b.setAttribute('transform', `translate(${b.dataset.at}) scale(${s.toFixed(2)})`)
    })
    if (this.fire) this.fire.art.querySelectorAll('.flame').forEach((f, i) => f.setAttribute('transform', `scale(${(1 + Math.sin(tape * 9 + i * 2) * 0.07).toFixed(3)} ${(1 + Math.sin(tape * 11 + i * 1.7) * 0.15).toFixed(3)}) skewX(${(Math.sin(tape * 7 + i) * 6).toFixed(1)})`))
  }
  /** Puts something on the round belly, `deg` degrees from the front. */
  private slide(e: SVGGElement, deg: number, y: number): void {
    const a = (deg * Math.PI) / 180, c = Math.cos(a), seen = c > 0.03
    e.setAttribute('visibility', seen ? 'visible' : 'hidden')
    if (seen) e.setAttribute('transform', `translate(${(Math.sin(a) * GIRTH).toFixed(1)} ${(y - 14 * (1 - c)).toFixed(1)}) scale(${c.toFixed(3)} 1)`)
  }
  remove(): void { this.sprite.remove() }
}
