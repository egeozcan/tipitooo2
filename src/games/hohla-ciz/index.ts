import { defineGame } from '../../kit'
import { Finale } from './finale'
import type { Kind } from './guest'
import { lineup } from './lineup'
import type { Reaction } from './reading'
import { Ride } from './ride'
import { Stop } from './stop'
import { PATTERNS } from './street'

/** One bus ride: three windows with stops, then the tunnel and the fireworks above the harbour. */
export default defineGame(async g => {
  const rides = g.load('rides', 0), seen = g.load<Kind[]>('seen', []), stops = lineup(rides, seen, g.rnd)
  const ride = new Ride(g, rides, Ride.route(g)), used = new Set<Reaction>(), patterns = g.rnd.shuffle(PATTERNS)
  ride.bus.load(g.load<string[]>('cards', []))
  ride.snd.music('ride')
  for (const [w, kinds] of stops.entries()) {
    g.progress(w, 4)
    await ride.drawWindow(w, kinds)
    await new Stop(ride, kinds, used, patterns).run()
    g.save('seen', [...new Set([...g.load<Kind[]>('seen', []), ...kinds])])
  }
  g.progress(3, 4)
  await ride.drawWindow(3, [])
  g.save('rides', rides + 1)
  await new Finale(ride).run()
  g.progress(4, 4)
  g.finish()
})
