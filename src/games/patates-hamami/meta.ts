import { C, type GameMeta } from '../../kit'
import { P } from './palette'
import { potatoFace, stillPotato } from './potato-art'
import { wearArt } from './wear'

const ID = 'patates-hamami'
const dot = (x: number, y: number, r: number, c: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const hat = (y: number, turn: number) => `<g transform="translate(0 ${y}) rotate(${turn})">${wearArt('hat')}</g>`

/** Eyes as big as saucers, mouth wide open. */
const eye = (x: number) => dot(x, -9, 17, '#fff') + dot(x, -4, 9, C.ink) + dot(x + 3.5, -8, 3.2, '#fff')
const aghast = eye(-18.500) + eye(18.500) + `<ellipse cy="21" rx="9" ry="10.500" fill="#8c2f45"/><ellipse cy="26" rx="5.500" ry="4.500" fill="#f2798f"/>` + dot(-38, 10, 7, P.cheek) + dot(38, 10, 7, P.cheek)

/** Mid-fall: the hat stays behind for a moment, the foam below is about to get it. */
const falling = `<g transform="translate(150 254) scale(1.44)">${stillPotato({ clip: `${ID}-icon`, muddy: true, arms: 138, legs: 16, face: aghast, worn: hat(-119, -9) })}</g>`
const foam = [[-6, 300, 52], [52, 312, 50], [106, 318, 46], [160, 320, 44], [212, 312, 50], [262, 304, 48], [306, 298, 46]]
const whoosh = [[34, 40, 74], [262, 24, 82], [16, 150, 40], [286, 146, 44]].map(([x, y, h]) => `<path d="M${x} ${y}v${h}" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".75"/>`).join('')

const meta: GameMeta = {
  id: ID, title: 'Patates Hamamı', say: 'Patates Hamamı!', skill: 'Ortak özelliği bulma, gruplama', color: P.marble3,
  icon: `<rect width="300" height="300" fill="#8fd3bd"/><circle cx="150" cy="140" r="132" fill="#a9e0cd"/>${whoosh}${falling}` +
    foam.map(([x, y, r]) => dot(x, y, r, P.foam3)).join('') + foam.map(([x, y, r]) => dot(x - 3, y + 7, r, '#fff')).join('') + dot(58, 236, 9, '#fff') + dot(244, 228, 7, '#fff') + dot(262, 246, 5, '#fff'),
  sticker: `<g transform="translate(100 190) scale(1.02)">${stillPotato({ clip: `${ID}-sticker`, bearded: true, arms: 128, face: potatoFace('joy'), worn: hat(-115, -5) })}</g>`,
}
export default meta
