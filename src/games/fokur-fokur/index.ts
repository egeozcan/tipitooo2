import { defineGame } from '../../kit'
import { finale } from './finale'
import { Kitchen } from './kitchen'
import { Lid } from './lid'
import { Sheep } from './people'
import { deal, keepPot, loadMemory, plan, puzzle, setLevel } from './recipes'
import { inventRound, newSoup, rascalRound, recipeRound } from './rounds'
import { MEADOW } from './tune'

/**
 * Fokur Fokur: a cauldron that cooks when it is stirred one way and un-cooks when it is stirred the other way.
 * `kitchen.ts` is the toy, `rounds.ts` and `finale.ts` give it goals, `recipes.ts` decides what is in the soup.
 */
export default defineGame(async g => {
  g.music(MEADOW)
  const k = new Kitchen(g), sheep = new Sheep(g, k.layers.meadow, k.layers.air, () => k.l), lid = new Lid(k)
  const memory = loadMemory(g), rounds = plan(memory), earlier = memory.pots
  k.extras.add(dt => sheep.update(dt))
  for (const [i, round] of rounds.entries()) {
    g.progress(i, rounds.length)
    if (i) await newSoup(k, i)
    if (round === 'one' || round === 'two') await rascalRound(k, sheep, deal(g, memory, round === 'one' ? 1 : 2), { opening: i === 0, teach: i === 0 && memory.sessions < 3 })
    else if (round === 'recipe') {
      const others = await recipeRound(k, puzzle(g, memory))
      if (others === 0) setLevel(g, memory, 1); else if (others >= 3) setLevel(g, memory, -1)
    } else {
      const recipe = await inventRound(k, lid, { sure: memory.sessions === 0 ? 'feather' : null })
      g.progress(rounds.length, rounds.length)
      keepPot(g, memory, recipe)
      await finale(k, lid, recipe, earlier)
    }
  }
  g.finish()
})
