/** Small seedable random source so that playthroughs can be reproduced in tests. */
export class Rnd {
  private s: number
  constructor(seed = Math.floor(Math.random() * 2 ** 31)) {
    this.s = seed >>> 0
  }
  /** 0 ≤ n < 1 */
  next = (): number => {
    let t = (this.s += 0x6d2b79f5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  float = (a: number, b: number): number => a + this.next() * (b - a)
  /** Integer in [a, b], both inclusive. */
  int = (a: number, b: number): number => a + Math.floor(this.next() * (b - a + 1))
  chance = (p: number): boolean => this.next() < p
  pick = <T>(list: readonly T[]): T => list[Math.floor(this.next() * list.length)]
  shuffle = <T>(list: readonly T[]): T[] => {
    const a = [...list]
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1))
      ;[a[i], a[j]] = [a[j], a[i]]
    }
    return a
  }
  /** n different items. */
  sample = <T>(list: readonly T[], n: number): T[] => this.shuffle(list).slice(0, n)
}
