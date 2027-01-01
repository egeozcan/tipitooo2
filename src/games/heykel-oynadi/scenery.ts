import { C, cut, darken, lighten, mix, type Game } from '../../kit'
import { P, Paint, type Light } from './palette'
import { places } from './layout'

const rect = (x: number, y: number, w: number, h: number, fill: string, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`

/** Chequered marble floor in perspective, as one path of dark tiles. */
function tiles(left: number, right: number, top: number, bottom: number, eye: number): string {
  const rows = [top]
  for (let step = 26; rows[rows.length - 1] < bottom; step *= 1.42) rows.push(rows[rows.length - 1] + step)
  const horizon = top - 190, at = (k: number, y: number) => eye + k * 118 * ((y - horizon) / 190)
  let d = ''
  for (let r = 0; r < rows.length - 1; r++) {
    const [a, b] = [rows[r], rows[r + 1]], from = Math.floor((left - eye) / 118) - 1, to = Math.ceil((right - eye) / 118) + 1
    for (let k = from; k < to; k++) if ((k + r) % 2 === 0) d += `M${at(k, a).toFixed(0)} ${a.toFixed(0)}L${at(k + 1, a).toFixed(0)} ${a.toFixed(0)}L${at(k + 1, b).toFixed(0)} ${b.toFixed(0)}L${at(k, b).toFixed(0)} ${b.toFixed(0)}Z`
  }
  return d
}

/** The hall by lamplight: cream wall, one blue bay for the statues, chequered floor. */
export function hall(g: Game): string {
  const v = g.view, p = places(g), right = v.x + v.w, [a, b] = [Math.max(p.bay[0], v.x - 60), Math.min(p.bay[1], right + 60)], w = b - a
  const lattice = Array.from({ length: Math.ceil(w / 120) + 1 }, (_, i) => a + 44 + i * 118).filter(x => x < b - 20)
  const pillar = (x: number) => cut.rect(x - 17, v.y - 20, 34, p.floor - v.y + 20, 4, P.cream, { sh: 5 }) + rect(x - 5, v.y - 20, 4, p.floor - v.y, '#EADFC6') + rect(x + 5, v.y - 20, 4, p.floor - v.y, '#EADFC6') + cut.rect(x - 27, p.floor - 34, 54, 34, 5, P.cream, { sh: 4 })
  return rect(v.x, v.y, v.w, v.h, P.wall) + rect(a, v.y, w, p.floor - v.y, P.bay) +
    // A quiet pattern of stars, as on old tiles.
    lattice.flatMap((x, i) => [0, 1, 2, 3, 4, 5].map(k => ({ x, y: p.floor - 96 - k * 118 - (i % 2) * 59 })).filter(q => q.y > v.y)).map(q => `<path d="M${q.x} ${q.y - 17}l5 12 12 5-12 5-5 12-5-12-12-5 12-5Z" fill="${lighten(P.bay, 0.14)}"/>`).join('') +
    rect(v.x, p.floor - 26, v.w, 26, P.cream) + rect(v.x, p.floor - 26, v.w, 5, '#EADFC6') +
    pillar(p.bay[0]) + pillar(p.bay[1]) +
    rect(v.x, p.floor, v.w, v.y + v.h - p.floor, P.floorA) + `<path d="${tiles(v.x, right, p.floor, v.y + v.h, g.W / 2)}" fill="${P.floorB}"/>` + `<rect x="${v.x}" y="${p.floor}" width="${v.w}" height="10" fill="${C.ink}" opacity=".08"/>`
}

/** The guard's booth. He sleeps standing up, so his pillow hangs on the wall. */
export const booth = (): string => {
  // Red curtains, tied up high: below them the posts stay white, because the guard's legs stand in front of one.
  const curtain = (x: number) => `<path d="M${x - 12} -262h24v118q-12 14 -24 0Z" fill="${P.red}"/><path d="M${x - 13} -158h26" stroke="${P.gold}" stroke-width="7" stroke-linecap="round"/>`
  return cut.rect(-94, -266, 188, 268, 8, C.snow, { sh: 7 }) +
    `<path d="M-66 0V-196C-66 -236 -40 -252 0 -252C40 -252 66 -236 66 -196V0Z" fill="#33466A"/><path d="M-66 0V-196C-66 -236 -40 -252 0 -252C-26 -244 -44 -226 -44 -190V0Z" fill="#28375A"/>` + curtain(-80) + curtain(80) +
    `<g transform="translate(33 -206) rotate(14)"><path d="M2 -40V-62" stroke="${P.gold}" stroke-width="4"/>${cut.path('M-26 -38Q2 -28 30 -38Q22 0 30 40Q2 30 -26 40Q-18 0 -26 -38Z', C.snow, { sh: 4 })}<path d="M-13 -31Q-7 0 -13 33M2 -31V32M17 -31Q11 0 17 33" stroke="#8FB4DC" stroke-width="5" fill="none" stroke-linecap="round"/></g>` +
    cut.path('M-102 -256C-80 -284 -34 -292 0 -322C34 -292 80 -284 102 -256Q56 -246 0 -246Q-56 -246 -102 -256Z', P.red, { sh: 5 }) + `<path d="M0 -322C34 -292 80 -284 102 -256Q70 -249 36 -247C38 -272 22 -300 0 -322Z" fill="${darken(P.red, 0.16)}"/>` + cut.circle(0, -326, 10, P.gold, { sh: 3 })
}

/** Colours of things on the wall while the light is out: dull, so that they never call for a touch. */
const dim = (c: string, dark: boolean) => (dark ? mix(c, P.night, 0.66) : c)
/** Frame of the window with whatever is outside. The shutter slides over it. */
export const windowArt = (morning: boolean, dark = false): string =>
  cut.rect(-86, -96, 172, 188, 12, dim(P.cream, dark), { sh: 6 }) + rect(-72, -82, 144, 160, morning ? '#8FD8F2' : '#2B3F78', 6) +
  (morning ? `<circle cx="18" cy="10" r="44" fill="#FFF2BF"/><circle cx="18" cy="10" r="32" fill="${C.marigold}"/><path d="M-72 78V44Q-40 22 -8 44T72 36V78Z" fill="${C.grass}"/>` : `<path d="M30 -56A26 26 0 1 0 50 -18A32 32 0 0 1 30 -56Z" fill="#FFF1C2"/>`)
export const shutterArt = (dark = false): string => {
  const WOOD = dim(P.wood, dark)
  return cut.rect(-75, -84, 150, 166, 8, WOOD, { sh: 5 }) + [-54, -28, -2, 24, 50].map(y => rect(-60, y - 8, 120, 16, darken(WOOD, 0.13), 7) + rect(-60, y - 8, 120, 5, lighten(WOOD, 0.12), 2)).join('') + rect(-75, -84, 11, 166, darken(WOOD, 0.08), 5) + rect(64, -84, 11, 166, darken(WOOD, 0.08), 5)
}
export const sillArt = (dark = false): string => cut.rect(-98, 86, 196, 20, 8, dim(P.cream, dark), { sh: 6 })
/** Sleeps on the window sill, on one leg. `awake` opens its eye. */
export const pigeon = (awake = false, dark = false): string => `<path d="M4 -4V0M4 0h8M4 0h-6" stroke="${C.coral}" stroke-width="4" stroke-linecap="round"/>` + cut.path('M-34 -16C-52 -20 -58 -12 -62 -6C-44 -4 -30 -2 -14 -4C22 -2 34 -20 28 -40C30 -58 14 -64 4 -56C-6 -50 -4 -40 -14 -34Z', dim('#8C97AD', dark), { sh: 4 }) +
  `<path d="M-32 -16C-20 -34 0 -30 6 -18C-4 -8 -20 -8 -32 -16Z" fill="${dim('#6E7A93', dark)}"/><path d="M0 -40C8 -34 20 -34 29 -38C29 -30 26 -24 22 -20C10 -22 2 -30 0 -40Z" fill="${dim('#6FA99A', dark)}"/><path d="M27 -48L42 -42L28 -39Z" fill="${dim(C.marigold, dark)}"/>` +
  (awake ? `<circle cx="17" cy="-48" r="6" fill="#fff"/><circle cx="19" cy="-48" r="3.4" fill="${C.ink}"/>` : `<path d="M11 -48q5 5 10 0" stroke="${C.ink}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`)

export const plinthArt = (light: Light): string => {
  const p = new Paint(light), c = P.plinth
  return p.cut('M-104 18H104L112 80H-112Z', c) + p.flat('M58 18H104L112 80H64Z', darken(c, 0.1)) + p.cut('M-120 66H120V84H-120Z', darken(c, 0.12)) + p.cut('M-116 -4Q-120 -4 -120 2V14Q-120 20 -114 20H114Q120 20 120 14V2Q120 -4 116 -4Z', lighten(c, 0.24)) +
    (light === 'dark' ? '' : p.cut('M-40 32H40V56H-40Z', '#D9B56A') + p.line('M-28 40H28M-28 48H12', darken('#D9B56A', 0.3), 3.5))
}

/** Marble shelf with a scrolled bracket, for statues high up on the wall. Same top as the plinth. */
export const shelfArt = (light: Light): string => {
  const p = new Paint(light), c = P.plinth
  return p.cut('M-92 16H92C90 52 52 54 36 96C26 122 -26 122 -36 96C-52 54 -90 52 -92 16Z', c) + p.flat('M52 16H92C90 52 52 54 36 96C30 112 10 116 0 116C24 96 50 50 52 16Z', darken(c, 0.1)) + p.line('M-64 34C-56 56 -34 62 -22 90M0 34V92', lighten(c, 0.3), 6) +
    p.cut('M-116 -4Q-120 -4 -120 2V14Q-120 20 -114 20H114Q120 20 120 14V2Q120 -4 116 -4Z', lighten(c, 0.24))
}

/** Twisted cord that comes from the ceiling, 0,0 is the middle of the tassel. */
export const tasselArt = (light: Light, tied: boolean): string => {
  const p = new Paint(light), gold = '#E2B04A', knot = tied ? -62 : -78
  const strand = (x: number, i: number) => p.line(`M${x * 0.55} -8Q${x * 1.1} 30 ${x * 1.25} ${82 - Math.abs(x) * 0.35}`, i % 2 ? P.red : darken(P.red, 0.16), 11)
  const bow = tied ? p.cut('M0 -62C-30 -108 -74 -96 -66 -62C-74 -28 -30 -18 0 -62ZM0 -62C30 -108 74 -96 66 -62C74 -28 30 -18 0 -62Z', gold) + p.oval(-40, -62, 11, 9, darken(gold, 0.25)) + p.oval(40, -62, 11, 9, darken(gold, 0.25)) + p.cutOval(0, -62, 15, 15, darken(gold, 0.1)) : ''
  return p.cutLine(`M0 -1600V${knot}`, gold, 11) + `<path d="M0 -1600V${knot}" stroke="${p.c(darken(gold, 0.3))}" stroke-width="11" stroke-dasharray="5 13" fill="none"/>` +
    p.under('<path d="M-30 -14C-44 30 -48 60 -46 84Q0 96 46 84C48 60 44 30 30 -14Z" fill="$"/>') + [-36, -24, -12, 0, 12, 24, 36].map(strand).join('') +
    p.cut('M-34 -10C-34 -52 -20 -70 0 -70C20 -70 34 -52 34 -10Q0 4 -34 -10Z', P.red) + p.flat('M34 -10C34 -52 20 -70 8 -69C20 -50 20 -24 14 -3Z', darken(P.red, 0.16)) + p.cut('M-37 -18Q0 -4 37 -18L36 -2Q0 12 -36 -2Z', gold) + p.cutOval(0, -74, 15, 13, gold) + bow
}

export const frameArt = (): string => cut.rect(-45, -53, 90, 106, 9, '#E2B04A', { sh: 5 }) + rect(-39, -47, 78, 94, '#C48F2F', 6) + rect(-33, -41, 66, 82, mix(P.cream, P.bay, 0.25), 3) + [[-45, -53], [45, -53], [-45, 53], [45, 53]].map(([x, y]) => `<circle cx="${x * 0.94}" cy="${y * 0.94}" r="8" fill="#F3CC72"/>`).join('')
