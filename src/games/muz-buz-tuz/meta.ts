import type { GameMeta } from '../../kit'
import { put } from './body'
import { browArt } from './brow'
import { blockArt } from './letters'
import { P } from './palette'
import { THINGS } from './things'

const meta: GameMeta = {
  id: 'muz-buz-tuz', title: 'Muz Buz Tuz', say: 'Muz, buz, tuz! Harfi değiştir, pof!', skill: 'İlk harfler ve uyaklar', color: P.velvet,
  icon: `<rect width="300" height="300" fill="${P.velvet}"/>` + put(150, 300, THINGS.muz.draw('joy', 'idle')) + put(70, 240, blockArt('M')),
  sticker: put(100, 100, browArt(), 'scale(.5)'),
}
export default meta
