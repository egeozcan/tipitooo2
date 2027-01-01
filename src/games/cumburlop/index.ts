import { defineGame } from '../../kit'
import { Beach } from './beach'
import { isPlain, LAST_STEP, makePuzzle, ownPuzzle, PICS, worthKeeping, type Hook, type Puzzle } from './plan'
import { playPuzzle, type Gag } from './puzzle'
import { DIVERS } from './rig'
import { playShow } from './show'

export default defineGame(async g => {
  // Three puzzles and the show. "Again" is the child's own puzzle and the show.
  const rounds = g.session ? 1 : 3, b = new Beach(g)
  b.total = rounds + 1
  let step = Math.max(1, Math.min(LAST_STEP, g.load('step', 1)))

  /** The sheets of an earlier show. Until somersaults and bare hooks have been taught, only a plan without them. */
  const own = (): Puzzle | null => {
    const plan = g.load<Hook[] | null>(step > 5 ? 'own' : 'ownPlain', null)
    return Array.isArray(plan) && plan.length === 3 && plan.every(h => h === null || PICS.includes(h)) && worthKeeping(plan) && (step > 5 || isPlain(plan)) ? ownPuzzle(plan, g.rnd) : null
  }
  const puzzle = (round: number): Puzzle => {
    const mine = round === 0 ? own() : null
    if (mine) return mine
    const seen = g.load('ahead', 0), kind = step === LAST_STEP && seen ? g.rnd.int(8, LAST_STEP) : step
    if (kind === LAST_STEP) g.save('ahead', seen + 1)
    return makePuzzle(kind, g.rnd, seen)
  }

  let gags = g.load('gags', 0)
  for (let round = 0; round < rounds; round++) {
    g.progress(round, rounds + 1)
    const z = puzzle(round), gag = (gags < 3 ? gags : g.rnd.int(0, 2)) as Gag
    // Tipi's very first line names Nine, so she stays on the board as long as it is needed.
    // And Halit cannot dive while he stands beside the muddle he made.
    const turn = DIVERS[(round + g.session) % 3], who = z.step === 1 ? 'nine' : z.step === 9 && turn === 'halit' ? 'topac' : turn
    const { help } = await playPuzzle(b, z, who, gag, round === 0)
    g.save('gags', ++gags)
    if (z.step && help < 2 && step < LAST_STEP) g.save('step', ++step)
  }
  g.progress(rounds, rounds + 1)
  await playShow(b, g.session ? g.session + 1 : 0)
  g.finish()
})
