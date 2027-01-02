import { darken, lighten } from '../../kit'

/** Prefix of every svg id in this game. */
export const ID = 'iki-burunlu-kamyon'

/** The colours of the garage, on top of the shared gouache palette. */
export const P = {
  lorry: '#E1301E', tractor: '#3E9B4F', fire: '#D21F3C', grip: '#FFC629', crank: '#2B7BE4', sunset: '#F2A65A', overalls: '#1FA7A0',
  tyre: '#37324F', steel: '#C9D3DE', dark: '#4B3F5E', cream: '#FFF3D9', bread: '#F6D9A8', wood: '#B9713A', plum: '#74352F', gold: '#F39A1D',
  skin: '#F2B68E', skinDark: '#DE9870', hair: '#3A2A33', brow: '#2D2230',
  wall: '#E4DCCF', wallDark: '#D3C8B8', floor: '#CFCCC8', floorLight: '#DEDBD6', frame: '#6E6A8C',
  brass: '#F7B733',
} as const
export const shade = (c: string) => darken(c, 0.16)
export const glow = (c: string) => lighten(c, 0.22)

/** Wraps markup in a moved, turned and scaled group. */
export const put = (x: number, y: number, art: string, o: { s?: number; sx?: number; sy?: number; rot?: number; attrs?: string } = {}): string =>
  `<g ${o.attrs ?? ''} transform="translate(${+x.toFixed(2)} ${+y.toFixed(2)})${o.rot ? ` rotate(${o.rot})` : ''}${o.s ?? o.sx ?? o.sy ? ` scale(${o.sx ?? o.s ?? 1} ${o.sy ?? o.s ?? 1})` : ''}">${art}</g>`
