import { cut, face, mix, type GameMeta } from '../../kit'
import { guest } from './guests'
import { BLUE, CREAM, NAVY, RED, TINT, YELLOW, at, inkOf } from './light'
import { tassel } from './props'

const GREEN = YELLOW | BLUE, ORANGE = RED | YELLOW, green = TINT[GREEN], orange = TINT[ORANGE]
const leaf = (x: number, y: number, r: number, s = 1) => at(x, y, `<path d="M0 0Q22 -20 52 0Q22 20 0 0Z" fill="${green.decor}" transform="rotate(${r}) scale(${s})"/>`)

const icon = `<rect width="300" height="300" fill="#141A45"/>
  ${cut.path('M10 0H290V214Q290 250 254 250H46Q10 250 10 214Z', NAVY.stripe, { sh: 8 })}
  <svg x="26" y="0" width="248" height="236" viewBox="26 0 248 236"><path d="M26 0H120V236H48Q26 236 26 214Z" fill="${TINT[YELLOW].light}"/>
    <path d="M230 0H274V214Q274 236 252 236H230Z" fill="${TINT[BLUE].light}"/><path d="M230 0H274V26Q264 38 252 28T230 28Z" fill="${TINT[BLUE].hi}"/>
    <path d="M26 20Q42 54 58 28L64 0H26Z" fill="${TINT[YELLOW].decor}"/>
    <rect x="62" width="172" height="236" fill="${green.light}"/><path d="M160 0L128 236H166L198 0Z" fill="${green.hi}" opacity=".7"/>
    ${leaf(62, 20, 20)}${leaf(234, 60, 160)}${leaf(62, 58, -8, 0.8)}${leaf(234, 96, 190, 0.8)}
    <path d="M62 236V208Q88 184 102 218Q116 186 132 216Q148 194 162 218Q176 188 192 216Q212 190 234 208V236Z" fill="${green.decor}"/></svg>
  <path d="M208 4Q203 12 206 24" fill="none" stroke="${green.fig}" stroke-width="10" stroke-linecap="round"/>
  <g transform="translate(146 238) rotate(-3) scale(1.4)">${guest(GREEN, inkOf(GREEN), 'joy')}</g>
  <rect x="20" y="218" width="220" height="14" rx="6" fill="${TINT[YELLOW].light}"/><rect x="56" y="231" width="226" height="14" rx="6" fill="${TINT[BLUE].light}"/>
  ${at(80, 254, tassel(1), { s: 0.95, r: 7 })}${at(222, 256, tassel(2), { s: 0.95, r: -7 })}`

// The camel has put its head out of the window; it is larger than the train had expected.
const FUR = '#D9A35B'
const sticker = `<circle cx="100" cy="100" r="86" fill="#141A45"/>${[[46, 40, 3], [152, 32, 2.5], [172, 62, 3], [22, 86, 2.5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${CREAM}"/>`).join('')}
  ${cut.rect(34, 50, 132, 112, 22, NAVY.stripe, { sh: 5 })}<rect x="45" y="61" width="110" height="92" rx="13" fill="${orange.light}"/><circle cx="63" cy="84" r="13" fill="${orange.decor}"/><path d="M45 132Q66 112 92 126T155 118V140Q155 153 142 153H58Q45 153 45 140Z" fill="${orange.decor}"/>
  <path d="M70 153Q66 108 100 104Q136 108 132 153Z" fill="${mix(FUR, '#6E4436', 0.25)}"/>
  ${cut.path('M70 64C46 64 36 42 48 38C64 34 80 50 84 58ZM132 64C156 64 166 42 154 38C138 34 122 50 118 58Z', FUR, { sh: 3 })}
  ${cut.path('M64 80C58 34 144 34 138 80C136 98 154 102 149 122C142 148 60 148 53 122C48 102 66 98 64 80Z', FUR, { sh: 4 })}<path d="M62 106C58 140 144 140 140 106Q101 88 62 106Z" fill="${mix(FUR, '#ffffff', 0.45)}"/>
  ${at(101, 80, face('happy', 0.98))}<path d="M89 117h11v14q-5.500 4 -11 0ZM102 117h11v14q-5.500 4 -11 0Z" fill="#fff"/><path d="M79 115Q101 126 123 115" fill="none" stroke="#6E4436" stroke-width="5.500" stroke-linecap="round"/>
  ${cut.rect(24, 154, 152, 15, 7, NAVY.brass, { sh: 4 })}${[60, 142].map(x => cut.path(`M${x - 13} 170V152Q${x - 13} 140 ${x} 140Q${x + 13} 140 ${x + 13} 152V170Q${x} 175 ${x - 13} 170Z`, FUR, { sh: 2 }) + `<path d="M${x - 13} 163H${x + 13}V170Q${x} 175 ${x - 13} 170Z" fill="#6E4436"/>`).join('')}`

const meta: GameMeta = {
  id: 'cek-perdeyi',
  title: 'Çek Perdeyi!',
  say: 'Çek Perdeyi! İçeride neler oluyor neler!',
  skill: 'Renk karıştırma',
  color: '#141A45',
  icon,
  sticker,
}
export default meta
