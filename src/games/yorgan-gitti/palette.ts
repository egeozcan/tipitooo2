/** The quilt shop: jewel satin and gold thread in front of dim, matt plum walls. */
export const P = {
  fuchsia: '#D81E78', saffron: '#F7A70A', emerald: '#0E9A67',
  gold: '#FFE08A', plum: '#4A1F4D', wood: '#7B4A2E', cotton: '#FFF9EE', mattress: '#6FA8D6',
  smock: '#1FB8B4', henna: '#B8391F', skin: '#F6C9A0', brass: '#C79A4B', cream: '#F7E7C8',
} as const

export type Colour = 'fuchsia' | 'saffron' | 'emerald'
export type Motif = 'sun' | 'tulip' | 'fish' | 'star'

/** Wraps markup in a placed group. */
export const put = (x: number, y: number, art: string, scale: number | string = 1, rot = 0, attrs = ''): string =>
  `<g ${attrs} transform="translate(${x} ${y}) rotate(${rot}) scale(${scale})">${art}</g>`
