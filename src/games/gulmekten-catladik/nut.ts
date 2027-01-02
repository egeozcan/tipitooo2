import { el, setMarkup, type Game, type Pt, type Sprite, type TweenOpts } from '../../kit'
import { artOf, nutMarkup, REST, type Kind, type NutArt, type Pose } from './nut-art'
import { P } from './palette'
import { WAITING, type Mood } from './rules'
import { crack, laughOut, pfff, shutDown, yawn } from './sound'

/** What a nut expects from the one that is being carried towards it. */
export type Omen = 'giggle' | 'yawn' | 'friend' | null

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
/** How a nut sits still in each mood. Ceviz and Dede sulk instead of looking neutral. */
const STILL: Record<Mood, Partial<Omit<Pose, 'eyes'>>> = {
  shut: { open: 0, puff: 0, wave: 0, smile: -0.15, lidL: 0, lidR: 0, browL: 0, browR: 0, cry: 0 },
  laugh: { open: 1, puff: 0, wave: 0, smile: 1, lidL: 0, lidR: 0, browL: 0.35, browR: 0.35, cry: 0 },
  sleep: { open: 0, puff: 0, wave: 0, smile: 0.1, lidL: 1, lidR: 1, browL: 0, browR: 0, cry: 0 },
  sad: { open: 0, puff: 0, wave: 0, smile: -1, lidL: 0.1, lidR: 0.1, browL: 1, browR: 1 },
  calm: { open: 0, puff: 0, wave: 0, smile: 0.8, lidL: 0.16, lidR: 0.16, browL: 0.75, browR: 0.75, cry: 0 },
}

/**
 * One nut: its art, its face and its acting. Everything here is show; who sits where and who ought to laugh is
 * decided by the board. A newer mood always interrupts the older one, so nothing stacks when a child mashes.
 */
export class Nut {
  readonly sprite: Sprite
  readonly pose: Pose = { ...REST }
  /** Whole-body acting on top of the sprite's own position. Scales from the feet. */
  readonly body = { x: 0, y: 0, rot: 0, sx: 1, sy: 1, lift: 0 }
  /** Hollow 0 … 5, or WAITING on the counter at place `slot`. */
  seat = WAITING
  slot = 0
  mood: Mood
  /** The mood it is on its way to, and when it arrives (game time). */
  going: Mood | null = null
  until = 0
  /** Ceviz: how many neighbours make him laugh (or sleep, for Leblebi at night). */
  pull = 0
  omen: Omen = null
  /** Where the eyes go, in stage units. */
  watch: Pt | null = null
  /** Until then its eyes are its own. */
  looksRound = 0
  /** Direction towards the laughter this nut would love to hear, or null. */
  strain: Pt | null = null
  /** Kestane leans on Fındık: direction. */
  lean = 0
  /** Fındık smiles while his scarf warms her. */
  cosy = false
  /** Holds its laugh in, out of respect: Leblebi beside a crying Kestane. */
  muffled = false

  /** Has reached its first place and can be taken. */
  arrived = false

  private art: NutArt
  private root: SVGGElement
  private refs = new Map<string, Element[]>()
  private seen = new Map<string, string>()
  private run = 0
  private t: number
  private loud = 0
  private eyesX = 0; private eyesY = 0
  private flap = 0; private flapV = 0; private lastX = 0
  /** Swelling of the cheeks on top of whatever the face is doing. */
  private extra = { puff: 0 }
  private nextPfff = 0
  private nextTear = 0
  private feet: number

  constructor(readonly g: Game, readonly kind: Kind, readonly look = 0, parent?: Sprite) {
    this.art = artOf(kind, look)
    this.feet = kind === 'leblebi' ? 56 : 64
    this.mood = kind === 'leblebi' ? 'laugh' : kind === 'badem' ? 'sleep' : kind === 'kestane' ? 'sad' : 'shut'
    this.t = (this.feet * 7 + look * 3.1 + kind.length * 1.7) % 9
    this.sprite = g.add(`<ellipse class="ground" cy="${this.feet}" rx="66" ry="13" fill="#2b2657" opacity=".18"/><g class="rig">${nutMarkup(kind, {}, look)}</g>`, { hit: 82, ...(parent && { parent }) })
    this.root = this.sprite.$<SVGGElement>('.rig')!
    for (const e of this.sprite.art.querySelectorAll('[class]')) {
      const k = e.getAttribute('class')!
      this.refs.set(k, [...(this.refs.get(k) ?? []), e])
    }
    Object.assign(this.pose, this.still(this.mood))
    const off = g.tick(dt => { if (this.sprite.removed) off(); else if (this.sprite.visible) this.step(dt) })
    this.step(0.001)
  }
  /** Something on its head, moving along with it. '' takes it off. */
  wear(art: string): void {
    this.hat ??= el('g', {}, this.root)
    setMarkup(this.hat, art)
  }
  private hat: SVGGElement | null = null
  get stubborn(): boolean { return this.kind === 'ceviz' || this.kind === 'dede' }

  /** The resting pose of a mood, with the small differences between the nuts. */
  private still(m: Mood): Partial<Omit<Pose, 'eyes'>> {
    const p: Partial<Omit<Pose, 'eyes'>> = { ...STILL[m] }
    if (this.stubborn && m === 'shut') Object.assign(p, { browL: -0.55, browR: this.pull > 0 ? 1 : -0.55, smile: this.pull ? -0.1 : -0.7 })
    if (this.stubborn && m === 'laugh') Object.assign(p, { browL: 0.7, browR: 0.7 })
    if (this.kind === 'leblebi' && m === 'laugh' && this.pull) p.lidR = 1
    return p
  }

  /** Tween the face. */
  private aim(goal: Partial<Omit<Pose, 'eyes'>>, o: TweenOpts): void { void this.g.tween(this.pose, goal, o) }

  // ------------------------------------------------------------------ moods

  /** Change the mood without any fuss. */
  settle(m: Mood, d = 0.3): void {
    this.run++; this.going = null; this.mood = m
    this.aim(this.still(m), { d })
    void this.g.tween(this.body, { rot: 0, sx: 1, sy: 1, x: 0, y: 0 }, { d })
  }
  /** Only the brows, lids and lips of the present mood: the number of laughing neighbours has changed. */
  feel(pull: number): void {
    if (this.pull === pull) return
    const more = pull > this.pull
    this.pull = pull
    if (this.going) return
    this.aim(this.still(this.mood), { d: 0.45, ease: 'elastic' })
    if (this.stubborn && this.mood === 'shut') this.g.sfx('creak', { pitch: more ? 1.3 : 0.9, vol: 0.7 })
  }

  /**
   * The fight against the laughter, and losing it: glance, clamp, pfff, dead silence, ÇIT.
   * Resolves true at the crack, false when something newer came along.
   */
  async fight(sec: number, from: Pt | null, o: { onCrack?: () => void } = {}): Promise<void> {
    const { g, pose, body } = this, run = ++this.run, alive = () => run === this.run && !this.sprite.removed
    this.going = 'laugh'; this.until = g.clock.now + sec
    const hush = clamp(sec * 0.14, 0.1, 0.3), rest = sec - hush, gentle = this.kind === 'kestane' || this.kind === 'findik'
    const home = this.sprite.center(), side = from && from.x < home.x ? -1 : 1
    // It looks over, and quickly away again.
    this.watch = from
    void g.tween(body, { rot: side * 4, sx: 1, sy: 1, x: 0, y: 0 }, { d: rest * 0.12 })
    await g.wait(rest * 0.13); if (!alive()) return
    this.watch = { x: home.x - side * 400, y: home.y - 160 }
    void g.tween(body, { rot: -side * 5 }, { d: rest * 0.1 })
    await g.wait(rest * 0.1); if (!alive()) return
    // Lips pressed, cheeks filling up.
    const press = rest * 0.42, brow = this.stubborn ? 1 : gentle ? 0.5 : -0.7
    pose.eyes = gentle ? 'open' : 'tight'
    if (!gentle) g.tone({ wave: 'triangle', from: 190, to: 420, dur: press, vol: 0.09, vib: [22, 0.08] })
    this.aim({ puff: gentle ? 0.45 : 1, wave: gentle ? 2 : 7, smile: gentle ? 0.4 : 0.1, browL: brow, browR: brow, lidL: 0, lidR: 0, cry: 0 }, { d: press, ease: 'inOut' })
    void g.tween(body, { rot: 0, sx: 1.05, sy: 1.05 }, { d: press })
    await g.wait(press); if (!alive()) return
    // A bit escapes.
    if (gentle) g.sfx('hmm', { pitch: 1.7, vol: 0.5 })
    else {
      pfff(g, 1, this.stubborn ? 0.6 : 1)
      this.puffOut()
      pose.open = 0.1
    }
    void g.tween(body, { sx: 1.12, sy: 0.85, rot: side * 3 }, { d: rest * 0.12 })
    await g.wait(rest * 0.17); if (!alive()) return
    // Dead still, eyes wide.
    pose.eyes = 'open'; pose.open = 0
    this.aim({ wave: 0, puff: gentle ? 0.5 : 1.15, lidL: -0.1, lidR: -0.1, browL: 1, browR: 1 }, { d: 0.05 })
    void g.tween(body, { sx: 1, sy: 1, rot: 0 }, { d: rest * 0.1 })
    await g.wait(Math.max(0.05, this.until - g.clock.now)); if (!alive()) return
    this.burstOut(gentle)
    o.onCrack?.()
  }
  /** Little clouds from the corner of the mouth. */
  private puffOut(): void {
    const c = this.sprite.center(), k = this.sprite.scale * (this.kind === 'dede' ? 1.6 : 1)
    this.g.burst(c.x + 62 * k, c.y + 6 * k, { n: 5, shape: 'dot', colors: ['#ffffff', '#f3ecd9'], angle: -10, spread: 50, power: 230 * k, gravity: -60, life: 0.45, size: 15 * k })
  }
  private burstOut(gentle: boolean): void {
    const { g, pose, body } = this, c = this.sprite.center()
    this.going = null; this.mood = 'laugh'
    pose.eyes = 'joy'
    if (gentle) pose.open = 0.5
    else {
      crack(g, this)
      g.burst(c.x + 10, c.y - 6, { n: 9, shape: 'paper', colors: this.stubborn ? [P.ceviz, P.cevizDark, P.cevizMeat] : [P.shell, P.shellShade, P.kernel], power: 360, size: 13, life: 0.6 })
      g.fx.ring(c.x, c.y, 165, P.lit, 0.4)
    }
    body.sy = 1.16; body.sx = 0.92
    this.aim({ ...this.still('laugh'), open: 1 }, { d: 0.55, ease: 'elastic' })
    void g.tween(body, { sx: 1, sy: 1, rot: 0, x: 0, y: 0 }, { d: 0.5, ease: 'elastic' })
    this.laugh()
  }
  /** Laughs out loud for a moment, then shakes silently. */
  laugh(vol = 1): void {
    this.loud = 1.2
    laughOut(this.g, this, this.muffled ? vol * 0.4 : vol)
  }
  /** Out of breath: the shell comes down again. */
  calmDown(m: 'shut' | 'sad' | 'calm'): void {
    const { g, body } = this
    const wasOpen = this.mood === 'laugh' || this.going === 'laugh'
    this.settle(m, 0.38)
    this.loud = 0
    if (!wasOpen) return
    shutDown(g, this)
    body.sy = 0.9; body.sx = 1.06
    void g.tween(body, { sx: 1, sy: 1 }, { d: 0.7, ease: 'elastic', delay: 0.12 })
  }
  /** Yawns with a wide open shell, then sleeps. */
  async doze(sec: number, onYawn?: () => void): Promise<void> {
    const { g, pose, body } = this, run = ++this.run, alive = () => run === this.run && !this.sprite.removed
    this.going = 'sleep'; this.until = g.clock.now + sec; this.loud = 0
    pose.eyes = 'open'
    this.aim({ lidL: 0.6, lidR: 0.6, browL: 0.4, browR: 0.4, open: 0, puff: 0, wave: 0, cry: 0 }, { d: sec * 0.25 })
    await g.wait(sec * 0.25); if (!alive()) return
    yawn(g, this.kind === 'leblebi' ? 1.3 : 1)
    onYawn?.()
    this.aim({ lidL: 1, lidR: 1, open: 0.8 }, { d: sec * 0.25 })
    void g.tween(body, { sy: 1.1, sx: 0.95, rot: -4 }, { d: sec * 0.28 })
    await g.wait(sec * 0.45); if (!alive()) return
    this.aim(this.still('sleep'), { d: sec * 0.3 })
    void g.tween(body, { sy: 1, sx: 1, rot: 0 }, { d: 0.6, ease: 'back' })
    this.going = null; this.mood = 'sleep'
  }
  /** Kestane: laughter that isn't for her makes the tears spout. */
  weep(hard: boolean): void {
    this.settle('sad', 0.2)
    this.pose.eyes = 'open'
    this.pose.cry = hard ? 1 : 0.5
    this.aim({ cry: 0 }, { d: 0.5, delay: hard ? 2.4 : 0.9 })
    if (hard) { this.g.tone({ from: 700, to: 420, dur: 0.5, vol: 0.13, vib: [9, 0.05], wave: 'triangle' }); this.g.tone({ from: 640, to: 380, dur: 0.6, vol: 0.12, vib: [9, 0.05], wave: 'triangle', delay: 0.55 }) }
  }

  // ------------------------------------------------------------------ small reactions

  /** One beat of the tray playing itself. */
  beat(): void {
    const { g, body, pose } = this
    body.y = -13; body.sy = 1.07; body.sx = 0.96
    void g.tween(body, { y: 0, sy: 1, sx: 1 }, { d: 0.3, ease: 'bounce' })
    if (this.mood === 'laugh') this.loud = Math.max(this.loud, 0.3)
    else if (this.mood === 'sleep') { pose.bubble = 1.5; void g.tween(body, { rot: 5 }, { d: 0.1 }).then(() => g.tween(body, { rot: 0 }, { d: 0.4 })) }
    else if (this.stubborn) { pose.browL = pose.browR = -1.2; this.aim(this.still('shut'), { d: 0.35 }) }
    else if (this.kind !== 'kestane') { pose.open = 0.16; this.aim({ open: 0 }, { d: 0.16 }) }
  }
  /** Brows crash down. */
  glower(): void {
    Object.assign(this.pose, { browL: -1.5, browR: -1.5 })
    this.aim(this.still(this.mood), { d: 0.9, delay: 0.5, ease: 'inOut' })
    void this.sprite.squash(0.16)
  }
  /** Poked while it holds its laugh in: the cheeks swell even more and a bit escapes. Leaves the face to the fight. */
  bulge(loud = true): void {
    const { g, extra } = this
    extra.puff = 0.5
    void g.tween(extra, { puff: 0 }, { d: 0.7, ease: 'inOut' })
    void this.sprite.squash(-0.1)
    if (!loud || g.clock.now < this.nextPfff) return
    this.nextPfff = g.clock.now + 0.22
    pfff(g, 0.7, this.stubborn ? 0.6 : 1)
    this.puffOut()
  }
  /** Holds its breath together with everybody else: lips shut, eyes wide, not a sound. */
  gasp(): void {
    if (this.mood === 'laugh') this.settle('shut', 0.1)
    void this.g.tween(this.pose, { browL: 1, browR: 1, lidL: -0.1, lidR: -0.1, smile: -0.1 }, { d: 0.1 })
    this.pose.wave = 5
    this.aim({ wave: 0 }, { d: 0.9 })
    this.bulge(false)
  }
  /** Lips pressed tighter: closed today. */
  pressLips(): void {
    this.pose.wave = 6; this.pose.puff = 0.7
    this.aim({ wave: 0, puff: 0 }, { d: 0.9 })
    void this.sprite.squash(0.14)
  }
  /** Opens one eye and goes back to sleep, deeper. */
  peepEye(): void {
    this.pose.lidR = 0.25
    this.aim({ lidR: 1 }, { d: 0.5, delay: 0.9 })
    const way = this.body.rot > 0 ? -1 : 1
    void this.g.tween(this.body, { rot: way * 24 }, { d: 0.5, delay: 1.2, ease: 'back' }).then(() => this.g.tween(this.body, { rot: way * 7 }, { d: 0.5 }))
  }
  /** Fındık holds his scarf open. */
  offerScarf(sec = 1.1): void {
    this.aim({ hug: 1 }, { d: 0.35, ease: 'back' })
    this.aim({ hug: 0 }, { d: 0.35, delay: sec })
  }
  /** Looks left and right for somebody. */
  lookRound(): void {
    const c = this.sprite.center()
    this.looksRound = this.g.clock.now + 1
    this.watch = { x: c.x - 500, y: c.y }
    this.g.after(0.45, () => { this.watch = { x: c.x + 500, y: c.y } })
    this.g.after(1, () => { this.watch = null })
  }

  // ------------------------------------------------------------------ every frame

  private step(dt: number): void {
    this.t += dt
    this.loud = Math.max(0, this.loud - dt)
    const { t, body, pose } = this, p: Pose = { ...pose, phase: t, puff: Math.max(0, pose.puff + this.extra.puff) }
    const laughing = this.mood === 'laugh' && !this.going, asleep = this.mood === 'sleep' && !this.going
    let x = body.x, y = body.y - body.lift * 12, rot = body.rot, sx = body.sx, sy = body.sy

    // Eyes follow whatever matters right now, otherwise they wander a little.
    const c = this.watch && this.sprite.center()
    const wantX = this.watch ? clamp((this.watch.x - c!.x) / 160, -1, 1) : Math.sin(t * 0.7) * 0.5 * (Math.sin(t * 0.31) > 0 ? 1 : 0)
    const wantY = this.watch ? clamp((this.watch.y - c!.y) / 160, -1, 1) : 0
    const k = 1 - Math.exp(-dt * 14)
    this.eyesX += (wantX - this.eyesX) * k; this.eyesY += (wantY - this.eyesY) * k
    p.lookX = this.eyesX; p.lookY = this.eyesY
    if (!this.going) p.eyes = laughing && !this.muffled ? 'joy' : 'open'
    if (p.eyes === 'open' && !asleep && (t * 0.27) % 1 < 0.022) p.lidL = p.lidR = 1

    if (laughing) {
      const loud = this.loud > 0 ? 1 : 0.32, w = Math.sin(t * (this.kind === 'leblebi' ? 34 : 27)), slow = Math.abs(Math.sin(t * 11))
      if (this.muffled) { p.open = 0; p.puff = 1; p.wave = 3; p.lidL = p.lidR = 0; rot += w * 1.2 } else {
        p.open = pose.open * (1 - 0.3 * slow * loud)
        rot += w * 2 * loud; y -= slow * 7 * loud
        if (this.kind === 'leblebi') { rot += w * 1.1; x += w * 1.2 }
        // One eye fights sleep while the other still laughs.
        if (pose.lidR > 0.9) { p.eyes = 'open'; p.lidL = 0.15 }
      }
    } else if (asleep) {
      const breath = Math.sin(t * 1.7)
      sy += breath * 0.03; sx -= breath * 0.02
      pose.bubble += ((0.35 + 0.65 * (breath * 0.5 + 0.5)) - pose.bubble) * Math.min(1, dt * 4)
      p.bubble = pose.bubble
    } else {
      sy += Math.sin(t * 2.4) * 0.012
      if (this.mood === 'sad') { sy += Math.sin(t * 3.1) * 0.012; this.dripTears(dt) }
    }
    if (!asleep) { pose.bubble = Math.max(0, pose.bubble - dt * 4); p.bubble = pose.bubble }
    if (this.mood === 'calm' || (this.kind === 'kestane' && laughing)) { rot += this.lean * 7; x += this.lean * 13 }
    if (this.strain && !this.going && this.mood !== 'laugh') {
      // On tiptoe, towards the joke.
      const s = 0.8 + 0.2 * Math.sin(t * 5)
      rot += this.strain.x * 7 * s; x += this.strain.x * 9 * s; y += Math.min(0, this.strain.y) * 8 * s - 3; sy += 0.05 * s; sx -= 0.03 * s
      p.lookX = this.strain.x; p.lookY = this.strain.y
    }
    if (this.cosy && this.mood === 'shut' && !this.going) p.smile = 0.7
    this.showOmen(p, t)

    // Loose ends lag behind.
    const sxNow = this.sprite.x, speed = (sxNow - this.lastX) / Math.max(dt, 0.004)
    this.lastX = sxNow
    this.flapV += (-this.flap * 190 - this.flapV * 9 + clamp(speed, -1500, 1500) * 0.55 + (laughing && this.loud > 0 ? Math.sin(t * 27) * 900 : 0)) * Math.min(dt, 0.03)
    this.flap = clamp(this.flap + this.flapV * Math.min(dt, 0.03), -50, 50)
    p.flap = this.flap

    this.root.setAttribute('transform', `translate(${x.toFixed(1)} ${(y + this.feet).toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)}) translate(0 ${-this.feet})`)
    this.set('ground', { transform: `translate(${(body.lift * 5).toFixed(1)} ${(body.lift * 16).toFixed(1)})`, rx: (66 + body.lift * 10 + y * 0.4).toFixed(0) })
    const parts = this.art.parts(p)
    for (const key in parts) this.set(key, parts[key])
  }
  private showOmen(p: Pose, t: number): void {
    if (this.going || this.mood === 'laugh' || !this.omen) return
    if (this.omen === 'giggle') {
      p.wave = Math.max(p.wave, 3.4); p.puff = Math.max(p.puff, 0.35)
      if (this.stubborn) p.browR = 0.1 + Math.sin(t * 24) * 0.3
    } else if (this.omen === 'yawn' && this.mood !== 'sleep') p.lidL = p.lidR = 0.55 + Math.sin(t * 3) * 0.08
    else if (this.omen === 'friend') { p.lidL = p.lidR = 0; p.smile = 0.5; p.cry = 0; p.browL = p.browR = 0.6 }
  }
  private dripTears(dt: number): void {
    this.nextTear -= dt
    if (this.nextTear > 0 || this.pose.cry > 0.1) return
    this.nextTear = 1.3
    const c = this.sprite.center(), s = this.sprite.scale, side = Math.sin(this.t * 9) > 0 ? 1 : -1
    this.g.burst(c.x + side * 36 * s, c.y + 6 * s, { n: 1, shape: 'drop', colors: [P.tear], power: 20, angle: 90, spread: 4, gravity: 320, size: 17, life: 0.5 })
  }
  /** Only attributes that really changed reach the page. */
  private set(key: string, attrs: Record<string, string | number>): void {
    for (const a in attrs) {
      const id = key + '/' + a, v = String(attrs[a])
      if (this.seen.get(id) === v) continue
      this.seen.set(id, v)
      for (const e of this.refs.get(key) ?? []) e.setAttribute(a, v)
    }
  }
  remove(): void { this.run++; this.sprite.remove() }
}
