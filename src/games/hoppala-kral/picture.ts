import { cut, face, star } from '../../kit'
import { teapot } from './feast-art'
import { arm, coil, crown, head, JOINT, kingFace, leg, robe, sock } from './king-art'
import { P } from './palette'
import { flat, group, line, rect } from './shapes'

const limb = (at: readonly [number, number], side: 1 | -1, turn: number, art: string) => group(`translate(${side * at[0]} ${at[1]}) rotate(${turn})`, art)
/** The king in full flight: arms and odd socks in the air. His crown is somewhere else. */
const flying = (): string => robe() + limb([50, -22], -1, 96, leg() + group('translate(0 24) rotate(-62)', sock(-1))) + limb([50, -22], 1, -108, leg() + group('translate(0 24) rotate(50)', sock(1))) +
  limb(JOINT.arm, -1, 150, arm(-1)) + limb(JOINT.arm, 1, -140, arm(1)) + group(`translate(0 ${JOINT.head[1]}) rotate(-6)`, head() + kingFace('joy'))

const gem = (x: number, y: number, turn: number) => flat('M0 -13L10 0L0 13L-10 0Z', P.gold, `transform="translate(${x} ${y}) rotate(${turn})"`)
export const icon = (): string => {
  const hump = (d: number) => `M-60 ${322 + d}C30 ${318 + d} 48 ${184 + d} 150 ${184 + d}S270 ${318 + d} 360 ${322 + d}`
  return rect(0, 0, 300, 300, P.ivory) + Array.from({ length: 9 }, (_, i) => flat('M0 0L-26 -420H26Z', '#F0DDB4', `transform="translate(150 190) rotate(${-120 + i * 30})"`)).join('') +
    flat(`${hump(0)}V420H-60Z`, P.hollow) + cut.stroke(hump(22), P.ruby, 56, { sh: 7 }) + line(hump(-3), P.gold, 9) + line(hump(47), P.goldDark, 9) +
    line('M46 283Q72 218 112 206', P.rubyLight, 15, 'opacity=".8"') + [[20, 318, 38], [60, 262, 40], [240, 262, -40], [280, 318, -38]].map(([x, y, a]) => gem(x, y, a)).join('') +
    group('translate(150 186) rotate(-7) scale(1.03)', flying()) + group('translate(234 62) rotate(28) scale(.98)', crown()) +
    [[40, 52, 12], [66, 24, 7], [272, 150, 9]].map(([x, y, r]) => flat(star(r), P.gold, `transform="translate(${x} ${y})"`)).join('')
}
/** A teapot that thinks it is king. */
export const sticker = (): string => group('translate(97 188) scale(1.22)', teapot(group('translate(2 -27)', face('happy', 0.72, { gap: 21 })))) + group('translate(98 48) rotate(-9) scale(1.02)', group('translate(0 14)', coil()) + crown())
