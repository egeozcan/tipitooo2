import { C, cut, face, type GameMeta } from '../../kit'
const balloon = cut.path('M0 -90C60 -90 84 -46 78 -4C70 46 24 72 0 84C-24 72 -70 46 -78 -4C-84 -46 -60 -90 0 -90Z', C.tomato) + `<g transform="translate(0 -14)">${face('happy', 1.3)}</g>`
const meta: GameMeta = { id: '_ornek', title: 'Örnek', say: 'Örnek oyun!', skill: 'Deneme', color: C.sky,
  icon: `<rect width="300" height="300" fill="${C.sky}"/><g transform="translate(150 160)">${balloon}</g>`,
  sticker: `<g transform="translate(100 104) scale(.85)">${balloon}</g>` }
export default meta
