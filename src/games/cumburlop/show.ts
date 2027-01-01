import { C, ease, type Move } from '../../kit'
import { Actor, type Spot } from './actor'
import type { Beach } from './beach'
import { STANDING, TOWER } from './layout'
import { L } from './lines'
import { P } from './palette'
import { Parasol } from './parasol'
import { isPlain, PICS, simulate, worthKeeping, type Hook } from './plan'
import { DIVERS } from './rig'

const LANES = [-150, 0, 150] as const
/** Three side by side: a little smaller, so that paper stays between them. */
const CROWDED = 0.82

/** Three blank sheets and every picture there is, as often as the child likes. Resolves when the pool has closed. */
export async function playShow(b: Beach, firstDiver: number): Promise<void> {
  const { g, world: w, pics, sound } = b
  let dives = 0, parties = 0, queue = 0, closing = false, phase: 'set' | 'stand' | 'fall' | 'drop' | 'lift' | 'queue' | 'rest' = 'set'
  /** What the ghost hand hangs next: always something else, first of all a somersault. */
  let idea: { pic: Hook; row: number } | null = { pic: 'takla', row: 1 }
  let closed: () => void = () => {}
  const shut = new Promise<void>(go => { closed = go })

  b.setScene('show')
  b.unroll([[], [], []], 0.4)
  pics.deal(3, [...PICS], true, [null, null, null], DIVERS[firstDiver % 3])
  void g.tween(pics, { shown: 1 }, { d: 0.5, ease: 'back', delay: 0.2 })
  for (const f of b.folk) f.rest()
  b.garland.show(true)
  const parasol = new Parasol(g, b.parasolLayer, {
    refused: () => b.touch(),
    grabbed: () => { b.touch(); b.once(L.amca.parasol) },
    closed: () => { closing = true; closed() },
  })
  parasol.show(true)
  const offTick = g.tick((dt, now) => { parasol.tick(dt, now); b.scenery.dusk += (Math.max(0, closing ? 1 : parasol.fold) - b.scenery.dusk) * Math.min(1, dt * 8) })

  const think = () => {
    const plan = pics.plan, options = PICS.filter(p => p !== 'takla')
    if (!plan.includes('takla') && dives % 3 === 0) idea = { pic: 'takla', row: 1 }
    else { const row = g.rnd.int(0, 2); idea = { pic: g.rnd.pick(options.filter(p => p !== plan[row])), row } }
  }
  b.move = (): Move | null => {
    if ((phase === 'queue' || phase === 'lift') && jump) return { tap: jump }
    if (phase === 'rest') return b.drop.hanging ? { tap: b.drop.spot } : null
    // The way out is shown only to somebody who has stopped playing, and to those who have seen everything twice.
    const idle = g.clock.now - b.touchedAt
    if (parasol.isFree && !closing && phase === 'stand' && (parties >= 4 || (idle > 17 && idle % 25.5 > 17))) return { drag: parasol.path }
    if (phase === 'drop') return b.drop.hanging ? { tap: b.drop.spot } : null
    // The next plan can be hung while somebody is still on the way down, or up.
    if ((phase !== 'stand' && phase !== 'fall') || closing || !pics.enabled || pics.shown < 0.99 || w.near > 0.01) return null
    if (pics.selected) return { tap: pics.hookSpot(Math.max(0, pics.hooks.findIndex(h => !h))) }
    const from = idea?.pic ? pics.find('rack', idea.pic) : null
    if (idea && from) return { drag: [pics.homeOf(from), pics.hookSpot(idea.row)] }
    return phase === 'stand' && b.ready ? { tap: b.diver.glass() } : null
  }
  let jump: { x: number; y: number } | null = null
  b.onPlan = () => { idea = null }

  await g.wait(0.55)
  void g.instruct(L.tipi.show, { queue: true })
  pics.enabled = true; phase = 'stand'
  b.touchedAt = g.clock.now
  let who = firstDiver % 3
  await b.arrive(DIVERS[who], true)

  /** One dive of the show. */
  const dive = async () => {
    const a = b.diver, plan = pics.plan, states = simulate(plan)
    phase = 'fall'; pics.select(null); think()
    for (const r of w.rows) r.sheet.set([])
    g.musicLevel(0, 0.1)
    if (worthKeeping(plan)) { g.save('own', plan); if (isPlain(plan)) g.save('ownPlain', plan) }
    await b.fall(a, plan, [null, null, null], { row: plan.every(h => !h) ? 0.5 : dives ? 0.58 : 0.64, lead: true, cut: (s, _row, at) => b.garland.add({ who: a.who, pose: s.pose, flip: s.flip }, at) })
    b.keepDolls(); g.earn()
    const all = (pose: string) => states.every(s => s.pose === pose)
    if (all('ball')) await bounceBack(a)
    // Three teapots in a row: she brews tea.
    const tea = all('teapot')
    w.pool.setTea(tea)
    await b.cumburlop(a, true)
    phase = 'drop'
    dives++
    const mate = b.folk.filter(f => !f.away)[0]
    b.folk.forEach(f => { if (tea) { f.carry('glass'); f.actor.act('teapot'); f.mood('yum', [0, -1]) } else if (!f.away) f.surrender() })
    const drop = b.hang()
    drop.soon(1.2)
    await drop.poked
    phase = 'fall'
    g.musicLevel(1, 0.8)
    const last = queue === 2
    // Before the big dive nobody needs another plan.
    if (last) idea = null
    await b.drench(() => { if (tea) for (const f of b.folk) f.mood('joy') })
    if (tea) b.once(L.amca.tea); else b.brag(a.who)
    // The third one and the last bather go straight to the heap on the lift.
    if (last && !closing) { queue++; await everybody(); return }
    void b.leave(a)
    // The parasol was shut during this dive: no more divers.
    if (closing) return
    void line(mate, queue++)
    who = (who + 1) % 3; pics.recast(DIVERS[who]); await b.arrive(DIVERS[who], true); phase = 'stand'
  }
  /** Three balls: she bounces off the water, all the way up, twice. A touch makes it faster. */
  const bounceBack = async (a: Actor) => {
    const f = { y: 0 }, y0 = a.at.y, pace = { k: 1 }, pass = b.timed(() => pace.k)
    b.hurry = () => { if (pace.k === 1) { pace.k = 1.9; g.sfx('whoosh', { pitch: 1.3 }) } }
    a.in(w.topSlot); a.put(() => ({ x: 0, y: y0 - f.y, s: 1 }))
    for (const [h, sec] of [[y0 + 40, 0.76], [(y0 + 40) * 0.5, 0.56]]) {
      g.sfx('boing', { pitch: 1.1 }); void a.sprite.squash(0.3); w.pool.rough = 0.4
      await pass(sec, u => { f.y = h * (1 - Math.abs(2 * u - 1) ** 2.6); a.tilt = u * 360 })
      a.tilt = 0
    }
    b.hurry = null
    a.in(w.poolSlot); a.put(() => ({ x: 0, y: w.waterY + 50, s: 1 }))
  }
  /** Every drenching sends one more bather to the foot of the tower. */
  const line = async (f: (typeof b.folk)[number], place: number) => {
    f.away = true; f.actor.tilt = 0; f.carry(null); f.mood('grumpy'); f.actor.act('stand')
    await g.wait(0.35)
    const s = 0.92, spot: Spot = () => ({ x: TOWER - 128 - place * 74, y: w.waterY + 6 + 80 * (1 - s) + STANDING, s })
    const k = 3
    const from = f.actor.at
    for (let i = 1; i <= k; i++) {
      const t = i / k
      g.sfx('squish', { pitch: 1.2 + i * 0.1, vol: 0.35 })
      await f.actor.go(i === k ? spot : () => { const to = spot(); return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t, s: from.s + (to.s - from.s) * t } }, { d: 0.24, arc: 34 })
    }
    f.mood('smile')
  }

  /** Everybody in one go: the child's plan as a round for six voices. */
  const everybody = async () => {
    phase = 'fall'; pics.enabled = false; parasol.reachable = false
    pics.stow()
    const plan = pics.plan, crew: Actor[] = [b.divers[DIVERS[who]], b.folk[0].actor, b.divers[DIVERS[(who + 1) % 3]], b.folk[2].actor, b.divers[DIVERS[(who + 2) % 3]], b.folk[1].actor]
    // If he is just asking for sugar, he says it another time.
    if (!g.isTalking) b.once(L.amca.jump)
    for (const f of b.folk) { f.away = true; f.carry(null) }
    // A human heap on the lift, in front of everything.
    w.liftAt = 0; w.lift.moveTo(w.overSlot); w.lift.scale = 1.25
    g.musicLevel(0.5)
    crew.forEach((a, i) => {
      a.in(w.overSlot); a.turn = a.tilt = a.up = 0; a.whirl = 1
      a.fig.topping('').tutu(0).wear(a.who).express(i % 2 ? 'joy' : 'happy'); a.act(i < 5 ? 'hold' : 'cheer')
      const heap: Spot = () => ({ x: TOWER + [-30, 30, -24, 24, -12, 8][i], y: w.liftY + STANDING - [0, 0, 62, 62, 124, 190][i], s: 0.95 })
      const here = a.sprite.visible
      a.show(true)
      if (here) void a.go(heap, { d: 0.45, arc: 150 }); else a.put(heap)
    })
    g.sfx('boing', { pitch: 0.8 })
    // Six people are heavy. Whoever touches the glass helps to pull them up, one jerk at a time.
    const lift = { t: 0, pace: 1 }
    let nudged = 0
    b.onAnywhere = () => {
      lift.pace = Math.min(3.4, lift.pace + 0.8); g.sfx('creak', { pitch: 0.8 + lift.pace * 0.25 })
      void w.lift.squash(-0.2); void crew[nudged++ % 6].sprite.hop(18, 0.28)
    }
    b.onPerson = a => { b.wink(a); return true }
    const heapAt = g.tick(() => { jump = w.toGlass({ x: TOWER, y: w.liftY - 120 }) })
    jump = w.toGlass({ x: TOWER, y: w.liftY - 120 }); phase = 'lift'
    await g.wait(0.35)
    g.sfx('creak', { pitch: 0.7 }); g.after(0.5, () => g.sfx('creak', { pitch: 0.9 }))
    await new Promise<void>(up => { const stop = g.tick(dt => { lift.t = Math.min(1, lift.t + dt * lift.pace); w.liftAt = ease.inOut(lift.t); if (lift.t >= 1) { stop(); up() } }) })
    heapAt(); sound.ready()
    w.lift.moveTo(w.liftSlot); w.lift.scale = 1; w.lift.toBack()
    for (const r of w.rows) r.sheet.set([])
    // In a row on the board; the front one is next.
    const waiting = [...crew], places = () => waiting.forEach((a, i) => { a.in(w.topSlot); void a.go(() => ({ x: -i * 62, y: STANDING, s: 0.95 }), { d: 0.3, arc: 30 }); a.act('stand') })
    for (const a of [...waiting].reverse()) a.sprite.toFront()
    places()
    w.bounceBoard(8)
    g.musicLevel(0, 0.2)
    const falls: Promise<unknown>[] = []
    /** As long as somebody waits, they fall in their own time: it is a round for six voices. Afterwards a touch makes it faster. */
    const tempo = { k: 1 }
    let since = g.clock.now, pushed: Actor | null = null
    const push = () => {
      const a = (pushed = waiting.shift() ?? null)
      if (!a) return
      since = g.clock.now
      const k = crew.indexOf(a)
      falls.push(b.fall(a, plan, [null, null, null], { row: 0.4, dx: LANES[k % 3], size: CROWDED, lead: k === 0, tempo }).then(() => { w.pool.rough = 0.3; sound.plip(); a.upright(0.15); void a.go(b.floating(LANES[k % 3], 0.95), { d: 0.2 }) }))
      if (waiting.length) places()
    }
    const front = () => { jump = waiting[0]?.glass() ?? null }, point = g.tick(front)
    front()
    b.onAnywhere = push
    b.onPerson = a => { if (a !== pushed) b.wink(a); return true }
    b.ready = false
    phase = 'queue'
    while (waiting.length) { await g.wait(0.1); if (g.clock.now - since > 2.5) push() }
    point(); jump = null; phase = 'fall'
    // The round is complete: the last ones fall a little faster, and much faster when touched.
    tempo.k = 1.35
    b.onAnywhere = () => { if (tempo.k < 1.8) { tempo.k = 1.8; g.sfx('whoosh', { pitch: 1.3 }) } }
    await Promise.all(falls)
    b.onAnywhere = null

    // Silence. Then the biggest one of all.
    await g.wait(0.4)
    w.pool.setTea(simulate(plan).every(s => s.pose === 'teapot'))
    b.boom(true); g.confetti()
    parasol.show(false)
    const [l, r] = w.pool.walls, step = (r - l) / 6
    const seats = [...crew].sort((p, q) => p.at.x - q.at.x || crew.indexOf(p) - crew.indexOf(q))
    seats.forEach((a, i) => { a.upright(0.15, 'sit'); a.fig.express('wow'); void a.go(b.sitting(l + step * (i + 0.5), 0.78), { d: 0.3, ease: 'bounce' }) })
    await w.pool.blow(() => { const p = w.toColumn(b.drop.spot); return { x: p.x, y: p.y - w.waterY } })
    // Whoever is still tapping away must not miss this: the drop only trembles at first.
    const drop = b.hang(), hung = g.clock.now
    drop.shut = true
    b.drop.appear('party', () => w.toGlass({ x: 0, y: w.waterY + 40 })); sound.lop()
    // Whose hat is this?
    seats.forEach((a, i) => { a.fig.wear(seats[(i + 1) % 6].who); void a.sprite.pop(1.15); a.fig.express(i % 2 ? 'wow' : 'cheeky') })
    // And whoever is touched swaps with the neighbour. With some patience everybody gets the right one back.
    b.onPerson = a => {
      const i = seats.indexOf(a)
      if (i < 0) return false
      const c = seats[i < 5 ? i + 1 : 4], hat = a.fig.hat
      a.fig.wear(c.fig.hat); c.fig.wear(hat)
      void a.sprite.hop(26, 0.34); void c.sprite.pop(1.12); g.sfx('sapka', { pitch: 1.2 })
      let home = false
      for (const p of [a, c]) { const own = p.fig.hat === p.who; home ||= own; p.fig.express(own ? 'joy' : p === a ? 'cheeky' : 'wow') }
      if (home) g.sfx('ding', { vol: 0.7 }); else g.sfx('giggle', { pitch: sound.pitch(a.who) })
      return true
    }
    g.after(0.5, () => {
      if (drop.fell) return
      const last = seats[3], drip = last.glass(); g.sfx('drip'); g.burst(drip.x, drip.y - 50, { n: 5, shape: 'drop', colors: w.pool.splashColours(), power: 120, size: 16, life: 0.5 })
      void last.sprite.squash(0.25)
    })
    g.after(0.95, () => { if (!drop.fell) { g.sfx('gulus'); seats.forEach((a, i) => { a.fig.express('joy'); g.after(i * 0.07, () => void a.sprite.hop(20, 0.36)); g.after(0.5 + i * 0.06, () => void a.sprite.hop(14, 0.34)) }) } })
    await g.wait(0.45)
    parties++; parasol.free()
    if (parties === 1) g.progress(b.total, b.total)
    if (parties === 2) b.once(L.amca.parasol, { queue: true })
    void b.garland.drop(true).then(() => b.garland.play())
    drop.shut = false; phase = 'rest'
    // It falls by itself once nobody has touched anything for a while: there are hats to swap and dolls to play.
    const idle = g.every(0.25, () => { if (g.clock.now - Math.max(b.touchedAt, hung) > 8) drop.soon(0) })
    await drop.poked
    idle(); b.onPerson = null; phase = 'fall'
    void b.garland.drop(false)
    // Tea falls as tea; the pool is filled with water again.
    await b.drench(() => w.pool.setTea(false))
    who = (who + 1) % 3; pics.recast(DIVERS[who])
    w.focus(null); parasol.show(true); void g.tween(pics, { shown: 1 }, { d: 0.5, ease: 'back', delay: 0.3 })
    g.musicLevel(1, 0.8)
    // Everybody back to where they belong, hats included.
    queue = 0
    for (const a of crew) a.fig.wear(a.who)
    for (const f of b.folk) { f.actor.in(w.deckSlot).upright(0.2); void f.actor.go(f.deck, { d: 0.55, arc: 120 }).then(() => { f.rest(); f.wet = 1 }) }
    const gone = Promise.all(DIVERS.map(d => b.leave(b.divers[d])))
    for (const r2 of w.rows) r2.sheet.set([])
    await gone
    pics.enabled = true; parasol.reachable = true
    await b.arrive(DIVERS[who], true); think(); phase = 'stand'
  }

  while (!closing) {
    const poked = new Promise<'dive'>(go => { b.onPoke = () => go('dive') })
    if ((await Promise.race([poked, shut.then(() => 'shut' as const)])) === 'shut') break
    await dive()
  }
  await close(b, parasol)
  offTick()
}

/** Closing time: everybody is dry, the paper is open at last, and the parasol still has some water on it. */
async function close(b: Beach, parasol: Parasol): Promise<void> {
  const { g, world: w, pics, sound } = b, [amca, defne, hanim] = b.folk
  b.move = () => null
  b.ready = false; pics.enabled = false
  void g.tween(pics, { shown: 0 }, { d: 0.4, ease: 'in' })
  g.music('night')
  w.focus('deck', 1); parasol.stepOut()
  // The divers take a last bath together, with the duck in between.
  void g.tween(w.pool, { duckFrom: 303 }, { d: 1, ease: 'inOut' })
  DIVERS.forEach((d, i) => {
    const a = b.divers[d], spot = b.floating(i * 138 - 88, 0.95)
    a.show(true).fig.topping('').tutu(0).wear(d)
    if (a !== b.diver) a.put(() => { const p = spot(); return { ...p, y: p.y + 130 } })
    a.in(w.poolSlot).upright(0.2, 'cheer'); a.fig.express('joy')
    void a.go(spot, { d: 0.6, arc: a === b.diver ? 90 : 0, ease: a === b.diver ? 'in' : 'back' }).then(() => { sound.plip(); w.pool.rough = 0.35 })
  })
  for (const f of b.folk) { f.away = false; f.actor.in(w.deckSlot); f.rest(); f.wet = 0; void f.actor.go(f.deck, { d: 0.5, arc: 50 }) }
  await g.wait(0.9)
  defne.mood('sleepy'); hanim.mood('sleepy')
  amca.mood('happy'); void amca.actor.sprite.pop(1.12); g.sfx('rustle')
  await g.wait(1)
  void parasol.pour(); g.sfx('bubble', { pitch: 0.6 })
  const from = parasol.top, to = amca.actor.glass()
  const blob = g.add(`<path d="M0 -58C26 -26 44 0 42 24C40 50 18 60 0 60C-18 60 -40 50 -42 24C-44 0 -26 -26 0 -58Z" fill="${P.aqua}"/><path d="M-22 18C-22 4 -12 -8 -6 -16" stroke="${C.snow}" stroke-width="8" fill="none" stroke-linecap="round" opacity=".8"/>`, { parent: b.front, inert: true, x: from.x, y: from.y, scale: 0.5 })
  void blob.to({ scale: 1.15 }, { d: 0.5 })
  await blob.to({ x: to.x, y: to.y - 30 }, { d: 0.55, ease: 'in' })
  blob.remove()
  sound.cumburlop(); w.shake(18)
  g.burst(to.x, to.y - 20, { n: 60, shape: 'drop', colors: [P.aqua, '#A8ECEF', C.snow], power: 800, angle: -90, spread: 150, gravity: 1200, life: 1.1, size: 24 })
  for (const f of b.folk) f.drench()
  amca.carry('soup')
  await g.wait(0.7)
  g.sfx('gulus')
  for (const f of b.folk) { f.mood('joy'); void f.actor.sprite.hop(26) }
  for (const d of DIVERS) void b.divers[d].sprite.hop(34)
  await g.wait(1.1)
}
