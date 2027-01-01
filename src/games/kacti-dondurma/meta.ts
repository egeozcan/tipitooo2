import { C, type GameMeta, type Pt } from '../../kit'
import { LOOKS, mitten, moustache } from './cast'
import { coneArt } from './cone'
import { still } from './face'
import { P } from './palette'

const look = (x: number, y: number): Pt => ({ x, y }), crossed: [Pt, Pt] = [look(0.95, 0.35), look(-0.95, 0.35)]
const { skull, over, skin } = LOOKS.kamil

const face = `<g transform="translate(146 196) rotate(-5) scale(1.5)">${skull}${over}${still(skin, 'wide', crossed, 'none', 'red', 0.8)}${moustache(2)}</g>`
const pinch = `<path d="M312 330L238 262" stroke="${C.ink}" stroke-width="58" stroke-linecap="round" opacity=".14" transform="translate(-3 8)"/><path d="M312 330L238 262" stroke="${C.snow}" stroke-width="58" stroke-linecap="round"/>
  <g transform="translate(221 246) rotate(-157) scale(1.6 -1.6)">${mitten(skin, 16)}</g>`
const swoop = `<path d="M22 118C44 50 96 22 158 28" stroke="${C.snow}" stroke-width="13" fill="none" stroke-linecap="round" opacity=".9"/><path d="M62 124C78 88 104 68 140 64" stroke="${C.snow}" stroke-width="9" fill="none" stroke-linecap="round" opacity=".9"/>`
const cone = `<g transform="translate(212 90) rotate(38) scale(.92)">${coneArt(P.cherry, false)}</g>`

const meta: GameMeta = {
  id: 'kacti-dondurma', title: 'Kaçtı Dondurma!', say: 'Kaçtı Dondurma! Sakın kaptırma!', skill: 'Çizgi takibi ve yazıya hazırlık', color: P.lemon,
  icon: `<rect width="300" height="300" fill="${P.lemon}"/>${swoop}${face}${pinch}${cone}`,
  sticker: `<g transform="translate(100 122) scale(1.12)">${coneArt(P.cherry, false)}<g transform="translate(0 -88) scale(.62)">${moustache(5)}</g></g>`,
}
export default meta
