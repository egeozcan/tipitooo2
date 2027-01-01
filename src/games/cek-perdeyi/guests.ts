import { C, darken, lighten, type Mood } from '../../kit'
import { ALL, BLUE, CREAM, Ink, RED, YELLOW, at, circle, type Mask } from './light'
import { doll } from './passengers'

/*
 * One guest lives in every light. All stand (or hover) on 0,0 and are about 150 high, face the passenger on
 * their right, and carry the same extras: slippers, a stack of tiny tuba players.
 */
interface Shape {
  own: string
  /** Middle of the face, and the size of the face. */
  face: [number, number, number]
  /** Where slippers go, and where something can be stacked. */
  feet: [number, number][]
  top: [number, number]
  /** Upside down it stands on its highest point. */
  tall: number
  art: (k: Ink, own: string) => string
  /** Drawn after the face. */
  over?: (k: Ink, own: string) => string
  /** Where it comes from when it arrives. */
  from: [number, number]
  /** How far above the ground it hovers. */
  hover?: number
}
const INK = '#6E4436', BELLY = '#F3CDA6'

export const GUEST: Record<Mask, Shape> = {
  [RED]: {
    own: '#FF7A2F', face: [0, -46, 0.86], feet: [[-20, -2], [20, -2]], top: [2, -118], tall: 156, from: [0, 150],
    art: (k, own) => k.limb('M-20 -16V-6M20 -16V-6', INK, 12) +
      k.cut('M10 -158C22 -128 62 -108 64 -62C66 -26 38 -8 0 -8C-38 -8 -66 -28 -62 -68C-60 -92 -44 -100 -44 -128C-26 -122 -16 -110 -14 -98C-2 -110 6 -132 10 -158Z', own) +
      k.on('M4 -112C10 -92 44 -80 44 -48C44 -22 22 -14 0 -14C-24 -14 -44 -26 -42 -54C-40 -72 -26 -76 -20 -90C-10 -84 -8 -78 -6 -72C2 -84 4 -96 4 -112Z', C.lemon, 2) + k.oval(0, -40, 36, 25, C.lemon, 2),
  },
  [YELLOW]: {
    own: '#FFC928', face: [4, -88, 0.86], feet: [[-14, -18], [20, -18]], top: [4, -128], tall: 157, from: [-260, -60], hover: 14,
    art: (k, own) => k.cut('M-24 -104C-62 -150 -100 -132 -84 -98C-74 -78 -48 -76 -24 -84ZM30 -104C66 -150 104 -132 90 -98C80 -78 54 -76 30 -84Z', '#DDF1F7', 2) +
      k.limb('M-10 -30L-14 -20M18 -30L20 -20', INK, 9) + k.limb('M-14 -124Q-16 -146 -34 -148M22 -124Q24 -146 42 -148', INK, 6) + k.cut(circle(-35, -149, 8), INK) + k.cut(circle(43, -149, 8), INK) +
      k.cut('M-10 -34L-2 -12L10 -34Z', INK) + k.cut('M4 -134C40 -134 56 -106 54 -76C52 -44 30 -28 4 -28C-24 -28 -46 -44 -48 -76C-50 -106 -32 -134 4 -134Z', own) +
      k.on('M-48 -72Q4 -46 54 -72Q53 -60 46 -51Q4 -30 -40 -51Q-47 -60 -48 -72Z', INK, 2) + k.on('M-31 -40Q4 -24 38 -40Q24 -28 4 -28Q-18 -28 -31 -40Z', INK, 2) + k.oval(4, -90, 43, 30, lighten(own, 0.4), 2),
  },
  [BLUE]: {
    own: '#FF6F61', face: [24, -74, 0.86], feet: [[-10, -22], [28, -22]], top: [6, -122], tall: 144, from: [-280, 0], hover: 14,
    art: (k, own) => k.cut('M-44 -72C-66 -92 -88 -116 -92 -104C-96 -88 -88 -80 -80 -70C-90 -60 -98 -48 -92 -36C-86 -28 -64 -50 -44 -66Z', own, 1) +
      k.cut('M-30 -106Q-22 -140 10 -142Q34 -142 40 -132Q24 -124 26 -108Z', darken(own, 0.18), 1) + k.cut('M-56 -70C-40 -112 0 -122 28 -116C66 -108 82 -88 80 -66C78 -40 50 -26 18 -26C-14 -26 -44 -40 -56 -70Z', own) +
      k.on('M-34 -94Q-20 -72 -34 -48M-16 -102Q0 -72 -16 -40', darken(own, 0.18), 1).replace(/fill="([^"]+)"/, 'fill="none" stroke="$1" stroke-width="6" stroke-linecap="round"') + k.oval(30, -70, 44, 34, lighten(own, 0.42), 2),
    over: (k, own) => k.cut('M-8 -56C-26 -50 -34 -34 -26 -26C-14 -22 0 -34 4 -48Z', darken(own, 0.18), 1),
  },
  [RED | YELLOW]: {
    own: '#D9A35B', face: [46, -132, 0.72], feet: [[-44, -2], [30, -2]], top: [48, -160], tall: 168, from: [-280, 0],
    art: (k, own) => k.limb('M-68 -84Q-86 -70 -80 -48', own, 7) + k.cut(circle(-80, -44, 8), darken(own, 0.3), 1) +
      k.limb('M-30 -50V-10M14 -50V-10', darken(own, 0.2), 15, 1) + k.limb('M-50 -50L-52 -8M32 -52L34 -8', own, 16) +
      k.cut('M-74 -72C-74 -96 -52 -98 -44 -120C-36 -142 -8 -142 0 -120C6 -102 16 -96 22 -96C24 -112 22 -124 26 -140L60 -132C56 -108 56 -84 48 -62C40 -44 -52 -38 -66 -52Q-74 -60 -74 -72Z', own) +
      k.on('M-54 -78Q-24 -62 6 -78L2 -110Q-6 -132 -22 -132Q-38 -130 -44 -108Z', C.tomato, 1) + k.on('M-50 -92Q-22 -78 5 -92L4 -100Q-22 -88 -47 -101Z', C.lemon, 2) +
      k.cut('M26 -150C6 -152 0 -166 8 -168C18 -170 30 -160 32 -154ZM66 -150C86 -152 92 -166 84 -168C74 -170 62 -160 60 -154Z', own) + k.cut('M20 -140C16 -170 74 -170 72 -140C70 -126 82 -124 80 -110C76 -92 18 -92 14 -110C12 -124 22 -126 20 -140Z', own) +
      k.on('M20 -122C18 -98 76 -98 74 -122Q46 -134 20 -122Z', lighten(own, 0.45), 2) + k.oval(46, -138, 22, 14, lighten(own, 0.2), 2),
    // Heavy lids, nostrils and two proud front teeth.
    over: k => k.oval(38, -120, 3, 2.5, INK, 0) + k.oval(54, -120, 3, 2.5, INK, 0) + `<path d="M38 -106h7.500v10q-3.500 3 -7.500 0ZM46.500 -106h7.500v10q-3.500 3 -7.500 0Z" fill="#fff"/>` + k.line('M34 -107Q46 -102 60 -107', INK, 4, 0),
  },
  [YELLOW | BLUE]: {
    own: '#8A5A3C', face: [0, -108, 0.8], feet: [[-22, -6], [22, -6]], top: [0, -146], tall: 166, from: [0, -340],
    art: (k, own) => k.limb('M-22 -30C-64 -16 -86 -40 -72 -62C-60 -76 -44 -62 -54 -52', own, 9) + k.limb('M28 -74Q64 -86 62 -128L58 -168', own, 13) + k.cut(circle(58, -170, 10), BELLY, 2) +
      k.limb('M-14 -34Q-34 -26 -24 -10M14 -34Q34 -26 24 -10', own, 14) + k.limb('M-24 -72Q-52 -60 -44 -34', own, 13) + k.cut(circle(-44, -32, 9), BELLY, 2) +
      k.cut('M-30 -66C-30 -92 30 -92 30 -66C36 -34 24 -20 0 -20C-24 -20 -36 -34 -30 -66Z', own) + k.oval(0, -48, 18, 22, BELLY, 2) +
      k.cut(circle(-42, -110, 17) + circle(42, -110, 17), own) + k.oval(-43, -110, 9, 9, BELLY, 2) + k.oval(43, -110, 9, 9, BELLY, 2) +
      k.cut('M0 -152C6 -160 14 -158 14 -152C32 -146 40 -128 38 -108C36 -84 18 -74 0 -74C-18 -74 -36 -84 -38 -108C-40 -130 -24 -150 0 -152Z', own) +
      k.on('M0 -126C10 -140 34 -132 32 -110C30 -86 14 -79 0 -79C-14 -79 -30 -86 -32 -110C-34 -132 -10 -140 0 -126Z', BELLY, 2),
  },
  [RED | BLUE]: {
    own: '#C9D3E6', face: [0, -78, 0.95], feet: [[-20, -2], [20, -2]], top: [0, -136], tall: 150, from: [0, -340],
    art: (k, own) => k.limb('M-20 -26V-8M20 -26V-8', INK, 11) + k.cut('M-13 -148H13V-128H-13Z', '#8D97B5', 1) + k.cut(circle(0, -78, 58), own) +
      k.line('M-57 -92H57M-51 -106H51M-39 -120H39M-57 -64H57M-51 -50H51M-39 -36H39M0 -136V-20M-20 -132Q-38 -78 -20 -24M20 -132Q38 -78 20 -24M-38 -120Q-68 -78 -38 -36M38 -120Q68 -78 38 -36', '#93A3CE', 3.5, 1) +
      k.on('M-34 -104H-18L-16 -94H-36ZM4 -118H18L20 -108H4ZM32 -62H44L40 -52H30ZM-30 -48H-16L-14 -38H-24ZM36 -90H50L50 -80H38Z', '#fff', 2) + k.oval(0, -74, 45, 28, lighten(own, 0.35), 2),
    // A bow tie, because it is a party.
    over: k => k.cut('M0 -32L-22 -44V-20ZM0 -32L22 -44V-20Z', C.rose, 0),
  },
  [ALL]: {
    own: '#2B2540', face: [0, -98, 0.92], feet: [[-18, -2], [18, -2]], top: [0, -134], tall: 153, from: [0, 0],
    art: (k, own) => k.limb('M34 -18C84 -14 92 -56 66 -72C54 -78 48 -66 58 -62', own, 13) + k.cut('M-42 -6C-50 -42 -34 -76 0 -76C34 -76 50 -42 42 -6Q0 4 -42 -6Z', own) +
      k.cut('M-44 -110L-50 -152L-20 -136Q0 -142 20 -136L50 -152L44 -110C50 -76 24 -62 0 -62C-24 -62 -50 -76 -44 -110Z', own) + k.on('M-40 -128L-43 -142L-31 -134ZM40 -128L43 -142L31 -134Z', C.pink, 1) +
      k.on('M-14 -8Q-22 -30 -14 -44Q0 -52 14 -44Q22 -30 14 -8Z', lighten(own, 0.2), 1) + k.line('M-38 -86L-62 -92M-38 -78L-62 -76M38 -86L62 -92M38 -78L62 -76', '#8D86B0', 3, 1),
  },
}
/** On the bridge guests wear their lamplight colours; the night-coloured cat borrows a rim from the moon. */
export const nightInk = (m: Mask): Ink => (m === ALL
  ? new Ink({ light: '#A9BBF2', decor: '#3A3560', fig: GUEST[ALL].own, soft: '#453D66', pale: CREAM, hi: '#fff' }, 4) : new Ink(null))

const eyesOnly = (m: Mask) => m === ALL
export function guestFace(m: Mask, k: Ink, mood: Mood): string {
  const [x, y, s] = GUEST[m].face
  if (eyesOnly(m)) {
    const eye = (ex: number) => (mood === 'sleepy' || mood === 'joy' ? `<path d="M${ex - 12} -4Q${ex} ${mood === 'joy' ? -18 : 6} ${ex + 12} -4" fill="none" stroke="#FFF1CF" stroke-width="5" stroke-linecap="round"/>`
      : `<circle cx="${ex}" cy="-6" r="13" fill="#FFF1CF"/><ellipse cx="${ex + 2}" cy="-6" rx="4.500" ry="9.500" fill="#0B0A1E"/>`)
    return at(x, y, `<g class="eyes blink">${eye(-20)}${eye(20)}</g><path d="M-8 12Q-4 17 0 12Q4 17 8 12" fill="none" stroke="#8D86B0" stroke-width="4" stroke-linecap="round"/>`, { s })
  }
  return at(x, y, k.face(mood, 1), { s })
}
export function guest(m: Mask, k: Ink, mood: Mood | null): string {
  const g = GUEST[m]
  return `<g class="g-body">${g.art(k, g.own)}</g>` + (mood ? `<g class="g-face">${guestFace(m, k, mood)}</g>` : '') + (g.over ? g.over(k, g.own) : '')
}

// ------------------------------------------------------------------ what passengers do to them

export type Mark = 'slippers' | 'flat' | 'stack' | 'upside'
export const slipper = (k: Ink): string => k.cut('M-24 4C-26 -10 -14 -18 0 -17C16 -16 27 -6 25 4Q24 9 16 9H-16Q-24 9 -24 4Z', C.tomato, 2) + k.on('M-16 2Q-14 -7 0 -8Q-6 -2 -4 5H-14Q-17 5 -16 2Z', darken(C.tomato, 0.25), 1) + k.cut(circle(11, -13, 9), '#FFE9DD', 2)
/** Where a pair of slippers of a size goes. They never stand on each other. */
export function pair(m: Mask, s = 1): [number, number][] {
  const [[ax, ay], [bx]] = GUEST[m].feet, mid = (ax + bx) / 2, half = Math.max((bx - ax) / 2, 27 * s)
  return [[mid - half, ay], [mid + half, ay]]
}
export const slippers = (m: Mask, k: Ink, s = 1): string => pair(m, s).map(([x, y], i) => at(x, y, slipper(k), { s, flip: !i })).join('')
export const tinyTuba = (m: Mask): string => doll('fikret', m, 'joy')
/** Three of them, standing on each other's heads. */
export const stack = (light: Mask, s = 0.24): string => [0, 1, 2].map(i => at(0, -i * 275 * s, tinyTuba(light), { s })).join('')

/** A guest on the roof of the train, wearing everything it has collected there. */
export function dressed(m: Mask, marks: ReadonlySet<Mark>): string {
  const k = nightInk(m), own = new Ink(null), flat = marks.has('flat'), upside = marks.has('upside')
  const [sx, sy] = flat ? [1.3, 0.46] : [1, 1], { top, tall } = GUEST[m]
  const body = `<g transform="scale(${sx} ${sy})">${guest(m, k, flat ? 'wow' : marks.size > 1 ? 'joy' : 'happy')}</g>` +
    (marks.has('slippers') ? slippers(m, own, flat ? 1.05 : 1.3) : '')
  // The three tuba players stand on whatever is on top right now.
  const soles = tall + GUEST[m].feet[0][1], [x, y] = upside ? [0, -soles * sy - (marks.has('slippers') ? 14 : 0)] : [top[0] * sx, top[1] * sy]
  return (upside ? `<g transform="translate(0 ${-tall * sy}) scale(1 -1)">${body}</g>` : body) + (marks.has('stack') ? at(x, y, `<g class="tower">${stack(0, 0.27)}</g>`) : '')
}
