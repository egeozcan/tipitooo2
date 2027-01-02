import { C, blob, darken, lighten, mix, type Mood } from '../../kit'
import { ALL, BLUE, Ink, RED, TINT, YELLOW, at, circle, inkOf, type Mask } from './light'

/*
 * Everybody on the train is the same paper doll: feet at 0,0, hips at y -98, shoulders at y -186, the middle of
 * the head at y -240, about 300 high. The light decides what it wears. Limbs, head and face are groups with
 * class names, so that one shared pose can move the doll in every room at once.
 */
export type Who = 'nuri' | 'mujgan' | 'fikret' | 'lale' | 'jale'
export const HIP_Y = -98, SHOULDER_Y = -186, HEAD_Y = -240, HEAD_R = 50
export const HIP_X = 22

interface Own {
  skin: string
  /** Dress or pyjamas, and sleeves. */
  cloth: string; trim: string
  legs: string
  shoulder: number
  mood: Mood
}
export const OWN: Record<Who, Own> = {
  nuri: { skin: '#F2C19A', cloth: '#8FC3E8', trim: '#FFFDF7', legs: '#8FC3E8', shoulder: 42, mood: 'smile' },
  mujgan: { skin: '#EDB68A', cloth: '#C8447A', trim: '#FFD9A0', legs: '#E8C6A8', shoulder: 42, mood: 'grumpy' },
  fikret: { skin: '#D99A6C', cloth: '#3DAA6D', trim: '#FFE066', legs: '#3B3F78', shoulder: 58, mood: 'happy' },
  lale: { skin: '#F6CBA8', cloth: '#FF7F5E', trim: '#FFFDF7', legs: '#FF7F5E', shoulder: 38, mood: 'smile' },
  jale: { skin: '#F6CBA8', cloth: '#2FB5B0', trim: '#FFFDF7', legs: '#2FB5B0', shoulder: 38, mood: 'smile' },
}
const HAIR = { nuri: '#6B4A3A', mujgan: '#5B4A78', fikret: '#3A2430', lale: '#7A3E22', jale: '#7A3E22' }
const BRASS = '#E8AE3C'

/** The same, moved and turned. */
const put = (art: string, x: number, y: number, r = 0) => at(x, y, art, { r })
const mirror = (s: number, art: string) => (s < 0 ? `<g transform="scale(-1 1)">${art}</g>` : art)

// ------------------------------------------------------------------ what the light puts on

/** Shoes for the right foot; the left one is mirrored. The ankle is at (24, -16). */
function shoe(who: Who, m: Mask, k: Ink): string {
  const own = OWN[who]
  switch (m) {
    case BLUE: return k.cut('M12 -26Q24 -34 36 -24L82 -8Q94 0 84 8L16 6Q4 -6 12 -26Z', C.teal, 2) + k.line('M38 -12L74 0M32 -4L62 3', C.ink, 4, 1)
    case RED | YELLOW: return k.cut('M12 -26Q24 -34 36 -24C44 -18 52 -22 60 -20Q68 -18 67 -11Q72 -9 70 -3Q72 5 60 6H18Q6 4 12 -26Z', own.skin, 2) + k.line('M58 -12Q63 -14 66 -11M56 -3Q63 -5 69 -2', own.skin, 3, 1)
    case RED | BLUE: return k.cut('M8 -40Q24 -48 42 -34Q72 -34 76 -14V8H4Q0 -20 8 -40Z', C.grape, 2) + k.on('M4 -6H76V8H4Z', C.ink, 1) + k.line('M34 -26L46 -20M30 -18L42 -12', C.ink, 4, 1)
  }
  switch (who) {
    case 'nuri': return k.cut('M8 -20Q24 -32 42 -22Q60 -16 58 -2Q56 5 44 5H14Q4 2 8 -20Z', C.tomato, m ? 0 : 2) + k.cut(circle(43, -18, 12), '#FFE9DD', 2)
    case 'mujgan': return k.cut('M10 -20Q24 -28 38 -20L56 -2Q56 5 46 5H16Q6 2 10 -20Z', '#5B4A78', 0)
    case 'fikret': return k.cut('M8 -20Q24 -30 40 -20Q58 -16 58 -2Q58 5 48 5H14Q4 2 8 -20Z', '#7A4326', 0) + k.line('M20 -14H34', '#FFE066', 4)
    default: return k.cut('M10 -24Q24 -30 38 -22Q52 -16 52 -4Q50 5 40 5H16Q6 2 10 -24Z', '#FFFDF7', 2) + k.line('M14 -14H34', own.cloth, 5)
  }
}
/** Worn round the hips. */
function skirt(m: Mask, k: Ink): string {
  if (m === YELLOW) {
    // The other end of a bee.
    return k.cut('M44 -78L78 -56L40 -58Z', C.ink, 0) + k.cut('M-58 -110C-58 -142 58 -142 58 -110C58 -74 34 -58 0 -58C-34 -58 -58 -74 -58 -110Z', C.marigold, 0) +
      k.on('M-57 -118Q0 -102 57 -118L58 -103Q0 -86 -58 -103Z', C.ink, 2) + k.on('M-51 -87Q0 -68 51 -87L42 -74Q0 -56 -42 -74Z', C.ink, 2)
  }
  if (m === (YELLOW | BLUE)) {
    const leaf = 'M0 0C20 16 20 48 0 66C-20 48 -20 16 0 0Z'
    return [-54, -34, -14, 14, 34, 54].map((x, i) => put(k.cut(leaf, C.grass, i % 2 ? 1 : 2), x * 0.86, -134, -x * 0.5)).join('') +
      put(k.cut(leaf, C.lime, 2), 0, -136) + k.limb('M-46 -132Q0 -120 46 -132', C.grass, 9, 1)
  }
  return ''
}
/** Headgear, around the middle of the head. `glasses` lie under the eyes. */
function hat(who: Who, m: Mask, k: Ink): { over: string; glasses: string } {
  switch (m) {
    case RED: return { glasses: '', over: put(k.cut('M-9 -88Q0 -98 9 -88L14 -40H-14Z', C.marigold, 1) + k.cut('M-50 -20C-52 -62 -32 -82 0 -82C32 -82 52 -62 50 -20Z', C.tomato, 0) +
      k.on('M-7 -82Q0 -86 7 -82L10 -26H-10Z', C.marigold, 1) + k.cut('M-68 -14Q-58 -30 0 -32Q58 -30 68 -14Q72 0 56 -4Q0 -20 -56 -4Q-72 0 -68 -14Z', C.tomato, 0) +
      k.on('M-18 -66H18Q22 -40 0 -28Q-22 -40 -18 -66Z', C.marigold, 2) + k.on('M2 -62C5 -54 12 -52 11 -44C10 -37 5 -34 0 -34C-6 -34 -11 -38 -10 -45C-9 -51 -3 -52 2 -62Z', C.tomato, 0), 0, -9) }
    case YELLOW: return { glasses: '', over: [-1, 1].map(s => k.limb(`M${s * 16} -44Q${s * 18} -78 ${s * 40} -88`, C.ink, 7) + k.cut(`M${s * 42 - 13} -92a13 13 0 1 0 26 0a13 13 0 1 0 -26 0Z`, C.marigold, 2)).join('') }
    case BLUE: return {
      glasses: `<path d="M-42 -26H42Q52 -26 52 -12V2Q50 18 34 18H18Q8 18 0 6Q-8 18 -18 18H-34Q-50 18 -52 2V-12Q-52 -26 -42 -26Z" fill="${k.tint?.light ?? ''}" opacity=".45"/>`,
      over: k.limb('M20 34Q58 40 62 6V-74', C.tomato, 13, 1) + k.cut('M50 -74H74V-92Q62 -100 50 -92Z', C.marigold, 2) +
        `<path d="M-42 -28H42Q54 -28 54 -12V2Q52 20 34 20H18Q8 20 0 8Q-8 20 -18 20H-34Q-52 20 -54 2V-12Q-54 -28 -42 -28Z" fill="none" stroke="${k.col(C.ink, 0)}" stroke-width="8" stroke-linejoin="round"/>` }
    case RED | YELLOW: return { glasses: '', over: k.cut('M-50 -18C-50 -56 -26 -64 0 -64C26 -64 50 -56 50 -18Q0 -40 -50 -18Z', C.snow, 2) +
      [[-54, -16, -30], [54, -16, 30], [-24, -62, -20], [24, -62, 20]].map(([x, y, r]) => put(k.cut('M0 0C-6 -20 -22 -22 -20 -10C-19 -3 -10 0 0 0C10 0 19 -3 20 -10C22 -22 6 -20 0 0Z', C.snow, 2), x, y, r)).join('') +
      [[-22, -40], [2, -48], [24, -40]].map(([x, y]) => k.oval(x, y, 5, 5, C.tomato)).join('') }
    case YELLOW | BLUE: return { glasses: '', over: [-60, -40, -20, 0, 20, 40, 60].map((a, i) => put(k.cut('M0 -36C16 -50 15 -74 0 -88C-15 -74 -16 -50 0 -36Z', C.grass, i % 2 ? 1 : 2), 0, 0, a)).join('') +
      k.limb('M-45 -20Q0 -52 45 -20', C.grass, 9, 0) }
    case RED | BLUE: {
      // White frames, so the stars can be told from dark hair as well as from a pale face.
      const stars = (c: string, w: number) => `<path d="M-50 -18H-44M44 -18H50M-8 -16H8" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>` +
        [-26, 26].map(x => put(`<path d="${STAR}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" transform="scale(.86)"/>`, x, -14, x > 0 ? 6 : -6)).join('')
      return { glasses: '', over: stars(k.col(C.ink, 0), 11) + stars('#fff', 5) }
    }
  }
  switch (who) {
    case 'nuri': return { glasses: '', over: k.cut('M-46 -24C-44 -62 -18 -80 12 -76C52 -72 76 -44 76 -4C58 -36 42 -44 32 -42C42 -36 46 -30 46 -24Q0 -42 -46 -24Z', '#3F7FC4', 0) +
      k.on('M-38 -48Q-6 -64 36 -44L28 -58Q0 -76 -28 -62ZM44 -62Q62 -48 68 -28L54 -36Q46 -46 36 -50Z', '#8FC3E8') + k.cut('M-52 -26Q0 -50 52 -26Q58 -14 48 -13Q0 -34 -48 -13Q-58 -14 -52 -26Z', '#CFE6F7', 2) + k.cut(circle(76, 4, 12), C.lemon, 2) }
    case 'fikret': return { glasses: '', over: k.cut('M-42 -26L-48 -62Q0 -82 48 -62L42 -26Q0 -44 -42 -26Z', C.tomato, 0) + k.on('M-44 -38Q0 -56 44 -38L42 -26Q0 -44 -42 -26Z', C.lemon) +
      k.cut('M-46 -22Q0 -44 46 -22Q30 -10 0 -18Q-30 -10 -46 -22Z', C.ink, 0) + k.on('M0 -70L4 -62L13 -61L6 -55L8 -46L0 -51L-8 -46L-6 -55L-13 -61L-4 -62Z', C.lemon, 2) }
    default: return { glasses: '', over: '' }
  }
}
const STAR = 'M0 -31L10 -13L30 -9L15 5L18 25L0 16L-18 25L-15 5L-30 -9L-10 -13Z'

// ------------------------------------------------------------------ who it is

const torso = (w: number, bottom = -76) => `M${-w * 0.62} -200Q0 -214 ${w * 0.62} -200C${w * 1.04} -176 ${w * 1.08} -120 ${w * 0.92} -96C${w * 0.7} ${bottom} ${-w * 0.7} ${bottom} ${-w * 0.92} -96C${-w * 1.08} -120 ${-w * 1.04} -176 ${-w * 0.62} -200Z`

function body(who: Who, k: Ink): string {
  const o = OWN[who]
  switch (who) {
    case 'nuri': return k.cut(torso(54), o.cloth) + k.on('M-38 -199L-30 -84L-42 -88L-51 -112Q-55 -170 -38 -199ZM-20 -205L-14 -80H-2L-4 -207ZM14 -206L12 -80L25 -82L31 -201ZM45 -192L42 -92L51 -110Q56 -160 45 -192Z', o.trim) +
      k.on('M-22 -204Q0 -180 22 -204L14 -188Q0 -172 -14 -188Z', C.tomato, 2) + k.oval(0, -156, 5, 5, C.tomato, 2) + k.oval(0, -128, 5, 5, C.tomato, 2)
    case 'mujgan': return k.cut('M-32 -200Q0 -212 32 -200C52 -178 52 -150 56 -112Q66 -74 74 -52Q0 -34 -74 -52Q-66 -74 -56 -112C-52 -150 -52 -178 -32 -200Z', o.cloth) +
      k.on('M-22 -196L-30 -120Q-36 -84 -38 -50Q0 -42 38 -50Q36 -84 30 -120L22 -196L12 -198Q0 -166 -12 -198Z', o.trim) +
      k.line('M-31 -122Q0 -112 31 -122', darken(o.trim, 0.25), 6, 0) + k.on('M-16 -98H16V-78Q0 -66 -16 -78Z', lighten(o.cloth, 0.15), 2)
    case 'fikret':
      // He lives inside the tuba: only head, arms and legs stick out.
      return k.cut('M-62 -150C-84 -120 -76 -70 -40 -64H40C76 -70 84 -120 62 -150Z', o.cloth) +
        k.limb('M58 -92V-150Q58 -176 34 -176', BRASS, 20) + k.limb('M-56 -128Q-60 -74 0 -74Q58 -74 58 -108', BRASS, 26) + k.limb('M-34 -124Q-36 -96 0 -96Q34 -96 34 -124', BRASS, 15, 1) +
        k.cut('M-112 -216C-74 -196 -52 -176 -46 -132Q0 -116 46 -132C52 -176 74 -196 112 -216Q0 -178 -112 -216Z', BRASS) +
        k.cut('M-114 -218Q-108 -238 0 -238Q108 -238 114 -218Q104 -192 0 -190Q-104 -192 -114 -218Z', '#F6CF6A', 1) + k.oval(0, -216, 94, 15, '#9A6418', 0) +
        [-20, 0, 20].map(x => k.on(`M${x - 7} -156h14v22h-14Z`, '#FBE3A0', 2)).join('') + k.line('M-94 -208Q-60 -186 -48 -150', '#FBE3A0', 7, 2)
    default: return k.cut(torso(48), o.cloth) + (who === 'lale'
      ? k.on('M0 -176C16 -172 22 -156 14 -142Q0 -132 -14 -142C-22 -156 -16 -172 0 -176Z', o.trim, 2) + k.on('M-14 -168L-6 -158L0 -172L6 -158L14 -168L12 -146H-12Z', C.tomato)
      : k.on('M0 -180C16 -158 20 -150 16 -140Q8 -128 0 -128Q-8 -128 -16 -140C-20 -150 -16 -158 0 -180Z', o.trim, 2)) +
      k.on('M-22 -204Q0 -186 22 -204L16 -192Q0 -178 -16 -192Z', o.trim, 2)
  }
}
/** Behind everything: hair, and the ironing board that never leaves her side. */
function behind(who: Who, k: Ink): string {
  if (who !== 'mujgan') return ''
  return `<g transform="translate(46 -8) rotate(7)">` + k.limb('M-20 -70L22 6M22 -70L-20 6', '#8D93A8', 9, 1) +
    k.cut('M-34 -60V-268Q-34 -340 0 -352Q34 -340 34 -268V-60Q34 -46 20 -46H-20Q-34 -46 -34 -60Z', '#7FD0C8') +
    k.on('M-22 -70V-262Q-22 -318 0 -332Q10 -326 15 -312Q-6 -300 -6 -254V-70Z', '#A6E3D8', 1) + '</g>'
}
function hairBack(who: Who, k: Ink): string {
  const c = HAIR[who]
  if (who === 'lale') return [-1, 1].map(s => k.cut(`M${s * 34} -30C${s * 44} -78 ${s * 82} -84 ${s * 84} -52C${s * 84} -36 ${s * 62} -22 ${s * 40} -16Z`, c)).join('')
  if (who === 'jale') return [-1, 1].map(s => k.cut(`M${s * 40} -8C${s * 74} -10 ${s * 90} 24 ${s * 80} 52C${s * 68} 64 ${s * 46} 40 ${s * 38} 14Z`, c)).join('')
  if (who === 'fikret') return k.cut('M-54 14C-70 -2 -64 -26 -52 -34C-44 -58 -16 -66 0 -60C16 -66 44 -58 52 -34C64 -26 70 -2 54 14Z', c)
  return ''
}
function hairFront(who: Who, m: Mask, k: Ink): string {
  const c = HAIR[who], bare = m === 0 || m === ALL || m === (RED | BLUE) || m === YELLOW || m === BLUE
  switch (who) {
    case 'nuri': return [-1, 1].map(s => k.on(`M${s * 50} -12C${s * 64} -8 ${s * 62} 16 ${s * 47} 18Q${s * 42} 2 ${s * 50} -12Z`, c)).join('')
    // Her bun stays on top, whatever she has to wear below it.
    case 'mujgan': {
      const lift = m === RED ? -98 : m === (RED | YELLOW) ? -80 : m === (YELLOW | BLUE) ? -92 : -66
      return at(0, lift, k.cut(blob(28, 25, 9, 0.06, 5), c) + k.line('M-14 2Q0 -16 14 2M-8 10Q2 -2 12 10', lighten(c, 0.2), 4), { cls: 'bun' }) +
        (bare ? k.cut('M-52 6C-60 -36 -34 -56 0 -56C34 -56 60 -36 52 6C46 -14 30 -28 0 -28C-30 -28 -46 -14 -52 6Z', c) : k.on('M-51 10Q-58 -14 -46 -24L-40 -6ZM51 10Q58 -14 46 -24L40 -6Z', c, 0)) +
        [-1, 1].map(s => k.oval(s * 52, 22, 6, 6, C.lemon, 2)).join('')
    }
    case 'fikret': return bare && m ? k.cut('M-52 2C-60 -40 -30 -60 0 -58C30 -60 60 -40 52 2C46 -8 44 -22 30 -24C20 -34 6 -26 0 -32C-8 -24 -20 -34 -30 -24C-44 -20 -46 -8 -52 2Z', c) : ''
    default: return (bare ? k.cut('M-51 4C-58 -38 -32 -56 0 -56C32 -56 58 -38 51 4C48 -14 40 -26 22 -30Q6 -18 -20 -28Q-42 -24 -51 4Z', c) : '') + (m === 0 ? (who === 'lale'
      ? at(-30, -44, k.cut('M-16 -14L-6 -2L0 -18L6 -2L16 -14Q22 18 0 20Q-22 18 -16 -14Z', C.tomato, 2), { r: -22 })
      : at(30, -44, k.cut('M0 -20C14 0 16 6 12 14Q6 22 0 22Q-6 22 -12 14C-16 6 -14 0 0 -20Z', C.sky, 2), { r: 22 })) : '')
  }
}
/** In front of the mouth, so it moves with the face. */
const beard = (who: Who, k: Ink) => who === 'nuri'
  ? `<g class="tache">${k.on('M0 9C-9 1 -26 2 -38 20C-26 26 -8 22 0 16C8 22 26 26 38 20C26 2 9 1 0 9Z', HAIR.nuri, 0)}</g>` : ''

export function faceArt(who: Who, m: Mask, mood: Mood): string {
  const k = inkOf(m), sleepy = m === ALL && mood !== 'wow'
  return k.face(sleepy ? 'sleepy' : who === 'mujgan' && mood !== 'wow' && mood !== 'sad' ? 'grumpy' : mood, 1.08) + beard(who, k)
}
/** What a passenger carries in the right hand. */
export const iron = (k: Ink): string => k.cut('M-30 8Q-28 -14 4 -16H30L34 8Z', '#EDEFF6', 2) + k.on('M-32 4H35V12H-34Z', '#9AA0B8', 1) + k.limb('M-10 -18Q-8 -36 12 -34H26', C.ink, 9, 0)

/** The whole doll as it looks in one light. */
export function doll(who: Who, m: Mask, mood: Mood = OWN[who].mood): string {
  const k = inkOf(m), o = OWN[who], h = hat(who, m, k)
  const leg = (s: number) => `<g class="leg${s < 0 ? 'L' : 'R'}">` + k.limb(`M${s * HIP_X} ${HIP_Y}L${s * 24} -24`, o.legs, who === 'mujgan' ? 20 : 27) +
    (who === 'nuri' ? k.line(`M${s * HIP_X - 5} ${HIP_Y + 20}L${s * 24 - 5} -30M${s * HIP_X + 6} ${HIP_Y + 20}L${s * 24 + 6} -30`, o.trim, 5) : '') + mirror(s, shoe(who, m, k)) + '</g>'
  const arm = (s: number) => {
    const x = s * o.shoulder
    return `<g class="arm${s < 0 ? 'L' : 'R'}">` + k.limb(`M${x} ${SHOULDER_Y + 6}Q${x + s * 20} ${SHOULDER_Y + 34} ${x + s * 16} ${SHOULDER_Y + 66}`, o.cloth, 25) + k.cut(circle(x + s * 16, SHOULDER_Y + 76, 15), o.skin, 2) +
      (who === 'mujgan' && s < 0 ? `<g class="iron">${at(x - 20, SHOULDER_Y + 88, iron(k), { s: 0.95 })}</g>` : '') + '</g>'
  }
  const ear = who === 'lale' || who === 'jale' || who === 'mujgan' ? '' : [-1, 1].map(s => k.cut(circle(s * 49, 2, 11), o.skin, 2)).join('')
  return behind(who, k) + leg(-1) + leg(1) + (who === 'fikret' ? arm(-1) + arm(1) : '') + `<g class="torso">${body(who, k)}</g>` + skirt(m, k) + (who === 'fikret' ? '' : arm(1)) +
    `<g class="head">${at(0, HEAD_Y, hairBack(who, k) + ear + k.cut(circle(0, 0, HEAD_R), o.skin, 2) + h.glasses + `<g class="face">${faceArt(who, m, mood)}</g>` + hairFront(who, m, k) + h.over + (m === ALL ? at(20, 14, `<g class="snore"><circle cx="16" cy="6" r="19" fill="${mix(TINT[ALL].pale, '#ffffff', 0.35)}" opacity=".7"/><circle cx="10" cy="-1" r="5" fill="#fff"/></g>`) : ''))}</g>` +
    (who === 'fikret' ? '' : arm(-1))
}
