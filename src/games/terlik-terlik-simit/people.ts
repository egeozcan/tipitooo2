import { C, cut, darken, face, lighten, roundPoly, type Mood } from '../../kit'
import { P } from './palette'

const line = (d: string, c: string, w: number) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`

// ------------------------------------------------------------------ Dudu Hanım

export interface DuduPose { mouth?: 'flat' | 'twitch' | 'speak'; look?: [number, number]; salute?: boolean; lever?: 'hand' | 'none'; lids?: number }
/** The driver, 90 high, feet on 0,0. Her mouth is a ruler. It moves once in a lifetime. */
export function duduArt({ mouth = 'flat', look = [0.4, 0], salute = false, lever, lids = 0 }: DuduPose = {}): string {
  const eye = (x: number) => `<circle cx="${x + look[0] * 3}" cy="${-43 + look[1] * 3}" r="4.6" fill="${C.ink}"/><circle cx="${x + look[0] * 3 + 1.5}" cy="${-44.6 + look[1] * 3}" r="1.5" fill="#fff"/>` +
    (lids ? `<path d="M${x - 8} -50H${x + 8}V${-50 + lids * 7}H${x - 8}Z" fill="${P.skin}"/>` + line(`M${x - 6} ${-50 + lids * 7}H${x + 6}`, darken(P.skinShade, 0.3), 2.6) : '')
  const mouths = { flat: line('M-9 -30H9', C.ink, 3.6), twitch: line('M-9 -29H3Q9 -29 12 -35', C.ink, 3.6) + line('M14 -39L17 -36', darken(P.skinShade, 0.25), 2.6), speak: `<rect x="-8" y="-33" width="16" height="6.5" rx="3" fill="#8c2f45"/>` }
  const arm = (d: string, hx: number, hy: number) => cut.stroke(d, P.navy, 10, { sh: 2 }) + cut.circle(hx, hy, 6.5, P.skin, { sh: 2 })
  const held = lever === 'hand' ? `<g transform="translate(40 -46) rotate(14)">${cut.line([[0, 8], [3, -24]], '#8C86A0', 7, { sh: 2 })}${cut.circle(3, -28, 8.5, C.tomato, { sh: 2 })}</g>` : ''
  return cut.path(roundPoly([[-15, -10], [-2, -10], [-2, 0], [-19, 0]], 4), C.ink, { sh: 0 }) + cut.path(roundPoly([[2, -10], [15, -10], [19, 0], [2, 0]], 4), C.ink, { sh: 0 }) +
    (salute ? '' : arm('M-18 -20L-27 -10', -28, -8)) + held +
    cut.path('M-19 -28C-19 -34 19 -34 19 -28L23 -6H-23Z', P.navy, { sh: 4 }) +
    cut.path('M-19 -28C-19 -34 -7 -33 -6 -31L-3 -6H-22ZM19 -28C19 -34 7 -33 6 -31L3 -6H22Z', P.vis, { sh: 0 }) + `<path d="M-20.5 -17H-4.3L-3.6 -11.5H-21.5ZM20.5 -17H4.3L3.6 -11.5H21.5Z" fill="${P.stripe}"/>` +
    `<path d="M-25 -44C-32 -36 -30 -26 -20 -26H20C30 -26 32 -36 25 -44Z" fill="#5A3527"/>` +
    cut.ellipse(0, -42, 23.5, 20, P.skin, { sh: 3 }) + `<ellipse cx="-15" cy="-34" rx="5" ry="3.6" fill="${C.pink}" opacity=".8"/><ellipse cx="15" cy="-34" rx="5" ry="3.6" fill="${C.pink}" opacity=".8"/>` +
    eye(-9) + eye(9) + mouths[mouth] +
    cut.path('M-30 -51C-36 -84 -14 -92 0 -92C14 -92 36 -84 30 -51Z', P.vis, { sh: 3 }) + `<path d="M-31 -62H31L30.5 -55H-30.5Z" fill="${P.stripe}"/><path d="M-20 -74C-18 -82 -10 -86 -4 -86" stroke="${P.visLight}" stroke-width="5" fill="none" stroke-linecap="round"/>` +
    cut.path('M-32 -55H40C44 -55 45 -47 39 -47H-32C-36 -47 -36 -55 -32 -55Z', P.visShade, { sh: 3 }) +
    (salute ? arm('M19 -22L36 -32L26 -48', 25, -50) : lever === 'hand' ? arm('M18 -22L36 -36', 40, -42) : arm('M18 -22L32 -18', 34, -18))
}

// ------------------------------------------------------------------ Başkan Bey

export type MayorPose = 'stroll' | 'admire' | 'wary' | 'dizzy' | 'notice' | 'wonder' | 'stroke' | 'proud' | 'offer' | 'snip' | 'bow'
interface MayorLook { mood: 'smug' | 'o' | 'tongue' | 'scrunch' | 'bliss'; look: [number, number]; left: [number, number, number, number]; right: [number, number, number, number]; scissors: 'shoulder' | 'open' | 'shut' | 'none'; swell?: number; tilt?: number }
/** Arms: elbow and hand, measured from the shoulder. */
const POSES: Record<MayorPose, MayorLook> = {
  stroll: { mood: 'smug', look: [-0.6, 0], left: [-20, 22, -14, 44], right: [22, 16, 16, -16], scissors: 'shoulder' },
  admire: { mood: 'o', look: [-1, 0], left: [-26, 8, -42, -12], right: [22, 16, 16, -16], scissors: 'shoulder', tilt: -9 },
  wary: { mood: 'scrunch', look: [-1, 0.2], left: [-24, 2, -38, -22], right: [22, 16, 16, -16], scissors: 'shoulder', tilt: 6 },
  dizzy: { mood: 'scrunch', look: [0, 0], left: [-28, 18, -46, 30], right: [28, 18, 46, 30], scissors: 'none', tilt: 5 },
  notice: { mood: 'o', look: [-1, 1], left: [-26, 20, -44, 34], right: [20, 24, 14, 42], scissors: 'none', tilt: -5 },
  wonder: { mood: 'o', look: [-0.2, 1], left: [-30, -2, -18, -26], right: [30, -2, 18, -26], scissors: 'none' },
  stroke: { mood: 'bliss', look: [-0.8, 0.6], left: [-28, 14, -30, -18], right: [24, 20, 20, 42], scissors: 'none' },
  proud: { mood: 'bliss', look: [0, 0], left: [-34, 16, -22, 38], right: [34, 16, 22, 38], scissors: 'none', swell: 1 },
  offer: { mood: 'smug', look: [0.6, 0.6], left: [-26, 18, -18, 40], right: [30, 10, 44, 24], scissors: 'open' },
  snip: { mood: 'bliss', look: [1, 0.6], left: [-26, 18, -18, 40], right: [30, 10, 46, 22], scissors: 'shut' },
  bow: { mood: 'bliss', look: [0, 1], left: [-22, 18, 4, 30], right: [34, 4, 54, 14], scissors: 'none', tilt: -8 },
}
/** The faces he pulls for the prints, in the same order as `GRIMACES`. */
export const GRIMACE_LOOKS: MayorLook['mood'][] = ['o', 'bliss', 'tongue', 'scrunch']

/** Paper scissors as long as his arm. The hinge is at 0,0, the blades point to the right. */
const scissorsArt = (open: number) => {
  const half = (s: number) => `<g transform="rotate(${s * open})">${cut.path(`M-8 ${s * 2}L62 ${s * -3}C70 ${s * 0} 66 ${s * 6} 58 ${s * 8}L-8 ${s * 10}Z`, s > 0 ? '#DFE6F2' : '#BFCADF', { sh: 2 })}${cut.circle(-28, s * 11, 14, C.tomato, { sh: 2 })}<circle cx="-28" cy="${s * 11}" r="7" fill="${P.navy}"/>${line(`M-16 ${s * 7}L-4 ${s * 4}`, C.tomato, 9)}</g>`
  return half(-1) + half(1) + `<circle r="5" fill="${C.marigold}"/>`
}
const MOUSTACHE = 'M0 -6C10 -18 26 -18 34 -8C41 0 50 -3 53 -12C59 8 44 24 26 22C13 20 5 14 0 8C-5 14 -13 20 -26 22C-44 24 -59 8 -53 -12C-50 -3 -41 0 -34 -8C-26 -18 -10 -18 0 -6Z'
function mayorFace({ mood, look }: Pick<MayorLook, 'mood' | 'look'>): string {
  const [x, y] = [look[0] * 5, look[1] * 4]
  const eye = (cx: number, r = 7.5) => `<circle cx="${cx + x}" cy="${-19 + y}" r="${r}" fill="${C.ink}"/><circle cx="${cx + x + 2.4}" cy="${-21.6 + y}" r="2.5" fill="#fff"/>`
  const up = (cx: number) => line(`M${cx - 9} -15Q${cx} -28 ${cx + 9} -15`, C.ink, 5), brow = (cx: number, l: number, r: number) => line(`M${cx - 9} ${l - 5}L${cx + 9} ${r - 5}`, '#5A3527', 6)
    const parts = {
    smug: [eye(-19) + eye(19) + brow(-19, -27, -31) + brow(19, -33, -29), line('M-9 27Q0 33 9 27', C.ink, 4.5)],
    o: [eye(-19, 9.5) + eye(19, 9.5) + brow(-19, -32, -37) + brow(19, -37, -32), `<ellipse cy="31" rx="9" ry="10" fill="#8c2f45"/><ellipse cy="36" rx="5" ry="3" fill="#ff8fa3"/>`],
    bliss: [up(-19) + up(19), `<path d="M-12 25H12Q12 39 0 39Q-12 39 -12 25Z" fill="#8c2f45"/><ellipse cy="35" rx="6" ry="3" fill="#ff8fa3"/>`],
    tongue: [eye(-19) + up(19), `<path d="M-10 26H10V30H-10Z" fill="#8c2f45"/><path d="M-4 29H10V39Q3 48 -4 39Z" fill="#ff8fa3"/>`],
    scrunch: [line('M-28 -28L-13 -21L-28 -13M28 -28L13 -21L28 -13', C.ink, 5), line('M-12 31Q-6 24 0 31Q6 38 12 31', C.ink, 4.5)],
  }[mood]
  return `<circle cx="-37" cy="4" r="8" fill="${C.pink}" opacity=".8"/><circle cx="37" cy="4" r="8" fill="${C.pink}" opacity=".8"/>` + parts[0] + parts[1] +
    `<g class="tache" transform="translate(0 7) scale(.88)">${cut.path(MOUSTACHE, '#5A3527', { sh: 3 })}${line('M-38 4Q-24 -4 -10 6M38 4Q24 -4 10 6', '#7C5140', 3.5)}</g>`
}
/** The mayor, 220 high, feet on 0,0: an egg in a navy suit. `steep`: he holds the scissors downwards. */
export function mayorArt(pose: MayorPose, mood?: MayorLook['mood'], steep = false): string {
  const p = POSES[pose], k = 1 + (p.swell ?? 0) * 0.1, sh = 52 * k
  const arm = (s: number, a: [number, number, number, number]) => cut.stroke(`M${s * sh} -76L${s * sh + a[0]} ${-76 + a[1]}L${s * sh + a[2]} ${-76 + a[3]}`, P.navyDark, 17, { sh: 3 }) +
    cut.circle(s * sh + a[2], -76 + a[3], 11, C.snow, { sh: 3 })
  const hand = { x: sh + p.right[2], y: -76 + p.right[3] }
  // Upright there is no room beside him: the blades point down at the bow.
  const held = steep ? `translate(${hand.x + 9} ${hand.y + 18}) rotate(62) scale(.8)` : `translate(${hand.x + 26} ${hand.y - 2}) rotate(12)`
  const scissors = { none: '', shoulder: `<g transform="translate(${hand.x + 3} ${hand.y - 18}) rotate(-78)">${scissorsArt(4)}</g>`, open: `<g transform="${held}">${scissorsArt(20)}</g>`, shut: `<g transform="${held}">${scissorsArt(1)}</g>` }[p.scissors]
  const shoe = (s: number) => `<g class="foot${s > 0 ? 'R' : 'L'}">${cut.path(`M${s * 8} -20H${s * 26}V-12C${s * 42} -12 ${s * 46} -6 ${s * 46} 0H${s * 8}Z`, '#9A3F35', { sh: 3 })}<path d="M${s * 7} -3H${s * 47}V2H${s * 7}Z" fill="${C.ink}"/></g>`
  return shoe(-1) + shoe(1) + `<g transform="rotate(${p.tilt ?? 0} 0 -14)">` +
    cut.path(`M0 -168C34 -168 ${56 * k} -118 ${60 * k} -76C${62 * k} -34 38 -14 0 -14C-38 -14 ${-62 * k} -34 ${-60 * k} -76C${-56 * k} -118 -34 -168 0 -168Z`, P.navy) +
    `<path d="M-52 -96C-42 -140 -28 -166 0 -166C28 -166 42 -140 52 -96C32 -76 -32 -76 -52 -96Z" fill="${P.skin}"/>` +
    `<path d="M-16 -82H16L0 -46Z" fill="${C.snow}"/><path d="M0 -50V-16" stroke="${P.navyDark}" stroke-width="3.5"/><circle cx="9" cy="-36" r="3.5" fill="${C.marigold}"/><circle cx="9" cy="-24" r="3.5" fill="${C.marigold}"/>` +
    `<path d="M${-49 * k} -96L${-58 * k} -72L26 -15L46 -28Z" fill="${P.sash}"/><path d="M${-53 * k} -86L34 -20" stroke="${lighten(P.sash, 0.35)}" stroke-width="3.5"/>` + cut.circle(-22, -62, 12, C.marigold, { sh: 3 }) + `<circle cx="-22" cy="-62" r="6.5" fill="${C.lemon}"/>` +
    arm(-1, p.left) + `<g transform="translate(0 -116) scale(.9)">${mayorFace({ mood: mood ?? p.mood, look: p.look })}</g>` +
    `<g class="hat">${cut.path(roundPoly([[-27, -214], [27, -214], [31, -158], [-31, -158]], 6), P.navyDark, { sh: 3 })}<path d="M-30 -172H30L31 -158H-31Z" fill="${P.sash}"/>${cut.rect(-44, -161, 88, 12, 6, P.navyDark, { sh: 3 })}<path d="M-19 -206V-180" stroke="${lighten(P.navy, 0.25)}" stroke-width="5" stroke-linecap="round"/></g>` +
    arm(1, p.right) + scissors + '</g>'
}

// ------------------------------------------------------------------ Kedi Hanım

/** A loaf of cream cat, 96 × 84, lying on 0,0. Nothing has ever woken her. */
export const catArt = (cushion = false): string =>
  (cushion ? cut.path('M-56 -14C-62 -20 -52 -26 0 -26C52 -26 62 -20 56 -14C62 2 54 8 44 6C20 12 -20 12 -44 6C-54 8 -62 2 -56 -14Z', P.velvet, { sh: 4 }) + `<circle cx="-54" cy="6" r="6" fill="${C.marigold}"/><circle cx="54" cy="6" r="6" fill="${C.marigold}"/><path d="M-40 -2Q0 6 40 -2" stroke="${lighten(P.velvet, 0.25)}" stroke-width="3.5" fill="none" stroke-linecap="round"/>` : `<ellipse cy="2" rx="50" ry="8" fill="${C.ink}" opacity=".16"/>`) +
  `<g class="loaf" transform="translate(0 ${cushion ? -18 : 0})">` + cut.stroke('M38 -14C58 -14 56 6 34 4', P.creamShade, 13, { sh: 3 }) +
  cut.path('M-46 -14C-48 -44 -22 -54 4 -54C32 -54 48 -38 48 -18C48 0 36 3 0 3C-34 3 -45 0 -46 -14Z', P.cream, { sh: 5 }) + `<path d="M12 -50C18 -44 18 -38 14 -34M26 -46C31 -40 31 -35 28 -31M38 -37C41 -33 41 -29 39 -26" stroke="${P.creamShade}" stroke-width="5" stroke-linecap="round" fill="none"/>` +
  cut.path('M-44 -52L-40 -76L-24 -62Z', P.cream, { sh: 0 }) + cut.path('M-10 -62L4 -76L8 -50Z', '#8E8AA0', { sh: 0 }) + `<path d="M-38 -58L-36.5 -68L-29 -61Z" fill="${C.pink}"/>` +
  cut.ellipse(-17, -42, 31, 25, P.cream, { sh: 3 }) + `<g transform="translate(-19 -38)">${line('M-17 -3Q-11 3 -5 -3M7 -3Q13 3 19 -3', C.ink, 3.6)}<path d="M-2 3H5L1.5 7Z" fill="${C.rose}"/>${line('M1.5 7Q-2 12 -6 9M1.5 7Q5 12 9 9', C.ink, 2.8)}<ellipse cx="-19" cy="6" rx="5" ry="3.5" fill="${C.pink}" opacity=".7"/><ellipse cx="21" cy="6" rx="5" ry="3.5" fill="${C.pink}" opacity=".7"/></g></g>`

// ------------------------------------------------------------------ neighbours

export type Neighbour = 'cayci' | 'bigudi' | 'cocuk'
export const NEIGHBOURS: Neighbour[] = ['cayci', 'bigudi', 'cocuk']
/** Head and shoulders at a window, about 104 wide; the sill is at y = 0. */
export function neighbourArt(who: Neighbour, mood: Mood = 'smile', wave = false, look: [number, number] = [0, 0]): string {
  const arm = (x: number, sleeve: string) => wave ? cut.stroke(`M${x} -14L${x + Math.sign(x) * 12} -48`, sleeve, 15, { sh: 3 }) + cut.circle(x + Math.sign(x) * 13, -58, 10, P.skin, { sh: 3 }) : ''
  switch (who) {
    case 'cayci': return cut.path('M-44 4C-46 -28 -28 -36 0 -36C28 -36 46 -28 44 4Z', C.snow, { sh: 4 }) + `<path d="M-22 -35L-16 4M22 -35L16 4" stroke="${C.teal}" stroke-width="7"/>` + arm(-38, C.snow) +
      cut.path('M-31 -66C-31 -98 31 -98 31 -66C31 -42 18 -28 0 -28C-18 -28 -31 -42 -31 -66Z', P.skin, { sh: 4 }) + `<path d="M-32 -66C-37 -74 -33 -84 -27 -84L-25 -70ZM32 -66C37 -74 33 -84 27 -84L25 -70Z" fill="#B9B4C6"/>` +
      `<g transform="translate(0 -62)">${face(mood, 0.82, { look })}</g><path d="M-15 -52C-8 -58 8 -58 15 -52C12 -47 5 -48 0 -50C-5 -48 -12 -47 -15 -52Z" fill="#B9B4C6"/>` +
      `<g transform="translate(36 -18)">${cut.path('M-11 -24H11C8 -14 8 -8 11 4C11 10 -11 10 -11 4C-8 -8 -8 -14 -11 -24Z', '#FFFFFF', { sh: 3 })}<path d="M-8.5 -17H8.5C6.5 -12 7 -7 9 3C9 7 -9 7 -9 3C-7 -7 -6.5 -12 -8.5 -17Z" fill="#B4402A"/>${cut.ellipse(0, 11, 17, 4.5, C.snow, { sh: 2 })}</g>`
    case 'bigudi': return cut.path('M-46 4C-46 -28 -26 -34 0 -34C26 -34 46 -28 46 4Z', C.pink, { sh: 4 }) + `<path d="M-14 -34Q0 -14 14 -34" fill="${P.skin}"/>` + arm(38, C.pink) +
      cut.ellipse(0, -66, 38, 32, '#C8643A', { sh: 4 }) + cut.ellipse(0, -60, 29, 29, P.skin, { sh: 0 }) + [[-31, -72, -40], [-19, -91, -18], [0, -98, 0], [19, -91, 18], [31, -72, 40]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})">${cut.rect(-10.5, -8, 21, 16, 7, C.mint, { sh: 3 })}<path d="M-4 -8V8M4 -8V8" stroke="${darken(C.mint, 0.25)}" stroke-width="2.6"/></g>`).join('') +
      `<g transform="translate(0 -58)">${face(mood, 0.82, { look })}</g>`
    case 'cocuk': return cut.path('M-34 4C-34 -22 -20 -28 0 -28C20 -28 34 -22 34 4Z', C.lemon, { sh: 4 }) + `<path d="M-33 -10H33M-33 2H33" stroke="${C.tomato}" stroke-width="6"/>` + arm(30, C.lemon) +
      cut.circle(-31, -54, 7, P.skinShade, { sh: 0 }) + cut.circle(31, -54, 7, P.skinShade, { sh: 0 }) + cut.ellipse(0, -55, 31, 30, P.skin, { sh: 4 }) +
      cut.path('M-32 -60C-36 -92 -10 -92 0 -88C12 -96 38 -88 32 -58C26 -72 14 -74 8 -72C-4 -68 -20 -74 -32 -60Z', '#5A3527', { sh: 0 }) +
      `<g transform="translate(0 -49)">${face(mood === 'smile' ? 'happy' : mood, 0.82, { look })}${mood === 'wow' || mood === 'sleepy' ? '' : `<path d="M-9 6.5H-1.5V11H-9ZM3 6.5H9V11H3Z" fill="#fff"/>`}</g>`
  }
}
