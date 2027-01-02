import { cut, type Game, type Pt } from '../../kit'
import { type Layout, layoutOf } from './layout'
import { P } from './palette'

const ID = 'yuvarlan-lokma'
const dot = (x: number, y: number, r: number, fill: string, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`
const rect = (x: number, y: number, w: number, h: number, fill: string, r = 0, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`
const line = (d: string, color: string, w: number, more = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
/** From the left edge to the right edge of everything visible. */
const WIDE = { x: -700, w: 2400 }

export const defs = (): string => `
  <linearGradient id="${ID}-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#231f57"/><stop offset=".7" stop-color="#4a3f93"/><stop offset="1" stop-color="#8a5fa8"/></linearGradient>
  <linearGradient id="${ID}-hall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#221c52"/><stop offset=".62" stop-color="#4b3a8c"/><stop offset="1" stop-color="#a5669c"/></linearGradient>
  <pattern id="${ID}-tiles" width="80" height="80" patternUnits="userSpaceOnUse"><rect width="80" height="80" fill="${P.tile}"/><path d="M0 0H80M0 40H80M0 80H80M20 0V40M60 40V80" stroke="#f3bac4" stroke-width="5"/><circle cx="60" cy="20" r="6" fill="#f6c9cf"/><circle cx="20" cy="60" r="6" fill="#f6c9cf"/></pattern>`

/** The night behind the shop window: a big moon right behind the cake stand, roofs and a few lit windows. */
function nightWindow(l: Layout, cx: number, half: number, top: number): string {
  const y = l.sill, shoulder = top + half * 0.62, arch = (h: number, t: number) => `M${cx - h} ${y}V${shoulder}C${cx - h} ${t + (shoulder - t) * 0.35} ${cx - h * 0.55} ${t} ${cx} ${t}C${cx + h * 0.55} ${t} ${cx + h} ${t + (shoulder - t) * 0.35} ${cx + h} ${shoulder}V${y}Z`
  const clip = `${ID}-pane`
  const roofs = range(7).map(i => {
    const w = half * 0.36, x = cx - half + i * w * 0.86 - 10, h = [70, 104, 62, 46, 58, 110, 74][i], fill = i % 2 ? '#3b347f' : '#332d70'
    return `<path d="M${x} ${y}V${y - h}L${x + w / 2} ${y - h - 30}L${x + w} ${y - h}V${y}Z" fill="${fill}"/>` + [0.3, 0.66].map((t, j) => (i * 3 + j) % 4 ? rect(x + w * t - 7, y - h + 16, 14, 18, j ? '#ffd772' : '#5d54a6', 4) : '').join('')
  }).join('')
  const stars = range(16).map(i => { const a = i * 2.4, r = half * (0.45 + ((i * 29) % 50) / 100); return dot(+(cx + Math.cos(a) * r).toFixed(0), +(top + half * 0.34 + Math.sin(a) * half * 0.3).toFixed(0), i % 3 ? 2.6 : 4.2, '#fff3c9', `opacity="${i % 2 ? 0.9 : 0.55}"`) }).join('')
  return cut.path(arch(half + 24, top - 24), P.cream, { sh: 8 }) + `<clipPath id="${clip}"><path d="${arch(half, top)}"/></clipPath><path d="${arch(half, top)}" fill="url(#${ID}-sky)"/>
    <g clip-path="url(#${clip})">${stars}${dot(cx, l.stand.y - 300 * l.stand.scale, 150 * l.stand.scale * 2, '#5a4fa6', 'opacity=".55"')}${dot(cx, l.stand.y - 300 * l.stand.scale, 122 * l.stand.scale * 2, '#ffe9b0')}${dot(cx - 62 * l.stand.scale * 2, l.stand.y - 350 * l.stand.scale, 17 * l.stand.scale * 2, '#f6d98e')}${dot(cx + 74 * l.stand.scale * 2, l.stand.y - 262 * l.stand.scale, 12 * l.stand.scale * 2, '#f6d98e')}${roofs}</g>
    ${line(`M${cx - half * 0.55} ${top + 26}V${y}M${cx + half * 0.55} ${top + 26}V${y}`, P.cream, 9, 'opacity=".9"')}`
}
/** Something that stands at x/y and hops when it is touched. */
const stood = (x: number, y: number, art: string): string => `<g class="hop" data-at="${x} ${y}"><g transform="translate(${x} ${y})">${art}</g></g>`
/** The jar, cake or pastry under the finger hops, each with its own note. False if there is none. */
export function hopNear(g: Game, p: Pt): boolean {
  let best: { el: SVGElement; d: number; i: number } | undefined
  g.root.querySelectorAll<SVGElement>('.hop').forEach((el, i) => {
    const [x, y] = el.dataset.at!.split(' ').map(Number), d = Math.hypot(p.x - x, p.y - y + 36)
    if (d < 62 && d < (best?.d ?? Infinity)) best = { el, d, i }
  })
  if (!best) return false
  const { el, i } = best, t = { v: 0 }
  g.note('marimba', [60, 64, 67, 72, 69, 62, 76][i % 7], { vol: 0.7 }); g.sfx('boing', { pitch: 1.5, vol: 0.3 })
  void g.tween(t, { v: 1 }, { d: 0.5, ease: 'linear', onUpdate: () => el.setAttribute('transform', `translate(0 ${(-Math.abs(Math.sin(t.v * 2 * Math.PI)) * (t.v < 0.5 ? 17 : 6)).toFixed(1)})`) }).then(() => el.removeAttribute('transform'))
  return true
}
/** A glass jar, a layer cake or a bell jar: quiet company on the wall shelves, all in the colours of the wall. */
function shelfThing(kind: number, x: number, y: number): string {
  const a = P.wall2, b = '#e79fac', c = '#fbdde0', s = { sh: 3 }
  if (kind === 0) return stood(x, y, `${cut.rect(-34, -84, 68, 84, 16, c, s)}${[[-16, -14], [6, -16], [20, -32], [-8, -36], [-20, -52], [10, -52]].map(([u, v], i) => dot(u, v, 11, i % 2 ? a : b)).join('')}${cut.rect(-38, -98, 76, 18, 8, b, s)}`)
  if (kind === 1) return stood(x, y, `${cut.rect(-8, -24, 16, 24, 4, b, s)}${cut.ellipse(0, -24, 56, 9, c, s)}${cut.rect(-42, -74, 84, 48, 10, a, s)}${rect(-42, -56, 84, 9, c)}<path d="M-42 -66Q-42 -76 -32 -76H32Q42 -76 42 -66V-60Q34 -48 26 -60Q18 -46 8 -60Q0 -48 -8 -60Q-18 -46 -26 -60Q-34 -48 -42 -60Z" fill="${c}"/>${dot(0, -84, 10, b)}`)
  return stood(x, y, `${cut.ellipse(0, -6, 54, 9, b, s)}<path d="M-42 -8V-46A42 42 0 0 1 42 -46V-8Z" fill="${c}" opacity=".85"/>${[-20, 18].map(u => cut.path(`M${u - 20} -10C${u - 24} -34 ${u + 24} -34 ${u + 20} -10Z`, a, s)).join('')}${cut.path('M-18 -28C-22 -52 22 -52 18 -28Z', b, s)}${dot(0, -92, 7, b)}`)
}
const lamp = (x: number, y: number, len: number): string => `<g transform="translate(${x} ${y})">${line(`M0 -${len}V0`, P.wood, 5)}<path d="M-150 250L-46 22H46L150 250Z" fill="#fff4cf" opacity=".13"/>${cut.path('M-54 26C-54 -12 -28 -26 0 -26C28 -26 54 -12 54 26Z', P.cherry, { sh: 4 })}<path d="M-40 14C-38 -4 -24 -14 -8 -16" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".35"/>${dot(0, 28, 15, '#ffeaa8')}</g>`

/** The pâtisserie at night, without anything that can be touched. */
export function shop(g: Game): string {
  const l = layoutOf(g), { view } = g, cx = g.W / 2, { back, front } = l.counter, land = !g.portrait
  const wall = rect(WIDE.x, -700, WIDE.w, 2600, P.wall) + range(31).map(i => rect(cx - 1216 + i * 80, -700, 38, 2600, '#f8d2d7')).join('')
  const half = land ? 292 : 284, top = land ? 22 : 44
  const sides = land
    ? [-1, 1].map(s => range(4).map(i => { const x = cx + s * (392 + i * 118); return shelfThing((i + (s > 0 ? 1 : 0)) % 3, x, 274) }).join('') + cut.rect(s < 0 ? -700 : cx + 332, 274, 868, 16, 8, '#e59aa8', { sh: 5 })).join('')
    : ''
  const tiles = rect(WIDE.x, land ? 452 : 590, WIDE.w, 400, `url(#${ID}-tiles)`) + cut.rect(WIDE.x, land ? 440 : 576, WIDE.w, 16, 0, '#fbdde0', { sh: 4 })
  const awningY = view.y - 8, step = 86, n = Math.ceil(view.w / step / 2) + 2
  const awning = range(n * 2 + 1).map(i => { const x = cx + (i - n - 0.5) * step, h = land ? 42 : 62; return cut.path(`M${x} ${awningY}H${x + step}V${awningY + h}A${step / 2} ${step * 0.36} 0 0 1 ${x} ${awningY + h}Z`, i % 2 ? P.mint : P.cream, { sh: 4 }) }).join('')
  const sill = cut.rect(cx - half - 46, l.sill, half * 2 + 92, 20, 8, P.wood, { sh: 7 }) + rect(cx - half - 40, l.sill + 3, half * 2 + 80, 5, '#9a6650', 2.5)
  const lamps = land ? lamp(-96, 96, 400) + lamp(1096, 96, 400) : ''
  return wall + sides + nightWindow(l, cx, half, top) + tiles + sill + lamps + awning + counterFront(g, back, front)
}
/** What lies in the display case under the counter: a macaron, a cupcake, a ring, a roll. Dimmed, because nobody can have it. */
function treat(kind: number, x: number, y: number): string {
  const a = '#e3ab98', b = '#f0cdb6', c = '#c98474', s = { sh: 3 }, at = (art: string) => stood(x, y, art)
  if (kind === 0) return at(cut.path('M-28 -26C-28 -46 28 -46 28 -26Z', a, s) + rect(-30, -26, 60, 10, b, 5) + cut.path('M-28 -16H28C28 2 -28 2 -28 -16Z', a, s))
  if (kind === 1) return at(cut.path('M-20 0L-27 -28H27L20 0Z', c, s) + line('M-10 -4L-13 -24M10 -4L13 -24M0 -4V-24', a, 4) + cut.path('M-31 -28C-36 -44 -18 -48 -14 -52C-10 -66 10 -66 14 -52C18 -48 36 -44 31 -28Z', b, s) + dot(0, -66, 8, P.cherry2, 'opacity=".8"'))
  if (kind === 2) return at(cut.circle(0, -28, 28, a, s) + dot(0, -28, 23, b) + dot(0, -28, 9, '#7d4c3f') + [[-14, -36], [4, -45], [15, -30], [8, -13], [-12, -17]].map(([u, v]) => dot(u, v, 3.4, c)).join(''))
  return at(cut.circle(0, -27, 27, c, s) + line('M0 -26C-8 -34 12 -40 13 -25C14 -10 -16 -8 -17 -27C-17 -46 20 -48 24 -28', b, 7))
}
/** Marble slab with flour on it, and below it the glass front of the display case. */
function counterFront(g: Game, back: number, front: number): string {
  const cx = g.W / 2, panelW = 218, low = front + 46
  const panels = range(13).map(i => {
    const x = cx + (i - 6) * (panelW + 22) - panelW / 2
    return cut.rect(x, low, panelW, 268, 24, P.choco2, { sh: 0 }) + rect(x + 13, low + 13, panelW - 26, 242, '#6c4032', 16) +
      [0, 1].map(row => range(3).map(j => treat((i * 2 + j + row * 3) % 4, x + 48 + j * 61, low + 112 + row * 116)).join('') + rect(x + 13, low + 112 + row * 116, panelW - 26, 9, '#946050')).join('') +
      `<path d="M${x + 30} ${low + 13}H${x + 92}L${x + 29} ${low + 190}H${x + 13}V${low + 62}Z" fill="#fff" opacity=".09"/>`
  }).join('')
  const lace = range(42).map(i => `<path d="M${cx - 1176 + i * 56} ${front + 12}h56a28 24 0 0 1 -56 0Z" fill="${i % 2 ? P.cream : '#fbe3dc'}"/>`).join('')
  const flour = [[-460, 0.5, 120], [-250, 0.2, 90], [-60, 0.62, 150], [190, 0.26, 110], [380, 0.6, 130], [-640, 0.5, 110], [640, 0.4, 130]].map(([x, t, w]) => `<ellipse cx="${cx + x}" cy="${back + (front - back) * t}" rx="${w}" ry="${w * 0.15}" fill="${P.flour}"/>`).join('')
  const specks = range(34).map(i => dot(cx - 700 + ((i * 211) % 1400), back + 14 + ((i * 47) % (front - back - 26)), 2 + (i % 3), '#fff')).join('')
  return rect(WIDE.x, front, WIDE.w, 1200, P.chocolate) + panels + lace + cut.rect(WIDE.x, back, WIDE.w, front - back + 14, 0, P.marble2, { sh: 9 }) + rect(WIDE.x, back + 6, WIDE.w, front - back - 8, P.marble) +
    line(`M${cx - 520} ${front - 20}Q${cx - 430} ${front - 50} ${cx - 340} ${front - 18}M${cx + 250} ${back + 26}Q${cx + 330} ${back + 44} ${cx + 420} ${back + 20}M${cx - 820} ${back + 40}Q${cx - 760} ${back + 20} ${cx - 660} ${back + 34}M${cx + 620} ${front - 30}Q${cx + 700} ${front - 48} ${cx + 800} ${front - 24}`, P.marble2, 5) + flour + specks
}

/** The wedding: the same night, seen from the plate. Lanterns, bunting and a moon that fills half the sky. */
export function hall(g: Game, golden: boolean): string {
  const { view: v } = g, cx = g.W / 2, land = !g.portrait, y0 = v.y, moonY = land ? 250 : 400
  const stars = range(46).map(i => dot(+(cx - 900 + ((i * 397) % 1800)).toFixed(0), y0 + 40 + ((i * 173) % (land ? 470 : 760)), i % 4 ? 3 : 5, golden ? P.gold2 : '#fff3c9', `opacity="${i % 2 ? 0.85 : 0.5}"`)).join('')
  const roofs = range(15).map(i => {
    const w = 150, x = cx - 1060 + i * 142, base = land ? 640 : 900, h = [90, 150, 70, 120, 84][i % 5], fill = i % 2 ? '#3c337e' : '#443a8a'
    return `<path d="M${x} 1900V${base - h}L${x + w / 2} ${base - h - 44}L${x + w} ${base - h}V1900Z" fill="${fill}"/>` + range(3).map(j => rect(x + 30 + (j % 2) * 56, base - h + 26 + Math.floor(j / 2) * 46, 24, 30, (i + j) % 3 ? '#5b50a8' : '#ffd772', 6)).join('')
  }).join('')
  const string = (y: number, sag: number, from: number) => {
    const xs = range(25).map(i => cx - 1008 + i * 84), yy = (x: number) => y + Math.cos(((x - cx) / 336) * Math.PI) * -sag + sag
    return line(`M${xs.map(x => `${x} ${yy(x).toFixed(1)}`).join('L')}`, '#1d1947', 4) + xs.map((x, i) => `<g transform="translate(${x} ${yy(x).toFixed(1)})">${dot(0, 20, 26, '#ffe9a8', 'opacity=".18"')}${cut.circle(0, 16, 12, [P.gold2, '#ff9fb9', '#a6e3c8', '#fff3c9'][(i + from) % 4], { sh: 2 })}</g>`).join('')
  }
  return rect(WIDE.x, -700, WIDE.w, 2600, `url(#${ID}-hall)`) + dot(cx, moonY, land ? 310 : 360, '#fff3c9', 'opacity=".09"') + dot(cx, moonY, land ? 258 : 306, '#fff3c9', 'opacity=".12"') + dot(cx, moonY, land ? 212 : 258, golden ? P.gold2 : '#ffe9b0') +
    dot(cx - 92, moonY - 84, 30, '#f8da92') + dot(cx + 108, moonY + 42, 22, '#f8da92') + dot(cx + 62, moonY - 122, 15, '#f8da92') + stars + roofs + string(y0 + 64, 44, 0) + string(y0 + (land ? 16 : 30), 30, 2) +
    range(9).map(i => `<ellipse cx="${cx - 880 + i * 220}" cy="${land ? 712 : 1010}" rx="190" ry="${land ? 64 : 90}" fill="${golden ? '#ffe7a6' : '#fdf3f7'}"/>`).join('') + rect(WIDE.x, land ? 716 : 1016, WIDE.w, 900, golden ? '#ffe7a6' : '#fdf3f7') + (land ? '' : party(cx, golden))
}
/** Candles and macarons in the sugar, where a tall screen has room for them. */
function party(cx: number, golden: boolean): string {
  const shade = golden ? '#f5d27c' : '#eadcec', colors = ['#ff9fb9', '#a6e3c8', '#c3b2ec', P.gold2]
  const candle = (x: number, y: number, h: number, c: string) => `<g transform="translate(${x} ${y})"><ellipse rx="34" ry="9" fill="${shade}"/>${dot(0, -h - 26, 46, '#ffe08a', 'opacity=".28"')}${cut.rect(-13, -h, 26, h, 8, c, { sh: 3 })}${line(`M-8 -${h - 18}L8 -${h - 8}M-8 -${h - 42}L8 -${h - 32}`, '#fff', 5, 'opacity=".7"')}<path d="M0 -${h + 46}C14 -${h + 26} 12 -${h + 6} 0 -${h + 6}S-14 -${h + 26} 0 -${h + 46}Z" fill="#ffb02e"/><path d="M0 -${h + 28}C6 -${h + 18} 6 -${h + 9} 0 -${h + 9}S-6 -${h + 18} 0 -${h + 28}Z" fill="#fff3c9"/></g>`
  const macaron = (x: number, y: number, c: string, turn: number) => `<g transform="translate(${x} ${y})"><ellipse cy="2" rx="46" ry="10" fill="${shade}"/><g transform="rotate(${turn})">${cut.path('M-36 -32C-36 -60 36 -60 36 -32Z', c, { sh: 3 })}${rect(-39, -34, 78, 13, '#fffaf0', 6)}${cut.path('M-36 -21H36C36 4 -36 4 -36 -21Z', c, { sh: 3 })}${line('M-20 -44Q-8 -51 6 -50', '#fff', 5, 'opacity=".7"')}</g></g>`
  return candle(cx - 262, 1012, 78, colors[0]) + candle(cx + 268, 1020, 92, colors[1]) + candle(cx - 196, 1046, 52, colors[3]) +
    macaron(cx + 184, 1058, colors[2], -7) + macaron(cx - 292, 1104, colors[1], 8) + macaron(cx - 46, 1100, colors[0], 4) + candle(cx + 92, 1126, 60, colors[2]) + macaron(cx + 262, 1130, colors[3], 10)
}
