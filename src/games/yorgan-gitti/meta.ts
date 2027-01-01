import { cut, darken, lighten, type GameMeta } from '../../kit'
import { lumpArt, peekArt } from './lumps'
import { sleeper } from './nuriye'
import { P, put } from './palette'
import { quiltArt } from './quilt'

const stripes = [0, 1, 2, 3].map(i => `<rect x="${i * 84 - 14}" width="42" height="300" fill="${lighten(P.plum, 0.06)}"/>`).join('')
/** Mouth wide open; the wisp of cotton has just been blown off her lip. */
const snorer = sleeper().replace('rx="8" ry="7"', 'rx="14" ry="13"').replace('<g class="wisp">', '<g class="wisp" transform="translate(-58 -46) rotate(-20 -112 -34)">')

/** Fast asleep on top of it all, while a trombone bursts out from under her. */
const icon = `<rect width="300" height="300" fill="${P.plum}"/>${stripes}` +
  put(330, 372, quiltArt(460, 100, { colour: 'emerald', motif: 'fish' })) + put(134, 258, peekArt('trombone', 'wow'), '-1.7 1.7', 4) +
  put(344, 304, quiltArt(460, 88, { colour: 'fuchsia', motif: 'sun' }), 1, -2) + put(330, 234, quiltArt(460, 66, { colour: 'saffron', motif: 'star' }), 1, 1) +
  put(292, 189, snorer, 1.42, 2)

/** The trombone has found a quilt of its own. */
const quiltedTrombone = put(96, 146, lumpArt('trombone', 'sleepy'), 1.75, -6) +
  cut.path('M14 128C10 112 24 106 40 112Q70 96 100 110Q132 96 160 110C176 104 192 112 188 128C194 160 192 186 172 190Q146 182 120 190Q92 182 66 190Q46 184 28 190C8 186 8 156 14 128Z', P.fuchsia) +
  `<path d="M14 134Q56 118 100 128T187 132C190 122 184 104 160 110Q132 96 100 110Q70 96 40 112C22 106 10 116 14 134Z" fill="${lighten(P.fuchsia, 0.18)}"/><path d="M14 134Q56 118 100 128T187 132" fill="none" stroke="${P.gold}" stroke-width="5" stroke-linecap="round"/>` +
  `<path d="M12 166Q56 152 100 162T190 164C190 180 184 188 172 190Q146 182 120 190Q92 182 66 190Q46 184 28 190C14 188 11 178 12 166Z" fill="${darken(P.fuchsia, 0.22)}"/>` +
  [54, 104, 152].map(x => `<circle cx="${x}" cy="147" r="8" fill="none" stroke="${P.gold}" stroke-width="4"/><path d="M${x} 134v-1M${x} 161v1M${x - 13} 147h-1M${x + 13} 147h1" stroke="${P.gold}" stroke-width="4" stroke-linecap="round"/>`).join('')
const sticker = put(15, 14, quiltedTrombone, 0.85)

const meta: GameMeta = { id: 'yorgan-gitti', title: 'Yorgan Gitti!', say: 'Yorgan Gitti! Hop diye çek bakalım!', skill: 'Denge ve neden-sonuç', color: P.plum, icon, sticker }
export default meta
