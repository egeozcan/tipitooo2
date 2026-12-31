import { C, cut, darken, smooth } from '../../kit'
import { P } from './palette'

/** The thought bubble: a cloud of cotton, `w` × `h`, centred. */
export function bubbleArt(w: number, h: number): string {
  const x = w / 2, y = h / 2, n = 16
  const edge = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2, k = i % 2 ? 1 : 0.93, c = Math.cos(a), s = Math.sin(a), r = 1 / (Math.abs(c) ** 3.4 + Math.abs(s) ** 3.4) ** (1 / 3.4)
    return [c * r * x * k, s * r * y * k] as const
  })
  return cut.path(smooth(edge), P.cotton, { sh: 7 }) + `<path d="${smooth(edge.map(([a, b]) => [a * 0.92, b * 0.92] as const))}" fill="#E4F1F8"/>`
}
/** One plain quilt of the dream, 90 × 26, standing on y = 0. */
export const plainQuilt = (): string => cut.path('M-45 -13C-45 -26 -36 -26 -28 -26Q-14 -30 0 -26Q14 -30 28 -26C36 -26 45 -26 45 -13C45 0 36 0 28 0H-28C-36 0 -45 0 -45 -13Z', P.cream, { sh: 3 }) +
  `<path d="M-43 -9Q0 -4 43 -9C42 0 36 0 28 0H-28C-36 0 -42 0 -43 -9Z" fill="${darken(P.cream, 0.13)}"/><path d="M-34 -16H34" stroke="${P.saffron}" stroke-width="2.500" stroke-dasharray="5 5" stroke-linecap="round" opacity=".7"/>`
/** The bed as a minibus: 124 wide, on the road y = 0. `.wheel`s turn. */
export function busArt(): string {
  const wheel = (x: number) => `<g transform="translate(${x} -11)"><circle r="11" fill="${C.ink}"/><g class="wheel"><circle r="6" fill="#C9D3E3"/><path d="M0 -6V6" stroke="${C.ink}" stroke-width="2.500"/></g></g>`
  return cut.path('M-58 -10V-26Q-58 -34 -50 -34H44Q50 -34 54 -28L64 -20V-10Z', P.fuchsia, { sh: 3 }) + `<path d="M-58 -16H64" stroke="${P.gold}" stroke-width="4"/><circle cx="59" cy="-19" r="5" fill="${C.lemon}"/>` +
    wheel(-34) + wheel(36)
}
export const puffArt = (r: number): string => cut.circle(0, 0, r, P.cotton, { sh: 4 })
