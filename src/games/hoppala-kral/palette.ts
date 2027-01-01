import { darken, lighten } from '../../kit'

/** The palace: ruby and gold on ivory. Everything else stays paler than the carpet and the cast. */
export const P = {
  ruby: '#A3162E', rubyLight: '#C5304A', rubyDark: '#860F24', hollow: '#6E0C1F',
  gold: '#E9B44C', goldDark: '#BF8428', goldLight: '#FADD93',
  ivory: '#F7EFDF', ivoryDark: '#E6D8BC', fluff: '#FFFBF2',
  robe: '#6FB7D6', robeDark: '#4E98BC', robeLight: '#98D3E9',
  rifki: '#3C2A3E', rifkiLight: '#5C4460', guard: '#2F7F79', guardDark: '#22625E',
  skin: '#F8CDA6', skinDark: '#EBB085', beard: '#8C4A2B', beardDark: '#6F3820', beardLight: '#A9603B',
  tea: '#C4441C', glass: '#DDF1F5',
  floor: '#EFE3CE', floorLight: '#F7EEDE',
  stone: '#DCC3A0', stoneDark: '#B99C78', stoneLight: '#EFDDC0',
  nagme: '#B0478E', nagmeDark: '#8D3272', wood: '#9A5B36',
} as const

/** One wall colour per room, so that the journey to breakfast shows. */
export const WALLS = {
  hall: { wall: '#F4DDBF', dado: '#E9C79C', motif: '#EFD1AC', sky: '#BFE3EE' },
  green: { wall: '#CFE0C6', dado: '#B3CDAA', motif: '#C2D7B8', sky: '#CDEAF2' },
  lilac: { wall: '#DED1E6', dado: '#C6B3D4', motif: '#D2C2DD', sky: '#D9EEF3' },
  blue: { wall: '#C8DCE8', dado: '#A9C5D6', motif: '#BAD2E0', sky: '#FDE9BF' },
  feast: { wall: '#FBE3A9', dado: '#F0CB7C', motif: '#F6D793', sky: '#9FDCF0' },
} as const
export type Wall = (typeof WALLS)[keyof typeof WALLS]

export const shade = (c: string, t = 0.14) => darken(c, t)
export const tint = (c: string, t = 0.25) => lighten(c, t)
