import { C, cut, darken, heart, lighten, mix, roundPoly, smooth, type Pts } from '../../kit'
import { P } from './palette'

/*
 * Everybody shares one rig: the middle of the head is 0,0 with radius 66, shoulders at about y 100, hips at y 270, soles at y 392.
 * `hat` is whatever sits on top of the head (a bun, a helmet, a veil), so that hats can be mixed up.
 */
export type Who = 'nezaket' | 'alev' | 'necati' | 'karpuz' | 'gelin' | 'damat' | 'kamil'
export interface Look {
  skin: string
  /** Legs and body, front view. */
  body: string
  /** Hair behind and around the head, ears, the head itself. */
  skull: string
  /** Lies over the face: glasses, brows. */
  over: string
  /** `hatBack` hangs down behind the body. */
  hat: string; hatBack: string
  headScale: number
  shoulder: [number, number]
  arm: { width: number; upper: string; fore: string; mark?: string }
  /** Pitch of "aaa", squeaks and honks. */
  pitch: number
}

const flat = (d: string, fill: string, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`
const poly = (pts: Pts, fill: string, round = 14, sh = 6) => cut.poly(pts, fill, round, { sh })
const legs = (trousers: string, shoe: string, half: number, gap = 6) =>
  [-1, 1].map(s => poly([[s * gap, 250], [s * (half + 4), 250], [s * (half - 2), 372], [s * (gap + 6), 372]], trousers, 8, 4) +
    cut.path(`M${s * (gap + 2)} 392V376Q${s * (gap + 4)} 362 ${s * (half * 0.6)} 362Q${s * (half + 26)} 366 ${s * (half + 28)} 392Z`, shoe, { sh: 3 })).join('')
const neck = (skin: string, w = 22) => flat(`M${-w} 40H${w}V100H${-w}Z`, darken(skin, 0.14))
const ears = (skin: string, y = 2) => [-1, 1].map(s => cut.circle(s * 65, y, 13, skin, { sh: 4 }) + `<circle cx="${s * 65}" cy="${y}" r="6" fill="${darken(skin, 0.14)}"/>`).join('')
const head = (skin: string, rx = 66, ry = 66) => cut.ellipse(0, 0, rx, ry, skin) + `<ellipse cx="-16" cy="-36" rx="${rx * 0.5}" ry="${ry * 0.26}" fill="${lighten(skin, 0.28)}" opacity=".7"/>`

// ------------------------------------------------------------------ hats

const bun = cut.circle(0, -84, 31, '#7B4F43') + flat(`M-20 -96C-8 -112 18 -108 22 -88C10 -98 -6 -100 -20 -96Z`, '#96655A') +
  `<g transform="translate(2 -86) rotate(-32)">${cut.rect(-52, -7, 92, 14, 3, C.marigold, { sh: 4 })}${flat('M-52 -7L-70 0L-52 7Z', C.sand)}${flat('M-64 -2.500L-70 0L-64 2.500Z', C.ink)}<rect x="32" y="-7" width="16" height="14" rx="4" fill="${C.pink}"/></g>`
const up = (art: string, by: number) => `<g transform="translate(0 ${-by})">${art}</g>`
const helmet = up(cut.path('M-15 -112Q-15 -128 0 -128Q15 -128 15 -112V-98H-15Z', C.sky, { sh: 3 }) + flat('M-9 -114Q-8 -122 -1 -122V-104H-9Z', '#D9F4FF') +
  cut.path('M-68 -34C-72 -88 -36 -110 0 -110C36 -110 72 -88 68 -34Z', P.cherry) + flat('M-54 -50C-54 -80 -36 -94 -16 -99C-32 -84 -38 -66 -38 -46Z', lighten(P.cherry, 0.24)) +
  cut.path('M-9 -112Q0 -118 9 -112L12 -40H-12Z', P.lemon, { sh: 0 }) +
  cut.path('M-92 -30Q-88 -46 -64 -46H64Q88 -46 92 -30Q46 -20 0 -20Q-46 -20 -92 -30Z', darken(P.cherry, 0.14)) +
  cut.path('M0 -88C18 -76 25 -62 21 -50C18 -40 9 -36 0 -36C-9 -36 -18 -40 -21 -50C-25 -62 -14 -66 -8 -74C-4 -79 -3 -83 0 -88Z', P.lemon, { sh: 3 }) + flat('M1 -66C9 -58 11 -52 8 -47C5 -43 -5 -43 -8 -47C-11 -53 -3 -57 1 -66Z', P.orange), 9)
const headband = cut.path('M-20 -62C-30 -92 -12 -96 -8 -82C-8 -108 14 -108 10 -82C20 -96 34 -84 20 -60Z', '#33263A', { sh: 4 }) +
  cut.path('M-67 -18Q0 -46 67 -18L64 -44Q0 -72 -64 -44Z', C.tomato, { sh: 4 }) + flat('M-66 -27Q0 -55 66 -27L65 -35Q0 -63 -65 -35Z', C.snow)
const straw = cut.path('M-46 -40C-48 -86 -38 -106 0 -106C38 -106 48 -86 46 -40Z', '#F3CC74') + flat('M-32 -84C-26 -96 -12 -99 2 -99C-12 -90 -20 -78 -22 -62Z', '#FBE3A4') +
  flat('M-47 -62Q0 -50 47 -62V-42Q0 -32 -47 -42Z', C.grass) +
  cut.path('M-104 -36C-100 -54 -52 -50 0 -46C52 -50 100 -54 104 -36C78 -20 40 -24 0 -24C-40 -24 -78 -20 -104 -36Z', '#F3CC74') +
  flat('M-84 -38Q0 -28 84 -38Q0 -34 -84 -38Z', darken('#F3CC74', 0.18)) +
  `<g transform="translate(44 -62) rotate(18)">${cut.path('M0 0C4 -26 24 -34 42 -28C40 -10 24 4 0 0Z', C.lime, { sh: 3 })}<path d="M2 -1Q18 -12 34 -22" stroke="${C.grass}" stroke-width="4" fill="none" stroke-linecap="round"/></g>`
const petals = (x: number, y: number, r: number, c: string) =>
  `<g transform="translate(${x} ${y})">${[0, 72, 144, 216, 288].map(a => `<circle cx="0" cy="${-r * 0.62}" r="${r * 0.52}" fill="${c}" transform="rotate(${a})"/>`).join('')}<circle r="${r * 0.4}" fill="${C.marigold}"/></g>`
const crown = cut.path('M-62 -34Q0 -84 62 -34L56 -50Q0 -100 -56 -50Z', C.lime, { sh: 4 }) +
  petals(-46, -48, 17, C.pink) + petals(-17, -67, 19, C.snow) + petals(17, -67, 19, C.pink) + petals(46, -48, 17, C.snow)
const veil = cut.path('M0 -92C62 -92 92 -44 96 20C100 78 110 122 124 164Q92 154 78 172Q60 156 42 172Q20 156 0 172Q-20 156 -42 172Q-60 156 -78 172Q-92 154 -124 164C-110 122 -100 78 -96 20C-92 -44 -62 -92 0 -92Z', '#FDF1F4', { sh: 5 })
const quiff = cut.path('M-62 -22C-74 -56 -58 -84 -30 -86C-22 -112 28 -122 60 -98C84 -80 76 -48 60 -24C62 -46 50 -56 30 -54C0 -50 -36 -56 -62 -22Z', '#2D2438') + flat('M-28 -78C-6 -98 34 -100 56 -82C34 -86 0 -84 -28 -78Z', '#57486A')
const wafer = up(cut.path('M-60 -34Q-20 -146 -2 -152Q6 -154 12 -146Q32 -120 60 -34Q0 -14 -60 -34Z', P.waffle) +
  `<path d="M-44 -72L32 -30M-30 -104L56 -46M-14 -134L44 -86M44 -72L-32 -30M34 -104L-56 -46M22 -128L-40 -84" stroke="${darken(P.waffle, 0.22)}" stroke-width="4.500" stroke-linecap="round" fill="none"/>` +
  cut.path('M-66 -34Q-70 -50 -58 -50Q0 -32 58 -50Q70 -50 66 -34Q64 -24 54 -24Q0 -8 -54 -24Q-64 -24 -66 -34Z', P.cream, { sh: 4 }), 12)

// ------------------------------------------------------------------ people

const freckles = [[-38, 4], [-32, 11], [-44, 1], [38, 4], [32, 11], [44, 1]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.600" fill="${darken('#E9A97E', 0.3)}"/>`).join('')
export const melon = (): string => cut.ellipse(0, 0, 66, 52, '#2F8F55') +
  [-40, -14, 14, 40].map(x => `<path d="M${x} ${-Math.sqrt(1 - (x / 66) ** 2) * 50}Q${x * 1.5 + 7} -20 ${x * 1.4 - 5} 0T${x} ${Math.sqrt(1 - (x / 66) ** 2) * 50}" stroke="#1F6B40" stroke-width="9" fill="none" stroke-linecap="round"/>`).join('') +
  `<ellipse cx="-26" cy="-24" rx="18" ry="9" fill="#79C88F" transform="rotate(-28 -26 -24)"/>`
export const bowTie = (): string => cut.path('M0 -6C-14 -20 -34 -22 -38 -16Q-42 0 -38 16C-34 22 -14 20 0 6C14 20 34 22 38 16Q42 0 38 -16C34 -22 14 -20 0 -6Z', P.cherry, { sh: 3 }) + `<rect x="-9" y="-10" width="18" height="20" rx="6" fill="${darken(P.cherry, 0.18)}"/>`

const brows = (color: string, w: number, d: string) => `<path d="${d}" stroke="${color}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`

export const LOOKS: Record<Who, Look> = {
  nezaket: {
    skin: '#F8CFAB', headScale: 1, shoulder: [52, 100], pitch: 1.25, arm: { width: 29, upper: P.navy, fore: P.navy },
    body: legs('#E9B79C', '#2E2A44', 24) + neck('#F8CFAB', 18) + poly([[-52, 76], [52, 76], [90, 296], [-90, 296]], P.navy, 26) +
      flat('M-34 96L-50 280H-78L-44 88Z', lighten(P.navy, 0.14)) + cut.path('M0 84C-20 70 -44 74 -50 88C-44 112 -16 116 0 92C16 116 44 112 50 88C44 74 20 70 0 84Z', C.snow, { sh: 3 }) +
      cut.path('M0 118C-6 110 -20 112 -20 126C-20 140 -10 148 0 146C10 148 20 140 20 126C20 112 6 110 0 118Z', P.cherry, { sh: 3 }) + `<path d="M0 116Q2 104 10 102" stroke="${C.cocoa}" stroke-width="4.500" fill="none" stroke-linecap="round"/>` +
      [178, 214, 250].map(y => `<circle cx="0" cy="${y}" r="7" fill="${P.brass}"/>`).join(''),
    skull: cut.path('M-62 34C-88 10 -80 -76 0 -78C80 -76 88 10 62 34Z', '#7B4F43') + ears('#F8CFAB', 8) + head('#F8CFAB', 62, 65) +
      flat('M0 -58C-30 -64 -60 -46 -64 -8C-50 -24 -24 -30 0 -46C24 -30 50 -24 64 -8C60 -46 30 -64 0 -58Z', '#7B4F43') + flat('M-52 -34C-40 -50 -22 -56 -8 -54C-24 -46 -38 -38 -52 -34Z', '#96655A'),
    over: `<g data-loose="">${[-1, 1].map(s => `<circle cx="${s * 21}" cy="-14" r="22" fill="none" stroke="${P.cherry}" stroke-width="6"/>`).join('')}<path d="M-3 -18Q0 -24 3 -18M-43 -18L-60 -10M43 -18L60 -10" stroke="${P.cherry}" stroke-width="6" fill="none" stroke-linecap="round"/></g>`,
    hat: bun, hatBack: '',
  },
  alev: {
    skin: '#E9A97E', headScale: 1, shoulder: [60, 102], pitch: 1.4, arm: { width: 34, upper: P.orange, fore: P.orange, mark: P.lemon },
    body: legs(P.orange, '#2E2A44', 32) + neck('#E9A97E') + poly([[-66, 78], [66, 78], [72, 288], [-72, 288]], P.orange, 26) + flat('M-54 100L-58 268H-34L-36 92Z', lighten(P.orange, 0.2)) +
      flat('M-70 196H70V224H-71Z', P.lemon) + flat('M-70 206H70V214H-71Z', C.snow) + `<path d="M0 104V286" stroke="${darken(P.orange, 0.2)}" stroke-width="6"/>` +
      cut.path('M-34 80Q0 118 34 80L40 98Q0 142 -40 98Z', darken(P.orange, 0.22), { sh: 3 }) + `<g transform="translate(36 160)">${cut.path(heart(17), P.cherry, { sh: 3 })}</g>`,
    skull: cut.path('M-58 -28C-100 -20 -104 46 -82 80C-66 72 -54 40 -52 10ZM58 -28C100 -20 104 46 82 80C66 72 54 40 52 10Z', '#7A2E24') +
      [-1, 1].map(s => `<circle cx="${s * 80}" cy="62" r="9" fill="${P.lemon}"/>`).join('') + ears('#E9A97E') + head('#E9A97E') + flat('M-65 -14C-60 -58 -30 -64 0 -64C30 -64 60 -58 65 -14C50 -34 26 -38 0 -36C-26 -38 -50 -34 -65 -14Z', '#7A2E24') + freckles,
    over: '', hat: helmet, hatBack: '',
  },
  necati: {
    skin: '#D9986A', headScale: 0.76, shoulder: [104, 108], pitch: 0.7, arm: { width: 50, upper: '#D9986A', fore: '#D9986A', mark: P.cherry },
    body: legs(P.navy, C.snow, 40) + poly([[-32, 44], [32, 44], [58, 90], [-58, 90]], '#C78358', 14, 0) + cut.path('M-58 66C-116 64 -140 96 -134 140C-128 190 -96 236 -78 292H78C96 236 128 190 134 140C140 96 116 64 58 66Z', '#D9986A') +
      cut.path('M-62 62C-62 108 -40 132 0 132C40 132 62 108 62 62L88 66C88 118 108 146 112 150C108 200 88 240 80 296H-80C-88 240 -108 200 -112 150C-108 146 -88 118 -88 66Z', P.turquoise, { sh: 4 }) +
      flat('M-84 170C-70 160 -52 160 -40 168C-52 176 -74 180 -90 190Z', lighten(P.turquoise, 0.28)) + `<path d="M0 150V196M-34 214Q0 226 34 214M-30 246Q0 256 30 246" stroke="${darken(P.turquoise, 0.2)}" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    skull: ears('#D9986A') + head('#D9986A', 64, 68) + flat('M-60 22C-54 60 -26 68 0 68C26 68 54 60 60 22C42 32 30 26 0 26C-30 26 -42 32 -60 22Z', '#B98062', 'opacity=".55"') + flat('M-65 -14C-64 -56 -34 -68 0 -68C34 -68 64 -56 65 -14L54 -32C30 -42 -30 -42 -54 -32Z', '#33263A'),
    over: '', hat: headband, hatBack: '',
  },
  karpuz: {
    skin: '#F1BE97', headScale: 1, shoulder: [64, 106], pitch: 0.85, arm: { width: 32, upper: '#9CCB5A', fore: '#F1BE97' },
    body: legs('#8A6A4E', '#4A3A34', 34) + neck('#F1BE97') + cut.path('M-60 78Q0 66 60 78C92 110 112 196 98 292H-98C-112 196 -92 110 -60 78Z', '#9CCB5A') +
      `<path d="M-46 84L-56 290M0 80V290M46 84L56 290M-84 142Q0 130 84 142M-98 200Q0 188 98 200M-102 254Q0 244 102 254" stroke="${C.snow}" stroke-width="8" opacity=".6" fill="none"/>` +
      cut.path('M0 84L-32 74L-22 108ZM0 84L32 74L22 108Z', C.snow, { sh: 2 }) + [130, 176, 222].map(y => `<circle cx="0" cy="${y}" r="6" fill="${C.cocoa}"/>`).join(''),
    skull: cut.path('M-66 -30C-86 -14 -84 26 -62 40L-50 -10ZM66 -30C86 -14 84 26 62 40L50 -10Z', '#E8E4EC', { sh: 4 }) + ears('#F1BE97', 6) + head('#F1BE97', 68, 64),
    over: brows('#E8E4EC', 13, 'M-37 -42Q-22 -50 -9 -42M37 -42Q22 -50 9 -42'), hat: straw, hatBack: '',
  },
  gelin: {
    skin: '#FAD5BA', headScale: 1, shoulder: [50, 102], pitch: 1.5, arm: { width: 27, upper: '#FFF6F2', fore: '#FAD5BA' },
    body: legs('#FAD5BA', C.pink, 22) + neck('#FAD5BA', 17) + poly([[-46, 78], [46, 78], [44, 190], [-44, 190]], '#FFF6F2', 18) +
      cut.path('M-44 172C-80 200 -112 270 -120 352Q-100 366 -80 352Q-60 368 -40 352Q-20 368 0 352Q20 368 40 352Q60 368 80 352Q100 366 120 352C112 270 80 200 44 172Z', '#FFF6F2') +
      flat('M-40 190C-66 220 -84 270 -90 330Q-74 338 -62 328C-60 280 -50 230 -30 196Z', '#FFFFFF') + `<path d="M-100 300Q0 326 100 300M-84 256Q0 280 84 256" stroke="#F6C9D3" stroke-width="7" fill="none" stroke-linecap="round"/>` +
      flat('M-42 80Q-20 104 0 88Q20 104 42 80L30 74H-30Z', '#FAD5BA') + cut.path('M-46 168H46V188H-46Z', C.pink, { sh: 2 }) + petals(0, 178, 17, C.snow),
    skull: cut.path('M0 -76C48 -78 78 -44 76 4C76 40 88 70 78 92C54 104 40 84 44 54H-44C-40 84 -54 104 -78 92C-88 70 -76 40 -76 4C-78 -44 -48 -78 0 -76Z', '#5B3229') + head('#FAD5BA', 62, 64) +
      flat('M-62 -10C-64 -52 -30 -66 6 -62C40 -62 64 -44 62 -6C48 -26 30 -40 12 -46C-8 -30 -40 -28 -62 -10Z', '#5B3229') + [-1, 1].map(s => `<circle cx="${s * 62}" cy="28" r="6" fill="${P.lemon}"/>`).join(''),
    over: `<path d="M-46 -22L-37 -18M46 -22L37 -18M-42 -31L-34 -25M42 -31L34 -25" stroke="${C.ink}" stroke-width="4" stroke-linecap="round"/>`, hat: crown, hatBack: veil,
  },
  damat: {
    skin: '#E2AA82', headScale: 1, shoulder: [62, 102], pitch: 0.9, arm: { width: 32, upper: '#4B4474', fore: '#4B4474' },
    body: legs('#4B4474', '#2E2A44', 30) + neck('#E2AA82') + poly([[-64, 78], [64, 78], [70, 286], [-70, 286]], '#4B4474', 24) + flat('M-54 98L-58 266H-38L-36 100Z', '#655C93') +
      flat('M-34 78H34L0 222Z', C.snow) + [146, 176].map(y => `<circle cx="0" cy="${y}" r="5" fill="#4B4474"/>`).join('') + cut.path('M-36 76L0 224L-14 232L-60 132L-44 122L-58 108ZM36 76L0 224L14 232L60 132L44 122L58 108Z', '#353058', { sh: 3 }) + petals(42, 152, 15, P.cherry),
    skull: ears('#E2AA82') + head('#E2AA82', 63, 67) + flat('M-64 4C-68 -54 -34 -68 0 -68C34 -68 68 -54 64 4L54 -22C40 -40 -40 -40 -54 -22Z', '#2D2438'),
    over: brows('#2D2438', 6, 'M-34 -38Q-22 -45 -11 -39M34 -38Q22 -45 11 -39'), hat: quiff, hatBack: '',
  },
  kamil: {
    skin: '#EBB48C', headScale: 1, shoulder: [70, 108], pitch: 0.8, arm: { width: 38, upper: C.snow, fore: C.snow, mark: P.brass },
    body: legs(P.navy, '#7A3B2A', 40) + neck('#EBB48C', 26) + cut.path('M-66 80Q0 66 66 80C94 116 104 200 96 292H-96C-104 200 -94 116 -66 80Z', C.snow) +
      cut.path('M-64 80C-94 116 -106 200 -98 292H-26C-40 220 -40 140 -18 84ZM64 80C94 116 106 200 98 292H26C40 220 40 140 18 84Z', P.cherry, { sh: 3 }) +
      `<path d="M-26 92C-46 150 -46 216 -34 268M26 92C46 150 46 216 34 268" stroke="${P.lemon}" stroke-width="6" fill="none" stroke-linecap="round" stroke-dasharray="1 13"/>` +
      [-1, 1].map(s => `<path d="M${s * 72} 150C${s * 88} 150 ${s * 88} 176 ${s * 72} 176C${s * 60} 176 ${s * 60} 162 ${s * 70} 162" stroke="${P.lemon}" stroke-width="6" fill="none" stroke-linecap="round"/>`).join('') +
      cut.path('M-100 252Q0 270 100 252L98 288Q0 306 -98 288Z', P.turquoise, { sh: 3 }) + `<path d="M-60 262V292M-20 266V298M20 266V298M60 262V292" stroke="${lighten(P.turquoise, 0.35)}" stroke-width="7" stroke-linecap="round"/>`,
    skull: cut.path('M-66 -24C-80 -8 -78 26 -62 36L-52 -10ZM66 -24C80 -8 78 26 62 36L52 -10Z', '#3A2A3A', { sh: 0 }) + ears('#EBB48C', 6) + head('#EBB48C', 68, 66),
    over: brows('#3A2A3A', 11, 'M-38 -40Q-24 -50 -9 -41M38 -40Q24 -50 9 -41'), hat: wafer, hatBack: '',
  },
}

// ------------------------------------------------------------------ Kâmil's moustache

/** Half of the moustache, for the right side. It ends in a curl with more turns the higher the `level`. */
function moustacheHalf(level: number): string {
  const turns = 0.45 + level * 0.36, r0 = 10 + level * 1.7, end = { x: 74, y: 40 }, cx = end.x + r0 * 0.2, cy = end.y - r0, pts: [number, number][] = []
  for (let i = 0; i <= 22; i++) {
    const t = i / 22, a = Math.PI / 2 - t * turns * Math.PI * 2, r = r0 * (1 - 0.68 * t * Math.min(1, turns))
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r])
  }
  return cut.path('M0 22C16 16 34 24 46 34C56 42 66 45 78 40C74 52 56 58 38 52C22 48 8 40 0 38Z', '#3A2A3A', { sh: 4 }) + `<path d="${smooth(pts, false)}" stroke="#3A2A3A" stroke-width="8" fill="none" stroke-linecap="round"/>` +
    '<path d="M10 28C24 26 34 34 46 42" stroke="#6B5468" stroke-width="4.500" fill="none" stroke-linecap="round"/>'
}
/** `level` 0…5: one more turn after every round. Its two halves carry `data-wing`. */
export const moustache = (level: number): string => `<g transform="scale(-1.14 1.14)"><g data-wing="">${moustacheHalf(level)}</g></g><g transform="scale(1.14)"><g data-wing="">${moustacheHalf(level)}</g></g>`

// ------------------------------------------------------------------ hands

/** Hands are a little warmer than faces, so that they show on top of them. */
const handTone = (skin: string) => mix(skin, '#B4532F', 0.2)
/** A mitten that points to the right, 0,0 is the wrist's end. `data-finger` and `data-thumb` open by an angle. */
export const mitten = (skin: string, open = 0): string => {
  const c = handTone(skin), lobe = (x: number, y: number, w: number, h: number, fill: string) => `<rect x="${x}" y="${y + 5}" width="${w}" height="${h}" rx="${h / 2}" fill="${C.ink}" opacity=".16"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${fill}"/>`
  return `<circle cx="1" cy="5" r="22" fill="${C.ink}" opacity=".16"/><g data-thumb="" transform="translate(2 9) rotate(${open})">${lobe(0, -9, 38, 19, darken(c, 0.07))}</g><g data-finger="" transform="translate(2 -8) rotate(${-open})">${lobe(0, -12, 47, 25, c)}</g><circle r="21.500" fill="${c}"/><circle cx="-5" cy="-7" r="9" fill="${lighten(c, 0.3)}" opacity=".6"/>`
}
/** An open palm that faces us, fingers up: for "stop!" on a ribbon and for holding out. */
export const palm = (skin0: string, skin = handTone(skin0)): string => cut.path(roundPoly([[-24, 6], [24, 6], [27, 40], [16, 58], [-16, 58], [-27, 40]], 16), skin, { sh: 5 }) +
  [[-19, -6, -9], [-6.5, -15, -3], [6.5, -15, 3], [19, -6, 9]].map(([x, y, r]) => `<rect x="${x - 7}" y="${y}" width="14" height="42" rx="7" fill="${skin}" transform="rotate(${r} ${x} 30)"/>`).join('') +
  `<rect x="20" y="20" width="32" height="15" rx="7.500" fill="${darken(skin, 0.07)}" transform="rotate(-38 24 30)"/><ellipse cx="0" cy="34" rx="15" ry="12" fill="${lighten(skin, 0.25)}" opacity=".7"/>`
