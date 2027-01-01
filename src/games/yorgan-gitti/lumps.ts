import { C, cut, darken, face, lighten, type Mood } from '../../kit'
import { P, put } from './palette'

/** Whatever is squashed inside a quilt. Nimet Hanım and Hikmet Bey always count as one. */
export type LumpId = 'trombone' | 'teapot' | 'pin' | 'couple' | 'duck' | 'cheese'
export const LUMPS: readonly LumpId[] = ['trombone', 'teapot', 'pin', 'couple', 'duck', 'cheese']

const RED = '#E23B32', DOUGH = '#E3AC6B', DUCK = '#FFCB2B', CAP = '#FF8FB1', WHEEL = '#F6B32C', CURD = '#FFE58A'
const BRASS = '#F4B63A', BELL = '#FFD05C', THROAT = '#7A3A24'

/** Eyes and cheeks of the house face without its mouth, for those who have a beak, a bell or a moustache there. */
const eyes = (mood: Mood, size: number, gap = 22, look?: [number, number]) =>
  `<g class="nomouth">${face(mood, size, { gap, look }).replace(/<g class="mouth">.*$/, '</g>')}</g>`
const shine = (d: string, w = 5) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round" opacity=".55"/>`

/** Bell and slide both point to the right, like a real one; the bell is its mouth. */
function trombone(mood: Mood): string {
  const loud = mood === 'wow' || mood === 'joy' || mood === 'happy', h = loud ? 33 : 28
  const tube = (d: string, w = 9) => cut.stroke(d, darken(BRASS, 0.16), w, { sh: 3 })
  return `<g transform="translate(0 -4) rotate(-14) scale(.92)">` +
    tube('M-10 -60H-34Q-52 -60 -52 -40Q-52 -22 -36 -22H-6') + `<path d="M-46 -54Q-50 -48 -49 -40" stroke="#FFE9A6" stroke-width="3.500" fill="none" stroke-linecap="round"/>` +
    tube('M-22 -22H46Q56 -22 56 -13Q56 -4 46 -4H-22', 8) + `<path d="M-14 -23.500H44" stroke="#FFE9A6" stroke-width="3" stroke-linecap="round"/><path d="M-18 -25V-1M4 -25V-1" stroke="${darken(BRASS, 0.36)}" stroke-width="6" stroke-linecap="round"/>` +
    cut.path(`M-36 -68H-20C6 -69 28 -76 42 ${-60 - h}Q56 -60 42 ${-60 + h}C28 -44 6 -51 -20 -52H-36Z`, BRASS, { sh: 4 }) +
    `<path d="M-36 -58H-20C6 -57 30 -52 47 -46Q46 -38 42 ${-60 + h}C28 -44 6 -51 -20 -52H-36Z" fill="${darken(BRASS, 0.16)}"/>` +
    `<ellipse cx="42" cy="-60" rx="${h * 0.42}" ry="${h}" fill="${BELL}"/><ellipse cx="44" cy="-60" rx="${h * 0.28}" ry="${h * 0.74}" fill="${THROAT}"/>` +
    put(9, -67, eyes(mood, 0.82, 15)) + '</g>'
}
function teapot(mood: Mood): string {
  return cut.stroke('M30 -52C58 -62 60 -18 28 -18', darken(RED, 0.18), 10, { sh: 4 }) +
    cut.path('M-28 -24C-44 -28 -40 -56 -58 -66L-46 -74C-30 -66 -30 -48 -20 -46Z', RED, { sh: 4 }) +
    `<path d="M-60 -64L-44 -76" stroke="${darken(RED, 0.3)}" stroke-width="7" stroke-linecap="round"/>` +
    cut.path('M-36 -34C-36 -62 -22 -70 0 -70C22 -70 38 -62 38 -34C38 -10 24 0 0 0C-22 0 -36 -10 -36 -34Z', RED, { sh: 5 }) +
    `<path d="M-34 -22C-22 -8 24 -8 37 -24C34 -6 20 0 0 0C-20 0 -31 -8 -34 -22Z" fill="${darken(RED, 0.2)}"/>` +
    [[-24, -56, 5], [22, -58, 4], [29, -38, 5], [-14, -10, 4.5], [12, -9, 5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".9"/>`).join('') +
    cut.path('M-24 -68C-22 -82 22 -82 25 -68Q0 -62 -24 -68Z', lighten(RED, 0.12), { sh: 3 }) + cut.circle(0, -84, 8, C.ink, { sh: 2 }) +
    put(1, -37, face(mood, 0.78))
}
/** Turned handle, sticking out to the right of (0, 0). */
const handle = cut.rect(-4, -5, 10, 10, 2, darken(DOUGH, 0.42), { sh: 0 }) + cut.path('M4 -9C9 -11 11 -6 14 -6C18 -12 30 -10 30 0C30 10 18 12 14 6C11 6 9 11 4 9Z', RED, { sh: 3 }) + shine('M18 -5Q21 -7 24 -4', 3)
/** Flour that has settled on it, and a little of it still in the air. */
const flour = (list: readonly (readonly [number, number, number])[]) => list.map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${(r * 0.55).toFixed(1)}" fill="#fff" opacity=".85"/>`).join('')
function rollingPin(mood: Mood): string {
  const foot = (x: number) => cut.path(`M${x - 10} 0Q${x - 10} -12 ${x} -12Q${x + 10} -12 ${x + 10} 0Z`, darken(RED, 0.2), { sh: 0 })
  // Long and low like a real one, with the grain of the wood running along it.
  return foot(-20) + foot(22) + put(0, -33, put(-46, 0, handle, '-1 1') + put(46, 0, handle) +
    cut.path('M-38 -23Q0 -25 38 -23Q48 -22 48 0Q48 22 38 23Q0 25 -38 23Q-48 22 -48 0Q-48 -22 -38 -23Z', DOUGH, { sh: 5 }) +
    `<path d="M-47 8Q0 14 47 8Q46 22 38 23Q0 25 -38 23Q-46 22 -47 8Z" fill="${darken(DOUGH, 0.15)}"/><path d="M-34 -18Q-10 -20 6 -19" stroke="${lighten(DOUGH, 0.4)}" stroke-width="5" stroke-linecap="round" fill="none"/>` +
    `<path d="M-42 -6H-29M-44 2H-34M31 -10H43M35 -2H44M-16 19H8M20 18H32" stroke="${darken(DOUGH, 0.26)}" stroke-width="2.500" stroke-linecap="round"/>` +
    flour([[22, -20, 7], [34, -17, 5], [12, -22, 4], [-40, -14, 4], [40, 9, 4], [-30, 15, 5], [-18, 20, 3]]) + put(0, 0, face(mood, 0.8)), 0.94, -7) +
    '<circle cx="26" cy="-70" r="3.500" fill="#fff" opacity=".85"/><circle cx="40" cy="-64" r="2.500" fill="#fff" opacity=".85"/><circle cx="14" cy="-66" r="2.500" fill="#fff" opacity=".85"/>'
}
/** Nimet Hanım or Hikmet Bey from the chest up; the head's centre is at (0, -52). */
export function customer(who: 'nimet' | 'hikmet', mood: Mood, look?: [number, number]): string {
  const f = put(0, -47, face(mood, 0.62, { look, gap: 20 }))
  if (who === 'nimet') return cut.path('M-27 0C-28 -22 -16 -32 0 -32C16 -32 28 -22 27 0Z', '#8E44AD', { sh: 4 }) + `<path d="M-9 -31L0 -20L9 -31Z" fill="${P.gold}"/>` +
    cut.path('M-27 -44C-34 -72 -14 -78 0 -78C14 -78 34 -72 27 -44C24 -30 -24 -30 -27 -44Z', '#33213F', { sh: 3 }) + cut.circle(0, -84, 13, '#33213F', { sh: 2 }) + `<path d="M-9 -76Q0 -71 9 -76" stroke="${C.rose}" stroke-width="5" fill="none" stroke-linecap="round"/>` +
    `<path d="M-22 -48C-22 -66 -10 -70 2 -68C16 -66 22 -60 22 -48C22 -34 14 -27 0 -27C-14 -27 -22 -34 -22 -48Z" fill="${P.skin}"/>` + f +
    [-25, 25].map(x => `<circle cx="${x}" cy="-30" r="6.500" fill="none" stroke="${P.saffron}" stroke-width="4.500"/>`).join('')
  return cut.path('M-27 0C-28 -22 -16 -32 0 -32C16 -32 28 -22 27 0Z', '#2D7D5F', { sh: 4 }) + '<path d="M-9 -31L0 -14L9 -31Z" fill="#fff"/>' +
    `<path d="M0 -25L-14 -33V-17ZM0 -25L14 -33V-17Z" fill="${RED}" stroke="${RED}" stroke-width="3" stroke-linejoin="round"/>` +
    cut.path('M-23 -50C-24 -72 -12 -78 0 -78C12 -78 24 -72 23 -50C22 -34 14 -27 0 -27C-14 -27 -22 -34 -23 -50Z', '#EBB48A', { sh: 3 }) +
    '<path d="M-24 -58C-29 -54 -29 -44 -23 -40M24 -58C29 -54 29 -44 23 -40" stroke="#6B625F" stroke-width="7" fill="none" stroke-linecap="round"/>' + f +
    '<path d="M0 -44C-4 -48 -16 -47 -18 -38C-12 -40 -5 -36 0 -40C5 -36 12 -40 18 -38C16 -47 4 -48 0 -44Z" fill="#4A4040"/>' + shine('M-9 -72Q0 -75 7 -72', 4)
}
/** They either turn their backs, or shake hands. */
const couple = (mood: Mood): string => put(-24, 0, customer('nimet', mood, [0.7, 0])) + put(24, 0, customer('hikmet', mood, [-0.7, 0])) +
  `<path d="M-14 -10L-2 -13M14 -10L2 -13" stroke="${P.skin}" stroke-width="9" stroke-linecap="round"/>`

const beak = (open: boolean) => (open ? cut.path('M-17 6Q0 22 17 6Q14 24 0 25Q-14 24 -17 6Z', darken('#F2762E', 0.2), { sh: 0 }) : '') +
  cut.path('M-19 4C-12 -5 12 -5 19 4C12 13 -12 13 -19 4Z', '#F2762E', { sh: 2 }) + `<path d="M-9 1Q0 -2 8 1" stroke="${lighten('#F2762E', 0.35)}" stroke-width="3" fill="none" stroke-linecap="round"/>`
const showerCap = cut.path('M-33 -6C-38 -40 -14 -46 0 -46C14 -46 38 -40 33 -6Q0 -18 -33 -6Z', CAP, { sh: 2 }) +
  '<circle cx="-14" cy="-28" r="5" fill="#fff"/><circle cx="10" cy="-34" r="5" fill="#fff"/><circle cx="22" cy="-18" r="4" fill="#fff"/>' +
  cut.stroke('M-34 -6Q-28 -15 -22 -10Q-16 -19 -9 -13Q0 -21 9 -13Q16 -19 22 -10Q28 -15 34 -6', lighten(CAP, 0.5), 6, { sh: 0 })
function duck(mood: Mood): string {
  const loud = mood === 'wow' || mood === 'joy' || mood === 'happy'
  return cut.path('M34 -24C46 -30 50 -40 48 -46C58 -30 52 -6 34 -2C10 4 -22 3 -34 -4C-46 -14 -42 -34 -24 -38Z', DUCK, { sh: 5 }) +
    `<path d="M-38 -14C-20 0 28 0 49 -20C46 -8 40 -3 34 -2C10 4 -22 3 -34 -4C-36 -6 -38 -10 -38 -14Z" fill="${darken(DUCK, 0.13)}"/>` +
    cut.path('M12 -28C28 -34 40 -26 36 -16C30 -8 12 -8 10 -18Z', darken(DUCK, 0.1), { sh: 0, attrs: 'class="wing"' }) +
    cut.circle(-9, -54, 31, DUCK, { sh: 3 }) + put(-9, -56, showerCap, 0.92) + put(-9, -46, eyes(mood, 0.8, 19)) + put(-9, -38, beak(loud), 0.86)
}
function cheese(mood: Mood): string {
  const hole = (x: number, y: number, rx: number, ry = rx) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${darken(WHEEL, 0.17)}"/>`
  return cut.path('M-48 -62V-22C-48 -8 -26 0 0 0C26 0 48 -8 48 -22V-62Z', WHEEL, { sh: 5 }) +
    `<path d="M-48 -30V-22C-48 -8 -26 0 0 0C6 0 12 0 17 -1.500V-14C-10 -10 -42 -16 -48 -30Z" fill="${darken(WHEEL, 0.13)}"/>` +
    `<ellipse cy="-64" rx="48" ry="20" fill="${CURD}"/>` + hole(-22, -68, 7, 4) + hole(2, -76, 6, 3) + hole(-8, -56, 5, 3) +
    `<path d="M0 -64L46 -58V-18L0 -26Z" fill="${lighten(CURD, 0.45)}"/><path d="M0 -64L17 -45V-1L0 -26Z" fill="${lighten(CURD, 0.12)}"/>` +
    `<path d="M17 -46C32 -48 44 -53 47 -58V-16C42 -8 30 -3 17 -1Z" fill="none"/>` +
    `<ellipse cx="33" cy="-46" rx="6" ry="4" fill="${CURD}"/><ellipse cx="23" cy="-32" rx="4" ry="4" fill="${CURD}"/>` + hole(-42, -44, 3, 5) + hole(9, -14, 4, 6) +
    put(-18, -30, face(mood, 0.72))
}
const ART: Record<LumpId, (mood: Mood) => string> = { trombone, teapot, pin: rollingPin, couple, duck, cheese }
/** A lump, about 100 × 95, standing on (0, 0). */
export const lumpArt = (id: LumpId, mood: Mood = 'smile'): string => ART[id](mood)

/** What sticks out of the right-hand end of a quilt: starts at x = 0 (hidden under the edge) and is about 80 × 56. */
export function peekArt(id: LumpId, mood: Mood = 'wow'): string {
  switch (id) {
    case 'trombone': return cut.path('M-30 -10H4C30 -11 48 -16 62 -31Q72 0 62 31C48 16 30 11 4 10H-30Z', BRASS, { sh: 4 }) + `<path d="M-30 2H4C30 3 50 10 66 18Q64 26 62 31C48 16 30 11 4 10H-30Z" fill="${darken(BRASS, 0.17)}"/>` +
      `<ellipse cx="62" rx="11" ry="31" fill="${BELL}"/><ellipse cx="64" rx="7" ry="23" fill="${THROAT}"/>` + put(30, -11, eyes(mood, 0.78, 14))
    case 'teapot': return cut.path('M-30 -27C20 -34 40 -20 42 0C40 18 20 27 -30 25Z', RED, { sh: 4 }) + cut.path('M30 12C56 14 52 -14 70 -22L80 -12C70 -6 72 24 38 25Z', RED, { sh: 3 }) + `<path d="M67 -24L82 -10" stroke="${darken(RED, 0.3)}" stroke-width="7" stroke-linecap="round"/>` +
      '<circle cx="-2" cy="-18" r="4" fill="#fff"/><circle cx="6" cy="17" r="4.500" fill="#fff"/>' + put(17, 1, face(mood, 0.62, { gap: 17 }))
    case 'pin': return put(43, 0, handle, 1.25) +
      cut.path('M-30 -24Q10 -26 34 -24Q45 -23 45 0Q45 23 34 24Q10 26 -30 24Z', DOUGH, { sh: 4 }) + `<path d="M-30 9Q10 14 44 8Q43 23 34 24Q10 26 -30 24Z" fill="${darken(DOUGH, 0.16)}"/><path d="M-24 -7H-10M-26 2H-12M30 -14H40" stroke="${darken(DOUGH, 0.26)}" stroke-width="2.500" stroke-linecap="round"/>` +
      flour([[-4, -20, 7], [10, -22, 4], [37, 11, 4], [-8, 17, 5]]) + put(15, 1, face(mood, 0.62, { gap: 16 }))
    case 'couple': return put(-30, 0, customer('hikmet', mood), 1, 90)
    case 'duck': return cut.circle(26, 2, 29, DUCK, { sh: 4 }) + put(25, 1, showerCap, 0.86, 8) + put(31, 5, eyes(mood, 0.7, 17)) + put(35, 14, beak(true), 0.8)
    case 'cheese': return cut.path('M-30 -26H20C40 -26 48 -14 48 0C48 14 40 26 20 26H-30Z', WHEEL, { sh: 4 }) + `<path d="M-30 -26H20C30 -26 38 -23 42 -17C34 -11 4 -9 -30 -12Z" fill="${CURD}"/>` +
      `<ellipse cx="6" cy="19" rx="6" ry="4" fill="${darken(WHEEL, 0.17)}"/><ellipse cx="41" cy="8" rx="4" ry="6" fill="${darken(WHEEL, 0.17)}"/>` + put(18, 3, face(mood, 0.62, { gap: 16 }))
  }
}
