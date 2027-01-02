import { hexToRgb, mix } from '../../kit'

/** The shop is dim and brown; only the screens are bright. One sky and one ground run through all of them. */
export const P = {
  sky: '#3FD6C6', haze: '#7BE7D6', ground: '#25B3A8', hill: '#35C6B9',
  greySky: '#17484A', greyHaze: '#1F5A5B', greyGround: '#0F3638', greyHill: '#1A5051',
  walnut: '#6B4226', walnutDark: '#4F2F1B', walnutLight: '#86583A',
  lip: '#F6E7C8', brass: '#D9A441', brassDark: '#A87726',
  overall: '#3E2618', skinUsta: '#E3A77E', tache: '#A9A6A8',
  dough: '#F0C36C', doughEdge: '#D99A3C', doughSpot: '#B56F28',
  wall: '#8A6A62', wallDark: '#7A5B57', panel: '#5F4346', shelf: '#A8734A', shelfDark: '#7D5030',
} as const

const CREAM = '#FBF0D8', DEEP = '#2A6664'
/** A colour as an old black and white set shows it: cream on teal. */
export function grey(hex: string): string {
  const [r, g, b] = hexToRgb(hex), light = (r * 0.3 + g * 0.55 + b * 0.15) / 255
  return mix(DEEP, CREAM, Math.min(1, Math.max(0, light * 1.25 - 0.08)))
}

/** Set, in its own units. Every size in the plan has this shape, so the whole wall is simply scaled. */
export const W = 208, H = 240
/** Beats per second: everybody on the screens moves to 104 bpm. */
export const BPM = 104, BEAT = 60 / BPM
export const ID = 'bacaklarim-nerede'
export const url = (name: string) => `url(#${ID}-${name})`
