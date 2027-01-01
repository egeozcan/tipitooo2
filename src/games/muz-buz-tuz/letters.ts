import { cut, darken } from '../../kit'
import { P } from './palette'
import type { Ending, Letter } from './words'

/** Fat rounded capitals, drawn as strokes in a box of about 68 × 84 around 0,0. */
const HOOK = 'M3 33C15 36 17 51 -5 51'
const STROKES: Record<string, string> = {
  M: 'M-35 41V-39L0 9L35 -39V41', B: 'M-25 0H5A20 20 0 0 0 5 -40H-25V41H8A20.500 20.500 0 0 0 8 0', T: 'M-34 -40H34M0 -40V41', F: 'M-22 41V-40H28M-22 0H18',
  S: 'M28 -27C20 -46 -27 -47 -27 -21C-27 4 29 -4 29 21C29 47 -22 47 -30 26', Z: 'M-29 -40H29L-29 41H31', P: 'M-23 41V-40H5A23 23 0 0 1 5 6H-23', V: 'M-34 -40L0 41L34 -40',
  C: 'M30 -23C17 -49 -33 -47 -33 0C-33 48 17 49 30 24', Y: 'M-33 -40L0 1L33 -40M0 1V41', D: 'M-26 -40V41H-7C43 41 43 -40 -7 -40Z', K: 'M-25 -40V41M28 -40L-23 8M-5 -7L29 41',
  U: 'M-30 -40V9C-30 51 30 51 30 9V-40', A: 'M-33 41L0 -40L33 41M-20 14H20', L: 'M-22 -40V41H28', İ: 'M0 -18V41',
  /** L beside İ: as low as its neighbour, so that the dot has room above both. */
  l: 'M-21 -18V41H27',
}
const glyph = (l: string, color: string, w: number): string => {
  const s = (d: string, width = w) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`
  // The hook dangles on a thread of its own, so that S and Ş are told apart at a glance.
  if (l === 'Ş' || l === 'Ç') return `<g transform="translate(0 -11) scale(.88)">${s(STROKES[l === 'Ş' ? 'S' : 'C'])}</g><g class="hook">${s(HOOK, w * 0.62)}</g>`
  return s(STROKES[l]) + (l === 'İ' ? `<circle cy="-49" r="${w * 0.6}" fill="${color}"/>` : '')
}
export const letterArt = (l: Letter, size = 1, color: string = P.letter): string => `<g transform="scale(${size})">${glyph(l, color, 21)}</g>`

/** A word ending, two letters as one piece. */
export const endingArt = (e: Ending, color: string = P.letter): string => {
  const [a, b] = e === 'İL' ? ['İ', 'l'] : [...e], wide = (l: string) => (l === 'İ' ? 30 : 86), gap = 6, w = wide(a) + wide(b) + gap, low = e === 'İL' ? 4 : 0
  return `<g transform="scale(.88)"><g transform="translate(${-w / 2 + wide(a) / 2} ${low})">${glyph(a, color, 21)}</g><g transform="translate(${w / 2 - wide(b) / 2} ${low})">${glyph(b, color, 21)}</g></g>`
}

/** Wooden block, 124 × 124. `inside` is a letter, or the picture on its back. */
const block = (inside: string): string =>
  cut.rect(-62, -58, 124, 122, 24, P.woodDark, { sh: 5 }) + `<rect x="-62" y="-63" width="124" height="118" rx="24" fill="${P.wood}"/>
  <path d="M-62 -39a24 24 0 0 1 24 -24H38a24 24 0 0 1 24 24v3a24 24 0 0 0 -24 -22H-38a24 24 0 0 0 -24 22Z" fill="${P.woodLight}"/>
  <path d="M-48 32Q-20 26 4 33T50 30M-50 44Q-12 38 50 44" stroke="${darken(P.wood, 0.09)}" stroke-width="3.500" fill="none" stroke-linecap="round"/>${inside}`
export const blockArt = (l: Letter): string => block(`<g transform="translate(0 -4)">${letterArt(l, 0.92)}</g>`)
export const blockBack = (picture: string): string => block(`<rect x="-50" y="-52" width="100" height="98" rx="16" fill="${P.lilac}"/><g transform="translate(0 -3)">${picture}</g>`)
