import { defineGame } from '../../kit'
import { Building } from './build'
import { finale } from './finale'
import type { LumpId } from './lumps'
import { Play } from './play'
import { plasterRain, remembered, rounds } from './rounds'

export default defineGame(async g => {
  const p = new Play(g), tower = g.load<LumpId[]>('tower', [])
  g.nextMove(() => p.hint())
  p.beat.play()
  plasterRain(p)
  const total = tower.length ? 3 : 5
  // Whoever has built a tower before finds it again; everybody else learns to whip first.
  if (tower.length) await remembered(p, tower, total); else await rounds(p, total)

  g.progress(total - 2, total)
  g.earn()
  const building = new Building(p, !tower.length)
  building.start()
  const dir = await building.end
  g.progress(total - 1, total)
  await finale(p, dir, building.best, () => building.dream.end())
  g.progress(total, total)
  g.finish()
})
