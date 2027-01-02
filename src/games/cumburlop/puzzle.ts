import { C, type Move } from '../../kit'
import type { Beach, Diver } from './beach'
import { showCulprit } from './culprit'
import { L } from './lines'
import { P } from './palette'
import { needed, type Help, type Pic, type Puzzle, type Way } from './plan'
import type { Scene } from './layout'

/** What the bathers try against the big drop: nothing (the newspaper melts), umbrellas, or shutting them too soon. */
export type Gag = 0 | 1 | 2

/** Seconds per sheet: by number of sheets, and shorter with every miss. */
const ROW: Record<number, readonly [number, number, number]> = { 1: [1, 0.75, 0.6], 2: [0.9, 0.7, 0.55], 3: [0.68, 0.6, 0.52], 4: [0.5, 0.45, 0.4] }

const SOLO: Record<number, string> = {
  0: L.tipi.own, 1: L.tipi.first, 2: L.tipi.more, 3: L.tipi.more, 4: L.tipi.takla, 5: L.tipi.few, 6: L.tipi.takla, 7: L.tipi.which, 8: L.tipi.few, 9: L.tipi.muddle, 10: L.tipi.blank,
}

/** One puzzle: hang, poke, watch, change, until she goes through all the holes. Then the water takes its turn. Tells how much help it took. */
export async function playPuzzle(b: Beach, z: Puzzle, who: Diver, gag: Gag, first: boolean): Promise<{ help: 0 | 1 | 2 }> {
  const { g, world: w, pics, sound } = b
  let help: 0 | 1 | 2 = 0
  /** The topmost row that tore in the last dive, until something has been tried about it. */
  let sore = -1, patted = false, phase: 'set' | 'plan' | 'fall' | 'bow' | 'drop' | 'done' = 'set', skip = false, beat = 0
  let want: Way | null = null
  /** How plainly the hand has to speak: after one hint that leaves the hook open it shows that, too. Starts afresh with every change of the plan. */
  let hints = 0, asked = 0
  /** The plan now, the last one that the child has seen, and the one that tore. */
  const plan = () => pics.plan.join()
  let known = '', failed = ''

  const n = z.holes.length
  b.setScene(n as Scene, first ? 0 : 0.7)
  b.unroll(z.holes.map(hole => (hole ? [{ who, state: hole, dx: 0 }] : [])), first ? 0.05 : 0.45)
  pics.deal(n, z.rack, z.endless, z.hung, who)
  void g.tween(pics, { shown: 1 }, { d: 0.45, ease: 'back', delay: first ? 0 : 0.1 })
  // The last diver may still be climbing out, and the camera is drawing back.
  g.after(first ? 0 : 0.35, () => { for (const f of b.folk) { f.rest(); f.wet = Math.min(f.wet, 0.1) } })

  const culprit = z.rack.length ? null : showCulprit(b)

  // ---- what the child can do, and how it is shown
  const think = () => {
    want = needed(pics.plan, z.holes, pics.stock, z.endless)
    pics.wanted = help === 2 && want?.from === 'rack' && want.to !== 'rack' ? { pic: want.pic, row: want.to } : null
    pics.leaning = help === 2 && want?.from === 'rack' && phase === 'plan' ? pics.find('rack', want.pic) : null
  }
  /** The bare hook that misses a picture, after something has torn. -1: what hangs has to change. */
  const gap = () => (help && want && want.to !== 'rack' && !pics.hooks[want.to] && (want.from === 'rack' || want.to === sore) ? want.to : -1)
  /** What Tipi repeats when she is asked: always what the hand shows, too. */
  const task = () => {
    const line = z.step === 6 && help && pics.plan.includes('takla') ? L.tipi.stays : gap() >= 0 ? L.tipi.bare : SOLO[z.step] ?? L.tipi.more
    void g.instruct(line, { silent: true })
    return line
  }
  b.move = (): Move | null => {
    if (phase === 'drop') return b.drop.hanging ? { tap: b.drop.spot } : null
    // While she bows and rides up, the plan can be changed already.
    if (phase === 'fall' || phase === 'done' || !pics.enabled || w.run > 0.01 || pics.shown < 0.99) return null
    // Whatever the hand hangs somewhere fits there. Children who can't read trust it.
    if (pics.selected) return standing(pics.selected.pic)
    if (want && help === 2) return carry(want)
    // Something tore: look here!
    if (help === 1 && !patted && sore >= 0) return { tap: pics.hookSpot(gap() >= 0 ? gap() : sore) }
    // Nothing is missing, but the same plan would tear again: then something has to change place.
    const lost = missing(), way = lost ?? (want && plan() === failed ? want : null)
    if (way) {
      // The first picture of a puzzle, and everything in the first lessons: the picture and its hook.
      const plain = (help && lost) || z.step === 1 || z.step === 2 || z.step === 4 || pics.hooks.every(h => !h)
      // After that the child can go on alone. First the hand only carries a picture past all the hooks: this one, somewhere here.
      if (plain || hints || g.clock.now - b.touchedAt > 13) return carry(way)
      const p = pics.find(way.from, way.pic)
      if (p) return { drag: pics.past(p) }
    }
    return b.ready ? { tap: b.diver.glass() } : null
  }
  const carry = (h: Help): Move | null => {
    const from = pics.find(h.from, h.pic)
    return from && { drag: [pics.homeOf(from), h.to === 'rack' ? pics.cellSpot(0) : pics.hookSpot(h.to)] }
  }
  /** The next picture from the rack that has a bare hook waiting for it. None: everything that is needed hangs, rightly or not, and it is time to poke. */
  const missing = (): Help | null => {
    if (!want || !pics.stock.length || pics.hooks.every(h => h)) return null
    const open = want.goal.flatMap((h, i) => (h && !pics.hooks[i] && pics.stock.includes(h) ? [{ from: 'rack' as const, pic: h, to: i }] : []))
    // Tipi asks for the somersault in step 6.
    return (z.step === 6 && open.find(o => o.pic === 'takla')) || open[0] || want
  }
  /** A picture stands up in the rack and waits for a hook: one that it fits on, or else another picture is the better choice. */
  const standing = (pic: Pic): Move => {
    const to = want ? want.goal.findIndex((h, i) => h === pic && pics.hooks[i]?.pic !== pic) : -1, other = want?.from === 'rack' ? pics.find('rack', want.pic) : null
    return { tap: to >= 0 ? pics.hookSpot(to) : pics.homeOf(other ?? pics.selected!) }
  }
  const signal = g.every(0.1, () => {
    if (phase !== 'plan' || !b.ready || pics.held || (beat += 0.1) < 1.7) return
    beat = 0
    if (help === 1 && sore >= 0) { pics.rattle(sore); void w.rows[sore].sheet.front.wobble(2.2) }
    else if (help === 0) {
      const bare = pics.hooks.findIndex(h => !h)
      if (z.step >= 1 && z.step <= 4 && bare >= 0) w.nudgeHook(bare, 170)
      // As long as something is missing, all the bare hooks sway; once nothing is, she can hardly wait.
      else if (missing()) pics.hooks.forEach((h, i) => { if (!h) g.after(i * 0.12, () => w.nudgeHook(i, 130)) })
      else if (b.diver.fig.act === 'stand') void b.diver.sprite.hop(16, 0.34)
    }
  })
  b.onPlan = () => {
    patted = true
    // Lifted and put back where it was.
    if (plan() === known) hints++; else hints = asked = 0
    known = plan(); think(); task()
    // Whoever has an idea need not wait for the end of the bow.
    if (phase === 'bow') skip = true
    // Step 5, the last bare hook: she simply stays as she is.
    if (z.step === 5 && !want) b.once(L.tipi.carryOn)
  }
  b.onRow = () => { patted = true }
  b.onSkip = () => { skip = true }
  b.onReturned = () => { hints++ }
  // Whoever asks Tipi a second time about the same plan gets the whole answer.
  g.onHelp(() => { if (phase === 'plan' && ++asked > 1) hints++ })
  think(); known = plan()

  await g.wait(first ? 0.15 : 0.55)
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
    const { torn } = await b.fall(b.diver, pics.plan, z.holes, { row: ROW[n][help], lead: true, camera: true, again: help > 0 })
    if (!torn.length) break
    failed = plan(); hints = asked = 0

    // Did not fit: a bow in torn paper, and up again. The plan is open for changes at once.
    help = Math.min(2, help + 1) as 0 | 1 | 2; sore = torn[0]; patted = false
    phase = 'bow'
    sound.sip(); w.pool.rough = 0.35; culprit?.feel('wow')
    const at = w.toGlass({ x: 0, y: w.waterY }); g.burst(at.x, at.y, { n: 14, shape: 'drop', colors: w.pool.splashColours(), power: 420, angle: -90, spread: 70, gravity: 1200, life: 0.8, size: 18 })
    const a = b.diver, landed = g.clock.now, again = help === 2
    // The camera draws back and the rack returns with the splash: the plan can be changed while she takes her bow.
    void g.tween(w, { run: 0 }, { d: 0.42, ease: 'inOut' })
    void g.tween(pics, { shown: 1 }, { d: 0.42, ease: 'back' })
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
    await g.until(() => g.clock.now - landed > (again ? 1.3 : 1.7) || (skip && g.clock.now - landed > 0.7))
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
  const diverSays = b.lollyOn(a).then(() => { if (who !== 'nine') b.brag(who); else if (b.once(L.nine.lolly)) b.once(L.defne.mine, { queue: true, still: () => phase !== 'done' }) })
  for (const f of b.folk) f.gaze()
  const early = g.load('dropSeen', false)
  const drop = b.hang()
  // The bathers get wiser from puzzle to puzzle.
  if (gag > 0) g.after(0.7, () => { if (!drop.fell) b.folk.forEach((f, i) => g.after(i * 0.12, () => { if (!drop.fell) f.shelter(gag === 1 && f.who === 'hanim' ? { who, state: last } : null) })) })
  if (!early) {
    g.save('dropSeen', true)
    // The very first drop waits until Tipi has explained it.
    void g.wait(1).then(() => { if (!drop.fell) return g.instruct(L.tipi.drop, { queue: true, still: () => !drop.fell }).then(() => drop.soon(3.5)) })
  } else if (gag === 2) {
    // "Rain, schmain!", as soon as the diver has finished. They shut their umbrellas. Then it falls.
    void (async () => {
      await g.wait(1.9); await diverSays; await Promise.race([b.spoken, g.wait(3.2)])
      if (drop.fell) return
      void g.say(L.amca.close); drop.soon(2.8)
      await g.wait(1.5)
      if (!drop.fell) b.folk.forEach(f => f.fold(0.5))
    })()
  } else drop.soon(3.5)
  await drop.poked
  phase = 'done'
  if (gag === 2) b.folk.forEach(f => f.fold(0.5))
  await b.drench(() => { if (gag === 0) b.folk[0].carry('soup') })
  a.act('cheer'); a.fig.express('joy'); void a.go(b.floating(), { d: 0.35, ease: 'back' })
  g.sfx('good')
  for (const x of [0.16, 0.84]) g.burst(g.view.x + g.view.w * x, g.view.y + g.view.h * 0.3, { n: 14, shape: ['star', 'paper'], power: 360 })
  let heard: Promise<unknown> = g.wait(0.9)
  if (gag === 0) { heard = Promise.race([g.say(L.amca.soup, { queue: true, still: () => !over }), g.wait(2.4)]); b.folk[0].mood('grumpy') } else if (gag === 1) b.folk.forEach(f => { if (f.who === 'hanim') { f.mood('wow'); f.fold(0) } else f.mood('joy') })
  await heard
  over = true
  signal()
  b.onPlan = b.onRow = b.onSkip = b.onPoke = b.onDrop = b.onReturned = () => {}
  // While she climbs out the camera draws back and the next tower grows.
  w.focus(null, 0.6)
  void b.leave(a)
  return { help }
}
