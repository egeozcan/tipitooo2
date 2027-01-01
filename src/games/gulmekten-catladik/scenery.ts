import { C, cut, darken, lighten, smooth, type Game } from '../../kit'
import { layout } from './layout'
import { P } from './palette'

const line = (d: string, c: string, w: number, o = 1) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${o < 1 ? ` opacity="${o}"` : ''}/>`
const at = (x: number, y: number, art: string, s = 1, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${art}</g>`

/** Small nut silhouettes for the wallpaper. */
const motifs = [
  `<path d="M-15 0C-15 -11 -5 -14 2 -14C12 -13 16 -6 19 0C14 9 8 13 0 13C-9 13 -15 9 -15 0Z"/><path d="M-12 1Q4 5 18 0" fill="none" stroke="${P.wall}" stroke-width="2.500"/>`,
  `<path d="M0 -17C7 -10 12 -2 11 5C10 13 5 16 0 16C-5 16 -10 13 -11 5C-12 -2 -7 -10 0 -17Z"/>`,
  `<path d="M0 2C4 -9 13 -13 21 -10C19 -1 10 5 0 2ZM0 2C-8 -5 -17 -5 -21 1C-15 8 -6 9 0 2Z"/>`,
]
function wallpaper(x0: number, x1: number, y0: number, y1: number): string {
  let out = ''
  for (let y = Math.ceil(y0 / 84) * 84, row = Math.ceil(y0 / 84); y < y1; y += 84, row++) {
    for (let i = Math.floor(x0 / 92) - 1; i * 92 < x1; i++) out += at(i * 92 + (row % 2 ? 46 : 0), y, motifs[(((i + row) % 3) + 3) % 3], 0.9, ((i * 47 + row * 31) % 50) - 25)
  }
  return `<g fill="${P.wallDark}">${out}</g>`
}
/** A plank with brackets. */
function shelf(x0: number, x1: number, y: number, brackets: number[]): string {
  const b = brackets.map(x => cut.path(`M${x - 9} ${y + 12}H${x + 9}V${y + 46}Q${x - 2} ${y + 44} ${x - 9} ${y + 30}Z`, P.honeyDark, { sh: 4 })).join('')
  return `${b}<rect x="${x0}" y="${y + 12}" width="${x1 - x0}" height="14" fill="${C.ink}" opacity=".12"/><rect x="${x0}" y="${y}" width="${x1 - x0}" height="19" rx="5" fill="${P.honeyDark}"/><rect x="${x0}" y="${y}" width="${x1 - x0}" height="12" rx="5" fill="${P.honey}"/><rect x="${x0}" y="${y}" width="${x1 - x0}" height="4" rx="2" fill="${P.honeyLight}"/>`
}
/** An open burlap sack full of nuts, standing on y = 0. */
export function sack(nut: string, seed: number): string {
  const tops = [[-52, -176], [-20, -190], [14, -192], [46, -180], [-36, -160], [-2, -168], [32, -164], [62, -158], [-64, -152]]
  const heap = tops.map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="20" ry="16" fill="${i % 3 === 1 ? lighten(nut, 0.16) : i % 3 ? nut : darken(nut, 0.12)}" transform="rotate(${((i * 41 + seed * 17) % 60) - 30} ${x} ${y})"/>`).join('')
  return `<ellipse cx="0" cy="0" rx="112" ry="16" fill="${C.ink}" opacity=".15"/>${heap}
    ${cut.path(smooth([[-92, -148], [-50, -138], [0, -134], [50, -138], [92, -148], [106, -80], [98, -14], [60, 4], [0, 6], [-60, 4], [-98, -14], [-106, -80]]), P.kraft, { sh: 6 })}
    <path d="${smooth([[-94, -152], [-50, -146], [0, -142], [50, -146], [94, -152], [92, -126], [46, -114], [0, -111], [-46, -114], [-92, -126]])}" fill="${P.kraftLight}"/>
    <path d="M98 -100C106 -60 104 -20 88 -6C70 6 30 6 0 6C50 -6 84 -40 98 -100Z" fill="${P.kraftDark}" opacity=".5"/>
    <g transform="translate(-6 -56) rotate(${seed * 4 - 6})"><rect x="-36" y="-26" width="72" height="50" rx="8" fill="${P.white}"/>${at(0, 0, `<path d="M-20 0C-20 -14 -7 -18 3 -18C16 -17 21 -8 25 0C18 12 10 17 0 17C-12 17 -20 12 -20 0Z" fill="${nut}"/><path d="M-16 1Q5 7 24 0" fill="none" stroke="${darken(nut, 0.3)}" stroke-width="3"/>`, 0.9)}</g>`
}
/** A tall glass jar for the far ends of the shelf. */
function bigJar(fill: string, h: number): string {
  return `<ellipse cx="0" cy="0" rx="46" ry="6" fill="${C.ink}" opacity=".14"/><rect x="-42" y="${-h}" width="84" height="${h}" rx="16" fill="#fff" opacity=".55"/><path d="M-36 ${-h * 0.62}Q0 ${-h * 0.72} 36 ${-h * 0.62}V-16Q36 -6 26 -6H-26Q-36 -6 -36 -16Z" fill="${fill}"/><g fill="${darken(fill, 0.13)}">${[[-20, -0.5], [4, -0.56], [24, -0.46], [-8, -0.34], [16, -0.27], [-24, -0.2]].map(([x, k]) => `<ellipse cx="${x}" cy="${h * k}" rx="10" ry="8"/>`).join('')}</g>
    <rect x="-34" y="${-h - 12}" width="68" height="18" rx="7" fill="${P.honeyDark}"/><circle cx="0" cy="${-h - 17}" r="9" fill="${P.honey}"/><path d="M-30 ${-h + 24}V${-h * 0.35}" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".7"/>`
}
/** Dried figs on a string. */
const figs = (n: number) => `${line(`M0 0V${n * 40}`, P.kraftDark, 4)}${Array.from({ length: n }, (_, i) => at(i % 2 ? 7 : -7, 26 + i * 40, `<path d="M0 -20C5 -12 21 -6 21 8C21 19 11 22 0 22C-11 22 -21 19 -21 8C-21 -6 -5 -12 0 -20Z" fill="${i % 2 ? '#8b5d7a' : '#7a4d69'}"/><path d="M-11 4Q-9 -4 -3 -8" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".35"/>`)).join('')}`

/** The whole shop behind the tray. Bleeds far over every edge. */
export function shop(g: Game): string {
  const l = layout(g), v = g.view, x0 = v.x - 40, x1 = v.x + v.w + 40, [cy, front] = l.counter, mid = g.W / 2
  const wall = `<rect x="${x0}" y="${v.y - 40}" width="${x1 - x0}" height="${cy - v.y + 60}" fill="${P.wall}"/>${wallpaper(x0, x1, Math.max(v.y, l.shelfY + 20), cy - 10)}`
  const extras: string[] = [], s = g.portrait ? 0.72 : 1
  // Beyond the shelf's ends there is room on wide phones only.
  for (let i = 0; i < 4; i++) for (const side of [-1, 1]) {
    const x = side < 0 ? -30 - i * 116 : g.W + 30 + i * 116
    if (x > x0 - 60 && x < x1 + 60) extras.push(at(x, l.shelfY, bigJar([P.leblebi, '#c98b4a', P.kernel, '#b5713e'][(i + (side > 0 ? 2 : 0)) % 4], 92 + ((i * 2 + (side > 0 ? 1 : 0)) % 3) * 14), s))
  }
  const counter = `<rect x="${x0}" y="${cy - 8}" width="${x1 - x0}" height="12" fill="${C.ink}" opacity=".1"/>
    <rect x="${x0}" y="${cy}" width="${x1 - x0}" height="${front - cy}" fill="${P.honeyLight}"/><rect x="${x0}" y="${cy}" width="${x1 - x0}" height="6" fill="${lighten(P.honeyLight, 0.35)}"/>
    ${[0.3, 0.58, 0.84].map((k, i) => line(`M${mid - 620 + i * 90} ${cy + (front - cy) * k}H${mid - 220 + i * 160}M${mid + 60 + i * 120} ${cy + (front - cy) * k + 8}H${mid + 640 - i * 40}`, P.honey, 4, 0.55)).join('')}
    <rect x="${x0}" y="${front}" width="${x1 - x0}" height="26" fill="${P.honey}"/><rect x="${x0}" y="${front + 20}" width="${x1 - x0}" height="${v.h}" fill="${P.honeyDark}"/>
    ${Array.from({ length: Math.ceil((x1 - x0) / 150) + 1 }, (_, i) => `<rect x="${mid - 75 - Math.ceil((mid - x0) / 150) * 150 + i * 150 + 9}" y="${front + 42}" width="132" height="320" rx="12" fill="${darken(P.honeyDark, 0.12)}"/>`).join('')}`
  const hanging = `${at(-214, l.shelfY + 24, figs(4))}${at(g.W + 214, l.shelfY + 24, figs(4))}`
  // Above the shelf only a phone held upright has room: the shop's striped awning.
  const top = v.y < -60 ? Array.from({ length: Math.ceil((x1 - x0) / 88) + 1 }, (_, i) => {
    const x = mid - 44 - Math.ceil((mid - x0) / 88) * 88 + i * 88, c = i % 2 ? P.scarf : P.white
    return `<path d="M${x} -700H${x + 88}V-34A44 30 0 0 1 ${x} -34Z" fill="${C.ink}" opacity=".13" transform="translate(0 9)"/><path d="M${x} -700H${x + 88}V-34A44 30 0 0 1 ${x} -34Z" fill="${c}"/>`
  }).join('') : ''
  return `${wall}${g.portrait ? '' : hanging}${shelf(x0, x1, l.shelfY, g.portrait ? [30, 670] : [120, 420, 580, 880])}${extras.join('')}${top}${counter}${g.portrait ? '' : `${at(-142, cy + 96, sack(P.badem, 1), 1.12)}${at(g.W + 142, cy + 96, sack(P.findik, 3), 1.12)}`}`
}

/** The little shop window: sun by day, moon at night. About 110 × 200, centred. */
export function windowArt(night: boolean): string {
  const sky = night ? '#27335c' : '#a9dcf0', pane = (x: number, y: number, w: number, h: number) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${sky}"/>`
  return `${cut.path('M-60 104V-40C-60 -84 -34 -104 0 -104C34 -104 60 -84 60 -40V104Z', P.honey, { sh: 5 })}
    <path d="M-47 92V-38C-47 -74 -26 -90 0 -90C26 -90 47 -74 47 -38V92Z" fill="${sky}"/>${pane(-47, 20, 94, 72)}
    ${night ? `<path d="M8 -66C-14 -66 -28 -50 -28 -32C-28 -12 -12 2 8 2C16 2 24 -1 29 -6C10 -8 -2 -20 -2 -34C-2 -48 8 -58 22 -62C18 -65 13 -66 8 -66Z" fill="#ffe9a3"/><g fill="#fff"><circle cx="30" cy="-44" r="3.600"/><circle cx="-32" cy="18" r="3"/><circle cx="24" cy="36" r="3.600"/><circle cx="-12" cy="58" r="2.600"/></g>`
      : `<circle cx="12" cy="-36" r="24" fill="${C.lemon}"/><path d="M-47 52C-34 34 -14 34 -4 48C10 30 36 32 47 50V92H-47Z" fill="#8cc46a"/><path d="M-40 -2C-40 -14 -26 -18 -20 -10C-12 -18 2 -12 0 -2Z" fill="#fff"/>`}
    <path d="M0 -90V92M-47 16H47" stroke="${P.honeyLight}" stroke-width="9"/>${cut.rect(-70, 96, 140, 18, 7, P.honeyDark, { sh: 4 })}`
}
/** Full-screen shade for the night, behind or in front of the tray. */
export const shade = (g: Game): string => `<rect x="${g.view.x - 40}" y="${g.view.y - 40}" width="${g.view.w + 80}" height="${g.view.h + 80}" fill="${P.night}"/>`
