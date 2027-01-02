import type { Game } from '../../kit'
import type { Plan } from './plans'

/** What the game remembers from visit to visit, and one thing within a visit. */
export class Memory {
  /** This visit, counted from 1. */
  readonly visit: number
  /** A drawing that did not come true gets a second chance in the next scene. */
  missed: Plan | null = null
  private _landed: number
  private _moustache: boolean
  constructor(private g: Game) {
    this.visit = g.load('visits', 0) + 1
    this._landed = g.load('landed', 0)
    this._moustache = g.load('moustache', false)
  }
  /** Round 3 is done: the visit counts, whatever happens now. */
  count(): void { this.g.save('visits', this.visit); this.g.earn() }
  /** Naciye makes plans from the fourth visit on. */
  get plans(): boolean { return this.visit >= 4 }
  get landed(): number { return this._landed }
  set landed(n: number) { this._landed = n; this.g.save('landed', n) }
  /** After two landed plans the drawings also show the way. */
  get path(): boolean { return this._landed >= 2 }
  /** The second moustache is a secret until it has happened. */
  get moustache(): boolean { return this._moustache }
  set moustache(v: boolean) { if (v !== this._moustache) { this._moustache = v; this.g.save('moustache', v) } }
}
