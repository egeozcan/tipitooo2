import { C, type Move } from '../../kit'
import type { Beach, Diver } from './beach'
import { showCulprit } from './culprit'
import { L } from './lines'
import { P } from './palette'
import { needed, type Help, type Puzzle } from './plan'
import type { Scene } from './layout'

/** What the bathers try against the big drop: nothing (the newspaper melts), umbrellas, or shutting them too soon. */
export type Gag = 0 | 1 | 2

const SOLO: Record<number, string> = {
  0: L.tipi.own, 1: L.tipi.first, 2: L.tipi.more, 3: L.tipi.more, 4: L.tipi.takla, 5: L.tipi.few, 6: L.tipi.takla, 7: L.tipi.which, 8: L.tipi.few, 9: L.tipi.muddle, 10: L.tipi.blank,
}

/** One puzzle: hang, poke, watch, change, until she goes through all the holes. Then the water takes its turn. Tells how much help it took. */
export async function playPuzzle(b: Beach, z: Puzzle, who: Diver, gag: Gag, first: boolean): Promise<{ help: 0 | 1 | 2 }> {
  const { g, world: w, pics, sound } = b
  let help: 0 | 1 | 2 = 0
  /** The topmost row that tore in the last dive, until something has been tried about it. */
  let sore = -1, patted = false, phase: 'set' | 'plan' | 'fall' | 'bow' | 'drop' | 'done' = 'set', skip = false, beat = 0
  let want: Help | null = null

  const n = z.holes.length
  b.setScene(n as Scene, first ? 0 : 0.7)
  b.unroll(z.holes.map(hole => (hole ? [{ who, state: hole, dx: 0 }] : [])), first ? 0.05 : 0.45)
  pics.deal(n, z.rack, z.endless, z.hung, who)
  void g.tween(pics, { shown: 1 }, { d: 0.5, ease: 'back', delay: first ? 0 : 0.2 })
  for (const f of b.folk) { f.rest(); f.wet = Math.min(f.wet, 0.1) }

  const culprit = z.rack.length ? null : showCulprit(b)

  // ---- what the child can do, and how it is shown
  const think = () => {
    want = needed(pics.plan, z.holes, pics.stock, z.endless)
    pics.wanted = help === 2 && want?.from === 'rack' && want.to !== 'rack' ? { pic: want.pic, row: want.to } : null
    pics.leaning = help === 2 && want?.from === 'rack' && phase === 'plan' ? pics.find('rack', want.pic) : null
  }
  /** What Tipi repeats when she is asked: always what the hand shows, too. */
  const task = () => {
    const line = z.step === 6 && help && pics.plan.includes('takla') ? L.tipi.stays : help && z.rack.length && sore >= 0 && !pics.hooks[sore] ? L.tipi.bare : SOLO[z.step] ?? L.tipi.more
    void g.instruct(line, { silent: true })
    return line
  }
  b.move = (): Move | null => {
    if (phase === 'drop') return b.drop.hanging ? { tap: b.drop.spot } : null
    // While she bows and rides up, the plan can be changed already.
    if (phase === 'fall' || phase === 'done' || !pics.enabled || w.run > 0.01 || pics.shown < 0.99) return null
    const bare = pics.hooks.findIndex(h => !h), nothing = pics.hooks.every(h => !h), rack = pics.stock.length > 0
    if (pics.selected) return { tap: pics.hookSpot(Math.max(0, bare)) }
    // The hand shows what Tipi says. Steps 1 and 2, and full help: the picture and its hook. So do the first picture of step 3 and the first somersault.
    if (want && (help === 2 || z.step === 1 || z.step === 2 || (z.step === 3 && nothing) || (z.step === 4 && bare >= 0))) {
      const from = pics.find(want.from, want.pic)
      if (from) return { drag: [pics.homeOf(from), want.to === 'rack' ? pics.cellSpot(0) : pics.hookSpot(want.to)] }
    }
    // Something tore: one of the pictures is missing there, or the one that hangs there is wrong.
    if (help === 1 && !patted && sore >= 0) return pics.hooks[sore] || !rack ? { tap: pics.hookSpot(sore) } : { drag: [...pics.along(), pics.hookSpot(sore)] }
    // In step 3 every hook needs a picture.
    if (z.step === 3 && bare >= 0) return { drag: [...pics.along(pics.plan), pics.hookSpot(bare)] }
    // Later the hand doesn't tell which picture or which hook, only that pictures are hung. Step 6 asks for the somersault.
    if (nothing && rack) { const p = z.step === 6 ? pics.find('rack', 'takla') : null; return { drag: [p ? pics.homeOf(p) : pics.along()[0], pics.between] } }
    return b.ready ? { tap: b.diver.glass() } : null
  }
  const signal = g.every(0.1, () => {
    if (phase !== 'plan' || !b.ready || pics.held || (beat += 0.1) < 1.7) return
    beat = 0
    if (help === 1 && sore >= 0) { pics.rattle(sore); void w.rows[sore].sheet.front.wobble(2.2) }
    else if (help === 0) {
      const bare = pics.hooks.findIndex(h => !h)
      if (z.step >= 1 && z.step <= 4 && bare >= 0) w.nudgeHook(bare, 170)
      else if (pics.stock.length && pics.hooks.every(h => !h)) pics.hooks.forEach((_, i) => g.after(i * 0.12, () => w.nudgeHook(i, 130)))
      else if (b.diver.fig.act === 'stand') void b.diver.sprite.hop(16, 0.34)
    }
  })
  b.onPlan = () => {
    patted = true; think(); task()
    // Whoever has an idea need not wait for the end of the bow.
    if (phase === 'bow') skip = true
    // Step 5, the last bare hook: she simply stays as she is.
    if (z.step === 5 && !want) b.once(L.tipi.carryOn)
  }
  b.onRow = () => { patted = true }
  b.onSkip = () => { skip = true }
  think()

  await g.wait(first ? 0.15 : 0.7)
  void b.arrive(who, true)
  void g.instruct(SOLO[z.step] ?? L.tipi.more, { queue: !first })
  phase = 'plan'; pics.enabled = true
  if (z.step === 1) g.after(1.3, () => { if (phase === 'plan' && !b.pics.held && pics.hooks.every(h => !h)) void g.showHint() })

  // ---- hang and poke
  for (;;) {
    await new Promise<void>(go => { b.onPoke = go })
    phase = 'fall'; pics.enabled = false; pics.select(null); pics.leaning = null; skip = false
    w.rows.forEach(({ sheet }, i) => { if (i < n && sheet.patch()) sound.clip() })
    g.musicLevel(0, 0.1)
    void g.tween(pics, { shown: 0 }, { d: 0.3, ease: 'in' })
    const plan = pics.plan, { torn } = await b.fall(b.diver, plan, z.holes, { row: (n === 4 ? [0.75, 0.65, 0.55] : [1, 0.75, 0.6])[help], lead: true, camera: true, again: help > 0 })
    if (!torn.length) break

    // Did not fit: a bow in torn paper, and up again. The plan is open for changes at once.
    help = Math.min(2, help + 1) as 0 | 1 | 2; sore = torn[0]; patted = false
    phase = 'bow'
    sound.sip(); w.pool.rough = 0.35; culprit?.feel('wow')
    const at = w.toGlass({ x: 0, y: w.waterY }); g.burst(at.x, at.y, { n: 14, shape: 'drop', colors: w.pool.splashColours(), power: 420, angle: -90, spread: 70, gravity: 1200, life: 0.8, size: 18 })
    const a = b.diver, landed = g.clock.now, known = help === 2
    // The camera draws back and the rack returns with the splash: the plan can be changed while she takes her bow.
    void g.tween(w, { run: 0 }, { d: 0.5, ease: 'inOut' })
    void g.tween(pics, { shown: 1 }, { d: 0.45, ease: 'back' })
    g.after(0.34, () => { pics.enabled = true; think() })
    await g.wait(0.1)
    g.musicLevel(1)
    a.in(w.deckSlot); a.upright(0.2, 'cheer'); a.fig.express('happy')
    await a.go(b.onRim, { d: 0.42, arc: 150 })
    for (const f of b.folk) { f.mood('joy'); void f.actor.sprite.hop(18, 0.34) }
    a.act('bow'); a.fig.express('joy'); g.sfx('giggle', { pitch: who === 'nine' ? 0.9 : who === 'halit' ? 0.6 : 0.75 })
    const line = task()
    if (line === L.tipi.stays) void g.say(line)
    else if (!b.once(line === L.tipi.bare ? line : L.tipi.miss)) { if (who === 'nine') b.once(L.nine.bow); else if (who === 'topac') b.brag(who) }
    if (who === 'topac') void g.tween(a, { whirl: -1 }, { d: 0.2 }).then(() => g.tween(a, { whirl: 1 }, { d: 0.2 }))
    g.after(0.55, () => { if (phase === 'bow' && a.fig.act === 'bow') a.act('cheer') })
    g.after(0.95, () => { if (phase === 'bow' && a.fig.act === 'cheer') a.act('bow') })
    await g.until(() => g.clock.now - landed > (known ? 1.3 : 1.7) || (skip && g.clock.now - landed > 0.7))
    for (const f of b.folk) f.rest()
    // The paper falls off on the way up.
    const q = a.glass(); g.burst(q.x, q.y + 20, { n: 12 * torn.length, colors: [P.cream, '#FFE3D3', C.snow], power: 260, life: 0.8, size: 18 })
    a.fig.tutu(0); a.act('stand')
    await a.go(() => ({ x: b.onLift().x, y: w.waterY - 10 - 80, s: 1 }), { d: 0.34, arc: 90 })
    think()
    await b.arrive(who, true)
    phase = 'plan'; think(); culprit?.feel('cheeky')
  }

  // ---- everything fitted
  culprit?.leave()
  const a = b.diver, last = z.holes[n - 1] ?? { pose: 'star' as const, flip: false }
  await b.cumburlop(a, false)
  phase = 'drop'
  g.musicLevel(1, 1.2)
  // One voice at a time, and nobody is cut off: first the diver (and Defne), then Amca, for whom it may get too late.
  let over = false
  const diverSays = b.lollyOn(a).then(() => { if (who !== 'nine') b.brag(who); else if (b.once(L.nine.lolly)) b.once(L.defne.mine, { queue: true }) })
  for (const f of b.folk) f.gaze()
  const early = g.load('dropSeen', false)
  let fell = false
  const release = new Promise<void>(go => { b.onDrop = () => { if (!fell) { fell = true; go() } } })
  const byItself = (sec: number) => g.after(sec, () => b.onDrop())
  // The bathers get wiser from puzzle to puzzle.
  if (gag > 0) g.after(0.7, () => { if (!fell) b.folk.forEach((f, i) => g.after(i * 0.12, () => { if (!fell) f.shelter(gag === 1 && f.who === 'hanim' ? { who, state: last } : null) })) })
  if (!early) {
    g.save('dropSeen', true)
    // The very first drop waits until Tipi has explained it.
    void g.wait(1).then(() => { if (!fell) return g.instruct(L.tipi.drop, { queue: true, still: () => !fell }).then(() => { if (!fell) byItself(3.5) }) })
  } else if (gag === 2) {
    // "Rain, schmain!", as soon as the diver has finished. They shut their umbrellas. Then it falls.
    void (async () => {
      await g.wait(1.9); await diverSays; await Promise.race([b.spoken, g.wait(3.2)])
      if (fell) return
      void g.say(L.amca.close); byItself(2.8)
      await g.wait(1.5)
      if (!fell) b.folk.forEach(f => f.fold(0.5))
    })()
  } else byItself(3.5)
  await release
  phase = 'done'
  if (gag === 2) b.folk.forEach(f => f.fold(0.5))
  await b.drench(() => { if (gag === 0) b.folk[0].carry('soup') })
  a.act('cheer'); a.fig.express('joy'); void a.go(b.floating(), { d: 0.35, ease: 'back' })
  g.sfx('good')
  for (const x of [0.16, 0.84]) g.burst(g.view.x + g.view.w * x, g.view.y + g.view.h * 0.3, { n: 14, shape: ['star', 'paper'], power: 360 })
  if (gag === 0) { void diverSays.then(() => { if (!over) void g.say(L.amca.soup, { queue: true, still: () => !over }) }); b.folk[0].mood('grumpy') } else if (gag === 1) b.folk.forEach(f => { if (f.who === 'hanim') { f.mood('wow'); f.fold(0) } else f.mood('joy') })
  await g.wait(gag === 0 ? 1.6 : 1.1)
  over = true; pics.enabled = false
  void g.tween(pics, { shown: 0 }, { d: 0.3, ease: 'in' })
  signal()
  b.onPlan = b.onRow = b.onSkip = b.onPoke = b.onDrop = () => {}
  w.focus(null)
  await b.leave(a)
  return { help }
}
