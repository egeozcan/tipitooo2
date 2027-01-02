import { C, cut, darken, face, lighten, type Mood } from '../../kit'
import { grey, url } from './palette'

/*
 * Five people from old television. Everybody fills x -100…100 and y -230…230 and is cut at y 0: the
 * body above, the legs below. Both halves are drawn well past the cut, because the picture goes on
 * behind the wooden frames. Limbs (`data-j`) are bent by the Rig in rig.ts; everything else is still.
 */
export type Who = 'suna' | 'riza' | 'naciye' | 'ece' | 'can'
export type Part = 'body' | 'legs'

/** Middle of the head and foot of the neck. */
export const HEAD_Y = -132, NECK_Y = -90
export const GROUND = 202

export interface Person {
  /** What flutters behind: braid, pompom, scarf. Hinged at `tailAt`, from the middle of the head or from the body. */
  tail: string; tailAt: readonly [number, number]; tailOn: 'head' | 'body'
  torso: string
  skull: string; hat: string; faceAt: readonly [number, number]; faceSize: number
  /** `sleeve`: how much of the arm it covers, 0…1. */
  arm: { fill: string; skin: string; hand: string; sleeve: number; from: readonly [number, number]; w: number }
  /** What the right hand always holds. */
  prop: string
  /** Drawn over the hands, moves with the body. */
  front: string
  legs: string
}

const p = (d: string, fill: string) => `<path d="${d}" fill="${fill}"/>`
const ln = (d: string, c: string, w: number, more = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`
const dot = (x: number, y: number, r: number, c: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const at = (x: number, y: number, art: string, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot})">${art}</g>`
/** A limb the Rig redraws: a soft shadow and the limb itself. */
const limb = (name: string, fill: string, w: number) =>
  `<g data-j="${name}">${ln('M0 0', C.ink, w, 'opacity=".14" transform="translate(2 5)"')}${ln('M0 0', fill, w)}</g>`

export const SKIN: Record<Who, string> = { suna: '#F4BE95', riza: '#E9AE82', naciye: '#EBAA7E', ece: '#F8CDA8', can: '#C98B60' }
const YELLOW = '#FFC93C', TOMATO = '#E9503A', PINK = '#FF7FA6', ORANGE = '#FF9A3C', BLUE = '#2F5DA8'

/** Cloth patterns, once per game. Black and white has none, so there only movement tells legs apart. */
export const PATTERNS = (id: string) => {
  const pat = (name: string, w: number, h: number, art: string) => `<pattern id="${id}-${name}" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${art}</pattern>`
  const r = (x: number, y: number, w: number, h: number, c: string, o = 1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" opacity="${o}"/>`
  return pat('cord', 12, 12, r(0, 0, 12, 12, YELLOW) + r(0, 0, 4, 12, '#F2B01F')) +
    pat('cordDark', 12, 12, r(0, 0, 12, 12, '#EDB021') + r(0, 0, 4, 12, '#D99A12')) +
    pat('check', 26, 26, r(0, 0, 26, 26, '#FFE3D2') + r(0, 0, 13, 26, TOMATO, 0.72) + r(0, 0, 26, 13, TOMATO, 0.72)) +
    pat('stripe', 30, 30, r(0, 0, 30, 30, '#FFF3EC') + r(0, 0, 30, 15, PINK)) +
    pat('dots', 32, 32, r(0, 0, 32, 32, ORANGE) + `<circle cx="8" cy="8" r="6" fill="#FFF1D2"/><circle cx="24" cy="24" r="6" fill="#FFF1D2"/>`) +
    pat('pin', 16, 16, r(0, 0, 16, 16, BLUE) + r(0, 0, 3, 16, '#4F80CC'))
}

/** Side view of a skate whose toe points to the right; the ankle is at 0,0. */
const skate = (k: (c: string) => string) =>
  ln('M-17 39H27Q34 39 35 33', k('#DCE6EC'), 6) + ln('M-8 27V37M15 27V37', k('#DCE6EC'), 6) +
  cut.path('M-16 -20H12V2C22 5 32 10 32 20C32 27 28 29 22 29H-10C-18 29 -19 22 -18 14Z', k('#FFF6E4'), { sh: 0 }) +
  ln('M0 -9H11M1 -1H12', k('#9FB3C4'), 4) + ln('M-17 -19H13', k('#D8C9AE'), 7)

const skaterLegs = (fill: string, k: (c: string) => string) =>
  limb('legL', fill, 38) + limb('legR', fill, 38) +
  `<g data-j="footL"><g transform="scale(-1 1)">${skate(k)}</g></g><g data-j="footR">${skate(k)}</g>` +
  cut.path('M-47 -60H47V40Q30 52 0 52Q-30 52 -47 40Z', fill, { sh: 5 }) + hem(k)

/** Shoulders to a little below the cut. The hips of the legs have the same outline there, so that a whole person has no seam. */
const TORSO = 'M-27 -88Q0 -98 27 -88Q47 -80 47 -40V-2Q46 26 18 32Q-8 48 -38 40Q-50 20 -47 -2V-40Q-47 -80 -27 -88Z'
const SWEATER = 'M-27 -88Q0 -98 27 -88Q47 -80 47 -40V40Q30 52 0 52Q-30 52 -47 40V-40Q-47 -80 -27 -88Z'
const hem = (k: (c: string) => string) => ln('M-44 41Q0 60 44 41', k('#FFF1DC'), 9)

function suna(k: (c: string) => string, f: (name: string, flat: string) => string): Person {
  const skin = k(SKIN.suna), red = k('#EA4335'), cord = f('cord', YELLOW), far = f('cordDark', '#EDB021'), hair = k('#6B3A24'), steel = k('#F4F0E4'), frame = k('#26337A')
  const wheel = (x: number, name: string) => dot(x, 157, 45, k('#2C2A55')) + dot(x, 157, 36, k('#7BE7D6')) +
    `<g data-j="${name}" data-x="${x}" data-y="157">${ln('M-35 0H35M0 -35V35M-25 -25L25 25M-25 25L25 -25', steel, 3)}</g>` + dot(x, 157, 8, k(C.marigold))
  const pedal = k('#2C2A55')
  const shoe = (c: string) => cut.path('M-13 -9H7Q24 -5 25 6Q25 11 18 11H-13Q-17 1 -13 -9Z', c, { sh: 0 }) + ln('M-13 11H21', k('#FFF9EC'), 6)
  return {
    // The braid flies behind her, as if the air of the ride were in every screen.
    tail: ln('M0 0C-14 -10 -24 2 -36 -4', hair, 21) + ln('M-9 -8L-6 4M-22 -9L-19 4', darken(hair, 0.25), 3) + p('M-38 -4L-60 -20Q-64 -2 -54 12Z', hair) + at(-40, -4, p('M0 0L-9 -15Q4 -19 9 -11ZM0 0L-7 16Q7 18 10 9Z', red)),
    tailAt: [-40, 20], tailOn: 'head',
    torso: p(TORSO, k('#FFF8E8')) + ln('M-36 -66H36M-42 -50H42', k('#8FD6E8'), 7) +
      p('M-29 -58Q0 -50 29 -58L34 -30Q47 -26 47 -6V-2Q46 26 18 32Q-8 48 -38 40Q-50 20 -47 -2V-6Q-47 -26 -34 -30Z', cord) +
      ln('M-27 -56L-22 -86M27 -56L22 -86', cord, 13) + dot(-26, -52, 5.5, k('#FFF3D0')) + dot(26, -52, 5.5, k('#FFF3D0')) +
      cut.rect(-17, -44, 34, 24, 7, k('#F6B52A'), { sh: 0 }) + p('M0 -26C-9 -33 -6 -41 0 -37C6 -41 9 -33 0 -26Z', red),
    skull: cut.circle(0, 0, 47, skin, { sh: 4 }) + p('M-46 6C-50 -30 -30 -46 0 -46C30 -46 50 -30 46 6C42 -8 36 -14 30 -20Q0 -8 -30 -20C-37 -13 -42 -7 -46 6Z', hair),
    hat: ln('M-43 0Q-38 30 -10 45M43 0Q38 30 10 45', k('#3A2C55'), 5) + cut.rect(-10, 41, 20, 9, 4, k('#3A2C55'), { sh: 0 }) +
      cut.path('M-56 -10C-60 -54 -34 -78 2 -78C40 -78 60 -52 56 -10Q50 -3 42 -7Q0 -24 -42 -7Q-50 -3 -56 -10Z', red, { sh: 4 }) +
      ln('M-28 -30Q-26 -54 -12 -66M0 -32V-68M28 -30Q26 -54 12 -66', k('#FFE9D8'), 7) +
      // Her odd detail: she keeps the bicycle bell on the helmet.
      cut.path('M-15 -77Q-14 -95 0 -95Q14 -95 15 -77Z', k(C.marigold), { sh: 3 }) + ln('M-19 -77H19', k('#C98718'), 5) + dot(0, -97, 4.5, k('#C98718')) + ln('M-8 -82Q-7 -90 -1 -91', k('#FFF0B8'), 3),
    faceAt: [3, 9], faceSize: 1,
    arm: { fill: k('#FFF8E8'), skin, hand: skin, sleeve: 0.42, from: [-34, -72], w: 23 },
    prop: '',
    // Handlebar and stem: the stem is what ties her to her own legs.
    front: ln('M44 -36L48 40', k(C.ink), 13, 'opacity=".14" transform="translate(2 5)"') + ln('M44 -36L48 40', frame, 12) + ln('M18 -24Q46 -48 76 -34', frame, 9) + ln('M14 -21L25 -31M68 -39L82 -31', red, 14),
    legs: limb('legR', far, 36) + `<g data-j="footR">${shoe(k('#C5D9DE'))}</g>` +
      wheel(-53, 'wheelL') + wheel(55, 'wheelR') +
      ln('M-53 157L-24 62L43 74L4 152ZL4 152L-24 52', frame, 10) + ln('M55 157L49 58L43 -56', frame, 12) + ln('M50 74L49 58', steel, 12) +
      `<g data-j="crank" data-x="4" data-y="152">${ln('M0 -25V25', pedal, 8)}</g>` + dot(4, 152, 13, k(C.marigold)) + dot(4, 152, 5, pedal) +
      cut.path('M-52 44Q-24 34 2 44Q6 54 -8 55L-30 58Q-48 58 -52 44Z', k('#3A2C55'), { sh: 0 }) +
      limb('legL', cord, 38) + `<g data-j="footL">${shoe(red)}</g>` +
      cut.path('M-47 -60H47V-2Q46 26 18 32Q-8 48 -38 40Q-50 20 -47 -60Z', cord, { sh: 0 }),
  }
}

function riza(k: (c: string) => string, f: (name: string, flat: string) => string): Person {
  const skin = k(SKIN.riza), blue = f('pin', BLUE), deep = k('#234A88'), red = k('#E4513C'), cream = k('#FFF1CF'), black = k('#2A2850'), brass = k('#F0B43C')
  const wheel = (x: number, r: number, name: string) => dot(x, GROUND - r, r, black) + `<g data-j="${name}" data-x="${x}" data-y="${GROUND - r}">${dot(0, 0, r - 5, red)}${ln(`M${-r + 9} 0H${r - 9}M0 ${-r + 9}V${r - 9}`, cream, 4.5)}</g>` + dot(x, GROUND - r, 7, cream)
  const chimney = cut.path('M40 -70H66V70H40Z', black, { sh: 4 }) + p('M45 -66H51V70H45Z', k('#575489')) + cut.path('M28 -96H78L69 -68H37Z', black, { sh: 0 }) + ln('M31 -95H75', brass, 9)
  return {
    tail: '', tailAt: [0, 0], tailOn: 'body',
    torso: p('M-27 -88Q0 -98 27 -88Q47 -80 47 -40V10H-47V-40Q-47 -80 -27 -88Z', blue) + ln('M0 -84V0', deep, 4) + [-66, -46].map(y => dot(-9, y, 4.5, brass) + dot(9, y, 4.5, brass)).join('') +
      p('M-26 -92Q0 -80 26 -92L18 -74L6 -80L0 -62L-6 -80L-18 -74Z', red),
    skull: dot(-46, 6, 11, skin) + dot(46, 6, 11, skin) + cut.circle(0, 0, 47, skin, { sh: 4 }) + p('M-47 4C-50 -14 -44 -26 -40 -30L-32 -16Q-40 -8 -40 6ZM47 4C50 -14 44 -26 40 -30L32 -16Q40 -8 40 6Z', k('#4A2A22')),
    hat: cut.path('M-50 -24C-62 -60 -36 -78 0 -78C36 -78 62 -60 50 -24Q0 -42 -50 -24Z', blue, { sh: 4 }) + ln('M-47 -30Q0 -48 47 -30', cream, 9) +
      cut.path('M-44 -24Q0 -42 44 -24Q40 -6 0 -14Q-40 -6 -44 -24Z', black, { sh: 3 }) + dot(0, -53, 11, brass) + ln('M-5 -53H5M0 -58V-48', k('#9C6A14'), 3) +
      // A moustache like two puffs of steam.
      p('M0 16C-6 8 -22 8 -30 20C-24 30 -8 30 0 22C8 30 24 30 30 20C22 8 6 8 0 16Z', k('#4A2A22')),
    faceAt: [0, 3], faceSize: 1,
    arm: { fill: blue, skin, hand: skin, sleeve: 0.9, from: [-34, -72], w: 25 },
    prop: '',
    front: chimney + cut.path('M-88 -40H16V16H-88Z', blue, { sh: 0 }) + ln('M-88 -40H18', cream, 11) + dot(-74, -20, 5, brass) + dot(2, -20, 5, brass),
    legs: chimney +
      cut.path('M0 38H58Q86 44 86 80Q86 116 58 122H0Z', deep, { sh: 0 }) + ln('M30 40V120', brass, 7) + dot(60, 80, 28, k('#3C6CBE')) + dot(60, 80, 16, brass) + dot(60, 80, 9, k('#FFF7DA')) +
      cut.path('M-88 -70H16V122H-88Z', blue, { sh: 4 }) + cut.rect(-72, 28, 72, 46, 12, k('#FFE9B0'), { sh: 0 }) + ln('M-36 28V74', cream, 7) + ln('M-88 96H16', cream, 9) +
      cut.path('M-90 118H78L92 198H74L60 146H-90Z', red, { sh: 4 }) +
      wheel(-52, 37, 'wheelL') + wheel(25, 37, 'wheelR') + wheel(74, 17, 'wheelF') + limb('rod', k('#F4F0E4'), 12),
  }
}

function naciye(k: (c: string) => string, f: (name: string, flat: string) => string): Person {
  const skin = k(SKIN.naciye), check = f('check', TOMATO), plum = k('#7E3F74'), apron = k('#FFF6DF'), wood = k('#C98A4B'), hair = k('#3B2430')
  const clog = `<g>${ln('M0 -26V-6', skin, 22)}${cut.path('M-24 4Q-24 -8 -10 -8H14Q36 -8 38 6V12H-24Z', wood, { sh: 0 })}${p('M-24 10H38V13H30V20H16V13H-6V20H-20V13H-24Z', k('#8F5A2C'))}${p('M-14 -8Q4 -24 22 -8L26 2H-16Z', k('#F6C445'))}</g>`
  const apronD = 'M-34 -28Q0 -20 34 -28Q46 20 48 66Q36 78 24 68Q12 80 0 70Q-12 80 -24 68Q-36 78 -48 66Q-46 20 -34 -28Z', pocket = cut.rect(-19, 24, 38, 28, 9, check, { sh: 0 })
  return {
    tail: '', tailAt: [0, 0], tailOn: 'body',
    torso: p('M-27 -88Q0 -98 27 -88Q52 -80 53 -36V-6Q53 4 43 4H-43Q-53 4 -53 -6V-36Q-52 -80 -27 -88Z', plum) + p('M-20 -91Q0 -66 20 -91Q0 -98 -20 -91Z', skin) +
      ln('M-24 -28L-26 -86M24 -28L26 -86', apron, 9) + p('M-26 -64Q0 -58 26 -64L34 -26H-34Z', apron) + cut.path(apronD, apron, { sh: 0 }) + pocket + ln('M-50 -9Q0 9 50 -9', k('#F2A93B'), 8),
    skull: p('M-50 10C-58 -30 -34 -52 0 -52C34 -52 58 -30 50 10Q52 34 38 38Q0 20 -38 38Q-52 34 -50 10Z', hair) + cut.circle(0, 0, 47, skin, { sh: 4 }) +
      p('M-44 -4Q-30 -34 2 -30Q-10 -14 -26 -14Q-36 -12 -44 -4ZM44 -4Q34 -32 -2 -30Q12 -14 28 -14Q38 -12 44 -4Z', hair) + dot(-46, 24, 5, k('#F6C445')) + dot(46, 24, 5, k('#F6C445')),
    // Her odd detail: the rolling pin lives in the knot of her bandana.
    hat: ln('M-60 -66L72 -46', k('#8F5A2C'), 8) + ln('M-42 -63L54 -49', wood, 17) +
      cut.path('M-51 -14C-58 -52 -32 -74 0 -74C32 -74 58 -52 51 -14Q30 -36 0 -36Q-30 -36 -51 -14Z', check, { sh: 4 }) + ln('M-50 -15Q-30 -36 0 -36Q30 -36 50 -15', k('#C73A28'), 5) +
      cut.path('M44 -40Q62 -58 70 -40Q66 -26 50 -30ZM46 -34Q70 -28 68 -8Q54 -6 44 -26Z', check, { sh: 3 }) + dot(47, -34, 9, k('#C73A28')),
    faceAt: [0, 9], faceSize: 1,
    arm: { fill: plum, skin, hand: skin, sleeve: 0.62, from: [-38, -70], w: 27 },
    prop: PAN(k),
    front: '',
    legs: `<g data-j="footL"><g transform="scale(-1 1)">${clog}</g></g><g data-j="footR">${clog}</g>` +
      `<g data-j="hips">${cut.path('M-36 -16H36Q53 -16 56 0Q60 18 66 40Q78 110 58 160Q36 172 18 160Q12 130 0 96Q-12 130 -18 160Q-36 172 -58 160Q-78 110 -66 40Q-60 18 -56 0Q-53 -16 -36 -16Z', check, { sh: 5 })}${ln('M-56 160Q-38 170 -20 160M56 160Q38 170 20 160', k('#C73A28'), 9)}` +
      `${ln('M0 96Q-3 78 0 66', k('#C73A28'), 4)}<g data-j="apron">${cut.path(apronD, apron, { sh: 4 })}${pocket}</g></g>`,
  }
}
/** The pan sits in her hand at 0,0; the gözleme in it is `.dough`, so that it can be thrown. */
const PAN = (k: (c: string) => string) => `<g transform="scale(.82)">` + ln('M-2 2L30 -8', k('#4A3A34'), 10) +
  `<g class="dough"><ellipse cx="56" cy="-24" rx="29" ry="9" fill="${k('#D99A3C')}"/><ellipse cx="56" cy="-27" rx="28" ry="8" fill="${k('#F5CB74')}"/>${[[44, -29], [58, -26], [68, -30], [54, -32]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="2" fill="${k('#B56F28')}"/>`).join('')}</g>` +
  p('M22 -21H92Q90 -3 72 -2H40Q24 -4 22 -21Z', k('#3B3450')) + ln('M24 -20H90', k('#6A6284'), 4) + '</g>'

function ece(k: (c: string) => string, f: (name: string, flat: string) => string, flatLegs: string): Person {
  const skin = k(SKIN.ece), stripe = f('stripe', PINK), rose = k('#EC5A88'), cream = k('#FFF3E4'), hair = k('#8A4A2E')
  return {
    // The pompom is as big as a snowball and always late.
    tail: cut.circle(0, -11, 23, cream, { sh: 4 }) + [[-10, -18], [6, -24], [12, -6], [-6, -3]].map(([x, y]) => dot(x, y, 4.5, k('#F3D3DA'))).join('') + ln('M0 0V-6', rose, 12),
    tailAt: [0, -70], tailOn: 'head',
    torso: p(SWEATER, stripe) + hem(k) + cut.rect(-31, -100, 62, 24, 12, rose, { sh: 3 }),
    skull: p('M-48 -10Q-62 26 -52 46Q-36 52 -34 34ZM48 -10Q62 26 52 46Q36 52 34 34Z', hair) + cut.circle(0, 0, 47, skin, { sh: 4 }) + p('M-44 -8Q-34 -36 0 -34Q34 -36 44 -8Q26 -18 14 -30Q2 -12 -20 -16Q-36 -16 -44 -8Z', hair),
    hat: cut.path('M-52 -20C-54 -58 -30 -76 0 -76C30 -76 54 -58 52 -20Z', stripe, { sh: 0 }) + cut.rect(-57, -34, 114, 25, 12.5, cream, { sh: 4 }) + ln('M-40 -29V-15M-24 -29V-15M-8 -29V-15M8 -29V-15M24 -29V-15M40 -29V-15', k('#F3C9D3'), 4),
    faceAt: [0, 11], faceSize: 1,
    arm: { fill: stripe, skin, hand: rose, sleeve: 1, from: [-35, -72], w: 26 },
    prop: '', front: '', legs: skaterLegs(flatLegs || stripe, k),
  }
}

function can(k: (c: string) => string, f: (name: string, flat: string) => string, flatLegs: string): Person {
  const skin = k(SKIN.can), dots = f('dots', ORANGE), grape = k('#7A4FBF'), lilac = k('#C3A6F0'), hair = k('#33211E')
  return {
    // A scarf long enough for two: the end flies far behind.
    tail: ln('M0 0C-16 -12 -30 12 -48 -4', grape, 23) + ln('M-14 -7L-17 9M-31 -4L-34 12', lilac, 6) + ln('M-52 -12L-64 -18M-54 -4L-68 -5M-52 4L-64 9', lilac, 5),
    tailAt: [-24, -86], tailOn: 'body',
    torso: p(SWEATER, dots) + hem(k),
    skull: dot(-46, 6, 11, skin) + dot(46, 6, 11, skin) + cut.circle(0, 0, 47, skin, { sh: 4 }),
    hat: cut.path('M-50 -4C-64 -30 -52 -52 -38 -50C-38 -70 -16 -74 -8 -64C2 -82 26 -76 26 -62C44 -66 58 -46 48 -4Q42 -22 28 -26Q18 -14 4 -28Q-8 -12 -24 -26Q-40 -22 -50 -4Z', hair, { sh: 3 }) + ln('M-20 -48Q-14 -58 -4 -56M14 -54Q24 -58 30 -50', lighten(hair, 0.22), 5),
    faceAt: [0, 7], faceSize: 1,
    arm: { fill: dots, skin, hand: grape, sleeve: 1, from: [-35, -72], w: 26 },
    prop: '',
    front: cut.path('M-38 -98Q0 -84 38 -98Q46 -84 40 -72Q0 -56 -40 -72Q-46 -84 -38 -98Z', grape, { sh: 4 }) + ln('M-22 -91L-25 -69M2 -87V-65M25 -91L29 -70', lilac, 6),
    legs: skaterLegs(flatLegs || dots, k),
  }
}

const MAKE = { suna, riza, naciye, ece, can }
/** All the art of one person, in colour or as black and white television shows it. */
export function person(who: Who, bw = false): Person {
  const k = bw ? grey : (c: string) => c
  return MAKE[who](k, (name, flat) => (bw ? grey(flat) : url(name)), bw ? grey('#FFB78C') : '')
}
/** In plain colours: for pictures outside the game, where its patterns do not exist. */
export const plainPerson = (who: Who): Person => MAKE[who](c => c, (_, flat) => flat, '')

export const faceOf = (mood: Mood, look: [number, number], size: number, bw: boolean): string =>
  face(mood, size, { gap: 19, look, ...(bw ? { ink: '#123436', cheeks: '#D3C7A8' } : {}) })
