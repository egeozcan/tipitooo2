import { C, cut, darken, face, lighten, type Mood } from '../../kit'
import { dot, fill, line, oval, put, type Body, type Pose } from './body'
import { P } from './palette'
import { MOUTH } from './things'
import type { Thing, Who } from './words'

/** Eight little people of the audience. Each has one rig: a round body on two feet, a big head, hands. */
const guest = (o: Pick<Body, 'h' | 'head' | 'face' | 'waist'> & { w?: number }, art: (mood: Mood, want: boolean) => string): Body =>
  ({ w: 180, alive: true, ...o, draw: (mood: Mood | null, pose: Pose) => art(mood ?? (pose === 'want' ? 'sad' : 'smile'), pose === 'want') })
const feet = (c: string, x = 34, rx = 26): string => cut.ellipse(-x, -6, rx, 13, c, { sh: 3 }) + cut.ellipse(x, -6, rx, 13, c, { sh: 3 })
/** Arms hang when somebody wants something and fly up when he has got it. */
const arms = (c: string, x: number, y: number, mood: Mood, w = 21): string => {
  const up = mood === 'joy' || mood === 'wow'
  return [-1, 1].map(s => cut.stroke(up ? `M${s * x} ${y}Q${s * (x + 46)} ${y + 2} ${s * (x + 52)} ${y - 40}` : `M${s * x} ${y}Q${s * (x + 22)} ${y + 18} ${s * (x + 8)} ${y + 46}`, c, w, { sh: 3 })).join('')
}

const maymun = guest({ h: 232, head: { x: 0, y: -222, w: 110 }, face: { x: 0, y: -146, s: 1.35 }, waist: { x: 0, y: -58, w: 118 } }, mood =>
  cut.stroke('M42 -28C92 -18 104 -60 84 -78C72 -86 62 -74 72 -66', '#7A4A2E', 13, { sh: 3 }) + feet('#7A4A2E') +
  cut.path('M-50 -8C-60 -60 -44 -96 0 -96C44 -96 60 -60 50 -8Q0 8 -50 -8Z', C.tomato) + line('M-53 -36Q0 -24 53 -36M-50 -60Q0 -48 50 -60', C.snow, 11) +
  arms('#9A6240', 46, -74, mood) +
  cut.circle(-76, -150, 27, '#9A6240') + cut.circle(76, -150, 27, '#9A6240') + dot(-76, -150, 15, '#F2C79B') + dot(76, -150, 15, '#F2C79B') +
  cut.path('M0 -222C50 -222 76 -192 76 -148C76 -108 46 -88 0 -88C-46 -88 -76 -108 -76 -148C-76 -192 -50 -222 0 -222Z', '#9A6240') +
  fill('M0 -178C14 -200 58 -196 60 -156C64 -116 34 -98 0 -98C-34 -98 -64 -116 -60 -156C-58 -196 -14 -200 0 -178Z', '#F2C79B') +
  cut.path('M-14 -214C-22 -240 2 -246 4 -232C12 -248 30 -236 18 -214Z', '#7A4A2E', { sh: 2 }) +
  put(0, -140, face(mood, 1.35, { gap: 21 })) + dot(-6, -134, 3, '#7A4A2E') + dot(6, -134, 3, '#7A4A2E'))

const kardan = guest({ h: 236, head: { x: 0, y: -192, w: 92 }, face: { x: 0, y: -146, s: 1.25 }, waist: { x: 0, y: -88, w: 112 } }, (mood, want) =>
  (want ? oval(0, -2, 96, 13, '#CFEBF7') : '') + cut.path('M-78 -42C-78 -84 -40 -102 0 -102C40 -102 78 -84 78 -42C78 -12 50 0 0 0C-50 0 -78 -12 -78 -42Z', C.snow) +
  fill('M38 -94C64 -84 78 -66 78 -42C78 -12 50 0 0 0C46 -14 62 -44 38 -94Z', '#D5E3F2') +
  // flip-flops: he was on his way to the beach
  put(-36, 2, cut.ellipse(0, 0, 30, 9, C.teal, { sh: 2 }) + line('M-14 -6L0 -14L14 -6', C.lemon, 6)) + put(36, 2, cut.ellipse(0, 0, 30, 9, C.teal, { sh: 2 }) + line('M-14 -6L0 -14L14 -6', C.lemon, 6)) +
  line(mood === 'joy' || mood === 'wow' ? 'M-64 -72L-98 -112M-90 -102L-106 -98M64 -72L98 -112M90 -102L106 -98' : 'M-70 -66L-98 -38M-90 -46L-104 -50M70 -66L98 -38M90 -46L104 -50', C.cocoa, 8) +
  dot(0, -70, 7, C.ink) + dot(0, -42, 7, C.ink) +
  cut.circle(0, -144, 58, C.snow) + fill('M28 -194C52 -182 58 -164 58 -144C58 -112 32 -86 0 -86C34 -100 46 -146 28 -194Z', '#D5E3F2') +
  (want ? fill('M-44 -106q-2 26 6 26t6 -22ZM26 -92q0 22 7 22t6 -26Z', '#CFEBF7') : '') +
  put(0, -146, face(mood, 1.25, { gap: 24 }).replace('<g class="mouth">', '<g class="mouth" transform="translate(0 7)">')) + cut.path('M-7 -148Q0 -156 7 -148L30 -140Q34 -134 26 -133L-2 -134Q-12 -140 -7 -148Z', '#FF8A26', { sh: 3 }) +
  // a bucket for a hat
  put(4, -192, cut.path('M-44 0L-34 -46Q0 -54 34 -46L44 0Q0 10 -44 0Z', C.ocean) + fill('M18 -50Q28 -49 34 -46L44 0Q36 3 26 4Z', darken(C.ocean, 0.22)) + line('M-42 0Q0 10 42 0', lighten(C.ocean, 0.3), 8) + line('M-40 -6Q-62 -34 -30 -44', '#C8D2E0', 5), 'rotate(8)'))

/** What he is missing something for: soup without salt, or a simit without tea. */
const SUPPER: Partial<Record<Thing, string>> = {
  tuz: line('M-12 -40q-9 -11 0 -21t0 -21M14 -42q-9 -11 0 -21', '#fff', 6, 'opacity=".8"') + cut.path('M-50 -24H50C48 8 26 20 0 20C-26 20 -48 8 -50 -24Z', C.ocean, { sh: 3 }) + oval(0, -24, 50, 12, lighten(C.ocean, 0.45)) + oval(0, -23, 41, 8, '#F2A03D') + line('M-36 -4Q0 12 36 -4', C.snow, 5),
  çay: cut.stroke('M-29 -18A29 29 0 1 1 -29 -17.9', '#C77A32', 21, { sh: 3 }) + line('M-32 -32A30 30 0 0 1 12 -47', '#E2A35C', 6) + [[-29, -8], [-20, 5], [-4, 11], [12, 9], [26, -2], [30, -20], [24, -36], [2, -45], [-27, -26]].map(([x, y]) => dot(x, y, 2.800, '#FFF0CF')).join(''),
}
const aşçı = (wish?: Thing): Body => guest({ h: 262, head: { x: -2, y: -250, w: 104 }, face: { x: 0, y: -136, s: 1.3 }, waist: { x: 0, y: -62, w: 130 } }, (mood, want) =>
  feet(C.ink) + cut.path('M-62 -8C-72 -60 -48 -98 0 -98C48 -98 72 -60 62 -8Q0 8 -62 -8Z', C.snow) + fill('M-46 -4C-50 -46 -40 -70 0 -70C40 -70 50 -46 46 -4Q0 6 -46 -4Z', C.teal) + line('M-34 -36H34', lighten(C.teal, 0.3), 6) +
  cut.path('M-60 -146C-84 -140 -80 -96 -56 -96ZM60 -146C84 -140 80 -96 56 -96Z', '#33233F', { sh: 3 }) +
  cut.ellipse(0, -138, 62, 54, '#C98A5E') + fill('M-54 -150C-46 -172 -26 -184 0 -184C-16 -172 -30 -158 -34 -140Z', '#DDA377') +
  put(0, -134, face(mood, 1.3, { gap: 23 })) + [[-36, -152], [-46, -146], [36, -152], [46, -146]].map(([x, y]) => dot(x, y, 0, C.ink)).join('') +
  // a hat that has sunk like a cake
  cut.path('M-52 -172C-84 -184 -88 -226 -54 -232C-46 -262 -4 -266 8 -246C38 -262 76 -240 64 -214C78 -196 68 -178 52 -172Q0 -158 -52 -172Z', C.snow) + fill('M8 -246C38 -262 76 -240 64 -214C78 -196 68 -178 52 -172Q40 -168 26 -167C50 -190 42 -226 8 -246Z', '#DDE2F0') + line('M-26 -182Q-34 -202 -26 -220M4 -180Q0 -206 8 -226', '#D0D6E8', 5) +
  cut.path('M-54 -182Q0 -164 54 -182V-162Q0 -146 -54 -162Z', C.snow, { sh: 2 }) +
  (want ? put(0, -38, SUPPER[wish!] ?? '') + cut.stroke('M-58 -72Q-76 -50 -46 -38M58 -72Q76 -50 46 -38', C.snow, 20, { sh: 3 }) : arms(C.snow, 54, -76, mood, 20)))

const fare = guest({ w: 170, h: 178, head: { x: 0, y: -152, w: 92 }, face: { x: 0, y: -96, s: 1.15 }, waist: { x: 0, y: -40, w: 92 } }, mood =>
  cut.stroke('M34 -18C70 -4 92 -26 84 -52', '#E59AAE', 9, { sh: 3 }) + feet('#E59AAE', 24, 20) +
  cut.path('M-40 -6C-48 -44 -32 -66 0 -66C32 -66 48 -44 40 -6Q0 6 -40 -6Z', C.marigold) + dot(0, -38, 5, C.snow) + dot(0, -20, 5, C.snow) + arms('#8E92AD', 36, -50, mood, 16) +
  cut.circle(-54, -138, 40, '#8E92AD') + cut.circle(54, -138, 40, '#8E92AD') + dot(-54, -136, 26, '#F3B3C4') + dot(54, -136, 26, '#F3B3C4') +
  // one ear has been darned
  put(68, -152, `<g transform="rotate(14)">${cut.rect(-15, -15, 30, 30, 6, C.teal, { sh: 2 })}${line('M-15 -6h-6M-15 6h-6M15 -6h6M15 6h6M-6 -15v-6M6 -15v-6M-6 15v6M6 15v6', C.snow, 3)}</g>`) +
  cut.path('M0 -152C34 -152 52 -126 50 -100C48 -74 26 -58 0 -58C-26 -58 -48 -74 -50 -100C-52 -126 -34 -152 0 -152Z', '#A9ADC6') +
  put(0, -98, face(mood, 1.15, { gap: 21 })) + line('M-34 -84L-62 -88M-34 -78L-60 -74M34 -84L62 -88M34 -78L60 -74', '#7D819D', 3.500) + cut.ellipse(0, -94, 9, 7, C.rose, { sh: 2 }))

const kaplumbağa = guest({ w: 190, h: 224, head: { x: 0, y: -212, w: 100 }, face: { x: 0, y: -146, s: 1.2 }, waist: { x: 0, y: -60, w: 132 } }, mood =>
  cut.ellipse(0, -56, 84, 62, '#5E7F3E') + [-1, 1].map(s => fill(`M${s * 52} -98L${s * 78} -76L${s * 82} -40L${s * 58} -50Z`, '#476430')).join('') + feet('#7FC06A', 40, 27) +
  cut.path('M-50 -8C-58 -58 -40 -96 0 -96C40 -96 58 -58 50 -8Q0 6 -50 -8Z', '#F3DFA2') + line('M-52 -44Q0 -34 52 -44M0 -94V-4', '#D9BE76', 5) + arms('#8FD07A', 52, -72, mood, 24) +
  cut.ellipse(0, -144, 58, 54, '#8FD07A') + put(0, -140, face(mood, 1.2, { gap: 24 })) +
  // built for speed: racing helmet and goggles
  cut.path('M-62 -152C-66 -196 -36 -214 0 -214C36 -214 66 -196 62 -152Q52 -166 0 -168Q-52 -166 -62 -152Z', C.tomato) + fill('M-11 -213Q0 -215 11 -213L13 -168H-13Z', C.snow) + line('M-50 -178C-46 -192 -38 -200 -28 -204', lighten(C.tomato, 0.45), 6) +
  cut.rect(-52, -192, 104, 24, 12, C.ink, { sh: 2 }) + cut.ellipse(-24, -180, 21, 16, '#BFE7F5', { sh: 0 }) + cut.ellipse(24, -180, 21, 16, '#BFE7F5', { sh: 0 }) + line('M-32 -186l8 -4M16 -186l8 -4', '#fff', 4))

const robot = guest({ h: 238, head: { x: 0, y: -206, w: 124 }, face: { x: 0, y: -146, s: 1.15 }, waist: { x: 0, y: -60, w: 116 } }, (mood, want) =>
  cut.stroke('M-28 -30V-10M28 -30V-10', P.chromeDark, 14, { sh: 0 }) + cut.rect(-58, -16, 50, 18, 9, C.ink, { sh: 3 }) + cut.rect(8, -16, 50, 18, 9, C.ink, { sh: 3 }) +
  [-1, 1].map(s => cut.stroke(mood === 'joy' || mood === 'wow' ? `M${s * 54} -72L${s * 84} -84L${s * 88} -118` : `M${s * 54} -72L${s * 76} -52L${s * 74} -24`, P.chromeDark, 12, { sh: 3 }) +
    cut.circle(s * (mood === 'joy' || mood === 'wow' ? 88 : 74), mood === 'joy' || mood === 'wow' ? -124 : -18, 13, C.tomato, { sh: 3 })).join('') +
  cut.rect(-54, -94, 108, 72, 16, '#8EC9D6') + fill('M30 -94H38Q54 -94 54 -78V-38Q54 -22 38 -22H30Z', darken('#8EC9D6', 0.18)) +
  // an empty battery case is hanging open
  cut.rect(-30, -78, 60, 38, 8, C.ink, { sh: 0 }) + (want ? line('M-22 -66h8M-18 -70v8M14 -66h8', P.chromeDark, 4) : [-18, 0, 18].map((x, i) => dot(x, -59, 6.5, [C.lime, C.lemon, C.tomato][i])).join('')) +
  line('M0 -206V-226', P.chromeDark, 7) + cut.circle(0, -232, 11, want ? '#8B93A8' : C.lemon, { sh: 2 }) + cut.rect(-82, -166, 18, 38, 8, C.tomato, { sh: 3 }) + cut.rect(64, -166, 18, 38, 8, C.tomato, { sh: 3 }) +
  cut.rect(-68, -208, 136, 110, 28, '#A9DCE6') + `<rect x="-54" y="-192" width="108" height="78" rx="20" fill="${want ? '#5C6A86' : '#F4FBFF'}"/>` +
  put(0, -150, want ? `<g opacity=".85">${face('sleepy', 1.15, { cheeks: false, ink: '#A9DCE6' })}</g>` : face(mood, 1.15)) + [-58, 58].map(x => dot(x, -200, 4, P.chromeDark)).join('') + line('M-52 -198H-20', '#fff', 5))

const kurbağa = guest({ w: 190, h: 214, head: { x: 0, y: -184, w: 90 }, face: { x: 0, y: -122, s: 1.3 }, waist: { x: 0, y: -46, w: 118 } }, mood =>
  cut.path('M-44 -50C-96 -66 -100 -8 -74 -2H-30ZM44 -50C96 -66 100 -8 74 -2H30Z', '#4F9E3E') + cut.ellipse(-56, -4, 36, 11, '#7CCB52', { sh: 3 }) + cut.ellipse(56, -4, 36, 11, '#7CCB52', { sh: 3 }) +
  cut.path('M-46 -14C-56 -56 -40 -88 0 -88C40 -88 56 -56 46 -14Q0 2 -46 -14Z', '#D7F09A') +
  // swimming trunks with spots
  cut.path('M-50 -36Q0 -24 50 -36L46 -4Q22 2 8 -8L0 -18L-8 -8Q-22 2 -46 -4Z', C.rose, { sh: 3 }) + [[-30, -20], [-14, -24], [16, -22], [32, -16]].map(([x, y]) => dot(x, y, 5, C.snow)).join('') +
  arms('#7CCB52', 44, -70, mood, 19) +
  cut.circle(-38, -176, 27, '#7CCB52') + cut.circle(38, -176, 27, '#7CCB52') + dot(-38, -178, 19, '#fff') + dot(38, -178, 19, '#fff') +
  cut.path('M0 -172C56 -172 86 -148 86 -120C86 -90 48 -76 0 -76C-48 -76 -86 -90 -86 -120C-86 -148 -56 -172 0 -172Z', '#7CCB52') + fill('M-72 -106C-50 -88 50 -88 72 -106C66 -84 36 -76 0 -76C-36 -76 -66 -84 -72 -106Z', '#5FB13E') +
  frogFace(mood))
/** Eyes on top of the head, the mouth far below and very wide. */
function frogFace(mood: Mood): string {
  const shut = mood === 'joy' || mood === 'sleepy' || mood === 'yum', lids = mood === 'joy' || mood === 'yum' ? -1 : 1
  const eyes = shut ? [-38, 38].map(x => line(`M${x - 11} ${-176}q11 ${lids * 13} 22 0`, C.ink, 6)).join('') : [-38, 38].map(x => dot(x, -177, mood === 'wow' ? 12 : 10, C.ink) + dot(x + 4, -181, 3.500, '#fff')).join('')
  const mouth = `<g transform="scale(1.7)">${MOUTH.exec(face(mood))?.[0] ?? ''}</g>`
  return `<g class="eyes blink">${eyes}</g>` + put(0, -132, mouth) + oval(-58, -122, 12, 8, C.pink, 'opacity=".7"') + oval(58, -122, 12, 8, C.pink, 'opacity=".7"') + dot(-7, -146, 3, '#4F9E3E') + dot(7, -146, 3, '#4F9E3E')
}

const ördek = guest({ w: 190, h: 222, head: { x: 0, y: -212, w: 84 }, face: { x: 0, y: -158, s: 1.2 }, waist: { x: 0, y: -60, w: 140 } }, (mood, want) =>
  cut.ellipse(-28, -6, 26, 11, '#F08A2C', { sh: 3 }) + cut.ellipse(28, -6, 26, 11, '#F08A2C', { sh: 3 }) +
  cut.path('M-64 -40C-70 -84 -36 -104 0 -104C36 -104 70 -84 64 -40C60 -14 34 -8 0 -8C-34 -8 -60 -14 -64 -40Z', '#FFD84A') +
  // never without a swimming ring
  cut.path('M-92 -58C-92 -86 -48 -92 0 -92C48 -92 92 -86 92 -58C92 -32 48 -24 0 -24C-48 -24 -92 -32 -92 -58Z', C.snow) + [[-70, 24], [-24, 8], [24, -8], [70, -24]].map(([x, r]) => fill('M-13 -32Q0 -36 13 -32L13 32Q0 36 -13 32Z', C.tomato, `transform="translate(${x} ${x % 70 ? -57 : -58}) rotate(${r}) scale(1 ${x % 70 ? 1 : 0.76})"`)).join('') +
  fill('M-52 -76C-30 -84 30 -84 52 -76C30 -68 -30 -68 -52 -76Z', '#F2C22E') +
  (want ? '' : line('M0 0', C.ink, 1)) + cut.path(mood === 'joy' || mood === 'wow' ? 'M-58 -84C-96 -96 -106 -124 -100 -138C-80 -134 -58 -116 -46 -98ZM58 -84C96 -96 106 -124 100 -138C80 -134 58 -116 46 -98Z' : 'M-62 -92C-90 -84 -102 -64 -98 -48C-80 -50 -60 -62 -50 -76ZM62 -92C90 -84 102 -64 98 -48C80 -50 60 -62 50 -76Z', '#F2C22E', { sh: 3 }) +
  cut.path('M-6 -208C-18 -234 2 -238 6 -226C16 -238 28 -224 12 -208Z', '#F2C22E', { sh: 2 }) + cut.circle(0, -156, 58, '#FFD84A') + fill('M-46 -172C-40 -194 -24 -208 -4 -210C-18 -196 -28 -184 -30 -166Z', lighten('#FFD84A', 0.45)) +
  put(0, -162, face(mood, 1.2, { gap: 25 }).replace(MOUTH, '')) + beak(mood))
function beak(mood: Mood): string {
  const open = mood === 'joy' || mood === 'happy' || mood === 'wow'
  return (open ? cut.path('M-22 -142Q0 -132 22 -142Q20 -112 0 -112Q-20 -112 -22 -142Z', '#C6551C', { sh: 2 }) + oval(0, -122, 9, 5, '#ff8fa3') : '') +
    cut.path(mood === 'sad' ? 'M-34 -136C-26 -154 -10 -160 0 -160C10 -160 26 -154 34 -136C22 -142 10 -142 0 -142C-10 -142 -22 -142 -34 -136Z' : 'M-34 -146C-22 -150 -12 -160 0 -160C12 -160 22 -150 34 -146C26 -134 12 -131 0 -131C-12 -131 -26 -134 -34 -146Z', '#F08A2C', { sh: 3 })
}

/** The cook holds his supper while he waits for `wish`. */
export const guestOf = (who: Who, wish?: Thing): Body => (who === 'aşçı' ? aşçı(wish) : GUESTS[who])
export const GUESTS: Record<Who, Body> = { maymun, kardan, aşçı: aşçı(), fare, kaplumbağa, robot, kurbağa, ördek }
