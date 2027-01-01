import { defineGame } from '../../kit'
import { finale } from './finale'
import { Garage } from './garage'
import { WORKSHOP } from './music'
import { parade } from './parade'

export default defineGame(async g => {
  g.music(WORKSHOP)
  const shop = new Garage(g)
  await shop.run()

  const fav = await parade(g, shop.rung, () => shop.close())
  shop.saved.favs = [fav, ...shop.saved.favs].slice(0, 2)
  shop.save()

  await finale(g, fav)
  g.progress(7, 7)
  g.finish()
})
