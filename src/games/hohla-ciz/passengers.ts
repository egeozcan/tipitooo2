import { C, cut, darken, face, lighten, smooth } from '../../kit'
import { INK, P } from './palette'

/** The four on the back seat. Drawn around the middle of the face, about 60 in radius; the coats run far down. */
export type Name = 'girl' | 'man' | 'baby' | 'granny'
export type Pose = 'calm' | 'puff' | 'blow' | 'joy' | 'wow' | 'wake'
export const NAMES: readonly Name[] = ['girl', 'man', 'baby', 'granny']

const body = (fill: string, w: number, top = 44) => cut.path(`M-26 ${top}C-60 ${top + 12} ${-w} ${top + 26} ${-w - 4} ${top + 90}V420H${w + 4}V${top + 90}C${w} ${top + 26} 60 ${top + 12} 26 ${top}Z`, fill)
const o = (x: number, y: number, rx: number, ry: number, fill: string, extra = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`
const arc = (d: string, c: string, w: number) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
/** Cheeks full of air, or just emptied. */
const breath = (pose: 'puff' | 'blow', skin: string, gap = 22, my = 18) => pose === 'puff'
  ? `${o(-37, 16, 30, 27, skin)}${o(37, 16, 30, 27, skin)}${o(-40, 14, 20, 16, C.pink, 'opacity=".85"')}${o(40, 14, 20, 16, C.pink, 'opacity=".85"')}<g class="eyes"><circle cx="${-gap}" cy="-10" r="7.5" fill="${INK}"/><circle cx="${gap}" cy="-10" r="7.5" fill="${INK}"/><circle cx="${-gap + 2.5}" cy="-13" r="2.6" fill="#fff"/><circle cx="${gap + 2.5}" cy="-13" r="2.6" fill="#fff"/></g>${o(0, my, 7, 6, '#8c2f45')}${arc(`M${-gap - 9} -30q9 -7 18 -2M${gap + 9} -30q-9 -7 -18 -2`, INK, 4)}`
  : `${o(-35, 14, 11, 8, C.pink, 'opacity=".85"')}${o(35, 14, 11, 8, C.pink, 'opacity=".85"')}${arc(`M${-gap - 9} -10q9 9 18 0M${gap - 9} -10q9 9 18 0`, INK, 5)}<ellipse cx="0" cy="${my}" rx="13" ry="15" fill="#8c2f45"/>`
const mood = (pose: Pose, skin: string, size = 1.12, calm: 'smile' | 'happy' = 'smile') =>
  pose === 'puff' || pose === 'blow' ? breath(pose, skin) : face(pose === 'joy' ? 'joy' : pose === 'wow' ? 'wow' : calm, size)

const girl = (pose: Pose): string => {
  const wide = pose === 'puff' ? 'transform="scale(1.07 1.02)"' : '', scarf = P.mustard
  return cut.path('M-62 -14C-70 -72 -30 -72 0 -70C30 -72 70 -72 62 -14C76 22 72 56 52 60H-52C-72 56 -76 22 -62 -14Z', '#5A3A2E', { sh: 5 }) + body('#E8547A', 72) +
    [[96, 60, 0.12], [76, 72, 0], [55, 66, 0.1]].map(([y, rx, d]) => cut.ellipse(0, y, rx, 21, darken(scarf, d), { sh: 4 })).join('') + [-40, -14, 14, 40].map(x => arc(`M${x} 66l6 18`, darken(scarf, 0.22), 5)).join('') +
    cut.path('M34 84L74 92L66 172L30 166Z', scarf, { sh: 4 }) + [34, 45, 56].map(x => arc(`M${x} 170l-2 16`, darken(scarf, 0.1), 7)).join('') +
    `<g ${wide}>${cut.circle(0, 0, 55, P.skin, { sh: 4 })}<path d="M-56 -6C-60 -50 -30 -62 0 -62C30 -62 60 -50 56 -6C44 -20 34 -26 22 -40C10 -26 -34 -24 -56 -6Z" fill="#6B4636"/>${arc('M-34 -44Q-14 -55 8 -53', '#8A6250', 6)}${mood(pose, P.skin)}</g>` +
    [-1, 1].map(s => cut.circle(s * 60, -34, 12, C.tomato, { sh: 3 })).join('')
}
/** The hat is a part of its own, because it lifts. */
export const manHat = (small = false): string => {
  const k = small ? 0.62 : 1, c = small ? '#B84E8E' : P.plum
  return `<g transform="scale(${k})">${cut.path('M-38 4L-33 -60Q0 -70 33 -60L38 4Z', c, { sh: 4 })}<path d="M-37 -14L38 -14L38 4H-38Z" fill="${small ? C.lemon : '#F2B33D'}"/>${cut.path('M-62 6Q0 -10 62 6Q62 18 0 14Q-62 18 -62 6Z', darken(c, 0.08), { sh: 3 })}${arc('M-22 -54L-20 -24', lighten(c, 0.25), 7)}</g>`
}
const man = (pose: Pose): string => {
  const asleep = pose === 'calm', blowing = pose === 'puff' || pose === 'blow'
  return body('#56618F', 66, 52) + cut.path('M-20 52L0 96L20 52Z', '#FFF3DC', { sh: 0 }) + `<g ${asleep ? 'transform="rotate(7)"' : ''}>` + cut.circle(-46, 8, 12, P.skin2, { sh: 3 }) + cut.circle(46, 8, 12, P.skin2, { sh: 3 }) +
    cut.path('M0 -58C32 -58 46 -36 46 0C46 44 28 72 0 72C-28 72 -46 44 -46 0C-46 -36 -32 -58 0 -58Z', P.skin2, { sh: 4 }) + '<path d="M-47 -20q-9 14 -3 26l7 -4ZM47 -20q9 14 3 26l-7 -4Z" fill="#8C88A0"/>' +
    (blowing ? breath(pose, P.skin2, 18, 48) : asleep ? `${o(-31, 16, 8, 6, C.pink, 'opacity=".7"')}${o(31, 16, 8, 6, C.pink, 'opacity=".7"')}${arc('M-28 -8q9 8 18 0M10 -8q9 8 18 0', INK, 5)}<g class="snore"><ellipse cx="0" cy="44" rx="7" ry="6" fill="#8c2f45"/></g>` : `<g transform="translate(0 2)">${face(pose === 'joy' ? 'joy' : pose === 'wake' ? 'wow' : 'wow', 1, { gap: 18, look: pose === 'wake' ? [0.6, -0.6] : [0, -0.5] })}</g>`) +
    cut.ellipse(0, 14, 11, 15, '#DE8E6A', { sh: 2 }) + cut.path('M0 26C-10 18 -34 22 -38 38C-24 42 -8 40 0 34C8 40 24 42 38 38C34 22 10 18 0 26Z', '#8C88A0', { sh: 2 }) + '</g>'
}
const baby = (pose: Pose): string =>
  body('#4FB8D8', 58, 50) + cut.path(smooth([[-34, 50], [0, 44], [34, 50], [30, 84], [0, 96], [-30, 84]]), '#FFF3DC', { sh: 4 }) + cut.circle(0, 72, 8, C.tomato, { sh: 0 }) +
  cut.circle(-60, 8, 13, '#FBD3B4', { sh: 3 }) + cut.circle(60, 8, 13, '#FBD3B4', { sh: 3 }) + `<g ${pose === 'puff' ? 'transform="scale(1.12 1.03)"' : ''}>${cut.circle(0, 0, 61, '#FBD3B4', { sh: 4 })}${arc('M-2 -60C-10 -82 18 -90 22 -74C24 -62 8 -62 10 -72', '#B06A3A', 8)}` +
  (pose === 'puff' || pose === 'blow' ? breath(pose, '#FBD3B4', 24) : `<g transform="translate(0 6)">${face(pose === 'joy' ? 'joy' : pose === 'wow' ? 'wow' : 'happy', 1.22, { gap: 23 })}</g>${pose === 'calm' ? '<rect x="-5" y="14" width="10" height="8" rx="2.500" fill="#fff"/>' : ''}`) + '</g>'
const granny = (pose: Pose): string =>
  cut.circle(0, -60, 25, '#FFFFFF', { sh: 4 }) + arc('M-13 -64Q0 -52 13 -64', '#D9D6E8', 5) + cut.path('M-60 8C-68 -46 -36 -66 0 -66C36 -66 68 -46 60 8C62 34 44 44 30 40H-30C-44 44 -62 34 -60 8Z', '#FFFFFF', { sh: 4 }) + body(P.lilac, 72, 46) +
  arc('M0 66V200', darken(P.lilac, 0.2), 5) + [98, 134].map(y => cut.circle(10, y, 7, '#FFF3DC', { sh: 2 })).join('') + [-30, -16, 0, 16, 30].map((x, i) => cut.circle(x, 58 + [0, 7, 10, 7, 0][i], 8, '#FFFDF7', { sh: 2 })).join('') +
  `<g ${pose === 'puff' ? 'transform="scale(1.07 1.02)"' : ''}>${cut.circle(0, 2, 51, P.skin, { sh: 4 })}<path d="M-51 -4C-52 -40 -28 -52 0 -52C28 -52 52 -40 51 -4C40 -24 22 -34 0 -34C-22 -34 -40 -24 -51 -4Z" fill="#FFFFFF"/>${mood(pose, P.skin, 1.1)}` +
  `<g fill="none" stroke="#C98A1E" stroke-width="4.500"><circle cx="-24" cy="-7" r="17"/><circle cx="24" cy="-7" r="17"/><path d="M-7 -9q7 -6 14 0"/></g></g>`

export const passenger = (who: Name, pose: Pose = 'calm'): string => ({ girl, man, baby, granny })[who](pose)
/** Hand of a passenger who holds something out or waves. */
export const waveHand = (sleeve: string): string => cut.path('M-15 20L-20 120H24L17 20Z', sleeve, { sh: 4 }) + cut.path('M-20 14C-26 -14 -12 -24 0 -24C14 -24 24 -12 20 14C18 30 -16 30 -20 14Z', P.skin, { sh: 4 }) + cut.ellipse(20, -2, 8, 13, P.skin, { sh: 0, attrs: 'transform="rotate(28 20 -2)"' })
