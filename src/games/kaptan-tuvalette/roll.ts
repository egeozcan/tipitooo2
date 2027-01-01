import { C, type Game, type Pt, type Sprite } from '../../kit'
import { P } from './palette'
import { PROP, rollCore, rollEyes, rollMouth, rollPaper, rollRadius, type RollMood } from './paper'
import { type Theme } from './prints'

export type Lent = Exclude<Theme, 'cay'>

/** The loo roll: its paper turns, its face stays upright, and the hole is its mouth. */
export class Roll {
  readonly body: Sprite
  private readonly shade: Sprite
  private readonly paper: Sprite
  private readonly face: Sprite
  private readonly eyes: Sprite
  private readonly prop: Sprite
  private readonly size = { r: 60 }
  private mood: RollMood = 'smile'
  private drawn = 0
  private moodTurn = 0
  lent: Lent | null = null
  upsideDown = false

  constructor(private g: Game, parent: Sprite) {
    this.body = g.add('', { parent })
    this.shade = g.add(`<circle r="60" fill="${C.ink}" opacity=".18"/>`, { parent: this.body, x: 3, y: 7 })
    this.paper = g.add(rollPaper(), { parent: this.body })
    g.add(`<circle r="26" fill="#B9C9D8"/>` + rollCore(), { parent: this.body })
    this.face = g.add('', { parent: this.body })
    this.eyes = g.add('', { parent: this.body })
    this.prop = g.add('', { parent: this.body })
    this.render(true)
  }
  get r(): number { return this.size.r }
  /** Lengths of paper left. */
  resize(left: number, d = 0.3): void {
    void this.g.tween(this.size, { r: rollRadius(left) }, { d, ease: 'back', onUpdate: () => this.render() })
  }
  jumpTo(left: number): void {
    void this.g.tween(this.size, { r: rollRadius(left) }, { d: 0 })
    this.size.r = rollRadius(left)
    this.render(true)
  }
  /** Show a mood; it goes back to a smile by itself unless `keep`. */
  feel(mood: RollMood, sec = 0.6, keep = false): void {
    const mine = ++this.moodTurn
    this.mood = mood; this.render(true)
    if (!keep) this.g.after(sec, () => { if (mine === this.moodTurn) { this.mood = 'smile'; this.render(true) } })
  }
  lend(prop: Lent | null, upsideDown = false): void {
    this.lent = prop; this.upsideDown = upsideDown
    // A life ring lies round the mouth and must not cover the eyes; goggles and everything else go on top of them.
    if (prop === 'depo') this.eyes.toFront(); else this.prop.toFront()
    this.render(true)
    if (prop) void this.prop.pop(1.6)
  }
  place(p: Pt): void { this.body.at(p.x, p.y) }
  /** Turn the paper as if the roll had moved by `dist`. */
  spin(dist: number): void { this.paper.rot += (dist / Math.max(28, this.r)) * 57.3 }
  /** The face looks where the roll is going. */
  look(x: number, y = 0): void { for (const s of [this.face, this.eyes]) s.at(x * this.r * 0.1, y * this.r * 0.08) }

  private render(force = false): void {
    const { r } = this.size
    this.paper.scale = this.shade.scale = Math.max(0.001, r / 60)
    if (!force && Math.abs(r - this.drawn) < 0.8) return
    this.drawn = r
    this.face.draw((r < 34 ? `<circle r="30" fill="${P.card}"/><circle r="28" fill="none" stroke="#DDB98D" stroke-width="4"/>` : '') + rollMouth(this.mood, r))
    this.eyes.draw(rollEyes(this.mood, r))
    this.prop.draw(this.lent ? `<g transform="scale(1 ${this.upsideDown ? -1 : 1})">${PROP[this.lent].onRoll(r)}</g>` : '')
  }
}
