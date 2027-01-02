import { cloud, type Game, type Sprite } from '../../kit'
import type { Layout } from './layout'
import { P } from './palette'
import { farSheep, mistArt, puffArt } from './scenery'

const frac = (v: number): number => v - Math.floor(v)

/**
 * Smoke, steam, mist and the sheep on the hill are pure functions of one time value, the tape. Stirring drives it,
 * so stirring backwards makes smoke sink into the fire and sheep walk in reverse.
 */
export class World {
  tape = 20
  private rate = 1
  private mist: Sprite[]; private sheep: Sprite[]; private smoke: Sprite[]; private steam: Sprite[]
  /** 0…1: how much steam the soup gives off. */
  steaming = 1

  constructor(g: Game, back: Sprite, above: Sprite, private layout: () => Layout) {
    this.sheep = [0, 1, 2].map(() => g.add(farSheep(), { parent: back, inert: true }))
    this.mist = [420, 560, 380].map(w => g.add(mistArt(w), { parent: back, inert: true }))
    this.smoke = Array.from({ length: 8 }, (_, i) => g.add(puffArt(24, i % 2 ? '#C9CDC4' : '#DADDD2'), { parent: back, inert: true }))
    this.steam = Array.from({ length: 4 }, () => g.add(cloud(110, P.steam, { sh: 0 }), { parent: above, inert: true }))
  }
  /** `want`: 1 = time passes as usual, less than 0 = backwards. */
  update(dt: number, want: number): void {
    this.rate += (want - this.rate) * Math.min(1, dt * 9)
    this.tape += this.rate * dt
    const t = this.tape, l = this.layout(), { pot } = l
    this.sheep.forEach((s, i) => {
      const x = -520 + frac(t * 0.011 + i * 0.37 + 0.12) * (l.W + 1040), y = l.horizon + [14, 40, 22][i] + Math.sin(x * 0.006 + i) * 12, step = Math.sin(t * 6 + i * 2)
      s.at(x, y - Math.abs(step) * 2.5); s.scale = [0.72, 1, 0.8][i]
      s.$('.a')?.setAttribute('transform', `skewX(${(step * 22).toFixed(1)})`); s.$('.b')?.setAttribute('transform', `skewX(${(-step * 22).toFixed(1)})`)
    })
    this.mist.forEach((m, i) => m.at(-700 + frac(t * [0.006, 0.0045, 0.008][i] + i * 0.31 + 0.2) * (l.W + 1400), l.horizon + [-96, -30, 52][i]))
    // Smoke leaves the fire on both sides of the pot and thins out on its way up.
    this.smoke.forEach((s, i) => {
      const k = frac(t * 0.21 + i / 8), side = i % 2 ? 1 : -1
      s.at(pot.x + side * (212 + k * 92 + Math.sin(k * 7 + i) * 12), pot.y - 6 - k * 330); s.scale = 0.35 + k * 1.35
      s.alpha = Math.sin(Math.min(1, k * 1.15) * Math.PI) * 0.62
    })
    this.steam.forEach((s, i) => {
      const k = frac(t * 0.26 + i / 4)
      s.at(pot.x + [-96, 42, -24, 112][i] + Math.sin(k * 5 + i * 2) * 18, pot.y - 262 - k * 120); s.scale = 0.35 + k * 0.75
      s.alpha = Math.sin(k * Math.PI) * 0.34 * this.steaming
    })
  }
}
