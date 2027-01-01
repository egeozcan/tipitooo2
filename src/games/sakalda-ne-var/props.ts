import { C, cut, darken, lighten } from '../../kit'
import { P } from './palette'

/** The comb, 168 wide; the teeth point down and meet the finger at 0,0. One tooth is missing. */
export const combArt = (): string => {
  const teeth = [-72, -52, -32, -12, 8, 48, 68].map(x => cut.rect(x - 7, -44, 14, 62, 7, C.teal, { sh: 4 })).join('')
  return `${teeth}${cut.path('M-84 -50C-84 -84 -60 -96 0 -96S84 -84 84 -50V-36C84 -30 80 -28 74 -28H-74C-80 -28 -84 -30 -84 -36Z', C.teal, { sh: 5 })}
    <path d="M-66 -62C-58 -78 -30 -82 8 -82" stroke="${lighten(C.teal, 0.4)}" stroke-width="9" stroke-linecap="round" fill="none"/><rect x="-84" y="-42" width="168" height="8" fill="${darken(C.teal, 0.2)}"/><circle cx="60" cy="-64" r="8" fill="${darken(C.teal, 0.3)}"/>`
}
/** Dede's fist, in front of what it holds. */
export const fistArt = (side: number): string => `<g transform="scale(${side} 1)">${cut.path('M-26 -6C-30 -30 30 -34 34 -6C38 22 26 38 4 38S-22 20 -26 -6Z', P.skin, { sh: 4 })}
  ${[-15, 2, 18].map(y => cut.rect(-34, y - 9, 40, 17, 8.5, P.skin, { sh: 2.5 })).join('')}<path d="M8 -18Q26 -8 20 14" stroke="${P.skinDark}" stroke-width="5" fill="none" stroke-linecap="round"/></g>`

/** Lemon cologne with a rubber bulb. Stands on y = 52. */
export const cologneArt = (): string => `${cut.path('M-8 -36C-34 -60 -56 -48 -52 -28', 'none')}<path d="M4 -36C-20 -62 -44 -56 -46 -34" stroke="${C.cocoa}" stroke-width="6" fill="none" stroke-linecap="round"/>
  <g class="bulb">${cut.ellipse(-46, -18, 17, 21, C.tomato, { sh: 4 })}<ellipse cx="-51" cy="-26" rx="5" ry="7" fill="${lighten(C.tomato, 0.35)}"/></g>
  ${cut.path('M-26 -14C-26 -24 -18 -26 -10 -28H34C42 -26 50 -24 50 -14V40C50 48 46 52 38 52H-14C-22 52 -26 48 -26 40Z', '#E8F2B0', { sh: 5 })}
  <path d="M-26 2H50V40C50 48 46 52 38 52H-14C-22 52 -26 48 -26 40Z" fill="#CFE06A"/><path d="M-17 -14V36" stroke="#F8FBE0" stroke-width="7" stroke-linecap="round"/>
  ${cut.rect(-2, -44, 28, 18, 5, P.gold, { sh: 3 })}<path d="M26 -38h16" stroke="${P.goldDark}" stroke-width="7" stroke-linecap="round"/>
  <ellipse cx="14" cy="22" rx="20" ry="15" fill="${C.lemon}"/><path d="M32 16q8 -3 6 6q-4 6 -8 4z" fill="${C.lemon}"/><ellipse cx="7" cy="16" rx="6" ry="4" fill="#FFF6BE"/><path d="M4 4q8 -12 20 -6q-4 12 -20 6z" fill="${C.grass}"/>`

/** Waiting for a picture: a pale Dede, so that one sees who belongs in there. */
const nobody = '<path d="M-17 -18C-26 -62 26 -62 17 -18C42 -6 52 18 48 36L34 30L26 50L12 40L0 56L-12 40L-26 50L-34 30L-48 36C-52 18 -42 -6 -17 -18Z" fill="#BADDE5"/>'
/** The golden frame, 150 × 160, around whatever `inside` draws. Hangs on a nail. */
export const frameArt = (inside = nobody): string => `<path d="M-46 -74L0 -104L46 -74" stroke="${darken(P.tile, 0.4)}" stroke-width="5" fill="none"/><circle cy="-104" r="6" fill="${P.chrome}"/>
  ${cut.rect(-64, -69, 128, 138, 6, '#CFE9EE', { sh: 8 })}${inside}${frameRim()}`
/** Just the gold, `t` wide; thinner when it is held around the whole of Dede. */
export const frameRim = (t = 17): string => {
  const w = 75, h = 80, k = t / 17, knob = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="${13 * k}" fill="${P.goldLight}"/><circle cx="${x}" cy="${y}" r="${6 * k}" fill="${P.goldDark}"/>`
  const ring = (a: number, b: number, c: number, d: number) => `M${-a} ${-b}H${a}V${b}H${-a}ZM${-c} ${-d}V${d}H${c}V${-d}Z`
  return `<path d="${ring(w, h, w - t, h - t)}" fill="${C.ink}" opacity=".16" transform="translate(${3 * k} ${7 * k})"/><path d="${ring(w, h, w - t, h - t)}" fill="${P.gold}"/><path d="${ring(w - t * 0.3, h - t * 0.3, w - t * 0.62, h - t * 0.62)}" fill="${P.goldLight}"/><path d="${ring(w - t * 0.84, h - t * 0.84, w - t, h - t)}" fill="${P.goldDark}"/>
    ${[[-w, -h], [w, -h], [-w, h], [w, h]].map(([x, y]) => knob(x + Math.sign(-x) * t * 0.5, y + Math.sign(-y) * t * 0.5)).join('')}`
}
