import type { Mood } from '../../kit'

/** How somebody holds himself. Only people change their pose, things just change their face. */
export type Pose = 'idle' | 'shocked' | 'proud' | 'magic' | 'want'
/**
 * Anybody and anything a trick can happen to. Stands on 0,0 and grows upwards; the anchors say where hats,
 * shawls, tea and the eyebrow go, so that every trick is drawn once and fits everybody.
 */
export interface Body {
  w: number; h: number
  /** Top of the head: middle and width. */
  head: { x: number; y: number; w: number }
  /** Middle of the face and its size (the house face is 80 wide at size 1). */
  face: { x: number; y: number; s: number }
  /** Where a shawl goes round. */
  waist: { x: number; y: number; w: number }
  /** Has a face all the time. Mere things open their eyes only when something happens to them. */
  alive?: boolean
  draw: (mood: Mood | null, pose: Pose) => string
}

// ------------------------------------------------------------------ small drawing helpers

export const put = (x: number, y: number, art: string, more = ''): string => `<g transform="translate(${x} ${y}) ${more}">${art}</g>`
export const fill = (d: string, c: string, more = ''): string => `<path d="${d}" fill="${c}" ${more}/>`
export const line = (d: string, c: string, w: number, more = ''): string =>
  `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`
/** The same drawing once more, all in one colour and a little fatter: behind the real one it is a coloured edge all round. */
export const rim = (art: string, c: string, more: number): string =>
  `<g stroke="${c}" stroke-width="${more}" stroke-linejoin="round">${art.replace(/ (fill|stroke)="(?!none)[^"]*"/g, ` $1="${c}"`).replace(/ opacity="[^"]*"/g, '').replace(/stroke-width="([\d.]+)"/g, (_, w: string) => `stroke-width="${+w + more}"`)}</g>`
export const dot = (x: number, y: number, r: number, c: string, more = ''): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${more}/>`
export const oval = (x: number, y: number, rx: number, ry: number, c: string, more = ''): string => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}" ${more}/>`
