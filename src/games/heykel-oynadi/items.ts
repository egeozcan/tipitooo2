import { C, darken, lighten, star } from '../../kit'
import { P, type Paint } from './palette'

/** Things a statue can hold. The first four belong to somebody, the others are impostors. */
export type Item = 'sword' | 'jug' | 'disc' | 'trumpet' | 'leek' | 'umbrella' | 'teapot' | 'lahmacun'
export const IMPOSTORS: readonly Item[] = ['leek', 'umbrella', 'teapot', 'lahmacun']
/** Worn in the middle of the face. */
export type FaceItem = 'moustache' | 'dummy'

const LEEK = '#5FA14A', STEEL = '#C4D3E2', CLAY = '#D07B4C', BRASS = '#E2A63C', TIN = '#3F86B8'

/** The grip is at 0,0 and the thing stands upwards from it, about 130 tall. */
const ART: Record<Item, (p: Paint) => string> = {
  sword: p => p.cut('M-17 -18L-21 -96C-20 -118 -8 -128 2 -136C14 -124 22 -112 21 -96L17 -18Z', STEEL) + p.flat('M2 -18L2 -136C14 -124 22 -112 21 -96L17 -18Z', darken(STEEL, 0.14)) +
    p.line('M-10 -36L-12 -92', '#FFFFFF', 5) + p.cutLine('M0 -6V26', '#7B4A3A', 17) + p.line('M-8 6L8 2M-8 18L8 14', '#A56B50', 4) + p.cut('M-40 -26C-44 -8 -30 -6 -22 -9H22C30 -6 44 -8 40 -26C32 -20 -32 -20 -40 -26Z', BRASS) + p.cutOval(0, 32, 12, 12, BRASS),
  jug: p => p.cutLine('M26 -86C62 -92 64 -44 38 -36', darken(CLAY, 0.2), 13) + p.cut('M-16 -92C-14 -80 -22 -76 -34 -66C-60 -42 -46 0 -18 4H18C46 0 60 -42 34 -66C22 -76 14 -80 16 -92Z', CLAY) +
    p.flat('M34 -66C60 -42 46 0 18 4H4C32 -10 40 -44 20 -72Z', darken(CLAY, 0.16)) + p.line('M-42 -42Q0 -28 42 -42', P.cream, 6) + p.line('M-40 -28L-28 -18L-14 -26L0 -14L14 -26L28 -18L40 -28', P.cream, 5) +
    p.cutOval(0, -94, 25, 9, lighten(CLAY, 0.18)) + p.oval(0, -95, 16, 5, darken(CLAY, 0.5)),
  disc: p => p.cutOval(0, -32, 54, 54, BRASS) + p.oval(0, -32, 41, 41, darken(BRASS, 0.18)) + p.oval(0, -32, 33, 33, lighten(BRASS, 0.18)) + `<g transform="translate(0 -32)">${p.flat(star(23, 8, 0.45), darken(BRASS, 0.28))}</g>` + p.line('M-42 -52Q-34 -70 -18 -76', '#FFF3CF', 6),
  trumpet: p => p.cutLine('M-22 -4C-30 -44 -22 -62 0 -62', darken(BRASS, 0.2), 11) + p.cut('M-8 34L-9 -52C-12 -84 -38 -94 -48 -126Q0 -142 48 -126C38 -94 12 -84 9 -52L8 34Z', BRASS) + p.flat('M8 34L9 -52C12 -84 38 -94 48 -126Q34 -134 14 -136C12 -96 2 -80 0 -50V34Z', darken(BRASS, 0.13)) +
    p.oval(0, -127, 47, 11, darken(BRASS, 0.42)) + [-34, -18, -2].map(y => p.cutLine(`M8 ${y}H26`, P.red, 11)).join('') + p.cutLine('M-10 36H10', darken(BRASS, 0.2), 12),
  leek: p => p.cut('M-10 -34C-22 -86 -62 -92 -70 -130C-44 -122 -30 -106 -20 -84C-26 -114 -18 -140 -4 -156C2 -136 4 -112 4 -88C12 -114 34 -132 60 -134C48 -100 20 -84 12 -34Z', darken(LEEK, 0.22)) +
    p.flat('M-8 -34C-14 -74 -10 -120 -4 -156C4 -128 6 -74 10 -34Z', lighten(LEEK, 0.12)) + p.line('M-14 -62C-24 -94 -40 -108 -58 -120M10 -62C18 -92 34 -112 50 -124', LEEK, 5) +
    p.line('M-9 48L-20 62M-3 51L-6 68M3 51L8 68M9 48L22 60', '#E9DDB0', 4) + p.cut('M-14 -50C-13 -20 -14 14 -18 32C-20 46 -12 54 0 54C12 54 20 46 18 32C14 14 13 -20 14 -50Z', '#F6F8DF') + p.flat('M-14 -50C-13 -36 -13 -22 -13 -10Q0 -22 13 -10C13 -22 13 -36 14 -50Z', '#BFDB86') + p.line('M7 -4C8 14 10 28 9 40', '#DDE5B8', 4),
  umbrella: p => p.cutLine('M0 -96V22C0 40 24 40 24 22', '#7B4A3A', 9) + p.cut('M-82 -84C-76 -138 -40 -158 0 -160C40 -158 76 -138 82 -84Q68 -98 55 -84Q41 -98 27 -84Q14 -98 0 -84Q-14 -98 -27 -84Q-41 -98 -55 -84Q-68 -98 -82 -84Z', P.red) +
    p.flat('M0 -160C-18 -146 -28 -118 -27 -84Q-41 -98 -55 -84C-52 -122 -32 -150 0 -160Z', P.cream) + p.flat('M0 -160C18 -146 28 -118 27 -84Q41 -98 55 -84C52 -122 32 -150 0 -160Z', P.cream) + p.cutLine('M0 -160V-170', '#7B4A3A', 9),
  teapot: p => p.cutLine('M-34 -26C-66 -26 -60 -66 -76 -70', darken(TIN, 0.12), 13) + p.cutLine('M38 -10C70 -12 70 -50 40 -52', '#4A3A44', 11) + p.cut('M-42 4C-54 -20 -48 -56 -34 -62H34C48 -56 54 -20 42 4Z', TIN) + p.flat('M42 4C54 -20 48 -56 34 -62H16C32 -48 32 -14 22 4Z', darken(TIN, 0.15)) +
    p.cutLine('M-22 -84C-42 -84 -40 -104 -50 -108', darken(TIN, 0.12), 10) + p.cut('M-27 -66C-36 -82 -30 -104 -21 -108H21C30 -104 36 -82 27 -66Z', lighten(TIN, 0.12)) + p.cutLine('M-24 -110Q0 -122 24 -110', darken(TIN, 0.1), 8) + p.cutOval(0, -123, 8, 8, P.red) + [-22, 0, 22].map(x => p.oval(x, -30, 6, 6, P.cream)).join(''),
  lahmacun: p => p.cut('M-54 -34C-58 -66 -30 -88 -2 -86C32 -90 58 -64 55 -32C58 0 30 22 0 20C-32 24 -56 -4 -54 -34Z', '#EBB366') + p.flat('M-43 -34C-46 -58 -24 -76 -1 -75C26 -78 46 -57 44 -32C46 -6 24 11 0 9C-26 12 -45 -10 -43 -34Z', '#C8472F') +
    [[-20, -50], [8, -58], [26, -36], [-2, -30], [-28, -20], [12, -8], [30, -14]].map(([x, y], i) => p.oval(x, y, 7, 5, i % 2 ? '#E8744A' : '#9E2F22')).join('') + p.line('M-12 -60L-6 -66M18 -46L25 -52M-18 -34L-11 -39M2 -18L9 -23M-14 -6L-7 -11', C.grass, 6) +
    p.cut('M20 -72C44 -82 62 -66 60 -46Q36 -42 20 -72Z', C.lemon),
}
export const itemArt = (p: Paint, id: Item): string => ART[id](p)
/** Middle of the thing, measured up from the grip. */
export const ITEM_MIDDLE = -48
/** Half the length of what is long: a finger may take it anywhere between its ends, and on the floor it lies on its side. */
export const ITEM_HALF: Partial<Record<Item, number>> = { sword: 48, leek: 62, trumpet: 48, umbrella: 62 }

/** How a thing leans (degrees, outwards) with the hand on the hip, out, or up. What can spill stays upright. */
const LEAN: Record<Item, readonly [number, number, number]> = {
  sword: [148, 38, 8], leek: [150, 40, 10], trumpet: [140, 42, 14], umbrella: [30, 14, 6], jug: [6, 0, 0], teapot: [6, 0, 0], disc: [70, 30, 0], lahmacun: [70, 30, 0],
}
export function itemLean(id: Item, t: number): number {
  const l = LEAN[id], i = t < 1 ? 0 : 1
  return l[i] + (l[i + 1] - l[i]) * (t - i)
}

/** Drawn around the mouth, big enough for anybody's face. `lift` lets a moustache fly. */
export const faceItemArt = (p: Paint, id: FaceItem, lift = 0): string => id === 'moustache'
  ? [1, -1].map(s => `<g transform="scale(${s} 1) rotate(${-lift})">${p.cut('M0 -9C16 -24 46 -20 64 -4C76 6 90 0 90 -18C106 8 86 30 58 24C34 20 12 14 0 5Z', P.slate)}${p.line('M18 -4C34 -4 48 6 64 12', lighten(P.slate, 0.25), 4)}</g>`).join('')
  : p.cutOval(0, 0, 32, 23, '#79C7D9') + p.oval(-3, -3, 23, 14, '#A5DEE8') + p.cutOval(0, 2, 13, 13, P.red) + p.cutLine('M-13 10C-14 34 14 34 13 10', P.red, 8)
