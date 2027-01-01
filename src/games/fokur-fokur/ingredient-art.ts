import { C, cut, darken, face, lighten, mix, type Mood } from '../../kit'
import { P, SOUP } from './palette'

export const VEGETABLES = ['pea', 'carrot', 'tomato'] as const
export const RASCALS = ['trumpet', 'top', 'ice', 'balloon', 'feather'] as const
export type Vegetable = (typeof VEGETABLES)[number]
export type Rascal = (typeof RASCALS)[number]
export type Kind = Vegetable | Rascal
export const KINDS: readonly Kind[] = [...VEGETABLES, ...RASCALS]
export const isRascal = (k: Kind): k is Rascal => (RASCALS as readonly Kind[]).includes(k)

const flat = (d: string, fill: string, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`
const dot = (x: number, y: number, r: number, fill: string, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`
const line = (d: string, colour: string, w: number, more = '') => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`

const BRASS = '#F3B62E', TOP = '#7E57C2', BALLOON = '#EE5A92', FEATHER = '#3C8FDD'
/** The main colour of each, for sparkles and ribbons. */
export const TINT: Record<Kind, string> = { pea: SOUP.pea, carrot: SOUP.carrot, tomato: SOUP.tomato, trumpet: BRASS, top: TOP, ice: P.ice, balloon: BALLOON, feather: FEATHER }

interface Design {
  body: string
  /** Middle and size of the face. */
  face: [number, number, number]
  /** How far above its middle the elastic is tied. */
  top: number
  /** What lies over the face. */
  over?: string
}
const leaf = (x: number, y: number, rot: number, h: number, c: string) => `<path d="M0 0C${-h * 0.42} ${-h * 0.35} ${-h * 0.3} ${-h * 0.9} 0 ${-h}C${h * 0.3} ${-h * 0.9} ${h * 0.42} ${-h * 0.35} 0 0Z" fill="${c}" transform="translate(${x} ${y}) rotate(${rot})"/>`

const DESIGN: Record<Kind, Design> = {
  // Three peas in one bed; the two outer ones only peep.
  pea: {
    body: `<g transform="rotate(-9)">${line('M55 -10C74 -18 78 -38 66 -44C56 -48 50 -38 58 -34', '#4F7F22', 5)}
      ${cut.path('M-66 -10C-60 30 -30 42 0 42C32 42 60 28 64 -10C54 -32 26 -38 0 -38C-28 -38 -56 -32 -66 -10Z', '#6FA531')}
      ${flat('M-54 -6C-46 20 -24 29 0 29C26 29 46 18 53 -6C42 -21 22 -26 0 -26C-24 -26 -44 -21 -54 -6Z', '#47701F')}
      ${dot(-33, 0, 20, '#8FC94A')}${dot(33, 0, 20, '#8FC94A')}${dot(0, 1, 27, '#A4DB5E')}
      ${dot(-39, -7, 5, '#C5EC8E')}${dot(27, -8, 5, '#C5EC8E')}${dot(-9, -14, 7, '#D0F2A0')}
      ${[-39, -28, 28, 39].map(x => dot(x, 0, 3.4, C.ink)).join('')}${line('M-37 9Q-34 12 -31 9M31 9Q34 12 37 9', C.ink, 3)}
      ${flat('M-66 -12C-78 -18 -84 -28 -82 -34C-72 -34 -62 -28 -58 -20Z', '#4F7F22')}</g>`,
    face: [0, 4, 0.56], top: 36,
  },
  // A carrot with legs.
  carrot: {
    body: leaf(-6, -40, -34, 34, '#3F8B3F') + leaf(6, -40, 32, 34, '#3F8B3F') + leaf(0, -38, 0, 44, '#5BAE4C') +
      cut.path('M-39 -18C-42 -42 -20 -50 0 -46C20 -50 42 -42 39 -18C37 6 32 26 30 48C28 62 12 62 9 48L3 31Q0 26 -3 31L-9 50C-12 64 -28 62 -30 47C-33 24 -37 6 -39 -18Z', SOUP.carrot) +
      flat('M39 -18C37 6 32 26 30 48C28 62 12 62 9 48L6 39C22 34 28 -4 25 -45C36 -42 41 -32 39 -18Z', '#D66F14') +
      line('M-36 22H-25M-33 34H-26M24 24H33M25 37H31', '#C25F0E', 4) + flat('M-29 -26C-30 -36 -21 -41 -12 -40C-20 -36 -24 -32 -25 -24Z', '#FFC078'),
    face: [0, -6, 0.72], top: 66,
  },
  tomato: {
    body: cut.path('M0 -33C18 -46 54 -38 53 4C51 38 26 49 0 49C-26 49 -51 38 -53 4C-54 -38 -18 -46 0 -33Z', SOUP.tomato) +
      flat('M40 -32C50 -24 54 -12 53 4C51 38 26 49 0 49C-14 49 -27 46 -37 38C10 42 42 20 40 -32Z', '#B52320') +
      flat('M-41 -4C-43 -18 -34 -27 -22 -28C-31 -21 -34 -14 -34 -3C-34 2 -40 2 -41 -4Z', '#FF9A84') +
      cut.path('M0 -36C-10 -46 -28 -44 -34 -36C-26 -36 -20 -34 -18 -24C-12 -26 -8 -28 0 -20C8 -28 12 -26 18 -24C20 -34 26 -36 34 -36C28 -44 10 -46 0 -36Z', '#4E9A3A', { sh: 3 }) +
      line('M0 -36C2 -48 8 -54 18 -54', '#3C7A2C', 7),
    face: [0, 10, 0.86], top: 44,
  },
  trumpet: {
    body: `<g transform="rotate(-10)">${cut.stroke('M-60 -12H8M-26 -12C-44 -12 -44 38 -24 38H16C36 38 36 -2 20 -6', '#D18F12', 12)}
      ${flat('M-24 -12H14C28 -8 30 32 14 34H-22C-38 32 -38 -8 -24 -12Z', '#FFD872')}
      ${[-22, -6, 10].map(x => `<rect x="${x - 5}" y="-34" width="10" height="20" rx="3" fill="#D18F12"/><rect x="${x - 7}" y="-43" width="14" height="12" rx="5" fill="${P.raspberry}"/>`).join('')}
      ${cut.path('M-4 -22C22 -22 36 -34 48 -54C58 -58 62 -36 62 -12C62 12 58 34 48 30C36 10 22 0 -4 -2Z', BRASS)}
      ${flat('M0 -18C24 -19 36 -29 46 -45C42 -26 30 -12 0 -12Z', '#FFE49A')}
      <ellipse cx="53" cy="-12" rx="11" ry="42" fill="#FFD872"/><ellipse cx="55" cy="-12" rx="7" ry="33" fill="#8A4F0C"/>
      ${cut.path('M-58 -20L-72 -23Q-76 -12 -72 -1L-58 -4Z', '#D18F12', { sh: 3 })}</g>`,
    face: [-5, 14, 0.66], top: 44,
  },
  top: {
    body: cut.rect(-5, -66, 10, 34, 5, '#F7C948', { sh: 3 }) + cut.circle(0, -66, 9, C.tomato, { sh: 3 }) +
      cut.path('M0 64L-9 42C-42 30 -56 8 -54 -10C-52 -30 -28 -38 0 -38C28 -38 52 -30 54 -10C56 8 42 30 9 42Z', TOP) +
      flat('M-54 -14C-52 -30 -28 -38 0 -38C28 -38 52 -30 54 -14C34 -24 -34 -24 -54 -14Z', '#F7C948') + flat('M-43 21C-18 34 18 34 43 21C36 31 24 38 9 42H-9C-24 38 -36 31 -43 21Z', '#F7C948') +
      flat('M54 -14C57 8 42 30 24 37C40 20 42 -4 38 -19Z', '#5F3DA0') + flat('M-9 42H9L0 64Z', '#8E95A8') + flat('M-46 -8C-46 0 -42 8 -37 13C-40 4 -41 -2 -40 -10Z', '#B79AE6'),
    face: [0, 1, 0.78], top: 72,
  },
  // Ice that wears a scarf.
  ice: {
    body: cut.path('M-46 -32Q-46 -40 -38 -43L-10 -54Q0 -58 10 -55L44 -45Q52 -42 52 -34V28Q52 36 45 40L20 51Q12 54 4 52L-38 42Q-46 40 -46 31Z', P.ice) +
      flat('M-46 -32Q-46 -40 -38 -43L-10 -54Q0 -58 10 -55L44 -45Q52 -42 50 -37L22 -27Q14 -24 6 -26Z', '#E6F8FE') + flat('M52 -36V28Q52 36 45 40L20 51Q17 52 15 52L16 -25Q20 -26 22 -27Z', P.iceDark) +
      line('M-36 -20V2M-36 12V16', '#fff', 6, 'opacity=".9"') + dot(40, -14, 4, '#CDEFFA') + dot(34, 2, 3, '#CDEFFA'),
    face: [-15, -4, 0.66], top: 52,
    over: cut.path('M-50 18C-28 30 12 36 54 20L55 36C16 50 -28 46 -50 34Z', C.marigold, { sh: 3 }) + cut.path('M-34 34L-14 38L-18 68L-26 63L-32 69L-37 62L-43 64Z', C.marigold, { sh: 3 }) + line('M-38 52L-18 55', '#E08E12', 5) + line('M10 33L12 44M28 30L31 41', '#E08E12', 5),
  },
  balloon: {
    body: line('M0 52C10 60 -10 66 0 76', '#fff', 4) + cut.path('M-9 54L0 42L9 54Q0 59 -9 54Z', '#C53A72', { sh: 3 }) +
      cut.path('M0 -58C34 -58 48 -34 46 -8C43 24 20 44 0 47C-20 44 -43 24 -46 -8C-48 -34 -34 -58 0 -58Z', BALLOON) +
      flat('M28 -50C42 -40 47 -24 46 -8C43 24 20 44 0 47C-8 46 -16 42 -23 37C14 32 34 -4 28 -50Z', '#CF3F78') + `<ellipse cx="-25" cy="-32" rx="8" ry="13" fill="#FFB6D1" transform="rotate(28 -25 -32)"/>`,
    face: [0, -6, 0.82], top: 56,
  },
  feather: {
    body: `<g transform="rotate(20)">${cut.path('M-4 48C-20 46 -32 34 -35 18L-24 20L-38 2C-41 -20 -36 -44 -22 -62L-15 -52L-15 -69C-6 -79 6 -86 22 -90C36 -74 40 -50 37 -28L26 -32L36 -14C34 8 28 28 18 40L12 32L11 46C6 49 0 50 -4 48Z', FEATHER)}
      ${flat('M22 -90C36 -74 40 -50 37 -28L26 -32L36 -14C34 8 28 28 18 40L12 32L11 46C6 49 0 50 -4 48C2 10 14 -40 22 -90Z', '#86C3F4')}
      ${cut.path('M-18 42C-28 44 -30 54 -22 58C-28 66 -16 74 -8 68C0 74 12 68 8 60C18 56 16 44 6 43C-2 38 -10 38 -18 42Z', '#F4F8FF', { sh: 3 })}
      ${line('M21 -84C14 -40 4 10 -10 92', P.linen, 6)}${line('M-29 -10L-3 12M-27 -36L2 -14', '#2A74BE', 3.5)}</g>`,
    face: [0, -10, 0.72], top: 70,
  },
}

/** Its own face: frozen ones chatter with their teeth. */
function expression(kind: Kind, mood: Mood | 'squint' | 'brr', look: [number, number]): string {
  const [x, y, s] = DESIGN[kind].face, at = (m: string) => `<g transform="translate(${x} ${y})">${m}</g>`
  if (mood === 'brr') return at(`<g transform="scale(${s})">${dot(-22, -6, 6.5, C.ink)}${dot(22, -6, 6.5, C.ink)}${dot(-20, -8, 2, '#fff')}${dot(24, -8, 2, '#fff')}${line('M-13 12L-7 6L-1 12L5 6L11 12', C.ink, 4.5)}<ellipse cx="-36" cy="6" rx="8" ry="5.5" fill="${C.sky}"/><ellipse cx="36" cy="6" rx="8" ry="5.5" fill="${C.sky}"/></g>`)
  if (mood === 'squint') {
    // One eye wide open, one narrowed, both on the thing it would rather hang under.
    const [lx, ly] = look, px = lx * 6, py = -6 + ly * 6
    return at(`<g transform="scale(${s})">${dot(-22 + px, py, 8, C.ink)}${dot(-19 + px, py - 3, 2.8, '#fff')}<ellipse cx="${22 + px}" cy="${py + 1}" rx="7" ry="4.5" fill="${C.ink}"/>${line(`M12 -14Q22 -18 33 -13M-33 -22Q-23 -28 -13 -23`, C.ink, 4)}${line('M-4 13Q5 9 11 14', C.ink, 5)}<ellipse cx="-35" cy="7" rx="8" ry="5.5" fill="${C.pink}" opacity=".75"/><ellipse cx="35" cy="7" rx="8" ry="5.5" fill="${C.pink}" opacity=".75"/></g>`)
  }
  return at(face(mood, s, { look, cheeks: kind === 'tomato' || kind === 'balloon' ? '#FF9DB0' : undefined }))
}
export type Look = Mood | 'squint' | 'brr'
/** An ingredient, about 100 wide, centred on 0,0. */
export const ingredientArt = (kind: Kind, mood: Look = 'smile', look: [number, number] = [0, 0]): string => DESIGN[kind].body + expression(kind, mood, look) + (DESIGN[kind].over ?? '')
/** How far above its middle the elastic holds it. */
export const hookOf = (kind: Kind): number => DESIGN[kind].top

// ---------------------------------------------------------------- kerchiefs

/** A kerchief, 104 × 84, centred on 0,0. Printed with a picture, or blank. */
export function kerchiefArt(kind: Kind | null, mood: Look = 'smile'): string {
  const cloth = 'M-52 -40Q-26 -35 0 -37Q26 -39 52 -40Q49 0 53 40Q26 45 0 42Q-26 39 -53 42Q-50 0 -52 -40Z', edge = kind ? mix(TINT[kind], P.linen, 0.25) : P.linenDark
  return cut.path(cloth, P.linen) + `<path d="${cloth}" fill="none" stroke="${edge}" stroke-width="7" transform="scale(.9 .88)" stroke-dasharray="${kind ? '9 5' : '3 9'}" stroke-linecap="round"/>` +
    (kind ? `<g transform="translate(0 3) scale(.66)">${ingredientArt(kind, mood)}</g>` : '') +
    [-38, 38].map(x => clothesPeg(x, -42)).join('')
}
/** Ties a kerchief and its ingredient together. */
export const bowArt = (c: string = P.raspberry): string => cut.path('M-4 0C-14 -20 -36 -18 -34 0C-36 18 -14 20 -4 0Z', c, { sh: 4 }) + cut.path('M4 0C14 -20 36 -18 34 0C36 18 14 20 4 0Z', c, { sh: 4 }) +
  flat('M-27 -7Q-18 -4 -10 -1Q-18 4 -27 7Q-22 0 -27 -7ZM27 -7Q18 -4 10 -1Q18 4 27 7Q22 0 27 -7Z', darken(c, 0.22)) + cut.circle(0, 0, 8.5, lighten(c, 0.18), { sh: 2 })
export const clothesPeg = (x: number, y: number, rot = 0): string => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="-5" y="-13" width="10" height="27" rx="3.5" fill="${P.woodLight}"/><rect x="0" y="-13" width="5" height="27" rx="2.5" fill="${P.wood}"/><rect x="-6" y="-2" width="12" height="3.5" fill="${P.stoneDark}"/></g>`
