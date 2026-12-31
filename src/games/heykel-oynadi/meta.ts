import { face, lighten, type GameMeta, type Pt } from '../../kit'
import { CAST, type Sleeve } from './cast'
import { faceItemArt, itemArt } from './items'
import { P, Paint } from './palette'
import { armAt, lerp, NECK, SHOULDER } from './rig'

const p = new Paint('day'), { pasa, bebek } = CAST
/** One arm in paper, side −1 left, 1 right. */
function arm(sleeves: Sleeve[], side: 1 | -1, notch: number): { art: string; hand: Pt } {
  const { elbow, hand } = armAt(notch), a = { x: SHOULDER.x * side, y: SHOULDER.y }
  const b = { x: a.x + elbow.x * side, y: a.y + elbow.y }, c = { x: a.x + hand.x * side, y: a.y + hand.y }
  const at = (t: number) => (t < 1 ? `${lerp(a.x, b.x, t)} ${lerp(a.y, b.y, t)}` : `${lerp(b.x, c.x, t - 1)} ${lerp(b.y, c.y, t - 1)}`)
  return { art: sleeves.map(s => p.cutLine(`M${at(s.a)}${s.a < 1 && s.b > 1 ? `L${at(1)}` : ''}L${at(s.b)}`, s.c, s.w)).join(''), hand: c }
}
const ball = (x: number, y: number, c: string) => p.cutOval(x, y, 21, 21, c) + p.oval(x - 5, y - 6, 9, 8, lighten(c, 0.4))
const faceAt = (look: typeof pasa, mood: 'joy' | 'happy' | 'cheeky') => `<g transform="translate(${look.face.x} ${look.face.y})">${face(mood, look.face.size, { cheeks: P.cheek })}</g>`

const left = arm(pasa.arm, -1, 0), right = arm(pasa.arm, 1, 1.72)
const beam = (d: string, c: string, o: number) => `<path d="${d}" fill="${c}" opacity="${o}"/>`
/** Paşa in the middle of a belly dance, with a leek for a sword. */
const icon = `<rect width="300" height="300" fill="${P.magenta}"/>${beam('M-20 0H70L230 300H-60Z', '#FF6FB5', 0.55)}${beam('M330 0H240L90 300H360Z', P.violet, 0.5)}
  <ellipse cx="146" cy="176" rx="132" ry="146" fill="#FFC1DC" opacity=".4"/>
  <g transform="translate(134 398) scale(.735)"><g transform="rotate(9 0 -190) translate(12 0)">${pasa.torso(p)}${left.art}${right.art}${ball(-SHOULDER.x, SHOULDER.y, pasa.joint)}${ball(SHOULDER.x, SHOULDER.y, pasa.joint)}
  <g transform="translate(${left.hand.x} ${left.hand.y}) scale(-1 1)">${pasa.fist(p)}</g>
  <g transform="translate(${right.hand.x} ${right.hand.y}) rotate(14)">${itemArt(p, 'leek')}${pasa.fist(p)}</g>
  <g transform="translate(${NECK.x} ${NECK.y}) rotate(-20) scale(1.12)">${pasa.head(p)}${pasa.hat(p)}${faceAt(pasa, 'joy')}<g transform="translate(0 ${pasa.mouth}) scale(1.08)">${faceItemArt(p, 'moustache', 24)}</g></g></g></g>`

/** A marble bust of the baby, with somebody else's moustache. */
const sticker = `<g transform="translate(100 152)">${p.cut('M-46 20H46L54 40H-54Z', P.plinth)}${p.cut('M-24 -2H24L30 22H-30Z', lighten(P.plinth, 0.25))}${p.cut('M-66 -14C-70 -42 -40 -54 0 -54C40 -54 70 -42 66 -14C50 6 -50 6 -66 -14Z', bebek.arm[0].c)}
  <g transform="translate(0 -30) rotate(-6) scale(.86)">${bebek.head(p)}${bebek.hat(p)}${faceAt(bebek, 'cheeky')}<g transform="translate(0 ${bebek.mouth + 4}) scale(1.12)">${faceItemArt(p, 'moustache', 6)}</g></g></g>`

const meta: GameMeta = { id: 'heykel-oynadi', title: 'Heykel Oynadı!', say: 'Heykel Oynadı! Işık sönünce kim oynuyor?', skill: 'Görsel hafıza ve dikkat', color: P.magenta, icon, sticker }
export default meta
