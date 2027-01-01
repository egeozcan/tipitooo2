import { defineGame } from '../../kit'
import { Bench } from './bench'
import { layoutOf } from './layout'
import { Level, pickGuests, planGuest } from './plan'
import { defs, shop } from './scenery'
import { Stand } from './stand'
import { NIGHT_SHOP } from './tune'
import { wedding } from './wedding'

export default defineGame(async g => {
  g.defs(defs())
  g.background(shop)
  g.music(NIGHT_SHOP)
  const stand = new Stand(g)
  const offLayout = g.onLayout(() => { const { x, y, scale } = layoutOf(g).stand; stand.group.at(x, y); stand.group.scale = scale })
  g.tick(dt => stand.render(dt))
  const bench = new Bench(g, stand), level = new Level(g), veryFirst = !g.load('played', false)
  ;(globalThis as any).bench = bench
  let golden = 0
  for (const [turn, who] of pickGuests(g).entries()) {
    g.progress(turn, 4)
    const done = await bench.serve(planGuest(g, turn, who, level.wishes, veryFirst))
    level.after(done.gold, done.granted)
    if (done.gold) golden++
    await g.cheer()
  }
  g.save('played', true)
  g.progress(3, 4)
  offLayout()
  await wedding(g, stand, bench, golden === 3)
  g.finish()
})
