import { defineGame } from '../../kit'
import { Board } from './board'
import { finale } from './finale'
import { freePlay, type OwnTray } from './free-play'
import { Hints } from './hints'
import { LastTray } from './last-tray'
import { Shop } from './shop'
import { Talk } from './speech'
import { remember, story } from './story'

export default defineGame(async g => {
  const talk = new Talk(g), shop = new Shop(g, talk), board = new Board(g, talk), hints = new Hints(g, board, talk), memory = remember(g)
  shop.raise()
  g.music('bouncy')
  g.musicLevel(0.6)
  board.onDrop = d => hints.dropped(d)
  board.onGrab = () => shop.up(0.2)
  const own = g.load<OwnTray | null>('own', null)
  const last = own ? new LastTray(g, board, own, () => {}) : null
  const stage = { g, board, shop, talk, hints, last, memory }

  const told = await story(stage)
  hints.stop()
  if (told) last?.leave()
  await freePlay(stage, told ? null : own)
  await finale(stage)
  g.finish()
})
