import { C, cut, type GameMeta } from '../../kit'
import { dot, put } from './body'
import { browArt } from './brow'
import { blockArt } from './letters'
import { P } from './palette'
import { THINGS } from './things'
import { hatArt } from './zuhtu'

const rays = Array.from({ length: 9 }, (_, i) => { const a = (i * 40 * Math.PI) / 180, b = a + 0.34, at = (w: number) => `${(160 + Math.cos(w) * 320).toFixed(0)} ${(150 + Math.sin(w) * 320).toFixed(0)}`; return `M160 150L${at(a)}L${at(b)}Z` }).join('')

const meta: GameMeta = {
  id: 'muz-buz-tuz', title: 'Muz Buz Tuz', say: 'Muz, buz, tuz! Harfi değiştir, pof!', skill: 'İlk harfler ve uyaklar', color: P.velvet,
  // A gigantic banana in the magician's hat, and the letter that made it.
  icon: `<rect width="300" height="300" fill="${P.velvet}"/><path d="${rays}" fill="${P.sheen}" opacity=".5"/>` +
    cut.ellipse(170, 296, 150, 30, P.fold, { sh: 0 }) +
    put(182, 292, THINGS.muz.draw('joy', 'idle') + put(4, -262, hatArt(), 'rotate(9) scale(1.08)'), 'rotate(4) scale(.93)') +
    put(80, 222, blockArt('M'), 'rotate(-10) scale(1.06)'),
  // Everything that is left of Zühtü once the eyebrow has landed.
  sticker: put(100, 96, hatArt(), 'scale(1.3)') +
    [-1, 1].map(s => cut.circle(100 + s * 30, 156, 29, C.snow, { sh: 5 }) + dot(100 + s * 27, 161, 14, C.ink) + dot(100 + s * 27 + 5, 155, 5, C.snow)).join('') +
    put(100, 112, browArt(), 'scale(.64)'),
}
export default meta
