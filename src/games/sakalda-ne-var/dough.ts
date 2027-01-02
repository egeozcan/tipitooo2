import { cut } from '../../kit'
import { P } from './palette'
import { silhouette, type ThingId } from './things'

/** Hamdi's board with a ball of dough. It hangs from his shoulders like a hawker's tray, so that both hands are free now and then. */
export const boardArt = (): string => `<g transform="translate(0 -92)"><path d="M-58 8C-54 -14 -46 -34 -37 -49M58 8C54 -14 46 -34 37 -49" stroke="${P.woodDark}" stroke-width="7" stroke-linecap="round" fill="none"/>${cut.rect(-72, 0, 144, 17, 8, P.wood, { sh: 5 })}<rect x="-64" y="3" width="128" height="5" rx="2.5" fill="${P.woodLight}"/>
  <g class="ball">${cut.path('M-36 2C-42 -30 -18 -42 4 -40C30 -38 42 -22 36 2Z', P.dough, { sh: 3 })}<path d="M-20 -22Q-10 -32 4 -31" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/></g></g>`
export const biscuitArt = (id: ThingId): string => `<g transform="scale(.44)"><g transform="translate(5 14)">${silhouette(id, P.biscuitDark)}</g>${silhouette(id, P.biscuit)}<circle cx="-40" cy="10" r="6" fill="${P.biscuitDark}"/><circle cx="20" cy="30" r="6" fill="${P.biscuitDark}"/><circle cx="50" cy="-30" r="6" fill="${P.biscuitDark}"/></g>`
/** A strip of dough from 0 to `w`, hanging in waves. */
export function stripPath(w: number, wave: number, t: number): string {
  let top = `M0 -22`, bottom = ''
  const n = Math.max(2, Math.round(w / 18))
  for (let i = 1; i <= n; i++) {
    const x = (w * i) / n, y = Math.sin(x / 46 + t * 9) * wave * Math.min(1, x / 120)
    top += `L${x.toFixed(1)} ${(y - 22).toFixed(1)}`; bottom = `L${x.toFixed(1)} ${(y + 22).toFixed(1)}` + bottom
  }
  return `${top}${bottom}L0 22Z`
}
/** The dough after it has landed on a head. */
export const hoodArt = (): string => `${cut.path('M-64 44C-80 10 -66 -38 0 -44S80 10 64 44C58 60 44 50 42 34C36 16 20 12 0 12S-36 16 -42 34C-44 54 -58 62 -64 44Z', P.dough, { sh: 5 })}<path d="M-46 -8C-36 -26 -14 -32 8 -32" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M-60 40q6 16 4 28M54 46q2 12 0 20" stroke="${P.dough}" stroke-width="13" stroke-linecap="round"/>`
