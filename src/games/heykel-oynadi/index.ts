import { defineGame } from '../../kit'
import { STATUES } from './cast'
import type { Snapshot } from './figure'
import { Finale } from './finale'
import { Hall } from './hall'
import { L } from './lines'
import { dressed, NEW, Planner, type Saved } from './plan'
import { Round, type Today } from './rounds'

/** Poses with both arms alike that nobody has found yet, for faint outlines in the empty frames. */
function missingSecrets(saved: Saved): Snapshot[] {
  const notches = [0, 1, 2] as const
  return notches.flatMap(arm => notches.filter(leg => !saved.secrets.includes(L.tipi.secret[arm][leg])).map(leg => dressed(STATUES[(arm + leg) % 4], { armL: arm, armR: arm, leg, head: 1 })))
}

export default defineGame(async g => {
  const saved: Saved = { ...NEW, ...g.load<Partial<Saved>>('saved', {}) }
  const today: Today = { saved, planner: new Planner(g, saved), restored: [], hung: false }
  const h = new Hall(g)
  g.hintAfter = 6
  if (saved.pose) h.gallery.put(saved.pose)
  if (saved.sessions) h.gallery.hint(missingSecrets(saved))
  g.progress(0, 4)
  for (let n = 0; n < 4; n++) await new Round(h, n, today).play()
  await new Finale(h, today).play()
})
