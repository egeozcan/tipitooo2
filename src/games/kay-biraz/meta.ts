import { darken, type GameMeta } from '../../kit'
import { cushion, doily, fixedArm, pullArm, STRIPE, WALL } from './art'
import { dedeArt, portrait } from './people'

const at = (x: number, y: number, s: number, art: string, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${art}</g>`
const stripes = [0, 1, 2, 3, 4].map(i => `<rect x="${i * 72 - 14}" width="36" height="300" fill="${STRIPE}"/>`).join('')
const oneSeat = at(150, 0, 1, `<g transform="translate(-60 0)">${cushion({ P: 120, back: 236, seat: 104 })}</g>`)

const meta: GameMeta = {
  id: 'kay-biraz', title: 'Kay Biraz!', say: 'Kay Biraz! Bana da yer var mı?', skill: 'Ona kadar sayma', color: WALL,
  // Two relatives jammed onto one cushion, a third across their laps.
  icon: `<rect width="300" height="300" fill="${WALL}"/>${stripes}<rect y="262" width="300" height="38" fill="${darken('#C4513A', 0.05)}"/>` +
    at(0, 318, 1, oneSeat) + at(98, 336, 1.12, fixedArm(92, 176)) + at(204, 336, 1.12, pullArm(118, 176)) +
    at(92, 214, 1.62, portrait('dayi', { mood: 'grumpy', squashed: true, glass: false, legs: false, look: [0.5, 0] }), -9) +
    at(210, 214, 1.62, portrait('nil', { mood: 'wow', squashed: true, glass: false, legs: false, look: [-0.5, 0.2] }), 9) +
    at(151, 262, 1.5, portrait('komsu', { mood: 'happy', squashed: true, glass: false, look: [0, -0.4] })),
  // How every visit ends: Dede has the sofa to himself, and at last a doily, too.
  sticker: at(100, 178, 0.74, at(0, 0, 1, fixedArm(74, 134)).replace('translate(0 0)', 'translate(-46 0)') + `<g transform="translate(-52 0)">${cushion({ P: 104, back: 190, seat: 92 }, true)}</g>` + at(46, 0, 1, pullArm(84, 136))) +
    at(101, 120, 0.87, dedeArt('curl')) + at(88, 57, 0.84, `<g transform="scale(1 .5)">${doily(44)}</g>`, -14),
}
export default meta
