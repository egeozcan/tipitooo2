import { defineGame } from '../../kit'
import { makeDeal } from './deck'
import { horns, relief } from './finale'
import { L } from './lines'
import { flush, strip, tea, teaForAll } from './scenes'
import { Voyage } from './voyage'
import { berths, TIPSY, World } from './world'

const ROUNDS = 5

/** The captain sits in the loo without paper, so the ferry sails in circles until a child has shoved him some. */
export default defineGame(async g => {
  const w = new World(g, berths(g, g.load('sessions', 0) === 0)), voyage = new Voyage(w), { mem } = w
  const deal = (round: number) => makeDeal(round, { sessions: mem.sessions, frames: mem.frames, last: mem.last }, g.rnd)
  const jokes = mem.sessions ? g.rnd.shuffle([0, 1, 2] as const) : ([0, 1, 2] as const)
  g.music(TIPSY)

  g.after(0.5, () => w.say.aside(L.kaptan.loo))
  for (let round = 0; round < ROUNDS - 1; round++) {
    g.progress(round, ROUNDS)
    const arriving = voyage.sail(round, deal(round))
    if (round) w.paintRing()
    g.after(round ? 0.5 : 0.6, () => w.say.round(L.tipi.round[round]))
    const paper = await arriving
    w.say.drop()
    void w.ship.zoom('deck')
    w.trail.whipAway({ x: w.ship.l.window.x, y: 0 })
    await strip(w, paper.prints, round ? 1 : 1.9)
    await flush(w, paper)
    if (round < ROUNDS - 2) await tea(w, jokes[round])
  }
  const feast = deal(ROUNDS - 1)
  await teaForAll(w, feast)
  g.progress(ROUNDS - 1, ROUNDS)
  const arriving = voyage.sail(ROUNDS - 1, feast)
  g.after(0.3, () => w.say.round(L.tipi.round[ROUNDS - 1]))
  const paper = await arriving
  w.say.drop()
  g.progress(ROUNDS, ROUNDS)
  await relief(w, paper, voyage.unbroken)
  await horns(w)
  g.finish()
})
