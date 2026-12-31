import { C, face, type Mood } from '../../kit'

/** The block of flats: terracotta stairwell, cream tiles, bright doors. Gold belongs to the secret knock alone. */
export const P = {
  terracotta: '#C8643C', brick: '#A8452F', shade: '#7E3526', tile: '#F7E8CF', hole: '#3B2430', ball: '#7C93A6', gold: '#FFC93C',
  mustard: '#F2B134', teal: '#1F8A7D', cobalt: '#2F5DA8', raspberry: '#D23C6B', leaf: '#6BA33A', plum: '#6B3F83',
  pale: '#F2C29B', tan: '#D9A074', brown: '#A96F47', foam: '#DDF1F5', foamLight: '#F6FCFD', brass: '#E3A63B', rope: '#C99A5B',
} as const

/** The house faces, and three that only this building needs. */
export type Look = Mood | 'blank' | 'tut' | 'puffed'
export function visage(mood: Look, size: number, look: [number, number] = [0, 0]): string {
  if (mood !== 'blank' && mood !== 'tut' && mood !== 'puffed') return face(mood, size, { look })
  const [lx, ly] = mood === 'tut' ? [0, -1.4] : look
  const eye = (x: number, r = 6.5) => `<circle cx="${x + lx * 4}" cy="${-6 + ly * 4}" r="${r}" fill="${C.ink}"/><circle cx="${x + lx * 4 + 2}" cy="${-8.3 + ly * 4}" r="2" fill="#fff"/>`
  const line = (d: string, w = 5) => `<path d="${d}" fill="none" stroke="${C.ink}" stroke-width="${w}" stroke-linecap="round"/>`
  const cheeks = (rx: number, ry: number, y: number, a: number) => [-1, 1].map(s => `<ellipse cx="${s * 35}" cy="${y}" rx="${rx}" ry="${ry}" fill="${C.pink}" opacity="${a}"/>`).join('')
  const parts = {
    /** Waiting for the child to decide. */
    blank: cheeks(8, 5.5, 7, 0.75) + eye(-22) + eye(22) + line('M-8 12H8'),
    /** The Turkish "no": brows up, chin up, a click of the tongue. */
    tut: cheeks(8, 5.5, 7, 0.75) + eye(-22) + eye(22) + line('M-32 -24Q-22 -34 -12 -25M12 -25Q22 -34 32 -24', 5) + `<ellipse cx="0" cy="13" rx="5" ry="5.5" fill="#8c2f45"/>`,
    /** Holding one's breath. */
    puffed: cheeks(16, 15, 9, 0.95) + eye(-22, 8.5) + eye(22, 8.5) + line('M-5 13Q0 9 5 13'),
  }
  return `<g transform="scale(${size})">${parts[mood]}</g>`
}
