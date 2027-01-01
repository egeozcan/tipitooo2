import { C, cut, darken, hills, lighten, mix, type Game } from '../../kit'
import { PITCH, platformY, windowFrame } from './geometry'
import { NAVY } from './light'
import { asleep, frameArt } from './window'

const dots = (list: readonly (readonly [number, number, number])[], c: string, o = 1) => `<g fill="${c}" opacity="${o}">${list.map(([x, y, r]) => `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(1)}"/>`).join('')}</g>`
/** The same scattered stars every time, over any rectangle. */
export function stars(x: number, y: number, w: number, h: number, n: number): string {
  const s = Array.from({ length: n }, (_, i) => [x + ((i * 0.61803) % 1) * w, y + ((i * 0.7548) % 1) * h, 1.6 + ((i * 37) % 5) * 0.55] as const)
  return dots(s.filter((_, i) => i % 3), '#C9D4FF', 0.7) + dots(s.filter((_, i) => !(i % 3)), '#FFF1CF')
}
export const moon = (r: number): string => `<circle r="${r * 1.75}" fill="#fff" opacity=".05"/><circle r="${r * 1.35}" fill="#fff" opacity=".07"/><circle r="${r}" fill="#FFF1CF"/><g fill="#EBD9A8"><circle cx="${-r * 0.35}" cy="${-r * 0.25}" r="${r * 0.2}"/><circle cx="${r * 0.3}" cy="${r * 0.3}" r="${r * 0.26}"/><circle cx="${r * 0.32}" cy="${-r * 0.45}" r="${r * 0.11}"/></g>`

/** What little can be seen above the roof of the train. */
export function nightSky(g: Game): string {
  const v = g.view, roof = windowFrame(g).y - 80
  return `<rect x="${v.x - 20}" y="${v.y - 20}" width="${v.w + 40}" height="${v.h + 40}" fill="${NAVY.sky}"/>` + stars(v.x, v.y, v.w, Math.max(60, roof - v.y), g.portrait ? 40 : 22) +
    (g.portrait ? `<g transform="translate(${v.y < -80 ? '206 -34' : '196 62'})">${moon(v.y < -80 ? 60 : 36)}</g>` + hills(v.x, v.w, roof - 46, 26, 2, 200, '#121A45') + hills(v.x, v.w, roof - 16, 18, 3, 200, '#182150', 1) : '')
}

const lamp = (x: number, y: number) => `<g transform="translate(${x} ${y})"><circle r="70" fill="#FFE9A8" opacity=".07"/><circle r="44" fill="#FFE9A8" opacity=".1"/>${cut.path('M-7 -34H7V-12H-7Z', NAVY.brass, { sh: 0 })}${cut.path('M-24 18Q-24 -18 0 -18Q24 -18 24 18Z', '#FFF1CF', { sh: 4 })}${cut.rect(-28, 16, 56, 9, 4, NAVY.brass, { sh: 3 })}</g>`
/** The side of the train, in window units: it repeats with every window, and so does its rhythm. */
export function wagon(): string {
  const from = -2, to = 2, x0 = from * PITCH - 80, w = (to - from + 1) * PITCH
  let s = `<rect x="${x0}" y="-118" width="${w}" height="50" fill="${NAVY.dark}"/><rect x="${x0}" y="-84" width="${w}" height="600" fill="${NAVY.wagon}"/><rect x="${x0}" y="-84" width="${w}" height="9" fill="${NAVY.stripe}"/><rect x="${x0}" y="496" width="${w}" height="10" fill="${NAVY.stripe}"/>`
  let under = '', seams = ''
  for (let i = from; i <= to; i++) {
    const x = i * PITCH
    seams += `M${x - 142} -70V492M${x - 18 - PITCH + 760} -70`
    s += `<rect x="${x - 134}" y="-62" width="108" height="546" rx="16" fill="${NAVY.panel}"/>` + dots([[x - 122, -48, 4], [x - 38, -48, 4], [x - 122, 470, 4], [x - 38, 470, 4]], darken(NAVY.brass, 0.3)) + lamp(x - 80, 190)
    s += `<g fill="${lighten(NAVY.wagon, 0.1)}">${[60, 210, 360, 510].map(k => `<rect x="${x + k}" y="-106" width="60" height="14" rx="6"/>`).join('')}</g>`
    under += [90, 190, 410, 510].map(k => `<circle cx="${x + k}" cy="566" r="44" fill="#0B1030"/><circle cx="${x + k}" cy="566" r="34" fill="#39417C"/><circle cx="${x + k}" cy="566" r="9" fill="${NAVY.brass}"/>`).join('')
    s += `<g transform="translate(${x} 0)">${frameArt()}${asleep()}</g>`
  }
  return `<rect x="${x0}" y="506" width="${w}" height="90" fill="#0A0F2B"/>` + under + `<rect x="${x0}" y="506" width="${w}" height="20" fill="${NAVY.dark}"/>` + s
}

const suitcase = (w: number, h: number, c: string) => cut.path(`M${-w * 0.16} ${-h}V${-h - 14}H${w * 0.16} V${-h}`, darken(c, 0.4), { sh: 0 }).replace(/fill="[^"]+"/, `fill="none" stroke="${darken(c, 0.4)}" stroke-width="8" stroke-linejoin="round"`) + cut.rect(-w / 2, -h, w, h, 14, c, { sh: 5 }) + `<rect x="${-w * 0.34}" y="${-h}" width="13" height="${h}" fill="${darken(c, 0.25)}"/><rect x="${w * 0.34 - 13}" y="${-h}" width="13" height="${h}" fill="${darken(c, 0.25)}"/>`
/** Somebody's luggage. Stands on 0,0, about 150 wide and 140 high. One of the cases is not quite empty. */
export function luggage(peek = false): string {
  const lid = peek ? -22 : 0
  return `<ellipse rx="84" ry="9" fill="${NAVY.sky}" opacity=".35"/>${suitcase(136, 62, '#B5644A')}` +
    (peek ? `<g transform="translate(-10 -84)"><rect x="-42" y="-8" width="84" height="34" fill="#171238"/>${[-14, 14].map(x => `<circle cx="${x}" cy="9" r="11" fill="#fff"/><circle cx="${x + 3}" cy="10" r="5.500" fill="#171238"/>`).join('')}</g>` : '') +
    `<g transform="translate(-10 ${-62 + lid}) rotate(${peek ? -8 : -3})">${suitcase(98, 46, '#3E8E86')}<g transform="translate(-4 -46)">${cut.rect(-30, -24, 60, 24, 6, mix(C.lemon, C.marigold, 0.3), { sh: 3 })}<rect x="-33" y="-31" width="66" height="11" rx="5" fill="${C.tomato}"/></g></g>`
}
export function platform(g: Game): string {
  const v = g.view, y = platformY(g), c = NAVY.platform
  return `<rect x="${v.x - 20}" y="${y}" width="${v.w + 40}" height="${v.y + v.h - y + 30}" fill="${c}"/><rect x="${v.x - 20}" y="${y - 7}" width="${v.w + 40}" height="16" fill="${lighten(c, 0.22)}"/>
    <path d="M${v.x - 20} ${y + 26}H${v.x + v.w + 20}" stroke="${NAVY.brass}" stroke-width="7" stroke-dasharray="46 16" opacity=".75"/>` +
    (g.portrait ? `<path d="${[60, 130, 210, 310, 430].map(d => `M${v.x - 20} ${y + 40 + d}H${v.x + v.w + 20}`).join('')}" stroke="${darken(c, 0.25)}" stroke-width="4"/>` : '')
}
