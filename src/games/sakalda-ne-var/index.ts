import { defineGame } from '../../kit'
import { Dede } from './dede'
import { GROOVE, Hair, TWANG } from './hair'
import { layout, toBeard } from './layout'
import { cologneArt, combArt, fistArt, frameArt } from './props'
import { scenery } from './scenery'
export default defineGame(async g => {
  g.background(scenery)
  const dede = new Dede(g)
  const hair = new Hair(g)
  const fist = g.add(''), comb = g.add(combArt()), col = g.add(cologneArt()), fr = g.add(frameArt())
  fist.toFront()
  g.onLayout(() => { const l = layout(g); fr.at(l.frame.x, l.frame.y); col.at(l.cologne.x, l.cologne.y); comb.at(l.comb.x + 6, l.comb.y+12); comb.scale = .7; comb.rot = l.comb.x > l.beard.x ? 28 : -28; fist.draw(fistArt(l.comb.x > l.beard.x ? 1 : -1)); fist.at(l.comb.x + (l.comb.x > l.beard.x ? 22 : -22), l.comb.y + 16) })
  ;(window as any).hair = hair; (window as any).dede = dede
  g.nextMove(() => null)
  g.surface({
    down: p => { hair.lift(); const b = toBeard(g, p); hair.open(b.x, b.y, { hold: 1, close: 0.4, keep: 0 }) },
    move: (p, q) => { const b = toBeard(g, p), a = toBeard(g, q); const mx = b.x - a.x, my = b.y - a.y; if ((window as any).styling) hair.style(b, mx, my); else { hair.open(b.x, b.y, Math.abs(my) > Math.abs(mx) ? GROOVE : TWANG); hair.sweep(b, mx, my) } },
  })
})
