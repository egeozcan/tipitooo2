import { blob, C, cut, darken, face, lighten, mix, smooth, star, type Mood } from '../../kit'
import { dot, fill, line, oval, put, type Body } from './body'
import { P } from './palette'
import type { Thing } from './words'

/** The face a thing gets once a trick wakes it up. Dark things need white eyeballs to look out of. */
const wake = (mood: Mood | null, f: Body['face'], eyeballs = false): string => {
  if (!mood) return ''
  const balls = eyeballs ? [-22, 22].map(x => oval(x, -7, 17, 19, '#fff')).join('') : ''
  return put(f.x, f.y, `<g transform="scale(${f.s})">${balls}</g>${face(mood, f.s)}`)
}
const thing = (b: Omit<Body, 'draw'>, art: (mood: Mood | null) => string, eyeballs = false): Body =>
  ({ ...b, draw: mood => art(mood) + (b.alive ? '' : wake(mood, b.face, eyeballs)) })

/** Cuts the mouth out of a house face, for those with a trunk or a beak in its place. */
export const MOUTH = /<g class="mouth">.*?<\/g>/
/** What hangs from the fly loft. Small pictures leave it out. */
export const STRING = /<path class="string"[^>]*>/g

// ------------------------------------------------------------------ UZ

const muz = thing({ w: 250, h: 285, head: { x: 2, y: -278, w: 62 }, face: { x: -36, y: -206, s: 0.86 }, waist: { x: -32, y: -150, w: 96 } }, () =>
  // flap behind, flesh, peel, two flaps in front
  cut.path('M-10 -158C18 -176 60 -172 84 -128C96 -104 102 -74 96 -54C92 -42 80 -46 78 -58C72 -92 48 -116 4 -118Z', P.bananaDark) +
  fill('M2 -150C34 -160 62 -140 76 -104C58 -124 34 -130 4 -126Z', P.flesh) +
  cut.path('M-82 -140C-92 -206 -56 -266 -6 -284C14 -290 30 -278 24 -262C4 -226 0 -186 8 -132Z', P.flesh) +
  fill('M-4 -136C-14 -186 -8 -234 10 -276C20 -280 28 -272 24 -262C4 -226 0 -186 8 -132Z', darken(P.flesh, 0.08)) +
  line('M-54 -170C-54 -204 -42 -230 -26 -248M-30 -160C-30 -176 -28 -188 -25 -198', darken(P.flesh, 0.07), 5) +
  cut.path('M4 4C-52 -18 -92 -84 -84 -156L10 -150C6 -100 18 -50 46 -16C54 -4 30 12 4 4Z', P.banana) +
  fill('M-30 -152L10 -150C6 -100 18 -50 46 -16C50 -10 46 -4 40 0C2 -38 -22 -94 -30 -152Z', P.bananaDark) +
  fill('M4 4C-4 1 -12 -4 -20 -10L-4 -24C6 -20 20 -14 30 -26L46 -16C54 -4 30 12 4 4Z', '#6E4A2C') +
  cut.path('M-80 -166C-112 -182 -146 -152 -150 -96C-151 -72 -134 -70 -130 -86C-122 -116 -104 -126 -66 -112Z', P.banana) +
  fill('M-82 -160C-108 -170 -134 -146 -142 -104C-126 -130 -106 -136 -72 -128Z', P.flesh) +
  cut.path('M-62 -164C-40 -178 -6 -170 4 -148C8 -112 -10 -80 -24 -70C-34 -66 -38 -76 -36 -86C-38 -116 -50 -142 -62 -164Z', lighten(P.banana, 0.22)) +
  // its odd detail: a fruit sticker
  put(-44, -84, oval(0, 0, 17, 21, C.ocean, 'transform="rotate(-18)"') + `<g transform="rotate(-18)">${fill(star(10), C.snow)}</g>`))

const buz = thing({ w: 236, h: 222, head: { x: 0, y: -206, w: 200 }, face: { x: -18, y: -104, s: 1.3 }, waist: { x: 0, y: -50, w: 236 } }, mood =>
  oval(4, -2, 142, 17, '#fff', 'opacity=".4"') +
  cut.path('M-98 -2Q-114 -2 -114 -18V-150Q-114 -160 -106 -168L-66 -210Q-60 -216 -50 -216H100Q116 -216 116 -200V-62Q116 -54 110 -48L74 -8Q68 -2 58 -2Z', P.ice) +
  fill('M-110 -162L-66 -210Q-60 -216 -50 -216H100Q110 -216 114 -208L74 -166Q70 -162 62 -162Z', P.iceLight) +
  fill('M114 -208Q116 -204 116 -200V-62Q116 -54 110 -48L74 -8Q71 -5 68 -4V-156Q68 -161 74 -166Z', P.iceDark) +
  // its odd detail: a fish that did not see it coming
  (mood ? '' : put(-22, -84, `<g opacity=".92" transform="rotate(-8)">${fill('M34 0L66 -24Q60 0 66 24Z', C.coral)}${oval(0, 0, 44, 30, C.coral)}${fill('M-6 -28Q12 -48 26 -24Z', C.tomato)}${fill('M-4 6Q14 10 10 24Q-4 22 -4 6Z', C.tomato)}${dot(-20, -6, 11, '#fff')}${dot(-20, -6, 5.500, C.ink)}${oval(-38, 10, 5, 7, '#8c2f45')}</g>`) +
    dot(-80, -116, 7, '#fff', 'opacity=".8"') + dot(-68, -134, 4.500, '#fff', 'opacity=".8"')) +
  line('M-92 -132V-76M-92 -56V-46', '#fff', 9, 'opacity=".85"') + line('M30 -26L50 -26', '#fff', 8, 'opacity=".7"') +
  line('M-40 -190H10M28 -190H38', '#fff', 8, 'opacity=".9"') + line('M92 -150L84 -118L96 -96', P.iceLight, 5) +
  cut.path('M-58 -164H-22V-146Q-26 -134 -30 -146Q-34 -152 -38 -140V-128Q-45 -116 -51 -128V-148Q-56 -152 -58 -164Z', P.iceLight, { sh: 0 }))

const sparkle = (x: number, y: number, r: number, c = '#fff') => put(x, y, fill(star(r, 4, 0.32, 1), c))
const saltShaker = (holes = true): string =>
  cut.path('M-40 0Q-46 0 -45 -10L-32 -96H32L45 -10Q46 0 40 0Z', '#D5ECF4') + fill('M-39 -8L-31 -66Q0 -56 31 -66L39 -8Q38 -5 34 -5H-34Q-38 -5 -39 -8Z', '#fff') +
  line('M-28 -20L-20 -78', '#fff', 7, 'opacity=".9"') + cut.path('M-37 -92Q-40 -146 0 -146Q40 -146 37 -92Q0 -84 -37 -92Z', P.chrome, { sh: 3 }) + fill('M8 -145Q40 -140 37 -92Q28 -90 16 -89Q24 -122 8 -145Z', P.chromeDark) +
  line('M-37 -96Q0 -88 37 -96', P.chromeDark, 7) + (holes ? [[-16, -128], [4, -132], [-22, -112], [-2, -115], [18, -116]].map(([x, y]) => dot(x, y, 4.500, C.ink)).join('') : '')
const tuz = thing({ w: 284, h: 236, head: { x: -34, y: -150, w: 130 }, face: { x: -40, y: -66, s: 1.25 }, waist: { x: 0, y: -26, w: 280 } }, () =>
  put(54, -62, saltShaker(), 'rotate(22) scale(1.12)') +
  cut.path('M-142 0C-136 -36 -112 -40 -100 -72C-92 -104 -72 -106 -62 -132C-50 -152 -28 -150 -16 -132C-2 -116 14 -116 26 -90C40 -76 62 -84 78 -66C96 -50 104 -30 124 -24C136 -18 142 -8 142 0Z', P.salt) +
  fill('M-20 -2C22 -14 30 -46 26 -90C40 -76 62 -84 78 -66C96 -50 104 -30 124 -24C136 -18 142 -8 142 0L142 -1Z', P.saltDark) +
  fill('M-106 -52C-98 -66 -96 -94 -78 -104C-86 -76 -84 -62 -106 -52Z', P.saltDark) + line('M-118 -14Q-96 -18 -88 -26M-2 -20Q12 -26 16 -38', mix(P.saltDark, '#9fb0d0', 0.4), 5) +
  [[-120, 8, 7], [126, 10, 8], [-148, 4, 5], [150, 6, 5]].map(([x, y, r]) => dot(x, y - r, r, '#fff')).join('') +
  sparkle(-96, -34, 17, '#9CC3F2') + sparkle(-20, -122, 15, '#9CC3F2') + sparkle(66, -32, 18, '#8AB2E8') + sparkle(-52, -14, 11, '#9CC3F2') + sparkle(104, -12, 10, '#8AB2E8'))

// ------------------------------------------------------------------ İL

const wheel = (x: number, r: number): string => put(x, 0, `<g class="wheel">${cut.circle(0, 0, r, C.tomato, { sh: 4 })}${dot(0, 0, r * 0.62, darken(C.tomato, 0.14))}${line(`M0 ${-r * 0.5}V${r * 0.5}M${-r * 0.5} 0H${r * 0.5}`, lighten(C.tomato, 0.3), 5)}${dot(0, 0, r * 0.26, C.lemon)}</g>`)
const filBody = (): string =>
  // string with a ring to pull it
  line('M92 -36Q132 -4 136 -50', C.sand, 6) + `<circle cx="137" cy="-62" r="12" fill="none" stroke="${C.marigold}" stroke-width="8"/>` +
  line('M-116 -140Q-142 -132 -136 -98', P.elephantDark, 9) + fill('M-144 -104L-128 -104L-130 -80Q-138 -74 -144 -82Z', darken(P.elephantDark, 0.2)) +
  cut.path('M-118 -42V-120C-120 -176 -76 -200 -26 -198C36 -200 86 -176 86 -116V-42H44V-76Q-14 -64 -72 -76V-42Z', P.elephant) +
  fill('M-118 -42V-96Q-60 -62 86 -96V-42H44V-76Q-14 -64 -72 -76V-42Z', P.elephantDark) +
  // a saddle cloth, a little too small
  cut.path('M-82 -190Q-44 -202 -6 -198L0 -138Q-44 -122 -88 -138Z', C.marigold, { sh: 3 }) + line('M-84 -146Q-44 -132 -4 -146', C.tomato, 8) +
  [-104, -86, 56, 74].map(x => oval(x, -46, 8, 6, P.elephantLight)).join('') +
  put(0, -26, cut.rect(-124, -18, 222, 20, 10, '#C23A32', { sh: 4 }) + wheel(-80, 25) + wheel(58, 25))
/** Apart from the body, because a rider sits behind it. */
const filHead = (mood: Mood | null): string =>
  // big ears, and a head that looks at us
  cut.path('M18 -224C-24 -238 -46 -206 -38 -166C-30 -130 2 -126 20 -146Z', P.elephant) + fill('M8 -212C-16 -218 -30 -196 -24 -168C-18 -146 0 -142 10 -156Z', '#E9A9B6') +
  cut.path('M88 -224C126 -238 146 -208 140 -170C134 -136 106 -128 88 -146Z', P.elephant) + fill('M100 -212C120 -218 132 -196 126 -170C120 -150 106 -146 98 -158Z', '#E9A9B6') +
  cut.path('M54 -240C92 -240 108 -214 106 -178C104 -146 84 -130 54 -130C24 -130 4 -146 2 -178C0 -214 16 -240 54 -240Z', P.elephant) +
  fill('M30 -232C38 -238 62 -240 76 -233C66 -226 42 -226 30 -232Z', P.elephantLight) + line('M46 -240Q42 -252 32 -254M56 -241Q58 -254 68 -258', P.elephantDark, 5) +
  put(54, -174, face(mood ?? 'happy', 1.15, { gap: 26 }).replace(MOUTH, '')) +
  // the trunk hangs over the mouth and curls up again
  line('M57 -120C60 -102 68 -89 87 -89C108 -89 114 -106 108 -118', P.elephantDark, 25, 'opacity=".55"') + line('M54 -160C56 -126 56 -96 84 -94C104 -94 108 -110 102 -122', P.elephant, 25) + line('M46 -144H62M48 -128H63M54 -112L68 -118', P.elephantDark, 4) + dot(101, -126, 5, P.elephantDark)
const fil = thing({ w: 284, h: 246, alive: true, head: { x: 52, y: -238, w: 96 }, face: { x: 54, y: -176, s: 1.15 }, waist: { x: -4, y: -96, w: 232 } }, mood => filBody() + filHead(mood))

const zil = thing({ w: 264, h: 218, head: { x: 0, y: -206, w: 120 }, face: { x: -4, y: -122, s: 1.2 }, waist: { x: 0, y: -80, w: 226 } }, mood =>
  cut.stroke('M-96 -16H96', '#8C98AA', 24) + cut.rect(-134, -34, 62, 36, 15, C.tomato, { sh: 4 }) + cut.rect(72, -34, 62, 36, 15, C.tomato, { sh: 4 }) +
  line('M-122 -24V-8M-108 -24V-8M-94 -24V-8M94 -24V-8M108 -24V-8M122 -24V-8', darken(C.tomato, 0.25), 5) +
  cut.path('M-34 -4V-60H34V-4Q34 2 28 2H-28Q-34 2 -34 -4Z', C.ink, { sh: 3 }) + dot(-18, -16, 6, P.chromeDark) + dot(18, -16, 6, P.chromeDark) +
  // thumb lever
  cut.stroke('M76 -66Q116 -66 122 -96', P.chromeDark, 15, { sh: 4 }) + cut.circle(123, -106, 20, P.chrome, { sh: 4 }) + dot(117, -112, 7, '#fff') +
  cut.path('M-112 -66C-112 -150 -64 -194 0 -194C64 -194 112 -150 112 -66Z', P.chrome) + fill('M34 -189C84 -174 112 -130 112 -66H62C74 -116 66 -160 34 -189Z', P.chromeDark) +
  fill('M-90 -84C-86 -130 -64 -160 -34 -174C-54 -148 -62 -120 -62 -84Z', '#fff') + oval(-16, -178, 15, 6, '#fff') +
  cut.rect(-120, -78, 240, 22, 11, '#B9C6D8', { sh: 4 }) + line('M-106 -71H64', '#fff', 5) + cut.circle(0, -198, 13, '#8C98AA', { sh: 3 }) + line('M-6 -198H6', C.ink, 4) +
  (mood ? '' : put(8, -124, fill(star(28), P.gold) + fill(star(15), P.goldLight))))

const bolt = (s: number, c: string) => fill('M10 -44L-26 8H-4L-12 44L26 -10H4Z', c, `transform="scale(${s})"`)
const pil = thing({ w: 150, h: 276, head: { x: 0, y: -254, w: 128 }, face: { x: 0, y: -196, s: 1.15 }, waist: { x: 0, y: -84, w: 146 } }, mood =>
  cut.rect(-25, -276, 50, 40, 10, P.chromeDark, { sh: 4 }) + fill('M-25 -262V-266Q-25 -276 -15 -276H4V-240H-25Z', P.chrome) +
  cut.rect(-72, -250, 144, 252, 26, C.ink) + fill('M-72 -154V-224Q-72 -250 -46 -250H46Q72 -250 72 -224V-154Q0 -136 -72 -154Z', P.battery) +
  line('M-71 -154Q0 -136 71 -154', P.goldLight, 9) + fill('M40 -250H46Q72 -250 72 -224V-24Q72 2 46 2H40Z', C.ink, 'opacity=".22"') +
  fill('M-58 -222Q-58 -236 -44 -236H-38V-157L-58 -161Z', '#fff', 'opacity=".4"') + fill('M-58 -140L-38 -136V-14H-44Q-58 -14 -58 -28Z', '#fff', 'opacity=".16"') +
  (mood ? '' : line('M0 -216V-176M-20 -196H20', C.snow, 14)) + put(2, -74, bolt(1.05, P.goldLight)) + line('M-71 -14Q0 2 71 -14', P.chromeDark, 7))

// ------------------------------------------------------------------ AY

const ay = thing({ w: 218, h: 262, head: { x: -22, y: -240, w: 88 }, face: { x: -60, y: -122, s: 0.8 }, waist: { x: -40, y: -66, w: 130 } }, () =>
  `<path class="string" d="M6 -238V-1200M70 -182V-1200M88 -84V-1200" stroke="#F6E6C4" stroke-width="4"/>` + put(70, -182, cut.path(star(21), P.smoke, { sh: 3 })) + put(88, -84, cut.path(star(15), P.smoke, { sh: 3 })) +
  cut.path('M34 -246C-32 -262 -112 -214 -112 -130C-112 -42 -26 6 48 -22C66 -30 66 -44 48 -42C0 -40 -34 -76 -34 -128C-34 -176 -8 -212 42 -226C58 -232 54 -242 34 -246Z', P.moon) +
  fill('M48 -22C-26 6 -112 -42 -112 -130C-112 -150 -108 -166 -101 -181C-96 -96 -44 -34 48 -42C66 -44 66 -30 48 -22Z', P.moonDark) +
  dot(-58, -212, 10, P.moonDark) + dot(-34, -224, 5.500, P.moonDark) + dot(-26, -40, 7, lighten(P.moonDark, 0.15)) +
  cut.circle(6, -240, 9, P.chromeDark, { sh: 2 }))

const leg = (x: number, tilt: number, c: string, sock = false): string => put(x, -104, cut.path('M-15 -6Q0 -18 15 -6L11 84Q12 96 18 102Q18 107 12 107H-14Q-20 107 -18 99L-11 84Z', c, { sh: 4 }) +
  (sock ? fill('M-13 48L-11 84H11L13 48Z', C.snow) + line('M-12 57H12M-11 69H11', C.tomato, 6) : '') + fill('M-11 90H11Q12 96 18 102Q18 107 12 107H-14Q-20 107 -18 99Z', C.cocoa) + dot(0, 0, 6, P.foalLight), `rotate(${tilt})`)
const tayBody = (): string =>
  // tail of wool
  cut.path('M-92 -160C-126 -168 -138 -132 -130 -98C-128 -84 -140 -78 -132 -68C-108 -70 -102 -98 -102 -120C-100 -134 -92 -138 -86 -140Z', C.tomato) +
  leg(-52, 12, P.foalDark) + leg(44, -12, P.foalDark) +
  cut.path('M-98 -134C-98 -172 -60 -182 -18 -176C6 -174 22 -190 30 -214L88 -196C88 -160 74 -130 68 -112C54 -84 10 -86 -26 -88C-70 -88 -98 -100 -98 -134Z', P.foal) +
  fill('M-98 -134C-98 -100 -70 -88 -26 -88C10 -86 54 -84 68 -112C34 -104 -64 -98 -98 -134Z', P.foalDark) +
  leg(-76, 6, P.foal) + leg(20, -6, P.foal, true) + [[-44, -152, 9], [-22, -140, 7], [-62, -136, 6], [-36, -128, 5]].map(([x, y, r]) => dot(x, y, r, P.foalLight)).join('')
const tayHead = (mood: Mood | null): string =>
  // mane, ears, head
  cut.path('M52 -262C22 -268 8 -244 14 -222C2 -214 0 -194 12 -184C6 -170 14 -158 28 -160C38 -176 48 -196 56 -216Z', C.tomato) +
  cut.path('M44 -250Q34 -282 50 -290Q66 -280 64 -252ZM92 -252Q94 -284 110 -286Q120 -272 106 -246Z', P.foal, { sh: 3 }) +
  cut.path('M72 -262C104 -262 116 -238 112 -206C110 -190 116 -176 116 -162C116 -138 96 -130 76 -130C54 -130 36 -140 36 -162C36 -178 38 -190 34 -208C28 -238 42 -262 72 -262Z', P.foal) +
  cut.path('M76 -176C104 -178 118 -168 116 -152C114 -134 96 -128 76 -128C54 -128 36 -136 36 -154C36 -170 52 -176 76 -176Z', P.foalLight, { sh: 0 }) +
  oval(60, -160, 5, 6.500, C.cocoa) + oval(92, -160, 5, 6.500, C.cocoa) + cut.path('M60 -264C54 -244 66 -230 80 -222C78 -234 90 -238 88 -250C86 -264 72 -272 60 -264Z', C.tomato, { sh: 2 }) +
  put(74, -208, foalFace(mood))
const tay = thing({ w: 250, h: 272, alive: true, head: { x: 72, y: -256, w: 66 }, face: { x: 72, y: -206, s: 0.95 }, waist: { x: -12, y: -116, w: 200 } }, mood => tayBody() + tayHead(mood))
/** The house face with the mouth down on the muzzle. */
function foalFace(mood: Mood | null): string {
  return face(mood ?? 'smile', 0.95, { gap: 23 }).replace('<g class="mouth">', '<g class="mouth" transform="translate(2 52)">')
}

const çay = thing({ w: 226, h: 272, head: { x: 0, y: -226, w: 104 }, face: { x: 0, y: -78, s: 1.12 }, waist: { x: 0, y: -66, w: 126 } }, () =>
  cut.ellipse(0, -14, 112, 20, C.snow) + oval(0, -17, 92, 13, '#F4D9C8') + [-84, -52, 52, 84].map(x => oval(x, -14, 13, 5.500, C.tomato)).join('') +
  line('M-26 -238C-44 -254 -14 -266 -28 -288M22 -238C6 -254 36 -266 22 -292', '#fff', 11, 'class="steam" opacity=".75"') +
  // the glass: wide mouth, narrow waist, round belly
  cut.path('M-54 -224C-50 -186 -28 -172 -30 -146C-32 -120 -62 -104 -60 -66C-58 -40 -44 -22 -34 -20H34C44 -22 58 -40 60 -66C62 -104 32 -120 30 -146C28 -172 50 -186 54 -224Z', '#DDF1F4') +
  fill('M-46 -198C-38 -178 -24 -168 -26 -146C-28 -116 -54 -100 -53 -66C-52 -44 -40 -28 -32 -27H32C40 -28 52 -44 53 -66C54 -100 28 -116 26 -146C24 -168 38 -178 46 -198Q0 -188 -46 -198Z', P.tea) +
  fill('M10 -192Q34 -194 46 -198C38 -178 24 -168 26 -146C28 -116 54 -100 53 -66C52 -44 40 -28 32 -27H14C40 -60 16 -104 8 -134C2 -160 14 -172 10 -192Z', darken(P.tea, 0.2)) +
  oval(0, -198, 46, 7, P.teaLight) + line('M-38 -182C-30 -170 -18 -162 -20 -144M-42 -86C-46 -70 -44 -58 -38 -46', '#fff', 8, 'opacity=".75"') +
  `<ellipse cx="0" cy="-224" rx="54" ry="9" fill="none" stroke="#fff" stroke-width="6"/>` + line('M-52 -212Q0 -200 52 -212', P.gold, 5) +
  // two lumps of sugar and a spoon
  put(-78, -26, cut.rect(-16, -18, 30, 24, 6, '#fff', { sh: 3 }) + put(20, -2, `<rect x="-14" y="-14" width="27" height="22" rx="6" fill="#E4E9F3"/>`, 'rotate(14)')) +
  put(86, -30, cut.stroke('M-6 6L26 -64', P.chromeDark, 7, { sh: 2 }) + cut.ellipse(-9, 10, 17, 9, P.chrome, { sh: 2, attrs: 'transform="rotate(-20 -9 10)"' })))

export const coilArt = (gap: number, coils = 5): string => {
  let back = '', front = ''
  for (let i = 0; i < coils; i++) {
    const y = -24 - i * gap
    back = `<path d="M84 ${y - gap * 0.5}C96 ${y - gap * 0.9} -88 ${y - gap * 0.8} -84 ${y - gap}" fill="none" stroke="${P.coilDark}" stroke-width="23" stroke-linecap="round"/>` + back
    front += cut.stroke(`M-84 ${y}C-92 ${y + 30} 88 ${y + 22} 84 ${y - gap * 0.5}`, P.coil, 27, { sh: 4 }) + line(`M-62 ${y + 9}Q-30 ${y + 17} 6 ${y + 14}`, lighten(P.coil, 0.45), 6)
  }
  return back + front
}
const yay = thing({ w: 206, h: 252, head: { x: 0, y: -232, w: 190 }, face: { x: 0, y: -128, s: 1.3 }, waist: { x: 0, y: -70, w: 200 } }, () =>
  coilArt(40) + cut.stroke('M-84 -224C-86 -242 84 -246 84 -226C84 -206 -60 -208 -84 -224', P.coil, 27, { sh: 0 }) + line('M-58 -234Q0 -242 50 -234', lighten(P.coil, 0.45), 6), true)

// ------------------------------------------------------------------ AL

const bee = put(0, 0, oval(-9, -15, 10, 14, '#fff', 'transform="rotate(-20 -9 -15)"') + oval(9, -15, 10, 14, '#fff', 'transform="rotate(20 9 -15)"') + oval(0, 0, 22, 15, C.marigold) + line('M-5 -13V13M6 -13V13', C.ink, 6) + dot(-15, -3, 2.800, C.ink) + line('M22 0L28 1', C.ink, 4))
const bal = thing({ w: 204, h: 270, head: { x: 0, y: -206, w: 168 }, face: { x: 0, y: -94, s: 1.25 }, waist: { x: 0, y: -62, w: 204 } }, mood =>
  // dipper
  put(36, -196, cut.stroke('M0 0L34 -92', P.woodDark, 12, { sh: 3 }) + line('M2 -10L32 -88', P.woodLight, 4), '') +
  cut.path('M-96 -34V-144C-96 -170 -80 -176 -76 -192H76C80 -176 96 -170 96 -144V-34Q96 2 62 2H-62Q-96 2 -96 -34Z', '#FFE3A3') +
  fill('M-86 -38V-142C-86 -158 -74 -166 -70 -176H70C74 -166 86 -158 86 -142V-38Q86 -8 58 -8H-58Q-86 -8 -86 -38Z', P.honey) +
  fill('M34 -176H70C74 -166 86 -158 86 -142V-38Q86 -8 58 -8H28Q56 -40 52 -96Q50 -140 34 -176Z', P.honeyDark) +
  line('M-70 -136V-64M-70 -46V-40', '#fff', 9, 'opacity=".7"') +
  cut.rect(-86, -210, 172, 26, 13, '#FFEFC4', { sh: 4 }) +
  // running over, of course
  cut.path('M-72 -210C-70 -226 -30 -222 0 -224C36 -226 74 -222 76 -206C78 -186 68 -182 66 -170C66 -150 46 -150 46 -170C46 -184 34 -186 30 -176C28 -140 30 -128 18 -124C6 -126 6 -144 4 -168C2 -184 -12 -184 -14 -172C-14 -158 -32 -158 -32 -174C-34 -188 -76 -184 -72 -210Z', P.honeyLight, { sh: 4 }) +
  oval(-34, -210, 22, 5, '#fff', 'opacity=".65"') +
  (mood ? '' : cut.path(blob(50, 38, 9, 0.05, 2), P.paper, { sh: 3, attrs: 'transform="translate(-12 -72)"' }) + put(-12, -68, bee, 'scale(1.3)')))

const logs = (): string => [[-10, -84, 0], [0, -58, 0.06], [-6, -30, 0.02]].map(([x, y, d]) =>
  put(x, y, cut.rect(-140, -20, 268, 38, 19, darken(P.log, d), { sh: 4 }) + line('M-96 -8H-30M-6 2H60M76 -9H96', P.logDark, 4.500) + line('M-112 -14Q-20 -18 60 -14', lighten(P.log, 0.16), 4) + cut.ellipse(126, -1, 17, 20, P.logEnd, { sh: 0 }) +
    `<ellipse cx="126" cy="-1" rx="9" ry="11" fill="none" stroke="${P.woodDark}" stroke-width="4"/>`)).join('')
const wave = (y: number, c: string, n: number, phase: number): string => {
  const w = n * 28, edge = Array.from({ length: n * 2 + 1 }, (_, i) => [w - i * 28, y + (i % 2 === phase ? 11 : -11)] as const)
  return fill(smooth([[-w, 4], [0, 12], [w, 4], ...edge], true, 0.9), c)
}
export const raftArt = (flag: boolean): string =>
  wave(-26, darken(C.sky, 0.14), 5, 0) +
  (flag ? cut.stroke('M-78 -80V-206', P.logDark, 11, { sh: 3 }) + cut.path('M-72 -206Q-30 -214 -8 -186Q-36 -176 -72 -164Z', C.tomato, { sh: 3 }) + line('M-70 -196Q-40 -198 -24 -187', lighten(C.tomato, 0.35), 5) : '') +
  logs() + cut.stroke('M-84 -98L-80 -14M70 -98L74 -14', C.sand, 11, { sh: 3 }) +
  put(-4, 0, wave(-16, C.sky, 6, 1)) + put(4, 2, wave(-2, lighten(C.sky, 0.42), 5, 0))
const sal = thing({ w: 300, h: 212, head: { x: 20, y: -104, w: 180 }, face: { x: 6, y: -60, s: 1.15 }, waist: { x: 0, y: -46, w: 280 } }, () => raftArt(true))

const tassels = (at: readonly (readonly [number, number])[]): string => at.map(([x, y]) => line(`M${x} ${y}l${x > 0 ? 5 : -5} 34M${x - Math.sign(x) * 12} ${y + 14}l${x > 0 ? 3 : -3} 32`, P.goldLight, 8)).join('')
const ROSE = (x: number, y: number, s: number) => put(x, y, fill(blob(17, 17, 6, 0.14, 2), lighten(P.shawl, 0.62)) + dot(0, 0, 7.500, P.gold) + oval(-20, 12, 9, 5, C.lime, 'transform="rotate(35 -20 12)"') + oval(20, 10, 9, 5, C.lime, 'transform="rotate(-35 20 10)"'), `scale(${s})`)
/** Draped over a tailor's stand: two ends crossing under a brooch, a point at the back, fringe all round. */
const şal = thing({ w: 262, h: 274, head: { x: 0, y: -224, w: 110 }, face: { x: 0, y: -150, s: 1.2 }, waist: { x: 0, y: -90, w: 210 } }, mood =>
  cut.stroke('M0 -4V-70M-46 0Q0 -30 46 0', P.goldDark, 12, { sh: 3 }) + cut.stroke('M0 -230V-250', P.gold, 14, { sh: 0 }) + cut.circle(0, -258, 17, P.gold, { sh: 3 }) + dot(-5, -263, 5, P.goldLight) +
  cut.path('M-36 -232Q0 -214 36 -232L118 -110L0 -42L-118 -110Z', P.shawlDark) +
  // right end, then the left one over it
  tassels([[126, -116], [104, -84], [82, -62], [56, -50]]) +
  cut.path('M12 -226Q22 -244 42 -238C84 -222 120 -186 132 -124Q134 -112 122 -106L58 -42Q46 -36 42 -50C36 -90 24 -124 -14 -158Z', P.shawl) + line('M118 -124L54 -62', P.goldLight, 7) +
  tassels([[-126, -116], [-104, -84], [-82, -62], [-56, -50]]) +
  cut.path('M-12 -226Q-22 -244 -42 -238C-84 -222 -120 -186 -132 -124Q-134 -112 -122 -106L-58 -42Q-46 -36 -42 -50C-36 -90 -22 -124 22 -158Z', P.shawl) + line('M-118 -124L-54 -62', P.goldLight, 7) +
  fill('M-12 -226Q-22 -244 -42 -238C-64 -230 -84 -216 -100 -196C-72 -212 -34 -214 -2 -200Z', lighten(P.shawl, 0.22)) + line('M-34 -196C-52 -168 -66 -130 -72 -96M58 -210C74 -180 84 -150 86 -116', P.shawlDark, 5) +
  ROSE(-86, -150, 1.05) + ROSE(-54, -104, 0.85) + ROSE(88, -152, 1.05) + ROSE(54, -96, 0.85) + (mood ? '' : cut.circle(4, -166, 17, P.gold, { sh: 3 }) + fill(star(10), P.goldLight, 'transform="translate(4 -166)"')))

// ------------------------------------------------------------------ AŞ

const taş = thing({ w: 284, h: 218, head: { x: -14, y: -204, w: 150 }, face: { x: -18, y: -102, s: 1.35 }, waist: { x: 0, y: -50, w: 284 } }, () =>
  cut.path(smooth([[-142, -18], [-128, -92], [-84, -150], [-30, -206], [34, -206], [92, -164], [128, -96], [142, -22], [104, 2], [-108, 2]], true, 0.72), P.stone) +
  fill(smooth([[34, -204], [92, -164], [128, -96], [141, -22], [104, 1], [20, 1], [64, -60], [52, -130]], true, 0.7), P.stoneDark) +
  fill(smooth([[-82, -144], [-34, -196], [22, -198], [0, -172], [-54, -140]], true, 0.8), P.stoneLight) +
  line('M-104 -74L-82 -56L-88 -34M-60 -26L-40 -18', P.stoneDark, 6) + line('M86 -74L100 -52', darken(P.stoneDark, 0.25), 6) +
  cut.path('M-142 -6C-130 -30 -106 -22 -96 -30C-80 -40 -62 -18 -48 -18C-34 -16 -32 2 -40 3H-136Q-146 3 -142 -6Z', C.grass, { sh: 3 }) + fill('M-128 -10Q-112 -20 -100 -14', lighten(C.grass, 0.25)) +
  // its odd detail: somebody lives up there
  put(72, -176, fill('M-40 10Q-46 -12 -34 -16Q-26 -14 -28 0Q0 -6 28 8Q34 14 26 14H-34Q-40 14 -40 10Z', C.sand) + cut.circle(2, -8, 21, C.coral, { sh: 2 }) + line('M2 -8m-10 0a10 10 0 1 1 10 10', darken(C.coral, 0.3), 5) + line('M-38 -14L-44 -28M-32 -15L-30 -29', C.sand, 4) + dot(-44, -29, 4, C.ink) + dot(-30, -30, 4, C.ink), 'rotate(32)'), true)

export const THINGS: Record<Thing, Body> = { muz, buz, tuz, fil, zil, pil, ay, tay, çay, yay, bal, sal, şal, taş }
export { bolt, filBody, filHead, saltShaker, tassels, tayBody, tayHead }
