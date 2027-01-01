import { C, cut, darken, face, lighten, mix, smooth, type Mood } from '../../kit'
import { BLUE, CREAM, Ink, NAVY, RED, SHADE, YELLOW, at, circle, type Mask } from './light'
import { GUEST, guest } from './guests'

const path = (d: string, c: string) => `<path d="${d}" fill="${c}"/>`
const line = (d: string, c: string, w: number) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

// ------------------------------------------------------------------ wishes on the shelf

/** One continuous mood from sad (0) over halfway (0.5) to happy (1). */
const moodOf = (h: number): Mood => (h > 0.8 ? 'joy' : h > 0.35 ? 'smile' : 'sad')

/** Everything on the shelf has a cream paper edge, so it stands out from any light behind it. */
const edged = (outline: string, art: string) => `<g transform="translate(2 5)" opacity=".22"><g fill="${C.ink}" stroke="${C.ink}" stroke-width="14" stroke-linejoin="round" stroke-linecap="round">${outline}</g></g>
  <g fill="${CREAM}" stroke="${CREAM}" stroke-width="14" stroke-linejoin="round" stroke-linecap="round">${outline}</g>${art}`
const p = (d: string) => `<path d="${d}"/>`

/** A flower that hangs its head until the light is right. */
function plant(h: number): string {
  const bend = 1 - h, tip: [number, number] = [lerp(0, 40, bend), lerp(-92, -44, bend)]
  const stem = `M0 -34C${lerp(0, -2, bend)} ${lerp(-60, -92, bend)} ${lerp(0, 38, bend)} ${lerp(-70, -96, bend)} ${tip[0]} ${tip[1]}`
  const leafL = `M0 -40C-14 ${lerp(-66, -46, bend)} -40 ${lerp(-72, -34, bend)} -50 ${lerp(-62, -14, bend)}C-40 ${lerp(-40, -14, bend)} -18 -32 0 -40Z`
  const leafR = `M0 -40C14 ${lerp(-62, -44, bend)} 34 ${lerp(-66, -36, bend)} 46 ${lerp(-56, -16, bend)}C38 ${lerp(-38, -16, bend)} 16 -32 0 -40Z`
  const petals = [0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-16" rx="10" ry="13" transform="translate(${tip[0]} ${tip[1]}) rotate(${a + bend * 130})"/>`).join('')
  const pot = 'M-36 -38H36Q40 -38 39 -32L32 -4Q31 2 24 2H-24Q-31 2 -32 -4L-39 -32Q-40 -38 -36 -38Z'
  return edged(p(pot) + p(leafL) + p(leafR) + petals + `<path d="${stem}" fill="none"/>`,
    line(stem, '#1E7A40', 9) + path(leafL, C.grass) + path(leafR, lighten(C.grass, 0.18)) + `<g fill="${C.lime}">${petals}</g><circle cx="${tip[0]}" cy="${tip[1]}" r="10" fill="${C.lemon}"/>` +
    path(pot, '#D9764A') + path('M-40 -40H40V-30H-40Z', '#EE9465') + at(0, -14, face(moodOf(h), 0.6)))
}
/** Dancing shoes that can hardly wait. */
function shoes(h: number, t: number): string {
  const tap = (i: number) => (h > 0.8 ? Math.max(0, Math.sin(t * 13 + i * Math.PI)) * 18 : h > 0.3 ? Math.max(0, Math.sin(t * 7 + i * 3)) * 8 : Math.max(0, Math.sin(t * 9 + i)) * 2)
  const one = 'M-26 -46Q-12 -56 6 -48L12 -30Q42 -28 46 -8V2H-26Z'
  const shoe = (x: number, i: number) => {
    const c = i ? '#A65BE0' : '#8A3FCB', tr = `translate(${x} ${-tap(i).toFixed(1)}) rotate(${(-tap(i) * 1.1).toFixed(1)})`
    return [`<g transform="${tr}">${p(one)}</g>`, `<g transform="${tr}">${path(one, c)}${path('M-26 -8H46V2H-26Z', C.ink)}${line('M2 -38L14 -34M6 -28L18 -26', CREAM, 4)}${path('M-26 -46Q-12 -56 6 -48L8 -41Q-10 -48 -26 -39Z', C.lemon)}${at(26, -14, face(moodOf(h), 0.36, { gap: 20 }))}</g>`]
  }
  const a = shoe(-16, 0), b = shoe(4, 1)
  return edged(a[0] + `<g transform="translate(8 0)">${b[0]}</g>`, a[1] + `<g transform="translate(8 0)">${b[1]}</g>`)
}
/** A wooden pull-along camel, blue with cold at first. */
function camel(h: number, t: number): string {
  const shiver = h < 0.8 ? Math.sin(t * 46) * lerp(2.4, 0.4, h) : 0, trot = h > 0.8 ? Math.sin(t * 11) * 9 : 0
  const wood = mix('#B7A0A8', '#FF8B2E', Math.min(1, h * 1.3)), body = 'M-44 -20V-50C-44 -66 -30 -62 -24 -78C-18 -94 2 -94 8 -78C12 -66 16 -60 22 -60V-84Q22 -98 36 -98H50Q60 -96 58 -84Q56 -76 44 -76L40 -36V-20H28V-34H-30V-20Z'
  const wheels = [-37, 34].map(x => circle(x, -10, 12)).join('')
  return `<g transform="translate(${shiver.toFixed(1)} 0) rotate(${trot.toFixed(1)} 0 0)">` + edged(p(body) + p(wheels) + p('M-50 -20H46V-12H-50Z'),
    path(body, wood) + path('M-34 -56C-30 -64 -24 -70 -20 -78Q-8 -92 4 -78L10 -62Q-12 -46 -34 -56Z', mix('#7F8FC4', C.tomato, h)) + path('M-52 -22H48V-13H-52Z', darken(wood, 0.25)) +
    path(wheels, C.ink) + path(circle(-37, -10, 5) + circle(34, -10, 5), CREAM) + at(40, -84, face(moodOf(h), 0.42, { gap: 13 }))) + '</g>'
}
/** Lies on its side until there is a sea. */
function boat(h: number, t: number): string {
  const tip = lerp(62, 0, h) + (h > 0.8 ? Math.sin(t * 5) * 9 : h > 0.3 ? Math.sin(t * 3) * 3 : 0), y = h > 0.8 ? -8 + Math.sin(t * 5 + 1) * 6 : 0
  const hull = 'M-56 -40H56L36 -4H-36Z', sail = 'M0 -88L30 -40H-30Z', wave = 'M-56 2Q-42 -12 -28 2T0 2T28 2T56 2V8H-56Z'
  return `<g transform="translate(0 ${y.toFixed(1)}) rotate(${tip.toFixed(1)} 20 -10)">` + edged(p(hull) + p(sail), path(sail, '#A9CBFF') + path('M0 -88L30 -40H0Z', '#7DAEF7') + path(hull, '#2A78F0') + path('M-56 -40L-36 -4L0 -40Z', '#4C90FA') + path('M56 -40L36 -4L0 -40Z', '#1B57BE') + at(0, -22, face(moodOf(h), 0.55, { ink: '#0B1C46' }))) + '</g>' +
    (h > 0.8 ? path(wave, C.sky) : '')
}
/** Two storeys, as teapots at home have. */
function teapot(h: number, t: number): string {
  const lid = h > 0.8 ? Math.abs(Math.sin(t * 9)) * 5 : 0, red = mix('#A98A98', '#E9282D', Math.min(1, h * 1.4)), dark = darken(red, 0.2)
  const low = 'M-34 -42H34Q46 -20 38 0H-38Q-46 -20 -34 -42Z', up = 'M-22 -80H22Q34 -62 26 -44H-26Q-34 -62 -22 -80Z', spout = 'M30 -14C48 -14 44 -36 58 -40L50 -48C34 -44 40 -28 28 -28Z', spout2 = 'M22 -54C38 -54 34 -72 46 -76L38 -82C26 -78 30 -66 20 -66Z'
  const cap = 'M-20 -82H20Q18 -92 0 -92Q-18 -92 -20 -82Z'
  const steam = h > 0.8 ? [0, 1, 2].map(i => { const f = (t * 0.7 + i / 3) % 1; return `<circle cx="${(50 + Math.sin(f * 6 + i) * 7).toFixed(1)}" cy="${(-84 - f * 40).toFixed(1)}" r="${(5 + f * 9).toFixed(1)}" fill="#fff" opacity="${(0.85 * (1 - f)).toFixed(2)}"/>` }).join('') : ''
  return edged(p(low) + p(up) + p(spout) + p(spout2) + p(cap) + `<path d="M-38 -34Q-60 -30 -46 -8M-26 -74Q-44 -72 -32 -54" fill="none"/>`,
    line('M-38 -34Q-60 -30 -46 -8M-26 -74Q-44 -72 -32 -54', C.ink, 7) + path(spout, dark) + path(low, red) + path(spout2, dark) + path(up, lighten(red, 0.14)) +
    `<g transform="translate(0 ${-lid.toFixed(1)})">${path(cap, dark)}<circle cx="0" cy="-94" r="6" fill="${C.ink}"/></g>` + path('M-36 -44H36V-38H-36Z', dark) + at(0, -20, face(moodOf(h), 0.66)) +
    (h < 0.3 ? line('M-6 -100Q-2 -108 -6 -114M8 -98Q12 -106 8 -112', '#BFD4F2', 4) : '')) + steam
}
/** A jar that has rolled over, licked clean. */
function honey(h: number, t: number): string {
  const tip = lerp(-78, 0, h), up = h > 0.8 ? Math.abs(Math.sin(t * 7)) * 16 : 0
  const jar = 'M-34 -64Q-42 -58 -42 -46V-10Q-42 2 -30 2H30Q42 2 42 -10V-46Q42 -58 34 -64Z', lid = 'M-36 -84H36V-64H-36Z', full = lerp(-6, -54, h)
  return `<g transform="translate(${lerp(18, 0, h).toFixed(1)} ${(-up - lerp(8, 0, h)).toFixed(1)}) rotate(${tip.toFixed(1)} 0 -34)">` + edged(p(jar) + p(lid), path(jar, '#FFF3CF') + path(`M-37 ${full.toFixed(1)}Q0 ${(full - 8).toFixed(1)} 37 ${full.toFixed(1)}V-10Q37 -3 30 -3H-30Q-37 -3 -37 -10Z`, C.marigold) +
    path(lid, C.tomato) + path('M-36 -72H36V-64H-36Z', darken(C.tomato, 0.18)) + path('M-30 -34H30V-8H-30Z', CREAM) + at(0, -21, face(moodOf(h), 0.56))) + '</g>'
}
/** Somebody whose light nobody knows yet: a grey paper shape that slumps. When the light is found it jumps, in colour. */
function secret(m: Mask, h: number, t: number): string {
  const found = h > 0.8, up = found ? Math.abs(Math.sin(t * 8)) * 22 : 0, sy = found ? 1 : lerp(0.84, 0.96, h) + Math.sin(t * 2.4) * 0.012
  const lean = found ? Math.sin(t * 8) * 7 : lerp(-5, 0, h), [x, y, s] = GUEST[m].face
  const edge = guest(m, new Ink({ light: CREAM, decor: CREAM, fig: CREAM, soft: CREAM, pale: CREAM, hi: CREAM }, 9), null).replace(/fill="#fff"/g, `fill="${CREAM}"`)
  const grey = () => guest(m, SHADE, null) + at(x, y, `<g class="eyes blink"><circle cx="-20" cy="-6" r="7" fill="${C.ink}"/><circle cx="20" cy="-6" r="7" fill="${C.ink}"/></g>${line('M-7 12Q0 8 7 12', C.ink, 5)}`, { s })
  return `<g transform="translate(0 ${(-up).toFixed(1)}) rotate(${lean.toFixed(1)}) scale(${(0.7 * (2 - sy)).toFixed(3)} ${(0.7 * sy).toFixed(3)})">${edge}${found ? guest(m, new Ink(null), 'joy') : grey()}</g>`
}

const WISH: Record<Mask, (h: number, t: number) => string> = {
  [YELLOW | BLUE]: plant, [RED | BLUE]: shoes, [RED | YELLOW]: camel, [BLUE]: boat, [RED]: teapot, [YELLOW]: honey,
}
/** The wish prop for a light, standing on 0,0 and about 100 high. `h` is how happy it is, `t` its own time. */
export const wish = (m: Mask, isSecret: boolean, h: number, t: number): string => (isSecret ? secret(m, h, t) : WISH[m](h, t))

// ------------------------------------------------------------------ tassels

const fringe = (w: number, y: number, len: number, c: string) => {
  const n = 5
  let d = `M${-w} ${y}H${w}`
  for (let i = n - 1; i >= 0; i--) { const x = -w + ((2 * w) / n) * i, step = (2 * w) / n; d += `V${y + len - (i % 2 ? 5 : 0)}Q${x + step / 2} ${y + len + 7} ${x} ${y + len - (i % 2 ? 0 : 5)}` }
  return path(d + 'Z', c) + Array.from({ length: n - 1 }, (_, i) => line(`M${-w + ((i + 1) * 2 * w) / n} ${y + 8}V${y + len - 4}`, darken(c, 0.16), 3)).join('')
}
export const CLOTH = ['#E9282D', '#FFD21F', '#2A78F0']
/** Red ball, yellow bell, blue drop: about 64 × 80, the middle on 0,0, hanging from its top. */
export function tassel(i: number): string {
  const c = CLOTH[i], top = lighten(c, 0.3), knot = cut.rect(-9, -46, 18, 14, 6, NAVY.brass, { sh: 0 })
  const shape = i === 0 ? circle(0, -10, 27) : i === 1 ? 'M0 -36C20 -36 22 -18 24 -4C26 8 34 10 34 18H-34C-34 10 -26 8 -24 -4C-22 -18 -20 -36 0 -36Z' : 'M0 -40C10 -22 30 -10 30 8C30 26 16 34 0 34C-16 34 -30 26 -30 8C-30 -10 -10 -22 0 -40Z'
  const patch = i === 0 ? '<ellipse cx="-9" cy="-19" rx="8" ry="6"' : i === 1 ? '<ellipse cx="-9" cy="-17" rx="6" ry="9" transform="rotate(14 -9 -17)"' : '<ellipse cx="-10" cy="4" rx="7" ry="11" transform="rotate(12 -10 4)"'
  const skirt = i === 0 ? fringe(17, 12, 26, darken(c, 0.12)) : i === 1 ? fringe(25, 15, 20, darken(c, 0.14)) : fringe(11, 26, 20, darken(c, 0.12))
  return `<g opacity=".2" transform="translate(3 7)">${path(shape, C.ink)}${path('M-20 14H20V38H-20Z', C.ink)}</g>` + skirt + path(shape, c) + patch + ` fill="${top}"/>` + (i === 1 ? line('M-27 10H27', darken(c, 0.16), 5) : i === 0 ? line('M-19 9Q0 20 19 9', NAVY.brass, 6) : line('M-13 24Q0 32 13 24', NAVY.brass, 6)) + knot
}

// ------------------------------------------------------------------ the conductor

/** Shoulder, wrist and cloth of the flag arm: resting along the skirt (0) or held high (1). */
export const flagPose = (u: number) => ({ arm: `rotate(${lerp(-112, 0, u).toFixed(1)})`, stick: `rotate(${lerp(-62, 6, u).toFixed(1)})`, cloth: `scale(${lerp(0.42, 1, u).toFixed(3)} 1)` })
/** Mübeccel Hanım: a bell on two small shoes, a small cap on an enormous hairdo. Stands on 0,0, about 290 high. */
export function mubeccel(flagUp = false, mood: Mood = 'smile'): string {
  const coat = '#33428F', dark = darken(coat, 0.3), skin = '#F3C39E', hair = '#A2364F', f = flagPose(flagUp ? 1 : 0)
  const flag = `<g transform="translate(-46 -150)"><g class="arm-flag" transform="${f.arm}">` + cut.stroke('M2 4L-34 -46', coat, 26, { sh: 3 }) + `<g transform="translate(-40 -56)"><g class="stick" transform="${f.stick}">` + line('M0 22V-92', '#8A5236', 8) +
    `<g class="cloth" transform="${f.cloth}">${cut.path('M0 -92C-22 -104 -40 -80 -66 -94V-40C-42 -26 -24 -50 0 -38Z', CREAM, { sh: 4 })}${path('M-14 -89C-24 -88 -32 -84 -42 -84V-36C-32 -36 -24 -40 -14 -42Z', C.tomato)}</g>` + cut.circle(0, 2, 13, skin, { sh: 0 }) + '</g></g></g></g>'
  return `<ellipse cx="0" cy="2" rx="86" ry="13" fill="#0B1030" opacity=".35"/>` + [-1, 1].map(s => cut.path(`M${s * 8} -8Q${s * 12} -20 ${s * 32} -16Q${s * 50} -10 ${s * 46} 2H${s * 8}Z`, C.ink, { sh: 0 })).join('') +
    cut.path(smooth([[0, -262], [-46, -250], [-62, -214], [-52, -178], [0, -168], [52, -178], [62, -214], [46, -250]]), hair, { sh: 4 }) +
    cut.path('M0 -172C44 -172 48 -140 52 -104C56 -64 78 -44 84 -22Q84 -10 70 -8Q0 4 -70 -8Q-84 -10 -84 -22C-78 -44 -56 -64 -52 -104C-48 -140 -44 -172 0 -172Z', coat, { sh: 5 }) +
    path('M-83 -26Q0 -8 83 -26Q84 -10 70 -8Q0 4 -70 -8Q-84 -10 -83 -26Z', dark) + line('M-79 -36Q0 -18 79 -36', NAVY.brass, 5) + [-126, -98, -70].map(y => `<circle cx="0" cy="${y}" r="8" fill="${NAVY.brass}"/><circle cx="-2" cy="${y - 2}" r="2.500" fill="#FFE9B0"/>`).join('') +
    path('M-30 -166L0 -136L30 -166L18 -176H-18Z', CREAM) + path('M-9 -150L0 -140L9 -150L6 -160H-6Z', C.tomato) +
    cut.stroke('M46 -146Q72 -118 58 -88', coat, 26, { sh: 3 }) + cut.circle(57, -80, 13, skin, { sh: 0 }) +
    cut.circle(0, -194, 41, skin, { sh: 3 }) + `<g class="mface" transform="translate(0 -192)">${face(mood, 0.86)}</g>` +
    path('M-43 -196C-48 -226 -22 -238 0 -238C22 -238 48 -226 43 -196C34 -212 18 -220 0 -218C-18 -220 -34 -212 -43 -196Z', hair) + path(smooth([[-34, -238], [-18, -254], [2, -250], [-8, -238], [-24, -230]]), lighten(hair, 0.18)) +
    `<g transform="translate(14 -262) rotate(10)">${cut.path('M-30 0V-22Q0 -34 30 -22V0Q0 10 -30 0Z', coat, { sh: 3 })}${path('M-33 -2Q0 8 33 -2Q36 10 0 12Q-36 10 -33 -2Z', C.ink)}${line('M-29 -8Q0 2 29 -8', NAVY.brass, 5)}<circle cx="0" cy="-17" r="6" fill="${NAVY.brass}"/></g>` +
    line('M-22 -160Q-14 -128 14 -128', NAVY.brass, 3) + cut.path('M10 -136H30Q38 -136 38 -128Q38 -118 28 -118Q20 -118 18 -126L10 -128Z', NAVY.brass, { sh: 2 }) + flag
}
