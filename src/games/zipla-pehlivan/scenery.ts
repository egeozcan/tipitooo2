import { cut, type Game, hills, lighten } from '../../kit'
import { COUNTER, layoutFor } from './layout'
import { K } from './palette'

const v = (name: string) => `var(--zp-${name})`
/** A striped circus tent standing on y = 0. */
const tent = (x: number, y: number, w: number, h: number, a: string, b: string): string => {
  const wall = h * 0.46, half = w / 2
  let s = `<path d="M${-half * 0.82} 0V${-wall}H${half * 0.82}V0Z" fill="${a}"/><path d="M0 ${-h}Q${-half * 0.3} ${-wall * 1.35} ${-half} ${-wall}H${half}Q${half * 0.3} ${-wall * 1.35} 0 ${-h}Z" fill="${a}"/>`
  for (const [l, r] of [[-0.62, -0.24], [0.24, 0.62]]) s += `<path d="M0 ${-h}Q${half * 0.3 * Math.sign(l) * 0.8} ${-wall * 1.35} ${half * l * 1.18} ${-wall}H${half * r * 1.18}Q${half * 0.1 * Math.sign(l)} ${-wall * 1.4} 0 ${-h}Z" fill="${b}"/><path d="M${half * l} ${-wall}H${half * r}V0H${half * l}Z" fill="${b}"/>`
  for (let i = 0; i < 6; i++) s += `<circle cx="${-half + (w / 6) * (i + 0.5)}" cy="${-wall}" r="${w / 12}" fill="${i % 2 ? a : b}"/>`
  return `<g transform="translate(${x} ${y})">${s}<path d="M0 ${-h}V${-h - 26}" stroke="${b}" stroke-width="5"/><path d="M0 ${-h - 26}L24 ${-h - 18}L0 ${-h - 9}Z" fill="${b}"/></g>`
}
/** The big wheel, whose lamps come on with the stars. */
const ferris = (x: number, y: number, r: number, c: string): string => {
  let s = `<circle r="${r}" fill="none" stroke="${c}" stroke-width="7"/><circle r="${r * 0.62}" fill="none" stroke="${c}" stroke-width="4"/>`
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, px = Math.cos(a) * r, py = Math.sin(a) * r; s += `<path d="M0 0L${px.toFixed(0)} ${py.toFixed(0)}" stroke="${c}" stroke-width="4"/><path d="M${(px - 15).toFixed(0)} ${(py + 2).toFixed(0)}h30q-2 22 -15 22t-15 -22Z" fill="${c}"/>` }
  return `<g transform="translate(${x} ${y})"><path d="M0 0L${-r * 0.5} ${r * 1.5}M0 0L${r * 0.5} ${r * 1.5}" stroke="${c}" stroke-width="9"/>${s}<circle r="11" fill="${c}"/><g style="opacity:${v('stars')}">${Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2; return `<circle cx="${(Math.cos(a) * r).toFixed(0)}" cy="${(Math.sin(a) * r).toFixed(0)}" r="5" fill="${i % 2 ? K.umbrella : K.bulb}"/>` }).join('')}<circle r="8" fill="${K.bulb}"/></g></g>`
}
/** A sagging string of little lamps. */
const lamps = (x0: number, y0: number, x1: number, y1: number, sag: number, n: number): string => {
  const at = (t: number) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag]
  let s = ''
  for (let i = 1; i < n; i++) { const [x, y] = at(i / n); s += `<circle cx="${x.toFixed(0)}" cy="${(y + 11).toFixed(0)}" r="9" fill="${i % 3 ? K.bulb : i % 2 ? K.umbrella : '#FF8A5C'}"/><circle cx="${(x - 3).toFixed(0)}" cy="${(y + 8).toFixed(0)}" r="3" fill="#fff" opacity=".8"/>` }
  return `<path d="M${x0} ${y0}Q${(x0 + x1) / 2} ${(y0 + y1) / 2 + sag * 2} ${x1} ${y1}" fill="none" stroke="#7A5570" stroke-width="4"/>${s}`
}

/** Funfair at dusk. All colours are CSS variables, see `evening()`. */
export function backdrop(g: Game): string {
  const { x, y, w, h } = g.view, l = layoutFor(g.portrait), right = x + w, base = g.pos(610, 740)
  const stars = Array.from({ length: 46 }, (_, i) => `<circle cx="${(x + ((i * 0.7549) % 1) * w).toFixed(0)}" cy="${(y + ((i * 0.5698) % 1) * (base - y) * 0.75).toFixed(0)}" r="${2 + (i % 3)}" fill="#FFF3CF"/>`).join('')
  const moon = `<g transform="translate(${right - 62} ${y + 66})"><circle r="92" fill="#FFF0C0" opacity=".18"/><circle r="70" fill="#FFF0C0"/><circle cx="-34" cy="26" r="11" fill="#F1DDA0"/><circle cx="20" cy="44" r="8" fill="#F1DDA0"/></g>`
  const sun = [760, 600, 450].map((r, i) => `<circle cx="${l.hub.x}" cy="${l.hub.y}" r="${g.pos(r, r * 0.86)}" fill="${v('glow')}" opacity="${0.34 + i * 0.12}"/>`).join('')
  const far = g.pos(
    ferris(248, 372, 122, v('far')) + tent(780, 606, 240, 250, v('far'), v('mid')) + tent(-120, 606, 300, 300, v('far'), v('mid')) + tent(1130, 606, 300, 330, v('far'), v('mid')) + tent(420, 590, 130, 120, v('far'), v('mid')),
    ferris(118, 452, 118, v('far')) + tent(610, 700, 220, 260, v('far'), v('mid')),
  )
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${v('sky')}"/><g style="opacity:${v('stars')}">${stars}${moon}</g>${sun}` +
    hills(x, w, base - 70, 26, 3, 400, v('far')) + far + hills(x, w, base - 10, 14, 4, 700, v('mid')) + `<rect x="${x}" y="${base + 34}" width="${w}" height="${Math.max(0, y + h - base)}" fill="${v('ground')}"/>` +
    g.pos(lamps(x, y + 20, 360, y - 6, 46, 11) + lamps(640, y - 6, right, y + 20, 46, 11), lamps(x, y + 120, right, y + 120, 54, 15))
}

/** Booth and stage front that stand around the wheel in landscape. Drawn in front of the wheel. */
export function stageFront(g: Game): string {
  const { x, y, w, h } = g.view, bottom = y + h + 20
  if (!g.portrait) {
    const bulbs = Array.from({ length: 11 }, (_, i) => `<circle cx="${230 + i * 54}" cy="692" r="8" fill="${K.bulb}"/>`).join('')
    return cut.path(`M188 ${bottom}V690Q188 674 204 674H796Q812 674 812 690V${bottom}Z`, '#B5343F', { sh: 0 }) + `<path d="M188 ${bottom}V690Q188 674 204 674H796Q812 674 812 690V708H188Z" fill="#8E2739"/>${bulbs}`
  }
  const stripes: string[] = []
  for (let i = Math.floor(x / 70); i * 70 < x + w; i++) if (i % 2 === 0) stripes.push(`<rect x="${i * 70}" y="${COUNTER}" width="70" height="${bottom - COUNTER}" fill="#C4454F"/>`)
  let scallops = ''
  for (let i = Math.floor(x / 50); i * 50 < x + w; i++) scallops += `<circle cx="${i * 50 + 25}" cy="${COUNTER + 18}" r="25" fill="${i % 2 ? K.cream : K.red}"/>`
  return `<rect x="${x - 10}" y="${COUNTER}" width="${w + 20}" height="${bottom - COUNTER}" fill="#B5343F"/>${stripes.join('')}` + boards(x, w, bottom) +
    `<rect x="${x - 10}" y="${COUNTER + 18}" width="${w + 20}" height="32" fill="#2b2657" opacity=".16"/>${scallops}` + cut.rect(x - 10, COUNTER - 12, w + 20, 30, 8, K.wood, { sh: 4 }) + `<path d="M${x} ${COUNTER - 5}H${x + w}" stroke="${lighten(K.wood, 0.25)}" stroke-width="4"/>`
}

/** What a tall phone shows below the counter: a lit kick board, and the trodden ground with lost tickets. */
function boards(x: number, w: number, bottom: number): string {
  let s = `<rect x="${x - 10}" y="1006" width="${w + 20}" height="${bottom - 1006}" fill="#6B2A4A"/><rect x="${x - 10}" y="1006" width="${w + 20}" height="40" fill="#8E2739"/>`
  for (let i = Math.floor(x / 62); i * 62 < x + w; i++) s += `<circle cx="${i * 62 + 31}" cy="1026" r="8" fill="${K.bulb}"/>`
  for (const [i, c] of [K.bulb, K.umbrella, K.cream, K.bulb, K.umbrella].entries()) s += `<rect x="${60 + i * 138}" y="${1078 + ((i * 47) % 62)}" width="34" height="20" rx="4" fill="${c}" opacity=".75" transform="rotate(${i * 67 - 30} ${77 + i * 138} ${1088 + ((i * 47) % 62)})"/>`
  return s
}

/** Ticket booth: in landscape a narrow house on the left, in portrait a window in the counter. Şaziye is added between `back` and `front`. */
export function booth(g: Game): { back: string; front: string } {
  const room = '#4A2A55', frame = K.cream
  if (g.portrait) return {
    back: cut.rect(22, 772, 146, 190, 22, frame) + `<rect x="33" y="783" width="124" height="168" rx="14" fill="${room}"/>`,
    front: cut.rect(14, 944, 162, 24, 10, K.wood, { sh: 4 }) + `<path d="M24 950H150" stroke="${lighten(K.wood, 0.3)}" stroke-width="4" stroke-linecap="round"/>`,
  }
  const bottom = g.view.y + g.view.h + 20, stripes = [0, 1, 2].map(i => `<rect x="${22 + i * 56}" y="404" width="28" height="${bottom - 404}" fill="#C4454F"/>`).join('')
  let awning = ''
  for (let i = 0; i < 6; i++) awning += `<path d="M${i * 31 - 3} 240h31v24q0 15 -15.500 15t-15.500 -15Z" fill="${i % 2 ? K.cream : K.red}"/>`
  return {
    back: `<rect x="8" y="140" width="164" height="${bottom - 140}" rx="10" fill="#2b2657" opacity=".16" transform="translate(4 8)"/><rect x="8" y="250" width="164" height="${bottom - 250}" fill="#B5343F"/>${stripes}` +
      cut.path('M0 250V168Q0 138 30 138H150Q180 138 180 168V250Z', '#8E2739', { sh: 0 }) + `<path d="M12 236V172Q12 150 34 150H146Q168 150 168 172V236Z" fill="#A5303F"/>` +
      `<path d="M20 404V258H160V404Z" fill="${room}"/><path d="M20 404V258H160V404" fill="none" stroke="${frame}" stroke-width="10" stroke-linejoin="round"/>`,
    front: `<g transform="translate(0 4)" opacity=".16">${awning.replace(/fill="[^"]+"/g, 'fill="#2b2657"')}</g>${awning}` + cut.rect(-4, 396, 188, 24, 9, K.wood, { sh: 5 }) + `<path d="M8 402H150" stroke="${lighten(K.wood, 0.3)}" stroke-width="4" stroke-linecap="round"/>`,
  }
}
