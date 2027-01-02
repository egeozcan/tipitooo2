import type { Pt, Sprite } from '../../kit'
import { Cauldron } from './cauldron'
import { SOUP } from './palette'
import { Show } from './show'
import { ingredientArt, isRascal, type Kind } from './ingredient-art'
import type { Kitchen } from './kitchen'
import { MOUTH } from './pot-art'

/** The colour of a finished soup: that of the last vegetable in it. */
export const colourOf = (recipe: readonly Kind[]): string => { const v = recipe.filter(k => !isRascal(k)).at(-1); return v ? SOUP[v as keyof typeof SOUP] : SOUP.water }

/** A little pot that knows one soup by heart. */
export class Baby {
  readonly pot: Cauldron
  show: Show | null = null
  heard = false
  private peeks = 0
  private off: () => void
  /** `secret`: its knob and its ribbon give nothing away. */
  constructor(private k: Kitchen, readonly recipe: readonly Kind[], readonly size: number, secret = false) {
    this.pot = new Cauldron(k.g, { size, parent: k.layers.meadow, air: k.layers.air, tune: k.tune, little: secret ? { knob: null, band: null } : { knob: recipe[0], band: colourOf(recipe) } })
    this.pot.soupColour(colourOf(recipe)); this.pot.feel('happy')
    const tick = (dt: number) => { this.show?.update(dt); if (this.performing) k.playedAt = k.g.clock.now; this.pot.update(dt, k.world.tape, k.spoon * 0.4) }
    k.extras.add(tick); this.off = () => k.extras.delete(tick)
  }
  get performing(): boolean { return !!this.show && !this.show.over }
  /** `step`: seconds per ingredient. `peep`: everybody shows himself as his turn comes. */
  perform(o: { step?: number; together?: number; vol?: number; peep?: boolean; onStep?: (i: number) => void; onEnd?: () => void } = {}): void {
    this.show?.stop()
    if (o.peep) this.pot.lift(1)
    this.show = new Show(this.k.g, this.pot, this.k.tune, this.recipe, {
      step: o.step ?? 0.7, together: o.together ?? 1.2, up: 1, vol: o.vol,
      onStep: (kind, i) => { o.onStep?.(i); if (o.peep) this.peep(kind, i) },
      onTogether: () => { const r = this.recipe; if (r.includes('top') && r.includes('balloon')) { this.pot.wearWig(true); this.k.g.after(1.6, () => this.pot.wearWig(false)) } },
      onEnd: () => { this.heard = true; if (o.peep) this.pot.lift(0); this.pot.flash('joy', 0.9); o.onEnd?.() },
    })
  }
  private peep(kind: Kind, i: number): void {
    const s: Sprite = this.k.g.add(ingredientArt(kind, 'joy'), { parent: this.pot.bobs, x: [-70, 60, 0, -100, 100][i], y: MOUTH.y + 90, scale: 1.7, inert: true })
    void s.to({ y: MOUTH.y - 46 }, { d: 0.22, ease: 'back' }).then(async () => { await this.k.g.wait(0.34); await s.to({ y: MOUTH.y + 110 }, { d: 0.2, ease: 'in' }); s.remove() })
  }
  /** Touched: a little hop and a tinny sound, even if it is busy. */
  poke(): void { void this.pot.rig.squash(0.2); this.k.tune.tin(1.3, 0.6) }
  /** Touched in the middle of its show: somebody looks out. */
  peek(): void {
    this.poke(); this.pot.lift(1)
    const i = this.peeks++ % this.recipe.length
    this.peep(this.recipe[i], i)
    const mine = this.peeks
    this.k.g.after(0.95, () => { if (mine === this.peeks && !this.pot.sprite.removed) this.pot.lift(0) })
  }
  /** A short taste of one habit. */
  mimic(kind: Kind): void { this.pot.act(kind); this.k.g.after(1.1, () => { if (!this.performing) this.pot.quiet() }) }
  at(p: Pt): void { this.pot.sprite.at(p.x, p.y) }
  has(p: Pt): boolean { const s = this.pot.sprite, w = Math.max(68, 262 * this.size), h = Math.max(136, 420 * this.size); return Math.abs(p.x - s.x) < w && p.y < s.y + 22 && p.y > s.y - h }
  get middle(): Pt { return { x: this.pot.sprite.x, y: this.pot.sprite.y - 130 * this.size } }
  remove(): void { this.show?.stop(); this.off(); this.pot.remove() }
}
