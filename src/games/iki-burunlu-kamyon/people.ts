import { C, cut, face, type Mood } from '../../kit'
import { P, put, shade, glow } from './palette'

export type Hat = 'cap' | 'helmet' | 'straw' | 'none'
export interface RustemLook {
  mood?: Mood
  look?: [number, number]
  hat?: Hat
  /** Bags under the eyes. */
  tired?: boolean
  /** Hair on end: he has just been woken by his own horn. */
  spiky?: boolean
  /** Behind which ear the carnation sits: -1 left, 1 right. */
  flower?: -1 | 1
}

const carnation = (x: number, y: number, rot: number): string => put(x, y,
  `<path d="M0 4Q-3 16 2 26" stroke="#3c8a4e" stroke-width="5" fill="none" stroke-linecap="round"/>` +
  [0, 1, 2, 3, 4, 5, 6].map(i => { const a = (i / 7) * Math.PI * 2; return `<circle cx="${(Math.cos(a) * 9).toFixed(1)}" cy="${(Math.sin(a) * 8 - 4).toFixed(1)}" r="7" fill="${i % 2 ? '#F0233F' : '#D9142F'}"/>` }).join('') +
  `<path d="M-6 -5Q0 -11 6 -5M-4 1Q0 -4 5 1" stroke="#ff9aa5" stroke-width="2.600" fill="none" stroke-linecap="round"/>`, { rot })

const HATS: Record<Hat, string> = {
  none: '',
  cap: cut.path('M-38 -17C-42 -48 -18 -57 4 -56C30 -55 42 -38 38 -17Q0 -28 -38 -17Z', '#2F4B8F', { sh: 2 }) +
    `<path d="M-38 -17Q0 -28 38 -17L42 -10Q0 -23 -42 -10Z" fill="#22386F"/><path d="M-24 -40Q-10 -50 6 -49" stroke="#5B79C2" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="2" cy="-57" r="5" fill="#22386F"/>`,
  helmet: cut.path('M-39 -15C-41 -46 -22 -59 0 -59C22 -59 41 -46 39 -15Z', P.grip, { sh: 2 }) +
    `<path d="M-6 -62Q0 -66 6 -62L8 -18H-8Z" fill="#F39A1D"/><path d="M-48 -13Q0 -30 48 -13Q46 -6 38 -7Q0 -21 -38 -7Q-46 -6 -48 -13Z" fill="#E98A12"/><circle cx="0" cy="-32" r="10" fill="${C.snow}"/><path d="M0 -39Q7 -32 4 -27Q0 -23 -4 -27Q-7 -32 0 -39Z" fill="${P.lorry}"/>`,
  straw: cut.path('M-26 -20C-28 -50 -14 -57 0 -57C14 -57 28 -50 26 -20Z', '#F3CF73', { sh: 2 }) +
    `<path d="M-27 -30Q0 -38 27 -30L27 -21Q0 -29 -27 -21Z" fill="${P.lorry}"/>` + cut.path('M-54 -14Q-40 -27 0 -27Q40 -27 54 -14Q40 -8 0 -13Q-40 -8 -54 -14Z', '#E9BC55', { sh: 2 }) +
    `<path d="M48 -16l10 -7M50 -14l11 -1M-48 -16l-9 -8" stroke="#E9BC55" stroke-width="4" stroke-linecap="round"/>`,
}

const BROWS: Partial<Record<Mood, [number, number]>> = { wow: [-7, 3], joy: [-5, 2], sleepy: [1, 4], sad: [0, 7], grumpy: [3, -5], cheeky: [-3, 3] }

/** Rüstem's round head, about 84 wide, centred on 0,0. */
export function rustemHead(o: RustemLook = {}): string {
  const mood = o.mood ?? 'happy', side = o.flower ?? -1, hat = o.spiky ? 'none' : o.hat ?? 'cap'
  const [dy, tilt] = BROWS[mood] ?? [-2, 1]
  const brow = (s: number) => `<path d="M${s * 8} ${-7 + dy - tilt}Q${s * 19} ${-17 + dy} ${s * 29} ${-6 + dy + tilt}" stroke="${P.brow}" stroke-width="9" fill="none" stroke-linecap="round"/>`
  const open = mood === 'happy' || mood === 'joy'
  // Two front teeth with the famous gap between them.
  const top = mood === 'joy' ? 17 : 19
  const teeth = open ? `<path d="M-10 ${top}Q-6 ${top + 1.5} -2.500 ${top + 1.5}v6H-9ZM10 ${top}Q6 ${top + 1.5} 2.500 ${top + 1.5}v6H9Z" fill="#fffdf7"/>`
    : mood === 'smile' ? '<path d="M-7 22h5v5h-4ZM2 22h5l-1 5h-4Z" fill="#fffdf7"/>' : ''
  const bags = o.tired ? `<path d="M-28 15Q-19 22 -10 15M28 15Q19 22 10 15" stroke="#A8688A" stroke-width="4.500" fill="none" stroke-linecap="round"/>` : ''
  return `<g>
    ${cut.circle(-36, 4, 9, P.skinDark, { sh: 2 })}${cut.circle(36, 4, 9, P.skinDark, { sh: 2 })}
    ${o.spiky ? cut.path('M-37 0L-52 -22L-36 -24L-42 -52L-22 -38L-14 -66L0 -42L14 -66L22 -38L42 -52L36 -24L52 -22L37 0Z', P.hair, { sh: 2 }) : `<path d="M-37 8C-42 -18 -30 -36 0 -36C30 -36 42 -18 37 8Z" fill="${P.hair}"/>`}
    ${cut.circle(0, 3, 35, P.skin, { sh: 3 })}
    <path d="M-34 -4C-30 -24 -14 -32 0 -32C14 -32 30 -24 34 -4C24 -16 -24 -16 -34 -4Z" fill="${P.hair}"/>
    <ellipse cx="0" cy="13" rx="6" ry="4.500" fill="${P.skinDark}"/>
    <g transform="translate(0 12)">${face(mood, 0.9, { gap: 18, look: o.look, cheeks: '#FF8F8A' })}</g>${teeth}${bags}
    <g class="brows">${brow(-1)}${brow(1)}</g>
    <g transform="translate(0 -5)">${HATS[hat]}</g>
    ${carnation(side * 37, -13, side * 14)}
  </g>`
}

const shirt = (x: number, y: number, w: number, h: number): string =>
  cut.rect(x, y, w, h, Math.min(w, h) * 0.38, '#FFE9B8', { sh: 3 }) + [0.28, 0.5, 0.72].map(t => `<path d="M${x + 3} ${y + h * t}H${x + w - 3}" stroke="#2F6FC4" stroke-width="${h * 0.1}" opacity=".85"/>`).join('')

/** Rüstem on his own two feet, arms stretched out to the right: he pushes. Feet on 0,0, about 190 high. */
export const rustemPushing = (o: RustemLook = {}): string =>
  `<path d="M-20 -46L-34 -8M8 -46L2 -8" stroke="#2F4B8F" stroke-width="20" stroke-linecap="round"/>` +
  cut.path('M-50 2Q-52 -16 -34 -16L-18 -10L-18 2Z', P.hair, { sh: 2 }) + cut.path('M-14 2Q-16 -16 2 -16L18 -10L18 2Z', P.hair, { sh: 2 }) +
  `<g transform="rotate(12 0 -60)">${shirt(-34, -112, 62, 74)}<path d="M-32 -62H26V-52Q24 -38 8 -38H-16Q-32 -40 -32 -52Z" fill="#2F4B8F"/></g>` +
  `<path d="M10 -86L52 -92" stroke="${P.skin}" stroke-width="15" stroke-linecap="round"/><circle cx="55" cy="-92" r="11" fill="${P.skin}"/>` +
  put(6, -146, rustemHead({ flower: -1, ...o }))

/** Rüstem asleep on his back in the hammock, head to the left. About 120 wide. */
export const rustemAsleep = (): string =>
  put(18, 8, shirt(-26, -24, 62, 40), { rot: 8 }) + `<path d="M48 4L62 -12" stroke="#2F4B8F" stroke-width="17" stroke-linecap="round"/>` + cut.ellipse(66, -20, 9, 13, P.hair, { sh: 1 }) +
  put(-26, -10, rustemHead({ mood: 'sleepy', flower: 1 }), { rot: -16, s: 0.92 })

export interface UstaLook { brow?: boolean; look?: [number, number]; arm?: 'rest' | 'push' | 'lift'; blink?: boolean; grin?: boolean }

/** Gülbahar Usta: 110 × 300, feet on 0,0. Her tea stays level whatever happens, and she never blinks. */
export function usta(o: UstaLook = {}): string {
  const [lx, ly] = o.look ?? [0, 0]
  const eye = (x: number) => o.blink
    ? `<path d="M${x - 11} -226Q${x} -219 ${x + 11} -226" stroke="${P.brow}" stroke-width="5.500" fill="none" stroke-linecap="round"/>`
    : `<circle cx="${x + lx * 5}" cy="${-226 + ly * 4}" r="8" fill="${C.ink}"/><circle cx="${x + lx * 5 + 2.6}" cy="${-228.5 + ly * 4}" r="2.500" fill="#fff"/><path d="M${x - 13} -233H${x + 13}" stroke="${P.skinDark}" stroke-width="9" stroke-linecap="round"/><path d="M${x - 12} -229.500H${x + 12}" stroke="${P.brow}" stroke-width="4" stroke-linecap="round"/>`
  const sleeve = '#FFF1D6'
  const teaArm = `<path d="M-46 -150Q-66 -118 -36 -104" stroke="${sleeve}" stroke-width="23" fill="none" stroke-linecap="round"/><path d="M-50 -118Q-46 -104 -26 -106" stroke="#D59A78" stroke-width="17" fill="none" stroke-linecap="round"/>` +
    put(-20, -112, `<path d="M-11 -22H11Q8 -12 7 -6Q9 2 9 8H-9Q-9 2 -7 -6Q-8 -12 -11 -22Z" fill="#fff" opacity=".75"/><path d="M-9.500 -15H9.500Q7.500 -10 6.500 -6Q8 1 8 6H-8Q-8 1 -6.500 -6Q-7.500 -10 -9.500 -15Z" fill="#B5351C"/><ellipse cx="0" cy="10" rx="17" ry="4.500" fill="${C.snow}"/><path d="M-3 -27q-5 -6 0 -11t0 -11M5 -27q-5 -6 0 -11" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>`) +
    `<circle cx="-30" cy="-106" r="10" fill="#D59A78"/>`
  const right = o.arm === 'push'
    ? `<path d="M44 -150L74 -138" stroke="${sleeve}" stroke-width="23" stroke-linecap="round"/><path d="M70 -139L98 -138" stroke="#D59A78" stroke-width="17" stroke-linecap="round"/><path d="M102 -141L122 -142" stroke="#D59A78" stroke-width="9" stroke-linecap="round"/>`
    : o.arm === 'lift'
      ? `<path d="M44 -152L66 -214" stroke="${sleeve}" stroke-width="23" stroke-linecap="round"/><path d="M66 -214L74 -304" stroke="#D59A78" stroke-width="17" stroke-linecap="round"/><circle cx="75" cy="-310" r="13" fill="#D59A78"/>`
      : `<path d="M47 -150Q66 -128 56 -104" stroke="${sleeve}" stroke-width="23" fill="none" stroke-linecap="round"/><path d="M56 -104L50 -84" stroke="#D59A78" stroke-width="17" stroke-linecap="round"/>`
  return `<g>
    <ellipse cx="0" cy="2" rx="62" ry="9" fill="${C.ink}" opacity=".16"/>
    ${cut.path('M-44 2Q-46 -18 -26 -20H-6V2Z', '#5A3A4A', { sh: 2 })}${cut.path('M6 2V-20H26Q46 -18 44 2Z', '#5A3A4A', { sh: 2 })}
    ${right}
    ${cut.rect(-52, -284, 104, 250, 52, '#D59A78', { sh: 6 })}
    <path d="M-52 -182H52V-60H-52Z" fill="${sleeve}"/>
    <path d="M-52 -190H52V-172Q0 -158 -52 -172Z" fill="#D59A78"/>
    <path d="M-52 -150L-34 -150L-34 -172L-20 -172L-20 -150H20L20 -172H34L34 -150H52V-44Q52 -32 42 -32H6L0 -52L-6 -32H-42Q-52 -32 -52 -44Z" fill="${P.overalls}"/>
    <path d="M14 -150H52V-44Q52 -32 42 -32H22Q30 -90 14 -150Z" fill="${shade(P.overalls)}" opacity=".55"/>
    <rect x="-46" y="-42" width="42" height="17" rx="8" fill="${glow(P.overalls)}"/><rect x="4" y="-42" width="42" height="17" rx="8" fill="${glow(P.overalls)}"/>
    <circle cx="-27" cy="-148" r="5.500" fill="${P.grip}"/><circle cx="27" cy="-148" r="5.500" fill="${P.grip}"/>
    <path d="M10 -98H38V-78Q38 -68 28 -68H20Q10 -68 10 -78Z" fill="${shade(P.overalls)}"/><path d="M18 -116a8 8 0 0 0 4 13V-90H28V-103a8 8 0 0 0 4 -13l-4 7h-6Z" fill="${P.steel}"/>
    ${eye(-20)}${eye(20)}
    <path d="M-33 -242Q-20 -247 -8 -243" stroke="${P.brow}" stroke-width="7" fill="none" stroke-linecap="round"/><path d="${o.brow ? 'M8 -252Q20 -262 33 -251' : 'M8 -243Q20 -247 33 -242'}" stroke="${P.brow}" stroke-width="7" fill="none" stroke-linecap="round"/>
    <ellipse cx="0" cy="-213" rx="8" ry="6" fill="#C4835F"/>
    <ellipse cx="-34" cy="-210" rx="9" ry="6" fill="#F2857A" opacity=".7"/><ellipse cx="34" cy="-210" rx="9" ry="6" fill="#F2857A" opacity=".7"/>
    <path d="${o.grin ? 'M-13 -199Q0 -186 13 -199' : 'M-11 -197H11'}" stroke="#7b2f3c" stroke-width="5.500" fill="none" stroke-linecap="round"/>
    ${cut.path('M-54 -240C-58 -276 -32 -292 0 -292C32 -292 58 -276 54 -240Q0 -262 -54 -240Z', P.grip, { sh: 3 })}
    <path d="M-54 -240Q0 -262 54 -240L54 -248Q0 -270 -54 -248Z" fill="#E9A512"/>
    ${[[-30, -268], [-6, -280], [20, -272], [38, -260], [2, -266]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.600" fill="${C.snow}"/>`).join('')}
    ${cut.path('M50 -254Q74 -274 78 -256Q78 -246 62 -246Q80 -238 72 -228Q62 -222 50 -244Z', P.grip, { sh: 2 })}
    ${teaArm}
  </g>`
}

export type CatMood = 'plead' | 'howl' | 'ride' | 'dizzy' | 'asleep' | 'glad'
/** One of the two cats, about 110 high, sitting on 0,50. Cat 0 is a marmalade tabby, cat 1 a grey one with one black sock and half an ear. */
export function cat(which: 0 | 1, mood: CatMood = 'plead'): string {
  const c = which ? '#8C93AD' : '#F49A3A', d = which ? '#6B7190' : '#D97A1C', l = which ? '#DDE1EE' : '#FFE3B8'
  const f: Mood = mood === 'howl' ? 'wow' : mood === 'ride' || mood === 'glad' ? 'joy' : mood === 'asleep' ? 'sleepy' : mood === 'dizzy' ? 'grumpy' : 'sad'
  const ear = (s: number, half: boolean) => `<path d="M${s * 34} -18L${s * (half ? 31 : 36)} ${half ? -36 : -54}L${s * 8} -40Z" fill="${c}"/>` + (half ? '' : `<path d="M${s * 30} -26L${s * 31} -44L${s * 15} -36Z" fill="#FFB0A6"/>`)
  const whiskers = [-1, 1].map(s => `<path d="M${s * 30} 2L${s * 50} -3M${s * 30} 8L${s * 50} 9" stroke="${C.snow}" stroke-width="3" stroke-linecap="round"/>`).join('')
  const paws = mood === 'plead'
    ? `<g class="pawL">${cut.path('M-26 30Q-34 50 -28 64Q-20 72 -14 62Q-12 48 -10 34Z', c, { sh: 2 })}<ellipse cx="-22" cy="64" rx="9" ry="7" fill="${l}"/></g><g class="pawR">${cut.path('M26 30Q34 46 28 58Q20 66 14 56Q12 46 10 34Z', which ? '#3A3550' : c, { sh: 2 })}<ellipse cx="22" cy="58" rx="9" ry="7" fill="${which ? '#3A3550' : l}"/></g>`
    : `<ellipse cx="-16" cy="50" rx="13" ry="9" fill="${l}"/><ellipse cx="16" cy="50" rx="13" ry="9" fill="${which ? '#3A3550' : l}"/>`
  return `<g><g class="tail"><path d="M28 40Q62 44 56 12Q52 -6 66 -10" stroke="${d}" stroke-width="14" fill="none" stroke-linecap="round"/></g>
    ${cut.path('M-32 54C-42 20 -24 -4 0 -4C24 -4 42 20 32 54Z', c, { sh: 4 })}<path d="M-14 54C-18 30 -10 16 0 16C10 16 18 30 14 54Z" fill="${l}"/>
    ${ear(-1, false)}${ear(1, which === 1)}
    ${cut.path('M-40 -4C-42 -32 -20 -40 0 -40C20 -40 42 -32 40 -4C38 16 20 22 0 22C-20 22 -38 16 -40 -4Z', c, { sh: 3 })}
    <path d="M-5 -38L-3 -24M5 -38L3 -24M-16 -36L-12 -26M16 -36L12 -26" stroke="${d}" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="0" cy="8" rx="19" ry="12" fill="${l}"/>${whiskers}
    <g transform="translate(0 -4)">${face(f, 0.9, { gap: 20, cheeks: '#FF9E8C' })}</g><path d="M-5 -1H5L0 5Z" fill="#E8556B"/>${paws}</g>`
}
