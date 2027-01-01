import { C, cut, darken, lighten, mix, type Game } from '../../kit'
import { layout } from './layout'
import { P } from './palette'

const TILE = 78
/** Glazed tiles: one rect for the joints, one path for all tiles and a few odd ones. */
function tiles(x: number, y: number, w: number, h: number): string {
  const x0 = Math.floor(x / TILE) * TILE, y0 = Math.floor(y / TILE) * TILE, odd: Record<string, string> = { dark: '', light: '' }
  let all = ''
  for (let ty = y0; ty < y + h; ty += TILE) for (let tx = x0; tx < x + w; tx += TILE) {
    const d = `M${tx + 3} ${ty + 3}h${TILE - 6}v${TILE - 6}h${6 - TILE}z`, k = Math.abs(Math.round(tx / TILE) * 7 + Math.round(ty / TILE) * 13) % 11
    if (k === 2) odd.dark += d; else if (k === 7) odd.light += d; else all += d
  }
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${darken(P.tile, 0.16)}"/><path d="${all}" fill="${P.tile}"/><path d="${odd.dark}" fill="${P.tileDark}"/><path d="${odd.light}" fill="${P.tileLight}"/>`
}
/** A floor of big diamonds. */
function floor(x: number, y: number, w: number, h: number): string {
  let d = ''
  const s = 130, x0 = Math.floor(x / s) * s
  for (let r = 0; r * 44 < h; r++) for (let tx = x0 + (r % 2) * (s / 2); tx < x + w + s; tx += s) d += `M${tx} ${y + r * 44 - 8}l${s / 2} 44l${-s / 2} 44l${-s / 2} -44z`
  return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${P.floor}"/><path d="${d}" fill="${P.floorDark}" opacity=".55"/></svg>
    <rect x="${x}" y="${y - 20}" width="${w}" height="24" fill="${P.cream}"/><rect x="${x}" y="${y + 4}" width="${w}" height="9" fill="${C.ink}" opacity=".13"/>`
}
const mirror = (r: number) => {
  let bulbs = ''
  for (let i = 0; i < 14; i++) {
    const a = ((i + 0.5) / 14) * Math.PI * 2, x = Math.cos(a) * (r + 13), y = Math.sin(a) * (r + 13)
    bulbs += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="8" fill="#FFE9A6"/>`
  }
  return cut.circle(0, 0, r + 26, '#E9D3AC', { sh: 10 }) + `<circle r="${r}" fill="${P.mirror}"/>
    <path d="M${-r * 0.62} ${-r * 0.5}L${-r * 0.1} ${-r * 0.92}M${-r * 0.8} ${-r * 0.1}L${r * 0.3} ${-r * 0.93}" stroke="${P.mirrorShine}" stroke-width="${r * 0.16}" stroke-linecap="round"/>${bulbs}`
}
/** Barber's pole, for whoever has a wide screen. */
const pole = () => {
  let s = ''
  for (let y = -130; y < 130; y += 60) s += `<path d="M-26 ${y + 40}L26 ${y}v26L-26 ${y + 66}z" fill="${C.tomato}"/><path d="M-26 ${y + 70}L26 ${y + 30}v10L-26 ${y + 80}z" fill="${C.ocean}"/>`
  return cut.rect(-26, -120, 52, 240, 6, P.cream) + `<svg x="-26" y="-120" width="52" height="240" viewBox="-26 -120 52 240">${s}</svg>` + cut.rect(-34, -146, 68, 34, 16, P.chrome) + cut.rect(-34, 112, 68, 34, 16, P.chrome)
}
/** The street door: that is where the customers come from. */
const door = (h: number) => `${cut.rect(-118, -h, 236, h + 10, 16, P.woodDark)}<rect x="-98" y="${20 - h}" width="196" height="${h - 20}" rx="8" fill="#CBEBF5"/>
  <path d="M-98 -70Q-40 -130 10 -96T98 -110V0H-98Z" fill="#A5D9B9"/><rect x="-98" y="-30" width="196" height="40" fill="#D9CDB6"/>
  ${[-84, -56, -28, 0, 28, 56, 84].map((x, i) => `<path d="M${x} ${24 - h}V${-h * 0.34 - (i % 2) * 26}" stroke="${[C.marigold, C.coral, P.cream][i % 3]}" stroke-width="9" stroke-linecap="round" stroke-dasharray="1 15"/>`).join('')}`
const towels = () => `${cut.rect(-96, -6, 192, 14, 7, P.chrome)}${[[-62, C.coral], [0, P.cream], [62, C.marigold]].map(([x, c], i) => cut.path(`M${+x - 27} 0h54v${126 + (i % 2) * 24}q-27 12 -54 0z`, c as string) + `<rect x="${+x - 27}" y="${92 + (i % 2) * 24}" width="54" height="12" fill="${darken(c as string, 0.14)}"/>`).join('')}`

const board = (w: number) => `${cut.path(`M${-w / 2 + 20} 12v22q0 10 12 4l22 -26zM${w / 2 - 20} 12v22q0 10 -12 4l-22 -26z`, P.woodDark, { sh: 3 })}${cut.rect(-w / 2, 0, w, 17, 7, P.wood, { sh: 7 })}<rect x="${-w / 2 + 6}" y="3" width="${w - 12}" height="5" rx="2.5" fill="${P.woodLight}"/>`

const plank = (w: number) => `${cut.rect(-w / 2, 0, w, 17, 7, P.wood, { sh: 7 })}<rect x="${-w / 2 + 6}" y="3" width="${w - 12}" height="5" rx="2.5" fill="${P.woodLight}"/>`
/** The stand with three shelves that waits for found things. */
const rack = (x: number, y0: number, y1: number) => `<rect x="${x - 66}" y="${y0 + 44}" width="132" height="${y1 - y0 - 66}" fill="${P.tileDark}"/>${[-72, 72].map(dx => `${cut.rect(x + dx - 7, y0, 14, y1 - y0, 7, P.woodDark, { sh: 5 })}${cut.circle(x + dx, y0 - 2, 11, P.gold, { sh: 3 })}`).join('')}`

export function scenery(g: Game): string {
  const { x, y, w, h } = g.view, l = layout(g), right = x + w, bottom = y + h
  const at = (px: number, py: number, art: string) => `<g transform="translate(${px} ${py})">${art}</g>`
  const head = { x: l.beard.x, y: l.beard.y - 92 * l.beard.s }
  if (g.portrait) {
    const top = 800
    return `${tiles(x, y, w, top - y)}${at(head.x, head.y, mirror(148))}${lamp(g, 120)}${floor(x, top, w, bottom - top)}
      ${at(l.cologne.x, l.cologne.y + 52, board(140))}
      ${cut.rect(292, 964, right - 292 + 40, bottom - 964 + 40, 14, P.woodDark, { sh: 8 })}${cut.rect(280, 952, right - 280 + 40, 30, 12, P.wood)}<rect x="290" y="957" width="${right - 280}" height="7" rx="3" fill="${P.woodLight}"/>
      ${[0, 1].map(i => `<rect x="${330 + i * 180}" y="1004" width="150" height="${Math.max(40, bottom - 1030)}" rx="12" fill="${mix(P.woodDark, C.ink, 0.12)}"/><circle cx="${405 + i * 180}" cy="1026" r="9" fill="${P.gold}"/>`).join('')}`
  }
  const top = 616
  return `${tiles(x, y, w, top - y)}${at(head.x, head.y, mirror(138))}${floor(x, top, w, bottom - top)}
    ${x < -150 ? at(Math.max(x + 90, -170), top + 6, door(470)) : ''}
    ${right > 1120 ? at(1130, 190, towels()) : ''}${right > 1060 ? at(1054 + Math.max(0, (right - 1180) / 2), 470, pole()) : ''}
    ${at(l.cologne.x, l.cologne.y + 52, board(128))}${rack(l.shelf[0].x, l.shelf[0].y + 26, 702)}${l.shelf.map(p => at(p.x, p.y + 62, plank(164))).join('')}`
}
/** Tall screens show more wall above: two paper lamps hang there. */
function lamp(g: Game, x: number): string {
  if (g.view.y > -60) return ''
  const y = Math.max(-40, g.view.y + 150)
  return [x + 60, 640 - x].map((lx, i) => `<path d="M${lx} ${g.view.y}V${y - 40}" stroke="${darken(P.tile, 0.4)}" stroke-width="6"/><g transform="translate(${lx} ${y})">${cut.path('M-58 20C-54 -30 -26 -44 0 -44S54 -30 58 20Z', i ? C.coral : C.marigold)}<path d="M-34 6C-32 -18 -20 -28 -8 -32" stroke="${lighten(i ? C.coral : C.marigold, 0.3)}" stroke-width="9" fill="none" stroke-linecap="round"/><circle cy="24" r="17" fill="#FFF3C4"/></g>`).join('')
}
