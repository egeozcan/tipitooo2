import { defineGame, type Rnd } from '../../kit'
import { EVERYBODY, type Who } from './cast'
import { House } from './house'
import { Landing, type Memory, type Visit } from './landing'
import { Party } from './party'
import { P } from './palette'
import { PAPERS, type DoorKind } from './scenery'

/** Each neighbour's door goes with what they wear. */
const DOORS: Record<Who, readonly [DoorKind, string]> = {
  kamil: ['wood', P.mustard], hacer: ['metal', P.cobalt], orhan: ['tiny', P.leaf], tahsin: ['wood', P.teal], belma: ['glass', P.raspberry], ikizler: ['metal', P.plum],
}
/** Four of the six, in the order of their doors: Kâmil is always first, the tiny door is never first nor last. */
function invited(bag: readonly Who[], rnd: Rnd): { four: Who[]; bag: Who[] } {
  let left = [...bag]
  const four: Who[] = []
  while (four.length < 4) {
    if (!left.length) left = rnd.shuffle(EVERYBODY.filter(w => !four.includes(w)))
    four.push(left.shift()!)
  }
  const rest = four.filter(w => w !== 'kamil' && w !== 'orhan')
  const line = four.includes('kamil') ? (['kamil', ...rest] as Who[]) : rest
  if (four.includes('orhan')) line.splice(rnd.int(1, 2), 0, 'orhan')
  return { four: line, bag: left }
}

export default defineGame(async g => {
  const firstVisit = !g.load('visited', false)
  const drawn = firstVisit ? { four: ['kamil', 'hacer', 'orhan', 'tahsin'] as Who[], bag: ['belma', 'ikizler'] as Who[] } : invited(g.load<Who[]>('bag', []), g.rnd)
  const { four } = drawn
  const memory: Memory = {
    step: g.load('step', 1), lastStep: 1, firstVisit, secret: g.load<number[] | null>('secret', null), said: new Set(), drums: false,
    saveStep: () => g.save('step', memory.step),
  }
  const lastChick = g.load<Who | ''>('chick', ''), chick: Who = firstVisit ? 'orhan' : g.rnd.pick(four.filter(w => w !== lastChick))

  const house = new House(g, g.load('lean', 3))
  // The tiny door has its bumps on the wall: not among rings that look just like bumps that have been knocked.
  const papers = [...PAPERS], rings = papers.findIndex(p => p.kind === 'dots')
  if (DOORS[four[rings]][0] === 'tiny') papers.push(...papers.splice(rings, 1))
  const visits = four.map((who, round): Visit => ({ who, kind: DOORS[who][0], color: DOORS[who][1], paper: papers[round], round }))
  g.progress(0, 5)
  let floor = new Landing(g, house, visits[0], memory)
  house.enter(floor)
  for (let round = 0; round < 3; round++) {
    const next = new Landing(g, house, visits[round + 1], memory)
    await floor.play(next)
    // Whoever leaves at the very first door has not really been here yet.
    if (round === 0) { g.save('visited', true); g.save('bag', drawn.bag); g.save('chick', chick) }
    g.progress(round + 1, 5)
    floor = next
  }
  const party = new Party(g, house, g.rnd.shuffle(four), memory, !firstVisit && g.rnd.chance(0.5), chick)
  await floor.play(party)
  g.progress(4, 5)
  await party.play()
})
