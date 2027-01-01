import type { Mood } from '../../kit'
import type { Beach } from './beach'
import { Figure } from './figure'

/** "Halit hung these": he stands where the rack would be and is very pleased with himself. Comes and goes like the rack. */
export function showCulprit(b: Beach): { feel: (m: Mood) => void; leave: () => void } {
  const { g } = b, fig = new Figure('halit', 'teapot').express('cheeky'), s = g.add('', { parent: b.rackLayer })
  s.art.appendChild(fig.el); s.setHit([-60, -85, 120, 170])
  const tap = g.tap(s, () => { b.touch(); void s.hop(30); fig.express('joy'); g.sfx('giggle', { pitch: 0.6 }) })
  const off = g.tick((_, now) => {
    const away = 1 - b.pics.shown
    s.at(g.pos(852 + away * 420, 520), g.pos(540, 905 + away * 420)); s.scale = g.pos(1.9, 1.05); s.rot = Math.sin(now * 1.7) * 2
  })
  return { feel: m => { fig.express(m) }, leave: () => { off(); tap.off(); s.remove() } }
}
