import { defineGame, type Pt } from '../../kit'
import { babyWins, lastLick, shareOut } from './finale'
import { foolTheMaster } from './master'
import { teaseTheQueue } from './queue'
import { playAct, programme } from './rounds'
import { CHURN } from './sound'
import { World } from './world'

export default defineGame(async g => {
  g.music(CHURN)
  const visit = g.load('visits', 0) + 1, tricks = g.load<Pt[][]>('tricks', [])
  const w = new World(g)
  for (const [i, acts] of programme(w, visit, tricks).entries()) {
    g.progress(i, 5)
    if (!acts) { await foolTheMaster(w, visit); continue }
    for (const [k, a] of acts.entries()) await playAct(w, a, { opening: !i && !k, first: visit === 1 && !i && !k, stay: acts.length > 1 && a.cast.length > 1 && !k, closing: k === acts.length - 1 })
  }
  g.progress(4, 5)
  g.save('visits', visit)
  const trick = await teaseTheQueue(w)
  await babyWins(w, trick)
  await shareOut(w)
  g.progress(5, 5)
  await lastLick(w)
  g.finish()
})
