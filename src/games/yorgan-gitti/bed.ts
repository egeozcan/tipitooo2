import { cut, darken, lighten, smooth, type Pts } from '../../kit'
import { P } from './palette'

export interface BedShape {
  /** Edges and top of the mattress at rest. */
  left: number; right: number; top: number; bottom: number
  /** How far it is being pulled, −1 … 1: everything follows but the pinned right corner. */
  pull: number
  /** The pin is open: now the corner comes along. */
  loose: boolean
  /** How much the corner flaps up, 0 … 1. */
  flap: number
  /** 0 … 1: sagging under a landing. */
  sag: number
}
const STRIPES = 9

/** The mattress on the floor. Redrawn while it stretches; its pinned corner stays where it is. */
export function mattressArt(b: BedShape): string {
  const w = b.right - b.left, shift = b.pull * 90, h = b.bottom - b.top
  /** How much a point follows the pull: the corner is held at the lower right. */
  const at = (u: number, v: number): [number, number] => {
    const held = b.loose ? 0 : Math.max(0, u - 0.55) / 0.45, k = 1 - held * (0.35 + 0.65 * v)
    const x = b.left + u * w + shift * k, squeezed = Math.max(0, b.pull) * (b.loose ? 0 : 1)
    const hump = Math.sin(Math.PI * Math.min(1, Math.max(0, (u - 0.35) / 0.6))) * squeezed * 34 * (1 - v)
    const sag = Math.sin(Math.PI * u) * b.sag * 16 * (1 - v)
    const lift = b.flap * Math.max(0, u - 0.8) * 5 * 34
    return [x, b.top + v * h - hump + sag - lift]
  }
  const us = [0.02, 0.18, 0.34, 0.5, 0.66, 0.82, 0.96]
  const top = us.map(u => at(u, 0)), low = [...us].reverse().map(u => at(u, 1))
  const [lx, ly] = at(0, 0.5), [rx, ry] = at(1, 0.5)
  const side: Pts = [...top, [rx + 6, ry], ...low, [lx - 6, ly]]
  const stripes = Array.from({ length: STRIPES }, (_, i) => {
    const u = (i + 0.7) / (STRIPES + 0.4), [x0, y0] = at(u, 0.06), [xm, ym] = at(u, 0.5), [x1, y1] = at(u, 0.94)
    return `<path d="M${x0} ${y0}Q${xm + 5} ${ym} ${x1} ${y1}" stroke="${P.cotton}" stroke-width="13" fill="none" opacity=".85"/><path d="M${x0 + 11} ${y0}Q${xm + 16} ${ym} ${x1 + 11} ${y1}" stroke="${darken(P.mattress, 0.3)}" stroke-width="3" fill="none"/>`
  }).join('')
  const edge = (v: number) => smooth(us.map(u => at(u, v)), false)
  return cut.path(smooth(side, true, 0.9), P.mattress, { sh: 7 }) + stripes +
    `<path d="${edge(0.1)}" stroke="${lighten(P.mattress, 0.35)}" stroke-width="7" fill="none" stroke-linecap="round"/><path d="${edge(0.93)}" stroke="${darken(P.mattress, 0.3)}" stroke-width="7" fill="none" stroke-linecap="round"/>` +
    [0.17, 0.34, 0.5, 0.67].map(u => { const [x, y] = at(u, 0.52); return `<circle cx="${x}" cy="${y}" r="7" fill="${P.gold}"/><circle cx="${x}" cy="${y - 1}" r="3" fill="${darken(P.gold, 0.3)}"/>` }).join('')
}

/** The lace frill that hides the pin until it flops down. Hangs from (0, 0), about 110 wide. */
export const frillArt = (): string =>
  cut.path('M-60 -14Q0 -20 60 -14V22' + 'q-3 14 -12 14t-12 -14'.repeat(5) + 'Z', P.cotton, { sh: 4 }) +
    [-48, -24, 0, 24, 48].map(x => `<circle cx="${x}" cy="16" r="5" fill="${darken(P.mattress, 0.12)}"/>`).join('') + `<path d="M-56 -3Q0 -9 56 -3" stroke="${P.fuchsia}" stroke-width="5" fill="none" stroke-linecap="round"/>`
