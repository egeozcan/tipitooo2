import { cut, mix, type GameMeta } from '../../kit'
import { GUEST, camelHead, guest, guestFace } from './guests'
import { BLUE, Ink, NAVY, RED, TINT, YELLOW, at, inkOf } from './light'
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

// The camel has put its head out of the window; the neck is longer than the train had expected.
const FUR = GUEST[ORANGE].own, [FX, FY] = GUEST[ORANGE].face, own = new Ink(null)
const sticker = `${cut.rect(10, 74, 128, 108, 22, NAVY.stripe, { sh: 5 })}<svg x="21" y="85" width="106" height="86" viewBox="21 85 106 86"><rect x="21" y="85" width="106" height="86" rx="13" fill="${orange.light}"/>
    <circle cx="106" cy="104" r="11" fill="${orange.decor}"/><path d="M21 150Q46 134 74 146T127 140V171H21Z" fill="${orange.decor}"/>
    <path d="M22 176C20 144 32 136 38 118C45 94 75 94 82 118C86 132 94 140 104 144V176Z" fill="${FUR}"/><path d="M31 151Q58 167 88 149L79 120C73 102 47 102 41 120Z" fill="#F2553D"/><path d="M34.500 141Q59 156 85.500 139L82.500 130Q59 146 37.500 131Z" fill="#FFE066"/></svg>
  ${cut.path('M84 171C84 148 100 146 112 138C124 130 130 116 130 94H162C164 124 158 150 138 163Q126 171 108 171Z', FUR, { sh: 4 })}<path d="M112 171C138 158 152 134 153 94H162C164 124 158 150 138 163Q126 171 112 171Z" fill="${mix(FUR, '#6E4436', 0.25)}"/>
  ${cut.rect(0, 169, 150, 15, 7, NAVY.brass, { sh: 4 })}
  ${at(147 - FX * 1.14, 50 - FY * 1.14, camelHead(own, FUR) + guestFace(ORANGE, own, 'happy') + GUEST[ORANGE].over!(own, FUR), { s: 1.14 })}`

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
