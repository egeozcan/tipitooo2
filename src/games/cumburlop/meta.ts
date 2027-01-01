import { type GameMeta } from '../../kit'
import { silhouette, still } from './figure'
import { P } from './palette'
const icon = `<rect width="300" height="300" fill="${P.coral}"/><g transform="translate(150 158) scale(1.6)">${silhouette('nine', 'star', P.hole, 10)}${still('nine', 'star', 'joy')}</g>`
const sticker = `<g transform="translate(100 210) scale(2.6)">${still('nine', 'stand', 'happy', f => { f.lolly(true) })}</g>`
const meta: GameMeta = { id: 'cumburlop', title: 'Cumburlop!', say: 'Cumburlop! Kim atlıyor, kim ıslanıyor?', skill: 'İlk kodlama: adımları sıralama ve plan yapma', color: P.coral, icon, sticker }
export default meta
