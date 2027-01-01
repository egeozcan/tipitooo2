import type { Game } from '../../kit'

/**
 * How long nothing has been touched at all. On a tablet that was left lying people stop talking
 * after a while; what there is to see goes on.
 */
export class Still {
  private since: number
  constructor(private g: Game) {
    this.since = g.clock.now
    const off = new AbortController()
    g.root.addEventListener('pointerdown', () => { if (g.disposed) off.abort(); else this.touched() }, { signal: off.signal })
    g.tick(() => { if (g.input.busy) this.touched() })
  }
  touched(): void { this.since = this.g.clock.now }
  /** Seconds since the last touch. */
  get sec(): number { return this.g.clock.now - this.since }
}
