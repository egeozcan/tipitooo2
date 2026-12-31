import { C, cut, darken, lighten, star, type GameMeta } from '../../kit'
import { foam, kamilHead } from './cast'
import { P } from './palette'
import { fist, peephole, slipper } from './scenery'

const at = (x: number, y: number, art: string, more = '') => `<g transform="translate(${x} ${y}) ${more}">${art}</g>`
const edge = darken(P.mustard, 0.16)
const bar = (x: number, y: number, w: number, h: number, r: number, fill: string) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`

/** Köpük Kâmil, straight out of the shower, leans round his door and stares at the fist that knocked. */
const icon = bar(0, 0, 300, 300, 0, P.terracotta) + [[14, 34], [-30, 84], [18, 238], [-34, 188]].map(([x, y]) => bar(x, y, 78, 36, 8, lighten(P.terracotta, 0.1))).join('') +
  cut.path('M14 330C16 252 60 226 112 226C164 226 196 252 196 330Z', P.pale) + at(106, 146, kamilHead('wow', 0, [0.9, 0.75]), 'rotate(-9) scale(1.42)') + foam([[42, 246, 18], [22, 262, 14], [63, 237, 13]]) +
  cut.path('M184 -20H330V330H170Z', edge, { sh: 9 }) + cut.path('M197 -20H330V330H183Z', P.mustard, { sh: 0 }) +
  cut.path('M222 -20H330V138H217Z', edge, { sh: 0 }) + cut.path('M230 -20H330V138H225Z', lighten(P.mustard, 0.14), { sh: 0 }) + at(268, 62, peephole(33)) +
  [0, 1, 2].map(i => at(181 - i, 190 + i * 21, cut.rect(-18, -11, 40, 22, 11, P.pale, { sh: 4 }))).join('') +
  at(243, 196, `<path d="${star(60, 9, 0.6)}" fill="${C.snow}"/>`, 'rotate(8)') + at(250, 205, fist(), 'scale(.64)')

/** A red letterbox that offers a slipper. */
const sticker = at(14, 14, cut.rect(10, 42, 180, 122, 22, C.tomato) + bar(22, 146, 156, 9, 4, darken(C.tomato, 0.2)) + bar(28, 80, 144, 66, 10, P.hole) +
  at(106, 110, slipper(P.cobalt), 'rotate(-13) scale(1.04)') + cut.rect(24, 48, 152, 38, 11, P.brass) + bar(38, 56, 124, 7, 4, lighten(P.brass, 0.5)) + bar(74, 72, 52, 6, 3, darken(P.brass, 0.25)), 'scale(.86)')

const meta: GameMeta = { id: 'tik-tik-kim-o', title: 'Tık Tık, Kim O?', say: 'Tık tık, kim o? Hadi, çal kapıyı!', skill: 'Ritim', color: '#C8643C', icon, sticker }
export default meta
