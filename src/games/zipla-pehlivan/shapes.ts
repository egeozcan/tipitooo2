/** Dough knows four shapes. */
export type Shape = 'dip' | 'hill' | 'bump' | 'spike'
/** How high each of them settles. */
export const HEIGHT: Record<Shape, number> = { dip: -60, hill: 40, bump: 80, spike: 120 }
/** Dough can be pushed and pulled a little further than it stays. */
export const LOWEST = -84, HIGHEST = 150
/** Half the width of a lump, in degrees. */
export const HALF = 22

/** The order in which taps go round. */
const CYCLE: readonly Shape[] = ['hill', 'bump', 'spike', 'dip']
/** A bump gets the widest band, because most bells want one and little fingers are not precise. */
const band = (d: number): Shape => (d < 0 ? 'dip' : d < 50 ? 'hill' : d < 115 ? 'bump' : 'spike')

/** What dough of height `d` turns into when it is let go: the nearest shape the child has met so far. */
export function settle(d: number, met: readonly Shape[]): Shape {
  const wish = band(d)
  if (met.includes(wish)) return wish
  const same = met.filter(s => (s === 'dip') === d < 0), list = same.length ? same : met
  return list.reduce((a, b) => (Math.abs(HEIGHT[b] - d) < Math.abs(HEIGHT[a] - d) ? b : a))
}
/** What a tap makes of it. */
export function nextShape(now: Shape | null, met: readonly Shape[]): Shape {
  const from = now ? CYCLE.indexOf(now) : -1
  for (let i = 1; i <= CYCLE.length; i++) { const s = CYCLE[(from + i) % CYCLE.length]; if (met.includes(s)) return s }
  return met[0]
}
/** Height of a lump `off` degrees beside its middle. High ones get steeper, so that the four shapes look different. */
export function profile(off: number, d: number): number {
  if (Math.abs(off) >= HALF) return 0
  const c = (1 + Math.cos((Math.PI * off) / HALF)) / 2
  return d * (d > 50 ? c ** (1 + (d - 50) / 90) : c)
}
