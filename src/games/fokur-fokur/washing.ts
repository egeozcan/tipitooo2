import { smooth, type Game, type Pt, type Sprite } from '../../kit'
import { TINT, bowArt, clothesPeg, kerchiefArt, type Kind } from './ingredient-art'
import type { Ingredient } from './ingredient'
import { KERCHIEF, LINE, type Layout } from './layout'
import { P } from './palette'
import { poleArt } from './scenery'

export interface Kerchief {
  kind: Kind
  /** Does it show its picture? */
  printed: boolean
  /** Tied to the right ingredient. */
  bow: boolean
  sprite: Sprite; ribbon: Sprite
  /** How far it still is above its place while it drops in. */
  off: number
  /** One of its pegs has slipped: 0 = hangs straight, 1 = hangs its head. */
  limp: number
}

/** The washing line: a rope that gives, elastics, clothes pegs, and the kerchiefs with the recipe. */
export class Washing {
  readonly kerchiefs: (Kerchief | null)[] = [null, null, null, null, null]
  private group: Sprite; private pole: Sprite; private rope: SVGPathElement; private shade: SVGPathElement; private cords: SVGPathElement[]; private pegs: Sprite[]
  private sag = [0, 0, 0, 0, 0]; private pull = [0, 0, 0, 0, 0]
  private time = 0

  constructor(private g: Game, parent: Sprite, private over: Sprite, private layout: () => Layout) {
    this.pole = g.add(poleArt(420), { parent, inert: true })
    this.group = g.add(`<path class="shade" fill="none" stroke="#2b2657" stroke-width="6" opacity=".14" transform="translate(2 7)"/>${[0, 1, 2, 3, 4].map(() => `<path class="cord" fill="none" stroke="${P.raspberryLight}" stroke-width="5" stroke-linecap="round"/>`).join('')}<path class="rope" fill="none" stroke="${P.linen}" stroke-width="6.5" stroke-linecap="round"/>`, { parent, inert: true })
    this.rope = this.group.$<SVGPathElement>('.rope')!; this.shade = this.group.$<SVGPathElement>('.shade')!
    this.cords = [...this.group.art.querySelectorAll<SVGPathElement>('.cord')]
    this.pegs = [0, 1, 2, 3, 4].map(() => g.add(clothesPeg(0, 0), { parent: this.group }))
  }
  /** Where the line runs above slot `i`. */
  private top(i: number): number { return this.layout().pegs[i].y - LINE + this.sag[i] }
  /** Something lands on the line. */
  tug(i: number, force: number): void { this.pull[i] += force; for (const n of [i - 1, i + 1]) if (n >= 0 && n < 5) this.pull[n] += force * 0.45 }

  // ------------------------------------------------------------------ kerchiefs

  hang(i: number, kind: Kind, printed: boolean, delay = 0): void {
    this.drop(i)
    const sprite = this.g.add(kerchiefArt(printed ? kind : null), { parent: this.group }), ribbon = this.g.add(bowArt(TINT[kind]), { parent: this.over, scale: 0.01, inert: true })
    ribbon.visible = false
    const k: Kerchief = { kind, printed, bow: false, sprite, ribbon, off: -520, limp: 0 }
    this.kerchiefs[i] = k
    this.g.after(delay, () => { this.g.sfx('swish', { pitch: 0.9 + i * 0.1, vol: 0.5 }); void this.g.tween(k, { off: 0 }, { d: 0.42, ease: 'in' }).then(() => { if (this.kerchiefs[i] === k) { this.tug(i, 260); void sprite.squash(0.16); this.g.sfx('snap', { pitch: 0.8 + i * 0.07, vol: 0.5 }) } }) })
  }
  /** Takes one down. */
  drop(i: number): void {
    const k = this.kerchiefs[i]
    if (!k) return
    this.kerchiefs[i] = null
    k.ribbon.remove()
    void k.sprite.to({ y: k.sprite.y - 60, alpha: 0, rot: 20 }, { d: 0.25 }).then(() => k.sprite.remove())
  }
  clear(): void { for (let i = 0; i < 5; i++) this.drop(i) }
  /** The picture appears: whoever was thrown at it leaves its print. */
  print(i: number): void {
    const k = this.kerchiefs[i]
    if (!k || k.printed) return
    k.printed = true; k.sprite.draw(kerchiefArt(k.kind)); void k.sprite.squash(0.35); this.tug(i, 120)
  }
  tie(i: number, on: boolean): void {
    const k = this.kerchiefs[i]
    if (!k || k.bow === on) return
    k.bow = on
    if (on) { k.ribbon.visible = true; void k.ribbon.to({ scale: 0.95 }, { d: 0.35, ease: 'back' }); void k.ribbon.wobble(24); this.g.sfx('click', { pitch: 1.2 }); this.g.sfx('snap', { pitch: 1.15 }) }
    else void k.ribbon.to({ scale: 0.01 }, { d: 0.14 }).then(() => { if (!k.bow) k.ribbon.visible = false })
  }
  /** "Not mine": it flaps. */
  flap(i: number): void { const k = this.kerchiefs[i]; if (!k) return; void k.sprite.wobble(16); void k.sprite.squash(-0.14); this.g.sfx('rustle', { pitch: 0.9 }); this.tug(i, 50) }
  /** "That wasn't me": one peg slips, it hangs its head for a while and then pulls itself together. */
  droop(i: number): void {
    const k = this.kerchiefs[i]
    if (!k) return
    const face = (mood: 'sad' | 'smile') => { if (k.printed && !k.sprite.removed) k.sprite.draw(kerchiefArt(k.kind, mood)) }
    face('sad')
    void this.g.tween(k, { limp: 1 }, { d: 0.5, ease: 'bounce' })
    void this.g.tween(k, { limp: 0 }, { d: 0.35, delay: 2, ease: 'back' })
    this.g.after(2, () => face('smile'))
  }
  /** "My turn!" */
  cheer(i: number): void { const k = this.kerchiefs[i]; if (!k) return; void k.sprite.hop(22, 0.36); void k.sprite.pop(1.16) }
  /** The kerchief under a finger. */
  at(p: Pt): number { const { pegs } = this.layout(); return this.kerchiefs.findIndex((k, i) => !!k && Math.abs(p.x - pegs[i].x) < 54 && Math.abs(p.y - (pegs[i].y - KERCHIEF)) < 46) }

  // ------------------------------------------------------------------ every frame

  place(): void { const { from, pole } = this.layout().line; this.pole.at(from.x, from.y + pole + 8) }
  update(dt: number, hanging: readonly (Ingredient | null)[]): void {
    const l = this.layout(), { from, to } = l.line
    this.time += dt
    for (let i = 0; i < 5; i++) { this.pull[i] += (-170 * this.sag[i] - 8 * this.pull[i]) * dt; this.sag[i] += this.pull[i] * dt }
    const pts = l.pegs.map((p, i) => [p.x, this.top(i)] as const), d = smooth([[from.x, from.y], ...pts, [to.x, to.y]], false)
    this.rope.setAttribute('d', d); this.shade.setAttribute('d', d)
    l.pegs.forEach((p, i) => {
      const k = this.kerchiefs[i], top = this.top(i), it = hanging[i], cord = this.cords[i]
      if (k) {
        k.sprite.at(p.x + k.limp * 6, top + LINE - KERCHIEF + k.off + k.limp * 16); k.sprite.rot = Math.sin(this.time * 1.7 + i) * 1.6 + this.pull[i] * 0.02 + k.limp * 20
        k.ribbon.at(p.x, p.y - 45 + this.sag[i] * 0.6)
      }
      this.pegs[i].visible = !k; this.pegs[i].at(p.x, top + 4)
      const tied = !!it && !it.flying
      cord.style.display = tied ? '' : 'none'
      if (tied) cord.setAttribute('d', `M${p.x} ${top.toFixed(1)}L${it.sprite.x.toFixed(1)} ${(it.sprite.y - it.hook + 6).toFixed(1)}`)
    })
  }
}
