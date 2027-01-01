import { C, cut, darken, face, lighten, star, type Mood } from '../../kit'
import { dot, fill, line, oval, put, type Body, type Pose } from './body'
import { P } from './palette'

/** Sihirbaz Zühtü: a huge starry triangle of a cape, an egg for a head, a tall hat, a matchstick for a wand. */

const STARS: readonly (readonly [number, number, number])[] = [[-38, -96, 9], [-58, -34, 12], [-22, -50, 7], [40, -104, 8], [30, -66, 11], [62, -32, 9], [-34, -14, 7], [30, -18, 7]]
const starry = (list: readonly (readonly [number, number, number])[]): string => list.map(([x, y, r]) => fill(star(r), P.gold, `transform="translate(${x} ${y}) rotate(${(x * 7) % 40})"`)).join('')
const glove = (x: number, y: number, rot = 0): string =>
  put(x, y, cut.circle(0, 0, 15, C.snow, { sh: 3 }) + oval(-11, -7, 6, 9, C.snow, 'transform="rotate(-38 -11 -7)"') + line('M-3 11Q3 13 8 9', '#D9D4E4', 3), `rotate(${rot})`)
/** The wand is a match. It still has its red head. */
const wand = (x: number, y: number, rot: number): string =>
  put(x, y, cut.line([[0, 24], [0, -50]], P.woodLight, 8, { sh: 2 }) + cut.ellipse(0, -54, 8.5, 12, C.tomato, { sh: 0 }) + oval(-2, -58, 2.500, 4, lighten(C.tomato, 0.5)), `rotate(${rot})`)

export const hatArt = (): string =>
  cut.path('M-31 -2L-39 -70Q0 -84 39 -70L31 -2Z', C.ink) + fill('M12 -76Q28 -75 39 -70L31 -2H14Z', darken(C.ink, 0.5), 'opacity=".55"') + fill('M-39 -70Q0 -84 39 -70Q0 -58 -39 -70Z', lighten(C.ink, 0.14)) +
  fill('M-33 -20Q0 -12 33 -20L31 -2H-31Z', C.tomato) + fill(star(12), P.gold, 'transform="translate(0 -12)"') + cut.ellipse(0, 0, 54, 11, C.ink, { sh: 4 }) + oval(0, -3, 32, 5.500, darken(C.ink, 0.4))

/** Egg, ears, a proud nose and a moustache that has been waxed since morning. No eyebrows: he will get one. */
function head(mood: Mood, look: [number, number]): string {
  const eyes = face(mood, 0.86, { gap: 19, look }).replace('<g class="mouth">', `<g class="mouth" transform="translate(0 ${mood === 'wow' ? 20 : 16})">`)
  return cut.circle(-37, 4, 10, darken(P.skin, 0.1), { sh: 0 }) + cut.circle(37, 4, 10, darken(P.skin, 0.1), { sh: 0 }) +
    cut.path('M0 -52C24 -52 40 -22 40 4C40 32 22 48 0 48C-22 48 -40 32 -40 4C-40 -22 -24 -52 0 -52Z', P.skin) + fill('M-28 -16C-24 -34 -12 -44 0 -46C-10 -34 -18 -24 -20 -10Z', lighten(P.skin, 0.4)) +
    put(0, -2, eyes) + cut.ellipse(0, 4, 10, 8, '#F0A57E', { sh: 2 }) +
    cut.path('M0 15C10 10 26 14 34 18C44 22 52 14 46 6C60 10 58 30 42 31C26 33 8 29 0 23C-8 29 -26 33 -42 31C-58 30 -60 10 -46 6C-52 14 -44 22 -34 18C-26 14 -10 10 0 15Z', '#5D4A7E', { sh: 3 })
}

const HEM = 'Q72 9 58 1Q42 -6 28 3Q12 10 0 2Q-12 -5 -28 3Q-44 10 -58 1Q-72 -6 -90 0'
const capeBody = (): string =>
  cut.path('M-20 -160H20C42 -126 72 -60 92 -2' + HEM + 'C-72 -60 -42 -126 -20 -160Z', P.cape) +
  fill('M17 -160H20C42 -126 72 -60 92 -2Q82 8 68 7C54 -60 38 -118 17 -160Z', P.capeDark)
const collar = (): string => cut.path('M-12 -138C-46 -140 -76 -162 -80 -204C-54 -194 -26 -176 0 -154C26 -176 54 -194 80 -204C76 -162 46 -140 12 -138Z', C.tomato, { sh: 3 }) + cut.circle(0, -140, 11, P.gold, { sh: 2 })
const shoes = (): string => cut.path('M-42 0Q-44 -16 -24 -16Q-8 -16 -8 0Q-8 6 -14 6H-36Q-42 6 -42 0Z', C.ink, { sh: 3 }) + cut.path('M42 0Q44 -16 24 -16Q8 -16 8 0Q8 6 14 6H36Q42 6 42 0Z', C.ink, { sh: 3 })
/** One side of the cape thrown up with the arm in it. */
const wing = (s: 1 | -1): string =>
  put(0, 0, cut.path('M14 -164C44 -182 74 -214 92 -256C104 -252 112 -244 114 -236C122 -170 112 -90 84 -22C70 -60 40 -120 14 -150Z', C.tomato) + fill('M14 -164C44 -182 74 -214 92 -256C98 -254 104 -250 108 -246C96 -200 56 -160 14 -150Z', P.cape) + glove(104, -256, 20), `scale(${s} 1)`)
const sleeve = (d: string): string => cut.path(d, lighten(P.cape, 0.1), { sh: 4 })

const FACES: Record<Pose, { mood: Mood; look: [number, number] }> = {
  idle: { mood: 'smile', look: [0.5, 0] }, shocked: { mood: 'wow', look: [0.7, -0.5] }, proud: { mood: 'joy', look: [0, 0] }, magic: { mood: 'cheeky', look: [0.6, -0.6] }, want: { mood: 'sad', look: [0, 0.4] },
}
function draw(mood: Mood | null, pose: Pose): string {
  const f = FACES[pose], up = pose === 'shocked', proud = pose === 'proud', magic = pose === 'magic'
  const face0 = put(0, -196, head(mood ?? f.mood, f.look), (proud ? 'rotate(-9) ' : up ? 'translate(0 -6) ' : '') + 'scale(1.34)')
  const top = put(proud ? -10 : 0, up ? -258 : -250, `<g class="hat">${hatArt()}</g>`, (proud ? 'rotate(-11) ' : '') + 'scale(1.26)')
  return shoes() + (up ? wing(-1) + wing(1) : '') + capeBody() + starry(STARS) + collar() + face0 + top +
    (up ? '' : magic ? wand(104, -214, 24) + sleeve('M26 -140C54 -140 78 -158 96 -188L112 -176C100 -140 70 -106 34 -98Z') + glove(102, -186, 30)
      : proud ? sleeve('M34 -138C58 -128 64 -104 40 -94L6 -104L8 -122Z') + glove(2, -112, -70) + wand(-76, -92, -28) + sleeve('M-28 -140C-54 -130 -72 -112 -82 -92L-64 -78C-50 -84 -34 -92 -24 -104Z') + glove(-74, -84, -30)
      : wand(70, -106, 12) + sleeve('M26 -138C48 -130 66 -112 78 -92L60 -78C46 -84 32 -92 24 -104Z') + glove(69, -84, 20))
}

export const ZUHTU: Body = { w: 184, h: 340, alive: true, head: { x: 0, y: -338, w: 96 }, face: { x: 0, y: -200, s: 1.2 }, waist: { x: 0, y: -106, w: 116 }, draw }
