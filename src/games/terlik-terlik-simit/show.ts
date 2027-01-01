import type { Game } from '../../kit'
import { OLD, SPAN, WET } from './layout'
import { L } from './lines'
import type { Mark } from './objects'
import { Cat } from './props'
import { unitAt, type Unit } from './rules'
import type { World } from './world'

/** Which wet cell the cat sleeps on, and how many cells before it she is lifted. */
export const CAT_CELL = 4
const CAT_AHEAD = 1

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
/** How long before the end of the way the cat is put down, so that she lies there when it ends. */
const CAT_DOWN = 0.62
/** The street slides on, with the machine, until `base` is its first cell. */
export async function travel(w: World, base: number, d = 1.2): Promise<void> {
  const { roller, street } = w, here = roller.origin + roller.pos
  w.letGo()
  roller.parked = true
  roller.begin(base + OLD, base + OLD - here)
  for (const c of w.cats) c.leave()
  w.g.after(Math.max(0, d - CAT_DOWN), () => { for (const c of w.cats) c.putDown() })
  void street.slide(base, d)
  await roller.driveTo(0, d)
  w.letGo()
}
/** Where she must not lie on the next road. There is only one Kedi Hanım: if she is on the engine, she comes along and is put down there. */
export function nextCat(w: World, cell: number): void {
  const c = w.cats.find(c => c.riding)
  if (c) c.ride(cell); else addCat(w, cell)
}
/** Kedi Hanım has found the next place where she must not lie, or a harmless one on the kerb. */
export function addCat(w: World, cell: number, kerb = false): Cat {
  const c = new Cat(w.g, w.street, w.roller, w.layers.cat, cell, kerb)
  w.cats.push(c)
  w.g.tap(c.art, () => { w.touch(); if (!w.scene.catTouched?.() && c.onRoad) liftCat(w, c); else { void c.art.squash(0.25); w.g.sfx('horlama', { vol: 0.8 }) } })
  return c
}
/** With her permission. Dudu Hanım asks for it once a session. */
export function liftCat(w: World, c: Cat): void {
  if (!c.onRoad) return
  c.lift()
  if (w.askedCat || w.g.isTalking) return
  w.askedCat = true
  void w.g.say(L.dudu.cat)
}
/** The machine lifts her when it is two cells off. */
export function makeWay(w: World, cell: number): void {
  for (const c of w.cats) if (c.at > w.roller.origin + cell && c.at <= w.roller.origin + cell + CAT_AHEAD + 1) liftCat(w, c)
}
