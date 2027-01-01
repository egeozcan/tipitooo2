import { C, cut, face, type Mood } from '../../kit'
import { P, shade, tint } from './palette'
import { curls, flat, fluff, group, line, oval, puffs, rect } from './shapes'

// Everybody stands on 0,0. Parts that move by themselves are separate pieces.

/** Tulip-shaped tea glass on its saucer, standing on 0,0, 44 high. `full` 0…1. */
export function teaGlass(full = 1): string {
  const y = -7 - 31 * full, w = (v: number) => (v < -26 ? 11 + (-26 - v) * 0.22 : v < -14 ? 8 + (-14 - v) * 0.25 : 11 - (-v - 6) * 0.38)
  const side = [-7, -14, -20, -26, -32, -38].filter(v => v > y).concat(y)
  const tea = `M${-w(-7)} -7${side.map(v => `L${(-w(v) + 1.5).toFixed(1)} ${v.toFixed(1)}`).join('')}${[...side].reverse().map(v => `L${(w(v) - 1.5).toFixed(1)} ${v.toFixed(1)}`).join('')}L${w(-7)} -7Z`
  return cut.ellipse(0, -2, 22, 5, C.snow, { sh: 2 }) + oval(0, -3, 14, 3, '#E2574C') +
    flat('M-11 -5C-14 -14 -6 -18 -8 -25C-10 -32 -14 -38 -13 -44H13C14 -38 10 -32 8 -25C6 -18 14 -14 11 -5Q0 -1 -11 -5Z', P.glass, 'opacity=".92"') +
    (full > 0.02 ? flat(tea, P.tea) + oval(0, y, w(y) - 1.5, 2.4, '#E2702F') : '') + line('M-7 -40Q-7 -34 -5 -29', '#FFFFFF', 2.5, 'opacity=".8"')
}
export const tray = (): string => cut.ellipse(0, 4, 38, 8, P.goldDark, { sh: 3 }) + oval(0, 1, 38, 7.5, P.goldLight) + oval(0, 1.5, 30, 5, P.gold)
export const sugar = (): string => cut.path('M-8 -3L0 -7L8 -3V6L0 10L-8 6Z', '#FFFFFF', { sh: 2 }) + flat('M0 1L8 -3V6L0 10Z', '#DCE6EE') + flat('M-8 -3L0 -7L8 -3L0 1Z', '#FFFFFF')

// ------------------------------------------------------------------------------ Uşak Rıfkı

/** His face never changes, so it is drawn once: heavy eyelids, a moustache like a ruler. */
export const rifkiFace = (): string =>
  cut.circle(-28, -2, 8, P.skin, { sh: 2 }) + cut.circle(28, -2, 8, P.skin, { sh: 2 }) +
  cut.path('M-28 -14C-28 -42 -14 -48 0 -48C14 -48 28 -42 28 -14V10C28 28 14 34 0 34C-14 34 -28 28 -28 10Z', P.skin, { sh: 4 }) +
  flat('M28 -14C28 -42 16 -48 6 -48C18 -36 20 20 8 33C20 32 28 26 28 10Z', P.skinDark, 'opacity=".5"') +
  // Hair parted with a ruler, too.
  flat('M-30 -10C-34 -44 -16 -58 4 -56C26 -56 34 -36 30 -10L24 -24Q10 -26 -8 -40Q-18 -30 -24 -26Z', P.rifki) + line('M-10 -43Q0 -51 12 -52', P.rifkiLight, 3) +
  `<g class="eyes">${oval(-12, -6, 6.5, 6.5, C.ink)}${oval(12, -6, 6.5, 6.5, C.ink)}${oval(-10, -4, 2, 2, '#fff')}${oval(14, -4, 2, 2, '#fff')}</g>` +
  flat('M-21 -6V-15H-3V-6ZM3 -6V-15H21V-6Z', P.skinDark) + line('M-20 -6H-4M4 -6H20', P.rifki, 3) + line('M-20 -20L-5 -21M5 -21L20 -20', P.rifki, 3.5) +
  cut.ellipse(0, 4, 6, 5, '#EFA781', { sh: 0 }) + line('M-5 23H6', '#A8583F', 3.5)
export const moustache = (): string => cut.rect(-29, -4, 58, 8.5, 2, P.rifki, { sh: 2 })
export const bowTie = (): string => cut.path('M-3 0L-20 -11Q-24 -11 -24 -7V8Q-24 12 -20 11L-3 3H3L20 11Q24 12 24 8V-7Q24 -11 20 -11L3 0Z', '#E0343C', { sh: 3 }) + cut.circle(0, 1, 5.5, '#B4202A', { sh: 0 })
const tails = (): string => cut.path('M-32 -92L-42 -26Q-30 -16 -14 -30L-4 -84ZM32 -92L42 -26Q30 -16 14 -30L4 -84Z', P.rifkiLight, { sh: 4 })
const coat = (): string =>
  cut.path('M-34 -136C-30 -146 -16 -150 0 -150C16 -150 30 -146 34 -136L36 -74Q0 -62 -36 -74Z', P.rifki, { sh: 5 }) +
  flat('M-15 -149L0 -76L15 -149Q0 -154 -15 -149Z', C.snow) + flat('M-17 -149L-3 -82L-24 -112ZM17 -149L3 -82L24 -112Z', P.rifkiLight) + [-108, -94].map(y => oval(0, y, 2.6, 2.6, P.goldDark)).join('')
/** Standing, one arm behind his back. The head (joint 0,-178), tie (0,-142) and the tray arm are pieces of their own. */
export const rifkiBody = (): string => tails() +
  cut.path('M-20 -80H-2L-5 -8H-19ZM20 -80H2L5 -8H19Z', '#6B6070', { sh: 3 }) + line('M-12 -70V-16M12 -70V-16', '#82768A', 4) +
  cut.path('M-22 0V-7Q-20 -14 -10 -13Q-3 -12 -3 0ZM22 0V-7Q20 -14 10 -13Q3 -12 3 0Z', C.ink, { sh: 3 }) +
  cut.stroke('M31 -132Q50 -112 34 -92', P.rifki, 17, { sh: 3 }) + coat()
/** Sitting with his legs crossed, whether there is a chair or not. Seat at 0,-62. */
export const rifkiSeated = (): string => tails() + coat() +
  cut.stroke('M-16 -76Q-38 -62 -32 -14', '#6B6070', 21, { sh: 3 }) + cut.path('M-50 -4Q-52 -16 -36 -17L-22 -15V0H-48Z', C.ink, { sh: 3 }) +
  cut.stroke('M16 -76Q-16 -58 -42 -66', '#82768A', 21, { sh: 4 }) + cut.path('M-44 -78Q-62 -84 -72 -98Q-64 -106 -56 -98L-38 -58Q-46 -52 -50 -58Z', C.ink, { sh: 3 })
/** Joint: the shoulder. The flat hand is at -32,-30. */
export const trayArm = (): string => cut.stroke('M0 0Q-22 22 -32 -16', P.rifki, 17, { sh: 3 }) + cut.ellipse(-33, -24, 12, 8, C.snow, { sh: 2 })

// ------------------------------------------------------------------------------ Nöbetçi Dimdik

/** A plank with a broom for a hat. He can't bend. */
export const guardBody = (): string => {
  const straws = Array.from({ length: 9 }, (_, i) => i - 4)
  return cut.path('M-28 0V-16H-3V0ZM28 0V-16H3V0Z', C.ink, { sh: 3 }) + rect(-27, -44, 54, 30, C.snow) + line('M0 -42V-16', '#CFD8DA', 3) +
    cut.path('M-34 -40V-142H34V-40Q0 -32 -34 -40Z', P.guard, { sh: 5 }) + flat('M34 -40V-142H18V-37Q28 -38 34 -40Z', P.guardDark) +
    flat('M-34 -126L22 -48H34V-58L-22 -138H-34ZM34 -126L-22 -48H-34V-58L22 -138H34Z', C.snow) + cut.circle(0, -92, 9, P.gold, { sh: 2 }) + rect(-34, -56, 68, 10, P.goldDark) + rect(-8, -59, 16, 16, P.gold, 3) +
    line('M-34 -138H-44M34 -138H44', P.gold, 9) +
    cut.rect(-31, -176, 62, 40, 5, P.skin, { sh: 3 }) +
    // Broom: straw that stands up, tied with red cord.
    cut.path('M-31 -170L-42 -220Q0 -236 42 -220L31 -170Z', '#DDB15E', { sh: 4 }) + straws.map(i => line(`M${i * 6.6} -174L${i * 9.4} ${-222 - 5 * Math.cos(i * 0.35)}`, i % 2 ? '#B98736' : '#F0CF86', 3.5)).join('') +
    line('M-31 -177H31M-33 -186H33', '#C9323B', 6)
}
export const guardArm = (side: 1 | -1): string => cut.stroke('M0 0V46', side < 0 ? P.guard : P.guardDark, 16, { sh: 3 }) + cut.circle(0, 52, 8.5, C.snow, { sh: 2 })
export const guardFace = (mood: Mood): string => face(mood, 0.72, { gap: 21 })

// ------------------------------------------------------------------------------ Nağme Hanım

/** A small lady; her harp is taller than she is. The strings are redrawn when they swing. */
export const nagmeBody = (): string =>
  cut.path('M-44 0C-46 -40 -30 -74 -8 -78C16 -76 34 -40 34 0Q-4 9 -44 0Z', P.nagme, { sh: 5 }) + flat('M34 0C34 -40 16 -76 4 -77C14 -50 14 -20 8 5Q24 4 34 0Z', P.nagmeDark) +
  [[-26, -18], [-12, -34], [-30, -40], [-8, -12]].map(([x, y]) => oval(x, y, 3.5, 3.5, '#E9A4D2')).join('') +
  cut.path(fluff([-42, 0], [33, 0], 7, 8), '#F7D3EA', { sh: 2 }) + cut.path(fluff([-20, -76], [10, -76], 4, 8), '#F7D3EA', { sh: 2 })
export const nagmeHead = (): string =>
  cut.circle(-22, -34, 17, '#E4E1EA', { sh: 3 }) + line('M-44 -52L-4 -28', P.goldDark, 4) + cut.circle(-45, -53, 5, P.ruby, { sh: 0 }) +
  cut.circle(0, 0, 31, P.skin, { sh: 4 }) + flat('M-32 2C-36 -30 -16 -40 2 -38C24 -36 34 -18 31 2C26 -14 14 -22 2 -22C-12 -22 -24 -14 -32 2Z', '#F1EEF5') + flat('M31 2C34 -18 24 -36 8 -38C20 -30 24 -22 24 -12Z', '#D5D0DF') +
  oval(-31, 10, 4, 5, P.gold)
export const harpFrame = (): string =>
  cut.path('M-20 2H34L30 -10H-14Z', P.goldDark, { sh: 4 }) +
  cut.stroke('M24 -8V-176', P.gold, 15, { sh: 5 }) + line('M21 -20V-166', P.goldLight, 4) +
  cut.stroke('M24 -176C4 -196 -10 -150 -42 -150C-62 -150 -64 -128 -52 -122', P.gold, 14, { sh: 4 }) +
  cut.stroke('M-50 -124C-42 -80 -22 -36 20 -12', P.goldDark, 13, { sh: 4 }) + cut.circle(24, -182, 11, P.ruby, { sh: 3 }) + oval(20, -186, 3, 3, '#F38A97')
/** `swing` −1…1 bends the strings. */
export const strings = (swing = 0): string => [0, 1, 2, 3, 4].map(i => {
  const x = -34 + i * 11.5, top = -142 - i * 5.5, foot = -92 + i * 18
  return `<path d="M${x} ${top}Q${x + swing * (14 - i)} ${(top + foot) / 2} ${x + 2} ${foot}" fill="none" stroke="#FFF6DC" stroke-width="2.6"/>`
}).join('')
export const nagmeArm = (): string => cut.stroke('M0 0Q16 14 36 -4', P.nagme, 15, { sh: 3 }) + cut.circle(40, -7, 8, P.skin, { sh: 2 })

// ------------------------------------------------------------------------------ props

/** Peacock. Its tail is a fan that opens with `open` 0…1 and carries it down again like a parachute. */
export function peacockTail(open: number): string {
  const spread = 14 + open * 74
  return Array.from({ length: 9 }, (_, i) => {
    const a = ((i - 4) / 4) * spread - (1 - open) * 74, k = 0.82 + open * 0.18
    return group(`rotate(${a.toFixed(1)}) scale(${k.toFixed(2)})`, cut.path('M0 0C-14 -50 -24 -92 0 -116C24 -92 14 -50 0 0Z', i % 2 ? '#2FA58A' : '#3DBB96', { sh: 3 }) + oval(0, -92, 12, 14, P.gold) + oval(0, -91, 8, 9.5, '#2B5FB0') + oval(0, -89, 3.5, 4.5, C.ink))
  }).join('')
}
export const peacockBody = (): string =>
  line('M-7 -16V-2M9 -16V-2M-7 -2h-9M-7 -2h6M9 -2h9M9 -2h-6', P.goldDark, 4.5) +
  cut.path('M-30 -44C-32 -18 30 -12 30 -42C30 -60 18 -64 16 -92C15 -112 -12 -112 -14 -92C-15 -74 -29 -62 -30 -44Z', '#2B6FC2', { sh: 4 }) +
  flat('M-20 -44C-18 -28 8 -24 14 -40C4 -54 -12 -56 -20 -44Z', '#5FA3E6') + line('M0 -108L-10 -126M1 -109V-130M2 -108L12 -126', '#2B6FC2', 3) + [[-10, -128], [1, -132], [12, -128]].map(([x, y]) => oval(x, y, 4, 4, P.gold)).join('')
export const peacockFace = (mood: Mood): string => face(mood, 0.5, { gap: 15 }) + cut.path('M-6 2H6L0 13Z', P.gold, { sh: 1.5 })

/** Armour in three pieces that come apart in the air: 0 legs, 1 chest, 2 helmet. Nobody is inside. */
const STEEL = '#AAB8C8', STEEL2 = '#8493A8', STEEL3 = '#D3DEE9'
export const armour = (piece: 0 | 1 | 2): string => [
  cut.path('M-26 0V-62H-3V0ZM26 0V-62H3V0Z', STEEL, { sh: 4 }) + flat('M-9 0V-62H-3V0ZM26 0V-62H17V0Z', STEEL2) + cut.path('M-34 2V-8Q-22 -16 -3 -8V2ZM34 2V-8Q22 -16 3 -8V2Z', STEEL2, { sh: 3 }) + [-15, 15].map(x => cut.circle(x, -36, 8, STEEL3, { sh: 2 })).join(''),
  cut.stroke('M-36 -116Q-52 -92 -42 -72M36 -116Q52 -92 42 -72', STEEL2, 15, { sh: 3 }) + cut.path('M-34 -122Q0 -136 34 -122L28 -64Q0 -54 -28 -64Z', STEEL, { sh: 4 }) + flat('M34 -122L28 -64Q20 -60 10 -59Q22 -90 16 -128Z', STEEL2) + flat('M-26 -118L-20 -72L-12 -70L-16 -122Z', STEEL3) + cut.circle(-37, -118, 12, STEEL3, { sh: 2 }) + cut.circle(37, -118, 12, STEEL, { sh: 2 }) + flat('M0 -112l5 9 10 2-7 8 1 10-9-5-9 5 1-10-7-8 10-2Z', P.gold),
  cut.path('M4 -176C-6 -206 -40 -204 -46 -182C-34 -190 -22 -184 -10 -170Z', '#D8404A', { sh: 3 }) + cut.path('M-27 -130C-30 -166 -18 -178 0 -178C18 -178 30 -166 27 -130Q0 -120 -27 -130Z', STEEL, { sh: 4 }) + flat('M27 -130C30 -166 18 -178 8 -178C18 -164 18 -140 14 -126Z', STEEL2) + flat('M-22 -158H22L18 -146H-18Z', C.ink) + line('M-12 -138V-130M0 -137V-128M12 -138V-130', STEEL2, 3.5),
][piece]

/** Goldfish bowl on a little column. The fish is its own piece. */
export const bowlStand = (): string => cut.path('M-26 0H26L18 -12H-18Z', P.stoneDark, { sh: 4 }) + cut.rect(-13, -62, 26, 54, 4, P.stone, { sh: 3 }) + flat('M4 -62H13V-10H4Z', P.stoneDark) + cut.rect(-28, -74, 56, 13, 5, P.stoneLight, { sh: 3 })
export const bowl = (): string => cut.path('M-30 -112C-62 -96 -56 -40 -18 -36H18C56 -40 62 -96 30 -112Z', '#CDEBF4', { sh: 4, attrs: 'opacity=".9"' }) + flat('M-46 -84Q-22 -90 0 -84T46 -84C48 -60 36 -40 18 -38H-18C-36 -40 -48 -60 -46 -84Z', '#7CCBE0') + oval(0, -112, 31, 5, '#EAF8FB') + line('M-36 -78Q-38 -62 -28 -52', '#FFFFFF', 5, 'opacity=".8"')
export const fish = (): string => cut.path('M14 0L34 -14Q38 0 34 14Z', '#F2772B', { sh: 2 }) + cut.ellipse(-2, 0, 21, 14, '#FF9838', { sh: 2 }) + flat('M-4 -13Q6 -22 14 -12Z', '#F2772B') + oval(-12, -3, 4, 4, C.ink) + oval(-13, -4.5, 1.4, 1.4, '#fff') + line('M-20 4q5 3 8 0', '#B4481A', 2.5)

/** Steam from breakfast: three lazy curls. */
export const steam = (): string => [[-20, 0, 1], [0, -14, 1.2], [20, 2, 0.95]].map(([x, y, k]) => group(`translate(${x} ${y}) scale(${k})`, line('M0 0C-14 -14 12 -24 0 -40C-8 -50 4 -58 6 -60', '#FFFFFF', 8, 'opacity=".75"'))).join('')
export const hairCurls = (fill: string): string => cut.path(curls(0, 0, 20, 14, 180, 360, 5, 8), fill) + flat(puffs([[0, 0, 6]]), tint(fill, 0.2)) + line('M0 0', shade(fill), 1)
