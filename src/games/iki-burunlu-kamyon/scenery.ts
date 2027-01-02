import { C, cloud, cut, darken, lighten, type Game } from '../../kit'
import { layout, midDoor } from './layout'
import { P, put } from './palette'

/** What can be seen through the big door: a road winding down the hill, by day or at sunset. */
export function outside(g: Game, dusk: boolean): string {
  const L = layout(g), { x0, x1, y0, y1 } = L.door, w = x1 - x0, h = y1 - y0, mid = midDoor(L)
  const sky = dusk ? P.sunset : '#9ADAF0', far = dusk ? '#D9787A' : '#A9C3E6', hill = dusk ? '#C98A4B' : '#C7DB87', near = dusk ? '#B5733D' : '#AECB6C', road = dusk ? '#F7D2A0' : '#F3E6C8'
  const t = g.portrait ? L.customer.y + 57 : 205 // the terrace on which the customers doze
  const leaf = dusk ? '#A4552F' : '#7DB55A'
  const tree = (x: number, y: number, r: number) => `<path d="M${x} ${y}V${y - r * 1.5}" stroke="${dusk ? '#7A4630' : '#9A7350'}" stroke-width="${r * 0.3}" stroke-linecap="round"/><circle cx="${x}" cy="${y - r * 1.9}" r="${r}" fill="${leaf}"/><circle cx="${x - r * 0.25}" cy="${y - r * 2.1}" r="${r * 0.5}" fill="${lighten(leaf, 0.2)}"/>`
  const sunY = dusk ? t - 46 : y0 + h * 0.14
  return `<rect x="${x0 - 4}" y="${y0 - 4}" width="${w + 8}" height="${h + 60}" fill="${sky}"/>
    ${dusk ? `<rect x="${x0 - 4}" y="${y0 - 4}" width="${w + 8}" height="${h * 0.24}" fill="${darken(sky, 0.1)}" opacity=".6"/><circle cx="${x0 + w * 0.2}" cy="${sunY}" r="62" fill="#FFDD8C" opacity=".5"/><circle cx="${x0 + w * 0.2}" cy="${sunY}" r="43" fill="#FFF0B8"/>` : `${put(x0 + w * 0.17, y0 + h * 0.2, cloud(120, C.snow, { sh: 0 }))}${put(x0 + w * 0.56, y0 + h * 0.1, cloud(84, '#EAF8FD', { sh: 0 }))}`}
    <path d="M${x0 - 4} ${t + 18}Q${x0 + w * 0.13} ${t - 78} ${x0 + w * 0.3} ${t - 18}Q${x0 + w * 0.5} ${t - 86} ${x0 + w * 0.7} ${t - 22}Q${x0 + w * 0.88} ${t - 66} ${x1 + 4} ${t - 34}V${y1}H${x0 - 4}Z" fill="${far}"/>
    <path d="M${x0 - 4} ${t + (g.portrait ? 6 : 46)}Q${x0 + w * 0.26} ${t + (g.portrait ? -4 : 30)} ${x0 + w * 0.48} ${t}H${x1 + 4}V${y1 + 60}H${x0 - 4}Z" fill="${hill}"/>
    <path d="M${x0 - 4} ${t + h * 0.27}Q${x0 + w * 0.25} ${t + h * 0.18} ${mid - w * 0.08} ${t + h * 0.3}Q${mid + w * 0.2} ${t + h * 0.42} ${x1 + 4} ${t + h * 0.2}V${y1 + 60}H${x0 - 4}Z" fill="${near}"/>
    <path d="M${x1 + 4} ${t - 6}H${x0 + w * 0.5}Q${x0 + w * 0.3} ${t + 4} ${x0 + w * 0.34} ${t + h * 0.14}Q${x0 + w * 0.42} ${t + h * 0.28} ${x0 + w * 0.3} ${t + h * 0.4}Q${x0 + w * 0.2} ${y1 - 40} ${x0 + w * 0.06} ${y1 + 60}H${x1 - w * 0.06}Q${x1 - w * 0.16} ${y1 - 50} ${x0 + w * 0.66} ${t + h * 0.34}Q${x0 + w * 0.56} ${t + h * 0.2} ${x0 + w * 0.62} ${t + 24}H${x1 + 4}Z" fill="${road}"/>
    ${tree(x0 + w * 0.1, t + h * 0.34, 25)}${tree(x0 + w * 0.2, t + h * 0.27, 17)}${tree(x1 - w * 0.07, t + h * 0.4, 27)}
    ${[[0.16, 0.56], [0.9, 0.56], [0.13, 0.64], [0.84, 0.48]].map(([a, b]) => `<circle cx="${x0 + w * a}" cy="${t + h * b}" r="5" fill="${dusk ? '#FFD9A0' : C.snow}"/><circle cx="${x0 + w * a + 13}" cy="${t + h * b + 7}" r="5" fill="${dusk ? '#F2857A' : '#FF9AB8'}"/>`).join('')}`
}

const tool = (x: number, y: number, art: string, rot = 0) => put(x, y, art, { rot })
const shape = '#BDB2A4'
const wrench = `<path d="M-7 34V-14a17 17 0 0 1 -7 -24l9 11h10l9 -11a17 17 0 0 1 -7 24V34Q0 42 -7 34Z" fill="${shape}"/>`
const hammer = `<path d="M-5 38V-14H5V38Z" fill="${shape}"/><path d="M-20 -32H12Q24 -30 24 -14H-20Z" fill="${shape}"/>`
const saw = `<path d="M-34 -8L28 -14V14L-34 2Z" fill="${shape}"/><rect x="26" y="-20" width="24" height="40" rx="10" fill="${shape}"/>`

const dent = darken(P.floor, 0.12), metal = '#AEB3C4'
const puddle = `<path d="M-64 2Q-66 -14 -30 -13Q-8 -24 18 -13Q62 -14 66 2Q62 16 24 12Q-2 22 -26 12Q-60 14 -64 2Z" fill="${dent}"/><path d="M-40 -3Q-20 -9 0 -7" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".5"/>`
const nut = `<path d="M-13 0L-7 -10H7L13 0L7 10H-7Z" fill="${metal}"/><ellipse rx="5" ry="4" fill="${darken(P.floor, 0.3)}"/>`
const screw = `<path d="M-12 0H14" stroke="${metal}" stroke-width="7" stroke-linecap="round"/><path d="M-13 -8V8" stroke="${darken(metal, 0.15)}" stroke-width="8" stroke-linecap="round"/>`

/** The workshop itself: pale concrete, a door frame in hazard stripes, tools on the wall. The doorway is a real hole. */
export function workshop(g: Game): string {
  const L = layout(g), v = g.view, { x0, x1, y0, y1 } = L.door, X0 = Math.min(v.x, -700), X1 = Math.max(v.x + v.w, 1700), Y0 = Math.min(v.y, -700), Y1 = Math.max(v.y + v.h, 1700)
  const wall = `M${X0} ${Y0}H${X1}V${y1}H${X0}ZM${x0} ${y0}V${y1}H${x1}V${y0}Z`
  let stripes = ''
  for (let x = x0 - 40; x < x1 + 60; x += 46) stripes += `<path d="M${x} ${y0 - 26}h23l-20 26h-23Z" fill="${P.grip}"/>`
  let sides = ''
  for (let y = y0 - 10; y < y1; y += 46) sides += `<path d="M${x0 - 26} ${y}l26 -20v23l-26 20ZM${x1} ${y}l26 -20v23l-26 20Z" fill="${P.grip}"/>`
  let bricks = ''
  const r = (i: number) => { const s = Math.sin(i * 91.7) * 1000; return s - Math.floor(s) }
  for (let i = 0; i < 34; i++) { const x = X0 * 0.45 + r(i) * (X1 - X0) * 0.75, y = y0 - 300 + r(i + 50) * (y1 - y0 + 260); if (x < x0 - 90 || x > x1 + 40 || y < y0 - 60) bricks += `<rect x="${x}" y="${y}" width="58" height="22" rx="6" fill="${P.wallDark}" opacity=".55"/>` }
  const floorH = Y1 - y1, at = (a: number, b: number) => [a * g.W, y1 + b * (g.H - y1)] as const
  const [p0, p1, p2] = (g.portrait ? [[0.3, 0.62], [0.62, 0.55], [0.44, 0.9]] : [[0.25, 0.72], [0.68, 0.66], [0.5, 0.88]]).map(([a, b]) => at(a, b))
  const litter = put(...p0, puddle) + put(...p1, nut, { rot: 12 }) + put(p1[0] + 34, p1[1] + 14, screw, { rot: -24 }) + put(...p2, nut, { s: 0.8 }) + put(p2[0] - 30, p2[1] + 16, screw, { rot: 50 })
  const spill = `M${x0} ${y1}H${x1}L${x1 + 70} ${Y1}H${x0 - 70}Z` // daylight on the floor
  const lower = `M${X0} ${y1 - 74}H${x0 - 26}V${y1}H${X0}ZM${x1 + 26} ${y1 - 74}H${X1}V${y1}H${x1 + 26}Z`
  const left = x0 - 26, right = x1 + 26
  return `<clipPath id="iki-burunlu-kamyon-frame"><path d="M${x0 - 26} ${y0 - 26}H${x1 + 26}V${y1}H${x1}V${y0}H${x0}V${y1}H${x0 - 26}Z"/></clipPath>
    <path d="${wall}" fill="${P.wall}" fill-rule="evenodd"/>${bricks}<path d="${lower}" fill="#8FB7B0"/><path d="M${X0} ${y1 - 78}H${left}M${right} ${y1 - 78}H${X1}" stroke="#C9E0DA" stroke-width="8"/>
    ${tool(left - 190, y0 + 110, wrench, 12)}${tool(left - 260, y0 + 120, hammer, -8)}${tool(left - 240, y0 + 230, saw, -6)}${tool(right + 180, y0 + 110, hammer, 10)}${tool(right + 250, y0 + 120, wrench, -14)}${g.portrait ? '' : tool(right + 84, y0 + 62, saw, 90)}
    ${shelf(right + 130, y1 - 150)}${shelf(left - 330, y1 - 150)}
    <rect x="${X0}" y="${y1}" width="${X1 - X0}" height="${floorH}" fill="${P.floor}"/><path d="${spill}" fill="${P.floorLight}"/>
    <path d="M${X0} ${y1 + 5}H${X1}" stroke="${darken(P.floor, 0.12)}" stroke-width="10"/>${litter}
    <path d="M${X0} ${L.chalk[1] + (g.portrait ? 84 : 78)}H${X1}" stroke="#F3D36A" stroke-width="12" stroke-dasharray="70 46" opacity=".55"/>
    <g clip-path="url(#iki-burunlu-kamyon-frame)"><rect x="${x0 - 26}" y="${y0 - 26}" width="${x1 - x0 + 52}" height="${y1 - y0 + 26}" fill="${P.dark}"/>${stripes}${sides}</g>
    <path d="M${x0} ${y1}V${y0}H${x1}V${y1}" fill="none" stroke="#2b2657" stroke-width="7" opacity=".28"/>
    <rect x="${x0 - 44}" y="${y1 - 34}" width="36" height="40" rx="10" fill="${P.lorry}"/><rect x="${x0 - 44}" y="${y1 - 22}" width="36" height="9" fill="${P.cream}"/><rect x="${x1 + 8}" y="${y1 - 34}" width="36" height="40" rx="10" fill="${P.lorry}"/><rect x="${x1 + 8}" y="${y1 - 22}" width="36" height="9" fill="${P.cream}"/>`
}
const shelf = (x: number, y: number): string => cut.rect(x, y, 200, 14, 6, '#A9795A', { sh: 5 }) +
  cut.rect(x + 14, y - 58, 44, 58, 8, '#E7A7A0', { sh: 2 }) + `<rect x="${x + 14}" y="${y - 40}" width="44" height="16" fill="${P.cream}"/>` + cut.rect(x + 70, y - 42, 38, 42, 7, '#9FC3DD', { sh: 2 }) + cut.rect(x + 122, y - 70, 30, 70, 9, '#E9C46A', { sh: 2 }) + cut.circle(x + 176, y - 17, 17, '#8D8AA5', { sh: 2 })

/** A roller shutter of corrugated slats, w × h, hanging from 0,0 at its upper left corner. */
export function shutterArt(w: number, h: number, colour: string = '#E9795B'): string {
  let s = ''
  for (let y = h - 18; y > -420; y -= 30) s += `<rect x="0" y="${y - 14}" width="${w}" height="11" fill="${lighten(colour, 0.2)}"/><rect x="0" y="${y + 8}" width="${w}" height="6" fill="${darken(colour, 0.16)}"/>`
  return `<rect x="0" y="0" width="${w}" height="${h + 9}" fill="${C.ink}" opacity=".14"/><rect x="0" y="-700" width="${w}" height="${h + 700}" fill="${colour}"/>${s}<rect x="-3" y="${h - 18}" width="${w + 6}" height="20" rx="7" fill="${P.dark}"/><rect x="8" y="${h - 14}" width="${w - 16}" height="5" rx="2.500" fill="#8377A0"/>`
}
/** Evening in front of the shop: where the parade dances. */
export function square(g: Game): string {
  const v = g.view, X0 = Math.min(v.x, -700), W = Math.max(v.x + v.w, 1700) - X0, H = Math.max(v.y + v.h, 1700), hor = g.pos(215, 250), Y0 = Math.min(v.y, -700)
  const house = (x: number, w: number, h: number, c: string, win: string) => `<path d="M${x} ${hor + 20}V${hor - h}H${x + w}V${hor + 20}Z" fill="${c}"/><path d="M${x - 8} ${hor - h}L${x + w / 2} ${hor - h - w * 0.3}L${x + w + 8} ${hor - h}Z" fill="${darken(c, 0.2)}"/><rect x="${x + w * 0.18}" y="${hor - h + 20}" width="${w * 0.22}" height="26" rx="5" fill="${win}"/><rect x="${x + w * 0.6}" y="${hor - h + 20}" width="${w * 0.22}" height="26" rx="5" fill="${win}"/>`
  let town = ''
  const cols = ['#B96A86', '#8E5B8F', '#C87C6E', '#7A5490', '#A9607F']
  for (let i = 0, x = X0; x < X0 + W; i++) { const w = 90 + ((i * 37) % 50); town += house(x, w, 66 + ((i * 53) % 54), cols[i % 5], i % 3 ? '#FFE08A' : '#F7A95A'); x += w + 8 }
  let slabs = ''
  for (let i = 0; i < 9; i++) slabs += `<path d="M${X0} ${hor + 34 + i * i * 9 + i * 34}H${X0 + W}" stroke="#E5AE78" stroke-width="${3 + i}"/>`
  return `<rect x="${X0}" y="${Y0}" width="${W}" height="${H - Y0}" fill="#F7B267"/><rect x="${X0}" y="${Y0}" width="${W}" height="${hor - 130 - Y0}" fill="#E98A6A"/><path d="M${X0} ${hor - 130}H${X0 + W}v22H${X0}Z" fill="#F09C69"/>
    <circle cx="${g.W * 0.5}" cy="${hor - 20}" r="120" fill="#FFD98A" opacity=".55"/><circle cx="${g.W * 0.5}" cy="${hor - 20}" r="84" fill="#FFEDB5"/>
    ${town}<rect x="${X0}" y="${hor + 14}" width="${W}" height="${H}" fill="#F0BF88"/>${slabs}`
}
