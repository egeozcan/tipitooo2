import { defineGame } from '../../kit'
import { Finale } from './finale'
import { Hall } from './hall'
import { NEW, Planner, type Saved } from './plan'
import { Round, type Today } from './rounds'

export default defineGame(async g => {
  const saved: Saved = { ...NEW, ...g.load<Partial<Saved>>('saved', {}) }
  const today: Today = { saved, planner: new Planner(g, saved), restored: [], hung: false }
  const h = new Hall(g)
  g.hintAfter = 6
  if (saved.pose) h.gallery.put(saved.pose)
  g.progress(0, 4)
  for (let n = 0; n < 4; n++) await new Round(h, n, today).play()
  await new Finale(h, today).play()
})
