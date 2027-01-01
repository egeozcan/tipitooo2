import { C, darken, lighten, smooth, type Pts } from '../../kit'
import { P } from './palette'

export type Kind = 'fistik' | 'findik' | 'ceviz' | 'kestane' | 'badem' | 'leblebi' | 'dede'
export type Eyes = 'open' | 'joy' | 'tight' | 'shut'

/** Everything a face and a shell can do. All numbers can be tweened. */
export interface Pose {
  /** Shell and mouth: 0 shut … 1 wide open; the crack overshoots. */
  open: number
  /** Swollen cheeks, 0 … 1. */
  puff: number
  /** Trembling of the pressed lips, in units. */
  wave: number
  /** Runs with the time: moves the trembling lips and the tears. */
  phase: number
  /** Shut mouth: -1 sulks … 1 smiles. */
  smile: number
  lookX: number; lookY: number
  eyes: Eyes
  /** Eyelids, 0 open … 1 shut. */
  lidL: number; lidR: number
  /** -1 pulled down … 1 raised. */
  browL: number; browR: number
  /** Kestane: fountains of tears, 0 … 1. */
  cry: number
  /** Sleepers: size of the bubble at the nose, 0 … 1. */
  bubble: number
  /** Fındık: scarf held wide open, 0 … 1. */
  hug: number
  /** How far the loose ends (scarf, leaf) lag behind, in degrees. */
  flap: number
  /** Ceviz Dede: back turned, 0 or 1. */
  back: number
  /** Ceviz Dede: eyebrows landed upside down, 0 or 1. */
  flip: number
}
export const REST: Pose = {
  open: 0, puff: 0, wave: 0, phase: 0, smile: 0, lookX: 0, lookY: 0, eyes: 'open', lidL: 0, lidR: 0, browL: 0, browR: 0, cry: 0, bubble: 0, hug: 0, flap: 0, back: 0, flip: 0,
}
type Attrs = Record<string, string | number>
/** Attributes per class name: what changes when the pose changes. */
export type Parts = Record<string, Attrs>
type Put = (cls: string) => string
export interface NutArt { parts: (p: Pose) => Parts; markup: (a: Put) => string }

const n1 = (v: number) => +v.toFixed(1)
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))

// ------------------------------------------------------------------------------------------ faces

interface EyeStyle { r: number; line: string; white?: number }
/** One eye: pupil, highlight and the line that is a lid, a happy arc or a squeezed wedge. */
function eye(k: 'eL' | 'eR', x: number, y: number, p: Pose, { r, line, white }: EyeStyle): Parts {
  const lid = k === 'eL' ? p.lidL : p.lidR, mode: Eyes = p.eyes === 'open' && lid > 0.86 ? 'shut' : p.eyes
  const gone = { d: 'M0 0' }, far = white ? white - r : r * 0.62
  if (mode !== 'open') {
    const w = r * 1.35, s = k === 'eL' ? 1 : -1
    const d = mode === 'joy' ? `M${n1(x - w)} ${n1(y + r * 0.5)}Q${x} ${n1(y - r * 1.7)} ${n1(x + w)} ${n1(y + r * 0.5)}`
      : mode === 'shut' ? `M${n1(x - w)} ${n1(y - r * 0.1)}Q${x} ${n1(y + r * 1.6)} ${n1(x + w)} ${n1(y - r * 0.1)}`
        : `M${n1(x - s * r)} ${n1(y - r * 0.9)}L${n1(x + s * r)} ${y}L${n1(x - s * r)} ${n1(y + r * 0.9)}`
    return { [k]: gone, [k + 'h']: { r: 0 }, [k + 'l']: { d, stroke: line }, [k + 'w']: gone }
  }
  const cx = x + p.lookX * far, cy = y + p.lookY * far, R = white ?? r, oy = white ? y : cy, ox = white ? x : cx
  const cut = oy - R + 2 * R * lid, half = (rad: number, at: number) => Math.sqrt(Math.max(0, rad * rad - (cut - at) ** 2))
  const disc = (px: number, py: number, rad: number) => {
    if (cut <= py - rad) return `M${n1(px - rad)} ${n1(py)}a${rad} ${rad} 0 1 0 ${rad * 2} 0a${rad} ${rad} 0 1 0 ${-rad * 2} 0Z`
    if (cut >= py + rad) return 'M0 0'
    const h = half(rad, py)
    return `M${n1(px - h)} ${n1(cut)}A${rad} ${rad} 0 ${cut < py ? 1 : 0} 0 ${n1(px + h)} ${n1(cut)}Z`
  }
  const h = half(R, oy) + 2
  return {
    [k]: { d: disc(cx, cy, r) },
    [k + 'h']: { cx: n1(cx + r * 0.32), cy: n1(cy - r * 0.36), r: lid > 0.3 ? 0 : n1(r * 0.34) },
    [k + 'l']: lid > 0.05 ? { d: `M${n1(ox - h)} ${n1(cut)}Q${n1(ox)} ${n1(cut + 2)} ${n1(ox + h)} ${n1(cut)}`, stroke: line } : { ...gone, stroke: line },
    [k + 'w']: { d: white ? disc(x, y, white) : 'M0 0' },
  }
}
const eyeMarkup = (a: Put, r: number) => ['eL', 'eR'].map(k =>
  `<path ${a(k + 'w')} fill="#fff"/><path ${a(k)} fill="${C.ink}"/><circle ${a(k + 'h')} fill="#fff"/><path ${a(k + 'l')} fill="none" stroke-width="${n1(r * 0.76)}" stroke-linecap="round" stroke-linejoin="round"/>`).join('')

/** The mouth between two corners: a line that can tremble, or an open laugh with a tongue. */
function mouth(x: number, y: number, w: number, h: number, p: Pose): Parts {
  if (p.open > 0.05) {
    const H = h * p.open, W = w * (0.72 + 0.28 * Math.min(1, p.open))
    return {
      mO: { d: `M${n1(x - W)} ${n1(y)}Q${x} ${n1(y + H * 0.2)} ${n1(x + W)} ${n1(y)}Q${n1(x + W * 0.96)} ${n1(y + H)} ${x} ${n1(y + H)}Q${n1(x - W * 0.96)} ${n1(y + H)} ${n1(x - W)} ${n1(y)}Z` },
      mT: { cx: x, cy: n1(y + H * 0.82), rx: n1(W * 0.52), ry: n1(H * 0.2) }, mL: { d: 'M0 0' },
    }
  }
  return { mO: { d: 'M0 0' }, mT: { cx: 0, cy: 0, rx: 0, ry: 0 }, mL: { d: lips(x - w * 0.62, y + 3, x + w * 0.62, y + 3, p.smile * w * 0.42, p) } }
}
/** A pressed mouth line from corner to corner, sagging by `sag`, rippled by `wave`. */
function lips(x0: number, y0: number, x1: number, y1: number, sag: number, p: Pose): string {
  const at = (t: number): [number, number] => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + sag * 4 * t * (1 - t) + Math.sin(t * 15 + p.phase * 21) * p.wave * Math.sin(Math.PI * clamp(t, 0.04, 0.96))]
  const n = p.wave > 0.2 ? 12 : 4
  return smooth(Array.from({ length: n + 1 }, (_, i) => at(i / n)), false)
}
const mouthMarkup = (a: Put, line: string = C.ink, width = 5.5) =>
  `<path ${a('mO')} fill="${P.wine}"/><ellipse ${a('mT')} fill="${P.tongue}"/><path ${a('mL')} fill="none" stroke="${line}" stroke-width="${width}" stroke-linecap="round"/>`

const cheeks = (x: number, y: number, s: number, p: Pose, mid = 0): Parts => Object.fromEntries([-1, 1].map(k => [k < 0 ? 'cL' : 'cR',
  { cx: n1(mid + k * (x + p.puff * 5 * s)), cy: y, rx: n1(8 * s * (1 + p.puff * 0.55)), ry: n1(5.6 * s * (1 + p.puff * 0.7)) }]))
const cheekMarkup = (a: Put, o = 0.75) => `<ellipse ${a('cL')} fill="${C.pink}" opacity="${o}"/><ellipse ${a('cR')} fill="${C.pink}" opacity="${o}"/>`
/** Cheeks that swell out over the silhouette. */
const bulges = (x: number, y: number, r: number, p: Pose): Parts => ({ bL: { cx: n1(-x - p.puff * 7), cy: y, r: n1(r * p.puff) }, bR: { cx: n1(x + p.puff * 7), cy: y, r: n1(r * p.puff) } })
const bulgeMarkup = (a: Put, fill: string) => `<circle ${a('bL')} fill="${fill}"/><circle ${a('bR')} fill="${fill}"/>`
/** Two thin brows that only appear when they have something to say. */
const thinBrows = (x: number, y: number, p: Pose): Parts => ({
  wL: { d: `M${-x - 9} ${n1(y - p.browL * 5 - 1)}L${-x + 8} ${n1(y - p.browL * 10 + 2)}`, opacity: clamp(Math.abs(p.browL) * 3) },
  wR: { d: `M${x + 9} ${n1(y - p.browR * 5 - 1)}L${x - 8} ${n1(y - p.browR * 10 + 2)}`, opacity: clamp(Math.abs(p.browR) * 3) },
})
const thinBrowMarkup = (a: Put, c: string = C.ink) => ['wL', 'wR'].map(k => `<path ${a(k)} fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`).join('')
/** The sleeper's bubble, blown out of the nose. */
const bubble = (x: number, y: number, p: Pose): Parts => ({ zz: { transform: `translate(${x} ${y}) scale(${Math.max(0.001, p.bubble).toFixed(3)})` } })
const bubbleMarkup = (a: Put) => `<g ${a('zz')}><circle cx="14" cy="13" r="17" fill="${P.yawn}" opacity=".72"/><path d="M5 9Q8 3 15 2" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".9"/></g>`

/** A paper shape with its soft shadow; both follow the same class, so both move. */
const sheet = (a: Put, cls: string, fill: string, sh = 6) => `<path ${a(cls)} fill="${C.ink}" opacity=".15" transform="translate(2 ${sh})"/><path ${a(cls)} fill="${fill}"/>`
const fixed = (d: string, fill: string, sh = 6) => `<path d="${d}" fill="${C.ink}" opacity=".15" transform="translate(2 ${sh})"/><path d="${d}" fill="${fill}"/>`
const line = (d: string, c: string, w: number, o = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o < 1 ? ` opacity="${o}"` : ''}/>`

// ------------------------------------------------------------------------------------------ fıstık

/** Six pistachios; each is a row: shell, what it wears, its own laugh, its note and how it claps. */
export interface Look { shell: string; shade: string; wear: string; laugh: string; pitch: number; note: string; clap: string }
const sprig = `<g class="flap"><path d="M0 2C-4 -14 -16 -26 -30 -26C-28 -12 -16 -2 0 2Z" fill="${P.kernelDark}"/><path d="M0 2C0 -16 10 -30 26 -34C28 -18 16 -4 0 2Z" fill="${P.kernel}"/></g>`
const salt = [[-34, -52, 20], [-8, -66, -12], [24, -60, 30], [48, -42, 8]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-8" y="-8" width="16" height="16" rx="3" fill="${C.ink}" opacity=".13" transform="translate(1 4)"/><rect x="-8" y="-8" width="16" height="16" rx="3" fill="#fff"/><path d="M-8 2L2 -8H5Q8 -8 8 -5V-3L-3 8H-5Q-8 8 -8 5Z" fill="#dfeaf2"/></g>`).join('')
export const LOOKS: Look[] = [
  { shell: P.shell, shade: P.shellShade, wear: `<g transform="translate(2 -60)">${sprig}</g>`, laugh: 'kikir', pitch: 1, note: 'C5', clap: 'x.x.x.x' },
  { shell: '#f3dcb4', shade: '#dcba82', laugh: 'hickirik', pitch: 1, note: 'E5', clap: 'x..x..x',
    wear: `${line('M-36 -24H-44Q-58 -25 -64 -10M58 -24H66', C.tomato, 5)}<circle cx="-15" cy="-24" r="19" fill="#fff" opacity=".55"/><circle cx="37" cy="-24" r="19" fill="#fff" opacity=".55"/><circle cx="-15" cy="-24" r="19" fill="none" stroke="${C.tomato}" stroke-width="5.5"/><circle cx="37" cy="-24" r="19" fill="none" stroke="${C.tomato}" stroke-width="5.5"/>${line('M5 -27Q11 -32 17 -27', C.tomato, 5)}` },
  { shell: '#ece2cf', shade: '#cfc0a4', laugh: 'hirilti', pitch: 1, note: 'G5', clap: 'xx..xx.',
    wear: `${fixed('M-52 -42C-48 -74 -22 -88 6 -86C36 -84 56 -66 58 -36C30 -54 -18 -56 -52 -42Z', C.teal, 4)}${fixed('M-58 -36C-28 -54 32 -54 64 -30L66 -42C34 -66 -30 -68 -60 -48Z', lighten(C.teal, 0.28), 2)}<circle cx="4" cy="-88" r="11" fill="${C.marigold}"/>` },
  { shell: '#f6efdb', shade: '#ddd0ae', wear: salt, laugh: 'nefes', pitch: 1, note: 'G4', clap: 'x......' },
  { shell: '#e9d3a4', shade: '#c9a96e', laugh: 'keci', pitch: 1, note: 'E5', clap: 'xxx.xxx',
    wear: `<g transform="translate(-40 -42) rotate(-38)"><rect x="-21" y="-8" width="42" height="17" rx="8.5" fill="${C.ink}" opacity=".13" transform="translate(1 4)"/><rect x="-21" y="-8" width="42" height="17" rx="8.5" fill="#ffc7a8"/><rect x="-8" y="-8" width="16" height="17" fill="#f6a47e"/><path d="M-3 -2v.1M4 -2v.1M-3 4v.1M4 4v.1" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>` },
  { shell: '#f4dfc9', shade: '#dbb896', laugh: 'kikir', pitch: 0.72, note: 'C5', clap: 'x.xx.x.',
    wear: `<g transform="translate(-26 -56) rotate(-24)">${fixed('M0 0C-16 -20 -34 -18 -34 0C-34 18 -16 20 0 0Z', C.grape, 3)}${fixed('M0 0C16 -20 34 -18 34 0C34 18 16 20 0 0Z', C.grape, 3)}<circle r="8" fill="${lighten(C.grape, 0.3)}"/></g>` },
]
const TOP = 'C-79 -38 -44 -65 0 -64C42 -63 70 -35 87 0', BOTTOM = 'C68 40 38 63 -4 63C-48 63 -77 40 -76 4Z'
/** A wide oval shell with a pointed tip. The seam is the mouth; the upper half hinges back at the left end. */
const fistik = (look: Look): NutArt => ({
  parts: p => {
    const o = p.open, hinge = (deg: number) => `rotate(${n1(deg)} -70 4)`
    return {
      up: { transform: hinge(-21 * o) }, upD: { d: `M-76 4${TOP}Q6 ${n1(20 - 30 * o)} -76 4Z` },
      lo: { transform: hinge(10 * o) }, loD: { d: `M-76 4Q6 ${n1(20 + 62 * o)} 87 0${BOTTOM}` }, loL: { d: `M-70 9Q6 ${n1(27 + 64 * o)} 80 5`, opacity: clamp(o * 4) },
      in: { transform: hinge(-5 * o), opacity: o > 0.02 ? 1 : 0 },
      ker: { transform: `translate(${n1(4 + o * 4)} ${n1(24 - Math.min(1.2, o) * 2)}) rotate(${n1(6 * o)}) scale(${Math.max(0.001, Math.min(1, o * 1.3)).toFixed(3)} ${Math.max(0.001, 0.55 * o + 0.45 * Math.min(1, o)).toFixed(3)})` },
      mL: { d: o > 0.05 ? 'M0 0' : lips(-50, 9, 66, 6, 4 + p.smile * 7, p) }, seam: { opacity: o > 0.03 ? 0 : 1 },
      ...eye('eL', -16, -25, p, { r: 10, line: C.ink }), ...eye('eR', 38, -25, p, { r: 10, line: C.ink }),
      ...cheeks(45, -6, 1.35, p, 11), ...bulges(56, 2, 27, p), ...bubble(18, -14, p), ...thinBrowsAt(-15, 37, -44, p), ...flap(p),
    }
  },
  markup: a => `
    ${bulgeMarkup(a, look.shell)}
    <g ${a('in')}><path d="M-74 4C-72 -34 -42 -58 0 -58C38 -58 62 -32 80 0C62 34 34 56 -4 56C-44 56 -72 36 -74 4Z" fill="${P.wine}"/></g>
    <g ${a('ker')}><path d="M-52 2C-50 -24 -10 -34 30 -26C62 -20 82 -4 76 10C64 34 -46 36 -52 2Z" fill="${P.kernelDark}"/><path d="M-50 -2C-46 -26 -8 -34 30 -26C62 -20 80 -6 75 4C60 22 -44 24 -50 -2Z" fill="${P.kernel}"/><path d="M-40 -8C-32 -24 -4 -28 18 -24C6 -14 -20 -6 -40 -8Z" fill="${P.kernelSkin}" opacity=".6"/><path d="M34 -14Q50 -11 58 -4" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".55"/></g>
    <g ${a('lo')}>${sheet(a, 'loD', look.shell)}<path d="M87 0C68 40 38 63 -4 63C-36 63 -61 50 -71 28C-40 52 40 56 87 0Z" fill="${look.shade}"/><path ${a('loL')} fill="none" stroke="${darken(look.shade, 0.12)}" stroke-width="4"/></g>
    <g ${a('up')}>${sheet(a, 'upD', look.shell, 3)}<path d="M-64 -14C-56 -42 -30 -55 -6 -56C-26 -46 -46 -32 -52 -8Z" fill="#fff" opacity=".55"/>${line('M12 -57C36 -52 54 -38 64 -22', look.shade, 4)}${cheekMarkup(a)}${look.wear}${eyeMarkup(a, 10)}${thinBrowMarkup(a)}${bubbleMarkup(a)}</g>
    <path ${a('seam')} d="M-74 5Q6 21 85 1" fill="none" stroke="${darken(look.shade, 0.2)}" stroke-width="3.5"/>
    <path ${a('mL')} fill="none" stroke="${C.ink}" stroke-width="6" stroke-linecap="round"/>`,
})
const thinBrowsAt = (xl: number, xr: number, y: number, p: Pose): Parts => ({
  wL: { d: `M${xl - 9} ${n1(y - p.browL * 5 - 1)}L${xl + 9} ${n1(y - p.browL * 10 + 3)}`, opacity: clamp(Math.abs(p.browL) * 3) },
  wR: { d: `M${xr + 9} ${n1(y - p.browR * 5 - 1)}L${xr - 9} ${n1(y - p.browR * 10 + 3)}`, opacity: clamp(Math.abs(p.browR) * 3) },
})
const flap = (p: Pose): Parts => ({ flap: { transform: `rotate(${n1(p.flap)})` } })

// ------------------------------------------------------------------------------------------ leblebi

const leblebi: NutArt = {
  parts: p => ({ ...eye('eL', -20, -10, p, { r: 8, line: C.ink }), ...eye('eR', 20, -10, p, { r: 8, line: C.ink }), ...mouth(0, 2, 24, 38, p), ...cheeks(36, 4, 1.15, p), ...bulges(46, 8, 20, p), ...thinBrows(20, -30, p), ...bubble(3, 4, p) }),
  markup: a => `${bulgeMarkup(a, P.leblebi)}
    ${fixed('M-18 -54C-10 -57 0 -60 12 -73C21 -70 24 -60 20 -52C46 -44 61 -22 60 4C58 38 34 58 0 58C-34 58 -59 38 -60 4C-61 -26 -44 -49 -14 -54Z', P.leblebi)}
    <path d="M58 -6C62 36 36 58 0 58C-26 58 -46 46 -55 26C-28 46 34 42 58 -6Z" fill="${P.leblebiDark}" opacity=".75"/>
    <path d="M-48 -14C-44 -32 -32 -42 -16 -46C-26 -36 -36 -26 -38 -10Z" fill="#fff" opacity=".45"/>
    ${line('M15 -60C6 -50 -2 -46 -4 -34', P.leblebiDark, 5.5)}
    <g fill="${darken(P.leblebiDark, 0.28)}" opacity=".55"><ellipse cx="34" cy="-34" rx="5" ry="3.4"/><ellipse cx="44" cy="24" rx="4" ry="5"/><ellipse cx="-38" cy="32" rx="5" ry="3.6"/><circle cx="26" cy="-45" r="2.6"/></g>
    ${cheekMarkup(a)}${mouthMarkup(a)}${eyeMarkup(a, 8)}${thinBrowMarkup(a)}${bubbleMarkup(a)}`,
}

// ------------------------------------------------------------------------------------------ ceviz

const SIDE: Pts = [[0, -72], [-24, -77], [-46, -68], [-66, -54], [-77, -32], [-86, -8], [-82, 18], [-70, 40], [-54, 58], [-30, 70], [0, 70]]
const halfShell = (s: 1 | -1) => `${smooth(SIDE.map(([x, y]) => [x * s, y] as const), false)}C${-5 * s} 46 ${6 * s} 20 0 0C${-6 * s} -20 ${4 * s} -50 0 -72Z`
const FURROWS = ['M-20 -66C-34 -62 -44 -56 -46 -46', 'M-58 -50C-70 -38 -72 -26 -68 -18', 'M-78 0C-70 8 -72 22 -62 28', 'M-52 48C-42 42 -34 50 -26 58', 'M-14 64C-16 54 -12 48 -18 40', 'M-76 -14C-66 -10 -60 -2 -62 6']
const BROOM = 'M-31 7C-31 -7 -14 -17 8 -15C22 -14 33 -7 35 2L27 1L29 9L19 5L17 13L9 6L4 14L-3 7L-9 14L-14 8L-21 14L-23 8Z'
interface CevizLook { shell: string; furrow: string; brow: string; browSize: number }
/** Wrinkled, with a seam down the middle. Laughing splits him in two halves. */
const ceviz = (k: CevizLook): NutArt => ({
  parts: p => {
    const o = p.open, back = p.back > 0.5
    const brow = (v: number, s: 1 | -1, flip: boolean) => ({ transform: `translate(${s * 31} ${n1(-35 - Math.max(0, v) * 23 - Math.min(0, v) * 7)}) rotate(${n1(-s * (v < 0 ? 12 - v * 12 : 12 - v * 26))}) scale(${n1(-s * k.browSize * 10) / 10} ${flip ? -k.browSize : k.browSize})` })
    return {
      hL: { transform: `translate(${n1(-7 * o)} 0) rotate(${n1(-9 * o)} 0 66)` }, hR: { transform: `translate(${n1(7 * o)} 0) rotate(${n1(9 * o)} 0 66)` },
      meat: { opacity: o > 0.03 ? 1 : 0 }, seamC: { opacity: o > 0.03 ? 0 : 1 }, fc: { opacity: back ? 0 : 1 }, fcl: { opacity: back ? 0 : 1 }, fcr: { opacity: back ? 0 : 1 }, bk: { opacity: back ? 1 : 0 },
      ...eye('eL', -28, -8, p, { r: 9, line: C.ink }), ...eye('eR', 28, -8, p, { r: 9, line: C.ink }),
      ...mouth(0, 16, 32, 42, { ...p, smile: p.smile }), ...cheeks(50, 10, 1.3, p), ...bulges(64, 16, 26, p),
      oL: brow(p.browL, -1, p.flip > 0), oR: brow(p.browR, 1, p.flip > 0), ...bubble(6, 8, p),
    }
  },
  markup: a => {
    const half = (s: 1 | -1, cls: string, face: string) => `<g ${a(cls)}>${fixed(halfShell(s), k.shell)}
      <g transform="scale(${s} 1)"><path d="M0 70C-30 70 -54 58 -70 40C-76 30 -80 24 -82 16C-60 40 -30 54 0 54Z" fill="${k.furrow}" opacity=".55"/><path d="M-62 -42C-52 -60 -34 -68 -18 -68C-34 -58 -46 -50 -50 -34Z" fill="#fff" opacity=".22"/>${FURROWS.map(d => line(d, k.furrow, 5)).join('')}</g>${face}</g>`
    const one = (e: 'eL' | 'eR', c: 'cL' | 'cR', b: 'oL' | 'oR', w: string) => `<g ${a(w)}><ellipse ${a(c)} fill="${C.pink}" opacity=".7"/>${eyeMarkup(a, 9).split('<path').filter(Boolean).map(s => '<path' + s).filter(s => s.includes(`class="${e}`)).join('')}<g ${a(b)}><path d="${BROOM}" fill="${C.ink}" opacity=".16" transform="translate(1 5)"/><path d="${BROOM}" fill="${k.brow}"/></g></g>`
    return `${bulgeMarkup(a, k.shell)}
      <g ${a('meat')}>${fixed('M0 -60C22 -66 42 -50 46 -28C52 0 44 40 22 56C10 64 -10 64 -22 56C-44 40 -52 0 -46 -28C-42 -50 -22 -66 0 -60Z', P.cevizMeat, 2)}${line('M0 -52C8 -38 -8 -28 0 -14M-16 -44C-26 -34 -18 -24 -28 -14M16 -44C26 -34 18 -24 28 -14', darken(P.cevizMeat, 0.2), 4.5)}</g>
      ${half(1, 'hL', one('eL', 'cL', 'oL', 'fcl'))}${half(-1, 'hR', one('eR', 'cR', 'oR', 'fcr'))}
      <path ${a('seamC')} d="M0 -72C5 -50 -6 -20 0 0C6 20 -5 46 0 70" fill="none" stroke="${k.furrow}" stroke-width="6" stroke-linecap="round"/>
      <g ${a('fc')}>${mouthMarkup(a, C.ink, 6)}</g><g ${a('bk')}>${line('M-40 -30C-28 -20 -44 -8 -30 4C-20 14 -38 26 -26 38M40 -30C28 -20 44 -8 30 4C20 14 38 26 26 38', k.furrow, 5)}</g>${bubbleMarkup(a)}`
  },
})
const cevizOne = ceviz({ shell: P.ceviz, furrow: P.cevizDark, brow: '#4a2f22', browSize: 1 })
const dede = ceviz({ shell: '#b08a5e', furrow: '#8a6641', brow: '#ffffff', browSize: 1.25 })

// ------------------------------------------------------------------------------------------ badem

const badem: NutArt = {
  parts: p => ({ ...eye('eL', -19, -18, p, { r: 8.5, line: C.ink }), ...eye('eR', 19, -18, p, { r: 8.5, line: C.ink }), ...mouth(0, -4, 15, 24, p), ...cheeks(34, -5, 1.1, p), ...thinBrows(19, -36, p), ...bubble(2, -2, p), ...bulges(42, 4, 18, p) }),
  markup: a => `<g transform="rotate(-9)">${bulgeMarkup(a, P.badem)}
    ${fixed('M4 -86C30 -66 60 -28 60 14C60 52 34 72 0 72C-34 72 -60 52 -60 14C-60 -26 -24 -62 4 -86Z', P.badem)}
    <path d="M4 -86C30 -66 60 -28 60 14C60 30 55 42 47 52C50 10 30 -40 4 -86Z" fill="${P.bademDark}" opacity=".6"/>
    ${line('M-8 -62C-26 -44 -42 -22 -46 0M4 -66C2 -56 -2 -50 -6 -44M22 -52C32 -38 40 -26 43 -12', P.bademDark, 4, 0.75)}
    <path d="M-30 -34C-22 -46 -14 -54 -6 -60C-10 -48 -16 -38 -24 -28Z" fill="#fff" opacity=".25"/>
    ${cheekMarkup(a)}${mouthMarkup(a)}${eyeMarkup(a, 8)}${thinBrowMarkup(a)}
    <g ${a('blanket')}>${fixed('M-70 30C-50 18 -28 34 -4 26C20 18 44 30 70 20C76 40 74 62 62 72C40 82 -40 82 -62 74C-74 64 -76 46 -70 30Z', P.blanket, 5)}
    <path d="M-70 30C-50 18 -28 34 -4 26C20 18 44 30 70 20L72 36C46 46 22 34 -2 42C-26 50 -48 34 -72 46Z" fill="${P.blanketLight}"/>
    <g fill="#fff" opacity=".7"><circle cx="-44" cy="62" r="4.500"/><circle cx="-16" cy="56" r="4.500"/><circle cx="6" cy="70" r="4.500"/></g>
    <g transform="translate(40 58) rotate(-10)"><rect x="-13" y="-12" width="26" height="24" rx="4" fill="${C.marigold}"/><rect x="-13" y="-12" width="26" height="24" rx="4" fill="none" stroke="#fff" stroke-width="2.600" stroke-dasharray="4 4"/></g></g>
    ${bubbleMarkup(a)}</g>`,
}

// ------------------------------------------------------------------------------------------ kestane

const TEAR = 'M-46 -10C-58 -46 -94 -48 -102 2'
const kestane: NutArt = {
  parts: p => {
    const sob = (s: 1 | -1) => ({ transform: `scale(${s} 1)`, opacity: clamp(p.cry * 2) })
    return {
      ...eye('eL', -27, -10, p, { r: 11.5, line: '#ffe7c4', white: 18 }), ...eye('eR', 27, -10, p, { r: 11.5, line: '#ffe7c4', white: 18 }),
      ...mouth(0, 22, 22, 30, p), ...cheeks(50, 12, 1.25, p), ...bulges(62, 14, 22, p), ...bubble(5, 12, p),
      wL: { d: `M-42 ${n1(-36 - p.browL * 2)}L-20 ${n1(-38 - p.browL * 7)}`, opacity: clamp(Math.abs(p.browL) * 3) }, wR: { d: `M42 ${n1(-36 - p.browR * 2)}L20 ${n1(-38 - p.browR * 7)}`, opacity: clamp(Math.abs(p.browR) * 3) },
      tL: sob(1), tR: sob(-1), tD: { 'stroke-dashoffset': n1(-p.phase * 90), 'stroke-width': n1(4 + p.cry * 8) },
      puL: { opacity: p.eyes === 'open' && p.lidL < 0.5 ? clamp(0.25 + p.cry) : 0 },
    }
  },
  markup: a => `${bulgeMarkup(a, P.kestane)}
    ${fixed('M0 -76C5 -68 12 -63 24 -60C60 -50 82 -18 80 18C78 50 48 64 0 64C-48 64 -78 50 -80 18C-82 -18 -60 -50 -24 -60C-12 -63 -5 -68 0 -76Z', P.kestane)}
    <path d="M-66 -8C-62 -34 -44 -48 -22 -52C-34 -40 -46 -26 -50 -4C-52 4 -66 4 -66 -8Z" fill="${P.kestaneLight}"/><path d="M-58 -12C-55 -26 -47 -35 -38 -40" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".5"/>
    <path d="M-80 20C-60 4 -24 8 0 8C24 8 60 4 80 20C77 50 48 64 0 64C-48 64 -77 50 -80 20Z" fill="${P.kestaneBase}"/><path d="M79 26C74 52 46 64 0 64C-34 64 -60 57 -72 42C-40 56 40 56 79 26Z" fill="${darken(P.kestaneBase, 0.16)}"/>
    ${line('M0 -74C-3 -84 -10 -88 -16 -88M0 -74C2 -84 8 -90 14 -92M0 -74V-90', P.kestaneBase, 4)}
    ${cheekMarkup(a, 0.85)}${mouthMarkup(a)}${eyeMarkup(a, 9)}<g ${a('puL')} fill="none" stroke="${P.tear}" stroke-width="6" stroke-linecap="round"><path d="M-39 1Q-27 11 -15 1M15 1Q27 11 39 1"/></g>${thinBrowMarkup(a, '#ffe7c4')}
    ${['tL', 'tR'].map(k => `<g ${a(k)}><path ${a('tD')} d="${TEAR}" fill="none" stroke="${P.tear}" stroke-linecap="round" stroke-dasharray="26 16"/></g>`).join('')}${bubbleMarkup(a)}`,
}

// ------------------------------------------------------------------------------------------ fındık

const TAIL = (s: 1 | -1) => `<g transform="scale(${s} 1)">${fixed('M-9 -2L10 -2L15 34L-13 34Z', P.scarf, 4)}${line('M-11 23H13', '#f1d9a8', 5)}${line('M-10 34V43M-2 34V44M6 34V44M13 34V43', P.scarfDark, 4)}</g>`
const findik: NutArt = {
  parts: p => ({
    ...eye('eL', -22, -8, p, { r: 8.5, line: C.ink }), ...eye('eR', 22, -8, p, { r: 8.5, line: C.ink }), ...mouth(0, 4, 19, 26, p), ...cheeks(39, 3, 1.2, p), ...bulges(50, 8, 21, p), ...thinBrows(22, -28, p), ...bubble(4, 4, p),
    sA: { transform: `translate(${n1(21 - 62 * p.hug)} ${n1(44 - 8 * p.hug)}) rotate(${n1(14 + p.flap + 100 * p.hug)})` }, sB: { transform: `translate(${n1(27 + 16 * p.hug)} ${n1(42 - 6 * p.hug)}) rotate(${n1(-24 + p.flap * 1.4 - 96 * p.hug)})` },
  }),
  markup: a => `${bulgeMarkup(a, P.findik)}
    <circle r="65" fill="${C.ink}" opacity=".15" transform="translate(2 6)"/><circle r="65" fill="${P.findik}"/>
    <path d="M64 -10C70 32 38 65 0 65C-28 65 -50 50 -60 26C-28 50 40 46 64 -10Z" fill="${P.findikDark}" opacity=".7"/>
    <path d="M-52 -38C-40 -58 -22 -65 0 -65C22 -65 40 -58 52 -38L40 -44L32 -33L20 -43L9 -31L-2 -42L-13 -31L-23 -42L-34 -32L-42 -44Z" fill="${P.findikCap}"/><path d="M-26 -55Q-14 -61 0 -61" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".6"/>
    ${cheekMarkup(a)}${mouthMarkup(a)}${eyeMarkup(a, 8.5)}${thinBrowMarkup(a)}
    ${fixed('M-63 22C-40 42 40 42 63 22C70 30 70 42 62 48C38 66 -38 66 -62 48C-70 42 -70 30 -63 22Z', P.scarf, 4)}<path d="M-58 47C-36 62 36 62 60 46C38 72 -38 72 -58 47Z" fill="${P.scarfDark}"/>${line('M-60 33C-38 52 38 52 60 33', '#f1d9a8', 5)}
    <g ${a('sA')}>${TAIL(1)}</g><g ${a('sB')}>${TAIL(-1)}</g>
    <g transform="translate(20 42)">${fixed('M-14 -10C-4 -16 10 -14 14 -6C18 6 10 14 0 14C-12 14 -20 -2 -14 -10Z', lighten(P.scarf, 0.14), 3)}</g>${bubbleMarkup(a)}`,
}

// ------------------------------------------------------------------------------------------

export const artOf = (kind: Kind, look = 0): NutArt => ({ fistik: fistik(LOOKS[look]), findik, ceviz: cevizOne, kestane, badem, leblebi, dede })[kind]

const attrs = (o: Attrs) => Object.entries(o).map(([k, v]) => `${k}="${v}"`).join(' ')
/** A nut as markup, standing still in one pose. */
export function nutMarkup(kind: Kind, pose: Partial<Pose> = {}, look = 0): string {
  const art = artOf(kind, look), parts = art.parts({ ...REST, ...pose })
  return art.markup(cls => `class="${cls}" ${parts[cls] ? attrs(parts[cls]) : ''}`)
}
