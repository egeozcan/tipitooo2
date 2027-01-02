import { cut, darken, face, lighten, smooth, type Mood } from '../../kit'
import { P, put } from './palette'

const { smock: SMOCK, skin: SKIN } = P, HENNA: string = P.henna
const APRON = '#FFE3B0', SOCK = '#F2553D'

const curls = (list: readonly (readonly [number, number, number])[], shade = HENNA) => list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${shade}"/>`).join('')
/** Her nightcap: a silver thimble, on a thread so that it can't get lost. */
const thimble = (s = 1) => put(0, 0, `<path d="M20 -4C36 -2 40 10 34 24" stroke="${P.gold}" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="34" cy="26" r="6" fill="${P.fuchsia}"/>` +
  cut.path('M-25 0L-19 -38Q-17 -50 0 -50Q17 -50 19 -38L25 0Q0 8 -25 0Z', '#C9D3E3', { sh: 3 }) + '<path d="M-19 -38Q-17 -50 0 -50Q4 -50 6 -49L4 4Q-14 4 -25 0Z" fill="#E6ECF5"/>' +
  [[-11, -38], [0, -40], [10, -38], [-13, -26], [-1, -27], [12, -26], [-14, -14], [-1, -14], [13, -14]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.800" fill="#94A3BC"/>`).join('') +
  `<path d="M-26 -1Q0 8 26 -1" stroke="#94A3BC" stroke-width="7" stroke-linecap="round" fill="none"/>`, s)
/** Curls, ears, face and thimble around (0, 0); about 100 across. `mouth` replaces the house mouth while she snores. */
function head(mood: Mood, o: { snore?: boolean; look?: [number, number] } = {}): string {
  const f = face(mood, 0.92, { look: o.look, gap: 20 }), snoring = o.snore ? f.replace(/<g class="mouth">.*<\/g><\/g>$/, '</g>') : f
  return curls([[-36, -14, 19], [-40, 12, 17], [-26, -34, 18], [34, -16, 19], [40, 10, 17], [26, -36, 18], [0, -42, 20], [-30, 32, 14], [32, 32, 14]], darken(HENNA, 0.12)) +
    cut.path('M-36 0C-38 -30 -20 -40 0 -40C20 -40 38 -30 36 0C35 26 20 38 0 38C-20 38 -35 26 -36 0Z', SKIN, { sh: 3 }) +
    curls([[-27, -30, 13], [-10, -38, 13], [9, -38, 13], [27, -29, 13], [-37, -10, 9], [37, -10, 9]]) + curls([[-29, -33, 4], [-11, -42, 4], [8, -42, 4], [26, -33, 4]], lighten(HENNA, 0.3)) +
    put(0, 2, snoring) + `<circle class="nose" cx="0" cy="3" r="6.500" fill="#EBA077"/><circle cx="-1.500" cy="1" r="2" fill="#fff" opacity=".6"/>` +
    (o.snore ? '<ellipse class="snore" cx="0" cy="20" rx="8" ry="7" fill="#8c2f45"/>' : '') + `<g class="cap">${put(-16, -46, thimble(0.86), 1, -24)}</g>`
}
const flowers = (list: readonly (readonly [number, number])[]) => list.map(([x, y]) => put(x, y, `<path d="M0 -7V7M-6 -3.500L6 3.500M-6 3.500L6 -3.500" stroke="${lighten(SMOCK, 0.62)}" stroke-width="5" stroke-linecap="round"/><circle r="3" fill="${P.saffron}"/>`)).join('')

/** A foot in a striped sock; the big toe has found the hole. */
const foot = (toe: boolean) => (toe ? `<circle cx="-7" cy="-43" r="8" fill="${SKIN}"/><path d="M-10 -47q3 -3 6 0" stroke="#fff" stroke-width="2.500" fill="none" stroke-linecap="round"/>` : '') +
  cut.path('M-15 0V-28C-15 -42 -2 -46 6 -42C16 -38 16 -24 13 0Z', SOCK, { sh: 3 }) + '<path d="M-15 -8H13.500M-15 -20H14.500" stroke="#FFF9EE" stroke-width="6"/>' +
  (toe ? `<circle cx="-7" cy="-42" r="7" fill="${SKIN}"/>` : '')

/** Fast asleep on her back, 340 wide, lying on y = 0. `.belly` breathes, `.head` nods, `.wisp` rides on every snore. */
export function sleeper(mood: Mood = 'sleepy', look?: [number, number]): string {
  return cut.path('M-172 -8C-178 -34 -160 -44 -120 -42C-88 -42 -64 -36 -66 -12C-66 0 -80 0 -118 0C-156 0 -170 2 -172 -8Z', P.cotton, { sh: 4 }) +
    `<path d="M-166 -10Q-120 2 -70 -12" stroke="${P.fuchsia}" stroke-width="4" stroke-dasharray="1 9" stroke-linecap="round" fill="none"/>` +
    `<g class="feet">${put(134, 0, foot(false), 0.95, 8)}${put(156, 0, foot(true), 1, 16)}</g>` +
    `<g class="belly">${cut.path('M-86 -2C-92 -40 -62 -60 -34 -72C-8 -96 44 -100 74 -78C104 -58 134 -50 146 -22C150 -8 146 0 134 0H-70C-80 0 -85 0 -86 -2Z', SMOCK, { sh: 5 })}` +
    `<path d="M-86 -14C-40 -2 90 -4 148 -18C150 -6 146 0 134 0H-70C-82 0 -86 -4 -86 -14Z" fill="${darken(SMOCK, 0.2)}"/>` +
    `<path d="M-30 -73C-8 -96 44 -100 74 -78C80 -74 86 -70 92 -66C80 -44 60 -30 20 -30C-14 -30 -30 -48 -30 -73Z" fill="${APRON}"/><path d="M-27 -64C-20 -46 -4 -37 20 -37C52 -37 72 -48 84 -66" stroke="${P.fuchsia}" stroke-width="4" stroke-dasharray="9 8" fill="none" stroke-linecap="round"/>` +
    flowers([[-58, -34], [-32, -22], [6, -16], [48, -16], [88, -28], [116, -34], [120, -12], [-64, -12], [84, -9]]) +
    `<g class="rest"><path d="M-60 -46C-44 -62 -20 -66 2 -58" stroke="${darken(SMOCK, 0.12)}" stroke-width="30" stroke-linecap="round" fill="none"/><path d="M-60 -48C-44 -64 -20 -68 2 -60" stroke="${lighten(SMOCK, 0.12)}" stroke-width="24" stroke-linecap="round" fill="none"/>` +
    `<path d="M10 -72V-46" stroke="#fff" stroke-width="7" stroke-linecap="round"/>` + cut.path('M10 -72C24 -76 44 -70 46 -62C48 -52 30 -46 12 -48Z', SKIN, { sh: 2 }) + `<path d="M30 -66L42 -64M29 -57L41 -56" stroke="#E0A077" stroke-width="2.500" stroke-linecap="round"/></g></g>` +
    `<g class="head">${put(-116, -52, head(mood, { snore: mood === 'sleepy', look }), 0.92, -7)}</g>` +
    `<g class="wisp">${put(-112, -34, `<path d="${smooth([[-15, 3], [-13, -7], [-4, -8], [2, -13], [10, -8], [16, -4], [14, 5], [3, 8], [-8, 8]])}" fill="#fff"/><path d="M-8 1Q0 5 9 0" stroke="#DCD6E8" stroke-width="3" fill="none" stroke-linecap="round"/>`)}</g>` +
    `<g class="scratch" display="none"><path d="M-58 -42C-40 -84 -72 -84 -88 -58" stroke="${lighten(SMOCK, 0.12)}" stroke-width="24" stroke-linecap="round" fill="none"/><path d="M-90 -64L-80 -52" stroke="#fff" stroke-width="7" stroke-linecap="round"/><circle cx="-98" cy="-52" r="12" fill="${SKIN}"/><path d="M-104 -53L-112 -51" stroke="${SKIN}" stroke-width="8" stroke-linecap="round"/></g>`
}

/** Seen from behind as she backs up to sit down, 230 high, standing on y = 0. She peeps over her shoulder. */
export function fromBehind(mood: Mood = 'smile'): string {
  return put(-34, 0, `<path d="M-14 0V-40H14V0Z" fill="${SKIN}"/>` + cut.path('M-20 0Q-20 -16 0 -16Q20 -16 20 0Z', SOCK, { sh: 2 })) + put(34, 0, `<path d="M-14 0V-40H14V0Z" fill="${SKIN}"/>` + cut.path('M-20 0Q-20 -16 0 -16Q20 -16 20 0Z', SOCK, { sh: 2 }) + `<circle cx="10" cy="-5" r="6" fill="${SKIN}"/>`) +
    put(20, -184, head(mood, { look: [-1, 0.6] }), 0.95, 10) +
    `<g class="behind">${cut.path('M-50 -140C-46 -162 -20 -168 0 -168C20 -168 46 -162 50 -140C54 -118 92 -98 94 -58C96 -26 60 -20 0 -20C-60 -20 -96 -26 -94 -58C-92 -98 -54 -118 -50 -140Z', SMOCK, { sh: 6 })}` +
    `<path d="M-94 -52C-60 -30 60 -30 94 -52C94 -26 60 -20 0 -20C-60 -20 -94 -26 -94 -52Z" fill="${darken(SMOCK, 0.2)}"/><path d="M0 -92C-4 -74 -4 -54 0 -38" stroke="${darken(SMOCK, 0.22)}" stroke-width="5" fill="none" stroke-linecap="round"/>` +
    flowers([[-64, -78], [-40, -52], [-34, -96], [36, -98], [64, -76], [40, -54], [-24, -140], [26, -142], [-72, -48], [74, -46]]) +
    `<path d="M-58 -112Q0 -98 58 -112" stroke="${APRON}" stroke-width="12" fill="none" stroke-linecap="round"/>` + cut.path('M0 -106C-34 -132 -46 -104 -38 -94C-28 -84 -8 -96 0 -106C34 -132 46 -104 38 -94C28 -84 8 -96 0 -106Z', APRON, { sh: 3 }) + `<path d="M-4 -104L-18 -66M4 -104L18 -66" stroke="${APRON}" stroke-width="11" stroke-linecap="round"/><circle cy="-106" r="8" fill="${darken(APRON, 0.12)}"/></g>` +
    [-1, 1].map(s => `<path d="M${s * 46} -146C${s * 74} -138 ${s * 84} -120 ${s * 74} -104" stroke="${lighten(SMOCK, 0.12)}" stroke-width="26" fill="none" stroke-linecap="round"/><circle cx="${s * 72}" cy="-98" r="12" fill="${SKIN}"/>`).join('')
}

/** Sitting down again, facing us; the seat is y = 0. */
export function sitter(mood: Mood = 'sleepy'): string {
  return put(-50, 48, foot(false), 1.15, -12) + put(52, 48, foot(true), 1.2, 12) +
    `<g class="belly">${cut.path('M-96 -8C-100 -46 -60 -70 -48 -104C-42 -122 -22 -128 0 -128C22 -128 42 -122 48 -104C60 -70 100 -46 96 -8C94 8 60 8 0 8C-60 8 -94 8 -96 -8Z', SMOCK, { sh: 6 })}` +
    `<path d="M-97 -16C-60 0 60 0 97 -16C98 8 60 8 0 8C-60 8 -98 8 -97 -16Z" fill="${darken(SMOCK, 0.2)}"/><path d="M-36 -112C-20 -106 20 -106 36 -112C42 -80 70 -50 56 -22C30 -8 -30 -8 -56 -22C-70 -50 -42 -80 -36 -112Z" fill="${APRON}"/><path d="M-50 -26C-26 -15 26 -15 50 -26" stroke="${P.fuchsia}" stroke-width="4" stroke-dasharray="9 8" fill="none" stroke-linecap="round"/>` +
    flowers([[-74, -28], [74, -28], [-60, -52], [60, -52], [-84, -4], [84, -4]]) +
    [-1, 1].map(s => `<path d="M${s * 44} -100C${s * 72} -76 ${s * 62} -52 ${s * 28} -50" stroke="${lighten(SMOCK, 0.12)}" stroke-width="25" fill="none" stroke-linecap="round"/><circle cx="${s * 14}" cy="-49" r="13" fill="${SKIN}"/>`).join('') + '</g>' +
    `<g class="head">${put(0, -158, head(mood, { snore: mood === 'sleepy' }), 1.05, 9)}</g>`
}
