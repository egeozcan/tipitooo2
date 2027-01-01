import { C, darken, lighten } from '../../kit'
import type { FaceItem, Item } from './items'
import { P, type Paint } from './palette'

export type Who = 'pasa' | 'hanim' | 'dayi' | 'bebek' | 'riza'
export const STATUES: readonly Who[] = ['pasa', 'hanim', 'dayi', 'bebek']

/** One piece of a limb: from `a` to `b` along the two bones (0 = joint, 1 = elbow or knee, 2 = hand or foot). */
export interface Sleeve { a: number; b: number; w: number; c: string }
/** Everything that tells one figure from the next. Torso art hangs in body units, head art has the neck at 0,0. */
export interface Look {
  item: Item | null
  faceItem: FaceItem | null
  arm: Sleeve[]
  leg: Sleeve[]
  /** Ball joints. */
  joint: string
  torso: (p: Paint) => string
  /** Seen from behind; only the guard ever turns round. */
  back?: (p: Paint) => { torso: string; head: string; hat: string }
  head: (p: Paint) => string
  hat: (p: Paint) => string
  /** Swings from the neck, in front of the torso. */
  plait?: (p: Paint) => string
  /** Middle and size of the face, and where a moustache or dummy sits. */
  face: { x: number; y: number; size: number }
  mouth: number
  fist: (p: Paint) => string
  /** Toes point to +x, the sole is at y = 0. `standing` is the leg that never moves. */
  foot: (p: Paint, standing: boolean, bare?: boolean) => string
  /** The leg comes through a slit in the skirt, so it is in front of it. */
  legInFront?: boolean
  /** Rough outline of head and hat, for the dusty mark. */
  outline: string
}

const veins = (p: Paint, c: string, ...ds: string[]) => ds.map(d => p.line(d, c, 2.5)).join('')
const mirrored = (art: string) => `<g transform="scale(-1 1)">${art}</g>`
const fist = (skin: string, line: string) => (p: Paint) => p.cutOval(0, 0, 23, 22, skin) + p.line('M4 -9Q12 -9 15 -3M5 0Q13 0 15 6M4 9Q10 10 13 13', line, 3)

// Four kinds of marble, so that everybody is recognised from across the hall.
const WHITE = '#F7F5F0', BLUE = '#D3DCE8', DEEP = '#AAB8CB'
const ROSE = '#FAE7E1', ROSY = '#E9C5BF', ROSE_DEEP = '#CF9C9A'
const SAGE = '#E8EEE2', SAGE2 = '#C7D4C0', SAGE_DEEP = '#9DB09B'
const IVORY = '#FDF1D8', IVORY2 = '#EED9B2', IVORY_DEEP = '#D3B27E'

const pasa: Look = {
  item: 'sword', faceItem: 'moustache', joint: DEEP,
  arm: [{ a: 0, b: 2, w: 36, c: WHITE }, { a: 0, b: 1.35, w: 50, c: BLUE }, { a: 1.35, b: 1.42, w: 56, c: P.slate }],
  leg: [{ a: 0.9, b: 2, w: 34, c: WHITE }, { a: 0, b: 1.2, w: 64, c: BLUE }, { a: 1.2, b: 1.26, w: 46, c: P.slate }],
  torso: p => p.cut('M-72 -226L-102 -146Q-52 -122 0 -132Q52 -122 102 -146L72 -226Z', WHITE) + p.flat('M0 -226L-10 -132Q0 -132 10 -132Z', BLUE) + p.line('M-98 -154Q-52 -134 -12 -142M98 -154Q52 -134 12 -142', DEEP, 6) +
    p.cut('M-52 -340C-104 -334 -112 -262 -94 -208C-84 -184 84 -184 94 -208C112 -262 104 -334 52 -340Q0 -326 -52 -340Z', WHITE) + p.flat('M52 -340C104 -334 112 -262 94 -208C88 -194 40 -190 20 -190C74 -224 78 -292 52 -340Z', BLUE) +
    [-306, -280, -254].map(y => p.line(`M-34 ${y}Q0 ${y + 10} 34 ${y}`, P.slate, 6) + p.oval(0, y + 5, 6, 6, P.slate) + p.oval(-36, y, 5, 5, P.slate) + p.oval(36, y, 5, 5, P.slate)).join('') +
    p.cut('M-96 -222Q0 -198 96 -222L92 -190Q0 -168 -92 -190Z', DEEP) + p.line('M-88 -208Q0 -186 88 -208', lighten(DEEP, 0.35), 4) + veins(p, BLUE, 'M-78 -290Q-66 -276 -72 -258Q-60 -246 -64 -234'),
  head: p => p.cutOval(-54, -50, 13, 15, BLUE) + p.cutOval(54, -50, 13, 15, BLUE) + p.cutOval(0, -50, 55, 52, WHITE) + p.flat('M30 -94C64 -70 62 -10 14 0C40 -24 44 -62 30 -94Z', BLUE),
  hat: p => p.cut('M-46 -92C-106 -100 -104 -158 -56 -166C-28 -170 -8 -172 0 -192C8 -172 28 -170 56 -166C104 -158 106 -100 46 -92Z', WHITE) + p.flat('M46 -92C106 -100 104 -158 56 -166C40 -169 24 -170 12 -174C62 -150 66 -116 30 -92Z', BLUE) +
    p.line('M0 -186C-8 -160 -8 -120 -4 -100M-14 -170C-48 -156 -50 -118 -30 -100M14 -170C48 -156 50 -118 30 -100', DEEP, 4.5) + p.cut('M-60 -104Q0 -122 60 -104L56 -80Q0 -98 -56 -80Z', P.slate) +
    // the plume of a pasha, so that nobody takes him for a cook
    p.cut('M-3 -108C-30 -126 -34 -160 -16 -190C-12 -176 -6 -172 0 -198C6 -172 12 -176 16 -190C34 -160 30 -126 3 -108Z', P.red) + p.line('M0 -114V-178M-3 -120C-12 -134 -16 -152 -14 -168M3 -120C12 -134 16 -152 14 -168', '#FF9AA5', 4) +
    p.cutOval(0, -103, 13, 13, P.red) + p.oval(-4, -107, 4, 3, '#FF9AA5'),
  face: { x: 0, y: -54, size: 1.22 }, mouth: -32,
  fist: fist(WHITE, DEEP),
  foot: p => p.cut('M-22 0C-26 -20 -20 -34 -4 -34C12 -34 22 -22 36 -20C50 -18 54 -34 44 -40C64 -44 70 -14 52 0Z', P.slate) + p.line('M-14 -8H40', lighten(P.slate, 0.22), 4),
  outline: 'M-46 -92C-106 -100 -104 -158 -56 -166C-28 -170 -8 -172 0 -192C8 -172 28 -170 56 -166C104 -158 106 -100 46 -92C72 -60 62 0 0 4C-62 0 -72 -60 -46 -92Z',
}

const hanim: Look = {
  item: 'jug', faceItem: null, joint: ROSE_DEEP, legInFront: true,
  arm: [{ a: 0, b: 2, w: 28, c: ROSE }, { a: 0, b: 0.92, w: 46, c: ROSY }, { a: 0.92, b: 0.98, w: 52, c: ROSE_DEEP }],
  leg: [{ a: 0, b: 2, w: 34, c: ROSE }, { a: 0.5, b: 1.62, w: 44, c: ROSY }, { a: 1.62, b: 1.68, w: 48, c: ROSE_DEEP }],
  torso: p => p.cut('M-42 -236C-66 -200 -118 -100 -136 -34Q-104 -12 -68 -24Q-34 -6 0 -18Q34 -6 68 -24Q104 -12 136 -34C118 -100 66 -200 42 -236Z', ROSE) + p.flat('M42 -236C66 -200 118 -100 136 -34Q120 -22 100 -20C92 -100 62 -180 26 -236Z', ROSY) +
    p.flat('M-32 -204C-52 -150 -78 -80 -92 -20Q-78 -20 -68 -24Q-44 -10 -22 -13C-20 -80 -22 -150 -32 -204Z', ROSE_DEEP) + p.line('M8 -62Q62 -48 122 -72M4 -48Q62 -34 128 -56', ROSE_DEEP, 5) + [26, 58, 90].map((x, i) => p.oval(x, -84 - i * 4, 7, 7, P.red)).join('') +
    p.cut('M-58 -330C-84 -318 -80 -286 -58 -262C-48 -250 -46 -240 -46 -226H46C46 -240 48 -250 58 -262C80 -286 84 -318 58 -330Q0 -346 -58 -330Z', ROSE) + p.flat('M-58 -330C-84 -318 -80 -286 -58 -262C-48 -250 -46 -240 -46 -226H-14C-10 -262 -20 -308 -34 -336Z', ROSY) + p.flat('M58 -330C84 -318 80 -286 58 -262C48 -250 46 -240 46 -226H14C10 -262 20 -308 34 -336Z', ROSY) +
    p.line('M-30 -332Q0 -296 30 -332', ROSE_DEEP, 5) + [-20, 0, 20].map(x => p.oval(x, -314 + (20 - Math.abs(x)) * 0.5, 7, 7, ROSE_DEEP)).join('') + p.cut('M-52 -240H52L50 -218H-50Z', P.red),
  head: p => p.cut('M-62 -40C-74 -116 -34 -132 0 -132C34 -132 74 -116 62 -40C60 -14 46 4 30 6H-30C-46 4 -60 -14 -62 -40Z', ROSY) + p.cutOval(0, -50, 48, 49, ROSE) + p.flat('M-46 -62C-40 -92 -12 -98 4 -96C-4 -78 -24 -64 -46 -62ZM46 -62C44 -84 24 -98 4 -96C10 -78 28 -64 46 -62Z', ROSE_DEEP) +
    p.line('M-40 -58L-50 -64M-38 -52L-49 -54M40 -58L50 -64M38 -52L49 -54', C.ink, 4),
  hat: p => p.cut('M-60 -62C-66 -122 -30 -136 0 -136C30 -136 66 -122 60 -62C44 -92 20 -102 0 -102C-20 -102 -44 -92 -60 -62Z', ROSE) + [[-51, -84], [-34, -102], [-12, -112], [12, -112], [34, -102], [51, -84]].map(([x, y], i) => p.cutOval(x, y, 7, 7, i % 2 ? P.red : ROSE_DEEP)).join('') +
    `<g transform="translate(46 -112)">${[0, 72, 144, 216, 288].map(a => `<g transform="rotate(${a})">${p.oval(0, -14, 10, 12, P.red)}</g>`).join('')}${p.oval(0, 0, 8, 8, C.marigold)}</g>`,
  plait: p => p.cutLine('M0 0Q10 20 6 40', ROSE_DEEP, 26) + [36, 62, 88, 114, 140].map((y, i) => `<g transform="translate(${i % 2 ? 4 : -2} ${y}) rotate(${i % 2 ? 24 : -24})">${p.cutOval(0, 0, 21 - i, 17, i % 2 ? darken(ROSE_DEEP, 0.08) : ROSE_DEEP)}</g>`).join('') + p.cut('M0 152L-22 142V166ZM0 152L22 142V166Z', P.red) + p.cut('M-7 158Q0 154 7 158L13 184Q0 178 -13 184Z', ROSE_DEEP),
  face: { x: 0, y: -46, size: 1.12 }, mouth: -32,
  fist: fist(ROSE, ROSE_DEEP),
  foot: p => p.cut('M-18 0C-22 -20 -14 -30 -2 -30C14 -30 24 -20 40 -14C50 -10 48 0 40 0Z', P.red) + p.oval(24, -14, 6, 6, P.cream),
  outline: 'M-62 -40C-74 -116 -34 -136 0 -136C34 -136 74 -116 62 -40C60 -14 46 4 30 6H-30C-46 4 -60 -14 -62 -40Z',
}

const laurel = (p: Paint) => [[-54, -58, -62], [-56, -78, -34], [-46, -98, -8], [-28, -112, 24]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})">${p.cut('M0 14C-13 4 -12 -14 0 -24C12 -14 13 4 0 14Z', '#7FA776')}${p.line('M0 8V-14', '#5B8458', 3)}</g>`).join('')
const dayi: Look = {
  item: 'disc', faceItem: null, joint: SAGE_DEEP,
  arm: [{ a: 0, b: 2, w: 34, c: SAGE }, { a: 0.12, b: 0.78, w: 54, c: SAGE }, { a: 1.12, b: 1.4, w: 44, c: SAGE }, { a: 1.66, b: 1.78, w: 42, c: P.red }],
  leg: [{ a: 0, b: 2, w: 32, c: SAGE }, { a: 0.1, b: 0.7, w: 46, c: SAGE }, { a: 1.1, b: 1.45, w: 42, c: SAGE }],
  torso: p => p.cut('M-112 -308C-98 -338 -50 -342 0 -334C50 -342 98 -338 112 -308C100 -270 66 -224 50 -196H-50C-66 -224 -100 -270 -112 -308Z', SAGE) + p.flat('M112 -308C100 -270 66 -224 50 -196H16C54 -232 78 -290 78 -332C96 -330 108 -320 112 -308Z', SAGE2) +
    p.line('M-72 -290Q-40 -266 -4 -284Q40 -266 72 -290M0 -282V-240', SAGE_DEEP, 5) + p.oval(-42, -296, 6, 6, SAGE_DEEP) + p.oval(42, -296, 6, 6, SAGE_DEEP) + p.line('M-8 -308Q-14 -300 -6 -296Q4 -300 -2 -308M10 -304Q4 -296 12 -292Q20 -296 14 -304', P.slate, 3.5) + p.oval(0, -222, 6, 5, SAGE_DEEP) +
    p.cut('M-54 -210H54L66 -148Q36 -138 8 -148L0 -172L-8 -148Q-36 -138 -66 -148Z', P.red) + p.flat('M54 -210L66 -148Q52 -142 40 -143L32 -210Z', darken(P.red, 0.16)) + [[-38, -186], [-20, -164], [-46, -160], [20, -190], [32, -162], [0, -196]].map(([x, y]) => p.oval(x, y, 6, 6, P.cream)).join('') + p.line('M-54 -207H54', P.cream, 6),
  head: p => p.cutOval(-50, -64, 11, 14, SAGE2) + p.cutOval(50, -64, 11, 14, SAGE2) + p.cut('M-44 -106C-52 -76 -52 -56 -62 -28C-74 6 -48 30 0 30C48 30 74 6 62 -28C52 -56 52 -76 44 -106C24 -122 -24 -122 -44 -106Z', SAGE) + p.flat('M44 -106C52 -76 52 -56 62 -28C74 6 48 30 10 30C44 12 50 -8 40 -36C32 -64 34 -90 26 -114Z', SAGE2) +
    p.line('M0 8V22M-34 -2Q-30 12 -20 18M34 -2Q30 12 20 18', SAGE_DEEP, 5),
  hat: p => laurel(p) + mirrored(laurel(p)) + p.cutLine('M-6 -114Q-14 -136 4 -138M4 -114Q8 -130 20 -128', P.slate, 7),
  face: { x: 0, y: -52, size: 1.12 }, mouth: -36,
  fist: fist(SAGE, SAGE_DEEP),
  foot: (p, standing) => (standing ? p.cut('M-19 -64H19L18 -20H-18Z', P.cream) + p.line('M-17 -54H17M-17 -40H17', P.red, 6) : '') + p.cut('M-20 0C-24 -22 -14 -30 0 -30C18 -30 28 -20 44 -14C54 -9 52 0 44 0Z', SAGE) + p.line('M34 -10V-3M43 -8V-3', SAGE_DEEP, 3),
  outline: 'M-44 -106C-60 -120 -20 -134 0 -134C20 -134 60 -120 44 -106C52 -76 52 -56 62 -28C74 6 48 30 0 30C-48 30 -74 6 -62 -28C-52 -56 -52 -76 -44 -106Z',
}

const bebek: Look = {
  item: 'trumpet', faceItem: 'dummy', joint: IVORY_DEEP,
  arm: [{ a: 0, b: 1.9, w: 42, c: IVORY }, { a: 0.1, b: 0.72, w: 52, c: IVORY }, { a: 1.15, b: 1.7, w: 48, c: IVORY }],
  leg: [{ a: 0, b: 1.7, w: 48, c: IVORY }, { a: 0.1, b: 0.7, w: 62, c: IVORY }, { a: 1.1, b: 1.5, w: 54, c: IVORY }],
  torso: p => p.cutOval(0, -296, 74, 52, IVORY) + p.cutOval(0, -236, 92, 76, IVORY) + p.flat('M64 -290C104 -254 100 -190 46 -166C74 -206 82 -250 64 -290Z', IVORY2) + p.line('M-7 -254Q0 -246 7 -254', IVORY_DEEP, 5) +
    p.cut('M-92 -230Q0 -196 92 -230C100 -176 64 -134 0 -134C-64 -134 -100 -176 -92 -230Z', C.snow) + p.flat('M92 -230C100 -176 64 -134 0 -134C48 -150 76 -182 78 -224Z', '#DCE6EE') + p.line('M-44 -158Q-52 -178 -78 -186M44 -158Q52 -178 78 -186', '#C5D2DE', 5) +
    p.cutLine('M-26 -208C-34 -196 -22 -190 -12 -194L24 -204', P.gold, 7) + p.cutOval(28, -204, 9, 8, P.red),
  head: p => p.cut('M0 -132C-62 -134 -86 -88 -80 -44C-88 -34 -82 -18 -72 -16C-70 2 -52 8 -44 2C-34 14 -14 12 0 6C14 12 34 14 44 2C52 8 70 2 72 -16C82 -18 88 -34 80 -44C86 -88 62 -134 0 -132Z', '#BFE0E8') + p.cutOval(0, -52, 61, 56, IVORY) + p.flat('M36 -98C70 -72 66 -14 20 1C48 -26 50 -66 36 -98Z', IVORY2),
  hat: p => p.cut('M-72 -66C-70 -126 -36 -140 0 -140C36 -140 70 -126 72 -66C48 -92 24 -100 0 -100C-24 -100 -48 -92 -72 -66Z', '#DDF0F3') + p.line('M-58 -86C-36 -108 -18 -114 0 -114C18 -114 36 -108 58 -86', '#8FC3D0', 5) + p.cutLine('M-4 -92C-22 -100 -14 -78 -2 -84C12 -92 2 -106 -10 -104', P.slate, 7) +
    `<g transform="translate(0 6)">${p.cut('M0 0C-14 -20 -38 -18 -36 0C-38 18 -14 18 0 0ZM0 0C14 -20 38 -18 36 0C38 18 14 18 0 0Z', P.red)}${p.cutOval(0, 0, 9, 9, darken(P.red, 0.15))}</g>`,
  face: { x: 0, y: -54, size: 1.3 }, mouth: -34,
  fist: fist(IVORY, IVORY_DEEP),
  foot: p => p.cut('M-24 0C-30 -24 -16 -36 2 -36C22 -36 42 -28 46 -14C48 -4 44 0 36 0Z', IVORY) + [18, 28, 37].map((x, i) => p.oval(x, -30 + i * 6, 5.5, 5.5, IVORY2)).join(''),
  outline: 'M0 -140C-62 -140 -86 -88 -80 -44C-88 -34 -82 -18 -72 -16C-70 2 -34 14 0 6C34 14 70 2 72 -16C82 -18 88 -34 80 -44C86 -88 62 -140 0 -140Z',
}

const CLOTH = P.uniform, CLOTH2 = darken(P.uniform, 0.28), CLOTH3 = lighten(P.uniform, 0.2)
const riza: Look = {
  item: null, faceItem: null, joint: CLOTH2,
  arm: [{ a: 0, b: 2, w: 32, c: P.skin }, { a: 0, b: 1.72, w: 46, c: CLOTH }, { a: 1.6, b: 1.72, w: 48, c: P.gold }],
  leg: [{ a: 1.5, b: 2, w: 28, c: P.skin }, { a: 0, b: 1.68, w: 50, c: CLOTH2 }],
  torso: p => p.cut('M-44 -340C-74 -326 -84 -290 -104 -226C-120 -166 -64 -142 0 -142C64 -142 120 -166 104 -226C84 -290 74 -326 44 -340Q0 -326 -44 -340Z', CLOTH) + p.flat('M44 -340C74 -326 84 -290 104 -226C120 -166 64 -142 20 -142C80 -176 78 -270 44 -340Z', darken(CLOTH, 0.13)) + p.cut('M-24 -336L0 -304L24 -336L14 -344H-14Z', P.cream) + p.cut('M-7 -312H7L11 -262L0 -248L-11 -262Z', P.red) +
    p.cut('M-108 -204Q0 -170 108 -204L110 -182Q0 -148 -110 -182Z', CLOTH2) + p.cutLine('M70 -176V-156', '#B9C3CF', 5) + p.cutLine('M70 -156L62 -134M70 -156L78 -136', '#D9DEE5', 7) + p.cutOval(70, -158, 11, 11, '#B9C3CF') + p.oval(70, -158, 5, 5, CLOTH2) + p.oval(-54, -286, 12, 12, P.gold) + p.oval(-54, -286, 6, 6, darken(P.gold, 0.2)),
  back: p => ({
    torso: p.cut('M-44 -340C-74 -326 -84 -290 -104 -226C-120 -166 -64 -142 0 -142C64 -142 120 -166 104 -226C84 -290 74 -326 44 -340Q0 -326 -44 -340Z', CLOTH) + p.flat('M44 -340C74 -326 84 -290 104 -226C120 -166 64 -142 20 -142C80 -176 78 -270 44 -340Z', darken(CLOTH, 0.13)) + p.cut('M-108 -204Q0 -170 108 -204L110 -182Q0 -148 -110 -182Z', CLOTH2) + p.line('M0 -330V-206M0 -172V-146', darken(CLOTH, 0.2), 5),
    head: p.cutOval(-52, -48, 13, 15, P.skin) + p.cutOval(52, -48, 13, 15, P.skin) + p.cutOval(0, -48, 53, 50, P.skin) + p.flat('M-54 -62C-52 -20 -30 -12 0 -12C30 -12 52 -20 54 -62C40 -92 -40 -92 -54 -62Z', '#8D8078') + p.line('M-24 -4Q0 6 24 -4', darken(P.skin, 0.15), 5),
    hat: p.cut('M-58 -72C-78 -128 -52 -146 0 -146C52 -146 78 -128 58 -72Q0 -52 -58 -72Z', CLOTH) + p.cut('M-59 -84Q0 -64 59 -84L57 -66Q0 -46 -57 -66Z', CLOTH2),
  }),
  head: p => p.cutOval(-52, -48, 13, 15, P.skin) + p.cutOval(52, -48, 13, 15, P.skin) + p.cutOval(0, -48, 53, 50, P.skin) + p.flat('M-52 -62C-56 -46 -52 -36 -46 -32L-42 -66ZM52 -62C56 -46 52 -36 46 -32L42 -66Z', '#8D8078') + p.cutOval(0, -40, 15, 13, darken(P.skin, 0.1)) + p.oval(-4, -44, 5, 4, lighten(P.skin, 0.4)),
  hat: p => p.cut('M-52 -84C-82 -132 -54 -148 0 -148C54 -148 82 -132 52 -84Z', CLOTH) + p.flat('M52 -84C82 -132 54 -148 14 -148C54 -138 56 -108 34 -84Z', darken(CLOTH, 0.13)) + p.cut('M-55 -96Q0 -112 55 -96L56 -78Q0 -94 -56 -78Z', CLOTH2) + p.cut('M-58 -82Q0 -100 58 -82C54 -58 28 -64 0 -64C-28 -64 -54 -58 -58 -82Z', CLOTH2) + p.line('M-42 -76Q0 -88 42 -76', CLOTH3, 4) + p.cutOval(0, -118, 14, 14, P.gold) + p.oval(0, -118, 7, 7, darken(P.gold, 0.2)),
  face: { x: 0, y: -38, size: 1.12 }, mouth: -20,
  fist: fist(P.skin, darken(P.skin, 0.2)),
  // Without its slipper a sock comes to light, with a hole for the big toe.
  foot: (p, _standing, bare) => bare ? p.cut('M-20 0C-24 -20 -14 -30 0 -30C18 -30 28 -22 42 -16C54 -10 52 0 42 0Z', '#79C7D9') + p.line('M-10 -26L-14 -4M4 -28L2 -4', C.snow, 6) + p.cutOval(47, -9, 11, 10, P.skin) : p.cut('M-24 0C-28 -14 -20 -20 -6 -22C0 -38 38 -38 48 -18C54 -4 48 0 42 0Z', P.red) + p.flat('M-22 -4H46L44 0H-24Z', darken(P.red, 0.25)) + p.cutOval(26, -32, 11, 10, C.snow),
  outline: '',
}
export const CAST: Record<Who, Look> = { pasa, hanim, dayi, bebek, riza }
