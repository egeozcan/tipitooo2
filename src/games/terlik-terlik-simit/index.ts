import { defineGame } from '../../kit'
import { Finale, layFinale } from './finale'
import { GAP, OLD, SPAN, WET } from './layout'
import { L } from './lines'
import { Memory } from './memory'
import type { Kind } from './objects'
import { OwnStreet } from './opening'
import { OwnRoad } from './own'
import { preload, Round } from './round'
import { keyOf, makeTask } from './rules'
import { CAT_CELL, layOwn, layRound, nextCat, travel } from './show'
import { PATIENCE, World } from './world'

const ROUNDS = 3, BEADS = ROUNDS + 2
/** Cells from one road to the next. */
const STRIDE = SPAN + GAP

export default defineGame(async g => {
  const memory = new Memory(g), w = new World(g, memory), { roller, street, tray } = w
  const daft = g.rnd.shuffle(L.tipi.daft)
  let daftRoads = 0, helped = 0
  g.progress(0, BEADS)
  w.barrier.hide(); w.sluice.hide()

  const own = OwnStreet.exists(w) ? new OwnStreet(w, 0) : null
  if (own) { own.start(); w.scene = own; await own.visit() }

  for (let r = 0; r < ROUNDS; r++) {
    const step = memory.steps[r], base = r * STRIDE, fresh = memory.isFresh(step)
    const task = makeTask(step, { kinds: memory.kinds, rhymed: memory.session <= 2, fresh, last: memory.lastUnit(step), rnd: g.rnd })
    layRound(w, base, task.unit)
    // Older children find her on one of the old prints, where she hides what they want to read.
    nextCat(w, base + (memory.session >= 4 && step > 1 ? g.rnd.int(0, OLD - 1) : OLD + CAT_CELL))
    const round = new Round(w, task, base, { daftLine: () => daft[daftRoads++ % 2], onBack: r === 0 && own ? () => void visitStreet() : undefined })
    const visitStreet = async () => {
      if (!own || w.scene !== round) return
      w.scene = own; roller.parked = true; w.letGo()
      await own.back(); await own.visit(); await own.toWork()
      roller.parked = false; w.scene = round
      void g.instruct(L.tipi.goOn)
    }

    w.sluice.put(base + OLD)
    const change = () => { roller.rebuild(task.slots); tray.set(task.tray) }
    if (r === 0 && !own) { change(); roller.begin(base + OLD) } else await goTo(base, change)
    void w.barrier.close(base + OLD + WET)
    if (step === 1) for (let i = 0; i < 3; i++) w.jumpIn(i, 'terlik')
    else if (fresh) preload(w, task.unit)
    if (step === 5 && fresh) round.markHop()
    roller.parked = false
    w.scene = round
    w.patience = memory.session === 1 && r === 1 ? 2.5 : PATIENCE
    introduce(round)

    await round.play()
    memory.played(step, keyOf(task.unit))
    helped += round.helped ? 1 : 0
    g.progress(r + 1, BEADS)
    void g.cheer()
    await g.wait(0.35)
  }
  memory.roundsDone(helped)

  // The child's own road, for as long as it likes. The slipper is always in the crate: the finale begins with two of them.
  const ownBase = ROUNDS * STRIDE, others = g.rnd.sample(memory.kinds.filter(k => k !== 'terlik'), memory.gift ? 2 : 3)
  const kinds: Kind[] = [...(memory.gift ? [memory.gift] : []), ...g.rnd.shuffle<Kind>(['terlik', ...others])]
  layOwn(w, ownBase); nextCat(w, ownBase + OLD + CAT_CELL)
  await goTo(ownBase, () => { roller.rebuild(3); tray.set(kinds, memory.gift) })
  void w.barrier.close(ownBase + OLD + WET)
  const road = new OwnRoad(w, ownBase)
  w.scene = road; roller.parked = false; w.patience = PATIENCE
  const end = await road.play()
  g.progress(ROUNDS + 1, BEADS)

  const finale = new Finale(w, end)
  layFinale(w, end)
  await goTo(end, () => {})
  w.scene = finale
  await finale.play()
  g.progress(BEADS, BEADS)
  g.finish()

  /** Empty the drum and drive to the next road. `change` happens on the way. */
  async function goTo(base: number, change: () => void): Promise<void> {
    // Whoever takes hold of the machine on the way has to do it again when it has arrived.
    w.scene = { move: () => null, open: () => false, grabbed: () => false }
    roller.slots.forEach((_, i) => w.sendHome(i))
    g.after(0.5, change)
    await travel(w, base)
  }
  /** What Tipi or Dudu Hanım says to a new road, while the old prints hop one after the other. */
  function introduce(round: Round): void {
    const { step, fresh } = round.task, base = round.base
    const line = step === 1 ? L.tipi.push : memory.session === 1 && step === 2 ? L.tipi.plug : L.tipi.goOn
    if (step === 6 && fresh) { void g.say(L.dudu.small, { queue: true }); void g.instruct(line, { silent: true }) } else void g.instruct(line, { queue: step !== 1 })
    if (step === 5 && fresh) void g.say(L.tipi.hop, { queue: true })
    if (step === 1) { g.after(0.5, () => { if (!w.touches) void g.showHint() }); return }
    const before = w.touches
    for (let n = 0; n < SPAN - WET; n++) g.after(0.2 + n * 0.4, () => { if (w.touches === before) street.sing(base + (n < OLD ? n : n + WET)) })
  }
})
