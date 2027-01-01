import type { Pic } from './plan'

export const P = {
  aqua: '#3CC9CF', deep: '#0E7F99', sky: '#CFF3F2', coral: '#FF6F5E', cream: '#FFF6E6', sun: '#FFD23F', navy: '#23395B', magenta: '#D9437F',
  sand: '#F6DDB0', wood: '#E9A668', tea: '#C4561F', foam: '#F1FFFD', hole: '#1B2C49', torn: '#5F7BA6', edge: '#E3CFA8', stone: '#FFE9C9',
} as const

/** One colour per picture; the paper dolls keep it. */
export const PIC_COLOUR: Record<Pic, string> = { star: P.sun, ball: P.coral, pencil: P.aqua, teapot: '#8E6BD8', takla: P.navy }
