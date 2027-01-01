import type { Game, Mood, Pt, Sprite } from '../../kit'
import { ingredientArt, type Rascal } from './ingredient-art'
import type { Layout } from './layout'
import { P } from './palette'
import { HANDS, basketBack, basketFront, basketLid, donduBack, donduFront, fists, sheepBody, sheepHead, type DonduMood } from './people-art'
import type { Cauldron } from './cauldron'
import { puffArt } from './scenery'

/** Döndü Teyze. She holds the end of the spoon, so when it goes round, so does she: a paper doll with a front and a back. */
export class Dondu {
  readonly sprite: Sprite
  private front: Sprite; private back: Sprite; private fists: Sprite
  private turn = 0; private lastSpoon: number | null = null; private dizzy = 0
  private mood: DonduMood = 'smile'; private shown = ''; private moodFor = 0; private jaw = 0
  private look: [number, number] = [0.6, 0.5]
  /** Where she holds the spoon, in stage units. */
  hands: Pt = { x: 0, y: 0 }

  constructor(private g: Game, body: Sprite, over: Sprite, private layout: () => Layout) {
    this.sprite = g.add('', { parent: body }).idle('breathe', 0.7, 2.8)
    this.back = g.add(donduBack(), { parent: this.sprite })
    this.front = g.add('', { parent: this.sprite })
    this.fists = g.add(fists(), { parent: over, inert: true })
    this.draw()
  }
  feel(mood: DonduMood, sec = 1.6): void { this.mood = mood; this.moodFor = sec }
  /** She twirls by herself. */
  twirl(rounds = 1): void { this.turn += 360 * rounds; void this.sprite.hop(18, 0.4) }
  private draw(): void {
    const mood = this.dizzy > 1 ? 'dizzy' : this.mood, key = `${mood}${this.look}`
    if (key === this.shown) return
    this.shown = key; this.front.draw(donduFront(mood, this.look))
  }
  /** `spoon` is how far the spoon has gone round, in degrees; `stirring` whether it is moving. */
  update(dt: number, spoon: number, stirring: boolean, talking: boolean): void {
    const l = this.layout().dondu, d = spoon - (this.lastSpoon ?? spoon)
    this.lastSpoon = spoon
    this.turn += d
    this.dizzy = Math.max(0, Math.min(1.6, this.dizzy + Math.abs(d) / 1100 - dt * 0.45))
    // At rest she comes round to the front again, the short way.
    if (!stirring) { const home = Math.round(this.turn / 360) * 360; this.turn += (home - this.turn) * Math.min(1, dt * 7); if (Math.abs(home - this.turn) < 0.5) this.turn = 0 }
    if (this.moodFor > 0 && (this.moodFor -= dt) <= 0) this.mood = 'smile'
    if (talking && this.dizzy <= 1) { this.jaw += dt; if (this.moodFor < 0.2) this.mood = Math.floor(this.jaw * 7) % 2 ? 'happy' : 'smile' } else if (!this.moodFor || this.moodFor <= 0) this.mood = 'smile'
    this.draw()
    const c = Math.cos((this.turn * Math.PI) / 180), s = Math.sin((this.turn * Math.PI) / 180), wide = Math.max(0.08, Math.abs(c))
    this.front.visible = c >= 0; this.back.visible = c < 0
    this.sprite.at(l.x + s * 12, l.y)
    this.sprite.sx = l.k * l.side * wide; this.sprite.sy = l.k
    this.sprite.rot = Math.sin((spoon * Math.PI) / 180) * (stirring ? 3 : 0) + (this.dizzy > 1 ? Math.sin(this.g.clock.now * 5) * 4 : 0)
    this.hands = { x: l.x + s * 20 + HANDS.x * l.side * l.k * (0.55 + 0.45 * c), y: l.y + HANDS.y * l.k + (1 - c) * 6 }
    this.fists.at(this.hands.x, this.hands.y)
  }
  /** Is this point on her? */
  has(p: Pt): boolean { const l = this.layout().dondu; return Math.abs(p.x - l.x) < 84 && p.y > l.y - 420 * l.k && p.y < l.y + 10 }
  /** Where a lid sits on her head like a hat, clear of her eyes. */
  get head(): Pt { const l = this.layout().dondu; return { x: l.x - 6 * l.side, y: l.y - 404 * l.k } }
}

/** Draws the spoon from Döndü's hands to where it stands in the soup. */
export function placeSpoon(pot: Cauldron, hands: Pt, spoon: number, l: Layout): void {
  const a = (spoon * Math.PI) / 180, { x, y, rx, ry } = l.swirl, from = pot.local(hands), to = { x: x + Math.cos(a) * rx, y: y + Math.sin(a) * ry }
  const len = Math.hypot(to.x - from.x, to.y - from.y), rot = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI
  const e = pot.rig.$('.spoon')!
  e.setAttribute('transform', `translate(${from.x.toFixed(1)} ${from.y.toFixed(1)}) rotate(${rot.toFixed(1)})`)
  for (const s of e.querySelectorAll('.stick')) s.setAttribute('d', `M0 0H${len.toFixed(1)}`)
  e.querySelector('.grip')!.setAttribute('transform', `translate(${(len * 0.5).toFixed(1)} 0)`)
}

/** Trots up with a basket on its back and takes the rascals away. */
export class Sheep {
  readonly sprite: Sprite
  private head: Sprite; private basket: Sprite; private inside: Sprite; private lid: Sprite
  private legs: NodeListOf<SVGElement>
  private trot = 0; private chew = 0; private at: 'away' | 'here' | 'leaving' = 'away'
  /** 0 = off the screen, 1 = in its place. */
  private way = 0
  private yawning = false; private yawn = 0
  private riders: { kind: Rascal; sprite: Sprite }[] = []
  private phase = 0; private toot = 0; private up = 0
  private mood = ''

  constructor(private g: Game, parent: Sprite, private air: Sprite, private layout: () => Layout) {
    this.sprite = g.add(sheepBody(), { parent })
    this.sprite.visible = false
    this.basket = g.add(basketBack(), { parent: this.sprite, x: 34, y: -184 })
    this.inside = g.add('', { parent: this.basket })
    g.add(basketFront(), { parent: this.basket })
    this.lid = g.add(basketLid(), { parent: this.basket, x: 70, y: -2, rot: 8 })
    this.head = g.add('', { parent: this.sprite, x: -72, y: -118 })
    this.feel('smile')
    this.legs = this.sprite.art.querySelectorAll('.leg')
  }
  get here(): boolean { return this.at === 'here' }
  /** The opening of its basket. */
  get mouth(): Pt { return { x: this.sprite.x + 34 * this.sprite.scale, y: this.sprite.y - 190 * this.sprite.scale } }
  feel(mood: Mood): void { if (mood !== this.mood) { this.mood = mood; this.head.draw(sheepHead(mood)) } }
  baa(): void { this.g.sfx('koyun'); this.feel('happy'); void this.head.wobble(10); this.g.after(0.7, () => this.feel('smile')) }
  come(): void { if (this.at === 'here') return; this.at = 'here'; this.way = 0; this.sprite.visible = true; this.g.after(0.5, () => this.baa()) }
  leave(): void { if (this.at === 'here') this.at = 'leaving' }
  /** The basket yawns: here, drop it in here! */
  hungry(on: boolean): void { if (on && !this.yawning) this.g.sfx('esne', { vol: 0.5 }); this.yawning = on }
  take(kind: Rascal): void {
    const s = this.g.add(ingredientArt(kind, 'joy'), { parent: this.inside, x: (this.riders.length - 0.35) * 40 + (this.riders.length ? 8 : 0), y: 60, scale: 0.8 })
    void s.to({ y: -24 }, { d: 0.35, delay: 0.1, ease: 'back' })
    this.riders.push({ kind, sprite: s })
    void this.basket.squash(0.3); void this.sprite.squash(0.1); this.feel('wow'); this.g.after(0.6, () => this.feel('smile'))
  }
  /** Spits something back out. */
  spit(): void { void this.basket.squash(-0.25); this.feel('grumpy'); this.g.after(0.8, () => this.feel('smile')) }
  has(p: Pt): boolean { const s = this.sprite; return this.at === 'here' && Math.abs(p.x - s.x) < 135 && p.y > s.y - 250 && p.y < s.y + 12 }
  /** Empties the basket and hides it. */
  reset(): void { for (const r of this.riders) r.sprite.remove(); this.riders = []; this.at = 'away'; this.way = 0; this.sprite.visible = false; this.yawning = false }

  update(dt: number): void {
    if (this.at === 'away') return
    const l = this.layout(), moving = this.at === 'here' ? this.way < 1 : true
    this.way = Math.max(0, Math.min(1, this.way + (this.at === 'here' ? dt / 1.05 : -dt / 1.7)))
    if (this.at === 'leaving' && this.way <= 0) return this.reset()
    const ease = this.at === 'here' ? 1 - (1 - this.way) ** 3 : this.way * this.way * (3 - 2 * this.way), far = l.offstage
    const has = (k: Rascal) => this.riders.some(r => r.kind === k)
    this.trot += moving ? dt * 17 : 0; this.chew += dt; this.phase += dt
    const fly = has('balloon') ? 46 + Math.sin(this.phase * 3) * 12 : 0
    this.up += (fly - this.up) * Math.min(1, dt * 3)
    this.sprite.at(far + (l.sheep.x - far) * ease, l.sheep.y - (moving ? Math.abs(Math.sin(this.trot)) * 13 : 0) - this.up)
    this.sprite.rot = moving ? Math.sin(this.trot) * 2.5 : 0
    this.legs.forEach((leg, i) => { const [x] = [-44, -12, 46, 78].slice(i, i + 1); leg.setAttribute('transform', `translate(${x} -46) rotate(${(moving || this.up > 8 ? Math.sin(this.trot * 1 + this.phase * (this.up > 8 ? 14 : 0) + i * 1.9) * 24 : 0).toFixed(1)})`) })
    this.head.rot = Math.sin(this.chew * 7) * (this.at === 'here' && !moving ? 2.2 : 5); this.head.y = -118 + Math.sin(this.chew * 7) * 2.5
    // The basket takes over the habits of whoever is in it.
    this.yawn += ((this.yawning ? 1 : this.riders.length ? 0.55 : 0.12 + Math.max(0, Math.sin(this.chew * 1.6)) * 0.3) - this.yawn) * Math.min(1, dt * 8)
    this.lid.rot = this.yawn * 92
    this.basket.sx = has('top') ? Math.cos(this.phase * 9) * 0.9 + (Math.cos(this.phase * 9) < 0 ? -0.1 : 0.1) : 1
    this.basket.x = 34 + (has('ice') ? Math.sin(this.phase * 50) * 5 : 0)
    this.basket.rot = has('feather') ? Math.sin(this.phase * 10) * 9 : 0
    if (has('trumpet') && (this.toot += dt) > 0.8) {
      this.toot = 0
      const m = this.mouth, s = this.g.add(`<g opacity=".9">${puffArt(20, P.steam)}</g>`, { parent: this.air, x: m.x, y: m.y - 40, scale: 0.5, inert: true })
      this.g.sfx('melodi-duut', { pitch: 1.35, vol: 0.5 }); void this.basket.squash(0.14)
      void s.to({ y: m.y - 130, scale: 1.3, alpha: 0 }, { d: 0.9 }).then(() => s.remove())
    }
  }
}
