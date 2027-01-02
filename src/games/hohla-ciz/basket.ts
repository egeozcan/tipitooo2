import { cut, darken, face, lighten, type Game, type Sprite } from '../../kit'
import { INK, P } from './palette'

const STRAW = '#CF9250', FUR = '#FFEBD3', PATCH = '#B9774A'
/** Rim at y 0; the handle hangs on the rail above. */
const back = `<path d="M-64 6C-64 -76 -40 -102 0 -102C40 -102 64 -76 64 6" fill="none" stroke="${darken(STRAW, 0.22)}" stroke-width="13"/><path d="M-52 2C-52 -66 -32 -90 0 -96" fill="none" stroke="${lighten(STRAW, 0.25)}" stroke-width="4" stroke-linecap="round"/><ellipse cx="0" cy="4" rx="74" ry="15" fill="${darken(STRAW, 0.45)}"/>`
const front = (): string => {
  const weave = [26, 48, 70].map((y, i) => `<path d="M${-69 + i * 4} ${y}H${69 - i * 4}" stroke="${darken(STRAW, 0.2)}" stroke-width="6" stroke-linecap="round" stroke-dasharray="17 11" stroke-dashoffset="${i % 2 ? 14 : 0}"/>`).join('')
  return cut.path('M-76 2H76C74 40 68 70 60 86Q56 94 44 94H-44Q-56 94 -60 86C-68 70 -74 40 -76 2Z', STRAW, { sh: 6 }) + weave + cut.rect(-82, -6, 164, 20, 10, lighten(STRAW, 0.2), { sh: 4 }) +
    // A corner of Anneanne's knitting.
    cut.path('M16 -9H66L58 40L40 30L26 46Z', P.lilac, { sh: 3 }) + `<path d="M27 6H55M30 20H50" stroke="${lighten(P.lilac, 0.5)}" stroke-width="5" stroke-linecap="round"/>`
}
const kitten = (awake: 'no' | 'wow' | 'happy'): string =>
  cut.path('M-38 -22L-44 -62Q-44 -70 -36 -67L-12 -46ZM38 -22L44 -62Q44 -70 36 -67L12 -46Z', FUR, { sh: 4 }) + '<path d="M-36 -36L-38 -56L-22 -44ZM36 -36L38 -56L22 -44Z" fill="#FF9FB0"/>' +
  cut.ellipse(0, 0, 54, 47, FUR, { sh: 4 }) + `<path d="M4 -47C34 -48 54 -28 54 -2C40 4 16 -2 8 -20C4 -30 2 -38 4 -47Z" fill="${PATCH}"/>` +
  (awake === 'no' ? `<path d="M-30 -8q9 8 18 0M12 -8q9 8 18 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>` : `<g transform="translate(0 2)">${face(awake, 0.95, { cheeks: false })}</g>`) +
  [-1, 1].map(s => `<path d="M${s * 42} 8L${s * 66} 4M${s * 42} 17L${s * 64} 20" stroke="${PATCH}" stroke-width="4" stroke-linecap="round"/>`).join('') + (awake === 'no' ? '<ellipse cx="0" cy="7" rx="6" ry="4" fill="#E8607A"/>' : '')

/** On an upright screen there is room for Anneanne's basket on the rail. Somebody sleeps in it. */
export class Basket {
  private whole: Sprite
  private cat: Sprite
  private lid: Sprite
  private awake = false
  constructor(private g: Game) {
    this.whole = g.add(back, { inert: true }).idle('sway', 0.8, 3.3)
    this.cat = g.add(kitten('no'), { parent: this.whole, inert: true, y: -4 }).idle('breathe', 1.6, 2.9)
    this.lid = g.add(front(), { parent: this.whole, inert: true })
  }
  /** `null`: no room for it. */
  place(at: { x: number; y: number } | null): void { this.whole.visible = !!at; if (at) this.whole.at(at.x, at.y) }
  sink(down: boolean): void { if (down) void this.lid.squash(0.1) }
  swing(deg: number): void { void this.whole.wobble(deg) }
  /** Up it comes, looks who is there, and goes back to sleep. */
  async peek(look: 'happy' | 'wow' = 'happy'): Promise<void> {
    const { g, cat } = this
    if (!this.whole.visible) return
    if (this.awake) { void cat.hop(18); return }
    this.awake = true
    g.sfx('rustle', { vol: 0.5 }); cat.draw(kitten('wow'))
    await cat.to({ y: -50 }, { d: 0.28, ease: 'back' })
    g.sfx('chirp', { pitch: 1.35, vol: 0.6 })
    await g.wait(0.25)
    cat.draw(kitten(look)); void cat.wobble(8)
    await g.wait(look === 'wow' ? 1.5 : 0.9)
    await cat.to({ y: -4 }, { d: 0.3, ease: 'inBack' })
    cat.draw(kitten('no')); void this.lid.squash(0.06)
    this.awake = false
  }
}
