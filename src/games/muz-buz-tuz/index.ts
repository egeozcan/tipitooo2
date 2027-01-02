import { defineGame } from '../../kit'
import { FreeStage } from './free'
import { Guide } from './guide'
import { L } from './lines'
import { Memory } from './memory'
import { Round } from './round'
import { KANTO } from './sound'
import { World } from './world'

export default defineGame(async g => {
  const mem = new Memory(g), plan = mem.plan(), w = new World(g), guide = new Guide(w)
  let now: Round | FreeStage | null = null
  g.music(KANTO)
  g.nextMove(() => now?.move())

  // The curtain parts with yesterday's posters on it, and the blocks can be touched already.
  const first = plan[0].act.endings[0]
  w.curtain.hang(mem.data.posters.slice(1), mem.data.posters[0] ?? null)
  w.curtain.set(0)
  w.machine.open(first, plan[0].letters(first))
  g.after(mem.first ? 0.15 : 0.9, () => void w.curtain.raise(mem.first ? 0.7 : 0.9))

  for (const [i, p] of plan.entries()) {
    g.progress(i, 4)
    await (now = new Round(w, guide, mem, p)).play()
  }
  g.progress(3, 4)
  await (now = new FreeStage(w, guide, mem)).play()
  await w.say.cheer(L.tipi.guide.sticker)
  g.finish()
})
