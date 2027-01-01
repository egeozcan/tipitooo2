import { C, cut, type GameMeta } from '../../kit'
import { drumArt, frameArt, yokeArt } from './machine-art'
import { objectArt, printArt, type Load } from './objects'
import { P } from './palette'

const at = (x: number, y: number, scale: number, rot: number, art: string) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${scale})">${art}</g>`
/** An object in a hole of the drum, `a` degrees round from the bottom, head outwards. */
const plugged = (load: Load, a: number, scale: number) => at(Math.sin((a * Math.PI) / 180) * 74, Math.cos((a * Math.PI) / 180) * 74, scale, 180 - a, objectArt(load))

const meta: GameMeta = {
  id: 'terlik-terlik-simit', title: 'Terlik Terlik Simit', say: 'Terlik Terlik Simit! Yola ne basalım?', skill: 'Örüntü kurma', color: '#CFC8E0',
  icon: `<rect width="300" height="300" fill="${P.sky}"/><rect y="222" width="300" height="78" fill="${P.wet}"/><rect y="222" width="300" height="8" fill="${P.shade}" opacity=".45"/>` +
    [[176, 286, 24], [30, 256, 18]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="6" fill="${P.sheen}"/>`).join('') +
    `<ellipse cx="130" cy="262" rx="140" ry="11" fill="${C.ink}" opacity=".18"/>` +
    at(126, 152, 1.04, 0, at(0, 0, 1, 60, drumArt(3)) + frameArt() + plugged('simit', 60, 0.9) + plugged('terlik', -60, 0.84) + yokeArt() + plugged('baskan', 180, 0.96)) +
    at(258, 232, 0.9, 8, printArt('terlik', true)),
  sticker: cut.path('M26 20C60 14 140 16 176 22C186 60 184 142 177 178C140 186 58 184 24 178C15 140 16 58 26 20Z', P.wet, { sh: 6 }) + at(101, 101, 1.16, -4, printArt('baskan', true)),
}
export default meta
