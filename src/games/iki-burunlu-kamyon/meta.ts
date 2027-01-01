import { type GameMeta } from '../../kit'
import { P, put } from './palette'
import type { RustemLook } from './people'
import { doubleArt } from './vehicles'

/** An arm out of the left window: that way! */
const arm = `<path d="M-80 -74Q-96 -74 -103 -95" stroke="#fff" stroke-width="22" stroke-linecap="round" fill="none"/><path d="M-90 -87L-83 -64M-106 -89L-89 -81" stroke="#2F6FC4" stroke-width="5" stroke-linecap="round"/>
  <path d="M-112 -107L-136 -111" stroke="${P.skin}" stroke-width="11" stroke-linecap="round"/><path d="M-107 -112L-105 -124" stroke="${P.skin}" stroke-width="10" stroke-linecap="round"/><circle cx="-108" cy="-104" r="13" fill="${P.skin}"/><path d="M-116 -101Q-110 -97 -103 -99" stroke="${P.skinDark}" stroke-width="3.5" stroke-linecap="round" fill="none"/>`
const hero = (left: RustemLook, right: RustemLook): string => `<ellipse cx="0" cy="2" rx="128" ry="13" fill="#2b2657" opacity=".2"/>${doubleArt({ id: 'lorry', end: 'nose', k: 0.3, load: 'melons' }, [left, right])}${arm}<g transform="scale(-1 1)">${arm}</g>`

const meta: GameMeta = {
  id: 'iki-burunlu-kamyon', title: 'İki Burunlu Kamyon', say: 'İki Burunlu Kamyon! Aynayı it bakalım!', skill: 'Simetri ve uzamsal düşünme', color: P.floor,
  icon: `<rect width="300" height="300" fill="#E2DED8"/><path d="M0 222H300V300H0Z" fill="#C9C4C6"/><path d="M0 222H300" stroke="#B4AEB6" stroke-width="5"/>` + put(150, 266, hero({ look: [-2, 0] }, { look: [-2, 0] }), { s: 1.03 }),
  sticker: put(100, 152, hero({ mood: 'joy' }, { mood: 'joy' }), { s: 0.66 }),
}
export default meta
