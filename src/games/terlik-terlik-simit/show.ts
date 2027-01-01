import type { Game } from '../../kit'
import { OLD, SPAN, WET } from './layout'
import type { Mark } from './objects'
import { Cat } from './props'
import { unitAt, type Unit } from './rules'
import type { World } from './world'

/** Something to watch that an impatient finger can cut short. */
export class Show {
  skipped = false
  private cut: () => void = () => {}
  private gone = new Promise<void>(r => { this.cut = r })
  constructor(private g: Game) {}
  skip(): void { this.skipped = true; this.cut() }
  wait(sec: number): Promise<void> { return this.skipped ? Promise.resolve() : Promise.race([this.g.wait(sec), this.gone]) }
}

/** Lay a round's road: three painted prints, six wet cells, three grey prints. */
export function layRound(w: World, base: number, unit: Unit): void {
  for (let i = 0; i < SPAN; i++) {
    const wet = i >= OLD && i < OLD + WET, mark: Mark = unitAt(unit, i) ?? 'hop'
    w.street.set(base + i, wet ? { wet } : { mark, paint: i < OLD })
  }
}
/** Lay six wet cells after three old ones that stay as they are. */
export function layOwn(w: World, base: number): void { for (let i = 0; i < WET; i++) w.street.set(base + OLD + i, { wet: true }) }

/** Paint runs from print to print, one every quarter of a second, each in its own colour and note. */
export async function flood(w: World, from: number, to: number, show: Show, pace = 0.24): Promise<void> {
  for (let i = from; i <= to; i++) {
    w.street.fill(i, i - from, show.skipped ? (i - from) * 0.03 : 0)
    if (!show.skipped) await show.wait(pace)
  }
}
/** The street slides on, with the machine, until `base` is its first cell. */
export async function travel(w: World, base: number, d = 1.2): Promise<void> {
  const { roller, street } = w, here = roller.origin + roller.pos
  w.letGo()
  roller.parked = true
  roller.begin(base + OLD, base + OLD - here)
  for (const c of w.cats) c.leave()
  void street.slide(base, d)
  await roller.driveTo(0, d)
}
/** Kedi Hanım has found the next place where she must not lie. */
export function addCat(w: World, cell: number, kerb = false): Cat {
  const c = new Cat(w.g, w.street, w.roller, w.layers.cat, cell, kerb)
  w.cats.push(c)
  w.g.tap(c.art, () => { w.touch(); if (c.onRoad && !kerb) c.lift(); else void c.art.squash(0.25); w.g.sfx('horlama', { vol: 0.8 }) })
  return c
}
