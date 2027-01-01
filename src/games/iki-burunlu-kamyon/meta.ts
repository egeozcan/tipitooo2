import { type GameMeta } from '../../kit'
import { P, put } from './palette'
import { doubleArt } from './vehicles'

const meta: GameMeta = {
  id: 'iki-burunlu-kamyon', title: 'İki Burunlu Kamyon', say: 'İki Burunlu Kamyon! Aynayı it bakalım!', skill: 'Simetri ve uzamsal düşünme', color: P.floor,
  icon: `<rect width="300" height="300" fill="${P.floor}"/>` + put(150, 270, doubleArt({ id: 'lorry', end: 'nose', k: 0.3, load: 'melons' }), { s: 1.1 }),
  sticker: put(100, 150, doubleArt({ id: 'lorry', end: 'nose', k: 0.3, load: 'melons' }, [{ mood: 'joy' }, { mood: 'joy' }]), { s: 0.7 }),
}
export default meta
