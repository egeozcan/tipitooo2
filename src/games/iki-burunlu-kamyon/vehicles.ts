import { C, cut, star } from '../../kit'
import { type Hat, rustemHead, type RustemLook } from './people'
import { glow, ID, P, put, shade } from './palette'

/** Length and heights of every vehicle in its own units: nose at x = 0, tail at x = 420, ground at y = 0. */
export const LEN = 420
export const TALL = 260
export type VehicleId = 'lorry' | 'fire' | 'tractor'
export type End = 'nose' | 'tail'
export type PartKind = 'wheel' | 'driver' | 'ladder' | 'load' | 'pipe'
/** Something that is never cut in two: within half its width of the fold it leans over and sits exactly on it. */
export interface Part { kind: PartKind; /** Centre, as a share of the length from the nose. */ at: number; /** Half its width, in units. */ half: number; y: number; r?: number; art: (o?: RustemLook) => string; bend?: (by: number) => string }
export interface Vehicle { id: VehicleId; hat: Hat; colour: string; body: string; parts: Part[] }

// ---------------------------------------------------------------- pieces

const wheel = (r: number, rim: string, petals: string): string => {
  let p = ''
  for (let i = 0; i < 5; i++) p += `<ellipse cx="0" cy="${-r * 0.34}" rx="${r * 0.15}" ry="${r * 0.2}" fill="${petals}" transform="rotate(${i * 72})"/>`
  return cut.circle(0, 0, r, P.tyre, { sh: 5 }) + `<circle r="${r * 0.83}" fill="none" stroke="#57516F" stroke-width="${r * 0.07}" stroke-dasharray="${r * 0.2} ${r * 0.17}"/>` +
    `<circle r="${r * 0.62}" fill="${rim}"/>${p}<circle r="${r * 0.15}" fill="${P.tyre}"/>`
}
/** A treaded tractor wheel. */
const bigWheel = (r: number): string => {
  let lugs = ''
  for (let i = 0; i < 16; i++) lugs += `<rect x="-7" y="${-r}" width="14" height="17" rx="4" transform="rotate(${i * 22.5}) skewX(-14)"/>`
  let p = ''
  for (let i = 0; i < 6; i++) p += `<circle cx="0" cy="${-r * 0.36}" r="6.500" fill="${P.lorry}" transform="rotate(${i * 60})"/>`
  return cut.circle(0, 0, r - 5, P.tyre, { sh: 6 }) + `<g fill="${P.tyre}">${lugs}</g><circle r="${r * 0.74}" fill="none" stroke="#57516F" stroke-width="5"/><circle r="${r * 0.55}" fill="${P.grip}"/><circle r="${r * 0.55}" fill="none" stroke="#E39B12" stroke-width="6"/>${p}<circle r="${r * 0.15}" fill="${P.tyre}"/>`
}
/** A ladder h high. `bend` curves it sideways like a fishing rod. */
const ladder = (h: number, rail: string, rung: string) => (bend = 0): string => {
  const at = (x: number, y: number): [number, number] => { const t = y / h, lean = (2 * bend * t) / h; return [x * (1 - lean * lean * 0.2) + bend * t * t, -y * (1 - Math.abs(bend) * t * 0.0035) + x * lean * 0.7] }
  const side = (x: number) => 'M' + [0, 0.2, 0.4, 0.6, 0.8, 1].map(t => at(x, h * t).map(v => v.toFixed(1)).join(' ')).join('L')
  let r = ''
  for (let y = 16; y < h - 8; y += 21) r += `<path d="M${at(-22, y).join(' ')}L${at(22, y).join(' ')}" stroke="${rung}" stroke-width="8" stroke-linecap="round"/>`
  return `${cut.stroke(side(-25) + side(25), rail, 11, { sh: 3 })}${r}${[-25, 25].map(x => { const [cx, cy] = at(x, h); return `<circle cx="${cx}" cy="${cy}" r="8" fill="${rung}"/>` }).join('')}`
}
/** Cab window with Rüstem leaning out of it. `driver` is swapped for another mood by redrawing it. */
const cabDriver = (hat: Hat) => (o: RustemLook = {}): string =>
  `<path d="M-35 42V-30Q-35 -42 -23 -42H23Q35 -42 35 -30V42Z" fill="${P.dark}"/><path d="M-35 42V12H-22V42Z" fill="#2E4F9C"/>` +
  `<path d="M-30 46Q-30 30 0 30Q30 30 30 46Z" fill="#FFE9B8"/><path d="M-27 40H27" stroke="#2F6FC4" stroke-width="5"/>` +
  put(0, -4, rustemHead({ hat, ...o }), { attrs: 'class="head"' }) + `<rect x="-39" y="41" width="78" height="10" rx="5" fill="${P.cream}"/><circle cx="-24" cy="40" r="9" fill="${P.skin}"/><circle cx="24" cy="40" r="9" fill="${P.skin}"/>`

/** The great round nose all of them have: lamp, two nostrils, chrome smile. */
const snout = (c: string, y: number, o: { lamp?: string } = {}): string =>
  cut.path(`M66 ${y - 36}C38 ${y - 46} -2 ${y - 42} -7 ${y - 8}C-10 ${y + 18} 0 ${y + 34} 16 ${y + 35}H66Z`, glow(c), { sh: 4 }) +
  `<path d="M66 ${y + 6}C40 ${y + 22} 10 ${y + 24} -6 ${y + 8}C-6 ${y + 24} 2 ${y + 34} 16 ${y + 35}H66Z" fill="${c}"/>` +
  `<path d="M36 ${y - 31}C22 ${y - 31} 10 ${y - 27} 4 ${y - 15}" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".55"/>` +
  `<circle cx="31" cy="${y - 2}" r="17" fill="${C.snow}"/><circle cx="29" cy="${y - 2}" r="11.500" fill="${o.lamp ?? P.grip}"/><circle cx="25" cy="${y - 6}" r="3.500" fill="#fff"/>` +
  `<ellipse cx="1" cy="${y + 16}" rx="3.800" ry="6.500" fill="${shade(shade(shade(c)))}" transform="rotate(14 1 ${y + 16})"/><ellipse cx="15" cy="${y + 22}" rx="4" ry="6.500" fill="${shade(shade(shade(c)))}" transform="rotate(14 15 ${y + 22})"/>`
const bumper = (x: number, y: number): string => cut.rect(x, y, 46, 17, 8.5, P.steel, { sh: 3 }) + `<path d="M${x + 9} ${y + 5.5}H${x + 32}" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`
const tailLamp = (x: number, y: number): string => `<circle cx="${x}" cy="${y}" r="13" fill="${P.grip}"/><circle cx="${x}" cy="${y}" r="8.500" fill="#FF3B4E"/><circle cx="${x - 3}" cy="${y - 3}" r="2.600" fill="#fff"/>`
/** A painted flower, the way lorry painters do them: round petals, a light heart, two leaves. */
const rose = (x: number, y: number, r: number, petal: string, heart: string = P.grip, leaf = '#2E8B57'): string => {
  let p = `<path d="M${-r * 1.9} ${r * 0.7}Q${-r * 1.2} ${-r * 0.5} 0 ${r * 0.3}Q${-r * 0.9} ${r * 1.3} ${-r * 1.9} ${r * 0.7}ZM${r * 1.9} ${r * 0.7}Q${r * 1.2} ${-r * 0.5} 0 ${r * 0.3}Q${r * 0.9} ${r * 1.3} ${r * 1.9} ${r * 0.7}Z" fill="${leaf}"/>`
  for (let i = 0; i < 6; i++) p += `<circle cx="${(Math.cos(i * 1.047) * r * 0.62).toFixed(1)}" cy="${(Math.sin(i * 1.047) * r * 0.62).toFixed(1)}" r="${r * 0.46}" fill="${petal}"/>`
  return put(x, y, p + `<circle r="${r * 0.42}" fill="${heart}"/>`)
}
const scallops = (x0: number, x1: number, y: number, n: number, colours: string[]): string => {
  const w = (x1 - x0) / n
  let s = ''
  for (let i = 0; i < n; i++) s += `<path d="M${(x0 + i * w).toFixed(1)} ${y}h${w.toFixed(1)}a${(w / 2).toFixed(1)} ${(w * 0.55).toFixed(1)} 0 0 1 ${(-w).toFixed(1)} 0Z" fill="${colours[i % colours.length]}"/>`
  return s
}

// ---------------------------------------------------------------- the three of them

/** Heaped watermelons, or a double bass lying on its back: what the lorry carries, standing on the bed. */
const LOADS = {
  melons: (): string => {
    const melon = (x: number, y: number, r: number, rot: number) => put(x, y, cut.ellipse(0, 0, r * 1.14, r, '#2F8F4E', { sh: 4 }) +
      `<path d="M${-r * 0.62} ${-r * 0.8}Q${-r * 0.95} 0 ${-r * 0.62} ${r * 0.8}M${-r * 0.1} ${-r * 0.96}Q${-r * 0.26} 0 ${-r * 0.1} ${r * 0.96}M${r * 0.45} ${-r * 0.88}Q${r * 0.5} 0 ${r * 0.45} ${r * 0.88}" stroke="#1E6A3A" stroke-width="${r * 0.2}" fill="none" stroke-linecap="round"/><ellipse cx="${-r * 0.35}" cy="${-r * 0.5}" rx="${r * 0.24}" ry="${r * 0.13}" fill="#8FD19E" transform="rotate(-30 ${-r * 0.35} ${-r * 0.5})"/>`, { rot })
    return melon(-37, -22, 27, -12) + melon(37, -22, 27, 14) + melon(0, -62, 27, 4) + `<path d="M0 -88q3 -11 13 -9" stroke="#8A5A2B" stroke-width="5" fill="none" stroke-linecap="round"/>`
  },
  bass: (): string => cut.path('M-62 -2C-86 -14 -84 -52 -54 -54C-40 -54 -36 -46 -24 -46C-10 -46 -6 -60 16 -60C48 -60 52 -12 20 -4C4 0 -4 -6 -22 -6C-40 -6 -44 4 -62 -2Z', '#C9702B', { sh: 4 }) +
    `<path d="M-56 -46C-70 -42 -72 -24 -62 -12" stroke="#E9A25E" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M-34 -38q7 9 0 20M-10 -40q7 10 0 22" stroke="#5A2A18" stroke-width="5" fill="none" stroke-linecap="round"/>` +
    cut.path('M28 -42L82 -52L84 -40L30 -24Z', '#5A2A18', { sh: 2 }) + cut.circle(88, -48, 11, '#5A2A18', { sh: 2 }) + `<path d="M-50 -27L84 -47M-50 -33L84 -50" stroke="#FFE9B8" stroke-width="2.200"/>`,
} as const
export type Load = keyof typeof LOADS
export const LOAD_NAMES: readonly Load[] = ['melons', 'bass']

const panel = (x: number, fill: string, art: string): string => `<rect x="${x}" y="-116" width="80" height="62" rx="12" fill="${P.grip}"/><rect x="${x + 6}" y="-110" width="68" height="50" rx="8" fill="${fill}"/>${put(x + 40, -85, art)}`
const lorry = (load: Load): Vehicle => ({
  id: 'lorry', hat: 'cap', colour: P.lorry,
  body: `${cut.rect(34, -58, 372, 24, 8, P.dark, { sh: 4 })}
    ${cut.path('M138 -134H410Q420 -134 420 -124V-58Q420 -46 408 -46H138Z', P.lorry, { sh: 5 })}
    <path d="M138 -134H410Q420 -134 420 -124V-120H138Z" fill="${shade(P.lorry)}"/>
    ${scallops(142, 416, -134, 11, [P.grip, C.snow, P.crank])}
    ${panel(150, '#2A6FD0', rose(0, 2, 17, '#FF7FA8'))}${panel(238, P.cream, `<path d="M-26 12Q-16 -16 4 -12Q14 -24 24 -12L32 -8L22 -3Q18 16 -4 16Q-16 16 -26 12Z" fill="${P.overalls}"/><path d="M-12 2Q0 -8 8 6Q-4 12 -12 2Z" fill="#8FE0D6"/><circle cx="16" cy="-10" r="2.800" fill="${C.ink}"/><path d="M-26 12l-8 -8M-26 12l-10 0" stroke="${P.overalls}" stroke-width="5" stroke-linecap="round"/>`)}${panel(326, '#2A6FD0', rose(0, 2, 17, '#FFF3D9', P.lorry))}
    ${tailLamp(405, -72)}${cut.rect(392, -44, 16, 30, 4, P.dark, { sh: 2 })}<path d="${star(6)}" transform="translate(400 -29)" fill="${P.grip}"/>
    ${cut.path('M36 -52V-150Q36 -172 58 -172H116Q138 -172 138 -150V-46H36Z', P.lorry, { sh: 5 })}
    ${cut.path('M28 -168Q30 -176 40 -177Q62 -202 88 -202Q114 -202 130 -177Q142 -176 144 -168Q142 -160 130 -161H40Q30 -160 28 -168Z', P.grip, { sh: 3 })}${rose(87, -182, 10, '#F0233F', C.snow)}
    <path d="M36 -68H138" stroke="${P.grip}" stroke-width="7"/>
    <path d="M108 -84Q122 -98 132 -84Q122 -72 108 -84Z" fill="${C.snow}"/>
    ${snout(P.lorry, -78)}${bumper(0, -46)}
    <path d="M26 -46A42 42 0 0 1 108 -46" stroke="${shade(P.lorry)}" stroke-width="13" fill="none"/>`,
  parts: [
    { kind: 'load', at: 0.58, half: 0, y: -132, art: () => LOADS[load]() },
    { kind: 'driver', at: 0.17, half: 34, y: -118, art: cabDriver('cap') },
    ...[0.16, 0.66, 0.86].map((at): Part => ({ kind: 'wheel', at, half: 36, r: 36, y: -36, art: () => wheel(36, P.grip, P.lorry) })),
  ],
})
const fixed = (l: (bend?: number) => string) => ({ art: () => l(0), bend: l })
const shutterBox = (x: number, w: number): string => `<rect x="${x}" y="-136" width="${w}" height="54" rx="8" fill="${P.steel}"/>${[-124, -112, -100].map(y => `<path d="M${x + 7} ${y}H${x + w - 7}" stroke="#A4B0C0" stroke-width="4" stroke-linecap="round"/>`).join('')}<rect x="${x + w / 2 - 11}" y="-91" width="22" height="6" rx="3" fill="${P.dark}"/>`
const fire: Vehicle = {
  id: 'fire', hat: 'helmet', colour: P.fire,
  body: `${cut.rect(30, -58, 376, 24, 8, P.dark, { sh: 4 })}
    ${cut.path('M120 -152H404Q420 -152 420 -136V-58Q420 -46 408 -46H120Z', P.fire, { sh: 5 })}
    <path d="M120 -72H420V-58Q420 -54 418 -52H120Z" fill="${C.snow}"/>
    ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => `<path d="M${136 + i * 28} -72h13l-11 20h-13Z" fill="${P.grip}"/>`).join('')}
    ${shutterBox(228, 74)}${shutterBox(312, 74)}
    <circle cx="176" cy="-112" r="33" fill="${shade(P.fire)}"/>${[29, 20, 11].map((r, i) => `<circle cx="176" cy="-112" r="${r}" fill="none" stroke="${i % 2 ? '#E98A12' : P.grip}" stroke-width="8"/>`).join('')}<path d="M196 -92Q212 -82 206 -62" stroke="${P.grip}" stroke-width="8" fill="none" stroke-linecap="round"/>${cut.rect(199, -66, 14, 20, 4, P.steel, { sh: 1 })}
    ${tailLamp(405, -98)}<rect x="234" y="-162" width="78" height="14" rx="7" fill="${P.dark}"/>
    ${cut.path('M36 -52V-148Q36 -170 58 -170H118Q130 -170 130 -156V-46H36Z', P.fire, { sh: 5 })}
    <path d="M36 -72H130V-52H36Z" fill="${C.snow}"/>
    <g class="siren">${cut.path('M94 -170V-184Q94 -198 108 -198Q122 -198 122 -184V-170Z', P.crank, { sh: 2 })}<path d="M101 -176V-186" stroke="#9CC6FF" stroke-width="5" stroke-linecap="round"/><rect x="88" y="-174" width="40" height="8" rx="4" fill="${P.dark}"/></g>
    ${snout(P.fire, -78, { lamp: '#FFF6C9' })}${bumper(0, -46)}
    <path d="M26 -46A42 42 0 0 1 108 -46" stroke="${shade(P.fire)}" stroke-width="13" fill="none"/>`,
  parts: [
    { kind: 'ladder', at: 0.65, half: 34, y: -154, ...fixed(ladder(98, P.gold, '#FFD77A')) },
    { kind: 'driver', at: 0.17, half: 34, y: -118, art: cabDriver('helmet') },
    ...[0.16, 0.5, 0.86].map((at): Part => ({ kind: 'wheel', at, half: 36, r: 36, y: -36, art: () => wheel(36, C.snow, P.fire) })),
  ],
}
/** There is no cab on a tractor: he sits up there in the open, holding on. */
const seatDriver = (o: RustemLook = {}): string =>
  cut.path('M-34 62Q-38 14 -20 6H20Q38 14 34 62Z', '#FFE9B8', { sh: 3 }) + `<path d="M-35 26H35M-36 44H36" stroke="#2F6FC4" stroke-width="7"/><path d="M-18 8L-18 62M18 8L18 62" stroke="#2F4B8F" stroke-width="9"/>` +
  put(0, -28, rustemHead({ hat: 'straw', ...o }), { attrs: 'class="head"' })
const G = P.tractor
const tractor: Vehicle = {
  id: 'tractor', hat: 'straw', colour: G,
  body: `${cut.rect(30, -62, 330, 26, 10, P.dark, { sh: 4 })}
    ${cut.path('M344 -96H402Q414 -96 414 -84V-52H344Z', shade(G), { sh: 4 })}${tailLamp(405, -74)}<path d="M398 -50H418V-38" stroke="${P.dark}" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M374 -96V-150" stroke="${P.dark}" stroke-width="9" stroke-linecap="round"/>${cut.path('M374 -150L412 -138L374 -124Z', P.lorry, { sh: 2 })}
    ${cut.path('M190 -118H262V-46H190Z', shade(G), { sh: 2 })}${cut.path('M255 -46V-104Q255 -112 263 -112H340Q352 -112 352 -100V-46Z', shade(G), { sh: 2 })}
    ${cut.path('M60 -126H196Q212 -126 212 -110V-56H60Z', G, { sh: 5 })}<path d="M64 -117H196" stroke="${glow(G)}" stroke-width="8" stroke-linecap="round"/>
    ${[96, 116, 136].map(x => `<path d="M${x} -96V-76" stroke="${shade(shade(G))}" stroke-width="8" stroke-linecap="round"/>`).join('')}${rose(178, -84, 15, '#FFF3D9', P.grip, '#1E6A3A')}
    <path d="M208 -120L226 -150" stroke="${P.dark}" stroke-width="8" stroke-linecap="round"/><path d="M211 -158L242 -142" stroke="${P.tyre}" stroke-width="10" stroke-linecap="round"/>
    ${snout(G, -86)}${bumper(0, -52)}
    <rect x="34" y="-136" width="74" height="13" rx="6" fill="${P.plum}"/>`,
  parts: [
    { kind: 'ladder', at: 0.17, half: 34, y: -128, ...fixed(ladder(124, P.plum, '#FFDDA6')) },
    { kind: 'pipe', at: 0.36, half: 12, y: -124, art: () => cut.path('M-9 4V-62H9V4Z', P.steel, { sh: 2 }) + `<path d="M-9 -20H9M-9 -34H9" stroke="#98A5B6" stroke-width="4"/>${cut.path('M-13 -60Q-14 -74 0 -74Q14 -74 13 -60Z', P.dark, { sh: 2 })}` },
    { kind: 'driver', at: 0.65, half: 34, y: -162, art: seatDriver },
    { kind: 'wheel', at: 0.14, half: 34, r: 34, y: -34, art: () => wheel(34, P.grip, P.lorry) },
    { kind: 'wheel', at: 0.74, half: 78, r: 78, y: -78, art: () => bigWheel(78) },
  ],
}
const lorries: Record<Load, Vehicle> = { melons: lorry('melons'), bass: lorry('bass') }
export const vehicle = (id: VehicleId, load: Load = 'melons'): Vehicle => (id === 'lorry' ? lorries[load] : id === 'fire' ? fire : tractor)

/** Distance of a part from the outer end, in units: the vehicle stands with this end to the left. */
export const fromOuter = (p: Part, end: End): number => (end === 'nose' ? p.at : 1 - p.at) * LEN

export interface Half { id: VehicleId; end: End }
/** Everything needed to draw one finished double vehicle again. */
export interface Double extends Half {
  k: number; load: Load; flag?: boolean
  /** Doubled upwards too, by the mirror under the ceiling. */
  sky?: boolean
}
/** Where the ceiling mirror hangs, measured from the ground: on the hat of whoever drives. The one on the tractor sits out in the open, high up. */
export const skyOf = (id: VehicleId): number => (id === 'tractor' ? -251 : -TALL * 0.7)
/** Height and width of a finished double, in its own units. */
export const sizeOf = (d: Double): { w: number; h: number } => ({ w: 2 * d.k * LEN, h: d.sky ? -2 * skyOf(d.id) : TALL - 20 })

/** Where the uncut parts of a double stand, measured from the fold (left is negative), and which way they face. */
export function placed(d: Double): { part: Part; x: number; flip: 1 | -1 }[] {
  const out: { part: Part; x: number; flip: 1 | -1 }[] = [], fold = d.k * LEN, out1: 1 | -1 = d.end === 'nose' ? 1 : -1
  for (const part of vehicle(d.id, d.load).parts) {
    const u = fromOuter(part, d.end)
    if (Math.abs(fold - u) <= part.half) out.push({ part, x: 0, flip: out1 })
    else if (u < fold) out.push({ part, x: u - fold, flip: out1 }, { part, x: fold - u, flip: out1 === 1 ? -1 : 1 })
  }
  return out
}
let clips = 0
/** The body of a double, without any of its uncut parts. Centred on the fold, standing on 0,0. */
export function doubleBody(d: Double): string {
  const id = `${ID}-cut${++clips}`, w = d.k * LEN, v = vehicle(d.id, d.load)
  const half = `<g clip-path="url(#${id})"><g transform="${d.end === 'nose' ? `translate(${-w} 0)` : `translate(${LEN - w} 0) scale(-1 1)`}">${v.body}</g></g>`
  return `<clipPath id="${id}"><rect x="${-w - 30}" y="-320" width="${w + 31}" height="360"/></clipPath>${half}<g transform="scale(-1 1)">${half}</g>`
}
export const FLAG = `<path d="M0 0V-62" stroke="${P.cream}" stroke-width="8" stroke-linecap="round"/>${cut.path('M0 -64L50 -48L0 -28Z', P.lorry, { sh: 3 })}<circle cx="0" cy="-64" r="6" fill="${P.grip}"/>`
/** A complete double as plain markup: for small cars, the sticker and the menu tile. */
export function doubleArt(d: Double, looks: RustemLook[] = []): string {
  let n = 0
  const all = placed(d), draw = (k: PartKind[]) => all.filter(p => k.includes(p.part.kind)).map(p => {
    const look = p.part.kind === 'driver' ? looks[n++] ?? {} : undefined
    return put(p.x, p.part.y, p.part.art(look), { sx: p.flip, sy: 1 })
  }).join('')
  const low = draw(['ladder', 'load', 'pipe']) + doubleBody(d) + draw(['driver']) + draw(['wheel'])
  if (!d.sky) return low
  const id = `${ID}-sky${++clips}`, sky = skyOf(d.id)
  return `${skyClip(id, sky)}<g id="${id}-low" clip-path="url(#${id})">${low}</g><use href="#${id}-low" transform="translate(0 ${2 * sky}) scale(1 -1)"/>`
}
/** Everything below the ceiling mirror. */
export const skyClip = (id: string, sky: number): string => `<clipPath id="${id}"><rect x="-700" y="${sky - 1}" width="1400" height="${80 - sky}"/></clipPath>`
