import type { Game, Sprite } from '../../kit'
import type { Beat } from './beat'
import { sleeper } from './nuriye'

const ease = (t: number) => t * t * (3 - 2 * t)

/** Nuriye Hanım on top of it all: one long snore per bar, whatever happens below. */
export class Nuriye {
  readonly sprite: Sprite
  /** 0 … 1, how full of air she is: the whole tower breathes with it. */
  breath = 0
  private asleep = true
  private parts!: Record<'belly' | 'head' | 'snore' | 'wisp' | 'cap' | 'rest' | 'scratch', SVGElement>
  /** How far the thimble has flown off her curls, and how fast. */
  private lift = 0
  private vLift = 0
  private itch = 0

  constructor(private g: Game, private beat: Beat, parent: Sprite) {
    this.sprite = g.add(sleeper(), { parent })
    const part = (name: string) => this.sprite.$('.' + name)!
    this.parts = { belly: part('belly'), head: part('head'), snore: part('snore'), wisp: part('wisp'), cap: part('cap'), rest: part('rest'), scratch: part('scratch') }
    beat.on(b => {
      if (!this.asleep) return
      const vol = g.isTalking ? 0.16 : 0.34
      if (b === 0) g.sfx('hor', { vol })
      if (b === 2) g.sfx('pis', { vol })
    })
  }
  /** An itch: she scratches her nose and dreams on. */
  scratch(): void {
    if (this.itch <= 0) this.swapArm(true)
    this.itch = 0.9
    this.g.sfx('rustle', { vol: 0.7 })
  }
  private swapArm(toNose: boolean): void {
    this.parts.rest.setAttribute('display', toNose ? 'none' : 'inline')
    this.parts.scratch.setAttribute('display', toNose ? 'inline' : 'none')
  }
  /** Not a sound any more. */
  hush(): void { this.asleep = false }
  /** One eye opens. */
  peep(): void { this.sprite.draw(sleeper('cheeky')); void this.sprite.squash(0.08) }
  /** Things loose on her fly up when the tower drops or hops. */
  jolt(speed: number): void { this.vLift = Math.max(this.vLift, speed) }

  frame(dt: number): void {
    const { belly, head, snore, wisp, cap, scratch } = this.parts
    const t = this.asleep ? this.beat.t : 3.9, inhale = t < 2
    this.breath = inhale ? ease(t / 2) : 1 - ease(Math.min(1, (t - 2) / 1.5))
    const b = this.breath, buzz = inhale ? Math.sin(t * 34) * 0.05 * b : 0
    belly.setAttribute('transform', `scale(${1 + b * 0.012} ${1 + b * 0.085 + buzz * 0.25})`)
    head.setAttribute('transform', `rotate(${(-b * 3.5 + buzz * 14).toFixed(2)} -80 -20)`)
    const open = inhale ? 0.7 + b * 0.75 + buzz * 2 : 0.45 + b * 0.2
    snore.setAttribute('transform', `translate(0 20) scale(${(inhale ? open * 0.95 : 0.55).toFixed(3)} ${open.toFixed(3)}) translate(0 -20)`)
    // Hooorr: the wisp is sucked down onto her lip. Pişşş: up it goes, and it sails down again.
    const up = inhale ? 1 - ease(Math.min(1, t / 1.1)) : this.asleep ? ease(Math.min(1, (t - 2) / 0.7)) : 0
    wisp.setAttribute('transform', `translate(${(Math.sin(t * 1.57) * 9 * up).toFixed(1)} ${(-10 - up * 62 + buzz * 40).toFixed(1)}) rotate(${(Math.sin(t * 3.1) * 14 * up).toFixed(1)} -112 -34)`)
    this.vLift -= 1500 * dt
    this.lift += this.vLift * dt
    if (this.lift <= 0) { this.lift = 0; this.vLift = this.vLift < -120 ? -this.vLift * 0.3 : 0 }
    cap.setAttribute('transform', `translate(0 ${-this.lift.toFixed(1)}) rotate(${(-this.lift * 0.25).toFixed(1)})`)
    if (this.itch > 0) {
      this.itch -= dt
      scratch.setAttribute('transform', `translate(${(Math.sin(this.itch * 38) * 4).toFixed(1)} 0)`)
      if (this.itch <= 0) this.swapArm(false)
    }
  }
}
