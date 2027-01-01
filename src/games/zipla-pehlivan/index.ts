import { defineGame } from '../../kit'
import { deal, FIRST, nameOf } from './plan'
import { openPlay } from './open'
import { playRound } from './rounds'
import { Show } from './show'
import type { Shape } from './shapes'

/** Wrestlers on a wheel of dough. First visit: one shape per round. Later: three dealt rounds. Always: a night of free play. */
export default defineGame(async g => {
  const visit = g.load('visits', 0), rounds = visit ? deal(g.rnd, visit, g.load<string[]>('deal', [])) : FIRST
  const show = new Show(g, visit), total = rounds.length + 1
  show.hook.hang(g.load<(Shape | null)[] | null>('baked', null))
  let clean = 0, fresh = Promise.resolve()
  for (const [i, round] of rounds.entries()) {
    g.progress(i, total)
    if (i) show.sky(i * (4 / total))
    await playRound(show, round, { index: i, last: i === rounds.length - 1, twist: visit >= 5 && i === 2 && clean === 2, fresh })
    // Şaziye only cracks once the payoff has landed, and everybody turns to see it.
    fresh = show.smooth(0.6)
    if (visit && !show.messes) { show.watch(() => show.saziye.sprite, 1.6); void show.saziye.crack(++clean) }
  }
  await fresh
  if (visit) g.save('deal', rounds.map(nameOf))
  g.progress(rounds.length, total)
  g.save('visits', visit + 1)
  g.earn()
  await openPlay(show)
  g.progress(total, total)
  g.finish()
})
