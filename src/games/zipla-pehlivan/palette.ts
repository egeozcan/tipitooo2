import { darken, mix } from '../../kit'

/** The funfair's own colours, on top of the kit's palette. */
export const K = {
  red: '#E23B3B', cream: '#FFF4E0', dough: '#F6DDB0', crust: '#C98A4B', bulb: '#FFD45C', umbrella: '#FF6FB1', trousers: '#3B3340',
  green: '#2F8F6B', blue: '#3A6FB5', mustard: '#E0A030',
  wood: '#B9753F', brass: '#E9B23C', gull: '#FFFDF7', tea: '#C4501F', teaPale: '#E7A868',
} as const

/** Colours of the evening: one step per round, the last one is the night of the open play. */
export const SKIES = ['#FFC79E', '#FFAE8A', '#F58A7A', '#8E5A86', '#33265A'] as const

/** What the backdrop needs to know about the hour; passed on as CSS variables so that it can fade. */
export function evening(t: number): Record<string, string> {
  const i = Math.min(SKIES.length - 2, Math.floor(t)), sky = mix(SKIES[i], SKIES[i + 1], t - i), late = t / (SKIES.length - 1)
  return {
    '--zp-sky': sky,
    '--zp-glow': mix(sky, '#FFE9C0', 0.55 - late * 0.35),
    '--zp-far': mix(sky, '#9A4F78', 0.22 + late * 0.1),
    '--zp-mid': mix(sky, '#6B3566', 0.42 + late * 0.06),
    '--zp-ground': mix(sky, '#4A2A55', 0.62),
    '--zp-ground2': darken(mix(sky, '#4A2A55', 0.62), 0.22),
    '--zp-stars': String(Math.max(0, late * 2 - 1)),
  }
}
