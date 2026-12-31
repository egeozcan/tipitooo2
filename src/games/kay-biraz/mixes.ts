import type { Game } from '../../kit'
import type { Level } from './layout'
import { DECK, seatsOf, type Kind } from './people'

/** `r` = somebody from the deck, `t` = the twins, `Y` = Büyük Yenge, who always lands last. */
type Letter = 'r' | 't' | 'Y'
export interface Mix { key: string; leave: number; coming: Letter[] }
const ARRIVALS = ['rr', 'rrr', 'Y', 'rY', 'rt', 'rrt', 'tY']
/** How many get up times who comes: 21 different sums, none twice until all have been used. */
const ALL: Mix[] = [0, 1, 2].flatMap(leave => ARRIVALS.map(a => ({ key: leave + a, leave, coming: [...a] as Letter[] })))

/** Who is at home, and what this child has already seen. Everything here survives the session. */
export class Guests {
  private deck: Kind[]
  private away: Kind[] = []
  constructor(private g: Game) { this.deck = g.rnd.shuffle(DECK) }

  /** Somebody who is neither on the sofa nor behind the glass. */
  next(): Kind {
    if (!this.deck.length) { this.deck = this.away; this.away = [] }
    return this.deck.shift() ?? 'dayi'
  }
  many(n: number): Kind[] { return Array.from({ length: n }, () => this.next()) }
  /** They have left and may ring again later. */
  back(kinds: Kind[]): void { this.away.push(...kinds.filter(k => DECK.includes(k))) }
  get left(): number { return this.deck.length + this.away.length }

  /** A mix that has not been used yet and that this sofa can hold. */
  mix(seated: Kind[], limit = 9): Mix {
    const used = new Set(this.g.load<string[]>('mixes', [])), taken = (n: number) => seated.slice(n).reduce((s, k) => s + seatsOf(k), 0)
    const can = ALL.filter(m => {
      const need = taken(m.leave) + m.coming.reduce((s, c) => s + (c === 'Y' ? 2 : 1), 0)
      return m.leave < seated.length && need <= limit && need >= 3 &&
        !(m.coming.includes('Y') && seated.includes('yenge')) && !(m.coming.includes('t') && seated.includes('ikiz'))
    })
    const fresh = can.filter(m => !used.has(m.key)), m = this.g.rnd.pick(fresh.length ? fresh : can)
    this.g.save('mixes', fresh.length ? [...used, m.key] : [m.key])
    return m
  }
  cast(m: Mix): Kind[] { return m.coming.map(c => (c === 'Y' ? 'yenge' : c === 't' ? 'ikiz' : this.next())) }

  get level(): Level { return this.g.load<Level>('level', 1) }
  set level(l: Level) { this.g.save('level', l) }
}
