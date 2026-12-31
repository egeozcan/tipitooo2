import { C, cut, darken, hills, lighten, type Game } from '../../kit'
import { NAVY } from './light'
import { moon, stars } from './scenery'

/** Where everything on the bridge is. The guests' roof is the stage of the finale. */
export interface BridgePlan { xs: readonly number[]; win: number; top: number; roof: number; deck: number; water: number; loco: number; last: number; s: number; guest: number }
export const bridgePlan = (g: Game): BridgePlan => g.pos<BridgePlan>(
  { xs: [258, 417, 576, 735], win: 0.226, top: 333, roof: 319, deck: 466, water: 548, loco: 896, last: 104, s: 1, guest: 0.64 },
  { xs: [184, 299, 414, 529], win: 0.165, top: 580, roof: 569, deck: 680, water: 760, loco: 643, last: 72, s: 0.71, guest: 0.6 },
)
export const WAGON_W = (p: BridgePlan): number => p.xs[1] - p.xs[0] - 6

/** Moon, stars and sleeping hills. The train comes by once more between the two ridges. */
export function farAway(g: Game): { back: string; front: string; y: number } {
  const v = g.view, p = bridgePlan(g), y = p.water, [mx, my, r] = g.pos([505, 128, 74], [350, 205, 96]), x = v.x - 100, w = v.w + 200
  const houses = [[0.05, 6], [0.075, -8], [0.1, 10], [0.47, -4], [0.5, 12], [0.53, 0], [0.93, 4], [0.955, -10]].map(([f, d]) => `<rect x="${(v.x + v.w * f).toFixed(0)}" y="${y - 176 + d}" width="7" height="9" rx="2" fill="#FFE08A"/>`).join('')
  return {
    y: y - 224,
    back: `<rect x="${v.x - 300}" y="${v.y - 300}" width="${v.w + 600}" height="${v.h + 600}" fill="${NAVY.sky}"/><rect x="${v.x - 300}" y="${y - 400}" width="${v.w + 600}" height="500" fill="#0F163E"/>` + stars(v.x, v.y, v.w, y - 270 - v.y, 60) + `<g transform="translate(${mx} ${my})">${moon(r)}</g>` + hills(x, w, y - 262, 44, 3, 400, '#19225A'),
    front: hills(x, w, y - 206, 26, 4, 400, '#232E72', 1) + houses,
  }
}
/** Arches of the high bridge, one period wide, repeated by the caller. */
export const SPAN = 220
export function viaduct(g: Game): string {
  const v = g.view, { deck, water } = bridgePlan(g), n = Math.ceil(v.w / SPAN) + 3, x0 = v.x - SPAN * 1.5, foot = water + 70, stone = '#46508F'
  let s = ''
  for (let i = 0; i < n; i++) {
    const x = x0 + i * SPAN, r = SPAN / 2 - 21, top = deck + 30 + 12
    s += `<path d="M${x - 24} ${deck + 6}H${x + SPAN + 24}V${foot}H${x + SPAN - 21}V${top + r * 0.7}A${r} ${r * 0.62} 0 0 0 ${x + 21} ${top + r * 0.7}V${foot}H${x - 24}Z" fill="${stone}"/><path d="M${x + SPAN - 21} ${foot}V${top + r * 0.7}A${r} ${r * 0.62} 0 0 0 ${x + SPAN / 2 + 20} ${top + 8}Q${x + SPAN - 34} ${top + 18} ${x + SPAN - 34} ${top + r * 0.8}V${foot}Z" fill="${lighten(stone, 0.12)}"/><path d="M${x - 21} ${water + 6}H${x + 21}V${foot}H${x - 21}Z" fill="${darken(stone, 0.3)}"/>`
  }
  const w = n * SPAN + 60
  return s + `<rect x="${x0 - 30}" y="${deck + 4}" width="${w}" height="26" fill="${lighten(stone, 0.1)}"/><rect x="${x0 - 30}" y="${deck - 3}" width="${w}" height="10" rx="4" fill="${lighten(stone, 0.34)}"/>` + Array.from({ length: n * 5 }, (_, i) => `<rect x="${x0 + i * (SPAN / 5)}" y="${deck + 12}" width="26" height="8" rx="3" fill="${stone}"/>`).join('')
}
export function river(g: Game): string {
  const v = g.view, { water } = bridgePlan(g), wave = (y: number, o: number, c: string) => `<path d="M${v.x - 100} ${y}${Array.from({ length: Math.ceil(v.w / 60) + 4 }, (_, i) => `q15 ${i % 2 ? 7 : -7} 30 0t30 0`).join('')}" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" opacity="${o}"/>`
  return `<rect x="${v.x - 300}" y="${water}" width="${v.w + 600}" height="${v.y + v.h - water + 320}" fill="#18225E"/><rect x="${v.x - 300}" y="${water}" width="${v.w + 600}" height="8" fill="#3A4796"/>` + wave(water + 40, 0.5, '#2F3C8C') + wave(water + 92, 0.4, '#2F3C8C') + wave(water + 160, 0.3, '#2F3C8C') + (g.portrait ? wave(water + 230, 0.25, '#2F3C8C') + wave(water + 310, 0.2, '#2F3C8C') : '')
}
/** A window's light on the water: soft bars that swim, one below the other. */
export const shimmer = (w: number, depth: number): string => {
  let s = ''
  for (let i = 0, y = 12; y < depth; i++) { const h = 9 + i * 1.6, k = w * (0.62 - Math.abs(((i * 37) % 10) / 10 - 0.5) * 0.35); s += `<rect class="bar" x="${(-k).toFixed(0)}" y="${y.toFixed(0)}" width="${(k * 2).toFixed(0)}" height="${h.toFixed(0)}" rx="${(h / 2).toFixed(0)}" opacity="${Math.max(0.1, 0.62 - y / depth * 0.55).toFixed(2)}"/>`; y += h + 9 + i * 1.5 }
  return s
}

const wheel = (x: number, r: number) => `<g class="wheel" data-x="${x}" transform="translate(${x} ${-r})"><circle r="${r}" fill="#0B1030"/><circle r="${r - 4}" fill="#6A74B5"/><path d="M${-r + 5} 0H${r - 5}M0 ${-r + 5}V${r - 5}" stroke="#0B1030" stroke-width="4"/><circle r="${r * 0.28}" fill="${NAVY.brass}"/></g>`
/** Carriage around one window: its origin is the middle of the rail below it. */
export function carriage(p: BridgePlan): string {
  const w = WAGON_W(p), h = p.deck - p.roof
  return `<rect x="${w / 2 - 4}" y="-26" width="16" height="7" fill="#0B1030"/>` + wheel(-w * 0.3, h * 0.11) + wheel(w * 0.3, h * 0.11) +
    cut.rect(-w / 2, -h + 4, w, h - 14, 10, '#2C3780', { sh: 4 }) + `<rect x="${-w / 2}" y="${-h * 0.19}" width="${w}" height="${h * 0.045}" fill="${NAVY.stripe}"/>` +
    cut.rect(-w / 2 - 2, -h, w + 4, 13, 6, '#8F9AD8', { sh: 0 })
}
/** The engine, looking to the right. Stands on 0,0, about 150 wide and 150 high. */
export function engine(): string {
  const red = '#D8432F', dark = darken(red, 0.3), brass = NAVY.brass
  return `<path d="M74 -58L520 -116V24L74 -30Z" fill="#FFF1CF" opacity=".12"/>` +
    cut.path('M-72 -136H-4Q2 -136 2 -130V-28H-72Z', red, { sh: 4 }) + cut.path('M-82 -148H8Q14 -148 14 -141Q14 -134 8 -134H-82Q-88 -134 -88 -141Q-88 -148 -82 -148Z', C.ink, { sh: 3 }) + cut.rect(-58, -122, 42, 38, 8, '#FFE08A', { sh: 0 }) + `<path d="M-37 -122V-84" stroke="${dark}" stroke-width="5"/>` +
    cut.path('M30 -94L22 -140H58L50 -94Z', C.ink, { sh: 3 }) + `<path d="M18 -146H62V-136H18Z" fill="${brass}"/>` + cut.path('M-4 -96H52Q72 -96 72 -64Q72 -34 52 -34H-4Z', lighten(red, 0.08), { sh: 4 }) +
    `<path d="M12 -96H22V-34H12ZM36 -96H46V-34H36Z" fill="${brass}"/><path d="M52 -96Q72 -96 72 -64Q72 -34 52 -34Z" fill="${dark}"/><path d="M-2 -100Q6 -114 16 -100Z" fill="${brass}"/>` + cut.circle(72, -72, 12, '#FFF1CF', { sh: 0 }) + `<circle cx="72" cy="-72" r="12" fill="none" stroke="${brass}" stroke-width="5"/>` +
    cut.path('M58 -32H70L90 -6H50Z', brass, { sh: 3 }) + `<path d="M-76 -38H64V-26H-76Z" fill="${dark}"/>` + wheel(-48, 21) + wheel(4, 21) + wheel(44, 15) + `<path class="rod" d="M-48 -21H4" stroke="${brass}" stroke-width="7" stroke-linecap="round"/>`
}
/** The last wagon: an open one, for the conductor. Origin below its middle, about 130 wide. */
export const lastWagon = (): { back: string; front: string } => ({
  back: `<path d="M58 -22H92V-15H58Z" fill="#0B1030"/>` + wheel(-34, 15) + wheel(34, 15) + `<path d="M-60 -92H60M-56 -92V-40M56 -92V-40" fill="none" stroke="${darken(NAVY.brass, 0.25)}" stroke-width="6" stroke-linecap="round"/>`,
  front: cut.rect(-64, -52, 128, 28, 8, '#B5472F', { sh: 4 }) + `<path d="M-64 -40H64V-34H-64Z" fill="${NAVY.stripe}"/>` + cut.path('M-78 -66H-62V-46H-78Z', '#FF6A4D', { sh: 0 }) + `<circle cx="-70" cy="-56" r="20" fill="#FF6A4D" opacity=".25"/>`,
})
/** Somebody has rowed out for the night: a duck in a nightcap. Floats on 0,0, about 170 wide. */
export function boat(awake = false): string {
  const wood = '#9A5A3A', white = '#F4EFE2'
  return `<g fill="#FFE08A" opacity=".5">${[[0, 14, 62], [6, 27, 44], [-4, 40, 26]].map(([x, y, w]) => `<rect x="${x - w}" y="${y}" width="${w * 2}" height="7" rx="3.5"/>`).join('')}</g>` +
    `<path d="M70 -20V-92Q70 -100 62 -100H52" fill="none" stroke="${darken(wood, 0.3)}" stroke-width="6" stroke-linecap="round"/><circle cx="52" cy="-76" r="34" fill="#FFE08A" opacity=".16"/>` + cut.rect(41, -90, 22, 28, 7, '#FFE08A', { sh: 0 }) + `<rect x="38" y="-94" width="28" height="7" rx="3" fill="${NAVY.brass}"/><rect x="38" y="-64" width="28" height="7" rx="3" fill="${NAVY.brass}"/>` +
    cut.path('M-58 -22Q-66 -52 -40 -56Q-10 -60 6 -36Q8 -26 4 -14H-50Z', white, { sh: 3 }) + `<path d="M-46 -40Q-24 -52 -12 -30Q-30 -20 -46 -40Z" fill="${darken(white, 0.12)}"/>` +
    `<g transform="translate(${awake ? -8 : 0} ${awake ? -72 : -52}) rotate(${awake ? 0 : 12})">${cut.circle(0, 0, 25, white, { sh: 3 })}${cut.path('M18 -4Q44 -6 44 4Q42 12 18 10Z', C.marigold, { sh: 2 })}` +
    (awake ? `<circle cx="9" cy="-6" r="5" fill="${C.ink}"/><circle cx="11" cy="-8" r="1.800" fill="#fff"/>` : `<path d="M3 -5Q9 1 15 -5" fill="none" stroke="${C.ink}" stroke-width="4" stroke-linecap="round"/>`) +
    `${cut.path('M-24 -10Q-22 -34 2 -32Q18 -30 22 -14Q-2 -20 -24 -10Z', '#5E7BE0', { sh: 2 })}<path d="M-16 -28Q-34 -40 -44 -14" fill="none" stroke="#5E7BE0" stroke-width="15" stroke-linecap="round"/><circle cx="-44" cy="-10" r="9" fill="${C.lemon}"/></g>` +
    cut.path('M-84 -26H84Q78 14 50 16H-48Q-78 14 -84 -26Z', wood, { sh: 0 }) + `<path d="M-84 -26H84L82 -15H-82Z" fill="${lighten(wood, 0.22)}"/><path d="M-72 0H70" stroke="${darken(wood, 0.25)}" stroke-width="4"/>`
}
