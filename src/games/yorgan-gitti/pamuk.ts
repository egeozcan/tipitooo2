import { cut, darken, face, lighten, type Mood } from '../../kit'
import { P, put } from './palette'

const APRON = '#23306F', SHIRT = '#F7E7C8', SKIN = '#E0A273'

const puff = (list: readonly (readonly [number, number, number])[], fill: string) => list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`).join('')

/** Height of the top of Pamuk's head, where the parcels land. */
export const HEAD_TOP = 150
export type PamukPose = 'carry' | 'bow' | 'slurp' | 'push'

/** Apprentice Pamuk, 170 high, standing on y = 0. He carries the parcels on his cotton-ball hair. */
export function pamukArt(mood: Mood = 'smile', pose: PamukPose = 'carry', look?: [number, number]): string {
  const arm = (s: number, d: string, hx: number, hy: number) => cut.stroke(d, s < 0 ? darken(SHIRT, 0.1) : SHIRT, 17, { sh: 2 }) + `<path d="${d}" fill="none" stroke="${P.fuchsia}" stroke-width="17" stroke-dasharray="4 10" opacity=".5"/><circle cx="${hx}" cy="${hy}" r="10" fill="${SKIN}"/>`
  const arms = pose === 'carry' ? arm(-1, 'M-24 -66C-52 -70 -58 -104 -47 -136', -45, -142) + arm(1, 'M24 -66C52 -70 58 -104 47 -136', 45, -142)
    : pose === 'push' ? arm(-1, 'M-24 -62C-44 -62 -56 -68 -68 -76', -74, -79) + arm(1, 'M20 -60C-10 -50 -46 -54 -62 -58', -69, -59)
    : arm(-1, 'M-24 -64C-44 -52 -40 -36 -18 -36', -10, -38) + arm(1, 'M24 -64C44 -52 40 -36 18 -36', 10, -38)
  return `<path d="M-15 -26V-8M15 -26V-8" stroke="#3E5AA8" stroke-width="20"/>` + cut.path('M-36 0Q-36 -15 -18 -15Q-4 -15 -4 0Z', '#F2553D', { sh: 3 }) + cut.path('M36 0Q36 -15 18 -15Q4 -15 4 0Z', '#F2553D', { sh: 3 }) +
    cut.path('M-30 -22C-34 -56 -26 -80 0 -80C26 -80 34 -56 30 -22Z', SHIRT, { sh: 4 }) + `<path d="M-31 -44H31M-30 -60H30" stroke="${P.fuchsia}" stroke-width="6" opacity=".55"/>` +
    cut.path('M-22 -70H22L31 -18Q0 -8 -31 -18Z', APRON, { sh: 2 }) + `<path d="M-15 -46H15V-34Q0 -26 -15 -34Z" fill="${lighten(APRON, 0.2)}"/><path d="M-15 -44H15" stroke="${P.gold}" stroke-width="3" stroke-dasharray="5 4"/>` +
    // His tape measure, forever round his neck.
    `<path d="M-19 -76C-24 -60 -20 -48 -16 -36M19 -76C24 -60 21 -50 19 -42" stroke="${P.saffron}" stroke-width="8" fill="none"/><path d="M-19 -76C-24 -60 -20 -48 -16 -36M19 -76C24 -60 21 -50 19 -42" stroke="#7B4A2E" stroke-width="8" stroke-dasharray="2 5" fill="none"/>` +
    `<g class="head">` + puff([[-34, -118, 19], [34, -118, 19], [-22, -136, 20], [22, -136, 20], [0, -142, 21]], darken(P.cotton, 0.08)) +
    cut.path('M-32 -104C-34 -126 -18 -134 0 -134C18 -134 34 -126 32 -104C31 -84 18 -74 0 -74C-18 -74 -31 -84 -32 -104Z', SKIN, { sh: 0 }) +
    puff([[-31, -112, 12], [31, -112, 12], [-22, -127, 14], [-1, -132, 15], [21, -127, 14]], P.cotton) + put(0, -98, face(mood, 0.82, { look, gap: 18 })) + `</g>` + arms
}
