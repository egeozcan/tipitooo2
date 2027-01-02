import { toyBus } from './bus'
import { portraitHead } from './dede'
import { P } from './palette'
import { thingArt } from './things'

// Pictures for the menu: Dede in beard units (chin at 0,0), with a beard of fixed locks.

const TONES = [[P.fluffy, '#A63A0D'], ['#E8661F', '#BC4A12'], [P.beard, '#C9520F'], [P.combed, '#E07A22']]
/** One lock from the chin to its tip, with its own thin shadow. */
function lock(u: number, spread: number, length: number, w: number, tone: number): string {
  const x0 = u * 92, y0 = -14 - 34 * Math.abs(u) ** 1.5, x1 = u * spread, y1 = length, bend = Math.sin(u * 9) * 22
  const d = `M${x0 - w * 0.4} ${y0}C${x0 * 1.9 - w} ${y0 + length * 0.2} ${x1 - w + bend} ${length * 0.5} ${x1} ${y1}C${x1 + w + bend} ${length * 0.5} ${x0 * 1.9 + w} ${y0 + length * 0.2} ${x0 + w * 0.4} ${y0}Z`
  return `<path d="${d}" fill="${TONES[tone][1]}" transform="translate(3 4)"/><path d="${d}" fill="${TONES[tone][0]}"/>`
}
function beard(spread: number, length: number, w: number): string {
  const row = (n: number, k: number, tone: (i: number) => number) => Array.from({ length: n }, (_, i) => {
    const u = ((i + 0.5) / n) * 2 - 1
    return lock(u, spread * k, (length - Math.abs(u) ** 2.4 * length * 0.34) * (k + (i % 3) * 0.03), w, tone(i))
  }).join('')
  return row(13, 1, i => i % 2) + row(10, 0.9, i => 1 + (i % 2)) + row(7, 0.72, i => 2 + (i % 2))
}
/** Short tufts in front of something that sticks out. */
const tufts = (x: number, y: number, w: number, n: number) => Array.from({ length: n }, (_, i) => {
  const u = (i / (n - 1)) * 2 - 1, cx = x + u * w, top = y - 18 - (i % 2) * 10 - u * u * 12, b = y + 42 - u * u * 18
  return `<path d="M${cx + u * 8} ${top}C${cx + 19} ${y} ${cx + 15} ${y + 20} ${cx - u * 5} ${b}C${cx - 17} ${y + 20} ${cx - 17} ${y} ${cx + u * 8} ${top}Z" fill="${[P.combed, P.beard, '#FFB45E'][i % 3]}"/>`
}).join('')

const [behind, before] = portraitHead(2), [curly] = portraitHead(3)
const tile = (x: number, y: number, c: string) => `<rect x="${x}" y="${y}" width="69" height="69" fill="${c}"/>`

export const icon = `<defs><clipPath id="sakalda-ne-var-icon"><path d="M0 -60H190V74Q180 128 90 132T0 74Z"/></clipPath></defs>
  <rect width="300" height="300" fill="#26779A"/>${[0, 1, 2, 3].map(r => [0, 1, 2, 3].map(q => tile(q * 75 + 3, r * 75 + 3, (q * 3 + r * 5) % 7 === 2 ? P.tileLight : P.tile)).join('')).join('')}
  <circle cx="150" cy="96" r="122" fill="#E9D3AC"/><circle cx="150" cy="96" r="104" fill="${P.mirror}"/>
  <g transform="translate(150 180) scale(.9)">${behind}${beard(330, 330, 27)}
    <ellipse cx="88" cy="92" rx="84" ry="40" fill="${P.inside}" transform="rotate(-8 88 92)"/><g clip-path="url(#sakalda-ne-var-icon)"><g transform="translate(180 4) rotate(-12)">${thingArt('bike')}</g></g>${tufts(90, 112, 76, 9)}${before}</g>`

export const sticker = `<g transform="translate(100 94) scale(.39)">${curly}${beard(235, 262, 24)}<ellipse cx="0" cy="146" rx="150" ry="62" fill="${P.inside}"/>
  <g transform="translate(4 128) scale(2.9)">${toyBus()}</g>${tufts(0, 196, 132, 13)}${before}</g>`
