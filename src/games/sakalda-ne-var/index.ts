import { defineGame } from '../../kit'
import { arrival, chase } from './dolmus'
import { Play } from './play'
import { keep, planVisit, remember } from './plan'
import { portraitArt } from './portrait'
import { frameArt } from './props'
import { ringing } from './ringing'
import { scenery } from './scenery'
import { Shop } from './shop'
import { BRUSHES } from './sound'
import { wishRound } from './wishes'

const TOTAL = 6

export default defineGame(async g => {
  const memory = remember(g), visit = planVisit(g, memory)
  const shop = new Shop(g, g.background(scenery)), { nest } = shop
  g.music(BRUSHES)

  // Dede comes back with the hair he left with, and his last portrait hangs on the wall.
  if (memory.style) {
    shop.hair.wear(memory.style); shop.hair.lining = 1
    shop.portrait = portraitArt(shop.hair, memory.curls, memory.shown)
    shop.frame.draw(frameArt(shop.portrait))
  }
  shop.onFrame = () => { void shop.frame.wobble(14); g.sfx('ding', { pitch: 0.8 }) }
  for (const p of visit.items) nest.add(p.id, p.which, p)
  if (visit.mice) nest.add('mice', 0, visit.mice)
  if (visit.first) { const wheel = nest.find('bike')!; wheel.easy = true; nest.show(wheel, false, true) }

  // One beard: everything is in it from the start and stays where it is until it is pulled.
  const clean: boolean[] = []
  for (const [i, wish] of visit.wishes.entries()) {
    g.progress(i, TOTAL)
    clean.push(await wishRound(shop, wish, { opening: i === 0 && visit.first, first: visit.first, last: i === visit.wishes.length - 1 }))
  }
  g.progress(3, TOTAL)
  await ringing(shop, visit.phone ?? visit.items.find(p => !nest.find(p.id)) ?? { x: 0, y: 255 })
  g.progress(4, TOTAL)
  await chase(shop, visit.fast)
  let play: Play | null = null
  const guest = await arrival(shop, visit.passenger, () => play?.peek())
  g.progress(5, TOTAL)
  // This is a visit, however the child leaves from here on: most just press the home button. The beard is empty now; what the portrait on the wall shows stays true until the hair is combed anew.
  memory.visits++; memory.hidden = []
  memory.passenger = visit.passenger; memory.sharp = clean[1] && clean[2]
  keep(g, memory)

  play = new Play(shop, guest, memory)
  await play.end
  g.progress(TOTAL, TOTAL)
  g.finish()
})
