import { C } from '../../kit'

export const P = {
  fog: '#93A8BA', shade: '#7E94A8', breath: '#C9D5DE', night: '#1E2A52',
  wall: '#E9DCC3', wallDark: '#D6C5A5', seat: '#2F7F86', pole: '#F2B33D', bell: '#E8402C', mitten: '#F58FB0',
  taxi: '#FFC21A', neon: ['#FF4FA0', '#35E0D0', '#FFD23F', '#8C5CFF'],
  mustard: '#E0A526', plum: '#6E3B72', lilac: '#B79BE0', skin: '#F6C9A2', skin2: '#EDB58C',
} as const

/** Colours of the rockets, always two that go together. */
export const ROCKETS: readonly (readonly [string, string])[] = [
  ['#FF4FA0', '#FFE066'], ['#35E0D0', '#FFFDF7'], ['#FFC21A', '#F2553D'], ['#8C5CFF', '#FF9FC4'], ['#A5D64C', '#FFE066'], ['#6CCBEE', '#FFB52E'],
]
export const INK = C.ink
