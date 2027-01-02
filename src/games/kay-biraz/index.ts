import { defineGame } from '../../kit'
import { finale } from './finale'
import { House } from './house'
import { L } from './lines'
import { Guests } from './mixes'
import { PARLOUR } from './sound'
import { goodbye, nextLevel, visitA, visitB, visitC } from './visits'

export default defineGame(async g => {
  const who = new Guests(g), h = new House(g, who.level)
  g.music(PARLOUR)
  g.progress(0, 6)
  await visitA(h, who)
  await goodbye(h, who, L.babaanne.kitchen, h.level)

  g.progress(1, 6)
  const b = await visitB(h, who), before = h.level
  who.level = nextLevel(before, b)
  g.progress(3, 6)
  // The rule turned around, for a child who has just mastered both rounds at the top level: the sofa
  // is stuck at its length, and the guests have to be made to fit it. Nobody leaves for that.
  const turned = before === 3 && b.every(o => o === 'first') && h.sofa.n >= 5 && g.load('turnNext', true)
  // She hangs it up while she says so.
  if (!turned) { h.room.setLace(true); await goodbye(h, who, L.babaanne.lace, who.level) }
  const c = await visitC(h, who, turned)
  who.level = nextLevel(h.level, c)

  g.progress(5, 6)
  await finale(h)
  g.progress(6, 6)
  g.finish()
})
