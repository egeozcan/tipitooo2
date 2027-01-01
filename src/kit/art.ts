import { C, darken, lighten } from './color'
import { blob, cut, heart, smooth, star } from './svg'

export type Mood = 'smile' | 'happy' | 'joy' | 'wow' | 'sad' | 'sleepy' | 'cheeky' | 'grumpy' | 'yum'
export interface FaceOpts {
  cheeks?: string | false
  /** Eye and line colour. */
  ink?: string
  /** Half the distance between the eyes. Default 22. */
  gap?: number
  /** Where the pupils look, each -1…1. */
  look?: [number, number]
}
/**
 * The house face: dot eyes, pink cheeks, a small mouth. Centred on 0,0; at size 1 it is about
 * 80 wide and 45 high. Use it on every character so that the whole cast looks related.
 * The parts carry the classes `eyes` and `mouth`; eyes with class `blink` blink by themselves.
 */
export function face(mood: Mood = 'smile', size = 1, o: FaceOpts = {}): string {
  const ink = o.ink ?? C.ink, g = o.gap ?? 22, [lx, ly] = o.look ?? [0, 0]
  const dot = (x: number, r = 6.5) =>
    `<circle cx="${x + lx * 4}" cy="${-6 + ly * 4}" r="${r}" fill="${ink}"/><circle cx="${x + lx * 4 + r * 0.32}" cy="${-6 + ly * 4 - r * 0.36}" r="${r * 0.32}" fill="#fff"/>`
  const arc = (x: number, up: boolean) =>
    `<path d="M${x - 9} ${up ? -3 : -7}Q${x} ${up ? -16 : 4} ${x + 9} ${up ? -3 : -7}" fill="none" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>`
  const line = (d: string, w = 5) => `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
  const open = (w: number, h: number, y = 7) =>
    `<path d="M${-w} ${y}Q0 ${y + h * 0.25} ${w} ${y}Q${w * 0.9} ${y + h} 0 ${y + h}Q${-w * 0.9} ${y + h} ${-w} ${y}Z" fill="#8c2f45"/><ellipse cx="0" cy="${y + h * 0.8}" rx="${w * 0.5}" ry="${h * 0.22}" fill="#ff8fa3"/>`
  let eyes = dot(-g) + dot(g), mouth = '', brow = '', blink = true
  switch (mood) {
    case 'smile': mouth = line('M-9 8Q0 17 9 8'); break
    case 'happy': mouth = open(12, 14); break
    case 'joy': eyes = arc(-g, true) + arc(g, true); mouth = open(14, 17, 5); blink = false; break
    case 'wow': eyes = dot(-g, 8.5) + dot(g, 8.5); mouth = '<ellipse cx="0" cy="15" rx="7" ry="9" fill="#8c2f45"/>'; break
    case 'sad': mouth = line('M-9 16Q0 6 9 16'); brow = line(`M${-g - 8} -17L${-g + 6} -23M${g + 8} -17L${g - 6} -23`, 4); break
    case 'sleepy': eyes = arc(-g, false) + arc(g, false); mouth = line('M-5 11Q0 15 5 11'); blink = false; break
    case 'cheeky': eyes = dot(-g) + arc(g, true); mouth = line('M-9 8Q0 17 9 8') + '<path d="M1 12.500Q3 22 9 18Q12 13 9 8Z" fill="#ff8fa3"/>'; blink = false; break
    case 'grumpy': brow = line(`M${-g - 9} -21L${-g + 8} -16M${g + 9} -21L${g - 8} -16`, 4.5); mouth = line('M-8 13Q0 7 8 13'); break
    case 'yum': eyes = arc(-g, true) + arc(g, true); mouth = line('M-11 7Q0 17 11 7') + '<path d="M3 11Q5 22 11 17Q13 11 10 8Z" fill="#ff8fa3"/>'; blink = false; break
  }
  const cheeks = o.cheeks === false ? '' : [-1, 1].map(s =>
    `<ellipse cx="${s * (g + 13)}" cy="7" rx="8" ry="5.5" fill="${o.cheeks ?? C.pink}" opacity=".75"/>`).join('')
  return `<g transform="scale(${size})">${cheeks}<g class="eyes${blink ? ' blink' : ''}" style="animation-delay:-${((g * 7 + mood.length * 13) % 40) / 10}s">${eyes}</g>${brow}<g class="mouth">${mouth}</g></g>`
}

export type TipiPose = 'idle' | 'talk' | 'joy' | 'think'
/** Tukan Tipi, the host. About 200 high, centred on 0,0. The lower beak has class `jaw`. */
export function tipi(pose: TipiPose = 'idle'): string {
  const joy = pose === 'joy', think = pose === 'think'
  const eye = joy
    ? `<path d="M-19 -38Q-7 -54 5 -38" fill="none" stroke="${C.ink}" stroke-width="7" stroke-linecap="round"/>`
    : `<g class="eyes blink"><circle cx="${think ? -3 : -6}" cy="${think ? -46 : -41}" r="9.5" fill="${C.ink}"/><circle cx="${think ? 0 : -3}" cy="${think ? -50 : -45}" r="3.4" fill="#fff"/></g>`
  const wing = (d: string, attrs = '') => cut.path(d, '#241d52', { sh: 4, attrs })
  return `<g>
    ${cut.path('M-46 52L-92 104Q-70 112 -58 100Q-46 110 -36 98L-18 66Z', '#241d52', { sh: 4 })}
    <path d="M-20 86v18M12 86v18" stroke="${C.marigold}" stroke-width="9" stroke-linecap="round"/>
    ${cut.path('M-62 20C-66 -58 -44 -94 -4 -94C38 -94 52 -60 50 -22C50 40 40 92 -8 92C-48 92 -60 62 -62 20Z', C.ink)}
    <path d="M-34 -22C-38 -62 -20 -74 4 -72C30 -70 42 -46 38 -16C36 16 26 34 2 34C-24 34 -32 10 -34 -22Z" fill="${C.snow}"/>
    <path d="M-30 22C-16 40 18 40 32 14C32 40 20 56 2 56C-18 56 -28 42 -30 22Z" fill="${C.tomato}"/>
    <circle cx="-6" cy="-42" r="20" fill="${C.sky}"/>
    ${eye}
    <ellipse cx="-20" cy="-14" rx="10" ry="7" fill="${C.pink}" opacity=".8"/>
    <g class="jaw">${cut.path('M22 -20C60 -16 92 -14 104 -2C92 14 50 14 22 2Z', '#e8862a', { sh: 3 })}</g>
    ${cut.path('M16 -54C52 -78 104 -66 116 -22C119 -8 110 -6 104 -14C82 -24 48 -20 18 -14C10 -28 10 -44 16 -54Z', C.marigold, { sh: 3 })}
    <path d="M94 -56C108 -48 114 -34 116 -22C119 -8 110 -6 104 -14C98 -18 92 -20 86 -21C96 -30 98 -44 94 -56Z" fill="${C.tomato}"/>
    <path d="M30 -52C44 -60 60 -60 72 -56" fill="none" stroke="${C.lemon}" stroke-width="6" stroke-linecap="round"/>
    ${cut.path('M-14 -92Q-22 -116 -40 -112Q-30 -104 -28 -90ZM0 -94Q2 -122 -16 -128Q-12 -112 -16 -92Z', C.ink, { sh: 0 })}
    ${joy ? wing('M-56 0C-92 -20 -112 -52 -104 -72C-82 -70 -52 -44 -40 -16Z') : wing('M-60 -4C-84 20 -84 56 -62 72C-46 56 -38 20 -44 -6Z', 'class="wing"')}
  </g>`
}

/** Five-lobed paper cloud, about `w` wide, centred. */
export const cloud = (w = 200, fill: string = C.snow, o?: { sh?: number }): string => {
  const k = w / 200
  return cut.path(smooth([[-92, 22], [-84, -12], [-52, -22], [-34, -50], [6, -54], [30, -34], [62, -34], [88, -6], [92, 24], [50, 34], [-50, 34]].map(([x, y]) => [x * k, y * k] as const)), fill, o)
}
/** Sun with rounded rays. Add `spin` class yourself if it should turn. */
export const sun = (r = 60, fill: string = C.marigold, withFace = true): string =>
  cut.path(star(r * 1.5, 12, 0.72, r * 0.18), lighten(fill, 0.25), { sh: 0 }) + cut.circle(0, 0, r, fill) + (withFace ? face('smile', r / 62) : '')
/** Round-crowned paper tree standing on y = 0. */
export const tree = (h = 260, leaf: string = C.grass, trunk: string = C.cocoa, seed = 1): string => {
  const r = h * 0.32
  return cut.path(`M${-h * 0.05} 0L${-h * 0.035} ${-h * 0.5}L${h * 0.035} ${-h * 0.5}L${h * 0.05} 0Z`, trunk) +
    `<g transform="translate(0 ${-h * 0.66})">${cut.path(blob(r, r * 1.05, 7, 0.07, seed), leaf)}<path d="${blob(r * 0.55, r * 0.5, 6, 0.1, seed + 3)}" fill="${lighten(leaf, 0.18)}" transform="translate(${-r * 0.25} ${-r * 0.25})"/></g>`
}
/** Flower with a stem that grows from y = 0 upwards. */
export const flower = (h = 90, petal: string = C.pink, petals = 6): string => {
  let p = ''
  for (let i = 0; i < petals; i++) p += `<ellipse cx="0" cy="${-h * 0.2}" rx="${h * 0.12}" ry="${h * 0.17}" fill="${petal}" transform="rotate(${(360 / petals) * i})"/>`
  return `<path d="M0 0Q${h * 0.08} ${-h * 0.4} 0 ${-h * 0.75}" fill="none" stroke="${darken(C.grass, 0.38)}" stroke-width="${h * 0.07}" stroke-linecap="round"/><path d="M0 ${-h * 0.25}Q${h * 0.25} ${-h * 0.45} ${h * 0.3} ${-h * 0.2}Q${h * 0.12} ${-h * 0.12} 0 ${-h * 0.25}Z" fill="${darken(C.grass, 0.38)}"/><g transform="translate(0 ${-h * 0.75})">${p}<circle r="${h * 0.12}" fill="${C.marigold}"/></g>`
}
/** Rolling hill band that fills everything below its edge. For backgrounds. */
export const hills = (x: number, w: number, y: number, amp: number, waves: number, depth: number, fill: string, phase = 0): string => {
  let d = `M${x} ${y + depth}L${x} ${y}`
  const n = waves * 2
  for (let i = 0; i < n; i++) {
    const x0 = x + (w / n) * i, x1 = x + (w / n) * (i + 1), up = (i + phase) % 2 === 0 ? -amp : amp
    d += `Q${((x0 + x1) / 2).toFixed(1)} ${(y + up).toFixed(1)} ${x1.toFixed(1)} ${y}`
  }
  return `<path d="${d}L${x + w} ${y + depth}Z" fill="${fill}"/>`
}
/** Soft flat shadow for things standing on ground. */
export const shadow = (rx: number, ry = rx * 0.22, y = 0): string => `<ellipse cx="0" cy="${y}" rx="${rx}" ry="${ry}" fill="${C.ink}" opacity=".14"/>`
export const heartArt = (r = 40, fill: string = C.rose): string => cut.path(heart(r), fill)
export const starArt = (r = 40, fill: string = C.marigold): string => cut.path(star(r), fill)

const PALM = 'M2 14C2 -2 26 -2 26 14L26 62C32 54 48 56 49 66C55 60 68 63 69 73C76 69 86 73 86 83L86 112C86 140 70 156 44 156C20 156 8 146 -2 126L-20 92C-26 78 -10 70 -2 82L2 88Z'
/** The ghost hand that shows what to do. Its fingertip is at 0,0. The thin dark rim keeps it visible on snow and foam. */
export const hand = (): string =>
  `<g transform="rotate(-18) translate(-14 -6)"><path d="${PALM}" fill="none" stroke="${C.ink}" stroke-width="7" stroke-linejoin="round" opacity=".38"/>${cut.path(PALM, C.snow, { sh: 8 })}<path d="M8 14C8 6 20 6 20 14V22H8Z" fill="#ffd9d2"/></g>`
