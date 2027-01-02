import { star, type Game, type Pt, type Sprite } from '../../kit'
import { P } from './palette'
import { ENDS, thingArt, type Shape, type ThingId } from './things'

const CLIP = 'sakalda-ne-var-poke'
/** Half the width of what each shape may show; the rest of the thing is still deep in the hair. */
const SHOWS: Record<Shape | 'mice' | 'bumper', number> = { ring: 80, hook: 58, knob: 54, funnel: 98, phone: 108, mice: 92, bumper: 150 }
/** What sticks out is cut off at the lower rim of its hole. */
export const pokeDefs = Object.entries(SHOWS).map(([shape, w]) => `<clipPath id="${CLIP}-${shape}"><path d="M${-w} -260H${w}V-14Q${w * 0.86} 22 0 26Q${-w * 0.86} 22 ${-w} -14Z"/></clipPath>`).join('')

const COMBED = ['#F58227', P.combed, '#FFB45E'] as const
const FLUFFY = ['#A83C10', P.fluffy, '#DB5E1E'] as const

/** Tufts that lie over the lower rim: pointed at both ends, like all of Dede's hair. */
function tufts(tones: readonly string[], n: number, w: number, y: number, seed: number): string {
  let s = ''
  for (let i = 0; i < n; i++) {
    const u = (i / (n - 1)) * 2 - 1, r = Math.abs(Math.sin(i * 12.9 + seed * 7.1)), x = u * w, top = y - 20 * (1 - u * u * 0.2) - r * 15 - u * u * 10, bottom = y + 36 - u * u * 26 + r * 12, lean = u * 10 + (r - 0.5) * 12
    s += `<path d="M${(x + lean).toFixed(1)} ${top.toFixed(1)}C${(x + 15).toFixed(1)} ${y} ${(x + 13).toFixed(1)} ${y + 14} ${(x - lean * 0.3).toFixed(1)} ${bottom.toFixed(1)}C${(x - 13).toFixed(1)} ${y + 14} ${(x - 13).toFixed(1)} ${y} ${(x + lean).toFixed(1)} ${top.toFixed(1)}Z" fill="${tones[(i * 2 + (i >> 1)) % tones.length]}"/>`
  }
  return s
}

/** Something that lives in a hole in the hair: its drawing, and how it is placed. `out`: 0 = showing its tip, -1 = all inside. */
export interface Lodger {
  markup: string
  shows: keyof typeof SHOWS
  place: (out: number, dx: number, dy: number) => string
}
export const thingLodger = (id: ThingId, which: number): Lodger => {
  const e = ENDS[id][which]
  return {
    markup: thingArt(id), shows: e.shape,
    place: (out, dx, dy) => `translate(${dx.toFixed(1)} ${(14 - out * e.tip + dy).toFixed(1)}) rotate(${-90 - e.dir}) translate(${-e.x} ${-e.y})`,
  }
}
/** Drawn upright already, with the rim at y = 0. */
export const uprightLodger = (markup: string, shows: Lodger['shows'], height: number): Lodger =>
  ({ markup, shows, place: (out, dx, dy) => `translate(${dx.toFixed(1)} ${(16 - out * height + dy).toFixed(1)})` })

const pokeArt = (l: Lodger, dark: boolean, seed: number): string => {
  const tones = dark ? FLUFFY : COMBED, w = l.shows === 'bumper' ? 130 : 72, n = Math.round(w / 8)
  return `<path d="${star(w + 6, 13, 0.82, 3)}" transform="scale(1 ${w > 100 ? 0.46 : 0.62}) rotate(7)" fill="${P.inside}"/>
    <g clip-path="url(#${CLIP}-${l.shows})"><g class="end" transform="${l.place(0, 0, 0)}">${l.markup}</g></g>${tufts(tones, n, w, 18, seed)}${tufts([...tones].reverse(), Math.round(n * 0.66), w * 0.78, 27, seed + 3)}`
}

/** One end that sticks out of the beard: it slides out, wiggles, and follows a pull. */
export class Poke {
  readonly sprite: Sprite
  private slot = { out: -1 }
  private pull = { x: 0, y: 0 }
  private ducks = 0
  constructor(private g: Game, parent: Sprite, private lodger: Lodger, at: Pt, tilt: number, dark: boolean) {
    this.sprite = g.add(pokeArt(lodger, dark, Math.round(at.x + at.y)), { parent, x: at.x, y: at.y, rot: tilt, inert: true, scale: 0.3 })
    this.apply()
  }
  private apply = (): void => { this.sprite.$('.end')?.setAttribute('transform', this.lodger.place(this.slot.out, this.pull.x, this.pull.y)) }
  private slide(out: number, d: number, ease: 'back' | 'in' | 'out'): Promise<void> {
    return this.g.tween(this.slot, { out }, { d, ease, onUpdate: this.apply })
  }
  show(): Promise<void> {
    void this.sprite.to({ scale: 1 }, { d: 0.18, ease: 'back' })
    return this.slide(0, 0.45, 'back')
  }
  async hide(): Promise<void> {
    this.ducks++
    await this.slide(-1.15, 0.2, 'in')
    await this.sprite.to({ sx: 0.2, sy: 0.05 }, { d: 0.12 })
    this.sprite.remove()
  }
  /** Follows the finger a little; the rest of the thing holds on inside. */
  drag(dx: number, dy: number): void {
    this.g.clock.stop(this.pull)
    const a = (-this.sprite.rot * Math.PI) / 180
    this.pull.x = dx * Math.cos(a) - dy * Math.sin(a); this.pull.y = Math.min(6, dx * Math.sin(a) + dy * Math.cos(a))
    this.apply()
  }
  release(): void { void this.g.tween(this.pull, { x: 0, y: 0 }, { d: 0.7, ease: 'elastic', onUpdate: this.apply }) }
  wiggle(): void { void this.sprite.wobble(9) }
  /** Ducks for a moment and comes up with another face. */
  duck(markup: string): void {
    const end = this.sprite.$('.end')
    if (end) end.innerHTML = markup
    void this.sprite.squash(0.22); void this.sprite.wobble(8)
    const n = ++this.ducks
    void this.slide(-0.3, 0.07, 'out').then(() => { if (n === this.ducks) void this.slide(0, 0.24, 'back') })
  }
}
