import { cut, lighten, type GameMeta } from '../../kit'
import { Figure, still } from './figure'
import { P } from './palette'

type XY = readonly [number, number]
/** A ragged ring: points on two radii by turns. */
const ragged = (rx: number, ry: number, n: number, deep: number, turn = 0): XY[] => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2 + turn, k = (i % 2 ? 1 - deep : 1) + ((i * 7) % 5) * 0.022
  return [Math.cos(a) * rx * k, Math.sin(a) * ry * k] as const
})
/** Şimşek Nine comes flying through the paper: arms first, the rest still has to follow. */
const LIP: XY[] = [[-10, 276], [20, 284], [52, 262], [74, 276], [104, 254], [132, 272], [158, 256], [186, 274], [212, 252], [240, 272], [266, 258], [286, 280], [310, 272]]
const scraps = ([[28, 96, 20], [270, 104, -30], [40, 190, 60], [262, 186, 15], [150, 20, 40]] as const).map(([x, y, r]) => `<path d="M-11 -7L9 -9L12 6L-8 9Z" transform="translate(${x} ${y}) rotate(${r})" fill="${P.cream}"/>`).join('')
const icon = `<defs><clipPath id="cumburlop-tile"><rect width="300" height="300"/></clipPath></defs><g clip-path="url(#cumburlop-tile)"><rect width="300" height="300" fill="${P.coral}"/><path d="M0 0H190L60 300H0Z" fill="${lighten(P.coral, 0.16)}"/>
  <g transform="translate(150 168)">${cut.poly(ragged(146, 140, 22, 0.2), P.cream, 3, { sh: 6 })}${cut.poly(ragged(128, 122, 22, 0.2), P.hole, 3, { sh: 0 })}</g>${scraps}
  <g transform="translate(150 232) scale(2.55)">${still('nine', 'star', 'joy')}</g>
  ${cut.poly([...LIP, [310, 340], [-10, 340]], P.cream, 3, { sh: -5 })}${cut.poly([...LIP.map(([x, y]) => [x, y + 12] as const), [310, 340], [-10, 340]], P.coral, 3, { sh: 0 })}</g>`

const sticker = `<g transform="translate(100 144) scale(1.95)">${new Figure('nine').express('happy').lolly(true).portrait}</g>`

const meta: GameMeta = { id: 'cumburlop', title: 'Cumburlop!', say: 'Cumburlop! Kim atlıyor, kim ıslanıyor?', skill: 'İlk kodlama: adımları sıralama ve plan yapma', color: P.coral, icon, sticker }
export default meta
