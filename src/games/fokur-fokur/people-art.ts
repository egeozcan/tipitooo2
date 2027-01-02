import { C, blob, cut, face, lighten, type Mood } from '../../kit'
import { clothesPeg } from './ingredient-art'
import { P } from './palette'

const flat = (d: string, fill: string, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`
const line = (d: string, colour: string, w: number, more = '') => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`
const dot = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`

// ---------------------------------------------------------------- Döndü Teyze

/** Where her hands hold the spoon, seen from her feet. */
export const HANDS = { x: 34, y: -268 }
export type DonduMood = Mood | 'dizzy'

const skirt = cut.path('M-40 -232C-66 -190 -92 -112 -108 -30Q-82 -6 -54 -18Q-28 -2 0 -14Q28 -2 54 -18Q82 -6 108 -30C92 -112 66 -190 40 -232Z', P.raspberry, { sh: 8 }) +
  flat('M40 -232C66 -190 92 -112 108 -30Q82 -6 54 -18C58 -100 46 -180 22 -232Z', P.raspberryDark, 'opacity=".6"') +
  line('M-101 -44Q-80 -24 -54 -34Q-28 -20 0 -31Q28 -20 54 -34Q80 -24 101 -44', P.raspberryLight, 7) +
  [[-70, -70], [-62, -122], [72, -72], [64, -124]].map(([x, y]) => dot(x, y, 6, P.raspberryLight)).join('')
const clogs = cut.path('M-58 -4C-58 -24 -10 -24 -10 -4Z', P.woodDark, { sh: 3 }) + cut.path('M10 -4C10 -24 58 -24 58 -4Z', P.woodDark, { sh: 3 })
const blouse = cut.path('M-44 -296C-20 -312 20 -312 44 -296C52 -272 48 -246 42 -224L-42 -224C-48 -246 -52 -272 -44 -296Z', P.blouse, { sh: 4 })
/** One arm with a rolled-up sleeve; the hand itself lies over the spoon. */
const arm = (sx: number, sy: number, ex: number, ey: number, hx: number, hy: number) => {
  const mx = ex + (hx - ex) * 0.2, my = ey + (hy - ey) * 0.2
  return cut.stroke(`M${ex} ${ey}L${hx} ${hy}`, P.skin, 20, { sh: 4 }) + cut.stroke(`M${sx} ${sy}Q${ex + (ex - sx) * 0.15} ${ey - 20} ${ex} ${ey}L${mx} ${my}`, P.blouse, 30, { sh: 4 }) + line(`M${mx - (hy - ey) * 0.16} ${my + (hx - ex) * 0.16}L${mx + (hy - ey) * 0.16} ${my - (hx - ex) * 0.16}`, lighten(P.blouse, 0.35), 9)
}
/** A bun, held together by clothes pegs. */
const bun = `<g transform="translate(4 -408)">${clothesPeg(-26, 0, -62)}${clothesPeg(28, -4, 58)}${cut.path(blob(31, 27, 7, 0.06, 4), P.hair, { sh: 3 })}${line('M-18 -6C-10 -20 12 -20 18 -4M-10 8C-4 -4 10 -4 12 8', P.hairDark, 4)}${clothesPeg(6, -24, 14)}</g>`
const hairBack = cut.path('M-56 -338C-62 -394 -30 -406 0 -406C30 -406 62 -394 56 -338C54 -310 36 -300 0 -300C-36 -300 -54 -310 -56 -338Z', P.hair, { sh: 5 })

export function donduFront(mood: DonduMood, look: [number, number] = [0.6, 0.5]): string {
  const features = mood === 'dizzy'
    ? [-21, 21].map(x => line(`M${x} -6c2 -3 6 0 4 4c-3 5 -11 2 -11 -4c0 -8 12 -11 17 -3`, C.ink, 3.6)).join('') + line('M-11 13Q-5 7 0 13Q5 19 11 13', C.ink, 5) + [-36, 36].map(x => `<ellipse cx="${x}" cy="8" rx="9" ry="6" fill="${C.pink}" opacity=".8"/>`).join('')
    : face(mood, 1, { look, gap: 21 })
  return clogs + skirt + blouse + flat('M-16 -303L0 -284L16 -303Z', P.skinDark) +
    cut.path('M-34 -232L34 -232C48 -176 58 -126 60 -84Q30 -62 0 -66Q-30 -62 -60 -84C-58 -126 -48 -176 -34 -232Z', P.linen, { sh: 5 }) +
    flat('M34 -232C48 -176 58 -126 60 -84Q46 -74 32 -69C34 -120 30 -180 18 -232Z', P.linenDark) + cut.rect(-46, -238, 92, 15, 7, P.linenDark, { sh: 2 }) +
    `<g transform="translate(-10 -140)">${cut.path('M-30 -18H28L24 24Q-2 32 -27 24Z', '#F7E5C6', { sh: 3 })}${clothesPeg(-12, -20, -8)}${clothesPeg(8, -21, 10)}</g>` +
    hairBack + cut.path('M-47 -346C-47 -384 -26 -394 0 -394C26 -394 47 -384 47 -346C47 -314 26 -300 0 -300C-26 -300 -47 -314 -47 -346Z', P.skin, { sh: 0 }) +
    flat('M-50 -350C-52 -394 -22 -400 4 -400C34 -400 54 -388 50 -348C44 -370 26 -378 8 -380C-12 -372 -40 -372 -50 -350Z', P.hair) + line('M-30 -380C-16 -392 10 -394 26 -388', '#D9DAE0', 5) +
    bun + `<g transform="translate(0 -338)">${features}<path d="M-5 2Q0 9 6 3" fill="none" stroke="${P.skinDark}" stroke-width="4" stroke-linecap="round"/></g>` +
    dot(-49, -322, 6, C.marigold) + dot(49, -322, 6, C.marigold) +
    arm(-40, -284, -62, -232, HANDS.x - 12, HANDS.y + 12) + arm(42, -284, 74, -246, HANDS.x + 2, HANDS.y)
}
export const donduBack = (): string => clogs + skirt + blouse + cut.rect(-46, -238, 92, 15, 7, P.linenDark, { sh: 2 }) +
  `<g transform="translate(0 -230)">${cut.path('M-6 4L-22 64L-8 58L-2 66L4 6Z', P.linen, { sh: 3 })}${cut.path('M6 4L24 58L12 56L4 66L-2 6Z', P.linen, { sh: 3 })}${cut.path('M-4 0C-16 -24 -42 -18 -40 2C-40 22 -16 20 -4 0Z', P.linen, { sh: 3 })}${cut.path('M4 0C16 -24 42 -18 40 2C40 22 16 20 4 0Z', P.linen, { sh: 3 })}${cut.circle(0, 0, 9, P.linenDark, { sh: 2 })}</g>` +
  arm(-42, -284, -70, -244, -HANDS.x, HANDS.y) + arm(42, -284, 66, -236, -HANDS.x + 16, HANDS.y + 10) + hairBack + line('M-36 -330C-20 -316 20 -316 36 -330M-40 -352C-20 -338 20 -338 40 -352', P.hairDark, 4) + bun
/** Both fists round the end of the spoon. */
export const fists = (): string => cut.circle(-5, 9, 15, P.skin, { sh: 3 }) + line('M-14 6Q-6 12 2 9', P.skinDark, 3.5) + cut.circle(4, -8, 15, P.skin, { sh: 3 }) + line('M-6 -11Q2 -5 11 -8', P.skinDark, 3.5)

/** The wooden spoon from its end at 0,0 along +x; `.stick` and `.grip` are stretched to length. */
export const spoonArt = (): string => `<g class="shade" opacity=".16" transform="translate(2 7)"><path class="stick" d="" stroke="${C.ink}" stroke-width="22" stroke-linecap="round" fill="none"/></g>
  <path class="stick" d="" stroke="${P.wood}" stroke-width="22" stroke-linecap="round" fill="none"/><path class="stick glint" d="" stroke="${P.woodLight}" stroke-width="7" stroke-linecap="round" fill="none" transform="translate(0 -4)"/>
  <circle r="15" fill="${P.wood}"/><circle r="6" fill="${P.woodDark}"/>
  <g class="grip">${cut.rect(-37, -18, 74, 36, 17, C.tomato, { sh: 4 })}<rect x="-27" y="-12" width="54" height="8" rx="4" fill="${C.coral}"/>${[-16, 0, 16].map(x => line(`M${x} 3V11`, '#C93A26', 5)).join('')}</g>`

// ---------------------------------------------------------------- the sheep

/** Woolly as a cloud, a daisy between its teeth. Faces left; origin at its feet, 260 wide, 200 high without the basket. */
export const sheepBody = (): string => `<ellipse cx="6" cy="0" rx="120" ry="16" fill="${C.ink}" opacity=".14"/>` +
  `<g class="legs">${[-44, -12, 46, 78].map((x, i) => `<g class="leg" transform="translate(${x} -46)">${cut.path('M-11 0H11L9 46H-9Z', i % 2 ? P.hoof : '#4A382E', { sh: 2 })}</g>`).join('')}</g>` +
  cut.circle(122, -112, 22, P.wool, { sh: 4 }) +
  cut.path('M-82 -92C-98 -118 -80 -146 -56 -142C-52 -168 -18 -176 -2 -158C14 -178 50 -174 58 -152C84 -162 112 -142 106 -116C128 -98 118 -66 94 -64C86 -40 52 -36 38 -50C22 -32 -14 -32 -26 -50C-46 -36 -78 -46 -78 -68C-90 -72 -92 -84 -82 -92Z', P.wool, { sh: 7 }) +
  flat('M106 -116C128 -98 118 -66 94 -64C86 -40 52 -36 38 -50C22 -32 -14 -32 -26 -50C-46 -36 -78 -46 -78 -68C-40 -56 60 -56 106 -116Z', P.woolDark) +
  line('M-34 -116c0 -14 20 -14 20 0M14 -92c0 -14 20 -14 20 0M58 -120c0 -14 20 -14 20 0M-44 -78c0 -12 17 -12 17 0', P.woolDark, 6)
/** Its head, origin at the neck. `chew` shifts the jaw. */
export const sheepHead = (mood: Mood, daisy = true): string => cut.path('M14 -26C40 -34 50 -18 40 -4C30 4 16 0 8 -10Z', P.sheepSkin, { sh: 3 }) + cut.path('M-58 -32C-82 -36 -90 -18 -78 -6C-68 0 -58 -6 -52 -16Z', P.sheepSkin, { sh: 3 }) +
  cut.path('M-62 -34C-60 -62 14 -62 16 -34C20 -4 10 40 -22 42C-56 42 -66 0 -62 -34Z', P.sheepSkin, { sh: 5 }) + cut.path('M-60 -40C-70 -60 -50 -72 -38 -64C-32 -80 -8 -80 -4 -64C10 -70 26 -56 14 -40C4 -30 -8 -32 -14 -38C-22 -28 -38 -28 -42 -38C-48 -32 -56 -34 -60 -40Z', P.wool, { sh: 3 }) +
  `<g class="muzzle" transform="translate(-23 4)">${face(mood, 0.98, { gap: 21, look: [-0.5, 0.2] })}${daisy ? `<g transform="translate(-6 15)">${line('M4 0C-14 4 -26 0 -38 -8', '#4E9A3A', 5)}<g transform="translate(-42 -11)">${[0, 60, 120, 180, 240, 300].map(a => `<ellipse cy="-9" rx="5.5" ry="8" fill="#fff" transform="rotate(${a})"/>`).join('')}<circle r="5.5" fill="${C.marigold}"/></g></g>` : ''}</g>`

const weave = (w: number, h: number): string => { let s = ''; for (let y = 0; y < 3; y++) for (let x = 0; x < 6; x++) if ((x + y) % 2) s += `<rect x="${-w / 2 + 5 + x * ((w - 10) / 6)}" y="${8 + y * (h / 3.1)}" width="${(w - 10) / 6 - 3}" height="${h / 3.1 - 5}" rx="5" fill="${P.wickerLight}"/>`; return s }
/** The basket in two slices; whoever is in it stands between them. Origin in the middle of its opening. */
export const basketBack = (): string => cut.ellipse(0, 0, 70, 20, P.wicker, { sh: 0 }) + `<ellipse cy="2" rx="60" ry="14" fill="${P.woodDark}"/>`
export const basketFront = (): string => cut.path('M-70 0A70 20 0 0 0 70 0L58 66Q0 84 -58 66Z', P.wicker, { sh: 5 }) + `<g transform="translate(0 14)">${weave(116, 52)}</g>` + line('M-70 0A70 20 0 0 0 70 0', P.wickerDark, 9) + line('M-62 6A70 20 0 0 0 20 20', P.wickerLight, 4)
/** Its lid, hinged at 0,0 on the right. */
export const basketLid = (): string => cut.path('M4 0C0 -30 -130 -38 -142 -4C-142 10 -4 12 4 0Z', P.wicker, { sh: 4 }) + line('M-128 -10C-90 -26 -40 -24 -10 -8M-120 2C-84 -8 -44 -8 -12 2', P.wickerLight, 5) + cut.circle(-72, -28, 9, P.wickerDark, { sh: 2 })
