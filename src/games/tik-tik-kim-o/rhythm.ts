import type { Rnd } from '../../kit'

/** The wait between two knocks: short or long. A knock pattern is its waits, so `['S', 'L']` is three knocks. */
export type Gap = 'S' | 'L'
export interface Rhythm {
  gaps: readonly Gap[]
  /** Seconds of one short wait. */
  beat: number
}

/** How the neighbours knock, in seconds. */
const SHORT = 0.28, LONG = 0.84
export const seconds = (gap: Gap, beat = SHORT): number => (gap === 'S' ? beat : (beat * LONG) / SHORT)
/** Onset times of all knocks, starting at 0. */
const onsets = (waits: readonly number[]): number[] => {
  const t = [0]
  for (const w of waits) t.push(t[t.length - 1] + w)
  return t
}
export const same = (a: readonly Gap[], b: readonly Gap[]): boolean => a.length === b.length && a.every((x, i) => x === b[i])

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
/** Small children knock unevenly. Only a wait almost twice as long as the shortest one was meant as a wait. */
const UNEVEN = 1.9

/** Reads what the child knocked: raw waits in seconds → short and long. */
export function read(raw: readonly number[]): Rhythm {
  const lo = Math.min(...raw), hi = Math.max(...raw), split = Math.sqrt(lo * hi)
  const gaps = raw.map((w): Gap => (raw.length > 1 && hi / lo >= UNEVEN && w > split ? 'L' : 'S'))
  const short = raw.filter((_, i) => gaps[i] === 'S').sort((a, b) => a - b)
  return { gaps, beat: short.length ? clamp(short[short.length >> 1], 0.2, 0.38) : 0.3 }
}
/** The child's own timing, played back: clamped, and sped up evenly when it would take too long. */
export function echo(raw: readonly number[]): number[] {
  const waits = raw.map(w => clamp(w, 0.12, 0.9)), total = waits.reduce((a, b) => a + b, 0)
  return total > 1.8 ? waits.map(w => (w * 1.8) / total) : waits
}
/** So long a guest at the party door may knock: everybody waits for the last of it. */
const MOST = 1.7
/**
 * The waits of a guest's knock, in seconds. When it gets long, the long waits give way first, as far as one can
 * still hear that they are long; after that everything is sped up evenly.
 */
export function timing({ gaps, beat }: Rhythm): number[] {
  const S = Math.min(beat, SHORT), longs = gaps.filter(x => x === 'L').length, shorts = (gaps.length - longs) * S
  const L = longs ? clamp((MOST - shorts) / longs, S * 2, seconds('L', S)) : 0
  const speed = Math.min(1, MOST / Math.max(0.01, shorts + longs * L))
  return gaps.map(x => (x === 'L' ? L : S) * speed)
}
/** A knock as a dance loop on a grid of steps: which steps are hit, and after how many it starts again. */
export function steps(gaps: readonly Gap[]): { hits: Set<number>; loop: number } {
  const lay = (long: number) => onsets(gaps.map(x => (x === 'S' ? 1 : long)))
  let at = lay(3)
  if (at[at.length - 1] > 15) at = lay(2)
  const last = at[at.length - 1]
  return { hits: new Set(at), loop: last < 4 ? 4 : last < 8 ? 8 : 16 }
}

// ------------------------------------------------------------------ what the neighbours knock

const COPY: readonly (readonly string[])[] = [['SS', 'SSS'], ['SL', 'SSL'], ['SLS', 'SSLS', 'SLSS'], ['SLSL', 'SSLSL', 'SLSSL']]
export const TOP_STEP = 8
/** The knock to copy at a step of the ladder (1–8). */
export function pattern(step: number, rnd: Rnd, veryFirst: boolean): Gap[] {
  if (veryFirst) return ['S']
  if (step <= 4) return [...rnd.pick(COPY[step - 1])] as Gap[]
  const gaps: Gap[] = Array.from({ length: step - 1 }, () => 'S')
  const places = rnd.shuffle(gaps.map((_, i) => i).slice(1)), first = places[0]
  gaps[first] = 'L'
  const second = places.find(i => Math.abs(i - first) > 1)
  if (second != null && rnd.chance(0.6)) gaps[second] = 'L'
  return gaps
}
/** Nobody could mistake these for the secret: one lonely knock, or nine in a flurry. */
export const LONELY: Rhythm = { gaps: [], beat: 0.3 }
export const FLURRY: Rhythm = { gaps: Array.from({ length: 8 }, (): Gap => 'S'), beat: 0.15 }
/** Almost the secret: a knock missing, one too many, or the wait in another place. */
export function nearMiss(secret: readonly Gap[], rnd: Rnd): Gap[] {
  const out: Gap[][] = [], cut = (i: number) => secret.filter((_, k) => k !== i)
  if (secret.length >= 2) out.push(cut(rnd.int(0, secret.length - 1)))
  const extra = [...secret]
  extra.splice(rnd.int(0, secret.length), 0, 'S')
  out.push(extra)
  if (secret.includes('L') && secret.includes('S')) {
    const moved = [...secret.slice(1), secret[0]]
    if (!same(moved, secret)) out.push(moved)
  }
  return rnd.pick(out)
}
