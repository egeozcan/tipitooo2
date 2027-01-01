import { darken, type GameMeta } from '../../kit'
import { bodyDefs, bucketBack, bucketFront, BUILDS, handArt, headArt, leafArt, noseArt, torsoArt, umbrellaArt, wrestlerFace, type Mood } from './body'
import { K, SKIES } from './palette'
import { buttonArt } from './props'

/**
 * Hüsmen standing still: a mood, his two hands and how far up the moustache flies. 0,0 is the rim of his bucket.
 * `id` keeps his clip path apart from the one in the running game, which may be on the same page.
 */
function husmen(id: string, mood: Mood, hands: readonly [number, number, number, number], must: number, up: number): string {
  const b = BUILDS.husmen, [sx, sy] = b.shoulder, skin = darken(b.skin, 0.035)
  const arm = (s: number, x: number, y: number) => `<path d="M${s * sx * 0.93} ${sy + 4}Q${s * (sx + 30)} ${(sy + y) / 2 + 8} ${x} ${y}" fill="none" stroke="${skin}" stroke-width="${b.armW}" stroke-linecap="round"/><g transform="translate(${x} ${y}) scale(${s} 1)">${handArt('husmen')}</g>`
  const [lx, ly, rx, ry] = hands, k = b.face
  return (`<defs>${bodyDefs()}</defs>${bucketBack()}<g transform="translate(0 ${-up})">${torsoArt('husmen')}<g transform="translate(0 ${b.headY})">${headArt('husmen')}<g transform="scale(${k})">${wrestlerFace(mood, b.skin, b.headR * 0.37)}</g>` +
    `<g transform="translate(${-3 * k} ${14 * k}) scale(-1 1) rotate(${-must})">${leafArt('husmen')}</g><g transform="translate(${3 * k} ${14 * k}) rotate(${-must})">${leafArt('husmen')}</g>${noseArt('husmen')}</g>${arm(-1, lx, ly)}${arm(1, rx, ry)}</g>${bucketFront('husmen')}`).replace(/zipla-pehlivan-/g, `zipla-pehlivan-${id}-`)
}

const meta: GameMeta = {
  id: 'zipla-pehlivan',
  title: 'Zıpla Pehlivan',
  say: 'Zıpla Pehlivan! En yükseğe kim uçacak?',
  skill: 'Neden ve sonuç, önceden düşünme',
  color: SKIES[0],
  icon: `<rect width="300" height="300" fill="${SKIES[0]}"/><circle cx="150" cy="150" r="128" fill="#FFE0BC"/>` +
    `<path d="M-10 310C40 300 70 236 150 236S260 300 310 310Z" fill="${K.crust}"/><path d="M4 312C56 300 84 250 150 250S244 300 296 312Z" fill="${K.dough}"/><g transform="translate(150 284) scale(1.1)">${buttonArt()}</g>` +
    `<g transform="translate(150 196) rotate(-5) scale(1.02)">${husmen('tile', 'squeal', [-108, -112, 108, -118], 20, 22)}</g>`,
  sticker: `<g transform="translate(94 140) scale(.6)"><g transform="translate(58 -128)">${umbrellaArt()}</g>${husmen('sticker', 'solemn', [-46, 2, 58, -128], 4, 0)}</g>`,
}
export default meta
