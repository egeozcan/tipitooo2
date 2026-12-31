import { darken } from '../../kit'
import { BUNK, FULL, GLASS, GUEST_AT, PASSENGER, RAIL, STOP_Y, clothSpan, hemShift, region } from './geometry'
import { guest } from './guests'
import { NAVY, inkOf, lightOf, type Mask } from './light'
import { dolls, lightIn, type Plan, type Stops } from './logic'
import { doll } from './passengers'
import { CLOTH } from './props'
import { decor } from './rooms'
import { asleep } from './window'

/** Windows from far away, on the bridge: the same rooms as plain pictures. */
export interface Still {
  plan: Plan
  stops: Stops
  /** Who has left through the roof: a guest (its light), or the passenger. */
  out: Mask | 'passenger' | null
  /** The giant's light fills every window. */
  flood: Mask | null
}
const frame = (): string => `<rect x="-14" y="-14" width="628" height="488" rx="34" fill="${NAVY.stripe}"/><rect x="-2" y="-2" width="604" height="464" rx="20" fill="${darken(NAVY.stripe, 0.3)}"/>`
export const darkWindow = (): string => frame() + asleep()

export function stillWindow(w: Still): string {
  const all = [0, 1, 2], hems = w.flood == null ? all.map(i => STOP_Y[w.stops[i]] + hemShift(i)) : all.map(i => (w.flood! & (1 << i) ? GLASS.h : 0))
  const people = w.out === 'passenger' ? '' : null, lower = w.plan.rail && w.flood == null ? lightIn(w.stops, 'down') : 0
  let s = frame()
  for (const m of [0, 1, 2, 4, 3, 6, 5, 7]) {
    if (m && !w.plan.blinds.length) continue
    const r = region(m, hems)
    if (r.h <= 0) continue
    // Only the part below everything that hangs in front of it needs furniture; the rest is a coloured strip.
    const front = Math.max(0, ...[1, 2, 3, 4, 5, 6, 7].filter(n => n !== m && (n & m) === m).map(n => region(n, hems).h))
    let art = `<rect width="600" height="460" fill="${lightOf(m)}"/>`
    if (r.h > front + 8) {
      art += w.plan.rail && w.flood == null ? (front < RAIL - 20 ? decor(m, 0, RAIL) : '') + (r.h > RAIL ? decor(m, RAIL, FULL) : '') : decor(m, 0, FULL)
      // Whoever has not climbed out stays downstairs.
      if (m && m === lower && m !== w.out) art += `<g transform="translate(${GUEST_AT.down.x} ${GUEST_AT.down.y}) scale(${GUEST_AT.down.s})">${guest(m, inkOf(m), 'happy')}</g>`
      art += people ?? dolls(w.plan).map((who, i) => (w.plan.who === 'twins'
        ? `<g transform="translate(${BUNK.x} ${i ? BUNK.y.down : BUNK.y.up}) scale(${BUNK.s})">${doll(who, m)}</g>` : `<g transform="translate(${PASSENGER.x} ${PASSENGER.y})">${doll(who, m)}</g>`)).join('')
    }
    s += `<svg x="${r.x}" width="${r.w}" height="${r.h}" overflow="hidden"><g transform="translate(${-r.x} 0)">${art}</g></svg>`
  }
  if (w.flood == null) for (const i of [2, 1, 0]) if (w.plan.blinds.includes(i)) { const [a, b] = clothSpan(i); s += `<rect x="${a}" y="${hems[i]}" width="${b - a}" height="12" rx="4" fill="${CLOTH[i]}"/>` }
  return s + (w.plan.rail ? `<rect x="-8" y="${RAIL}" width="616" height="14" rx="6" fill="${NAVY.brass}"/>` : '')
}
