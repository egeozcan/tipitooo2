import type { Game } from '../../kit'
import type { Board, Placed } from './board'
import { Dealer } from './deals'
import { Hints, patienceAt, QUICK, type Help, type Patience } from './hints'
import type { LastTray } from './last-tray'
import { L } from './lines'
import { LOOKS, type Kind } from './nut-art'
import type { Catch } from './props'
import { moodsOf, Solver, WAITING } from './rules'
import type { Shop } from './shop'
import type { Talk } from './speech'

/** What the device remembers between visits. */
export interface Memory {
  /** Finished rounds 1–4 so far. */
  visits: number
  /** How many of the six pistachios this child has met. */
  met: number
  /** Difficulty of the later visits, 1 … 3. */
  step: number
  deals: string[]
}
export const remember = (g: Game): Memory => ({ visits: 0, met: 2, step: 1, deals: [], ...g.load<Partial<Memory>>('memory', {}) })

export interface Stage { g: Game; board: Board; shop: Shop; talk: Talk; hints: Hints; last: LastTray | null; memory: Memory }
interface Round {
  nuts: Placed[]
  mode?: 'night'
  /** None yet: somebody else is still to come. */
  solver?: Solver
  /** Places on the counter, if not as many as there are nuts waiting. */
  slots?: number
  patience: Patience
  /** Spoken when the round begins. */
  say: () => void
  /** What Tipi repeats for this round. */
  line: string
  always?: boolean
}
const WAIT = { seat: WAITING }
const solver = (nuts: { kind: Kind }[]) => new Solver(nuts.map(n => n.kind), 'day')
/** A task of this round, said after whoever is talking, unless the child has done it by then. */
const ask = ({ board, talk }: Stage, line: string, kinds: Kind[] = [], more = () => true): void =>
  talk.task(line, kinds, { after: true, still: () => board.open && more() })

/** Rounds 1–4. Resolves false when the child opened the tray of the last visit instead. */
export async function story(s: Stage): Promise<boolean> {
  const { g, board, shop, hints, last, memory } = s, later = memory.visits > 0
  const help: Help[] = [], rounds = later ? laterRounds(s) : firstRounds(s)
  for (let i = 0; i < 4; i++) {
    g.progress(i, 5)
    const r = rounds[i]()
    board.locked = true
    board.deal(r.nuts, r.mode ?? 'day', { solver: r.solver, slots: r.slots })
    if (r.mode === 'night') { shop.setNight(true); shop.jars[i].nightcap(true); g.music('night') } else if (shop.night) { shop.setNight(false); g.music('bouncy'); g.musicLevel(0.6) }
    board.locked = false
    hints.start(r.patience, r.line, r.always)
    r.say()
    if (i === 0 && !later) { if (!(await firstLesson(s))) return false }
    if (i === 2 && !later) await badnessOfBadem(s)
    if (!(await solved(s))) return false
    if (i === 1 || i === 3) help.push(hints.help)
    await payoff(s, i)
    if (i < 3 && last?.chosen) return false
  }
  // Up only for two trays solved without the hand, down only for two that needed it in spite of trying.
  const way = help.every(h => h === 'none') ? 1 : help.every(h => h === 'asked') ? -1 : 0, step = later ? Math.max(1, Math.min(3, memory.step + way)) : 1
  Object.assign(memory, { visits: memory.visits + 1, met: Math.min(LOOKS.length, memory.met + (later ? 1 : 0)), step })
  g.save('memory', memory)
  g.progress(4, 5)
  // Carried here at this very moment? Then let it arrive.
  const latest = g.clock.now + 1.5
  if (last?.sprite.held) await g.until(() => !last.sprite.held || g.clock.now > latest)
  return !last?.chosen
}
async function solved({ g, board, last }: Stage): Promise<boolean> {
  await g.until(() => board.solved || !!last?.chosen)
  return !last?.chosen
}

/**
 * The tray plays itself, its laugh flies into the next jar, and Ceviz Dede gets a little weaker. The next nuts hop in
 * while he speaks, after about 2 s. Nothing of it stands in the way of a child who puts last visit's tray here now.
 */
async function payoff(s: Stage, i: number): Promise<void> {
  const { g, board, shop, hints, last, memory } = s, night = board.mode === 'night', what: Catch = night ? 'snore' : 'laugh'
  hints.stop()
  board.locked = true
  g.hit()
  if (night) void board.tray.cradle(1.8)
  void board.play(1.6)
  const pause = (sec: number) => { const end = g.clock.now + sec; return g.until(() => g.clock.now >= end || !!last?.chosen) }
  await pause(1.1)
  if (last?.chosen) return
  void shop.collect(i, what)
  await pause(0.2)
  board.tray.dim(true)
  await pause(0.3)
  if (!last?.chosen) await shop.weaken(i, memory.visits === 0)
  board.tray.dim(false)
}

// ------------------------------------------------------------------------------------------ first visit

function firstRounds(s: Stage): (() => Round)[] {
  const t = L.tipi, round = (nuts: Placed[], line: string, named: Kind[], o: Partial<Round> = {}): Round =>
    ({ nuts, solver: solver(nuts), patience: QUICK, line, say: () => ask(s, line, named), ...o })
  return [
    () => round([{ kind: 'fistik', look: 0, seat: 0 }, { kind: 'leblebi', ...WAIT }], t.first, [], { say: () => {} }),
    () => round([{ kind: 'ceviz', seat: 1 }, { kind: 'leblebi', ...WAIT }, { kind: 'leblebi', ...WAIT }], t.ceviz, ['ceviz']),
    () => round([{ kind: 'fistik', look: 0, seat: 3 }, { kind: 'fistik', look: 1, seat: 4 }], t.asleep, [], { solver: undefined, slots: 1, say: () => {} }),
    // Fındık already sits, but far away: the habit of round 1 (Leblebi beside her) only brings tears.
    () => round([{ kind: 'kestane', seat: 0 }, { kind: 'findik', seat: 5 }, { kind: 'leblebi', ...WAIT }], t.kestane, ['kestane', 'findik']),
  ]
}
/** Round 1: one sure drop, the long first fight, then a second pistachio who heard nothing. */
async function firstLesson(s: Stage): Promise<boolean> {
  const { g, board, hints, talk, last } = s, t = L.tipi
  board.allowed = [1, 3]
  board.slowFight = true
  g.after(0.9, () => { talk.task(t.first, ['leblebi'], { still: () => board.open }); if (!board.held) void g.showHint() })
  await g.until(() => board.nuts[0].mood === 'laugh' || !!last?.chosen)
  if (last?.chosen) return false
  hints.stop()
  talk.tell(t.cracked)
  await g.wait(1.3)
  const second: Placed = { kind: 'fistik', look: 1, seat: 5 }, all: Placed[] = [{ kind: 'fistik', seat: 0 }, { kind: 'leblebi', seat: 1 }, second]
  board.allowed = null
  board.solver = solver(all)
  board.bring(second)
  g.after(0.6, () => talk.tell(L.fistik.missed))
  await g.wait(0.75)
  hints.start(QUICK, t.join)
  g.after(1.6, () => { ask(s, t.join); if (!board.held) void g.showHint() })
  return true
}
/**
 * Round 3: Badem leaps in between two wide-awake pistachios, yawns, and both doze off. Leblebi lands on the counter at
 * that very moment and no earlier, for whoever does at once what worked twice must not miss that yawns are catching.
 */
async function badnessOfBadem(s: Stage): Promise<void> {
  const { g, board, shop, hints } = s
  /** Everybody sleeps in `sec` seconds from now. */
  const dozing = (sec = 0) => board.nuts.every(n => n.kind === 'leblebi' || n.mood === 'sleep' || (n.going === 'sleep' && n.until <= g.clock.now + sec))
  await g.wait(0.55)
  shop.up(0.25)
  // Between the two, or wherever her yawn reaches both, should the child have moved them.
  const free = [1, 0, 2, 4, 3, 5].filter(h => !board.at(h)), all: Kind[] = [...board.nuts.map(n => n.kind), 'badem']
  const badem = board.bring({ kind: 'badem', seat: free.find(h => moodsOf(all, [...board.places, h], 'day').every(m => m === 'sleep')) ?? free[0] })
  await g.wait(0.5)
  board.spread([badem])
  const latest = g.clock.now + 2.2
  await g.until(() => dozing(0.45) || g.clock.now > latest)
  board.bring({ kind: 'leblebi', ...WAIT })
  board.solver = solver(board.nuts)
  hints.start(QUICK, L.tipi.asleep)
  await g.wait(0.5)
  ask(s, L.tipi.asleep, ['leblebi'], dozing)
}

// ------------------------------------------------------------------------------------------ later visits

function laterRounds(s: Stage): (() => Round)[] {
  const { g, board, talk, memory } = s, t = L.tipi, { step, met } = memory
  // Each visit brings one pistachio nobody has seen before; when all have been met, a random one is the guest.
  const guest = met < LOOKS.length ? met : g.rnd.int(0, LOOKS.length - 1), known = Array.from({ length: met }, (_, i) => i).filter(i => i !== guest)
  const dealer = new Dealer(g.rnd, [...known, guest], memory.deals), patience = patienceAt(step)
  const round = (deal: { nuts: Placed[]; solver: Solver }, line: string, o: Partial<Round> = {}): Round => ({ ...deal, patience, line, say: () => ask(s, line), ...o })
  return [
    () => { const [a, b] = g.rnd.shuffle(known); return round(dealer.chain(step, [guest, a, b]), t.newcomer, { patience: QUICK, say: () => g.after(0.7, () => ask(s, t.newcomer)) }) },
    () => round(dealer.dealt(step, memory.visits === 1), t.dealt),
    () => round(dealer.bedtime(step), t.twoSleepers, { mode: 'night', always: true, say: () => { ask(s, t.night); talk.remember(t.twoSleepers); g.after(4.5, () => ask(s, t.twoSleepers, ['leblebi'], () => board.mode === 'night')) } }),
    () => round(dealer.leblebiLast(step), t.last, { always: true }),
  ]
}
