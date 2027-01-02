import { C, darken, lighten } from '../../kit'
import { P } from './palette'

/** What a potato can wear. The pictures on ropes, spares and potatoes are all drawn by `wearArt`. */
export type Wear = 'hat' | 'glasses' | 'moustache' | 'bow' | 'flower'
export const WEARS: readonly Wear[] = ['hat', 'glasses', 'moustache', 'bow', 'flower']

const circ = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`
const comma = (s: 1 | -1) => `M0 -5C${4 * s} -13 ${18 * s} -15 ${25 * s} -5C${29 * s} 1 ${34 * s} 0 ${36 * s} -8C${43 * s} 5 ${33 * s} 16 ${20 * s} 14C${9 * s} 12 ${2 * s} 8 0 3Z`
const wing = (s: 1 | -1) => `M${4 * s} -5L${23 * s} -16Q${30 * s} -17 ${30 * s} -9V9Q${30 * s} 17 ${23 * s} 16L${4 * s} 5Z`
const petals = Array.from({ length: 5 }, (_, i) => {
  const a = (i / 5) * Math.PI * 2 - Math.PI / 2
  return circ(+(Math.cos(a) * 12.5).toFixed(1), +(Math.sin(a) * 12.5).toFixed(1), 10.5)
})

interface Cut { d: string; fill: string; /** Drawn as a line of this width instead of an area. */ w?: number }
const SHAPES: Record<Wear, { colour: string; cuts: (c: string) => Cut[]; details: (c: string) => string }> = {
  hat: {
    colour: P.hat,
    cuts: c => [
      { d: 'M-35 14C-38 -20 -20 -37 0 -37C20 -37 38 -20 35 14Z', fill: c },
      { d: circ(0, -40, 13), fill: P.cream },
      { d: 'M-31 5H31Q41 5 41 15Q41 25 31 25H-31Q-41 25 -41 15Q-41 5 -31 5Z', fill: lighten(c, 0.24) },
    ],
    details: c => `<path d="M-24 9v12M-8 9v12M8 9v12M24 9v12" stroke="${c}" stroke-width="5" stroke-linecap="round" opacity=".75"/><path d="M-24 -4Q-22 -22 -9 -28" fill="none" stroke="${lighten(c, 0.3)}" stroke-width="6" stroke-linecap="round"/><circle cx="-4" cy="-44" r="4" fill="#fff"/>`,
  },
  glasses: {
    colour: P.glasses,
    cuts: c => [{ d: circ(-20, 0, 15.5), fill: c, w: 8 }, { d: circ(20, 0, 15.5), fill: c, w: 8 }, { d: 'M-5 -3Q0 -8 5 -3M-35 -4L-41 -7M35 -4L41 -7', fill: c, w: 7 }],
    details: () => `<path d="M-28 -5Q-26 -10 -21 -11M12 -5Q14 -10 19 -11" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".9"/>`,
  },
  moustache: {
    colour: P.moustache,
    cuts: c => [{ d: comma(1), fill: c }, { d: comma(-1), fill: c }],
    details: c => `<path d="M8 -6Q17 -9 23 -1M-8 -6Q-17 -9 -23 -1" fill="none" stroke="${lighten(c, 0.32)}" stroke-width="3.5" stroke-linecap="round"/>`,
  },
  bow: {
    colour: P.bow,
    cuts: c => [{ d: wing(1), fill: c }, { d: wing(-1), fill: c }, { d: 'M-5 -8H5Q9 -8 9 -4V4Q9 8 5 8H-5Q-9 8 -9 4V-4Q-9 -8 -5 -8Z', fill: darken(c, 0.25) }],
    details: () => [[-22, -7], [-20, 6], [22, -7], [20, 6]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="${P.light}"/>`).join(''),
  },
  flower: {
    colour: P.flower,
    cuts: c => petals.map(d => ({ d, fill: c })).concat({ d: circ(0, 0, 8.5), fill: P.gold }),
    details: c => `<circle cx="-2" cy="-2" r="3" fill="${P.goldLight}"/><circle cx="-7" cy="-14" r="3.5" fill="${lighten(c, 0.4)}"/>`,
  },
}
export const wearColour = (w: Wear): string => SHAPES[w].colour

const stroke = (c: Cut, colour: string, more: number) =>
  c.w ? `<path d="${c.d}" fill="none" stroke="${colour}" stroke-width="${c.w + more}" stroke-linecap="round"/>`
    : `<path d="${c.d}" fill="${colour}" stroke="${colour}" stroke-width="${more}" stroke-linejoin="round"/>`

/** One accessory centred on 0,0 at the size a potato wears it, with a cream paper edge. `foam`: modelled from bath foam. */
export function wearArt(w: Wear, o: { foam?: boolean; shadow?: boolean } = {}): string {
  const s = SHAPES[w], cuts = s.cuts(o.foam ? '#ffffff' : s.colour)
  const edge = o.foam ? P.foam3 : P.cream
  return (o.shadow === false ? '' : `<g opacity=".16" transform="translate(1.5 5)">${cuts.map(c => stroke(c, C.ink, 7)).join('')}</g>`) +
    cuts.map(c => stroke(c, edge, 8)).join('') +
    cuts.map(c => (c.w ? stroke(c, o.foam ? '#ffffff' : c.fill, 0) : `<path d="${c.d}" fill="${o.foam ? (c.fill === P.cream || c.fill === '#ffffff' ? '#ffffff' : P.foam2) : c.fill}"/>`)).join('') +
    (o.foam ? '' : s.details(s.colour))
}
/** A warm rim behind an accessory that matters right now. */
export const wearGlow = (w: Wear): string => { const cuts = SHAPES[w].cuts(P.goldLight); return cuts.map(c => stroke(c, P.gold, 24)).join('') + cuts.map(c => stroke(c, P.goldLight, 17)).join('') }
/** The fat red bar that means "not". */
export const bar = (r: number): string =>
  `<path d="M${-r} ${r * 0.62}L${r} ${-r * 0.62}" stroke="${P.cream}" stroke-width="${r * 0.42}" stroke-linecap="round"/><path d="M${-r} ${r * 0.62}L${r} ${-r * 0.62}" stroke="${P.bar}" stroke-width="${r * 0.27}" stroke-linecap="round"/>`

/** Half the width and height an accessory needs, to fit it into round frames. */
export const WEAR_BOX: Record<Wear, { rx: number; ry: number; cy: number }> = {
  hat: { rx: 43, ry: 40, cy: -14 }, glasses: { rx: 43, ry: 20, cy: 0 }, moustache: { rx: 40, ry: 15, cy: 1 },
  bow: { rx: 32, ry: 18, cy: 0 }, flower: { rx: 25, ry: 25, cy: 1 },
}
/** The picture on a rope, centred: about `size` wide. */
export function wearIcon(w: Wear, size: number): string {
  const b = WEAR_BOX[w], k = Math.min(size / (2 * b.rx), size / (2.05 * b.ry), size / 58)
  return `<g transform="scale(${k.toFixed(3)}) translate(0 ${-b.cy})">${wearArt(w)}</g>`
}
/** A small copy of a crossed-out rope's disc: "this is what he does not have". Its tip points down to his head. */
export const missingArt = (w: Wear): string =>
  `<path d="M-13 24L0 43L13 24Z" fill="${P.brassDark}"/><circle cy="2" r="35" fill="${P.brassDark}"/><circle r="34" fill="${P.brass}"/><circle r="28.500" fill="${P.cream}"/><g opacity=".6">${wearIcon(w, 48)}</g>${bar(21)}`
