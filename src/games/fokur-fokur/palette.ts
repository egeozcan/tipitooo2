import { mix } from '../../kit'

/** The misty village meadow. */
export const P = {
  mist: '#DCE6DA', haze: '#F3F4E6', hill0: '#C9D7C2', hill1: '#A9BFA0', hill2: '#8CAA78', moss: '#6B8E4E', mossDark: '#43623A', mossLight: '#86A863',
  copper: '#D9783A', copperDark: '#A94F24', copperDeep: '#7E3A1C', shine: '#F4A868', glint: '#FFD9AE', tin: '#E9DCC5', tinDark: '#B9A68C',
  wood: '#8A5A38', woodDark: '#6A4228', woodLight: '#B5804F', raspberry: '#B83A5E', raspberryDark: '#8E2848', raspberryLight: '#D9668A',
  flame: '#F2A03D', flameHot: '#FFE08A', flameRed: '#E2602B', stone: '#9AA39A', stoneDark: '#737E78', stoneLight: '#B9C1B4',
  skin: '#F2C7A0', skinDark: '#DDA47A', hair: '#BFC0C6', hairDark: '#9698A3', blouse: '#2E7478', blouseDark: '#1F565C',
  linen: '#FBF1DD', linenDark: '#E6D3B2', wool: '#FBF6EA', woolDark: '#E0D6C4', sheepSkin: '#EFCFA8', hoof: '#5B4636',
  wicker: '#C78F4E', wickerDark: '#95622F', wickerLight: '#E3B673',
  steam: '#FFFDF7', frost: '#DDF4FB', ice: '#AEE0F2', iceDark: '#7CBFDB',
} as const

/** What the soup looks like with each vegetable as the last one in. */
export const SOUP = { water: '#DDE6C0', pea: '#7DB53C', carrot: '#F08A24', tomato: '#D9342B' } as const
/** Peas halfway to tomato or carrot would be mud: green gets there through gold. */
const GOLD = '#F4C542'
export function blend(a: string, b: string, t: number): string {
  if (a === b || (a !== SOUP.pea && b !== SOUP.pea) || a === SOUP.water || b === SOUP.water) return mix(a, b, t)
  return t < 0.5 ? mix(a, GOLD, t * 2) : mix(GOLD, b, t * 2 - 1)
}
