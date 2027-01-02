import { C, cut, darken, lighten } from '../../kit'
import { P, visage, type Look } from './palette'
import type { LimbSpec, Pose, PuppetSpec } from './puppet'

export type Who = 'kamil' | 'hacer' | 'ikizler' | 'tahsin' | 'belma' | 'orhan'
export const EVERYBODY: readonly Who[] = ['kamil', 'hacer', 'ikizler', 'tahsin', 'belma', 'orhan']

/** Everybody is about 400 units tall, stands on y = 0 and has the face in the part `face`. */
export interface Role {
  spec: PuppetSpec
  /** Knocks snap between `a` and `b`; a bar ends on the flourish. */
  a: Pose; b: Pose; flourish: Pose
  /** Right arm up, pointing at something above the door: with whatever is in that hand, or with a long finger. */
  point: Pose; finger?: boolean
  faceSize: number
  skin: string
  /** What flies about on a flourish. */
  spark: { shape: 'bubble' | 'paper' | 'star' | 'drop'; colors: readonly string[] }
}

// ------------------------------------------------------------------ small parts

const joint = (name: string, art: string) => `<g data-j="${name}">${art}</g>`
const limb = (name: string) => `<g data-l="${name}"></g>`
const face = '<g data-part="face"></g>'
const put = (x: number, y: number, art: string, more = '') => `<g transform="translate(${x} ${y}) ${more}">${art}</g>`
const dot = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`
const line = (d: string, c: string, w: number) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const fill = (d: string, c: string) => `<path d="${d}" fill="${c}"/>`

const hand = (skin: string, side: 1 | -1) =>
  cut.circle(0, 0, 18, skin, { sh: 4 }) + `<ellipse cx="${-9 * side}" cy="-12" rx="7" ry="10" fill="${skin}" transform="rotate(${-30 * side} ${-9 * side} -12)"/>` + (side > 0 ? '<g data-part="finger"></g>' : '')
/** Stretched out of a hand, and longer than any real one. */
export const finger = (skin: string): string => cut.line([[2, -8], [-4, -66]], lighten(skin, 0.22), 19, { sh: 4 }) + line('M-12 2H6M-11 9H5', darken(skin, 0.22), 3.5)
const shoe = (c: string, side: 1 | -1) =>
  put(0, 0, cut.path('M-20 0V-20Q-18 -34 -2 -33Q12 -32 16 -22Q40 -20 44 -6V0Z', c, { sh: 4 }) + fill('M-20 -4H44V0Q44 5 38 5H-14Q-20 5 -20 0Z', darken(c, 0.35)), `scale(${side} 1)`)
const bareFoot = (skin: string, side: 1 | -1) =>
  put(0, 0, cut.path('M-18 -4Q-20 -30 0 -30Q12 -28 20 -18Q46 -20 48 -6Q48 4 36 4H-10Q-18 4 -18 -4Z', skin, { sh: 4 }) + line('M34 -14v5M42 -12v4', darken(skin, 0.3), 3), `scale(${side} 1)`)
/** Round head with ears, centred on 0,0. */
const head = (skin: string, r: number, wide = 1) =>
  cut.circle(-r * wide - 1, 6, 14, darken(skin, 0.1), { sh: 0 }) + cut.circle(r * wide + 1, 6, 14, darken(skin, 0.1), { sh: 0 }) + cut.ellipse(0, 0, r * wide, r, skin) +
  `<ellipse cx="${-r * 0.42}" cy="${-r * 0.48}" rx="${r * 0.32}" ry="${r * 0.18}" fill="${lighten(skin, 0.28)}" transform="rotate(-32 ${-r * 0.42} ${-r * 0.48})"/>`

const arms = (x: number, y: number, o: Partial<LimbSpec> & { color: string }): Record<string, LimbSpec> => ({
  armL: { from: ['body', -x, y], to: ['handL', 0, 0], w: 27, ...o, bend: o.bend ?? 34 },
  armR: { from: ['body', x, y], to: ['handR', 0, 0], w: 27, ...o, bend: -(o.bend ?? 34) },
})
const legs = (x: number, y: number, o: Partial<LimbSpec> & { color: string }): Record<string, LimbSpec> => ({
  legL: { from: ['body', -x, y], to: ['footL', 0, -18], w: 34, ...o, bend: o.bend ?? 8 },
  legR: { from: ['body', x, y], to: ['footR', 0, -18], w: 34, ...o, bend: -(o.bend ?? 8) },
})
/** The same pose in a mirror: joints ending in L and R change places. */
const mirror = (p: Pose): Pose => Object.fromEntries(Object.entries(p).map(([k, goal]) => [
  k.endsWith('L') ? k.slice(0, -1) + 'R' : k.endsWith('R') ? k.slice(0, -1) + 'L' : k,
  { ...goal, ...(goal.x != null && { x: -goal.x }), ...(goal.r != null && { r: -goal.r }) },
]))

// ------------------------------------------------------------------ Köpük Kâmil: straight out of the shower

export const foam = (blobs: readonly (readonly [x: number, y: number, r: number])[]): string =>
  `<g opacity=".16" transform="translate(2 5)">${blobs.map(([x, y, r]) => dot(x, y, r, C.ink)).join('')}</g>` +
  blobs.map(([x, y, r]) => dot(x, y, r, P.foam)).join('') + blobs.map(([x, y, r]) => dot(x - r * 0.2, y - r * 0.22, r * 0.62, P.foamLight)).join('')
/** Sits on a head of radius 58: its rim is y = 0. */
const showerCap = (): string => {
  const rim = Array.from({ length: 9 }, (_, i) => [-60 + i * 15, Math.cos((i - 4) * 0.5) * 6] as const)
  return cut.path('M-60 2C-68 -42 -40 -68 0 -68C40 -68 68 -42 60 2Z', C.pink) +
    [[-32, -24, 9], [4, -44, 9], [34, -20, 9], [-2, -14, 7], [-36, -50, 6], [32, -50, 6]].map(([x, y, r]) => dot(x, y, r, lighten(C.pink, 0.6))).join('') +
    rim.map(([x, y]) => dot(x, y, 11, C.rose)).join('') + rim.map(([x, y]) => dot(x - 1, y - 3, 6, lighten(C.rose, 0.28))).join('')
}
/** The towel that never slips: striped, wrapped round the lower half of the pear. */
const towel = (): string => {
  const top = (t: number) => `${-100 + 200 * t} ${14 + Math.sin(t * Math.PI) * 18}`, low = (t: number) => `${-106 + 212 * t} ${80 + Math.sin(t * Math.PI) * 15}`
  let stripes = ''
  for (let i = 1; i < 11; i += 2) stripes += fill(`M${top(i / 11)}L${top((i + 1) / 11)}L${low((i + 1) / 11)}L${low(i / 11)}Z`, C.teal)
  return cut.path('M-100 14Q0 50 100 14L106 80Q0 112 -106 80Z', C.snow) + stripes + line('M-99 17Q0 53 99 17', lighten(C.teal, 0.5), 9) +
    cut.path('M48 30Q74 18 88 24Q82 54 96 78Q76 92 58 80Q62 52 48 30Z', C.snow, { sh: 4 }) + line('M69 33Q70 56 78 80', C.teal, 10)
}
const brush = put(0, 0, cut.line([[0, 44], [0, -92]], '#b97a4a', 13, { sh: 4 }) + cut.rect(-17, -142, 34, 64, 15, P.brass, { sh: 4 }) +
  [0, 1, 2, 3].map(i => line(`M19 ${-132 + i * 15}h15`, P.tile, 8)).join(''), 'rotate(16)')
const kamilSway: Pose = { body: { x: -26, r: 9 }, head: { r: -14, x: -4 }, cap: { r: 8 }, handL: { x: -34, y: -92 }, handR: { x: 2, y: 26, r: 26 }, footR: { y: -12, r: -10 } }
const kamil: Role = {
  faceSize: 1.12, skin: P.pale, spark: { shape: 'bubble', colors: ['#fff', P.foam, '#bfe6ee'] },
  spec: {
    art: limb('legL') + limb('legR') + joint('footL', bareFoot(P.pale, -1)) + joint('footR', bareFoot(P.pale, 1)) +
      joint('body', cut.path('M0 -114C42 -114 56 -94 60 -62C66 -30 102 -8 100 34C98 74 60 86 0 86C-60 86 -98 74 -100 34C-102 -8 -66 -30 -60 -62C-56 -94 -42 -114 0 -114Z', P.pale) +
        fill('M-44 -76C-52 -40 -84 -18 -86 8C-62 2 -44 -28 -28 -82Z', lighten(P.pale, 0.34)) +
        line('M-8 -62q8 -10 13 0t-11 6M-24 -48q7 -9 12 0M12 -46q7 -9 12 0', '#8a5236', 3.5) + line('M-8 -8Q0 2 8 -8', darken(P.pale, 0.35), 5) + towel() +
        foam([[-60, -88, 16], [-76, -72, 12], [-46, -100, 12]]) +
        joint('head', put(0, -46, head(P.pale, 58) + put(0, 8, face)) + joint('cap', showerCap()) + '<g data-part="foam"></g>')) +
      limb('armL') + limb('armR') + joint('handL', hand(P.pale, -1)) + joint('handR', brush + hand(P.pale, 1)),
    joints: {
      body: { at: [0, -150] }, head: { at: [0, -106], in: 'body' }, cap: { at: [0, -72], in: 'head', soft: true },
      footL: { at: [-42, 0] }, footR: { at: [42, 0] }, handL: { at: [-116, -122] }, handR: { at: [118, -146] },
    },
    limbs: { ...legs(40, 70, { color: P.pale }), ...arms(52, -84, { color: P.pale }) },
  },
  a: kamilSway, b: { ...mirror(kamilSway), handR: { x: 30, y: -84, r: 8 }, handL: { x: -2, y: 26 } },
  flourish: { body: { y: -12, sy: 1.05 }, head: { y: -6 }, cap: { y: -14 }, handL: { x: -26, y: -190 }, handR: { x: 26, y: -160, r: -10 } },
  point: { body: { r: 4 }, handR: { x: -14, y: -176, r: -24 } },
}
/** Foam on Kâmil's face: more of it every time he is called to the hatch. */
export const kamilFoam = (much = 0): string => foam([[0, -36, 11], [11, -39, 8],
  ...([[-30, -22, 13], [-14, -14, 14], [4, -12, 15], [22, -14, 14], [36, -24, 12]] as const).slice(0, much > 0 ? 5 : 0),
  ...([[-52, -40, 16], [54, -44, 17], [-46, -14, 18], [46, -10, 18], [0, 4, 20]] as const).slice(0, much > 1 ? 5 : 0),
  ...([[-40, -108, 22], [0, -124, 26], [40, -106, 22], [-66, -74, 20], [68, -78, 20]] as const).slice(0, much > 2 ? 5 : 0)])

/** Kâmil's head alone, for the hatch and the menu: centred on 0,0, radius 58. */
export const kamilHead = (look: Look, much = 0, gaze: [number, number] = [0, 0]): string =>
  head(P.pale, 58) + put(0, 8, visage(look, 1.12, gaze)) + put(0, -26, showerCap()) + put(0, 46, kamilFoam(much))

// ------------------------------------------------------------------ Halterci Hacer Teyze: curlers and a barbell

export const barbell = (): string => {
  const plate = (x: number) => cut.rect(x - 15, -46, 30, 92, 12, '#4a4f6d') + `<rect x="${x - 9}" y="-38" width="8" height="60" rx="4" fill="#6d7399"/>`
  const small = (x: number) => cut.rect(x - 10, -31, 20, 62, 9, C.marigold, { sh: 4 })
  return cut.line([[-156, 0], [156, 0]], '#9aa3b8', 13, { sh: 5 }) + small(-104) + plate(-130) + small(104) + plate(130)
}
const curler = (x: number, y: number, r: number, c: string) =>
  put(x, y, cut.rect(-22, -13, 44, 26, 12, c, { sh: 4 }) + line('M-10 -12V12M0 -12V12M10 -12V12', darken(c, 0.2), 3.5), `rotate(${r})`)
const gym = C.rose, hair = '#8f7f9c'
const hacer: Role = {
  faceSize: 1.12, skin: P.tan, spark: { shape: 'star', colors: [C.marigold, '#fff', C.lemon] },
  spec: {
    art: limb('legL') + limb('legR') + joint('footL', shoe(C.snow, -1)) + joint('footR', shoe(C.snow, 1)) +
      joint('body', cut.path('M0 -128C62 -128 106 -86 108 -30C110 34 66 72 0 72C-66 72 -110 34 -108 -30C-106 -86 -62 -128 0 -128Z', gym) +
        fill('M-58 -98C-88 -76 -96 -40 -92 -10C-74 -14 -60 -56 -36 -106Z', lighten(gym, 0.2)) + line('M0 -122V66', C.snow, 7) + dot(0, -92, 8, C.marigold) +
        cut.path('M-44 -122Q0 -98 44 -122L36 -140H-36Z', C.snow, { sh: 3 }) + line('M-88 34Q0 78 88 34', darken(gym, 0.2), 12) +
        joint('head', put(0, -42, cut.ellipse(0, -14, 70, 60, hair) + head(P.tan, 56) + fill('M-56 -6C-58 -48 -30 -60 0 -60C30 -60 58 -48 56 -6C44 -34 24 -40 0 -40C-24 -40 -44 -34 -56 -6Z', hair) +
          dot(-57, 24, 6, P.brass) + dot(57, 24, 6, P.brass) + put(0, 8, face)) +
          joint('curls', curler(-58, 24, -62, C.mint) + curler(58, 24, 62, C.mint) + curler(-34, -4, -24, C.lemon) + curler(34, -4, 24, C.lemon) + curler(0, -14, 0, C.mint)))) +
      joint('bar', barbell()) + limb('armL') + limb('armR') + joint('handL', hand(P.tan, -1)) + joint('handR', hand(P.tan, 1)),
    joints: {
      body: { at: [0, -134] }, head: { at: [0, -124], in: 'body' }, curls: { at: [0, -84], in: 'head', soft: true },
      footL: { at: [-46, 0] }, footR: { at: [46, 0] }, bar: { at: [0, -108] }, handL: { at: [-66, -108] }, handR: { at: [66, -108] },
    },
    limbs: { ...legs(46, 46, { color: gym, w: 44 }), ...arms(84, -76, { color: P.tan, w: 30, sleeve: [gym, 0.62], stripe: C.snow, bend: 36 }) },
  },
  a: { body: { y: 10, sy: 0.95 }, head: { y: 8 }, footL: { x: -10 }, footR: { x: 10 } },
  b: { body: { y: -4 }, bar: { y: -304 }, handL: { y: -304, x: -22 }, handR: { y: -304, x: 22 }, footL: { x: -14 }, footR: { x: 14 } },
  flourish: { body: { y: -8, r: -6 }, head: { r: 10 }, bar: { x: 70, y: -296, r: 180 }, handL: { x: -44, y: -20 }, handR: { x: 4, y: -296 }, footL: { y: -30, x: -34, r: 24 } },
  point: { body: { r: 4 }, handR: { x: 30, y: -276 } }, finger: true,
}

// ------------------------------------------------------------------ Ciddi İkizler: two navy rectangles with one briefcase

const twin = (side: 'L' | 'R', tie: string) => {
  const suit = C.navy
  return joint(`body${side}`, cut.rect(-58, -190, 116, 206, 14, suit) + fill('M-44 -184H-12V-60L-44 -110Z', lighten(suit, 0.12)) +
    cut.path('M-26 -190H26L0 -128Z', C.snow, { sh: 0 }) + cut.path('M-9 -186H9L5 -172L12 -118L0 -104L-12 -118L-5 -172Z', tie, { sh: 3 }) + dot(0, -72, 5, P.brass) + dot(0, -44, 5, P.brass) +
    cut.circle(-52, -232, 12, darken(P.pale, 0.1), { sh: 0 }) + cut.circle(52, -232, 12, darken(P.pale, 0.1), { sh: 0 }) + cut.rect(-50, -286, 100, 96, 16, P.pale) +
    cut.path('M-54 -252V-290Q-54 -304 -40 -304H40Q54 -304 54 -290V-252H44V-272H-20L-44 -266V-252Z', '#2a2233', { sh: 3 }) + fill('M-46 -296H-14L-26 -276L-46 -272Z', '#4a3f58') + put(0, -226, face) +
    joint(`brow${side}`, `<rect x="-36" y="-6" width="28" height="11" rx="4" fill="#2a2233"/><rect x="8" y="-6" width="28" height="11" rx="4" fill="#2a2233"/>`))
}
const briefcase = cut.rect(-13, -2, 26, 20, 8, '#5b3a22', { sh: 0 }) + cut.rect(-36, 12, 72, 52, 9, '#8a5236', { sh: 5 }) + `<rect x="-36" y="30" width="72" height="7" fill="#5b3a22"/><rect x="-7" y="26" width="14" height="15" rx="4" fill="${P.brass}"/>`
const bunny = (side: 1 | -1) => put(0, 0, cut.path('M-20 2V-18Q-20 -32 -2 -32Q14 -32 22 -22Q46 -18 46 -4Q46 4 36 4H-12Q-20 4 -20 2Z', C.pink, { sh: 4 }) +
  cut.path('M22 -20Q14 -44 26 -46Q36 -42 30 -20ZM34 -18Q34 -40 46 -38Q52 -32 42 -14Z', C.pink, { sh: 0 }) + dot(32, -11, 3, C.ink) + dot(42, -10, 3, C.ink), `scale(${side} 1)`)
const twinKnees: Pose = { bodyL: { x: -20, y: 14, r: -4 }, bodyR: { x: -20, y: 14, r: -4 }, handL: { x: -20, y: 10 }, handR: { x: -20, y: 10 }, case: { x: -20, y: 8, r: 14 } }
const twinLimb = (from: string, x: number, to: string, bend: number): LimbSpec => ({ from: [from, x, -160], to: [to, 0, 0], w: 28, color: P.pale, bend, sleeve: [C.navy, 0.8] })
const trouser = (from: string, x: number, to: string): LimbSpec => ({ from: [from, x, 4], to: [to, 0, -20], w: 30, color: darken(C.navy, 0.35), bend: 14 })
const ikizler: Role = {
  faceSize: 0.95, skin: P.pale, spark: { shape: 'paper', colors: ['#fff', P.tile, C.lemon] },
  spec: {
    art: limb('legLL') + limb('legLR') + limb('legRL') + limb('legRR') + joint('footLL', bunny(-1)) + joint('footLR', bunny(1)) + joint('footRL', bunny(-1)) + joint('footRR', bunny(1)) +
      twin('L', C.tomato) + twin('R', C.marigold) + joint('case', briefcase) + limb('armL') + limb('inL') + limb('inR') + limb('armR') + joint('handL', hand(P.pale, -1)) + joint('handR', hand(P.pale, 1)),
    joints: {
      bodyL: { at: [-76, -88] }, bodyR: { at: [76, -88] }, browL: { at: [0, -250], in: 'bodyL' }, browR: { at: [0, -250], in: 'bodyR' },
      footLL: { at: [-104, 0] }, footLR: { at: [-48, 0] }, footRL: { at: [48, 0] }, footRR: { at: [104, 0] }, case: { at: [0, -128], soft: true }, handL: { at: [-152, -110] }, handR: { at: [152, -110] },
    },
    limbs: {
      legLL: trouser('bodyL', -26, 'footLL'), legLR: trouser('bodyL', 26, 'footLR'), legRL: trouser('bodyR', -26, 'footRL'), legRR: trouser('bodyR', 26, 'footRR'),
      armL: twinLimb('bodyL', -50, 'handL', 12), armR: twinLimb('bodyR', 50, 'handR', -12), inL: twinLimb('bodyL', 44, 'case', -4), inR: twinLimb('bodyR', -44, 'case', 4),
    },
  },
  a: twinKnees, b: mirror(twinKnees),
  flourish: { bodyL: { y: -6 }, bodyR: { y: -6 }, browL: { y: -76, r: -8 }, browR: { y: -76, r: 8 }, handL: { x: -26, y: -60 }, handR: { x: 26, y: -60 }, case: { y: -40, r: -10 } },
  point: { bodyR: { r: 3 }, browR: { y: -14 }, handR: { x: 2, y: -292 } }, finger: true,
}

// ------------------------------------------------------------------ Tavacı Tahsin Usta: the pan is a hat

/** A frying pan worn as a hat, egg on top. Its underside is y = 0. */
const pan = (egg = true): string =>
  cut.path('M66 -22L150 -40Q164 -42 166 -31Q167 -20 154 -18L68 -6Z', '#3d3a4f', { sh: 5 }) + dot(150, -29, 5, P.terracotta) +
  cut.path('M-84 -34H84Q82 2 56 2H-56Q-82 2 -84 -34Z', '#4c4963') + `<ellipse cx="0" cy="-35" rx="84" ry="13" fill="#2f2c40"/>` + line('M-66 -20Q-60 -10 -46 -8', '#7b78a0', 6) +
  (egg ? cut.path('M-50 -40C-54 -54 -30 -58 -16 -54C0 -64 30 -60 40 -50C60 -48 58 -32 38 -32C10 -28 -46 -28 -50 -40Z', C.snow, { sh: 3 }) + cut.ellipse(-2, -48, 19, 13, C.marigold, { sh: 0 }) + dot(-8, -52, 4, C.lemon) : '')
const spoon = cut.line([[0, 40], [0, -78]], '#c98d55', 12, { sh: 4 }) + cut.ellipse(0, -100, 20, 28, '#c98d55', { sh: 4 }) + `<ellipse cx="0" cy="-102" rx="12" ry="18" fill="#a86f3d"/>`
const moustache = cut.path('M0 0C-14 -14 -36 -12 -46 2C-52 10 -62 8 -62 0C-68 16 -52 26 -34 20C-18 18 -8 12 0 8C8 12 18 18 34 20C52 26 68 16 62 0C62 8 52 10 46 2C36 -12 14 -14 0 0Z', '#2a2233', { sh: 3 })
const tahsin: Role = {
  faceSize: 1.12, skin: P.brown, spark: { shape: 'paper', colors: [C.tomato, C.lemon, '#fff', C.grass] },
  spec: {
    art: limb('legL') + limb('legR') + joint('footL', shoe('#5b3a22', -1)) + joint('footR', shoe('#5b3a22', 1)) +
      joint('body', cut.path('M0 -128C56 -128 84 -112 92 -64C100 -20 98 32 88 56Q0 78 -88 56C-98 32 -100 -20 -92 -64C-84 -112 -56 -128 0 -128Z', C.snow) + fill('M-88 46Q0 72 88 46L84 62Q0 84 -84 62Z', '#4a5578') +
        cut.path('M-50 -92Q0 -76 50 -92L72 -30Q80 30 66 78Q0 94 -66 78Q-80 30 -72 -30Z', C.tomato, { sh: 4 }) + line('M-50 -92L-62 -124M50 -92L62 -124', C.tomato, 11) +
        [-38, -13, 13, 38].map(x => line(`M${x} -78V78`, lighten(C.tomato, 0.35), 5)).join('') + [-52, -24, 4, 32, 60].map(y => line(`M-64 ${y}Q0 ${y + 12} 64 ${y}`, lighten(C.tomato, 0.35), 5)).join('') +
        cut.rect(-34, 10, 68, 44, 12, C.snow, { sh: 4 }) + line('M-22 10V-8M-12 10V-14', C.grass, 8) +
        joint('head', put(0, -42, head(P.brown, 58) + put(0, 2, face) + put(0, 24, moustache)) + joint('pan', pan()))) +
      limb('armL') + limb('armR') + joint('handL', hand(P.brown, -1)) + joint('handR', spoon + hand(P.brown, 1)),
    joints: {
      body: { at: [0, -128] }, head: { at: [0, -122], in: 'body' }, pan: { at: [0, -84], in: 'head', soft: true },
      footL: { at: [-46, 0] }, footR: { at: [46, 0] }, handL: { at: [-120, -112] }, handR: { at: [122, -128] },
    },
    limbs: { ...legs(46, 50, { color: '#4a5578', w: 40 }), ...arms(78, -94, { color: P.brown, w: 28, sleeve: [C.snow, 0.5] }) },
  },
  a: { body: { x: -10, r: -6 }, head: { r: 8 }, handR: { x: 34, y: -52, r: 52 }, handL: { x: 28, y: 18 }, footL: { x: -8 } },
  b: { body: { x: 8, r: 5 }, head: { r: -4, y: 6 }, pan: { y: 4, sy: 0.92 }, handR: { x: -6, y: -196, r: -58 }, handL: { x: -20, y: -60 }, footR: { x: 8, y: -10, r: -8 } },
  flourish: { body: { y: -10 }, head: { y: -4 }, pan: { y: -58, sx: -1 }, handL: { x: -28, y: -150 }, handR: { x: 28, y: -140, r: 24 } },
  point: { body: { r: 4 }, handR: { x: -16, y: -196, r: -8 } },
}

// ------------------------------------------------------------------ Boyacı Belma: more paint on her than on the wall

/** Splashes of paint, spread over about 100 × 60 units. */
const splotches = (): string =>
  [['M-34 -10C-48 -26 -22 -38 -14 -26C2 -30 4 -12 -8 -8C-10 6 -26 4 -34 -10Z', C.sky], ['M20 14C10 2 28 -8 36 2C50 0 48 18 36 18C30 28 20 24 20 14Z', C.marigold], ['M34 -26C30 -36 44 -40 48 -32C56 -28 48 -18 42 -20C38 -18 34 -20 34 -26Z', C.lime]].map(([d, c]) => fill(d, c)).join('')
const denim = '#3f6fb5', ginger = '#c4552d'
const paintbrush = put(0, 0, cut.line([[0, 46], [0, -46]], C.marigold, 15, { sh: 4 }) + cut.rect(-26, -76, 52, 34, 6, '#aab3c5', { sh: 4 }) + cut.path('M-26 -76H26Q30 -112 22 -132Q14 -118 8 -138Q0 -122 -8 -136Q-14 -116 -24 -128Q-30 -110 -26 -76Z', C.rose, { sh: 4 }), 'rotate(8)')
const belma: Role = {
  faceSize: 1.12, skin: P.pale, spark: { shape: 'drop', colors: [C.rose, C.sky, C.marigold, C.lime] },
  spec: {
    art: limb('legL') + limb('legR') + joint('footL', shoe(C.marigold, -1)) + joint('footR', shoe(C.marigold, 1)) +
      joint('body', cut.path('M0 -118C44 -118 66 -104 72 -66L78 30Q0 52 -78 30L-72 -66C-66 -104 -44 -118 0 -118Z', C.snow) + [-92, -66, -40].map(y => line(`M-66 ${y}Q0 ${y + 12} 66 ${y}`, C.tomato, 9)).join('') +
        cut.path('M-42 -64Q0 -56 42 -64L48 -14Q74 -10 78 6L80 44Q0 64 -80 44L-78 6Q-74 -10 -48 -14Z', denim, { sh: 4 }) + line('M-38 -58L-48 -108M38 -58L48 -108', denim, 14) + dot(-38, -52, 6, C.marigold) + dot(38, -52, 6, C.marigold) +
        cut.rect(-26, -40, 52, 36, 9, lighten(denim, 0.14), { sh: 3 }) + put(-34, 22, splotches(), 'scale(.8)') + put(44, 26, splotches(), 'scale(.6) rotate(120)') +
        joint('head', put(0, -44, cut.ellipse(0, -8, 66, 62, ginger) + head(P.pale, 56) + fill('M-57 0C-62 -44 -30 -62 0 -62C30 -62 62 -44 57 0C50 -22 34 -36 8 -38C-10 -26 -40 -24 -57 0Z', ginger) + put(26, 27, splotches(), 'scale(.55)') + put(0, 8, face)) +
          joint('bun', line('M-44 14L46 -40', C.marigold, 9) + fill('M42 -46L62 -58L56 -34Z', C.sky) + cut.circle(0, -14, 32, ginger) + line('M-16 -20Q0 -36 16 -18M-8 -8Q2 -18 12 -6', lighten(ginger, 0.25), 5)))) +
      limb('armL') + limb('armR') + joint('handL', hand(P.pale, -1)) + joint('handR', paintbrush + hand(P.pale, 1)),
    joints: {
      body: { at: [0, -128] }, head: { at: [0, -114], in: 'body' }, bun: { at: [0, -106], in: 'head', soft: true },
      footL: { at: [-38, 0] }, footR: { at: [38, 0] }, handL: { at: [-108, -96] }, handR: { at: [112, -124] },
    },
    limbs: { ...legs(38, 40, { color: denim, w: 42 }), ...arms(64, -88, { color: P.pale, w: 26, sleeve: [C.tomato, 0.42] }) },
  },
  a: { body: { x: 8, r: 8 }, head: { r: -10 }, handR: { x: 26, y: -168, r: 14 }, handL: { x: -8, y: 30 }, footL: { x: -14, y: -14, r: 14 } },
  b: { body: { x: -8, r: -8, y: 10 }, head: { r: 8 }, handR: { x: 34, y: 46, r: 96 }, handL: { x: -26, y: -120 }, footR: { x: 12 } },
  flourish: { body: { r: 14, x: 12 }, head: { r: -8 }, handR: { x: 66, y: -110, r: 62 }, handL: { x: -44, y: -90 }, footL: { x: -34, y: -40, r: 30 } },
  point: { body: { r: 4 }, handR: { x: -12, y: -192, r: -16 } },
}

// ------------------------------------------------------------------ Uzun Orhan: folds up like a carpenter's rule

/** His shoes have to stand out from the green mat as well as from the raspberry rug upstairs. */
const waistcoat = P.plum, ruler = '#F4C542', orhanShoe = P.teal
const orhan: Role = {
  faceSize: 1.02, skin: P.tan, spark: { shape: 'paper', colors: [ruler, '#fff', P.plum] },
  spec: {
    art: limb('legL') + limb('legR') + joint('footL', shoe(orhanShoe, -1)) + joint('footR', shoe(orhanShoe, 1)) +
      joint('body', cut.path('M-36 -92H36Q48 -92 50 -78L54 8Q0 22 -54 8L-50 -78Q-48 -92 -36 -92Z', waistcoat) + cut.path('M-20 -92H20L0 -44Z', C.snow, { sh: 0 }) + fill('M-46 -76L-28 -88L-18 -20L-48 -6Z', lighten(waistcoat, 0.16)) +
        dot(0, -28, 5, P.brass) + dot(0, -8, 5, P.brass) + cut.path('M0 -86L-20 -96V-76ZM0 -86L20 -96V-76Z', C.marigold, { sh: 3 }) +
        joint('head', put(0, -56, cut.circle(-43, 10, 13, darken(P.tan, 0.1), { sh: 0 }) + cut.circle(43, 10, 13, darken(P.tan, 0.1), { sh: 0 }) + cut.rect(-44, -64, 88, 124, 42, P.tan) + `<ellipse cx="-18" cy="-40" rx="16" ry="9" fill="${lighten(P.tan, 0.28)}" transform="rotate(-28 -18 -40)"/>` +
          put(0, 8, face) + cut.path('M-9 -2Q0 -10 9 -2L13 16Q0 26 -13 16Z', darken(P.tan, 0.14), { sh: 0 })) +
          joint('cap', cut.path('M-46 2Q-48 -30 0 -34Q48 -30 46 2Q60 4 66 12Q30 2 -46 6Z', P.teal, { sh: 4 }) + dot(0, -34, 7, P.teal)))) +
      limb('armL') + limb('armR') + joint('handL', hand(P.tan, -1)) + joint('handR', hand(P.tan, 1)),
    joints: {
      body: { at: [0, -196] }, head: { at: [0, -94], in: 'body' }, cap: { at: [0, -100], in: 'head', soft: true },
      footL: { at: [-52, 0] }, footR: { at: [52, 0] }, handL: { at: [-112, -190] }, handR: { at: [112, -190] },
    },
    limbs: {
      ...legs(28, 6, { color: ruler, w: 22, bend: 1, rule: { parts: 6, length: 66 } }),
      ...arms(46, -72, { color: ruler, w: 18, bend: 1, rule: { parts: 4, length: 42 } }),
    },
  },
  a: { body: { x: -30, y: 14, r: 8 }, head: { r: -10 }, footL: { y: -52, x: -26, r: -20 }, handL: { x: -14, y: 40 }, handR: { x: 26, y: -70 } },
  b: { body: { x: 30, y: 14, r: -8 }, head: { r: 10 }, footR: { y: -52, x: 26, r: 20 }, handR: { x: 14, y: 40 }, handL: { x: -26, y: -70 } },
  // The head hangs well out of the collar, or the arm in front would grow out of his cheek. He leans back as far, or it would bump into a neighbour.
  flourish: { body: { y: -40, r: 96, x: -38 }, head: { r: -70, x: 14, y: -30 }, handL: { x: 30, y: 110 }, handR: { x: 44, y: 70 } },
  point: { body: { r: 3 }, handR: { x: -16, y: -222 } }, finger: true,
}

export const ROLES: Record<Who, Role> = { kamil, hacer, ikizler, tahsin, belma, orhan }

// ------------------------------------------------------------------ the chick from the egg: it takes after a guest

const CHICK = '#FFD84A'
const chickFoot = (side: 1 | -1) => line(`M0 0L${10 * side} 0M0 0L${20 * side} -3M0 0V-8`, C.marigold, 7)
/** About 130 tall, feet on y = 0. Whoever it takes after lends it a hat, a tool or a pair of legs. */
export function chick(who: Who): PuppetSpec {
  const small: Record<Who, string> = {
    kamil: put(0, -86, showerCap(), 'scale(.62)') + put(26, -70, foam([[0, 0, 7], [9, -5, 5]])),
    hacer: '',
    ikizler: put(0, -72, '<rect x="-29" y="-8" width="22" height="9" rx="3" fill="#2a2233"/><rect x="7" y="-8" width="22" height="9" rx="3" fill="#2a2233"/>') + cut.path('M-7 -30H7L4 -20L9 6L0 14L-9 6L-4 -20Z', C.tomato, { sh: 2 }),
    tahsin: put(0, -88, pan(), 'scale(.62)'),
    belma: put(-14, -30, splotches(), 'scale(.72)') + put(20, -78, splotches(), 'scale(.5)'),
    orhan: put(0, -86, cut.path('M-46 2Q-48 -30 0 -34Q48 -30 46 2Q60 4 66 12Q30 2 -46 6Z', P.teal, { sh: 4 }) + dot(0, -34, 7, P.teal), 'scale(.6)'),
  }
  const long = who === 'orhan', up = who === 'hacer', y = long ? -92 : -16
  // Hacer's chick holds its barbell high: on a stretched wing the tip lies on the bar, and the bar on the tuft.
  const wing = (side: 1 | -1) => put(0, 0, cut.path(up ? 'M10 4C-10 6 -18 -14 -16 -34Q-15 -52 -6 -53Q2 -53 3 -44C6 -30 16 -18 10 4Z' : 'M0 -10C22 -14 36 4 30 22C14 24 0 14 0 -10Z', darken(CHICK, 0.1), { sh: 3 }), `scale(${side} 1)`)
  return {
    art: limb('legL') + limb('legR') + joint('footL', long ? put(0, 0, shoe(orhanShoe, -1), 'scale(.6)') : chickFoot(-1)) + joint('footR', long ? put(0, 0, shoe(orhanShoe, 1), 'scale(.6)') : chickFoot(1)) +
      joint('body', cut.path('M0 -96C34 -96 52 -70 52 -42C52 -8 30 6 0 6C-30 6 -52 -8 -52 -42C-52 -70 -34 -96 0 -96Z', CHICK) + `<ellipse cx="0" cy="-16" rx="30" ry="18" fill="${lighten(CHICK, 0.45)}"/>` +
        line('M-4 -94Q-8 -110 -18 -110M2 -95Q6 -112 16 -110', CHICK, 7) + put(0, -52, face) + cut.path('M-12 -46Q0 -54 12 -46L0 -32Z', C.marigold, { sh: 2 }) +
        (up ? joint('bar', put(0, 0, barbell(), 'scale(.46)')) : '') + joint('wingL', wing(-1)) + joint('wingR', wing(1)) + small[who]),
    joints: {
      body: { at: [0, y] }, wingL: { at: up ? [-43, -62] : [-46, -40], in: 'body' }, wingR: { at: up ? [43, -62] : [46, -40], in: 'body' }, footL: { at: [-18, 0] }, footR: { at: [18, 0] },
      ...(up && { bar: { at: [0, -112], in: 'body' } as const }),
    },
    limbs: long
      ? { legL: { from: ['body', -16, 0], to: ['footL', 0, -12], w: 12, color: ruler, bend: 1, rule: { parts: 4, length: 38 } }, legR: { from: ['body', 16, 0], to: ['footR', 0, -12], w: 12, color: ruler, bend: -1, rule: { parts: 4, length: 38 } } }
      : { legL: { from: ['body', -16, 0], to: ['footL', 0, -4], w: 7, color: C.marigold, bend: 0 }, legR: { from: ['body', 16, 0], to: ['footR', 0, -4], w: 7, color: C.marigold, bend: 0 } },
  }
}
const flap: Pose = { body: { x: -8, r: -10, y: -6 }, wingL: { r: 60 }, wingR: { r: -20 }, footL: { y: -14 } }
const flying: ChickPoses = { a: flap, b: mirror(flap), flourish: { body: { y: -16, sy: 1.08 }, wingL: { r: 95 }, wingR: { r: -95 } } }
/** The wings stretch as far as the bar goes up, so that they never let go of it. */
const press = (up: number): Pose => ({ bar: { y: -up }, wingL: { sy: 1 + up / 50 }, wingR: { sy: 1 + up / 50 } })
const heave: Pose = { ...press(4), body: { x: -8, r: -10, y: -6 }, footL: { y: -14 } }
const lifting: ChickPoses = { a: heave, b: mirror(heave), flourish: { ...press(26), body: { y: -16, sy: 1.08 } } }
interface ChickPoses { a: Pose; b: Pose; flourish: Pose }
export const chickPoses = (who: Who): ChickPoses => (who === 'hacer' ? lifting : flying)
