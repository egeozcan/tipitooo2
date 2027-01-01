import { cut, darken, face, lighten, type Mood } from '../../kit'
import { type Costume } from './deck'
import { at, bar, dot, fill, line, oval, P, silhouette } from './palette'
import { PROP, sideCurls, wig } from './paper'
import { print, stamped, type Theme } from './prints'

/** What the captain wears: made of the paper that was left, its prints, and whatever a cabin lent the roll. */
export interface Outfit {
  costume: Costume
  /** Lengths of paper left: the height of the tower. */
  left: number
  prints: readonly Theme[]
  prop: Exclude<Theme, 'cay'> | null
}
/** How high the tower stands over the head. */
const towerHeight = (left: number): number => 60 + 30 * left
/** How high he reaches in a wig, cap and all, when he stretches with pride. */
export const wigTop = (left: number): number => 270 + towerHeight(left)

/** The captain stands on y = 0 and is 250 high; these are the joints of his parts. */
export const JOINT = { legL: [-27, -44], legR: [27, -44], body: [0, -30], head: [0, -116], armL: [-62, -104], armR: [62, -104] } as const

const SKIN = P.pale
export const legArt = (side: 1 | -1): string =>
  cut.rect(-13, -6, 26, 40, 8, darken(P.coat, 0.35), { sh: 0 }) + at(0, 0, cut.path('M-15 44V32Q-14 22 0 22Q12 22 17 30Q36 30 38 44Z', '#5A3420', { sh: 4 }) + fill('M-15 40H37L38 45H-15Z', '#3C2115'), `scale(${side} 1)`)
/** Egg-shaped coat, with the hips at 0,0. */
export const coatArt = (): string =>
  cut.path('M0 -148C44 -148 84 -92 86 -44C88 -4 56 18 0 18C-56 18 -88 -4 -86 -44C-84 -92 -44 -148 0 -148Z', P.coat, { sh: 7 }) +
  fill('M-46 -112C-70 -84 -78 -54 -74 -26C-58 -34 -50 -74 -30 -118Z', lighten(P.coat, 0.16)) +
  fill('M-84 -26Q0 8 84 -26L85 -14Q0 20 -85 -14Z', darken(P.coat, 0.3)) + bar(-13, -18, 26, 20, 5, P.gold) + bar(-7, -12, 14, 8, 2, P.coat) +
  [-88, -62].flatMap(y => [-20, 20].map(x => dot(x, y + 1.5, 8, darken(P.gold, 0.3)) + dot(x, y, 7, P.gold))).join('') + line('M0 -108V-30', darken(P.coat, 0.3), 4)
/** Sleeve from the shoulder at 0,0 down to the hand at 0,66. */
export const armArt = (): string =>
  cut.line([[0, 0], [0, 44]], P.coat, 29, { sh: 4 }) + bar(-15, 36, 30, 7, 2, P.gold) + bar(-15, 47, 30, 6, 2, P.gold) + cut.circle(0, 65, 14, SKIN, { sh: 3 })

const moustache = (droop = 0) =>
  cut.path(`M0 -6C16 -20 40 -16 52 ${2 + droop}C58 ${10 + droop} 66 ${8 + droop} 70 ${-2 + droop}C74 ${20 + droop} 44 28 22 20C12 18 4 14 0 8C-4 14 -12 18 -22 20C-44 28 -74 ${20 + droop} -70 ${-2 + droop}C-66 ${8 + droop} -58 ${10 + droop} -52 ${2 + droop}C-40 -16 -16 -20 0 -6Z`, '#FFFFFF', { sh: 4 }) +
  line('M-14 8Q-32 14 -48 9M14 8Q32 14 48 9', '#D5E0EA', 3.5)
/** His cap would fit an egg. It always sits on the very top of whatever he wears. */
export const capArt = (): string =>
  cut.path('M-26 -2C-36 -20 -30 -32 0 -32C30 -32 36 -20 26 -2Z', '#fff', { sh: 4 }) + bar(-27, -10, 54, 13, 5, P.coat) + fill('M-24 2Q0 14 24 2Q14 -2 0 -2Q-14 -2 -24 2Z', darken(P.coat, 0.4)) + dot(0, -5, 6, P.gold) + dot(0, -5, 2.4, P.coat)

/** Face and moustache without what he wears, neck at 0,0; the crown of his head is at y = -92. */
export const headArt = (mood: Mood, look: [number, number] = [0, 0]): string =>
  cut.circle(-50, -44, 13, darken(SKIN, 0.1), { sh: 0 }) + cut.circle(50, -44, 13, darken(SKIN, 0.1), { sh: 0 }) + cut.ellipse(0, -46, 51, 47, SKIN, { sh: 5 }) +
  oval(-22, -70, 17, 9, lighten(SKIN, 0.4), 'transform="rotate(-24 -22 -70)"') + at(0, -48, face(mood, 1.12, { look, gap: 21 })) + at(0, -22, moustache(mood === 'sad' ? 10 : mood === 'joy' || mood === 'happy' ? -6 : 0)) +
  cut.circle(0, -34, 11, '#F08D77', { sh: 3 }) + dot(-3, -38, 3.4, '#FFC2B2')
const CROWN = -88
/** Paper on his head, cap on top of the paper, and a lent thing. Neck at 0,0 like the head. */
export function hatArt(o: Outfit): string {
  const h = towerHeight(o.left)
  const top = o.costume === 'wig' ? CROWN - h + 8 : o.costume === 'curls' ? CROWN - 16 : o.costume === 'square' ? CROWN - 46 : CROWN + 2
  const paper = o.costume === 'wig'
    ? at(0, CROWN + 17, wig(h + 17, 124)) + [-1, 1].map(s => at(s * 60, -16, wig(52, 40))).join('')
    : o.costume === 'curls' ? at(0, CROWN + 12, sideCurls(48))
      : o.costume === 'square' ? at(0, CROWN + 8, square(o.prints)) : ''
  const lent = o.prop === 'salon' ? at(0, top - 26, PROP.salon.art, 'rotate(6) scale(.8)') : ''
  return paper + at(o.costume === 'tube' ? 6 : 2, top, capArt(), 'rotate(7)') + lent + (o.costume === 'tube' ? telescope() : '')
}
/** One proud sheet, standing on his crown like a flag. */
const square = (prints: readonly Theme[]) =>
  at(0, 0, cut.path('M-32 6L-31 -52Q-30 -58 -24 -57L22 -58Q34 -62 38 -50Q30 -48 32 -40L31 6Q0 -6 -32 6Z', P.paper, { sh: 5 }) + fill('M22 -58Q34 -62 38 -50Q30 -48 32 -40Q24 -46 22 -58Z', '#DCE6EF') +
    line('M-26 -50V-4', P.crease, 2.6, 'stroke-dasharray="5 6"') + (prints.length ? at(3, -26, print(prints[prints.length - 1], 34)) : ''), 'rotate(-5)')
/** Goggles and beards sit on the face, below the wig's side curls but above the moustache. */
export const maskArt = (o: Outfit): string =>
  o.prop === 'makine' ? at(0, -56, PROP.makine.art, 'scale(1.05)') : o.prop === 'hamam' ? at(0, -4, PROP.hamam.art, 'scale(1.15)') : ''
/** On the coat: life ring or bow tie. Hips at 0,0. */
export const waistArt = (o: Outfit): string =>
  o.prop === 'depo' ? at(0, -34, PROP.depo.art, 'scale(2.02 1.2)') : o.prop === 'koro' ? at(0, -82, PROP.koro.art, 'scale(1.15)') : ''
/** The empty tube, from his right eye outwards. */
const telescope = () => at(17, -54, cut.rect(-8, -17, 92, 34, 6, P.card, { sh: 5 }) + bar(-8, -17, 92, 10, 5, '#D9B182') + oval(84, 0, 8, 17, darken(P.card, 0.2)) + oval(84.5, 0, 5, 12, P.hole) + line('M6 -16L20 16M34 -16L48 16', darken(P.card, 0.14), 3), 'rotate(-14)')

/** Paper cape hanging behind him from the shoulders, hips at 0,0. It trails to the left, away from where he walks. */
export function capeArt(o: Outfit): string {
  if (o.costume !== 'wig' && o.costume !== 'curls') return ''
  const long = o.costume === 'wig'
  const body = long ? 'M34 -118C-10 -130 -52 -120 -70 -92C-104 -40 -128 4 -182 20L-196 36Q-150 48 -96 34Q-20 40 60 26Z' : 'M46 -116C0 -132 -48 -124 -68 -94C-92 -62 -104 -32 -112 -4Q-86 8 -62 -4Q-30 10 0 -4Q40 8 84 -8Z'
  const spots = long ? [[-84, -34, -22], [-104, 8, -32], [-148, 26, -14], [-62, 16, -6]] : [[-82, -56, -14], [-84, -20, -10]]
  return cut.path(body, P.paper, { sh: 6 }) + line(long ? 'M-52 -104Q-84 -34 -122 34M-28 -112Q-48 -40 -62 36' : 'M-54 -108Q-74 -58 -80 0', P.crease, 3, 'stroke-dasharray="7 8"') +
    spots.map(([x, y, r], i) => (o.prints.length ? at(x, y, stamped(o.prints[(o.prints.length - 1 - (i % o.prints.length))], 34), `rotate(${r})`) : '')).join('')
}

/** The arm that holds the tube reaches further than an arm should. */
const HOLD = 'rotate(-176) scale(1 1.5)'
/** The whole man in one piece: for the shadow, the photos, the sticker. `far` leaves out what the frame cuts off anyway. */
function captainArt(o: Outfit, mood: Mood = 'happy', far = false): string {
  const [hx, hy] = JOINT.head, [bx, by] = JOINT.body
  const arm = (side: 1 | -1, rot: number) => at(JOINT.armR[0] * side, JOINT.armR[1], armArt(), `rotate(${rot})`)
  return at(bx, by, capeArt(o)) + (far ? '' : at(...JOINT.legL, legArt(-1)) + at(...JOINT.legR, legArt(1))) + arm(-1, 26) + (o.costume === 'tube' ? '' : arm(1, -26)) +
    at(bx, by, coatArt() + waistArt(o)) + at(hx, hy - 30, headArt(o.costume === 'tube' ? 'cheeky' : mood) + hatArt(o) + maskArt(o)) + (o.costume === 'tube' ? at(...JOINT.armR, armArt(), HOLD) : '')
}
const OUTFIT = (costume: Costume): Outfit => ({ costume, left: { wig: 3, curls: 2, square: 1, tube: 0 }[costume], prints: [], prop: null })
/** Head and shoulders for a frame `w` × `h`, top left at 0,0. Flat grey-blue while nobody has filled it. */
export function photo(costume: Costume, w: number, h: number, taken: boolean, prop: Outfit['prop'] = null): string {
  const art = captainArt({ ...OUTFIT(costume), prop }, 'happy', true), wide = Math.max(172, (172 * w) / h)
  const view = costume === 'wig' ? [0, -412, 366] : [costume === 'tube' ? 24 : 0, -304, 258], [cx, top, tall] = view
  const s = Math.max(tall, (wide * h) / w), vw = (s * w) / h
  return bar(0, 0, w, h, 4, taken ? '#FFE7B0' : '#E9EEF2') +
    `<svg x="0" y="0" width="${w}" height="${h}" viewBox="${(cx - vw / 2).toFixed(1)} ${(top - (s - tall)).toFixed(1)} ${vw.toFixed(1)} ${s.toFixed(1)}">${taken ? art : silhouette(art, '#B9C5D1')}</svg>`
}
export const shadowArt = (o: Outfit): string => silhouette(captainArt(o, 'happy', true), P.shade)
