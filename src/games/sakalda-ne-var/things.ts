import { C, cut, darken, lighten, type Pt } from '../../kit'
import { P } from './palette'

export type ThingId = 'bike' | 'umbrella' | 'pin' | 'anchor' | 'tuba' | 'gramophone' | 'phone'
/** What the two ends of things look like: the same shape belongs to several things. */
export type Shape = 'ring' | 'hook' | 'knob' | 'funnel' | 'phone'
/** One end of a thing. `x, y` is where it leaves the hair, `dir` the way it points (degrees, 0 = right, -90 = up), `tip` how far it reaches. */
export interface End { shape: Shape; x: number; y: number; dir: number; tip: number; bite: Pt }

export const THINGS: readonly ThingId[] = ['bike', 'umbrella', 'pin', 'anchor', 'tuba', 'gramophone']

const SL = P.slate, SD = P.slateDark, SLL = P.slateLight

const wheel = (x: number, y: number) => {
  let spokes = ''
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI; spokes += `M${(Math.cos(a) * 52).toFixed(1)} ${(Math.sin(a) * 52).toFixed(1)}L${(-Math.cos(a) * 52).toFixed(1)} ${(-Math.sin(a) * 52).toFixed(1)}` }
  return `<g transform="translate(${x} ${y})"><circle cx="2" cy="6" r="60" fill="none" stroke="${C.ink}" stroke-width="15" opacity=".16"/>
    <g class="wheel"><circle r="52" fill="${P.cream}" opacity=".35"/><path d="${spokes}" stroke="${P.chrome}" stroke-width="4.5"/><circle r="60" fill="none" stroke="${SD}" stroke-width="15"/><circle r="51" fill="none" stroke="${C.lemon}" stroke-width="5"/><circle r="11" fill="${C.marigold}"/><path d="M-43 -40A59 59 0 0 1 -12 -58" fill="none" stroke="${SLL}" stroke-width="5" stroke-linecap="round"/></g></g>`
}
const bike = () => `${wheel(-86, 42)}${wheel(86, 42)}
  ${cut.stroke('M-86 42L-8 46L-34 -38L-86 42M-8 46L54 -34L-32 -32M54 -34L86 42', C.tomato, 14)}<path d="M-26 -36H44" stroke="${lighten(C.tomato, 0.35)}" stroke-width="4" stroke-linecap="round"/>
  ${cut.stroke('M-36 -44L-40 -58', SD, 10, { sh: 0 })}${cut.path('M-74 -66C-74 -78 -40 -74 -14 -68C-6 -66 -8 -56 -18 -56C-34 -54 -50 -46 -60 -48C-70 -50 -74 -58 -74 -66Z', C.cocoa)}
  ${cut.circle(-8, 46, 17, C.marigold, { sh: 3 })}<path d="M-20 62L4 30" stroke="${SD}" stroke-width="8" stroke-linecap="round"/><rect x="-32" y="58" width="24" height="10" rx="5" fill="${SD}"/><rect x="-6" y="22" width="24" height="10" rx="5" fill="${SD}"/>
  ${cut.stroke('M54 -34L46 -84C42 -116 86 -122 92 -94C94 -82 88 -72 76 -70', SL, 16)}<path d="M50 -80C48 -108 80 -114 86 -96" stroke="${SLL}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M91 -86C90 -76 84 -71 75 -70" stroke="${C.ink}" stroke-width="18" stroke-linecap="round" fill="none"/>
  ${cut.path('M22 -76A17 17 0 0 1 56 -76Z', C.marigold, { sh: 3 })}<circle cx="39" cy="-94" r="5" fill="${P.goldDark}"/><path d="M28 -80A12 12 0 0 1 36 -88" stroke="#FFF3C4" stroke-width="4" fill="none" stroke-linecap="round"/>`

const umbrella = () => `<g transform="rotate(38)">
  ${cut.stroke('M0 44V112C0 148 -52 148 -52 112V104', SL, 17)}<path d="M-4 60V108" stroke="${SLL}" stroke-width="5" stroke-linecap="round"/><circle cx="-52" cy="103" r="11" fill="${SD}"/>
  <path d="M0 78Q22 84 26 102" stroke="${C.marigold}" stroke-width="5" fill="none"/><path d="M18 100h16l5 30h-26z" fill="${C.tomato}"/><path d="M20 130v8M26 131v8M32 130v8" stroke="${C.tomato}" stroke-width="5" stroke-linecap="round"/><rect x="17" y="96" width="18" height="9" rx="4" fill="${C.marigold}"/>
  ${cut.line([[0, -104], [0, -130]], P.woodDark, 11)}${cut.circle(0, -142, 20, P.knob)}<ellipse cx="-7" cy="-149" rx="6" ry="5" fill="${P.knobLight}"/>
  ${cut.path('M-13 -112Q0 -122 13 -112C26 -60 42 0 48 44Q36 58 24 46Q12 62 0 48Q-12 62 -24 46Q-36 58 -48 44C-42 0 -26 -60 -13 -112Z', C.ocean, { sh: 7 })}
  <path d="M-4 -114C-12 -60 -20 0 -24 46Q-36 58 -48 44C-42 0 -26 -60 -13 -112Z" fill="${darken(C.ocean, 0.2)}"/><path d="M4 -114C14 -60 22 0 24 46Q12 62 0 48C2 0 2 -60 4 -114Z" fill="${lighten(C.ocean, 0.22)}"/>
  <path d="M-36 -8Q0 10 36 -8L39 8Q0 26 -39 8Z" fill="${C.marigold}"/><circle cx="6" cy="9" r="8" fill="${C.snow}"/></g>`

const pinEnd = (s: number, ring: string) => `<g transform="scale(${s} 1)">${cut.rect(80, -13, 36, 26, 6, P.knobDark)}${cut.circle(130, 0, 22, P.knob)}<ellipse cx="${s * 123}" cy="-8" rx="7" ry="5" fill="${P.knobLight}" transform="scale(${s} 1)"/><rect x="92" y="-16" width="13" height="32" rx="5" fill="${ring}"/></g>`
const pin = () => `<g transform="rotate(-24)">${pinEnd(-1, C.tomato)}${pinEnd(1, C.lemon)}
  ${cut.rect(-90, -38, 180, 76, 24, '#E3B077', { sh: 8 })}<path d="M-90 8C-40 22 40 22 90 8V16A24 24 0 0 1 66 38H-66A24 24 0 0 1 -90 16Z" fill="#CC9459"/><path d="M-62 -24H40" stroke="#F6D3A4" stroke-width="10" stroke-linecap="round"/><path d="M-40 0H-4M20 -4H58M-60 20H-30" stroke="#C98F53" stroke-width="4" stroke-linecap="round"/></g>`

const fluke = (s: number) => cut.path('M62 84C86 70 98 48 98 26L74 32L104 -14L140 24L118 26C116 62 96 92 72 104Z', SL, { attrs: `transform="scale(${s} 1)"`, sh: 6 })
const anchor = () => `<circle cx="2" cy="-106" r="28" fill="none" stroke="${C.ink}" stroke-width="15" opacity=".16"/><circle cx="0" cy="-112" r="28" fill="none" stroke="${SL}" stroke-width="15"/><path d="M-26 -122A28 28 0 0 1 -6 -139" stroke="${SLL}" stroke-width="5" fill="none" stroke-linecap="round"/>
  ${cut.path('M-13 -86H13L17 84C60 84 84 74 98 56L104 86C76 120 40 124 0 134C-40 124 -76 120 -104 86L-98 56C-84 74 -60 84 -17 84Z', SL, { sh: 7 })}${fluke(-1)}${fluke(1)}<path d="M-6 -66V92" stroke="${SLL}" stroke-width="7" stroke-linecap="round"/>
  ${cut.rect(-64, -66, 128, 24, 12, SD)}<circle cx="-58" cy="-54" r="15" fill="${SD}"/><circle cx="58" cy="-54" r="15" fill="${SD}"/>
  <path d="M26 -104C60 -96 56 -62 24 -58C-26 -50 -30 -26 14 -20C44 -14 40 14 4 16C-26 20 -24 44 8 46" stroke="${darken(C.sand, 0.22)}" stroke-width="14" fill="none" stroke-linecap="round"/><path d="M26 -106C60 -98 56 -64 24 -60C-26 -52 -30 -28 14 -22C44 -16 40 12 4 14C-26 18 -24 42 8 44" stroke="${C.sand}" stroke-width="11" fill="none" stroke-linecap="round"/><path d="M26 -106C60 -98 56 -64 24 -60C-26 -52 -30 -28 14 -22C44 -16 40 12 4 14C-26 18 -24 42 8 44" stroke="#D6AE6A" stroke-width="11" fill="none" stroke-dasharray="3 10"/>`

const G = P.gold, GD = P.goldDark, GL = P.goldLight
const tuba = () => `<circle cx="-50" cy="50" r="58" fill="none" stroke="${C.ink}" stroke-width="24" opacity=".16" transform="translate(2 6)"/>
  <circle cx="-50" cy="50" r="58" fill="none" stroke="${GD}" stroke-width="24"/><circle cx="-50" cy="50" r="58" fill="none" stroke="${G}" stroke-width="17"/><path d="M-101 32A54 54 0 0 1 -66 -1" fill="none" stroke="${GL}" stroke-width="6" stroke-linecap="round"/>
  ${cut.stroke('M-50 108C20 116 52 96 54 40V-30', G, 27)}<path d="M-40 102C18 106 42 88 46 40V-20" fill="none" stroke="${GL}" stroke-width="6" stroke-linecap="round"/>
  ${cut.path('M36 -18C36 -58 12 -82 -8 -104C10 -126 118 -126 130 -100C98 -82 74 -56 74 -18Z', G, { sh: 7 })}<path d="M58 -18C60 -56 84 -84 118 -106C124 -106 128 -102 130 -100C98 -82 74 -56 74 -18Z" fill="${GD}"/><path d="M44 -24C42 -54 28 -76 12 -92" stroke="${GL}" stroke-width="7" fill="none" stroke-linecap="round"/>
  ${cut.ellipse(61, -110, 72, 24, GL, { sh: 3 })}<ellipse cx="61" cy="-109" rx="55" ry="15" fill="#9A5F16"/>
  ${[-16, 8, 32].map((x, i) => `${cut.rect(x - 8, -4 + i * 4, 17, 62, 7, P.chrome, { sh: 3 })}<rect x="${x - 4}" y="${-20 + i * 4}" width="8" height="18" fill="${P.chromeDark}"/><rect x="${x - 9}" y="${-26 + i * 4}" width="19" height="10" rx="5" fill="${C.snow}"/>`).join('')}
  ${cut.stroke('M-100 24C-120 -14 -112 -40 -104 -58', G, 14)}${cut.path('M-122 -70H-84L-94 -50H-112Z', P.chrome, { sh: 3 })}
  <g transform="translate(-106 64)">${cut.rect(-13, -12, 26, 24, 7, P.chrome, { sh: 3 })}<rect x="-28" y="-5" width="17" height="10" fill="${P.chromeDark}"/><rect x="-36" y="-11" width="12" height="22" rx="6" fill="${C.tomato}"/></g>`

const petals = (rx: number, ry: number, n: number, fill: string) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 360; return `<ellipse cx="0" cy="${-ry}" rx="${rx}" ry="${ry * 0.52}" fill="${i % 2 ? fill : darken(fill, 0.1)}" transform="rotate(${a})"/>` }).join('')
const gramophone = () => `${cut.stroke('M76 92H112V58', P.chromeDark, 11)}${cut.rect(92, 34, 40, 24, 12, P.knob)}<ellipse cx="104" cy="41" rx="7" ry="4" fill="${P.knobLight}"/>
  ${cut.path('M-96 44H78L88 122H-106Z', P.wood, { sh: 7 })}<path d="M-102 92H84L88 122H-106Z" fill="${P.woodDark}"/>${cut.rect(-112, 112, 206, 17, 8, P.woodDark)}<circle cx="-10" cy="70" r="13" fill="${G}"/><circle cx="-10" cy="70" r="6" fill="${GD}"/>
  ${cut.ellipse(-28, 40, 72, 17, C.ink, { sh: 4 })}<ellipse cx="-28" cy="38" rx="45" ry="10" fill="none" stroke="#5a548c" stroke-width="3"/><ellipse cx="-28" cy="38" rx="18" ry="5" fill="${C.tomato}"/>
  ${cut.stroke('M-24 32C-10 4 62 30 58 -4C56 -18 40 -24 30 -32', P.chrome, 13)}
  <g transform="translate(6 -62)">${cut.path('M12 50C34 42 44 26 44 8L-34 -50L-66 2C-46 30 -18 46 12 50Z', GD, { sh: 6 })}
    <g transform="rotate(-32) scale(1 .96)"><g transform="translate(2 6)" opacity=".16">${petals(30, 52, 8, C.ink)}</g>${petals(30, 52, 8, G)}<circle r="46" fill="${GL}"/><circle r="33" fill="${G}"/><circle r="20" fill="#9A5F16"/></g></g>`

export const handset = (): string => `${cut.path('M-94 -20C-100 -52 -56 -66 0 -66S100 -52 94 -20C92 -2 52 -2 50 -18C48 -32 32 -36 0 -36S-48 -32 -50 -18C-52 -2 -92 -2 -94 -20Z', P.phone, { sh: 6 })}<path d="M-72 -46C-50 -56 -20 -56 14 -56" stroke="${P.phoneLight}" stroke-width="8" stroke-linecap="round" fill="none"/>`
export const phoneBase = (): string => `${cut.path('M-44 -34H44C50 -4 84 22 90 66C92 84 84 88 74 88H-74C-84 88 -92 84 -90 66C-84 22 -50 -4 -44 -34Z', P.phone, { sh: 7 })}<path d="M-88 58H88C92 84 84 88 74 88H-74C-84 88 -92 84 -88 58Z" fill="${P.phoneDark}"/>
  ${cut.circle(0, 28, 40, C.snow, { sh: 3 })}<circle cy="28" r="14" fill="${C.marigold}"/>${Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * 6.28; return `<circle cx="${(Math.cos(a) * 26).toFixed(1)}" cy="${(28 + Math.sin(a) * 26).toFixed(1)}" r="6" fill="${P.phoneDark}"/>` }).join('')}`
const phone = () => `<g transform="scale(1.1)">${phoneBase()}<g class="handset">${handset()}</g></g>`

const DRAW: Record<ThingId, () => string> = { bike, umbrella, pin, anchor, tuba, gramophone, phone }
const drawn = new Map<ThingId, string>()
/** The whole thing, about 300 long, centred on 0,0. */
export function thingArt(id: ThingId): string {
  let s = drawn.get(id)
  if (!s) drawn.set(id, (s = DRAW[id]()))
  return s
}
/** The same drawing in one dough colour: a biscuit. */
export const silhouette = (id: ThingId, fill: string): string =>
  thingArt(id).replace(/<g opacity[^>]*>/g, '<g>').replace(/fill="(?!none)[^"]*"/g, `fill="${fill}"`).replace(/stroke="(?!none)[^"]*"/g, `stroke="${fill}"`).replace(/opacity="\.[0-9]+"/g, 'opacity="1"')

const rot = (x: number, y: number, deg: number): Pt => { const a = (deg * Math.PI) / 180; return { x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a) } }
const end = (shape: Shape, p: Pt, dir: number, tip: number, bite: Pt): End => ({ shape, x: p.x, y: p.y, dir, tip, bite })
/** Both ends of everything. The drawing of an umbrella is turned by 38°, that of the rolling pin by -24°. */
export const ENDS: Record<ThingId, readonly End[]> = {
  bike: [end('ring', { x: -76, y: 42 }, 180, 78, { x: -94, y: 42 }), end('hook', { x: 52, y: -40 }, -84, 84, { x: 66, y: -88 })],
  umbrella: [end('hook', rot(-8, 62, 38), 128, 78, rot(-26, 112, 38)), end('knob', rot(0, -58, 38), -52, 104, rot(0, -128, 38))],
  pin: [end('knob', rot(-56, 0, -24), 156, 96, rot(-118, 0, -24)), end('knob', rot(56, 0, -24), -24, 96, rot(118, 0, -24))],
  anchor: [end('ring', { x: 0, y: -58 }, -90, 90, { x: 2, y: -108 }), end('hook', { x: 78, y: 82 }, -66, 102, { x: 104, y: 24 })],
  tuba: [end('funnel', { x: 56, y: -44 }, -86, 90, { x: 60, y: -94 }), end('ring', { x: -50, y: 50 }, 142, 84, { x: -84, y: 62 })],
  gramophone: [end('funnel', { x: 18, y: -50 }, -120, 110, { x: 4, y: -66 }), end('knob', { x: 90, y: 110 }, -66, 102, { x: 112, y: 52 })],
  phone: [end('phone', { x: 0, y: 18 }, -90, 90, { x: 0, y: -30 })],
}
