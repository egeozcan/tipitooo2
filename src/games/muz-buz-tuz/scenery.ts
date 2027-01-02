import { C, cut, darken, lighten, mix, star, type Game, type Rect } from '../../kit'
import { dot, fill, line, oval, put } from './body'
import { GAP_DX, SIGN, type Lay } from './layout'
import { P } from './palette'

/** A small old theatre: painted cloth, boards, footlights, velvet and brass. */

const box = (x: number, y: number, w: number, h: number, c: string, more = '') => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${c}" ${more}/>`

/** The cloth at the back: rays behind the podium and the roofs of Galata, all in quiet teal. */
function cloth(l: Lay): string {
  const { x } = l.podium, y = l.back - 40, n = 24
  let rays = ''
  for (let i = 0; i < n; i += 2) {
    const a = (i / n) * 2 * Math.PI - 0.13, b = a + (2 * Math.PI) / n
    rays += `M${x} ${y}L${(x + Math.cos(a) * 1500).toFixed(0)} ${(y + Math.sin(a) * 1500).toFixed(0)}L${(x + Math.cos(b) * 1500).toFixed(0)} ${(y + Math.sin(b) * 1500).toFixed(0)}Z`
  }
  const house = (hx: number, w: number, h: number, c: string) => fill(`M${hx} ${l.back + 10}V${l.back - h}L${hx + w / 2} ${l.back - h - w * 0.36}L${hx + w} ${l.back - h}V${l.back + 10}Z`, c) + box(hx + w * 0.3, l.back - h + 12, w * 0.16, 17, P.cloth) + box(hx + w * 0.58, l.back - h + 12, w * 0.16, 17, P.cloth)
  const far = mix(P.cloth, P.clothDark, 0.5), roofs = (x0: number) => house(x0, 74, 62, far) + house(x0 + 70, 60, 88, P.clothDark) + house(x0 + 126, 80, 50, far)
  const tower = (tx: number) => box(tx - 26, l.back - 128, 52, 140, P.clothDark) + box(tx - 32, l.back - 138, 64, 15, far) + box(tx - 24, l.back - 166, 48, 30, P.clothDark) + [-13, 0, 13].map(d => box(tx + d - 3, l.back - 160, 6, 16, P.cloth)).join('') + fill(`M${tx - 31} ${l.back - 164}L${tx} ${l.back - 218}L${tx + 31} ${l.back - 164}Z`, far)
  const gulls = [[0.16, 0.4], [0.2, 0.46], [0.83, 0.52]].map(([fx, fy]) => line(`M${l.W * fx - 13} ${l.back * fy}q7 -9 13 0q6 -9 13 0`, P.clothDark, 4)).join('')
  return box(-800, -800, 2600, 800 + l.back + 20, P.cloth) + fill(rays, P.clothRay) + gulls + roofs(l.portrait ? -60 : 20) + tower(l.portrait ? 232 : 395) + roofs(l.portrait ? 430 : 690) + house(l.portrait ? 640 : 900, 90, 74, far) + house(l.portrait ? -130 : -64, 80, 96, far) + house(l.portrait ? 730 : 990, 80, 52, P.clothDark)
}
function boards(l: Lay): string {
  let gaps = ''
  for (let i = -14; i <= 14; i++) gaps += `M${(l.W / 2 + i * 72).toFixed(0)} ${l.back}L${(l.W / 2 + i * 128).toFixed(0)} ${l.front}`
  return box(-800, l.back, 2600, l.front - l.back, P.floor) + box(-800, l.back, 2600, 12, P.floorDark) + line(gaps, P.floorDark, 3.500, 'opacity=".55"') +
    oval(l.podium.x, l.front - 34, 330, 34, P.floorLight, 'opacity=".55"')
}
const shell = (x: number, y: number): string =>
  put(x, y, cut.path('M-27 6C-34 -20 -18 -36 0 -36C18 -36 34 -20 27 6Z', P.gold, { sh: 3 }) + line('M0 2V-26M-11 2L-15 -20M11 2L15 -20', P.goldDark, 4) + fill('M-27 6C-29 -2 -28 -8 -26 -14C-10 -4 10 -4 26 -14C28 -8 29 -2 27 6Z', P.goldLight))
/** Everything below the boards: brass edge, dark panelling, the shelf for the blocks, and heads of the audience on tall screens. */
function apron(l: Lay): string {
  const y = l.front, panels: string[] = [], step = 125
  for (let x = l.W / 2 - step * 7.5; x < l.W / 2 + step * 7; x += step) panels.push(`<rect x="${x + 9}" y="${y + 30}" width="${step - 18}" height="${l.shelf - y - 46}" rx="16" fill="${mix(P.fold, P.velvet, 0.34)}"/>`)
  const shells = l.portrait ? [-170, -70, 30, 104, 800, 900] : [-280, -190, -100, -10, 172, 250, 752, 830, 908, 986, 1090, 1180, 1270]
  const dark = mix(P.pit, P.velvet, 0.3), heads = [[-40, 1], [95, 0.86], [232, 1.06], [372, 0.9], [512, 1.02], [650, 0.9], [770, 1]].map(([x, s], i) =>
    put(x, l.shelf + 178, oval(0, 0, 62, 66, dark) + oval(0, 78, 96, 46, dark) + (i % 3 === 0 ? dot(-46, -52, 24, dark) + dot(46, -52, 24, dark) : i % 3 === 1 ? fill('M-30 -50L-44 -104L-4 -62ZM30 -50L44 -104L4 -62Z', dark) : oval(0, -66, 26, 22, dark)), `scale(${s})`)).join('')
  return box(-800, y, 2600, 1400, P.fold) + panels.join('') + shells.map(x => shell(x, y)).join('') +
    `<g>${box(-800, y + 6, 2600, 16, darken(P.gold, 0.3))}${box(-800, y, 2600, 15, P.gold)}${box(-800, y, 2600, 5, P.goldLight)}</g>` +
    box(-800, l.shelf + 20, 2600, 700, darken(P.pit, 0.15)) + box(-800, l.shelf - 12, 2600, 16, P.wood) + box(-800, l.shelf + 2, 2600, 22, P.woodDark) + box(-800, l.shelf + 24, 2600, 8, '#000', 'opacity=".18"') + (l.portrait ? heads : '')
}
/** Boxes for the finer guests, left and right of the stage. Only wide screens see them. */
function walls(l: Lay): string {
  const lodge = (x: number, who: string) => box(x - 74, 96, 148, 250, P.pit, 'rx="70"') + who + box(x - 74, 268, 148, 90, P.velvet) + line(`M${x - 46} 284v60M${x - 16} 284v60M${x + 16} 284v60M${x + 46} 284v60`, P.fold, 7) + cut.rect(x - 88, 252, 176, 22, 11, P.gold, { sh: 3 }) + cut.rect(x - 82, 352, 164, 16, 8, P.gold, { sh: 3 })
  const bird = (x: number) => oval(x - 26, 216, 30, 34, '#6B4A92') + oval(x + 32, 222, 26, 30, '#57397C') + dot(x - 34, 208, 4, P.light) + dot(x - 18, 208, 4, P.light) + dot(x + 26, 216, 4, P.light) + dot(x + 40, 216, 4, P.light) + fill(`M${x - 50} 190L${x - 44} 166L${x - 30} 184ZM${x - 20} 184L${x - 8} 166L${x - 2} 190Z`, '#6B4A92')
  const column = (x: number) => cut.rect(x - 20, -400, 40, l.front + 390, 6, P.gold) + box(x - 9, -400, 7, l.front + 380, P.goldLight) + box(x + 9, -400, 11, l.front + 390, P.goldDark) + cut.rect(x - 29, l.front - 34, 58, 34, 8, P.gold, { sh: 3 })
  const [a, b] = l.portrait ? [-40, 740] : [-34, 1034]
  return box(-800, -800, a + 800, l.front + 800, '#7B2D4E') + box(b, -800, 800, l.front + 800, '#7B2D4E') + lodge(a - 122, bird(a - 122)) + lodge(b + 122, bird(b + 122)) + column(a) + column(b)
}
/** Side curtains, held back with a tassel. */
function drapes(l: Lay): string {
  const w = l.portrait ? 46 : 58, one = (s: number, x: number) => put(x, 0, cut.path(`M-60 -400H${w + 34}C${w + 30} ${l.back * 0.4} ${w - 4} ${l.back * 0.62} ${w - 32} ${l.back * 0.72}C${w - 20} ${l.back * 0.9} ${w - 14} ${l.front - 40} ${w - 8} ${l.front - 8}H-60Z`, P.velvet) +
    fill(`M${w - 4} -400H${w + 34}C${w + 30} ${l.back * 0.4} ${w - 4} ${l.back * 0.62} ${w - 32} ${l.back * 0.72}C${w - 12} ${l.back * 0.5} ${w - 2} ${l.back * 0.3} ${w - 4} -400ZM-12 -400H12C14 ${l.back * 0.4} 6 ${l.back * 0.6} -4 ${l.back * 0.72}C-14 ${l.back * 0.5} -12 0 -12 -400Z`, P.fold) +
    line(`M14 ${l.back * 0.76}C12 ${l.front - 110} 18 ${l.front - 60} 18 ${l.front - 16}`, P.fold, 8) + cut.path(`M-60 ${l.back * 0.7}Q0 ${l.back * 0.75} ${w - 24} ${l.back * 0.69}L${w - 26} ${l.back * 0.75}Q0 ${l.back * 0.81} -60 ${l.back * 0.76}Z`, P.gold, { sh: 3 }), `scale(${s} 1)`)
  return one(1, 0) + one(-1, l.W)
}
/** The pelmet: swags of velvet with a fringe. It hangs lower on tall screens. */
function pelmet(l: Lay, v: Rect): string {
  const low = l.portrait ? Math.min(38, v.y + 190) : 30, w = l.portrait ? 175 : 200, x0 = l.W / 2 - w * 5
  let shade = '', back = '', front = ''
  for (let i = 0; i < 10; i++) {
    const x = x0 + i * w, swag = `M${x} ${low - 34}Q${x + w / 2} ${low + 52} ${x + w} ${low - 34}`
    shade += `${swag}V-900H${x}Z`
    back += line(`M${x + 4} ${low - 24}Q${x + w / 2} ${low + 62} ${x + w - 4} ${low - 24}`, P.goldDark, 15) + line(swag, P.gold, 11)
    front += fill(`${swag}V-900H${x}Z`, i % 2 ? P.velvet : lighten(P.velvet, 0.05)) + line(`M${x + w * 0.24} ${low - 60}Q${x + w / 2} ${low - 4} ${x + w * 0.76} ${low - 60}`, P.fold, 7, 'opacity=".6"') + cut.path(`M${x - 11} ${low - 50}Q${x} ${low - 62} ${x + 11} ${low - 50}L${x + 8} ${low + 2}Q${x} ${low + 10} ${x - 8} ${low + 2}Z`, P.gold, { sh: 3 })
  }
  return fill(shade, C.ink, 'opacity=".16" transform="translate(4 34)"') + back + front
}
/** Upright there is no room beside Zühtü: the side stage is a small balcony above him. */
const balcony = ({ x, y, w }: { x: number; y: number; w: number }): string =>
  cut.path(`M${x - w / 2 + 6} ${y}H${x + w / 2 - 6}L${x + w / 2 - 22} ${y + 40}Q${x} ${y + 54} ${x - w / 2 + 22} ${y + 40}Z`, C.tomato, { sh: 8 }) + [-48, 0, 48].map(d => fill(star(8), P.goldLight, `transform="translate(${x + d} ${y + 24})"`)).join('') + cut.rect(x - w / 2 - 6, y - 7, w + 12, 16, 8, P.gold, { sh: 3 })

export const scenery = (g: Game, l: Lay): string => cloth(l) + boards(l) + walls(l) + drapes(l) + (l.portrait ? balcony(l.side) : '') + apron(l) + pelmet(l, g.view)

// ------------------------------------------------------------------ furniture

/** Round podium with a brass rim. Its top is y = 0, its foot 50 below. */
export const podiumArt = (): string =>
  cut.path('M-130 4V38C-130 62 130 62 130 38V4Z', C.tomato) + fill('M52 20V54C96 51 130 46 130 38V4Z', darken(C.tomato, 0.2)) + [-96, -58, -14, 32, 74, 108].map(x => fill(star(8), P.goldLight, `transform="translate(${x} ${36 + 9 * (1 - (x / 130) ** 2)})"`)).join('') +
  cut.ellipse(0, 4, 134, 19, P.gold, { sh: 3 }) + oval(0, 1, 122, 14, P.goldLight) + oval(0, 2, 110, 11, '#8E3A54')

export const bulbSpots = (): { x: number; y: number }[] => {
  const w = SIGN.w / 2 - 14, h = SIGN.h / 2 - 13, out: { x: number; y: number }[] = [], nx = 12, ny = 4
  for (let i = 0; i < nx; i++) out.push({ x: -w + (2 * w * i) / nx, y: -h })
  for (let i = 0; i < ny; i++) out.push({ x: w, y: -h + (2 * h * i) / ny })
  for (let i = 0; i < nx; i++) out.push({ x: w - (2 * w * i) / nx, y: h })
  for (let i = 0; i < ny; i++) out.push({ x: -w, y: h - (2 * h * i) / ny })
  return out
}
/** The board: a hole for one letter on the left, a window for the reel on the right. */
export const signArt = (): string => {
  const { w, h } = SIGN
  return cut.rect(-w / 2 - 6, -h / 2 - 6, w + 12, h + 12, 32, P.goldDark, { sh: 8 }) + `<rect x="${-w / 2 - 6}" y="${-h / 2 - 9}" width="${w + 12}" height="${h + 10}" rx="32" fill="${P.gold}"/><rect x="${-w / 2 + 3}" y="${-h / 2}" width="${w - 6}" height="${h - 6}" rx="25" fill="${P.velvet}"/>` +
    `<rect x="${GAP_DX - 54}" y="-54" width="108" height="106" rx="20" fill="${P.pit}"/><rect class="socket" x="${GAP_DX - 46}" y="-46" width="92" height="90" rx="15" fill="none" stroke="${P.light}" stroke-width="6" stroke-dasharray="15 13" stroke-linecap="round"/>` +
    bulbSpots().map(p => `<g transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})"><circle class="bulb" r="8.500" fill="${P.gold}"/><circle cx="-2.500" cy="-3" r="2.500" fill="#fff" opacity=".8"/></g>`).join('')
}
/** Paper window the reel turns behind, 232 × 104 around 0,0. */
export const REEL = { w: 232, h: 104 }
export const reelWindow = (): string => cut.rect(-REEL.w / 2 - 6, -REEL.h / 2 - 6, REEL.w + 12, REEL.h + 12, 20, P.goldDark, { sh: 0 }) + `<rect x="${-REEL.w / 2}" y="${-REEL.h / 2}" width="${REEL.w}" height="${REEL.h}" rx="15" fill="${P.paper}"/>`
export const reelShade = (): string => { const { w, h } = REEL; return `<path d="M${-w / 2} ${-h / 2 + 16}a15 15 0 0 1 15 -15H${w / 2 - 15}a15 15 0 0 1 15 15v2Q0 ${-h / 2 + 10} ${-w / 2} ${-h / 2 + 18}ZM${-w / 2} ${h / 2 - 16}a15 15 0 0 0 15 15H${w / 2 - 15}a15 15 0 0 0 15 -15v-4Q0 ${h / 2 - 8} ${-w / 2} ${h / 2 - 20}Z" fill="${P.woodDark}" opacity=".26"/>` }
