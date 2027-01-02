import { defineGame } from '../../kit'
import { Feast } from './feast'
import { Journey } from './journey'
import { Palace } from './palace'
import { Ride } from './ride'
import { load, rooms } from './saved'

export default defineGame(async g => {
  const saved = load(g), plans = rooms(g, saved)
  const w = new Palace(g), r = new Ride(w), journey = new Journey(w, r, saved)
  w.sound.court()
  // The child's last muddle opens the next visit.
  if (saved.muddle) {
    const last = new Feast(w, r, saved, { muddle: saved.muddle })
    w.enter(last)
    await last.opening()
  }
  await journey.play(plans, !!saved.muddle)
  const feast = new Feast(w, r, saved, { treat: journey.exact === plans.length - 1 })
  await journey.travel(feast)
  await feast.play()
  g.finish()
})
