import { Bell, Gull, Tray, type Goal } from './goals'
import { harms, Helper } from './hints'
import { L } from './lines'
import { order, type Round, type Seat } from './plan'
import { sail, squeal } from './rides'
import type { Rider } from './rider'
import type { Shape } from './shapes'
import type { Show } from './show'
import type { Lump } from './wheel'

/** Hops into place from wherever he was, bucket and all. */
async function hopTo(show: Show, r: Rider, seat: number, d = 0.55): Promise<void> {
  const from = { x: r.home.x + r.off.x, y: r.home.y + r.off.y }
  r.seat = seat
  const dx = from.x - r.home.x, dy = from.y - r.home.y
  if (Math.hypot(dx, dy) < 2) return
  const t = { n: 1 }
  r.off.x = dx; r.off.y = dy
  await show.g.tween(t, { n: 0 }, { d, ease: 'linear', onUpdate: () => { r.off.x = dx * t.n; r.off.y = dy * t.n - Math.sin(t.n * Math.PI) * 190; r.off.rot = Math.sin(t.n * Math.PI) * 10 * Math.sign(dx) } })
  r.off.x = r.off.y = r.off.rot = 0
  r.kick(-560); show.g.sfx('thud', { pitch: 1.2 }); show.g.sfx('squeak', { pitch: 0.8, vol: 0.5 })
  r.puppet.stretch.y = 0.75; void show.g.tween(r.puppet.stretch, { y: 1 }, { d: 0.6, ease: 'elastic' })
}
/** Comes in from the side. */
export function enter(show: Show, who: Seat['who'], seat: number, side = seat === 0 ? -1 : 1): Rider {
  const r = show.addRider(who, seat), { g } = show
  r.off.x = side > 0 ? g.view.x + g.view.w + 140 - r.home.x : g.view.x - 140 - r.home.x; r.off.y = 60
  r.tick(0, 0, 0)
  g.sfx('whoosh', { vol: 0.5 })
  void hopTo(show, r, seat, 0.75)
  return r
}
async function exit(show: Show, r: Rider): Promise<void> {
  const { g } = show, side = r.home.x < g.W / 2 ? -1 : 1, t = { n: 0 }
  r.busy = true
  const far = side > 0 ? g.view.x + g.view.w + 160 - r.home.x : g.view.x - 160 - r.home.x
  await g.tween(t, { n: 1 }, { d: 0.7, ease: 'linear', onUpdate: () => { r.off.x = far * t.n; r.off.y = t.n * 160 - Math.sin(t.n * Math.PI) * 260; r.off.rot = side * t.n * 60 } })
  show.dropRider(r)
}
function wishFor(show: Show, r: Rider, s: Seat): void {
  if (!s.wish) return
  const goal: Goal = s.wish === 'gull' ? new Gull(show, r, s.need ?? 1) : s.wish === 'tray' ? new Tray(show, r, s.need ?? 1) : new Bell(show, s.wish === 'high', r)
  show.goals.push(goal)
}

export interface Turn {
  index: number
  /** The night comes next, and nobody has to change seats for it. */
  last: boolean
  /** For children who know it all: somebody changes his mind once his bell has rung. */
  twist: boolean
  /** The dough of the last round is smooth again. */
  fresh: Promise<void>
}
/** One round from fresh dough to payoff. */
export async function playRound(show: Show, round: Round, { index, last, twist, fresh }: Turn): Promise<void> {
  const { g } = show, first = show.visit === 0, helper = new Helper(show)
  show.met = round.met; show.messes = 0; show.misses = 0; show.lastLit = null
  show.lullaby = first && index === 2
  const turned = (round.reversed ? -1 : 1) !== show.dir
  show.dir = round.reversed ? -1 : 1
  show.pinTo(show.dir)
  await Promise.all([seatAll(show, round, index, first && index === 0), fresh])
  show.live = true

  // Help comes after a try: first the ghost hand points, the second time it takes the dough itself.
  show.onWasted = () => {
    if (show.allLit || !show.live) return
    if (++show.misses === 1) void g.showHint()
    else { show.misses = 0; void helper.demonstrate() }
  }
  show.onTouch = () => helper.stop()
  g.nextMove(() => (helper.busy ? null : helper.move()))
  show.sweetened = (r, tray) => reveal(show, r, tray)
  if (first && index === 0) g.after(1, () => { if (!show.touches) void g.showHint() })
  const calls = speak(show, round, index, turned)
  const crossing = round.crossing ? watchCrossing(show) : null
  if (twist) secondThoughts(show)

  if (first && index === 0) {
    // Hüsmen first. Dursun only squeezes in when the lump that served Hüsmen has been rolled flat, so the child pulls again.
    await g.until(() => show.allLit)
    await Promise.race([g.until(() => !show.wheel.lumps.some(l => l.ridden)), g.wait(3.2)])
    await g.until(() => !show.riders[0].airborne)
    const d = round.seats[2]!, r = enter(show, d.who, 2)
    wishFor(show, r, d)
  }
  await g.until(() => show.allLit)
  calls(); crossing?.()
  g.nextMove(() => null)
  show.onWasted = () => {}
  const { goal, lump } = show.lastLit!
  // The lump that lit the last bulb goes on to everybody behind it, unless that would spoil somebody's wish when all is done.
  const soon = g.clock.now + 0.5, at = (l: Lump) => show.forward(show.wheel.angle(l))
  const spoils = (l: Lump, s: Shape) => show.riders.some(r => harms(show.goalOf(r), s) && !l.served.has(r.seat) && show.forward(show.seatAngle(r.seat, s)) > at(l))
  const more = !!lump?.shape && show.riders.some(r => !lump.served.has(r.seat) && show.forward(show.seatAngle(r.seat, lump.shape!)) > at(lump))
  await Promise.race([g.until(() => !lump?.shape || at(lump) > show.end(lump.shape) + 2 || (g.clock.now > soon && spoils(lump, lump.shape))), g.wait(more ? 2.2 : 1.1)])
  show.live = false
  show.sink()
  await payoff(show, goal, first)
  if (last && !show.goals.some(x => x instanceof Bell && x.gone)) return
  // Nobody is left in the air, and a bell that has been carried off is back on its rope.
  await Promise.race([g.until(() => show.riders.every(r => !r.airborne) && !show.goals.some(x => x instanceof Bell && x.gone)), g.wait(4)])
}

/** Everybody to his seat: who stays hops across, who is new comes in from the side. */
async function seatAll(show: Show, round: Round, index: number, husmenOnly: boolean): Promise<void> {
  const { g } = show, wanted = order(round).filter(i => !husmenOnly || i === 1)
  for (const x of show.goals) x.leave()
  const old = show.goals
  show.goals = []
  for (const r of [...show.riders]) if (!wanted.some(i => round.seats[i]!.who === r.who)) void exit(show, r)
  for (const i of wanted) {
    const s = round.seats[i]!, have = show.rider(s.who), r = have ?? (index ? enter(show, s.who, i) : show.addRider(s.who, i))
    if (have) void hopTo(show, have, i)
    // In the first visit nobody knows yet who lives below the tray.
    if (show.visit === 0 && s.wish === 'tray') { r.depth = r.puppet.at.y = r.puppet.b.top - 8; r.puppet.unrolled.n = 0.04 }
  }
  for (const r of show.riders) r.asleep = false
  if (old.length) await g.wait(0.35)
  for (const i of wanted) { const s = round.seats[i]!, r = show.riders.find(r => r.who === s.who && r.seat === i); if (r) wishFor(show, r, s) }
  if (old.length) await g.wait(0.3)
}

/** Minik's surprise: with the first sugar two eyes blink below the tray, with the second a moustache unrolls, with the third up he comes. */
async function reveal(show: Show, r: Rider, tray: Tray): Promise<void> {
  if (r.depth <= 4) return
  const { g } = show, p = r.puppet, out = [0, 48, 80, p.b.top][tray.done] ?? 0, t = { n: r.depth }
  await g.wait(0.15)
  if (tray.done === 2) { void g.tween(p.unrolled, { n: 1 }, { d: 0.9, ease: 'elastic', delay: 0.15 }); g.sfx('boing', { pitch: 1.3 }); g.sfx('zip') }
  // The joke belongs to the moment he pops up.
  else if (tray.done === 3) { g.sfx('slideUp', { pitch: 0.8 }); p.unrolled.n = 1; void g.say(L.minik.reveal) }
  else g.sfx('creak', { pitch: 1.5 })
  await g.tween(t, { n: p.b.top - out }, { d: 0.35, ease: 'back', onUpdate: () => { r.depth = p.at.y = t.n } })
  if (tray.done === 3) { r.depth = p.at.y = 0; r.kick(-300) } else for (let i = 0; i < 2; i++) { g.sfx('tap', { pitch: 1.6, vol: 0.4 }); await g.wait(0.22) }
}

/** Who says what at the beginning. Returns a function that stops what has not been said yet. */
function speak(show: Show, round: Round, index: number, turned: boolean): () => void {
  const { g } = show, T = L.tipi
  let over = false
  if (show.visit > 0) {
    if (turned && round.reversed) void g.instruct(T.back).then(() => { if (!over) void g.instruct(T.who, { silent: true }) })
    else if (index === 0) void g.instruct(T.who)
    else void g.instruct(T.who, { silent: true })
  } else if (index === 1) {
    // Dursun pleads, and Tipi only explains if nobody has touched the dough by then.
    const before = show.touches
    void g.instruct(T.push, { silent: true })
    show.talk.say(L.dursun.hide)
    g.after(3.1, () => { if (!over && show.touches === before) void g.say(T.push) })
  } else void g.instruct(index === 0 ? T.pull : index === 2 ? T.little : T.top)
  return () => { over = true }
}

/**
 * The last round: the bump that has rung a bell rolls on towards the tea or the gull. The first time ever (and after
 * it has gone wrong) the lump stops in front of the next rider, and the ghost hand shows that it can be reshaped.
 */
function watchCrossing(show: Show): () => void {
  const { g } = show
  let armed = !g.load('crossed', false), held = false, over = false
  const messes = show.messes
  const off = g.tick(() => {
    if (show.messes > messes) g.save('crossed', false)
    // Nothing to show any more when the last wish has just come true, or is coming true in this moment.
    if (!armed || held || !show.goals.some(x => !x.lit && !x.rider.busy)) return
    const n = show.upcoming(), goal = n && show.goalOf(n.rider)
    if (!n || !goal || (goal.wish !== 'tray' && goal.wish !== 'gull') || n.lump.shape === goal.wants || (goal.lit && !harms(goal, n.lump.shape!)) || !n.lump.luck.lucky || n.deg > 26 || show.wheel.hold) return
    held = true; armed = false
    show.waiting = { lump: n.lump, rider: n.rider }; show.tapHint = { lump: n.lump, shape: goal.wants }
    void g.instruct(L.tipi.cross)
    g.after(0.25, () => void g.showHint())
    const until = g.clock.now + 4.5
    const wait = g.tick(() => {
      // Cut short by the end of the round, it has shown nothing and comes again another time.
      if (over) { wait(); return }
      if (show.waiting && g.clock.now > until) show.waiting = null
      if (!show.waiting && !show.wheel.hold) { wait(); g.save('crossed', true) }
    })
  })
  return () => { over = true; off(); show.waiting = null; show.tapHint = null }
}

/** The first whose bell has rung looks up, shrugs and wants the other kind of bell, so the dough has to come round again. */
function secondThoughts(show: Show): void {
  const { g } = show
  const off = g.tick(() => {
    const had = show.goals.find(x => x instanceof Bell && x.lit && !x.gone && !x.rider.airborne && !x.rider.busy)
    if (show.allLit) off()
    if (!had || show.allLit) return
    off()
    const { rider } = had
    had.leave()
    show.goals = [...show.goals.filter(x => x !== had), new Bell(show, had.wish === 'low', rider)]
    rider.puppet.take('shrug', 'baffled'); rider.keep(1)
    g.sfx('hmm', { pitch: 0.8 })
    void g.instruct(L.tipi.who, { silent: true })
  })
}

// ------------------------------------------------------------------------------------------- payoffs

/** The wish that came true last ends the round in its own way, in about two seconds. */
async function payoff(show: Show, goal: Goal, first: boolean): Promise<void> {
  const { g } = show
  if (goal instanceof Gull) { void goal.giveUp(); await g.wait(1.3); await g.cheer(); return }
  if (goal instanceof Tray) return teaTime(show, goal, first)
  if ((goal as Bell).high) return allUp(show, goal.rider)
  return handshake(show)
}

/** Solemn handshakes all round, until a giggle leaks out. */
async function handshake(show: Show): Promise<void> {
  const { g } = show
  await g.until(() => show.riders.every(r => !r.airborne && !r.busy))
  const row = [...show.riders].sort((a, b) => a.seat - b.seat)
  // Whoever rang the last bell clears his throat, but never the same one twice running.
  const rang = show.lastLit?.goal.rider, others = row.filter(r => r.who !== show.ahem), { who } = others.find(r => r === rang) ?? others[0] ?? row[0]
  show.ahem = who
  const cheer = g.cheer(L[who].ahem)
  row.forEach((r, i) => {
    r.busy = true
    const left = row[i - 1], right = row[i + 1]
    if (right && !(left && i === 1)) r.puppet.take('shakeR', 'solemn'); else if (left) r.puppet.take('shakeL', 'solemn'); else r.puppet.take('salute', 'solemn')
  })
  for (let i = 0; i < 4; i++) { await g.wait(0.2); for (const r of row) { void g.tween(r.puppet.p, { ly: r.puppet.p.ly + (i % 2 ? 14 : -14), ry: r.puppet.p.ry + (i % 2 ? 14 : -14) }, { d: 0.18, ease: 'inOut' }) } }
  g.sfx('kikir')
  for (const r of row) { r.puppet.take('cover', 'grin', 0.15); r.puppet.shiver = 0.5 }
  await cheer
  await g.wait(0.25)
  for (const r of row) { r.puppet.shiver = 0; r.busy = false; r.puppet.take('rest') }
}

/** The biggest bell has rung: whoever still sits flies, too. */
async function allUp(show: Show, last: Rider): Promise<void> {
  const { g } = show
  const sitting = show.riders.filter(r => r !== last && !r.airborne && !r.busy)
  void g.cheer()
  sitting.forEach((r, i) => g.after(i * 0.16, () => void fly(show, r)))
  const off = g.every(0.34, () => { const empty = show.riders.filter(r => r.airborne); if (empty.length) { g.rnd.pick(empty).kick(g.rnd.float(120, 260)); g.sfx('squeak', { pitch: g.rnd.float(0.6, 1), vol: 0.35 }) } })
  await g.wait(1.4)
  void g.until(() => show.riders.every(r => !r.airborne)).then(off)
}
async function fly(show: Show, r: Rider): Promise<void> {
  const { g } = show, p = r.puppet, up = { n: 0 }, far = (r.home.y - g.view.y + 190) / show.l.size
  r.busy = r.airborne = true; r.backIn = 3
  p.take('fly', 'squeal', 0.12); p.legs = 1; p.flap = 1
  squeal(show, r, 0.8, 1.1)
  await g.tween(up, { n: 1 }, { d: 0.45, ease: 'in', onUpdate: () => { p.at.y = -far * up.n } })
  await g.wait(0.5)
  g.sfx('pop', { pitch: 1.7, vol: 0.6 })
  await sail(show, r, 1.8, far)
  p.legs = 0; p.flap = 0; p.at.x = p.at.y = p.at.rot = 0
  r.airborne = r.busy = false; r.kick(-240)
}

/** He drains the tea, and his moustache curls up: tınn! */
async function teaTime(show: Show, tray: Tray, first: boolean): Promise<void> {
  const { g } = show, r = tray.rider, p = r.puppet
  await g.until(() => r.depth < 4)
  r.busy = true
  p.take('sip', 'yum', 0.15)
  g.sfx('hup'); tray.drain()
  await g.wait(0.45)
  p.take('proud', 'squeal', 0.15); await g.tween(p.p, { must: 19, hy: -2 }, { d: 0.5, ease: 'elastic' })
  g.note('bell', 88, { vol: 0.5, dur: 1 }); g.sfx('sparkle', { vol: 0.5 })
  const wake = show.riders.filter(x => x.asleep)
  // The sleepers jump awake and hide their thumbs.
  for (const x of wake) { x.asleep = false; x.busy = true; x.kick(420); x.puppet.take('cover', 'wide', 0.08); void x.unit.squash(-0.12) }
  show.watch(() => r.head, 1.6)
  if (first) await Promise.race([g.until(() => !g.isTalking), g.wait(1.2)])
  await g.cheer()
  await g.wait(0.15)
  for (const x of [r, ...wake]) { x.busy = false; x.puppet.take('rest') }
}
