import type { Move } from '../../kit'
import { WHO } from './body'
import { ending } from './endings'
import { pullPath } from './hints'
import { L } from './lines'
import { K } from './palette'
import { onWheel } from './layout'
import { enter } from './rounds'
import { squeal } from './rides'
import type { Shape } from './shapes'
import type { Show } from './show'

const ALL: readonly Shape[] = ['dip', 'hill', 'bump', 'spike']

/** Night. No goals, no pin: every shape stays and rides on every turn. Resolves when the child has the wheel baked. */
export async function openPlay(show: Show): Promise<void> {
  const { g, wheel, organ, paddle, hook } = show
  show.sky(4, 2)
  for (const x of show.goals) x.leave()
  show.goals = []
  void g.tween(show.pin.away, { n: 1 }, { d: 0.5, ease: 'inBack' })
  show.met = ALL; show.lullaby = false; show.dir = 1
  await fillSeats(show)
  show.open = show.live = true
  void g.instruct(L.tipi.open, { queue: true })

  let rides = 0, riding = false, extra = false, baking = false, done: () => void = () => {}
  const over = new Promise<void>(r => { done = r })
  const shaped = () => wheel.lumps.filter(l => l.shape).length
  g.tick(() => { organ.ready = !riding && !baking && shaped() >= 3 })

  show.mayBake = () => rides > 0 && !riding && !baking

  const ride = async (): Promise<void> => {
    if (baking) return
    // Pulled once more while it turns: one extra, fast lap.
    if (riding) { if (show.live && !extra) { extra = true; g.sfx('whoosh'); void organ.sprite.squash(0.1) } return }
    if (!shaped()) { void organ.pull(false); return }
    riding = true; extra = false
    g.hintAfter = Infinity
    await organ.pull(true)
    organ.speed = 300
    show.talk.chat(L.saziye.wait)
    const few = shaped() < 3, lap = async (speed: number) => {
      let left = 360
      const off = g.tick(() => { left -= Math.abs(wheel.turned) })
      show.steady = speed
      await g.until(() => left <= 0)
      off()
    }
    await lap(few ? 75 : 45)
    organ.speed = 560
    await lap(90)
    if (extra) await lap(130)
    show.live = false; show.steady = 0
    void organ.stop()
    const shapes = wheel.shapes
    await ending(show, rides === 0 && !g.load('rode', false) ? 'spike' : commonest(shapes, show.lastShape))
    g.save('rode', true)
    if (shapes.some(Boolean)) g.save('baked', shapes)
    rides++
    riding = false; show.live = true
    show.talk.chat(L.civik.again)
    // From now on the peel is the next thing to show, but only to a child who has nothing left to try.
    void g.instruct(L.saziye.bake, { silent: true })
    g.hintAfter = 20
  }
  show.onOrgan = () => void ride()
  show.onHook = () => {
    const mine = wheel.shapes, other = hook.shapes
    if (riding || baking || !other || !mine.some(Boolean)) { hook.toot(s => show.barrel.read(s)); return }
    g.sfx('magic'); g.sfx('whoosh')
    wheel.lumps.forEach((l, i) => { wheel.shape(l, other[i]); wheel.poke(l, 0.8) })
    hook.hang(mine); void hook.wheel.pop(1.3)
  }
  show.onBake = async () => {
    baking = true
    let cancelled = false
    show.onTouch = () => { cancelled = true }
    show.live = false; show.steady = 60
    const spot = () => ({ x: show.l.hub.x, y: g.pos(640, 690) })
    void paddle.sprite.to({ ...spot(), rot: 0, scale: 0.9 }, { d: 0.25 })
    g.sfx('whoosh', { pitch: 0.6 }); g.sfx('sparkle', { pitch: 0.8 })
    void g.tween(wheel, { baked: 1 }, { d: 1.9, ease: 'linear' })
    const steam = g.every(0.22, () => { const p = onWheel(show.l, g.rnd.float(-55, 55)); g.burst(p.x, p.y, { n: 2, shape: 'dot', colors: ['#FFF4E0', '#FFD9A0'], power: 60, size: 22, gravity: -160, life: 0.9 }) })
    await Promise.race([g.wait(2), g.until(() => cancelled)])
    steam(); show.onTouch = () => {}; show.steady = 0
    if (cancelled) { void g.tween(wheel, { baked: 0 }, { d: 0.4 }); void paddle.home(); baking = false; show.live = true; return }
    await finale(show)
    done()
  }
  g.nextMove((): Move | null => {
    if (baking || wheel.hold || (riding && !show.live)) return null
    if (riding) { return { tap: wheel.knob(wheel.nearest(-28)) } }
    if (rides) return { drag: [paddle.sprite, { x: show.l.hub.x, y: g.pos(625, 680) }] }
    const n = shaped()
    if (n >= 3) return { tap: organ.crank }
    const free = [-42, 0, 40].find(a => !wheel.nearest(a).shape)
    return free === undefined ? { tap: organ.crank } : { drag: pullPath(show, free, (['bump', 'dip', 'spike'] as const)[n]) }
  })
  await over
}

/** All three in the row for the night. */
async function fillSeats(show: Show): Promise<void> {
  const { g } = show, free = [1, 0, 2].filter(i => !show.riders.some(r => r.seat === i))
  for (const who of WHO) if (!show.rider(who)) enter(show, who, free.shift()!)
  for (const r of show.riders) { r.asleep = false; r.depth = 0 }
  await g.wait(0.8)
}
const commonest = (shapes: readonly (Shape | null)[], last: Shape): Shape => {
  const count = (s: Shape) => shapes.filter(x => x === s).length
  return ALL.reduce((a, b) => (count(b) > count(a) || (count(b) === count(a) && b === last) ? b : a), last)
}

/** The golden wheel goes to its hook and plays the child's tune. Everybody salutes, gravely. Almost everybody. */
async function finale(show: Show): Promise<void> {
  const { g, wheel, hook, paddle } = show, shapes = wheel.shapes.some(Boolean) ? wheel.shapes : wheel.shapes.map((_, i) => (i % 2 ? null : ('bump' as Shape)))
  g.nextMove(() => null)
  g.save('baked', shapes)
  for (const r of show.riders) r.busy = true
  hook.hang(null)
  void paddle.sprite.to({ y: g.view.y + g.view.h + 200, rot: 30, alpha: 0 }, { d: 0.5, ease: 'inBack' })
  const { hub } = show.l
  g.sfx('whoosh')
  // The buckets hop down on the boards while the wheel leaves its place.
  for (const r of show.riders) { void g.tween(r as { ground: number }, { ground: 1 }, { d: 0.6, ease: 'bounce' }); r.puppet.take('salute', 'solemn', 0.25) }
  // It rises behind them like a sun, plays the child's tune once round …
  const high = { x: 0, y: g.pos(205, 295) - hub.y }
  show.steady = 130
  show.watch(() => ({ x: hub.x, y: hub.y + high.y }), 2.3)
  await g.tween(wheel.look, { scale: g.pos(0.5, 0.62), ...high }, { d: 0.75, ease: 'back' })
  g.sfx('good'); g.fx.ring(hub.x, hub.y + high.y, 230, K.bulb, 0.7); g.burst(hub.x, hub.y + high.y, { n: 26, shape: 'star', power: 620, size: 24 })
  shapes.forEach((s, i) => { if (s) g.after(0.2 + i * 0.15, () => show.barrel.read(s)) })
  await g.wait(1.5)
  // … and goes home to its hook.
  g.sfx('whoosh'); wheel.moveTo(show.above)
  await g.tween(wheel.look, { scale: 0.1, x: hook.sprite.x - hub.x, y: hook.sprite.y - hub.y }, { d: 0.55, ease: 'inOut' })
  show.steady = 0
  wheel.visible = false
  hook.hang(shapes); void hook.sprite.pop(1.35)
  g.sfx('snap', { pitch: 0.8 }); g.burst(hook.sprite.x, hook.sprite.y, { n: 18, shape: 'star', power: 340 })
  show.watch(() => hook.sprite, 1.2)
  void paddle.home(false)
  await g.wait(0.8)
  const h = show.rider('husmen')!
  squeal(show, h); h.puppet.take('cover', 'shy', 0.08); h.puppet.stretch.y = 1.12; void g.tween(h.puppet.stretch, { y: 1 }, { d: 0.6, ease: 'elastic' })
  for (const r of show.riders) if (r !== h) { r.puppet.take('hang', 'grin') ; r.puppet.look.x = Math.sign(h.home.x - r.home.x) }
  g.sfx('kikir')
  await g.wait(1)
}
