import { C, cut, darken, face, lighten, mix, type Mood } from '../../kit'
import { ingredientArt, type Kind } from './ingredient-art'
import { P } from './palette'

/**
 * The cauldron, 500 wide and 300 high. Its origin is the middle of its foot; the mouth is at MOUTH.
 * It is drawn in slices, so that the soup, the spoon and whoever bobs can stand between its back and its front.
 */
export const MOUTH = { y: -255, rx: 210, ry: 88 }
/** Half the height of the soup's surface. */
export const SOUP_RX = 186, SOUP_RY = 66, SOUP_Y = -248
/** How far the face travels when the pot spins. */
export const GIRTH = 232

const flat = (d: string, fill: string, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`
const line = (d: string, colour: string, w: number, more = '') => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`
const oval = (cx: number, cy: number, rx: number, ry: number, fill: string, more = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`

/** The bulb. `tummy` 0…4 makes it rounder. */
const belly = (tummy: number): string => {
  const w = 246 + tummy * 7, low = 190 + tummy * 8
  return `M-200 -246C-204 -222 -${w} -196 -${w} -122C-${w} -48 -${low} -2 -112 0L112 0C${low} -2 ${w} -48 ${w} -122C${w} -196 204 -222 200 -246A192 76 0 0 1 -200 -246Z`
}
const shade = (tummy: number): string => {
  const w = 246 + tummy * 7, low = 190 + tummy * 8
  return `M200 -246C204 -222 ${w} -196 ${w} -122C${w} -48 ${low} -2 112 0L-112 0C-150 0 -184 -10 -208 -34C-60 2 150 6 168 -130C172 -160 160 -184 146 -200A192 76 0 0 0 200 -246Z`
}
const ear = (side: number): string => `<g transform="translate(${side * 238} -190) scale(${side} 1)">${cut.stroke('M-8 -24C34 -38 50 -8 44 14C38 38 8 40 -10 24', P.copperDark, 17)}${line('M4 -24C30 -30 42 -10 38 6', P.shine, 5)}${cut.circle(-6, -24, 13, P.copper, { sh: 2 })}${cut.circle(-8, 24, 13, P.copper, { sh: 2 })}</g>`

/** Ears, the far rim and the tin inside. */
export const potBack = (): string => ear(-1) + ear(1) + oval(0, MOUTH.y, 218, 94, P.copper) + oval(0, MOUTH.y - 3, 211, 86, P.shine) + oval(0, MOUTH.y, 196, 76, P.tinDark) + oval(0, MOUTH.y + 10, 190, 68, P.tin)
/** An empty pot with its lid ajar: all dark inside. */
export const hollowArt = (): string => oval(0, MOUTH.y, 196, 76, P.copperDeep) + oval(0, MOUTH.y + 10, 190, 68, darken(P.copperDeep, 0.22))

/** The soup, its eddies (`.eddy`) and the place where the bubbles go (`.bubbles`). */
export const soupArt = (colour: string): string => `<g class="soup">${oval(0, SOUP_Y, SOUP_RX, SOUP_RY, colour)}</g>
  <g transform="translate(0 ${SOUP_Y}) scale(1 ${(SOUP_RY / SOUP_RX).toFixed(3)})"><g class="eddy" fill="none" stroke="#fff" stroke-linecap="round" opacity=".42">${[0, 120, 240].map(a => `<path d="M150 0A150 150 0 0 1 75 130M104 24A108 108 0 0 1 30 104M56 20A60 60 0 0 1 0 60" stroke-width="13" transform="rotate(${a})"/>`).join('')}</g></g>`

/** Body, near rim, shine and dent. The face lies on top of it. */
export const potFront = (tummy: number): string => cut.path(belly(tummy), P.copper, { sh: 9 }) + flat(shade(tummy), P.copperDark, 'opacity=".55"') +
  flat('M-206 -150C-204 -184 -186 -206 -164 -216C-172 -196 -184 -172 -184 -140C-184 -112 -206 -116 -206 -150Z', P.shine) + oval(-190, -84, 11, 17, P.shine) +
  // The dented cheek.
  `<g transform="translate(196 -66) rotate(-34)">${oval(0, 0, 27, 17, P.copperDeep, 'opacity=".5"')}${line('M-20 11C-8 21 14 20 24 6', P.shine, 5)}</g>` +
  flat('M-200 -246A192 76 0 0 0 200 -246L203 -226A200 84 0 0 1 -203 -226Z', P.copperDeep, 'opacity=".45"')
export const potRim = (): string => cut.path(`M-218 ${MOUTH.y}A218 94 0 0 0 218 ${MOUTH.y}L190 ${MOUTH.y}A190 70 0 0 1 -190 ${MOUTH.y}Z`, P.copper, { sh: 7 }) +
  line(`M-204 ${MOUTH.y + 8}A204 82 0 0 0 40 ${MOUTH.y + 80}`, P.shine, 8) + line(`M-178 ${MOUTH.y + 45}A196 82 0 0 0 -130 ${MOUTH.y + 62}`, P.glint, 7)
/** What the far side of the pot looks like when it spins: a riveted patch. */
export const potPatch = (): string => `<g transform="rotate(-7)">${cut.rect(-62, -44, 124, 88, 14, P.shine, { sh: 4 })}<rect x="-52" y="-35" width="104" height="70" rx="9" fill="${lighten(P.copper, 0.16)}"/>${[[-50, -32], [50, -32], [-50, 32], [50, 32]].map(([x, y]) => cut.circle(x, y, 7, P.copperDark, { sh: 2 })).join('')}</g>`

export type PotMood = Mood | 'toot' | 'brr' | 'dizzy'
/** The cauldron's face, about 190 wide. */
export function potFace(mood: PotMood, S = 2.4): string {
  const e = (x: number, y: number, r: number, f: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`
  const cheeks = (c: string, rx = 9, y = 7) => [-37, 37].map(x => oval(x, y, rx, rx * 0.7, c)).join(''), eyes = e(-23, -6, 7, C.ink) + e(23, -6, 7, C.ink) + e(-20.5, -8.5, 2.4, '#fff') + e(25.5, -8.5, 2.4, '#fff')
  if (mood === 'toot') return `<g transform="scale(${S})">${cheeks('#FF8D74', 13, 6)}${line('M-31 -10Q-23 -2 -15 -10M15 -10Q23 -2 31 -10', C.ink, 5)}<circle cy="13" r="10" fill="#7a2338"/><circle cy="13" r="10" fill="none" stroke="${P.shine}" stroke-width="4"/></g>`
  if (mood === 'brr') return `<g transform="scale(${S})">${cheeks('#9AD8EE')}${eyes}${line('M-34 -20L-18 -24M34 -20L18 -24', C.ink, 4)}<path d="M-15 8Q0 3 15 8V18Q0 22 -15 18Z" fill="#fff" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"/>${line('M-7 7V19M0 6V20M7 7V19', C.ink, 2.5)}</g>`
  if (mood === 'dizzy') return `<g transform="scale(${S})">${cheeks('#FF9C86')}${[-23, 23].map(x => line(`M${x} -6c2 -3 6 0 4 4c-3 5 -11 2 -11 -4c0 -8 12 -11 17 -3`, C.ink, 3.4)).join('')}${line('M-12 12Q-6 6 0 12Q6 18 12 12', C.ink, 5)}</g>`
  return face(mood, S, { cheeks: '#FF9C86' })
}
/** Snow on the rim, icicles below it; fades in when the pot shivers. */
export const frostArt = (): string => {
  const edge = (x: number, more = 0) => +(MOUTH.y + Math.sqrt(Math.max(0, 1 - (x / 222) ** 2)) * 100 + more).toFixed(1)
  const drips = [[-196, 14, 30], [-158, 15, 62], [-108, 16, 34], [-62, 16, 42], [-8, 17, 58], [44, 16, 38], [96, 15, 34], [146, 16, 58], [190, 13, 30]]
  return cut.path(`M-222 ${MOUTH.y - 6}A222 100 0 0 0 222 ${MOUTH.y - 6}L190 ${MOUTH.y}A190 70 0 0 1 -190 ${MOUTH.y}Z`, P.frost, { sh: 5 }) +
    drips.map(([x, w, h]) => cut.path(`M${x - w} ${edge(x - w, -10)}L${x + w} ${edge(x + w, -10)}Q${x + 5} ${edge(x, h * 0.45)} ${x} ${edge(x, h)}Q${x - 5} ${edge(x, h * 0.45)} ${x - w} ${edge(x - w, -10)}Z`, P.frost, { sh: 3 })).join('') +
    line(`M-206 ${MOUTH.y + 8}A206 84 0 0 0 30 ${MOUTH.y + 82}`, '#fff', 11)
}

const bubbleHeap = (lobes: number[][]): string => lobes.map(([x, y, r]) => cut.circle(x, y, r, P.steam, { sh: 4 }) + `<path d="M${x - r * 0.55} ${y - r * 0.1}A${r * 0.6} ${r * 0.6} 0 0 1 ${x - r * 0.05} ${y - r * 0.6}" fill="none" stroke="${P.tin}" stroke-width="5" stroke-linecap="round"/>`).join('')
/** Foam, heaped up on the soup; its origin is the middle of the soup. */
export const foamArt = (): string => bubbleHeap([[-60, -38, 50], [64, -42, 52], [0, -60, 58], [-128, -16, 44], [130, -18, 44], [-88, 20, 50], [90, 20, 50], [0, 2, 62], [-36, 34, 46], [40, 36, 44]])
/** And where it runs over the front of the rim. */
export const spillArt = (): string => bubbleHeap([[-172, 46, 32], [-112, 76, 38], [-44, 92, 42], [30, 94, 44], [100, 80, 38], [164, 52, 32], [-80, 118, 27], [64, 126, 30], [-12, 128, 24]])

/** The big lid: a dome, 450 wide. Its origin is the middle of its edge, so it lies on the mouth at MOUTH.y. */
export const lidArt = (knob = ''): string => cut.path('M-226 0C-226 -20 -210 -32 -194 -36C-160 -96 -76 -124 0 -124C76 -124 160 -96 194 -36C210 -32 226 -20 226 0C226 54 125 96 0 96C-125 96 -226 54 -226 0Z', P.copper, { sh: 9 }) +
  flat('M70 -116C140 -98 178 -64 194 -36C210 -32 226 -20 226 0C226 54 125 96 0 96C-60 96 -116 87 -156 70C40 78 176 44 156 -30C146 -66 104 -100 70 -116Z', P.copperDark, 'opacity=".5"') +
  line('M-200 2C-182 44 -70 72 20 71', P.shine, 9) + flat('M-156 -46C-126 -88 -84 -104 -46 -109C-84 -88 -112 -66 -128 -42C-138 -30 -164 -32 -156 -46Z', P.shine) +
  (knob || cut.ellipse(0, -124, 44, 14, P.copperDark, { sh: 4 }) + cut.circle(0, -150, 31, P.copper, { sh: 4 }) + `<circle cx="-10" cy="-160" r="8.5" fill="${P.glint}"/>`)
/** Lid of a little pot: its first ingredient is the knob. */
export const littleLid = (kind: Kind | null): string => lidArt(kind ? `<g transform="translate(0 -176) scale(1.7)">${ingredientArt(kind, 'sleepy')}</g>` : '')
/** A ribbon of the soup's colour round the foot of a little pot. */
export const bandArt = (colour: string): string => flat('M-238 -84C-236 -66 -228 -50 -216 -38C-120 8 120 8 216 -38C228 -50 236 -66 238 -84C120 -36 -120 -36 -238 -84Z', colour) +
  line('M-228 -62C-120 -14 120 -14 228 -62', mix(colour, '#ffffff', 0.45), 7)

// ---------------------------------------------------------------- fire, steam, spoon

const stone = (x: number, w: number, c: string) => `<g transform="translate(${x} 0)">${cut.path(`M-${w} 14C-${w} -16 -${w * 0.5} -26 0 -26C${w * 0.6} -26 ${w} -14 ${w} 14Z`, c, { sh: 5 })}${flat(`M-${w * 0.72} -2C-${w * 0.6} -16 -${w * 0.3} -20 -${w * 0.05} -20C-${w * 0.35} -12 -${w * 0.5} -4 -${w * 0.5} 4Z`, lighten(c, 0.3))}</g>`
export const hearthArt = (): string => `<ellipse cx="0" cy="6" rx="250" ry="26" fill="${darken(P.mossDark, 0.25)}" opacity=".55"/>` + [[-176, 40, P.stoneDark], [176, 42, P.stoneDark], [-118, 34, P.stone], [122, 32, P.stone], [-36, 26, P.stoneDark], [44, 28, P.stone]].map(([x, w, c]) => stone(x as number, w as number, c as string)).join('')
/** One paper flame standing on y = 0. */
export const flameArt = (h: number): string => `<g>${cut.path(`M-${h * 0.36} 0C-${h * 0.5} -${h * 0.34} -${h * 0.16} -${h * 0.5} -${h * 0.1} -${h}C${h * 0.18} -${h * 0.8} ${h * 0.16} -${h * 0.62} ${h * 0.24} -${h * 0.52}C${h * 0.5} -${h * 0.3} ${h * 0.42} -${h * 0.08} ${h * 0.34} 0Z`, P.flameRed, { sh: 4 })}${flat(`M-${h * 0.24} 0C-${h * 0.32} -${h * 0.28} -${h * 0.04} -${h * 0.36} -${h * 0.02} -${h * 0.68}C${h * 0.2} -${h * 0.5} ${h * 0.34} -${h * 0.2} ${h * 0.24} 0Z`, P.flame)}${flat(`M-${h * 0.13} 0C-${h * 0.16} -${h * 0.18} ${h * 0.02} -${h * 0.22} ${h * 0.03} -${h * 0.38}C${h * 0.16} -${h * 0.26} ${h * 0.18} -${h * 0.1} ${h * 0.14} 0Z`, P.flameHot)}</g>`
