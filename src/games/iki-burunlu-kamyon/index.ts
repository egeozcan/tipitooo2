import { defineGame } from '../../kit'
import { finale } from './finale'
import { Garage } from './garage'
import { WORKSHOP } from './music'
import { parade } from './parade'
import type { Double } from './vehicles'

export default defineGame(async g => {
  g.music(WORKSHOP)
  const shop = new Garage(g)
  await shop.run()

  const before = shop.saved.favs
  // Saved at once: whoever goes home from the parade finds the favourite again next time.
  const keep = (d: Double) => { shop.saved.favs = [d, ...before].slice(0, 2); shop.save() }
  const fav = await parade(g, shop.rung, () => shop.close(), keep)
  keep(fav)

  await finale(g, fav)
  g.progress(7, 7)
  g.finish()
})
