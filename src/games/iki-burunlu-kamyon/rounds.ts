import type { Garage } from './garage'
import { midDoor } from './layout'
import { L as SAY } from './lines'
import { suits, type Trouble } from './logic'
import type { Real } from './real'
import { Cats, Door, Gap, makeView, Nap, type TroubleView } from './troubles'
import { LEN } from './vehicles'

/** One customer, from the toot at the door to the empty hill. */
export async function playRound(h: Garage): Promise<void> {
  const { g, rig, mirror, saved } = h, p = h.coming!
  h.puzzle = p; h.coming = null; h.misses = 0
  g.sfx('toot'); h.drum.hide(true)
  const load = h.customer.load
  h.ceiling.on = false; void h.ceiling.up()
  void rig.leave(0.3)
  await h.customer.go()
  if (!saved.vehicles.includes(p.start.id)) saved.vehicles.push(p.start.id)
  const views = p.troubles.map(t => makeView(h, t)), view = <T extends TroubleView>(c: new (...a: never[]) => T) => views.find((v): v is T => v instanceof c)
  const ok = (t: Trouble) => suits(t, rig.half, rig.k, h.slack)
  h.fresh(p.start, p.start.k, load)
  views.forEach((v, i) => g.after(i * 0.3, () => void v.enter()))
  void rig.arrive(0.5)
  if (p.sheet) mirror.cover(rig.veiled = true)
  await g.wait(0.55)
  rig.glass(!p.sheet)
  void g.instruct(p.sheet ? SAY.tipi.sheet : views.length > 1 ? SAY.tipi.many : views[0].line)
  // The vehicle stands: from now on everything can be touched, even if the last of several troubles is still on its way.

  let was = views.map(v => ok(v.t)), turn = 0
  h.nudge = () => { const open = views.filter(v => !ok(v.t)), v = open[turn++ % Math.max(1, open.length)]; if (!v) return SAY.tipi.bell; v.wobble(); h.usta.look(v instanceof Gap ? 'child' : 'up'); return v.line }
  h.onChange = () => {
    if (!h.misses) return
    views.forEach((v, i) => { const now = ok(v.t); if (now !== was[i]) v.answer(now); was[i] = now })
  }
  /** Gülbahar at work, after the third miss. */
  let help: Promise<void> | null = null
  for (;;) {
    h.phase = 'round'; h.newTry()
    await h.next()
    let directed: Promise<unknown> | null = null, riders: Promise<unknown> | null = null
    const bad = views.find(v => !ok(v.t)), gap = view(Gap), nap = view(Nap), cats = view(Cats)
    // For a gap much has to happen, and it begins while the vehicle is still in the air: the cats get ready to jump on, because that one never goes out to them, and Gülbahar directs.
    const real = await h.ring(real => {
      if (bad || !gap) return
      if (cats) riders = g.wait(0.15).then(() => cats.board(real, 1.15))
      if (!nap) directed = Promise.race([g.say(SAY.gulbahar.reverse), g.wait(1.2)])
    })
    if (!bad) {
      g.hit()
      if (!h.misses) { h.rung[h.rung.length - 1].flag = true; real.wave(); h.usta.brow() }
      await succeed(h, real, { door: view(Door), cats, nap, gap }, riders, directed)
      break
    }
    h.misses++; g.miss(undefined, { quiet: true })
    await bad.gag(real)
    was = views.map(v => ok(v.t))
    // The third time Gülbahar takes care of it, while the vehicle is still on its way back: nobody has to wait for her.
    if (h.misses >= 3) help = lift(h, views.filter((_, i) => !was[i]))
    await h.comeBack(real)
    real.remove(); rig.settle(); rig.rebuild(); rig.visible = true; h.follow(); rig.thump()
    void mirror.land(0.2)
    if (!help && !(bad instanceof Nap)) void g.instruct(bad.line)
    await g.wait(0.2)
    if (help) break
  }
  // What was learned, and what comes next.
  const first = h.misses === 0, hand = h.misses === 2
  if (!help) saved.seen.lastWin = { ...rig.half }
  saved.seen.lastSet = p.set; saved.served++
  if (help) saved.level = Math.max(1, saved.level - 1)
  else if (saved.level < 6) saved.level++
  else if (first) saved.level = Math.min(8, saved.level + 1)
  else if (hand) saved.level--
  saved.top = Math.max(saved.top, saved.level)
  h.save()
  const leave = () => { views.forEach(v => v.leave()); rig.mood(rig.rest) }
  if (help) void help.then(leave); else leave()
  h.puzzle = null; h.nudge = null; h.onChange = null; h.misses = 0
  if (!help) { await h.back() }
  h.drum.hide(false)
  h.showTyres()
}

/** Gülbahar steps in and takes the troubles away, all at once and with one hand. The child has the mirror again before she has put it down. */
async function lift(h: Garage, bad: TroubleView[]): Promise<void> {
  const { g, usta, rig, L } = h
  // Whoever has just been woken by his own horn may finish his sentence.
  void Promise.race([g.until(() => !g.isTalking), g.wait(1)]).then(() => g.say(SAY.gulbahar.done))
  await usta.go(Math.min(g.W - 98, rig.foldX + rig.k * LEN * L.S + 84), L.usta.y + 10, 0.36)
  usta.pose({ arm: 'lift', look: [0, -1] })
  const errand = usta.errand
  await Promise.all(bad.map(async v => {
    const at = v.where()
    await v.lifted()
    g.sfx('good'); g.burst(at.x, at.y, { n: 14, shape: 'star' })
  }))
  await g.wait(0.3)
  // Unless somebody has rung the bell meanwhile and she is pushing a vehicle out already.
  if (usta.errand === errand) void usta.home(0.4)
}

interface Views { door?: Door; cats?: Cats; nap?: Nap; gap?: Gap }
/** Everything fits: whoever is tired goes to bed, and off it goes, each trouble solved in passing. */
async function succeed(h: Garage, real: Real, { door, cats, nap, gap }: Views, riders: Promise<unknown> | null, directed: Promise<unknown> | null): Promise<void> {
  const { g, usta } = h, L = h.L
  const line = gap ? SAY.gulbahar.fits : nap ? SAY.gulbahar.hush : SAY.gulbahar.done
  const off = () => { if (real.drivers.length) real.honk({ up: 5 }) }
  if (nap) {
    void nap.bed(real.root.x, real.root.y - 130 * L.S)
    await g.wait(0.12)
    await usta.go(Math.min(g.W - 30, real.root.x + real.w * L.S + 96), L.gy + 12, 0.3)
    await riders
    // Nobody at the wheel. One finger is enough.
    usta.pose({ arm: 'push', look: [1, 0] }); g.sfx('tap', { pitch: 1.4 }); void real.root.to({ rot: -2.5 }, { d: 0.12, delay: 0.06 })
    await g.wait(0.26)
    void real.root.to({ rot: 0 }, { d: 0.5, ease: 'elastic' })
  } else { real.face({ mood: 'joy' }); real.honk() }
  if (gap) {
    void usta.home(0.5)
    await riders
    await gap.park(real, directed)
    void g.cheer(line)
    // To the millimetre: that is worth a look.
    await g.wait(0.85)
    // The next one rolls up while this one is still leaving, as after every test drive.
    void h.goOut(real, 0.7).then(() => { off(); void h.away(real) })
    await g.wait(0.2)
  } else {
    void usta.home(0.5)
    if (door) {
      // Ducks, slips under the edge, and the shutter gives up.
      real.edgeOn()
      const low = L.S * 0.76
      await real.crab({ x: midDoor(L), y: L.door.y1 + 34 * L.S, scale: 0.8 * L.S }, { sec: 0.5 })
      void real.root.to({ sy: low * 0.62, sx: low * 1.08 }, { d: 0.16 }); g.sfx('squish')
      await g.wait(0.14)
      real.root.moveTo(h.yard)
      await real.root.to({ y: L.yard, x: midDoor(L) }, { d: 0.26 })
      void real.root.to({ sx: 0.68 * L.S, sy: 0.68 * L.S }, { d: 0.5, ease: 'elastic' })
      await door.open()
      g.sfx('thud', { pitch: 1.4 })
    } else {
      const out = h.goOut(real, 0.6)
      if (cats) { await g.wait(0.3); await cats.board(real, 1.5, out) } else await out
    }
    void g.cheer(line)
    // Much has happened already if somebody had to be put to bed first: then it does not linger in the door.
    const linger = nap ? 0.18 : 0.25
    await g.wait(linger)
    off()
    void h.away(real)
    await g.wait(linger)
  }
}
