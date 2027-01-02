import { C, blob, cut, darken, face, lighten, smooth, type Mood } from '../../kit'

/*
 * Everybody shares one rig. Hips are at 0,0, feet at about y 52, the middle of the head at y -76
 * (less for the tall one). A person is made of `back` (props behind), `torso`, `legs`, `head` and
 * `front` (arms and props), so that heads, legs and tea glasses can move on their own.
 */
export type Kind =
  | 'dayi' | 'amca' | 'hala' | 'teyze' | 'eniste' | 'abi' | 'dalgic' | 'nil' | 'komsu'
  | 'ikiz' | 'yenge' | 'babaanne'
/** The nine from the deck. The twins, Büyük Yenge and Babaanne have their own entrances. */
export const DECK: readonly Kind[] = ['dayi', 'amca', 'hala', 'teyze', 'eniste', 'abi', 'dalgic', 'nil', 'komsu']
export const seatsOf = (k: Kind): number => (k === 'yenge' ? 2 : 1)

export const CHEEK = '#F29A8E', TEA = '#B8401C', BRASS = '#D99A2B', LACE = '#FFF8EC'
const HAIR = '#4A2A22', WHITE = '#FFFBF2'

export interface Look {
  back: string
  torso: string
  legs: string
  /** The same legs in the air: two soles that look at you. */
  soles: string
  /** Behind and in front of the face, around the centre of the head. */
  skull: string; hat: string
  front: string
  headY: number
  /** Colours of an extra arm, for pointing and waving. */
  sleeve: string; skin: string
  /** Where the tea glass is held, or balanced by people with their hands full. */
  glass: [number, number]
  /** How far the hat comes down when it slides over the eyes. */
  hatDrop: number
}

const flat = { sh: 0 }
const line = (d: string, c: string, w: number) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const dot = (x: number, y: number, r: number, c: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const shape = (d: string, c: string) => `<path d="${d}" fill="${c}"/>`

const TORSO = 'M-19 -50Q0 -57 19 -50Q31 -32 31 2Q31 13 18 13H-18Q-31 13 -31 2Q-31 -32 -19 -50Z'
const torso = (c: string, stretch = 0) => cut.path(stretch ? `M-20 ${-50 - stretch}Q0 ${-57 - stretch} 20 ${-50 - stretch}Q32 -40 31 2Q31 13 18 13H-18Q-31 13 -31 2Q-32 -40 -20 ${-50 - stretch}Z` : TORSO, c, { sh: 4 })
const skullOf = (skin: string, r = 30) => cut.circle(0, 0, r, skin, { sh: 3 })

type Sock = { base: string; mark: string; kind: 'stripe' | 'dot' | 'zig'; hole?: boolean }
function legs(trouser: string, s: Sock): string {
  const one = (k: number) => {
    const x = k * 14, f = k * 5
    const marks = s.kind === 'stripe' ? line(`M${x - 6} 27H${x + 6}M${x - 6} 35H${x + 6}`, s.mark, 3.5)
      : s.kind === 'dot' ? dot(x - 3, 28, 2.6, s.mark) + dot(x + 4, 35, 2.6, s.mark) + dot(x + f, 45, 2.6, s.mark)
        : line(`M${x - 6} 29L${x - 2} 34L${x + 2} 29L${x + 6} 34`, s.mark, 3)
    return cut.stroke(`M${x} 4V20`, trouser, 19, { sh: 3 }) + line(`M${x} 24V40`, s.base, 15) +
      `<ellipse cx="${x + f}" cy="44" rx="12" ry="8.500" fill="${s.base}"/>${marks}`
  }
  return one(-1) + one(1)
}
function soles(s: Sock, spread = 16, y = -20): string {
  const one = (k: number) => {
    const marks = s.kind === 'dot' ? [[-5, -8], [5, -2], [-4, 6]].map(([x, y]) => dot(x, y, 3, s.mark)).join('')
      : line(s.kind === 'stripe' ? 'M-8 -5H8M-8 4H8' : 'M-8 -2L-3 4L3 -2L8 4', s.mark, 3.5)
    const toe = s.hole && k > 0 ? `<ellipse cx="-4" cy="-17" rx="9" ry="8" fill="${darken(s.base, 0.25)}"/><circle cx="-4" cy="-21" r="8.500" fill="#F3BE97"/><path d="M-8 -26Q-4 -30 0 -26Q-1 -21 -4 -21Q-7 -21 -8 -26Z" fill="#FFE3D3"/>` : ''
    return `<g transform="translate(${k * spread} ${y}) rotate(${k * 9})">${cut.stroke('M0 14V30', darken(s.base, 0.12), 15, flat)}${cut.path('M-12 -8C-13 -22 13 -22 12 -8C12 0 9 4 10 12C10 21 -10 21 -10 12C-9 4 -12 0 -12 -8Z', s.base, { sh: 4 })}${marks}${toe}</g>`
  }
  return one(-1) + one(1)
}
/** Arm from a shoulder over the elbow to a hand. */
const arm = (sleeve: string, skin: string, pts: [number, number, number, number, number, number]) => {
  const [a, b, c, d, e, f] = pts
  return cut.stroke(`M${a} ${b}Q${c} ${d} ${e} ${f}`, sleeve, 13, { sh: 2 }) + dot(e, f, 7.5, skin)
}
const LEFT: [number, number, number, number, number, number] = [-24, -40, -40, -18, -23, -12]
const RIGHT: [number, number, number, number, number, number] = [24, -40, 40, -18, 23, -12]
const HAND_L: [number, number] = [-22, -23]

/** Slim-waisted tea glass on a saucer. `.tea` is scaled up from its foot when tea is poured. */
export const teaGlass = (): string =>
  `<ellipse cx="0" cy="14" rx="12" ry="3.500" fill="${WHITE}"/><path d="M-8.500 -13C-8.500 -5 -4.500 -3 -4.500 1C-4.500 5 -7.500 7 -7 13H7C7.500 7 4.500 5 4.500 1C4.500 -3 8.500 -5 8.500 -13Z" fill="#EAF6F4"/>
  <g class="tea" transform="translate(0 12) scale(1 0)"><path d="M-7.800 -21C-7 -16 -4 -15 -3.800 -11C-3.800 -7 -6.500 -5 -6 0H6C6.500 -5 3.800 -7 3.800 -11C4 -15 7 -16 7.800 -21Z" fill="${TEA}"/></g>
  <path d="M-5.500 -10C-5.500 -5 -2.500 -4 -2.500 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>`

const moustache = (c: string, y = 8, k = 1) =>
  `<g class="tache" transform="translate(0 ${y}) scale(${k})">${shape('M0 -2C-6 -8 -17 -7 -25 5C-16 7 -6 7 0 2C6 7 16 7 25 5C17 -7 6 -8 0 -2Z', c)}</g>`

function make(kind: Kind): Look {
  const base = { back: '', front: '', headY: -76, glass: HAND_L, hatDrop: 20 }
  switch (kind) {
    case 'dayi': {
      const skin = '#EDB68A', red = '#B5423A', sock: Sock = { base: C.marigold, mark: '#B5423A', kind: 'stripe' }
      // A tuba that starts in his lap and opens like a flower above his head.
      return { ...base, skin, sleeve: red,
        back: cut.path('M12 -30C14 -76 6 -94 -14 -116H56C38 -94 32 -76 32 -30Z', BRASS, { sh: 4 }) +
          cut.ellipse(21, -117, 38, 12, lighten(BRASS, 0.3), { sh: 0 }) + `<ellipse cx="21" cy="-116" rx="29" ry="7.500" fill="${darken(BRASS, 0.35)}"/>`,
        torso: torso(red) + line('M0 -48V8', darken(red, 0.2), 3) + dot(0, -36, 3, C.lemon),
        legs: legs('#4C4560', sock), soles: soles(sock),
        skull: skullOf(skin) + dot(-29, 2, 6, skin) + dot(29, 2, 6, skin),
        hat: shape('M-29 -8C-31 -24 -20 -33 -8 -31C-16 -26 -22 -20 -29 -8ZM29 -8C31 -24 20 -33 8 -31C16 -26 22 -20 29 -8Z', HAIR) + moustache(HAIR, 9, 1.12),
        front: arm(red, skin, LEFT) + cut.stroke('M22 -30V0A14 14 0 0 1 -6 0V-14', BRASS, 9, { sh: 3 }) + line('M20 -22V-4', lighten(BRASS, 0.45), 3) +
          [-2, 6, 14].map(x => `<rect x="${x - 2.5}" y="-24" width="5" height="10" rx="2" fill="${lighten(BRASS, 0.4)}"/>`).join('') + arm(red, skin, [24, -40, 42, -16, 26, -14]),
        hatDrop: 0 }
    }
    case 'amca': {
      const skin = '#F1C29B', green = '#6F8F3A', sock: Sock = { base: C.sky, mark: C.navy, kind: 'zig' }
      return { ...base, skin, sleeve: green,
        // The rod bends right over his own head; the catch dangles beside his ear.
        back: line('M26 -10C40 -70 34 -128 4 -132C-16 -134 -32 -126 -38 -114', '#7A4A2C', 4.5) + line('M-38 -114V-94', WHITE, 1.8) +
          `<g transform="translate(-39 -80) rotate(80)">${cut.path('M-12 0C-6 -9 6 -9 11 0C6 9 -6 9 -12 0ZM10 0L20 -7V7Z', '#F0803C', { sh: 2 })}${dot(-6, -1.5, 1.8, C.ink)}</g>`,
        torso: torso('#E9D8B0') + shape('M-19 -50Q-31 -32 -31 2Q-31 13 -18 13H-7V-52ZM19 -50Q31 -32 31 2Q31 13 18 13H7V-52Z', green) +
          `<rect x="-25" y="-18" width="13" height="11" rx="3" fill="${lighten(green, 0.25)}"/><rect x="12" y="-18" width="13" height="11" rx="3" fill="${lighten(green, 0.25)}"/>`,
        legs: legs('#8A6B45', sock), soles: soles(sock),
        skull: skullOf(skin) + shape('M-30 0C-31 12 -26 20 -20 22C-22 14 -24 8 -24 0ZM30 0C31 12 26 20 20 22C22 14 24 8 24 0Z', '#9C8F86'),
        hat: `<g class="hat">${cut.path('M-24 -14L-17 -36Q0 -43 17 -36L24 -14Z', lighten(green, 0.12), { sh: 0 })}${cut.path('M-39 -7Q-28 -20 0 -20Q28 -20 39 -7Q20 -12 0 -12Q-20 -12 -39 -7Z', green, { sh: 3 })}${line('M-21 -20Q0 -26 21 -20', C.lemon, 4)}</g>`,
        front: arm(green, skin, LEFT) + arm(green, skin, RIGHT) }
    }
    case 'hala': {
      const skin = '#F6C9A4', rose = '#D8588A', curls = '#A3492A', sock: Sock = { base: '#FFD0DE', mark: C.rose, kind: 'dot' }
      const roll = (x: number, y: number, r: number) => `<g transform="translate(${x} ${y}) rotate(${r})">${cut.path('M-9 6L0 -9L9 6Z', '#E8A33A', { sh: 1.5 })}<path d="M-4 3L0 -4L4 3" fill="none" stroke="#C97A22" stroke-width="2" stroke-linecap="round"/></g>`
      return { ...base, skin, sleeve: rose, glass: [24, -28],
        torso: torso(rose) + shape('M-15 -51Q0 -44 15 -51L20 13H-20Z', WHITE) + line('M-15 -51L-19 -30M15 -51L19 -30', WHITE, 4),
        legs: legs('#7E3A63', sock), soles: soles(sock),
        skull: cut.path(blob(41, 38, 11, 0.07, 3), curls, { sh: 3 }) + skullOf(skin, 28),
        hat: `<g class="hat">${shape('M-29 -6C-33 -26 -18 -39 0 -39C18 -39 33 -26 29 -6C24 -14 18 -13 13 -19C8 -12 0 -12 -4 -19C-10 -12 -20 -14 -29 -6Z', lighten(curls, 0.08))}${dot(-15, -30, 5, lighten(curls, 0.25))}${dot(4, -33, 5, lighten(curls, 0.25))}${dot(19, -25, 4, lighten(curls, 0.25))}</g>` +
          dot(-29, 13, 4, C.lemon) + dot(29, 13, 4, C.lemon),
        front: cut.ellipse(0, -5, 38, 10, '#8FA3AD', { sh: 4 }) + `<ellipse cx="0" cy="-7" rx="33" ry="7" fill="#C6D3D8"/>` + roll(-19, -11, -8) + roll(0, -14, 4) + roll(19, -11, 10) + roll(-9, -21, 6) + roll(10, -21, -6) +
          arm(rose, skin, [-24, -40, -44, -22, -34, -6]) + arm(rose, skin, [24, -40, 44, -22, 34, -6]) }
    }
    case 'teyze': {
      const skin = '#D99A6C', dress = '#F08A3C', sock: Sock = { base: '#FFE9A8', mark: C.grass, kind: 'stripe' }
      const melon = '#2F8F4E'
      return { ...base, skin, sleeve: dress, glass: [-2, -45],
        torso: torso(dress) + dot(-14, -30, 4, WHITE) + dot(14, -34, 4, WHITE),
        legs: legs(dress, sock), soles: soles(sock),
        skull: cut.path('M-31 -6C-36 18 -30 28 -21 28H21C30 28 36 18 31 -6Z', '#2E2230', { sh: 2 }) + skullOf(skin, 29),
        hat: `<g class="hat">${cut.path('M-21 -15C-22 -42 22 -42 21 -15Z', '#F1D487', { sh: 0 })}${cut.ellipse(0, -15, 43, 9.5, '#F6DE9C', { sh: 3 })}${line('M-20 -20Q0 -14 20 -20', C.rose, 6)}</g>`,
        front: cut.circle(0, -6, 27, melon, { sh: 4 }) +
          line('M-14 -28Q-24 -6 -14 16M0 -32V20M14 -28Q24 -6 14 16', darken(melon, 0.32), 5) +
          `<g transform="translate(5 -14)">${shape('M-15 -9L15 -11L2 15Z', '#FFF3E4')}${shape('M-10.500 -6.500L10.500 -8L1.500 10Z', '#E9483F')}${dot(-3, -3, 1.700, C.ink)}${dot(4, -3.500, 1.700, C.ink)}${dot(1, 3, 1.700, C.ink)}</g>` +
          arm(dress, skin, [-24, -40, -44, -22, -27, 2]) + arm(dress, skin, [24, -40, 44, -22, 27, 2]) }
    }
    case 'eniste': {
      const skin = '#F9D3B5', suit = '#2D3A74', sock: Sock = { base: '#9A5BC4', mark: C.lemon, kind: 'dot', hole: true }
      return { ...base, skin, sleeve: suit,
        torso: torso(suit) + shape('M-13 -52L0 -14L13 -52Q0 -57 -13 -52Z', WHITE) + dot(0, 0, 3, C.lemon),
        legs: legs(darken(suit, 0.2), sock), soles: soles(sock),
        skull: skullOf(skin) + dot(-29, 2, 6, skin) + dot(29, 2, 6, skin),
        hat: `<g class="hat">${shape('M-30 -4C-34 -30 -12 -40 10 -35C28 -32 32 -18 30 -4C26 -14 22 -18 12 -19C-2 -20 -14 -20 -18 -21C-22 -18 -26 -14 -30 -4Z', '#1F1B2E')}${line('M-14 -31Q4 -34 20 -26', '#54506E', 3)}</g>` + line('M-9 14Q-4 11 0 13Q4 11 9 14', '#1F1B2E', 3.5),
        // The biggest bow tie in the family.
        front: cut.path('M0 -46L-25 -58Q-30 -46 -25 -33L0 -44L25 -33Q30 -46 25 -58Z', C.tomato, { sh: 3 }) + [[-18, -50], [-17, -41], [18, -50], [17, -41]].map(([x, y]) => dot(x, y, 2.6, WHITE)).join('') + dot(0, -45, 6.5, darken(C.tomato, 0.2)) +
          arm(suit, skin, LEFT) + arm(suit, skin, [24, -40, 42, -20, 14, -18]),
        hatDrop: 24 }
    }
    case 'abi': {
      const skin = '#B97A4B', shirt = '#2F8F6B', ball = '#EE7B30', sock: Sock = { base: WHITE, mark: C.tomato, kind: 'stripe' }
      return { ...base, skin, sleeve: shirt, headY: -98,
        torso: torso(shirt, 24) + line('M-25 -36V8M25 -36V8', WHITE, 4) + shape('M-9 -80L0 -66L9 -80Z', skin) + starMark(-8, -42),
        legs: legs(skin, sock), soles: soles(sock),
        skull: cut.path('M-31 -2C-36 -38 -14 -47 0 -46C14 -47 36 -38 31 -2Z', '#2A1C20', { sh: 2 }) + skullOf(skin, 29),
        hat: `<g class="hat">${shape('M-29 -10Q0 -24 29 -10L29.500 -2Q0 -15 -29.500 -2Z', C.tomato)}</g>`,
        front: arm(shirt, skin, [-25, -58, -42, -26, -23, -12]) + arm(shirt, skin, [25, -58, 46, -30, 30, -16]) +
          cut.circle(19, -24, 19, ball, { sh: 4 }) + line('M0 -24H38M19 -43V-5M7 -39Q18 -24 7 -9M31 -39Q20 -24 31 -9', darken(ball, 0.4), 2.4) }
    }
    case 'dalgic': {
      const skin = '#F1C29B', suit = '#39476E', zest = '#FF9C33'
      const fin = (k: number) => cut.path(`M${k * 14 - 7} 26H${k * 14 + 7}L${k * 14 + k * 4 + 17} 56Q${k * 14 + k * 4} 62 ${k * 14 + k * 4 - 17} 56Z`, zest, { sh: 3 }) + line(`M${k * 16} 36V52M${k * 16 - 7} 40L${k * 16 - 10} 52M${k * 16 + 7} 40L${k * 16 + 10} 52`, darken(zest, 0.2), 2.6)
      return { ...base, skin, sleeve: suit,
        back: cut.rect(-31, -46, 16, 44, 8, C.lemon, { sh: 2 }) + cut.rect(15, -46, 16, 44, 8, C.lemon, { sh: 2 }),
        torso: torso(suit) + line('M-18 -46L-4 -10M18 -46L4 -10', zest, 5) + cut.circle(0, -8, 8, WHITE, flat) + line('M0 -8L4 -12', C.tomato, 2.5),
        legs: cut.stroke('M-14 4V26M14 4V26', suit, 18, { sh: 3 }) + fin(-1) + fin(1),
        soles: [-1, 1].map(k => `<g transform="translate(${k * 17} -18) rotate(${k * 10})">${cut.path('M-7 22H7L17 -16Q0 -26 -17 -16Z', zest, { sh: 4 })}${line('M0 10V-14M-5 6L-9 -11M5 6L9 -11', darken(zest, 0.2), 3)}</g>`).join(''),
        skull: cut.circle(0, -2, 34, suit, { sh: 3 }) + `<ellipse cx="0" cy="3" rx="27" ry="26" fill="${skin}"/>`,
        // The mask is his hat: it slides over the eyes, too.
        hat: `<g class="hat">${line('M36 -44Q44 -44 40 -20Q38 2 30 16', zest, 7)}${line('M36 -44H35', C.tomato, 9)}<rect x="-25" y="-16" width="50" height="25" rx="12" fill="#BDEBF5" opacity=".45"/><rect x="-25" y="-16" width="50" height="25" rx="12" fill="none" stroke="${zest}" stroke-width="5"/>${line('M-17 -9L-12 -12', '#fff', 3)}</g>`,
        front: arm(suit, skin, LEFT) + arm(suit, skin, RIGHT), hatDrop: 0 }
    }
    case 'nil': {
      const skin = '#F6C9A4', dress = '#F6C33C', shell = '#4FA35A', hair = '#5C2F22', sock: Sock = { base: C.mint, mark: C.teal, kind: 'zig' }
      return { ...base, skin, sleeve: '#FF8A70',
        torso: torso('#FF8A70') + shape('M-16 -34H16L24 13H-24Z', dress) + line('M-14 -50L-14 -32M14 -50L14 -32', dress, 5) + dot(-14, -32, 3, WHITE) + dot(14, -32, 3, WHITE),
        legs: legs('#4A78B5', sock), soles: soles(sock),
        skull: cut.path('M-30 2C-42 6 -44 24 -36 34C-30 28 -26 18 -26 8ZM30 2C42 6 44 24 36 34C30 28 26 18 26 8Z', hair, { sh: 2 }) + dot(-36, 24, 5, C.tomato) + dot(36, 24, 5, C.tomato) + skullOf(skin),
        // The turtle has lived up there since spring.
        hat: shape('M-30 -2C-34 -28 -14 -33 0 -33C14 -33 34 -28 30 -2C22 -14 14 -17 0 -17C-14 -17 -22 -14 -30 -2Z', hair) +
          `<g class="hat">${line('M-13 -33V-28M11 -33V-28', '#7CC36A', 6)}${cut.path('M20 -36C28 -48 42 -44 40 -35C39 -30 30 -29 20 -32Z', '#7CC36A', { sh: 0 })}${dot(33, -39, 2.3, C.ink)}${cut.path('M-24 -32C-24 -60 22 -60 23 -32Z', shell, { sh: 3 })}${shape('M-6 -51L6 -51L10 -42L0 -36L-10 -42Z', lighten(shell, 0.3))}${line('M-17 -44L-10 -42M17 -44L10 -42M0 -36V-33', lighten(shell, 0.3), 3)}</g>`,
        front: arm('#FF8A70', skin, LEFT) + arm('#FF8A70', skin, RIGHT) }
    }
    case 'komsu': {
      const skin = '#F9D3B5', pj = '#A9CDEB', sock: Sock = { base: '#EFE3CC', mark: '#7A8FB8', kind: 'dot' }
      return { ...base, skin, sleeve: pj, glass: [-6, -36],
        torso: torso(pj) + line('M-18 -48V8M18 -48V8M-6 -52V10M6 -52V10', '#6F9CCB', 3.5) + dot(0, -38, 3, WHITE) + dot(0, -22, 3, WHITE),
        legs: legs(pj, sock), soles: soles(sock),
        skull: skullOf(skin) + shape('M-29 -4C-35 0 -34 12 -27 14ZM29 -4C35 0 34 12 27 14Z', '#C9A06E'),
        hat: `<g class="hat">${cut.path('M-30 -8C-30 -36 -8 -46 14 -40C36 -34 44 -14 40 6C32 -8 24 -12 10 -14Z', '#6F9CCB', { sh: 3 })}${line('M-18 -31L-12 -14M0 -40L4 -16M18 -36L16 -18', WHITE, 4)}${cut.path('M-32 -5Q0 -22 31 -8L30 -15Q0 -29 -33 -13Z', WHITE, { sh: 0 })}${cut.circle(41, 10, 8, WHITE, { sh: 2 })}</g>`,
        // An empty sugar bowl, held out with both hands.
        front: arm(pj, skin, [-24, -40, -42, -16, -24, -8]) + arm(pj, skin, [24, -40, 42, -16, 24, -8]) +
          cut.path('M-23 -22H23C23 2 10 7 0 7C-10 7 -23 2 -23 -22Z', C.tomato, { sh: 4 }) + `<ellipse cx="0" cy="-22" rx="23" ry="7" fill="${WHITE}"/><ellipse cx="0" cy="-21" rx="18" ry="4.500" fill="#C9B9A6"/>` + line('M8 -21L21 -38', '#8FA3AD', 4) + [-12, 0, 12].map(x => dot(x, -7, 3, WHITE)).join('') }
    }
    case 'ikiz': {
      const skin = '#F6C9A4', kid = (x: number, coat: string) => `<g transform="translate(${x} 0)">${cut.path('M-10 -34Q0 -38 10 -34Q17 -20 17 4Q17 12 9 12H-9Q-17 12 -17 4Q-17 -20 -10 -34Z', coat, { sh: 3 })}${line('M0 -30V8', darken(coat, 0.2), 2.5)}</g>`
      const hat = (cap: string, bob: string) => `<g class="hat">${cut.path('M-20 -5C-21 -28 21 -28 20 -5Z', cap, { sh: 0 })}${line('M-19 -4Q0 -11 19 -4', lighten(cap, 0.35), 7)}${cut.circle(0, -27, 8, bob, { sh: 2 })}</g>`
      return { ...base, skin, sleeve: C.ocean, headY: -54, glass: [0, -30], hatDrop: 11,
        torso: kid(-17, C.tomato) + kid(17, C.ocean),
        legs: [-25, -9, 9, 25].map((x, i) => cut.stroke(`M${x} 4V22`, i < 2 ? C.ocean : C.tomato, 11, { sh: 2 }) + line(`M${x} 24V34`, i % 2 ? C.lemon : C.mint, 10) + `<ellipse cx="${x + (i % 2 ? 2 : -2)}" cy="37" rx="7" ry="5.500" fill="${i % 2 ? C.lemon : C.mint}"/>`).join(''),
        soles: [-26, -10, 10, 26].map((x, i) => cut.ellipse(x, -14, 8, 13, i % 2 ? C.lemon : C.mint, { sh: 3 }) + line(`M${x - 4} -14H${x + 4}`, C.tomato, 3)).join(''),
        skull: `<g transform="translate(-18 0)">${skullOf(skin, 20)}</g><g transform="translate(18 3)">${skullOf(skin, 20)}</g>`,
        hat: `<g transform="translate(-18 0)">${hat(C.tomato, C.lemon)}</g><g transform="translate(18 3)">${hat(C.ocean, C.pink)}</g>`,
        front: line('M-4 -16Q0 -10 4 -16', skin, 9) }
    }
    case 'yenge': {
      const skin = '#EDB68A', plum = '#7C3E8C', skirt = '#E2508A', sock: Sock = { base: C.lemon, mark: plum, kind: 'dot' }
      const dots = [[-54, -8], [-38, 14], [-34, -22], [-14, 2], [-10, 24], [14, -14], [22, 16], [42, -18], [50, 8]] as const
      return { ...base, skin, sleeve: plum, headY: -84,
        torso: cut.path('M-17 -58Q0 -64 17 -58Q26 -44 24 -18H-24Q-26 -44 -17 -58Z', plum, { sh: 4 }),
        legs: legs(plum, sock), soles: soles(sock, 27, -24),
        skull: skullOf(skin),
        hat: `<g class="hat">${cut.path('M8 -30C10 -66 40 -74 52 -56C40 -58 44 -44 34 -42C30 -34 20 -30 8 -26Z', C.mint, { sh: 3 })}${line('M14 -32Q24 -50 42 -57', darken(C.mint, 0.25), 2.5)}${cut.path('M-24 -16C-24 -40 24 -40 24 -16Z', plum, { sh: 0 })}${cut.ellipse(0, -16, 38, 8, lighten(plum, 0.12), { sh: 3 })}${cut.circle(12, -24, 6, C.lemon, flat)}</g>` + dot(-29, 14, 4, C.lemon) + dot(29, 14, 4, C.lemon),
        front: `<g class="skirt">${cut.path(blob(72, 38, 12, 0.055, 5), skirt, { sh: 6 })}${shape(smooth([[-56, -18], [-20, -32], [24, -32], [40, -26], [0, -20], [-40, -8]]), lighten(skirt, 0.18))}${dots.map(([x, y]) => dot(x, y, 6.5, WHITE)).join('')}</g>` + arm(plum, skin, [-20, -48, -48, -40, -36, -28]) + arm(plum, skin, [20, -48, 48, -40, 34, -26]),
        glass: [-36, -40] }
    }
    case 'babaanne': {
      const skin = '#F6C9A4', wool = '#B79BDD', sock: Sock = { base: '#E4D6F7', mark: C.grape, kind: 'zig' }
      return { ...base, skin, sleeve: wool,
        torso: torso(wool) + shape('M-9 -53Q0 -46 9 -53L6 13H-6Z', '#FFF1D6') + [-34, -18, -2].map(y => dot(-11, y, 3, WHITE)).join('') + line('M-31 -2Q-20 4 -12 2M31 -2Q20 4 12 2', darken(wool, 0.15), 3),
        legs: legs('#6E6A8F', sock), soles: soles(sock),
        skull: cut.circle(0, -36, 15, '#F1EDE8', { sh: 3 }) + cut.path(blob(34, 32, 10, 0.05, 2), '#F1EDE8', { sh: 3 }) + skullOf(skin, 28),
        hat: `<g class="hat">${shape('M-29 -4C-34 -30 -12 -35 0 -35C12 -35 34 -30 29 -4C24 -16 12 -21 0 -22C-12 -21 -24 -16 -29 -4Z', '#FBF8F3')}</g>` +
          `<g fill="none" stroke="${C.grape}" stroke-width="2.600"><circle cx="-13.500" cy="-3" r="10.500"/><circle cx="13.500" cy="-3" r="10.500"/><path d="M-3 -4Q0 -6 3 -4"/></g>`,
        front: arm(wool, skin, LEFT) + arm(wool, skin, RIGHT), hatDrop: 18 }
    }
  }
}
const starMark = (x: number, y: number) => `<g transform="translate(${x + 8} ${y})">${line('M-7 -7L7 7M7 -7L-7 7', C.lemon, 5)}</g>`

const cache = new Map<Kind, Look>()
export function lookOf(kind: Kind): Look {
  let l = cache.get(kind)
  if (!l) cache.set(kind, (l = make(kind)))
  return l
}

/** `hat` pulls the hat down over the eyes. */
export interface Expression { mood: Mood; look?: [number, number]; squashed?: boolean; hat?: boolean }
/** The face (or both faces of the twins). `squashed` puffs the cheeks out, as between two relatives. */
export function faceOf(kind: Kind, e: Expression): string {
  const at = (x: number, y: number, size: number, mood: Mood) => {
    const puff = e.squashed ? [-1, 1].map(s => `<ellipse cx="${s * 21 * (size / 0.62)}" cy="${7 * (size / 0.62)}" rx="${9.5 * (size / 0.62)}" ry="${8 * (size / 0.62)}" fill="${CHEEK}"/>`).join('') : ''
    return `<g transform="translate(${x + (e.look?.[0] ?? 0) * 3} ${y})">${puff}${face(mood, size, { cheeks: e.squashed ? false : CHEEK, look: e.look })}</g>`
  }
  if (kind === 'ikiz') return at(-18, 4, 0.43, e.mood) + at(18, 7, 0.43, e.mood === 'smile' ? 'joy' : e.mood)
  return at(0, 4, 0.62, e.mood)
}
/** One flat picture of somebody, for the glass and the tile. `blank` leaves out the face. */
export function portrait(kind: Kind, o: Partial<Expression> & { legs?: boolean; glass?: boolean; blank?: boolean } = {}): string {
  const l = lookOf(kind), cup = o.glass === false ? '' : `<g class="cup" transform="translate(${l.glass[0]} ${l.glass[1]})">${teaGlass()}</g>`
  const head = l.skull + (o.blank ? '' : faceOf(kind, { mood: 'smile', ...o })) + l.hat
  return `${l.back}${l.torso}${o.legs === false ? '' : l.legs}<g transform="translate(0 ${l.headY})">${head}</g>${l.front}${cup}`
}

/** An arm that points to the right, from the shoulder at 0,0. */
export const pointingArm = (kind: Kind): string => {
  const { sleeve, skin } = lookOf(kind)
  return cut.stroke('M0 0Q14 10 26 2', sleeve, 13, { sh: 3 }) + cut.stroke('M30 1H44', skin, 7, { sh: 2 }) + `<circle cx="30" cy="1" r="8" fill="${skin}"/>`
}
/** Babaanne on her feet behind the sofa, in her long skirt. Feet at y 60; her right hand (22, -14) holds the pot. */
export function standingBabaanne(): string {
  const l = lookOf('babaanne'), skirt = '#7A5C96'
  return `<g>${cut.ellipse(-13, 58, 14, 7, C.rose, { sh: 2 })}${cut.ellipse(13, 58, 14, 7, C.rose, { sh: 2 })}</g>` +
    cut.path('M-26 -8H26Q36 26 38 52Q0 62 -38 52Q-36 26 -26 -8Z', skirt, { sh: 4 }) + line('M-32 40Q0 49 32 40', lighten(skirt, 0.25), 4) + l.torso +
    cut.path('M-17 -30H17L22 34Q0 42 -22 34Z', WHITE, { sh: 2 }) + `<rect x="-11" y="4" width="22" height="16" rx="5" fill="#EADBC4"/>`
}

// ------------------------------------------------------------------------------------------ Dede

const DEDE = { skin: '#EDB68A', cap: '#6B5B4E', knit: '#8E9B5B', trousers: '#5B5470' }
/** Dede's head, asleep, centre 0,0. `.tache` lifts with every snore, `.bubble` grows from his nose. */
const dedeHead = (awake = false): string => {
  const eyes = awake
    ? `<circle cx="-13" cy="-1" r="4.800" fill="${C.ink}"/><circle cx="-11.500" cy="-2.500" r="1.600" fill="#fff"/>` + line('M8 -1Q13 4 19 -1', C.ink, 3)
    : line('M-19 -1Q-13 4 -8 -1M8 -1Q13 4 19 -1', C.ink, 3)
  return `<g class="bubble" transform="translate(9 9) scale(0)"><circle cx="13" cy="-9" r="15" fill="#CFEFF6" opacity=".85"/><circle cx="8" cy="-14" r="4" fill="#fff"/></g>
  ${dot(-29, 4, 6, DEDE.skin)}${dot(29, 4, 6, DEDE.skin)}${cut.circle(0, 0, 30, DEDE.skin, { sh: 3 })}
  ${shape('M-30 -4C-33 8 -30 14 -25 15C-26 8 -26 2 -25 -5ZM30 -4C33 8 30 14 25 15C26 8 26 2 25 -5Z', WHITE)}
  <g class="lids">${eyes}</g><ellipse cx="-20" cy="9" rx="5.500" ry="4" fill="${CHEEK}"/><ellipse cx="20" cy="9" rx="5.500" ry="4" fill="${CHEEK}"/>
  <ellipse cx="0" cy="17" rx="5" ry="4" fill="#8c2f45"/>${dot(0, 5, 6, darken(DEDE.skin, 0.09))}${moustache(WHITE, 13, 1.05)}
  ${cut.path('M-32 -10C-34 -34 -8 -40 8 -38C28 -36 36 -22 33 -10C20 -16 -10 -18 -32 -10Z', DEDE.cap, { sh: 0 })}${cut.path('M-33 -9C-26 -18 14 -20 30 -12C18 -8 -14 -6 -33 -9Z', darken(DEDE.cap, 0.25), { sh: 2 })}${line('M-10 -30L14 -31M-18 -23L24 -24', lighten(DEDE.cap, 0.18), 2.5)}`
}
export type DedePose = 'sit' | 'curl' | 'flat' | 'drape' | 'lounge'
/** Where his head lies in each pose: x, y, tilt and size. Whatever lands on his cap asks here, too. */
export function dedeHeadAt(pose: DedePose, w: number): { x: number; y: number; rot: number; k: number } {
  switch (pose) {
    case 'sit': return { x: 5, y: -76, rot: 13, k: 1 }
    case 'curl': return { x: -14, y: -44, rot: -16, k: 0.94 }
    case 'flat': return { x: 28 - Math.max(120, w) / 2, y: -30, rot: -74, k: 0.92 }
    case 'drape': return { x: -46, y: 26, rot: -24, k: 0.9 }
    case 'lounge': return { x: -w, y: -101, rot: -13, k: 1 }
  }
}
/**
 * Asleep in every pose. `sit`: on the pouf, sitting on y 0. `curl`: a bundle for one cushion, `flat`:
 * stretched out over `w` units, both lying on y 0. `drape`: hung over the arm of the sofa like a coat.
 * `lounge`: king of a sofa that is too small for him, his seat on y 0, his head `w` units to the left on
 * one arm and his legs dangling over the other.
 */
export function dedeArt(pose: DedePose, w = 90, awake = false): string {
  const { skin, knit, trousers } = DEDE, at = dedeHeadAt(pose, w), head = `<g class="head" transform="translate(${at.x} ${at.y}) rotate(${at.rot}) scale(${at.k})">${dedeHead(awake)}</g>`
  const sock = (x: number, y: number, r: number) => `<g transform="translate(${x} ${y}) rotate(${r})">${cut.path('M-7 -9H7V2Q16 3 16 9Q16 13 10 13H-7Z', '#D9614C', { sh: 2 })}${line('M-6 -5H6', WHITE, 3)}</g>`
  switch (pose) {
    case 'sit':
      return cut.stroke('M-16 -8L-26 22M16 -8L26 22', trousers, 19, { sh: 3 }) + sock(-28, 34, 0) + sock(28, 34, 0) +
        cut.path('M-20 -56Q0 -64 20 -56Q34 -34 33 -4Q33 8 18 8H-18Q-33 8 -33 -4Q-34 -34 -20 -56Z', knit, { sh: 5 }) + line('M0 -56V2', darken(knit, 0.2), 3) + [-40, -24, -8].map(y => dot(-6, y, 2.6, WHITE)).join('') +
        cut.stroke('M-26 -44Q-42 -16 -8 -12M26 -44Q42 -16 8 -12', lighten(knit, 0.08), 13, { sh: 2 }) + dot(-6, -12, 7, skin) + dot(6, -12, 7, skin) + head
    case 'curl':
      return cut.path('M-42 -4C-46 -40 -20 -58 6 -56C34 -54 46 -30 42 -4Q40 2 30 2H-32Q-40 2 -42 -4Z', knit, { sh: 5 }) +
        cut.path('M42 -6C44 -34 24 -40 10 -30C-2 -22 0 -6 10 0H34Q41 0 42 -6Z', trousers, { sh: 3 }) + sock(10, -10, 0) +
        cut.stroke('M-24 -26Q-6 -8 12 -18', lighten(knit, 0.1), 13, { sh: 2 }) + dot(13, -18, 7, skin) + head
    case 'flat': {
      const r = Math.max(120, w) / 2
      return cut.rect(-r + 30, -40, r * 1.1, 42, 20, knit, { sh: 5 }) + cut.stroke(`M${r * 0.1} -18H${r - 26}`, trousers, 32, { sh: 4 }) + line(`M${r * 0.1} -17H${r - 30}`, darken(trousers, 0.2), 3) +
        sock(r - 14, -26, -90) + sock(r - 14, -8, -90) + cut.stroke(`M${-r + 50} -32Q${-r + 78} -14 ${-r + 100} -30`, lighten(knit, 0.1), 13, { sh: 2 }) + dot(-r + 101, -30, 7, skin) + head
    }
    case 'lounge': {
      // The farther his head is away, the farther his knees reach on the other side.
      const knee = 50 + w * 0.42, top = w * 0.28 - 113, leg = (x: number, y: number) => cut.stroke(`M6 -20L${knee + x - 14} ${y}Q${knee + x} ${y - 10} ${knee + x + 8} ${y + 6}L${knee + x + 15} ${y + 40}`, trousers, 25, { sh: 4 }) + sock(knee + x + 17, y + 53, 14)
      return leg(24, top + 7) + leg(0, top) +
        cut.path(`M${-w + 1} -88C${-w + 20} -100 ${-w + 44} -92 4 -70C30 -56 42 -34 34 -14C28 4 6 10 -12 4C${-w + 20} -8 ${-w - 6} -52 ${-w + 1} -88Z`, knit, { sh: 5 }) +
        cut.stroke(`M${-w + 16} -66Q${-w + 10} -20 ${-w + 22} 16`, lighten(knit, 0.08), 14, { sh: 3 }) + dot(-w + 23, 20, 8, skin) +
        cut.stroke(`M${-w + 34} -78Q${-w * 0.4 + 26} -76 10 -44`, lighten(knit, 0.08), 13, { sh: 2 }) + dot(11, -40, 7.5, skin) + head
    }
    case 'drape':
      return cut.path('M-52 6C-58 -26 -28 -40 0 -40C32 -40 60 -24 54 14C50 22 38 20 36 8C10 -4 -14 -4 -34 10C-40 18 -50 16 -52 6Z', knit, { sh: 5 }) +
        cut.stroke('M44 2C54 22 52 44 50 62', trousers, 22, { sh: 3 }) + sock(50, 76, 6) + head
  }
}
