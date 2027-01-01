import { face, lighten, type GameMeta, type Pt } from '../../kit'
import { CAST, type Sleeve } from './cast'
import { eyeballs } from './eyes'
import { faceItemArt, itemArt } from './items'
import { P, Paint } from './palette'
import { armAt, lerp, NECK, SHOULDER } from './rig'

const p = new Paint('day'), { pasa, bebek } = CAST
/** One arm in paper, side −1 left, 1 right. */
function arm(sleeves: Sleeve[], side: 1 | -1, notch: number): { art: string; hand: Pt } {
  const { elbow, hand } = armAt(notch), a = { x: SHOULDER.x * side, y: SHOULDER.y }
  const b = { x: a.x + elbow.x * side, y: a.y + elbow.y }, c = { x: a.x + hand.x * side, y: a.y + hand.y }
  const at = (t: number) => (t < 1 ? `${lerp(a.x, b.x, t)} ${lerp(a.y, b.y, t)}` : `${lerp(b.x, c.x, t - 1)} ${lerp(b.y, c.y, t - 1)}`)
  const sleeve = (s: Sleeve) => {
    const d = `M${at(s.a)}${s.a < 1 && s.b > 1 ? `L${at(1)}` : ''}L${at(s.b)}`
    if (s.b - s.a > 0.15) return p.cutLine(d, s.c, s.w)
    const cuff = `<path d="${d}" fill="none" stroke="$" stroke-width="${s.w}"/>`
    return p.under(cuff) + cuff.replaceAll('$', s.c)
  }
  return { art: sleeves.map(sleeve).join(''), hand: c }
}
/** He is made of marble, and not of the newest. */
const CRACK = '#9AA7BC'
const ball = (x: number, y: number, c: string) => p.cutOval(x, y, 21, 21, c) + p.oval(x - 5, y - 6, 9, 8, lighten(c, 0.4))

const left = arm(pasa.arm, -1, 0), right = arm(pasa.arm, 1, 1.88)
/** Paşa in the middle of a belly dance, with a leek for a sword. He hopes that nobody is looking. */
const icon = `<rect width="300" height="300" fill="${P.magenta}"/><path d="M0 0H70L220 300H0Z" fill="#FF6FB5" opacity=".6"/><path d="M300 0H240L100 300H300Z" fill="${P.violet}" opacity=".5"/>
  <ellipse cx="142" cy="164" rx="126" ry="132" fill="#FFC1DC" opacity=".45"/>
  <g transform="translate(182 412) scale(-.75 .75)"><g transform="rotate(9 0 -190) translate(12 0)">${pasa.torso(p)}${p.line('M58 -150l-14 16 10 12 -16 20M-60 -128l12 12 -8 14', CRACK, 4)}${left.art}${right.art}${ball(-SHOULDER.x, SHOULDER.y, pasa.joint)}${ball(SHOULDER.x, SHOULDER.y, pasa.joint)}
  <g transform="translate(${left.hand.x} ${left.hand.y}) scale(-1 1)">${pasa.fist(p)}</g>
  <g transform="translate(${right.hand.x} ${right.hand.y}) rotate(-6) scale(.94)">${itemArt(p, 'leek')}${pasa.fist(p)}</g>
  <g transform="translate(${NECK.x} ${NECK.y}) rotate(-19) scale(1.12)">${pasa.head(p)}${pasa.hat(p)}${p.line('M-78 -150l14 12 -6 14 12 10', CRACK, 4)}<g transform="translate(0 -56) scale(1.3)">${eyeballs([1, 0.1], '#FFFFFF', '#A9B1C0')}</g>
  <g transform="translate(0 -22) scale(1.1)">${faceItemArt(p, 'moustache', 12)}</g></g></g></g>`

/** A marble bust of the baby, with somebody else's moustache. */
const sticker = `<g transform="translate(100 156) scale(1.06)">${p.cut('M-46 20H46L54 40H-54Z', P.plinth)}${p.cut('M-24 -2H24L30 22H-30Z', lighten(P.plinth, 0.25))}${p.cut('M-66 -14C-70 -42 -40 -54 0 -54C40 -54 70 -42 66 -14C50 6 -50 6 -66 -14Z', bebek.arm[0].c)}
  <g transform="translate(0 -30) rotate(-6) scale(.86)">${bebek.head(p)}${bebek.hat(p)}<g transform="translate(${bebek.face.x} ${bebek.face.y})">${face('cheeky', bebek.face.size, { cheeks: P.cheek })}</g><g transform="translate(0 ${bebek.mouth + 4}) scale(1.12)">${faceItemArt(p, 'moustache', 6)}</g></g></g>`

const meta: GameMeta = { id: 'heykel-oynadi', title: 'Heykel Oynadı!', say: 'Heykel Oynadı! Işık sönünce kim oynuyor?', skill: 'Görsel hafıza ve dikkat', color: P.magenta, icon, sticker }
export default meta
