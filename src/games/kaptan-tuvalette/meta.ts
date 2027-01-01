import { C, cut, type GameMeta } from '../../kit'
import { capArt, hatArt, headArt } from './captain'
import { at, bar, dot, fill, line, P } from './palette'
import { rollCore, rollFace, rollPaper } from './paper'
import { print } from './prints'

const roll = at(172, 170, `<circle r="60" cx="2" cy="5" fill="${C.ink}" opacity=".2"/>` + rollPaper() + rollCore() + rollFace('smile', 60), 'scale(1.8)')
/** The loose end: down the front and out of the picture, with a freshly printed glass of tea on it. */
const tail = cut.path('M64 176C62 206 40 216 -20 218V330H150C176 312 172 290 160 262Z', P.paper, { sh: 6 }) + fill('M64 176C62 206 40 216 -20 218V231C50 230 78 214 84 176Z', '#DFE9F2') + line('M116 262V304', P.crease, 4.5, 'stroke-dasharray="9 9"')

const meta: GameMeta = {
  id: 'kaptan-tuvalette',
  title: 'Kaptan Tuvalette!',
  say: 'Kaptan Tuvalette! Kâğıt yok mu, kâğıt?',
  skill: 'Yol bulma',
  color: P.sea,
  icon: bar(0, 0, 300, 300, 0, P.sea) + fill('M0 210Q38 190 75 210T150 210T225 210T300 210V300H0Z', '#24508A') + fill('M0 254Q38 236 75 254T150 254T225 254T300 254V300H0Z', '#2F629E') + dot(252, 52, 26, '#2A5796') +
    tail + at(54, 260, print('cay', 60, -5)) + roll + at(186, 64, capArt(), 'rotate(10) scale(1.95)'),
  sticker: at(98, 188, headArt('joy') + hatArt({ costume: 'wig', left: 2, prints: [], prop: null }), 'scale(.77)'),
}
export default meta
