import { C, cut, darken, lighten } from '../../kit'
import { K } from './palette'

/** The three wrestlers are one rig in three builds. 0,0 is the middle of the bucket's rim, up is negative. */
export type Who = 'husmen' | 'dursun' | 'minik'
export const WHO: readonly Who[] = ['husmen', 'dursun', 'minik']

export interface Build {
  skin: string; sash: string; hair: string
  headR: number; headY: number
  shoulder: readonly [number, number]
  armW: number; hand: number
  /** Size of the face. */
  face: number
  /** Distance from the rim to the top of the head. */
  top: number
  /** Length of the legs when they come out of the bucket. */
  legs: number
  hip: number
  torso: string
  belly: string
  /** One moustache leaf, hinged at the nose, pointing right. */
  leaf: string
}
export const BUILDS: Record<Who, Build> = {
  husmen: {
    skin: '#E39A6C', sash: K.green, hair: '#4A2B22', headR: 52, headY: -88, shoulder: [71, -44], armW: 31, hand: 18, face: 1.2, top: 140, legs: 62, hip: 30,
    torso: 'M-50 34C-52 12 -96 -12 -88 -46C-82 -70 -44 -74 0 -74C44 -74 82 -70 88 -46C96 -12 52 12 50 34Z',
    belly: 'M-40 20C-56 0 -48 -34 0 -36C48 -34 56 0 40 20Z',
    leaf: 'M-3 -6C10 -20 36 -20 52 -6C58 -1 64 -3 62 -15C76 -4 70 20 50 21C30 22 10 16 -3 9Z',
  },
  dursun: {
    skin: '#F0B085', sash: K.blue, hair: '#A2461F', headR: 47, headY: -103, shoulder: [58, -48], armW: 27, hand: 16, face: 1.1, top: 150, legs: 64, hip: 26,
    torso: 'M-50 34C-54 10 -84 -18 -71 -50C-62 -72 -30 -78 0 -78C30 -78 62 -72 71 -50C84 -18 54 10 50 34Z',
    belly: 'M-36 22C-52 -4 -42 -40 0 -42C42 -40 52 -4 36 22Z',
    leaf: 'M-3 -6C12 -17 34 -12 42 6C48 20 46 38 38 47C37 31 28 20 15 15C8 12 2 10 -3 9Z',
  },
  minik: {
    skin: '#C98050', sash: K.mustard, hair: '#2C2230', headR: 40, headY: -60, shoulder: [39, -20], armW: 20, hand: 12.5, face: 0.98, top: 100, legs: 40, hip: 18,
    torso: 'M-38 30C-48 10 -53 -10 -46 -26C-38 -38 -20 -42 0 -42C20 -42 38 -38 46 -26C53 -10 48 10 38 30Z',
    belly: 'M-26 20C-36 4 -30 -16 0 -18C30 -16 36 4 26 20Z',
    leaf: 'M-3 -6C14 -20 44 -22 64 -7C74 0 84 -5 80 -20C98 -8 96 17 74 20C48 24 14 17 -3 9Z',
  },
}

export type Mood = 'solemn' | 'gulp' | 'wide' | 'squeal' | 'drowsy' | 'asleep' | 'peek' | 'shy' | 'proud' | 'strain' | 'sorry' | 'yum' | 'baffled' | 'grin'

const line = (d: string, w = 5, c: string = C.ink) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const dot = (x: number, r = 6.5) => `<circle cx="${x}" cy="-6" r="${r}" fill="${C.ink}"/><circle cx="${x + r * 0.32}" cy="${-6 - r * 0.36}" r="${r * 0.32}" fill="#fff"/>`
const arc = (x: number, up: boolean) => line(`M${x - 8} ${up ? -3 : -7}Q${x} ${up ? -16 : 4} ${x + 8} ${up ? -3 : -7}`)
const mouthOpen = (w: number, h: number, y: number) =>
  `<path d="M${-w} ${y}Q0 ${y - h * 0.12} ${w} ${y}Q${w * 1.05} ${y + h} 0 ${y + h}Q${-w * 1.05} ${y + h} ${-w} ${y}Z" fill="#8c2f45"/><ellipse cx="0" cy="${y + h * 0.8}" rx="${w * 0.55}" ry="${h * 0.2}" fill="#ff8fa3"/>`

/**
 * The house face with the moods this game needs: dot eyes, pink cheeks, a small mouth, which mostly hides below
 * the moustache. `.look` is moved by the rig to let the eyes follow something. `gap` is half the distance of the eyes.
 */
export function wrestlerFace(mood: Mood, skin: string, gap = 18): string {
  const g = gap, lid = darken(skin, 0.4)
  // Half closed: the lower part of the dot below a straight lid
  const half = (open: number) => `<g class="look">${[-g, g].map(x => `<path d="M${x - 7.5} ${-7}H${x + 7.5}A7.500 ${open} 0 0 1 ${x - 7.5} ${-7}Z" fill="${C.ink}"/><circle cx="${x + 2.5}" cy="-4.500" r="1.800" fill="#fff"/>`).join('')}</g>` + line(`M${-g - 10} -8.500H${-g + 9}M${g + 10} -8.500H${g - 9}`, 5, lid)
  const big = (r: number, p: number) => [-g, g].map(x => `<circle cx="${x}" cy="-8" r="${r}" fill="#fff"/>`).join('') + `<g class="look">${[-g, g].map(x => `<circle cx="${x}" cy="-8" r="${p}" fill="${C.ink}"/><circle cx="${x + p * 0.35}" cy="${-8 - p * 0.35}" r="${p * 0.3}" fill="#fff"/>`).join('')}</g>`
  const eyes = (r?: number) => `<g class="look"><g class="eyes blink" style="animation-delay:-${(g % 7) / 2}s">${dot(-g, r)}${dot(g, r)}</g></g>`
  const brows = (out: number, inn: number, w = 6) => line(`M${-g - 9} ${out}L${-g + 7} ${inn}M${g + 9} ${out}L${g - 7} ${inn}`, w, darken(skin, 0.55))
  let e = '', m = '', hot = 1
  switch (mood) {
    case 'solemn': e = half(8.5) + brows(-21, -18); m = line('M-7 24H7', 4); break
    case 'gulp': e = eyes(7) + brows(-24, -26); m = line('M-7 23Q-3 19 0 23T7 23', 4); break
    case 'wide': e = big(12.5, 6.5) + brows(-28, -31, 5); m = `<ellipse cx="0" cy="24" rx="5.500" ry="7" fill="#8c2f45"/>`; break
    case 'squeal': e = `<g transform="translate(0 -8)">${arc(-g, true)}${arc(g, true)}${brows(-24, -28, 5)}</g>`; m = mouthOpen(15, 25, 15); hot = 1.35; break
    case 'grin': e = arc(-g, true) + arc(g, true); m = mouthOpen(11, 13, 16); hot = 1.2; break
    case 'drowsy': e = half(5) + brows(-18, -21, 5); m = line('M-8 24Q0 31 8 24', 4); break
    case 'asleep': e = arc(-g, false) + arc(g, false) + brows(-17, -20, 5); m = `<ellipse cx="0" cy="23" rx="4.500" ry="4" fill="#8c2f45"/>`; break
    case 'peek': e = eyes(7.5) + brows(-19, -25, 5); m = line('M-6 23Q0 19 6 23', 4); break
    case 'shy': e = eyes() + brows(-20, -25, 5); m = ''; hot = 1.6; break
    case 'proud': e = arc(-g, false) + arc(g, false) + brows(-23, -22); m = line('M-8 20Q0 27 8 20', 4); break
    case 'strain': e = line(`M${-g - 7} -13L${-g + 6} -7L${-g - 7} -1M${g + 7} -13L${g - 6} -7L${g + 7} -1`) + brows(-23, -18); m = line('M-8 23L-4 20L0 24L4 20L8 23', 4); break
    case 'sorry': e = eyes() + brows(-17, -25, 5); m = line('M-7 25Q0 18 7 25', 4); hot = 1.5; break
    case 'yum': e = arc(-g, true) + arc(g, true); m = line('M-10 18Q0 28 10 18', 4) + '<path d="M3 22Q5 32 10 27Q12 22 9 19Z" fill="#ff8fa3"/>'; break
    case 'baffled': e = big(10, 5.5) + line(`M${-g - 9} -24L${-g + 7} -28M${g + 9} -32L${g - 7} -29`, 5, darken(skin, 0.55)); m = line('M-6 23H6', 4); break
  }
  const cheeks = [-1, 1].map(s => `<ellipse cx="${s * (g + 14)}" cy="8" rx="${8.5 * hot}" ry="${6 * hot}" fill="${C.pink}" opacity=".75"/>`).join('')
  return cheeks + e + `<g transform="translate(0 ${mood === 'squeal' ? 1 : 6})">${m}</g>`
}

/** Head without a face: ears, skull and the one odd thing each of them has on top. */
export function headArt(who: Who): string {
  const b = BUILDS[who], r = b.headR, shade = darken(b.skin, 0.13)
  const ears = [-1, 1].map(s => `<circle cx="${s * (r - 1)}" cy="4" r="${r * 0.23}" fill="${b.skin}"/><circle cx="${s * (r - 1)}" cy="4" r="${r * 0.12}" fill="${shade}"/>`).join('')
  const skull = cut.circle(0, 0, r, b.skin, { sh: 4 }) + `<path d="M${-r * 0.62} ${-r * 0.55}Q${-r * 0.3} ${-r * 0.92} ${r * 0.12} ${-r * 0.86}" fill="none" stroke="${lighten(b.skin, 0.45)}" stroke-width="${r * 0.13}" stroke-linecap="round"/>`
  if (who === 'husmen') {
    // The biggest and gravest of them wears one baby lock with a pink bow.
    return `<g transform="translate(0 -6) scale(1.1)">${cut.path('M-4 -40C-14 -58 -8 -70 6 -72C0 -66 4 -62 12 -64C10 -54 8 -48 4 -40Z', b.hair, { sh: 0 })}</g>${ears}${skull}
      <g transform="translate(0 -50) scale(1.15)"><path d="M0 0L-17 -9Q-21 0 -17 9ZM0 0L17 -9Q21 0 17 9Z" fill="${K.umbrella}"/><circle r="5" fill="${darken(K.umbrella, 0.18)}"/></g>`
  }
  if (who === 'dursun') {
    return `${cut.path(`M${-r - 3} 2C${-r - 8} -18 ${-r + 2} -34 ${-r + 14} -34L${-r + 12} 6ZM${r + 3} 2C${r + 8} -18 ${r - 2} -34 ${r - 14} -34L${r - 12} 6Z`, b.hair, { sh: 0 })}${ears}${skull}
      <path d="M-4 -46C-24 -51 -22 -32 -9 -32C2 -32 0 -43 -9 -41M5 -47C14 -53 24 -46 21 -37" fill="none" stroke="${b.hair}" stroke-width="7" stroke-linecap="round"/>`
  }
  // Minik: a dashing little wave of hair
  return `${ears}${skull}<g transform="scale(1.18)">${cut.path('M-30 -14C-34 -36 -12 -44 8 -38C22 -50 36 -36 29 -14C22 -26 8 -28 -4 -25C-14 -23 -24 -22 -30 -14Z', b.hair, { sh: 0 })}<path d="M-14 -33Q0 -38 10 -32" fill="none" stroke="${lighten(b.hair, 0.3)}" stroke-width="4" stroke-linecap="round"/></g>`
}
export const noseArt = (who: Who): string => {
  const b = BUILDS[who], k = b.face
  return `<ellipse cx="0" cy="${9 * k}" rx="${9.5 * k}" ry="${8 * k}" fill="${darken(b.skin, 0.16)}"/><ellipse cx="${-2.5 * k}" cy="${6.5 * k}" rx="${3.5 * k}" ry="${2.5 * k}" fill="${lighten(b.skin, 0.4)}"/>`
}
/** One half of a moustache. Moustaches can change owners, so this takes the build it came from. */
export const leafArt = (from: Who): string => {
  const b = BUILDS[from]
  return cut.path(b.leaf, b.hair, { sh: 3 }) + `<path d="M8 -6Q24 -12 38 -3" fill="none" stroke="${lighten(b.hair, 0.28)}" stroke-width="4.500" stroke-linecap="round"/>`
}
export function torsoArt(who: Who): string {
  const b = BUILDS[who], w = b.shoulder[0]
  return cut.path(b.torso, b.skin, { sh: 4 }) + `<path d="${b.belly}" fill="${lighten(b.skin, 0.2)}" opacity=".7"/>` +
    `<path d="M${-w - 20} 4H${w + 20}V36H${-w - 20}Z" fill="${b.sash}" clip-path="url(#zipla-pehlivan-${who})"/><path d="M${-w - 20} 14H${w + 20}" stroke="${lighten(b.sash, 0.3)}" stroke-width="4" clip-path="url(#zipla-pehlivan-${who})"/>` +
    `<path d="M${-w * 0.34} 8l-10 34q8 5 15 1l7 -32Z" fill="${darken(b.sash, 0.15)}"/>`
}
/** One leg from the hip down: knee-length leather trousers, bare calf and foot. */
export function legArt(who: Who, side: number): string {
  const b = BUILDS[who], l = b.legs, w = b.hip * 0.94, skin = darken(b.skin, 0.06)
  return `<path d="M0 ${l * 0.5}V${l * 1.16}" stroke="${skin}" stroke-width="${w * 0.62}" stroke-linecap="round"/><ellipse cx="${side * w * 0.3}" cy="${l * 1.3}" rx="${w * 0.66}" ry="${w * 0.36}" fill="${skin}"/>` +
    cut.path(`M${-w * 0.62} -14H${w * 0.62}L${w * 0.56} ${l * 0.72}Q0 ${l * 0.84} ${-w * 0.56} ${l * 0.72}Z`, K.trousers, { sh: 3 }) +
    `<path d="M${-w * 0.5} ${l * 0.64}Q0 ${l * 0.76} ${w * 0.5} ${l * 0.64}" fill="none" stroke="${b.sash}" stroke-width="5" stroke-linecap="round"/>`
}
export const handArt = (who: Who): string => {
  const b = BUILDS[who], r = b.hand, c = darken(b.skin, 0.04)
  return cut.circle(0, 0, r, c, { sh: 3 }) + `<ellipse cx="${r * 0.8}" cy="${-r * 0.3}" rx="${r * 0.32}" ry="${r * 0.55}" fill="${c}" transform="rotate(24 ${r * 0.8} ${-r * 0.3})"/><ellipse cx="${-r * 0.3}" cy="${-r * 0.35}" rx="${r * 0.35}" ry="${r * 0.22}" fill="${lighten(b.skin, 0.35)}"/>`
}
/** A pointing finger, for the hand that wants to reach something. */
export const fingerArt = (who: Who): string => {
  const b = BUILDS[who], r = b.hand, c = darken(b.skin, 0.04)
  return `<rect x="${-r * 0.34}" y="${-r * 2.1}" width="${r * 0.68}" height="${r * 1.9}" rx="${r * 0.34}" fill="${c}"/>`
}
/** Torso outlines as clip paths, so that the sashes follow the bodies. */
export const bodyDefs = (): string => WHO.map(w => `<clipPath id="zipla-pehlivan-${w}"><path d="${BUILDS[w].torso}"/></clipPath>`).join('')

// ------------------------------------------------------------------------------------------- what they carry

/** Dursun's lolly. Its stick is held at 0,0. `bitten`: a gull has been at it. */
export function lollyArt(bitten = false): string {
  // The bite is missing from the outline, so whatever is behind shows through.
  const ice = bitten ? 'M-22 -20V-56C-22 -76 -13 -82 -6 -81C-8 -72 2 -68 4 -60C12 -62 14 -52 22 -50V-20Q22 -14 16 -14H-16Q-22 -14 -22 -20Z' : 'M-22 -20V-56C-22 -88 22 -88 22 -56V-20Q22 -14 16 -14H-16Q-22 -14 -22 -20Z'
  const top = bitten ? 'M-22 -46C-12 -38 -6 -52 4 -44C12 -38 16 -46 22 -46V-50C14 -52 12 -62 4 -60C2 -68 -8 -72 -6 -81C-13 -82 -22 -76 -22 -56Z' : 'M-22 -46C-12 -38 -6 -52 4 -44C12 -38 16 -46 22 -46V-56C22 -88 -22 -88 -22 -56Z'
  return `<rect x="-5" y="-26" width="10" height="36" rx="5" fill="#F3D6A0"/>` + cut.path(ice, K.umbrella, { sh: 3 }) + `<path d="${top}" fill="#FFF1A8"/><path d="M-12 -52Q-12 -66 ${bitten ? '-10 -68' : '-2 -75'}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>`
}

/** The tiny pink umbrella, held at 0,0. */
export const umbrellaArt = (open = true): string =>
  `<path d="M0 6V-58" stroke="${darken(K.wood, 0.25)}" stroke-width="5" stroke-linecap="round"/><path d="M0 4q0 11 9 9" fill="none" stroke="${darken(K.wood, 0.25)}" stroke-width="5" stroke-linecap="round"/>` +
  (open
    ? cut.path('M-46 -50C-44 -84 -18 -96 0 -96C18 -96 44 -84 46 -50Q34 -60 23 -50Q11 -60 0 -50Q-11 -60 -23 -50Q-34 -60 -46 -50Z', K.umbrella, { sh: 4 }) +
      `<path d="M-23 -50C-20 -78 -8 -92 0 -96C8 -92 20 -78 23 -50Q11 -60 0 -50Q-11 -60 -23 -50Z" fill="${lighten(K.umbrella, 0.4)}"/><circle cx="0" cy="-97" r="5" fill="${K.bulb}"/>`
    : cut.path('M-9 -38L0 -96L9 -38Q0 -32 -9 -38Z', K.umbrella, { sh: 2 }))

// ------------------------------------------------------------------------------------------- buckets

const W = 65, B = 53, H = 80
export const bucketBack = (): string => `<ellipse cx="0" cy="0" rx="${W}" ry="13" fill="#4A2A3C"/><ellipse cx="0" cy="3" rx="${W - 8}" ry="9" fill="#35202E"/>`
export function bucketFront(who: Who): string {
  const c = BUILDS[who].sash, body = `M${-W} 0Q0 24 ${W} 0L${B} ${H - 6}Q0 ${H + 14} ${-B} ${H - 6}Z`
  let stripes = ''
  for (const t of [-0.78, -0.26, 0.26, 0.78]) {
    const a = t - 0.13, b = t + 0.13
    stripes += `<path d="M${a * W} ${12 * (1 - a * a)}L${b * W} ${12 * (1 - b * b)}L${b * B} ${H - 6 + 10 * (1 - b * b)}L${a * B} ${H - 6 + 10 * (1 - a * a)}Z" fill="${c}"/>`
  }
  return cut.path(body, K.cream, { sh: 5 }) + stripes +
    `<path d="M${W - 14} 8L${B - 11} ${H - 2}Q${B - 4} ${H - 4} ${B} ${H - 6}L${W} 0Z" fill="${C.ink}" opacity=".1"/>` +
    `<path d="M${-W} 0Q0 24 ${W} 0" fill="none" stroke="${darken(c, 0.12)}" stroke-width="11" stroke-linecap="round"/><path d="M${-W + 4} 0Q-34 11 0 12" fill="none" stroke="${lighten(c, 0.35)}" stroke-width="4" stroke-linecap="round"/>`
}
/** Below the rim only the inside of the bucket is visible; above it everything is. */
export const bucketDefs = (): string => `<clipPath id="zipla-pehlivan-in"><path d="M-900 -4000H900V-2H${W}Q0 24 ${-W} -2H-900Z"/><path d="M${-W} -4Q0 20 ${W} -4L${B} ${H - 6}Q0 ${H + 14} ${-B} ${H - 6}Z"/></clipPath>`
/** The coil below a bucket, squeezed to `h`. */
export function springPath(h: number): string {
  const n = 5
  let d = `M-15 0`
  for (let i = 1; i <= n; i++) d += `L${i % 2 ? 17 : -17} ${((h * i) / n).toFixed(1)}`
  return d
}
