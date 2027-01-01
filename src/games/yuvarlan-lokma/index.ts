import { defineGame } from '../../kit'
import { Guest } from './guest'
import { layoutOf } from './layout'
import { defs, hall, shop } from './scenery'
export default defineGame(async g => {
  g.defs(defs())
  g.background(shop)
  g.nextMove(() => null)
  const gs = (['lokma', 'ekler'] as const).map((w, i) => { const a = new Guest(g, w); a.syrup = { x: 170, part: 'feet', holds: true }; return a })
  let t = 0
  ;(globalThis as any).dbg = { gs, hall: (v: boolean) => g.background(g => hall(g, v)) }
  g.tick(dt => { t += dt; const l = layoutOf(g); gs.forEach((a, i) => { const u = i ? 4 : Math.min(4, t); a.x = l.spots[0] + u * l.gap; a.ground = l.ground; a.k = l.k; a.standAt(u); a.render(dt) }) })
})
