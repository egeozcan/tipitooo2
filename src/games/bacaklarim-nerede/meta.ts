import { C, cut, face, type GameMeta } from '../../kit'
import { worn } from './dough'
import { ID, P } from './palette'
import { plainPerson } from './people'

const at = (x: number, y: number, s: number, art: string, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${art}</g>`
const ln = (d: string, c: string, w: number) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const knob = (x: number, y: number, r = 9) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${P.brassDark}"/><circle cx="${x}" cy="${y - 2}" r="${r - 1}" fill="${P.brass}"/>${ln(`M${x - r * 0.35} ${y - r * 0.6}L${x + r * 0.35} ${y + r * 0.2}`, P.walnutDark, 2.5)}`
const YELLOW = '#FFC93C', FAR = '#EDB021', RED = '#EA4335', NAVY = '#26337A'
const shoe = (c: string) => cut.path('M-15 -10H8Q27 -6 28 7Q28 13 20 13H-15Q-20 1 -15 -10Z', c, { sh: 0 }) + ln('M-15 13H24', '#FFF9EC', 7)
/** Two yellow legs in full swing, hips at 0,0. */
const legs = (far: [string, number, number, number], near: [string, number, number, number]) =>
  ln(far[0], FAR, 40) + at(far[1], far[2], 1.1, shoe('#C5D9DE'), far[3]) + ln(near[0], YELLOW, 42) + at(near[1], near[2], 1.15, shoe(RED), near[3])
const wheel = (x: number) => `<circle cx="${x}" cy="112" r="56" fill="#2C2A55"/><circle cx="${x}" cy="112" r="45" fill="${P.haze}"/>${at(x, 112, 1, ln('M-44 0H44M0 -44V44M-31 -31L31 31M-31 31L31 -31', '#F4F0E4', 4))}`
/** `clip` names the glass; its id is unique in the whole app. */
const screen = (clip: string, x: number, y: number, w: number, h: number, r: number, art: string) => {
  const glass = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"`
  return `<rect x="${x - 7}" y="${y - 7}" width="${w + 14}" height="${h + 14}" rx="${r + 6}" fill="${P.lip}"/><clipPath id="${ID}-${clip}">${glass}/></clipPath><g clip-path="url(#${ID}-${clip})">${glass} fill="${P.sky}"/>${art}</g>`
}

const suna = plainPerson('suna'), HEAD: [number, number, number] = [150, 238, 1.62]
const braid = at(...HEAD, at(suna.tailAt[0] + 4, suna.tailAt[1], 1, suna.tail))
const head = at(...HEAD, suna.skull + suna.hat + at(suna.faceAt[0], suna.faceAt[1] + 2, 1, face('wow', 1.05, { gap: 19, look: [0.1, -1] })))

const meta: GameMeta = {
  id: 'bacaklarim-nerede', title: 'Bacaklarım Nerede?', say: 'Bacaklarım nerede? Gören var mı?', skill: 'Parçaları eşleştirme', color: P.sky,
  // Suna fills her set and stares up at her own legs, which are cycling along without her.
  icon: `<rect width="300" height="300" fill="${P.walnut}"/>` + ln('M5 40V110M295 40V110M5 190V270M295 190V270', P.walnutLight, 4) +
    screen('icon-legs', 17, -30, 266, 142, 26, at(150, -40, 1, wheel(-84) + wheel(88) + ln('M-84 112L-30 22L70 34L6 104ZM88 112L74 0', NAVY, 13) +
      legs(['M8 -10L62 30L52 72', 54, 90, 14], ['M-12 -10L-22 46L-52 98', -54, 116, 6]))) +
    screen('icon-head', 17, 146, 266, 170, 26, braid + at(150, 306, 1.55, suna.torso)) + knob(262, 129) + knob(238, 129) + ln('M28 124V134M38 124V134M48 124V134M58 124V134', P.walnutDark, 4) + head,
  // A set that wears a gözleme as a beret, with somebody's legs kicking on its screen.
  sticker: at(100, 122, 0.93, ln('M-52 66L-60 82M52 66L60 82', P.walnutDark, 11) + cut.rect(-80, -52, 160, 126, 24, P.walnut, { sh: 5 }) +
    screen('sticker', -66, -38, 108, 98, 20, at(-15, -34, 0.58, legs(['M14 -20L46 34L52 78', 60, 94, -22], ['M-14 -20L-52 30L-50 92', -44, 110, 14]))) +
    knob(62, -16, 10) + knob(62, 12, 10) + ln('M53 38H71M53 49H71', P.walnutDark, 4) + at(-6, -14, 1.12, worn('beret'))),
}
export default meta
