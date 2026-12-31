import { defineGame } from '../../kit'
import { Bridge } from './bridge'
import { makeSession, nextStep } from './logic'
import { Tune } from './music'
import { Speech } from './speech'
import { Station } from './station'

export default defineGame(async g => {
  // The game decides itself when somebody needs help, so the kit's clock for the ghost hand rests.
  g.hintAfter = Infinity
  g.music(null)
  const step = g.load('step', 1), lastPassenger = g.load('first', ''), first = !lastPassenger
  const plans = makeSession(g.rnd, { step, first, lastPassenger })
  g.save('first', plans[0].who)
  const speech = new Speech(g), tune = new Tune(g, () => speech.talking), station = new Station(g, speech, tune)
  let bridge: Bridge | null = null
  g.nextMove(() => (bridge ?? station).nextMove())
  g.onHelp(() => { (bridge ?? station).helped() })
  await station.play(plans, step, first)
  g.save('step', nextStep(step, station.unaided))
  g.progress(4, 5)
  bridge = new Bridge(g, speech, tune, station.left)
  station.fadeInto(bridge)
  await bridge.gone
  g.progress(5, 5)
  g.finish()
})
