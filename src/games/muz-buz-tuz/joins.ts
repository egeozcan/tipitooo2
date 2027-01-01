import { C, cut, heart, lighten, type Game, type Mood } from '../../kit'
import { dot, fill, line, oval, put, type Body } from './body'
import { P } from './palette'
import { bolt, coilArt, filBody, filHead, raftArt, saltShaker, tayBody, tayHead, THINGS } from './things'
import type { Thing } from './words'

/** Where a motion has taken somebody, relative to standing still. */
export interface Shift { x?: number; y?: number; rot?: number; sx?: number; sy?: number }
/**
 * What one thing does to anybody at all. `own` moves the thing under his feet (and him with it), `rider` moves him.
 * `t` is the time since it started, so every motion begins from standing still.
 */
export interface Join {
  where: 'under' | 'on'
  mood: Mood
  motion: (t: number) => { own?: Shift; rider?: Shift }
  /** How much of the motion goes on once it has been shown. */
  rest: number
  /** A noise every `beat` seconds while the trick is at its height. */
  beat: number
  noise: (g: Game) => void
  /** Things to stand on: drawn for somebody about 190 wide. `front` hides his feet. */
  under?: { back: string; front?: string; seat: { x: number; y: number } }
  /** Things to wear. `mark` leaves out the thing itself and shows only what it does. `salted`: there is salt on his head, too. */
  on?: (b: Body, mark: boolean, salted?: boolean) => { back?: string; front: string }
}
const { sin, cos, abs, PI, max, min } = Math
/** 0 → 1 → 0 with a soft start and end, once per period. */
const swell = (t: number, period: number): number => (1 - cos(((t % period) / period) * 2 * PI)) / 2

const HOP = 0.92
/** One bounce on a spring: on the floor for a third of the time, squeezed, then high up. */
const bounce = (t: number): { up: number; press: number } => {
  const p = (t % HOP) / HOP
  if (p < 0.3) return { up: 0, press: sin((p / 0.3) * PI) }
  const q = (p - 0.3) / 0.7
  return { up: 4 * q * (1 - q), press: 0 }
}

// ------------------------------------------------------------------ to stand on

const peel = (): string =>
  cut.path('M-12 -14C-40 -34 -84 -34 -100 -8C-104 4 -92 6 -84 2C-66 -10 -40 -8 -20 2Z', P.bananaDark, { sh: 3 }) + cut.path('M12 -14C40 -34 84 -34 100 -8C104 4 92 6 84 2C66 -10 40 -8 20 2Z', P.bananaDark, { sh: 3 }) +
  fill('M-16 -14C-40 -30 -76 -30 -94 -8C-70 -20 -40 -16 -20 -4ZM16 -14C40 -30 76 -30 94 -8C70 -20 40 -16 20 -4Z', P.flesh) +
  cut.path('M-34 -12C-28 -32 28 -32 34 -12C46 4 44 20 30 22C20 12 -20 12 -30 22C-44 20 -46 4 -34 -12Z', P.banana, { sh: 3 }) + fill('M-26 -12C-18 -25 18 -25 26 -12Q0 -3 -26 -12Z', P.flesh) + oval(0, -17, 9, 4, '#6E4A2C')
const slab = (): string =>
  cut.path('M-112 -4Q-116 -4 -115 -12V-42L-88 -62H98Q114 -62 114 -52V-22L92 -2Z', P.ice, { sh: 4 }) + fill('M-115 -42L-88 -62H98Q110 -62 113 -56L90 -40Z', P.iceLight) + fill('M114 -52V-22L92 -2H90V-40L113 -56Z', P.iceDark) +
  line('M-98 -30V-18M-60 -52H-10', '#fff', 7, 'opacity=".9"')
const scaled = (s: number, art: string): string => `<g transform="scale(${s})">${art}</g>`
const COIL = 92

// ------------------------------------------------------------------ to wear

/** A white cap, and crumbs on the way down. As a mark it needs a blue edge: the moon, the bell and the bubble are all pale. */
const saltCap = (b: Body, mark: boolean): string => {
  const { x, y, w } = b.head, r = w * 0.58, grains = [[-0.9, 52, 6], [0.86, 48, 7], [-0.5, 44, 4.5], [1.12, 74, 4.5], [-1.14, 84, 5]]
  return put(x, y, cut.path(`M${-r} 14C${-r - 8} -12 ${-r * 0.66} -18 ${-r * 0.5} -30C${-r * 0.2} -50 ${r * 0.3} -48 ${r * 0.46} -28C${r * 0.8} -22 ${r + 8} -8 ${r} 12C${r * 0.86} 30 ${r * 0.72} 30 ${r * 0.62} 12C${r * 0.46} 6 ${r * 0.3} 34 ${r * 0.1} 16C${-r * 0.1} 4 ${-r * 0.3} 26 ${-r * 0.46} 20C${-r * 0.6} 8 ${-r * 0.84} 34 ${-r} 14Z`, P.salt, { sh: 4, attrs: mark ? `stroke="${P.saltRim}" stroke-width="11" stroke-linejoin="round" paint-order="stroke"` : '' }) +
    fill(`M${r * 0.46} -28C${r * 0.8} -22 ${r + 8} -8 ${r} 12C${r * 0.94} 20 ${r * 0.84} 24 ${r * 0.74} 20C${r * 0.9} 0 ${r * 0.66} -14 ${r * 0.46} -28Z`, P.saltDark) +
    (mark ? [-1, 1].flatMap(s => [[16, 30, 8], [40, 58, 9], [14, 82, 7]].map(([dx, dy, k]) => dot(s * (r + dx), dy, k, '#fff', `stroke="${P.saltRim}" stroke-width="5"`))) : grains.map(([k, dy, s]) => dot(r * k, dy, s, '#fff'))).join(''))
}
/** Long and striped, with a bobble that hangs down one side. */
const nightcap = (b: Body): string => {
  const { x, y, w } = b.head, k = max(0.62, min(1.5, w / 100))
  return put(x, y, cut.path('M-52 12C-54 -40 -20 -74 22 -74C62 -74 92 -42 90 6Q84 14 76 6C70 -18 60 -28 48 -24C54 -10 54 2 52 12Z', C.sky, { sh: 4 }) +
    fill('M-47 -18C-42 -40 -28 -56 -8 -66C2 -48 2 -28 -4 -8ZM22 -74C40 -74 56 -68 68 -56C62 -46 54 -36 42 -28C38 -44 30 -60 22 -74Z', C.snow) +
    cut.rect(-60, 2, 120, 24, 12, C.snow, { sh: 3 }) + cut.circle(84, 14, 15, C.tomato, { sh: 3 }), `scale(${k.toFixed(3)})`)
}
const zzz = (x: number, y: number): string => [[0, 0, 1], [26, -30, 0.72], [44, -54, 0.5]].map(([dx, dy, s]) => put(x + dx, y + dy, line('M-11 -12H11L-11 12H11', C.snow, 8), `scale(${s}) rotate(8)`)).join('')
/** Long drips where there is room for them: they stop above the eyes. */
const honeyRun = (b: Body): string => {
  const { x, y, w } = b.head, r = w * 0.56, d = max(36, min(max(50, b.h * 0.3), b.face.y - y - 17 * b.face.s))
  const d1 = `M${-r} 6C${-r - 4} -20 ${r + 4} -22 ${r} 6C${r + 4} 20 ${r * 0.92} ${d * 0.5} ${r * 0.82} ${d * 0.5}C${r * 0.66} ${d * 0.5} ${r * 0.72} 22 ${r * 0.56} 20C${r * 0.4} 20 ${r * 0.44} ${d} ${r * 0.26} ${d}C${r * 0.08} ${d} ${r * 0.16} 28 ${-r * 0.04} 26C${-r * 0.2} 26 ${-r * 0.14} ${d * 0.62} ${-r * 0.3} ${d * 0.62}C${-r * 0.46} ${d * 0.62} ${-r * 0.36} 22 ${-r * 0.56} 22C${-r * 0.7} 22 ${-r * 0.66} ${d * 0.86} ${-r * 0.82} ${d * 0.86}C${-r} ${d * 0.86} ${-r * 0.94} 22 ${-r} 6Z`
  // a dark rim, or nobody could see it on the orange battery and in its own jar
  return put(x, y, cut.path(d1, P.honey, { sh: 3, attrs: `stroke="${P.honeyRim}" stroke-width="9" stroke-linejoin="round" paint-order="stroke"` }) +
    fill(`M${-r * 0.84} -2C${-r * 0.5} -14 ${r * 0.1} -14 ${r * 0.3} -9C0 -4 ${-r * 0.5} 0 ${-r * 0.8} 8Z`, P.honeyLight) + oval(r * 0.26, d - 9, r * 0.05 + 2, 6, P.honeyLight))
}
/** With a dark edge: in a riddle the notes are all that is left of the bell, and they hang in front of a pale bubble. */
const noteArt = (x: number, y: number, s: number, c: string): string => {
  const shape = (col: string, more: number) => line('M8 0V-44Q26 -40 24 -22', col, 8 + more) + oval(-2, 2, 12 + more / 2, 9 + more / 2, col, 'transform="rotate(-18)"')
  return put(x, y, shape(P.velvet, 11) + shape(c, 0), `scale(${s})`)
}
/** Flashes that fly off the head, with an orange edge: they are all that a riddle shows of the battery. On top only if nothing else may sit there. */
const flash = (x: number, y: number, s: number, rot: number, side: 1 | -1 = 1): string =>
  put(x, y, `<g stroke="#E0520F" stroke-width="17" stroke-linejoin="round">${bolt(1, '#E0520F')}</g>` + bolt(1, C.lemon), `scale(${side * s} ${s}) rotate(${rot})`)
const sparks = (b: Body, mark: boolean): string => {
  const { x, y, w } = b.head, r = w / 2 + 38
  return flash(x - r, y - 6, 0.9, 30, -1) + flash(x + r, y - 10, 0.96, 30) + (mark ? flash(x + 2, y - 50, 0.68, 4) : '')
}
/** Goes round everybody, from the waist up to the eyes. */
const wrap = (b: Body): string => {
  const top = b.face.y + 9 * b.face.s, low = b.waist.y, a = max(46 * b.face.s, b.head.w * 0.52), z = b.waist.w / 2 + 8, fx = b.face.x, wx = b.waist.x, mid = (top + low) / 2
  return cut.path(`M${fx - a} ${top - 8}Q${fx} ${top + 16} ${fx + a} ${top - 8}C${fx + a + 14} ${mid} ${wx + z + 6} ${mid} ${wx + z} ${low}Q${wx} ${low + 30} ${wx - z} ${low}C${wx - z - 6} ${mid} ${fx - a - 14} ${mid} ${fx - a} ${top - 8}Z`, P.shawl, { sh: 4 }) +
    line(`M${fx - a + 2} ${top + 4}Q${fx} ${top + 28} ${fx + a - 2} ${top + 4}`, P.goldLight, 7) + line(`M${wx - z + 2} ${low - 12}Q${wx} ${low + 16} ${wx + z - 2} ${low - 12}`, P.goldLight, 7) +
    line(`M${(fx - a + wx - z) / 2 - 2} ${mid + 4}Q${(fx + wx) / 2} ${mid + 34} ${(fx + a + wx + z) / 2 + 2} ${mid + 4}`, P.shawlDark, 6) +
    // the loose end over the shoulder
    put(wx - z * 0.55, mid + 8, [0, 1, 2, 3].map(i => line(`M${-20 + i * 13} 62l-3 24`, P.goldLight, 7)).join('') + cut.path('M-22 -8Q0 -18 22 -6L26 62Q0 70 -28 62Z', lighten(P.shawl, 0.14), { sh: 3 }) + dot(0, 18, 9, lighten(P.shawl, 0.62)) + dot(0, 18, 4, P.gold) + line('M-24 50Q0 56 24 50', P.goldLight, 6), 'rotate(6)')
}

/** On the raft's mast the shawl is a sail. */
const sail = (): string =>
  cut.path('M-66 -218C-10 -232 74 -214 112 -176C84 -166 78 -128 104 -96C50 -110 -20 -106 -66 -92Z', P.shawl) + fill('M-66 -218C-10 -232 74 -214 112 -176C60 -198 -10 -204 -66 -194Z', lighten(P.shawl, 0.22)) +
  line('M-66 -108C-20 -120 50 -122 96 -110', P.goldLight, 7) + [[-26, -160], [36, -152]].map(([x, y]) => dot(x, y, 16, lighten(P.shawl, 0.62)) + dot(x, y, 7, P.gold)).join('') +
  [[106, -94], [88, -99], [70, -103], [52, -105]].map(([x, y]) => line(`M${x} ${y}l3 26`, P.goldLight, 7)).join('')

// ------------------------------------------------------------------ the tricks

const mini = (id: Thing, s: number, rot = 0): string => `<g transform="rotate(${rot}) scale(${s})">${THINGS[id].draw(null, 'idle')}</g>`

export const JOINS: Record<Thing, Join> = {
  muz: {
    where: 'under', mood: 'wow', rest: 0.1, beat: 0.62, noise: g => g.noise({ from: 500, to: 2600, dur: 0.4, vol: 0.2, attack: 0.12, q: 2 }),
    motion: t => ({ rider: { sx: cos(t * 10), rot: 5 * sin(t * 6), y: -8 * abs(sin(t * 5)) } }), under: { back: scaled(1.25, peel()), seat: { x: 0, y: -20 } },
  },
  buz: {
    where: 'under', mood: 'wow', rest: 0.3, beat: 1.15, noise: g => g.noise({ type: 'highpass', from: 1500, to: 5200, dur: 0.5, vol: 0.13, attack: 0.1 }),
    motion: t => ({ rider: { x: 48 * sin(t * 2.7), rot: -13 * cos(t * 2.7) * min(1, t * 4) } }), under: { back: slab(), seat: { x: 0, y: -48 } },
  },
  tuz: {
    where: 'on', mood: 'grumpy', rest: 0.16, beat: 0.5, noise: g => g.noise({ type: 'highpass', from: 5200, dur: 0.32, vol: 0.14, attack: 0.05 }),
    motion: t => ({ rider: { x: 5 * sin(t * 42), rot: 2.5 * sin(t * 31) } }),
    on: (b, mark) => ({ front: saltCap(b, mark) + (mark ? '' : put(b.head.x + b.head.w * 0.5 + 6, b.head.y - 92, scaled(0.58, saltShaker()), 'rotate(-142)')) }),
  },
  fil: {
    where: 'under', mood: 'joy', rest: 0.45, beat: 1.1, noise: g => g.sfx('fil', { pitch: 1.05, vol: 0.8 }),
    motion: t => ({ own: { x: 18 * sin(t * 2.2) }, rider: { y: -7 * abs(sin(t * 7)), rot: 3.5 * sin(t * 7) } }),
    under: { back: scaled(0.66, filBody()), front: scaled(0.66, filHead('joy')), seat: { x: -30, y: -122 } },
  },
  zil: {
    where: 'on', mood: 'joy', rest: 0.4, beat: 0.52, noise: g => { g.note('bell', 'E6', { vol: 0.2 }); g.note('bell', 'E6', { vol: 0.16, delay: 0.09 }); g.note('darbuka', 'D3', { vol: 0.4 }) },
    motion: t => ({ rider: { rot: 9 * sin(t * 6), x: 12 * sin(t * 6), y: -12 * abs(sin(t * 6)) } }),
    on: (b, mark, salted) => {
      // The third note hangs over the head, or it moves over for the salt there, to the side with more room.
      const { x, y, w } = b.head, r = w / 2 + (salted ? 26 : 0), side = x > 10 ? -1 : 1
      return { front: (mark ? '' : put(x, y + 6, mini('zil', 0.36))) + noteArt(x - r - 30, y + 24, 1, C.lemon) + noteArt(x + r + 34, y + 4, 1.15, C.snow) + (!mark ? '' : salted ? noteArt(x + side * (r + 84), y + (side > 0 ? 46 : -12), 0.95, C.pink) : noteArt(x + 4, y - 18, 0.95, C.pink)) }
    },
  },
  pil: {
    where: 'on', mood: 'wow', rest: 0.22, beat: 0.42, noise: g => g.sfx('cizz', { pitch: 0.9 + g.rnd.next() * 0.3, vol: 0.7 }),
    motion: t => ({ rider: { x: 6 * sin(t * 58), rot: 4 * sin(t * 43), y: -24 * max(0, sin(t * 9)) } }),
    on: (b, mark) => ({ front: sparks(b, mark) + (mark ? '' : put(b.waist.x + b.waist.w / 2 - 4, b.waist.y + 34, line(`M-4 -92C-10 -130 ${-b.waist.w * 0.2} -120 ${-b.waist.w * 0.3} -96`, C.tomato, 6) + mini('pil', 0.36), 'rotate(10)')) }),
  },
  ay: {
    where: 'on', mood: 'sleepy', rest: 1, beat: 2.5, noise: g => g.sfx('horlama', { vol: 0.8 }),
    motion: t => { const k = min(1, t * 1.6); return { rider: { rot: (8 + 3 * sin(t * 2.5)) * k, sy: 1 + 0.045 * sin(t * 2.5) * k, sx: 1 - 0.03 * sin(t * 2.5) * k } } },
    on: (b, mark) => ({
      back: mark ? '' : put(b.head.x - b.head.w / 2 - 44, b.head.y + 54, mini('ay', 0.42)),
      front: nightcap(b) + zzz(b.head.x + b.head.w / 2 + 26, b.head.y - 12),
    }),
  },
  tay: {
    where: 'under', mood: 'happy', rest: 0.45, beat: 0.45, noise: g => { [0, 0.1, 0.2].forEach((d, i) => g.note('wood', i === 1 ? 'G4' : 'C4', { vol: 0.55, delay: d })) },
    motion: t => ({ own: { y: -18 * abs(sin(t * 7)), rot: 4 * sin(t * 7) }, rider: { rot: -6 * sin(t * 7), y: -9 * abs(sin(t * 7 + 0.7)) } }),
    under: { back: scaled(0.68, tayBody()), front: scaled(0.68, tayHead('happy')), seat: { x: -26, y: -116 } },
  },
  çay: {
    where: 'on', mood: 'yum', rest: 0.5, beat: 1.25, noise: g => g.sfx('hopur', { pitch: 0.95 + g.rnd.next() * 0.15 }),
    motion: t => { const k = swell(t, 1.25); return { rider: { sx: 1 + 0.16 * k, sy: 1 + 0.1 * k, rot: -5 * k } } },
    on: b => ({ front: put(b.face.x + 52 * b.face.s, b.face.y + 62 * b.face.s, mini('çay', 0.34 * max(0.9, b.face.s)), 'rotate(-16)') }),
  },
  yay: {
    where: 'under', mood: 'joy', rest: 0.42, beat: HOP, noise: g => g.sfx('boing', { pitch: 1.1 }),
    motion: t => { const { up, press } = bounce(t); return { own: { sy: 1 - 0.5 * press + 0.18 * min(1, up * 3), sx: 1 + 0.12 * press }, rider: { y: -120 * up, sy: 1 - 0.14 * press + 0.07 * up, sx: 1 + 0.12 * press - 0.05 * up } } },
    under: { back: coilArt(23, 3) + line('M-80 -84C-82 -98 80 -102 80 -86', P.coil, 22), seat: { x: 0, y: -COIL } },
  },
  bal: {
    where: 'on', mood: 'sad', rest: 0.5, beat: 1.05, noise: g => g.sfx('squish', { pitch: 0.7 + g.rnd.next() * 0.2 }),
    // tears himself off the floor, and it pulls him back
    motion: t => { const p = (t % 1.05) / 1.05, k = p < 0.72 ? sin((p / 0.72) * PI * 0.5) : cos(((p - 0.72) / 0.28) * PI * 1.5) * (1 - (p - 0.72) / 0.28); return { rider: { sy: 1 + 0.2 * k, sx: 1 - 0.1 * k, rot: 4 * k * (t % 2.1 < 1.05 ? 1 : -1) } } },
    on: (b, mark) => ({
      back: oval(0, 0, b.w * 0.52, 15, P.honey) + oval(-b.w * 0.16, -4, b.w * 0.2, 5, P.honeyLight),
      front: honeyRun(b) + (mark ? '' : put(b.head.x + b.head.w * 0.3, b.head.y - 2, mini('bal', 0.36), 'rotate(18)')),
    }),
  },
  sal: {
    where: 'under', mood: 'happy', rest: 0.6, beat: 1.3, noise: g => { g.sfx('creak', { pitch: 0.9 }); g.sfx('splash', { pitch: 1.3, vol: 0.35 }) },
    motion: t => ({ own: { rot: 5 * sin(t * 2.4), y: 5 * sin(t * 2.4) }, rider: { rot: 5 * sin(t * 2.4 - 0.7) + 3.2, x: 8 * sin(t * 2.4) } }),
    under: { back: scaled(0.78, raftArt(false)), seat: { x: 0, y: -74 } },
  },
  şal: {
    where: 'on', mood: 'happy', rest: 0.6, beat: 0.9, noise: g => g.sfx('rustle', { pitch: 0.8, vol: 0.7 }),
    motion: t => ({ rider: { rot: 4.5 * sin(t * 3.4), sx: 1 + 0.03 * sin(t * 6.8), sy: 1 - 0.02 * sin(t * 6.8) } }),
    on: b => b === THINGS.sal ? { front: sail() } : ({ front: wrap(b) + put(b.face.x + 62 * b.face.s, b.face.y - 52 * b.face.s, fill(heart(13), C.pink)) }),
  },
  taş: {
    where: 'under', mood: 'wow', rest: 0.5, beat: 1.4, noise: g => g.sfx('thud', { pitch: 0.7, vol: 0.5 }),
    motion: t => ({ rider: { rot: 5 * sin(t * 3.2), x: 8 * sin(t * 3.2) } }),
    under: { back: scaled(0.66, THINGS.taş.draw(null, 'idle')), seat: { x: -8, y: -128 } },
  },
}
/** Red prints where a spring has left the floor: the mark of *yay*, which has nothing to wear. */
export const springPrints = (): string =>
  [[92, 17], [62, 11], [32, 5.5]].map(([rx, ry]) => `<ellipse cx="0" cy="-8" rx="${rx}" ry="${ry}" fill="none" stroke="${P.coil}" stroke-width="9"/>`).join('') + line('M-104 -46V-74M104 -46V-74M-76 -38V-58M76 -38V-58', C.snow, 7)
