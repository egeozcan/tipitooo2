import { MIRROR, TOUCHING } from './layout'
import type { Kind } from './nut-art'

/** What a nut is doing. `calm`: Kestane leaning on Fındık. Ceviz with one laughing neighbour stays `shut`. */
export type Mood = 'shut' | 'laugh' | 'sleep' | 'sad' | 'calm'
/** By day laughter wins, at night sleep. */
export type Mode = 'day' | 'night'
/** Place of each nut of a cast: hollow 0 … 5, or `WAITING`. */
export type Places = readonly number[]
export const WAITING = 6

/** Everybody's mood follows from the seating alone. Nuts on the counter keep to themselves. */
export function moodsOf(cast: readonly Kind[], at: Places, mode: Mode): Mood[] {
  const inHollow: number[] = Array(6).fill(-1)
  at.forEach((h, i) => { if (h < WAITING) inHollow[h] = i })
  const near = at.map(h => (h < WAITING ? TOUCHING[h].map(n => inHollow[n]).filter(i => i >= 0) : []))
  const mood: (Mood | null)[] = cast.map(() => null)
  const count = (i: number, m: Mood) => near[i].filter(n => mood[n] === m).length
  /** Kestane takes part only when Fındık is beside her. */
  const joins = (i: number) => cast[i] === 'fistik' || cast[i] === 'findik' || (cast[i] === 'kestane' && near[i].some(n => cast[n] === 'findik'))
  const spread = (next: (i: number) => Mood | null) => {
    for (let changed = true; changed;) {
      changed = false
      cast.forEach((_, i) => { if (!mood[i]) { mood[i] = next(i); changed ||= !!mood[i] } })
    }
  }
  const laughs = (i: number): Mood | null =>
    cast[i] === 'leblebi' || (joins(i) && count(i, 'laugh') > 0) || (cast[i] === 'ceviz' && count(i, 'laugh') > 1) ? 'laugh' : null
  const sleeps = (i: number): Mood | null =>
    cast[i] === 'badem' || (joins(i) && count(i, 'sleep') > 0) || (mode === 'night' && cast[i] === 'leblebi' && count(i, 'sleep') > 1) ? 'sleep' : null
  if (mode === 'day') { spread(laughs); spread(sleeps) } else { spread(sleeps); spread(laughs) }
  return mood.map((m, i) => m ?? (cast[i] !== 'kestane' ? 'shut' : joins(i) ? 'calm' : 'sad'))
}
/** Is this nut where it should be in its mind? Badem may sleep through everything. */
export const content = (kind: Kind, mood: Mood, mode: Mode): boolean => mood === (mode === 'night' || kind === 'badem' ? 'sleep' : 'laugh')
export const allContent = (cast: readonly Kind[], at: Places, mode: Mode): boolean =>
  at.every(h => h < WAITING) && moodsOf(cast, at, mode).every((m, i) => content(cast[i], m, mode))

export interface Step { nut: number; to: number }

/**
 * How many drops every seating of a cast is away from a win. A drop seats or moves one nut; on a full tray two nuts
 * swap. With `last`, that nut waits in its cone and only jumps in when everybody else sits.
 */
export class Solver {
  private dist: Int8Array
  private others: Kind[]
  private ids: number[]
  constructor(readonly cast: readonly Kind[], readonly mode: Mode, readonly last = -1) {
    this.ids = cast.map((_, i) => i).filter(i => i !== last)
    this.others = this.ids.map(i => cast[i])
    this.dist = new Int8Array(7 ** this.others.length).fill(-1)
    this.fill()
  }
  private code(at: Places): number { return at.reduce((n, h) => n * 7 + h, 0) }
  private mine(at: Places): number[] { return this.ids.map(i => at[i]) }
  /** Where the one in the cone would set off the whole tray, if anywhere. */
  lastWins(at: Places): number {
    if (this.ids.some(i => at[i] === WAITING)) return -1
    for (let h = 0; h < 6; h++) {
      if (this.ids.some(i => at[i] === h)) continue
      if (allContent(this.cast, at.map((p, i) => (i === this.last ? h : p)), this.mode)) return h
    }
    return -1
  }
  /** Breadth first, backwards from every winning seating. Seatings are numbers in base 7, so this takes a few milliseconds. */
  private fill(): void {
    const n = this.others.length, unit = Array.from({ length: n }, (_, i) => 7 ** (n - 1 - i))
    let front: number[] = []
    const seat = (at: number[]) => {
      if (at.length === n) {
        if (this.last < 0 ? !allContent(this.others, at, this.mode) : this.lastWins(this.withLast(at)) < 0) return
        this.dist[this.code(at)] = 0; front.push(this.code(at))
        return
      }
      for (let h = 0; h < 6; h++) if (!at.includes(h)) seat([...at, h])
    }
    seat([])
    const at: number[] = Array(n).fill(0)
    for (let d = 1; front.length; d++) {
      const next: number[] = []
      const reach = (c: number) => { if (this.dist[c] < 0) { this.dist[c] = d; next.push(c) } }
      for (const c of front) {
        let taken = 0
        for (let i = 0; i < n; i++) { at[i] = Math.floor(c / unit[i]) % 7; if (at[i] < WAITING) taken |= 1 << at[i] }
        for (let i = 0; i < n; i++) {
          if (at[i] === WAITING) continue
          reach(c + (WAITING - at[i]) * unit[i])
          for (let h = 0; h < 6; h++) if (!(taken & (1 << h))) reach(c + (h - at[i]) * unit[i])
          if (taken === 63) for (let j = i + 1; j < n; j++) reach(c + (at[j] - at[i]) * (unit[i] - unit[j]))
        }
      }
      front = next
    }
  }
  private withLast(at: Places): number[] {
    const full: number[] = Array(this.cast.length).fill(WAITING)
    this.ids.forEach((i, k) => { full[i] = at[k] })
    return full
  }
  /** Drops until the win, without the one in the cone. -1: can't be won. */
  left(at: Places): number { return this.dist[this.code(this.mine(at))] }
  /** Every first drop of a shortest win. */
  best(at: Places): Step[] {
    const now = this.left(at), out: Step[] = []
    if (now <= 0) return out
    const full = this.last < 0 && at.length === 6 && at.every(h => h < WAITING)
    for (const i of this.ids) for (let h = 0; h < 6; h++) {
      const there = this.ids.find(k => at[k] === h)
      if (there === i || (there != null && !full)) continue
      const to = at.map((p, k) => (k === i ? h : k === there ? at[i] : p))
      if (this.left(to) === now - 1) out.push({ nut: i, to: h })
    }
    return out
  }
}

/** The same deal up to which twin sits where, and up to turning the tray round. */
export function dealKey(cast: readonly Kind[], at: Places): string {
  const one = (flip: boolean) => cast.map((k, i) => `${k}${at[i] === WAITING ? 'w' : flip ? MIRROR[at[i]] : at[i]}`).sort().join()
  return [one(false), one(true)].sort()[0]
}
