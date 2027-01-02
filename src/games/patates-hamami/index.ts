import { defineGame, type Game } from '../../kit'
import { Bath } from './bath'
import { Hints } from './hints'
import { L } from './lines'
import { playground } from './playground'
import { potatoDefs } from './potato-art'
import { playRound, type RoundResult } from './rounds'
import { firstRound, secondRound, thirdRound, type Last, type Puzzle } from './rules'
import { SLEEPY } from './sound'

const TOP_LEVEL = 4

export default defineGame(async g => {
  g.defs(potatoDefs())
  g.music(SLEEPY)
  const level = g.load<number>('level', 1), veryFirst = !g.load<boolean>('played', false)
  const bath = new Bath(g), hints = new Hints(bath)
  const last: Last[] = [], results: RoundResult[] = []
  const puzzles = [firstRound(g.rnd, level, last, veryFirst), secondRound(g.rnd, level, last), thirdRound(g.rnd, level, last)]

  for (const [index, puzzle] of puzzles.entries()) {
    g.progress(index, 4)
    if (index) await bath.scene.steam(() => stage(bath, puzzle, index)); else stage(bath, puzzle, index)
    if (puzzle.spares.length) bath.setSpares(puzzle.spares)
    results.push(await playRound(bath, hints, { puzzle, index, level, line: lineFor(index, level, puzzle, veryFirst), first: veryFirst && !index }))
    g.save('played', true)
  }
  g.progress(3, 4)
  settleLevel(g, level, results)
  await playground(bath, hints, puzzles[2].spares, results.every(r => r.star))
  g.finish()
})

/** Everybody in place for one round, nobody else to be seen. */
function stage(bath: Bath, puzzle: Puzzle, index: number): void {
  const cast = bath.g.rnd.sample(bath.potatoes, puzzle.crew.length)
  for (const p of bath.potatoes) p.sprite.visible = false
  bath.crew = cast
  puzzle.crew.forEach((o, i) => cast[i].cast(puzzle.doors[i], o.muddy, o.wears))
  bath.setRopes(puzzle.ropes)
  bath.scene.watch(index)
}

function lineFor(index: number, level: number, puzzle: Puzzle, veryFirst: boolean): string {
  const { rule } = puzzle.ropes[puzzle.plan.rope]
  if (index === 0) return rule.kind === 'pair' ? L.tipi.both : rule.kind === 'not' ? L.tipi.crossed : veryFirst ? L.tipi.start : L.tipi.again
  // "What are they all wearing?" would mislead when the answer is what they are not wearing.
  if (index === 1) return rule.kind === 'not' ? L.tipi.oneRope : L.tipi.share
  return level === 1 ? L.tipi.dress : rule.kind === 'not' ? L.tipi.stayUp : L.tipi.oneRope
}

/** Up when rounds 2 and 3 were both solved in one pull without being shown; down after two sessions with neither. */
function settleLevel(g: Game, level: number, [, second, third]: RoundResult[]): void {
  const dry = second.star || third.star ? 0 : g.load<number>('dry', 0) + 1
  const up = second.star && third.star && !second.helped && !third.helped
  g.save('level', Math.max(1, Math.min(TOP_LEVEL, level + (up ? 1 : dry >= 2 ? -1 : 0))))
  g.save('dry', dry >= 2 ? 0 : dry)
}
