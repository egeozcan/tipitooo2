import { C } from '../../kit'
import { Bus, bumperArt } from './bus'
import { Customer } from './customer'
import { layout } from './layout'
import { L } from './lines'
import { Loose } from './loose'
import { P } from './palette'
import type { PersonId } from './people'
import { uprightLodger } from './poke'
import type { Shop } from './shop'
import { THINGS, type ThingId } from './things'

const ROAD = 300, TURN = 200
/** A fast dolmuş that is combed sideways slips away: for how long it dashes, how much faster it is then, and the time until the same finger can startle it again. */
const DASH = { sec: 0.35, k: 2.7, rest: 0.8 }
/** One stroke of the comb, and when it has missed (0: not yet). It misses once at most; who scrubs on without lifting the finger has tried again after a moment. */
interface Stroke { touch: number; missed: number }

/** Round 5: lamps glide behind the hair. `fast`: from the third visit on, and only a hole in front of them helps, or the third try. */
export async function chase(shop: Shop, fast: boolean): Promise<void> {
  const { g, hair, combing, nest, talk } = shop
  const lamp = { x: -TURN, dir: 1, a: 0 }, speed = fast ? 165 : 60
  let caught = false, misses = 0, honk = 0, lit = !fast, startled = -9, stroke: Stroke = { touch: -1, missed: 0 }
  /** Holes in the hair wait for the lamps to run into them. */
  let holes: { x: number; tap: boolean; until: number; by: Stroke }[] = []
  nest.art.bumper = uprightLodger(bumperArt(), 'bumper', 120)
  shop.taker = null
  g.music('market')
  g.sfx('dat')
  talk.task(fast ? L.tipi.ahead : L.tipi.light)
  const waits = () => misses >= 3
  const miss = (s: Stroke) => { if (s.missed) return false; s.missed = g.clock.now; misses++; return true }
  await new Promise<void>(done => {
    const stop = () => { caught = true; off(); combing.onComb = () => {}; done() }
    const off = g.tick((dt, now) => {
      if (fast && !waits()) { honk += dt; if (honk > 2.5) { honk = 0; g.sfx('dat') } lit = honk < 1 } else lit = true
      if (!waits()) lamp.x += lamp.dir * speed * (now - startled < DASH.sec ? DASH.k : 1) * dt
      if (Math.abs(lamp.x) > TURN) { lamp.x = Math.sign(lamp.x) * TURN; lamp.dir = -lamp.dir }
      lamp.a += ((lit ? 1 : 0) - lamp.a) * Math.min(1, dt * 12)
      hair.glow = { x: lamp.x, y: ROAD + Math.sin(now * 24) * 1.5, a: lamp.a }
      if (holes.some(h => Math.abs(h.x - lamp.x) < 48)) return stop()
      for (const h of holes) if (now > h.until && miss(h.by)) g.sfx('giggle', { pitch: 1.4, vol: 0.5 })
      holes = holes.filter(h => now <= h.until)
    })
    /** Combed straight across: it honks, giggles and dashes on. The third time it has had enough. */
    const startle = () => {
      const now = g.clock.now
      if (now - startled < DASH.sec || stroke.missed === startled) return
      miss(stroke)
      if (waits()) return stop()
      startled = now; honk = 0
      g.sfx('dat'); g.after(0.14, () => g.sfx('giggle', { pitch: 1.4, vol: 0.6 }))
      hair.kick({ x: lamp.x, y: ROAD }, 380)
    }
    combing.onComb = (b, upright, tap) => {
      if (caught || Math.abs(b.y - ROAD) > 85) return
      if (!fast || waits()) { if (Math.abs(b.x - lamp.x) < 100) stop(); return }
      const now = g.clock.now
      if (stroke.touch !== combing.touches || (stroke.missed && now - stroke.missed > DASH.rest)) stroke = { touch: combing.touches, missed: 0 }
      if (!upright && !tap) { if (Math.abs(b.x - lamp.x) < 100) startle(); return }
      if (!holes.some(h => h.by === stroke && h.tap === tap && Math.abs(h.x - b.x) <= 30)) holes.push({ x: b.x, tap, until: now + (tap ? 1.1 : 2.3), by: stroke })
    }
    shop.hint = () => {
      if (caught) return null
      if (!fast || waits()) return { tap: shop.at({ x: Math.max(-TURN, Math.min(TURN, lamp.x + lamp.dir * speed * 0.1)), y: ROAD }) }
      let x = lamp.x + lamp.dir * 140
      if (Math.abs(x) > TURN) x = Math.sign(x) * TURN
      return holes.length ? null : shop.column(x, 170, 420)
    }
  })

  // It brakes, and its bumper pushes through the hair.
  g.sfx('fren', { vol: 0.6 }); hair.glow = null
  nest.cover()
  const h = nest.add('bumper', 0, { x: Math.max(-130, Math.min(130, lamp.x)), y: ROAD + 10 }, true)
  hair.kick(h, 500); nest.show(h)
  shop.dede.mood('wow', [0, 1])
  talk.clear(); talk.task(L.tipi.huge)
  let out = false
  shop.hint = () => (out ? null : { tap: nest.where(h) })
  await new Promise<void>(done => { shop.onBumper = () => { if (!out) { out = true; done() } } })
  shop.onBumper = () => {}
  // Every strand goes along, and Dede's shoes leave the floor.
  const pull = { v: 0 }
  g.sfx('creak'); g.sfx('slideUp', { pitch: 0.6 })
  await g.tween(pull, { v: 1 }, { d: 0.3, ease: 'out', onUpdate: () => { shop.dede.strain(pull.v); h.poke?.drag(0, 30 * pull.v); hair.tug = { x: h.x, y: h.y, dx: 0, dy: 70 * pull.v, reach: 640 } } })
  hair.tug = null
  nest.remove(h)
  shop.dede.strain(0); shop.dede.jolt()
}

/** The beard opens like a curtain, the dolmuş rolls out, and somebody gets off. */
export async function arrival(shop: Shop, who: PersonId, onTap: () => void): Promise<Customer> {
  const { g, hair, dede, talk, shelf } = shop
  talk.clear()
  shop.hint = () => null
  g.sfx('dat'); g.sfx('boyoyoyng', { pitch: 0.7 }); g.sfx('motor', { vol: 0.6 })
  hair.kick({ x: 0, y: 200 }, 1400)
  void g.tween(hair, { curtain: 1 }, { d: 0.9, ease: 'out' })
  rain(shop)

  const bus = new Bus(g, who), s = bus.sprite
  dede.front.toFront()
  const stop = () => layout(g).road
  const way = { t: 0 }, from = shop.at({ x: 0, y: 265 })
  const roll = () => { const to = stop(), k = way.t; s.at(from.x + (to.x - from.x) * k - Math.sin(k * Math.PI) * 60, from.y + (to.y - from.y) * k); s.scale = 0.34 + 0.66 * k }
  roll()
  const shaking = g.every(0.12, () => bus.rattle())
  await g.tween(way, { t: 1 }, { d: 1.15, ease: 'inOut', onUpdate: roll })
  shaking()
  const offLayout = g.onLayout(() => { const to = stop(); s.stop(); s.at(to.x, to.y); s.scale = 1 })
  g.sfx('fren', { vol: 0.6 }); bus.brake()
  g.burst(s.x + 170, s.y + 90, { n: 8, shape: 'dot', colors: [P.floorDark, C.snow], power: 200, angle: -30, spread: 60, size: 24, gravity: -20, life: 0.5 })
  dede.mood('joy')

  // What lies on the counter stands in front of the dolmuş: it keeps quiet until somebody has got off, so that every touch reaches the door.
  shelf.rest(true)
  // From now on the door opens when it is touched; the last word of the passenger opens it, too.
  s.touchable = true
  let opened = false, asked = false
  const arrived = g.clock.now
  const ask = () => { asked = true; bus.knock(); return g.say(L.yolcu.stop) }
  await new Promise<void>(done => {
    // Whoever is quicker than the passenger still hears them.
    const open = () => { if (opened) return; opened = true; if (!asked) void ask(); done() }
    // Somebody who was still pulling hits the bus the moment it brakes: that only shakes it.
    g.tap(s, () => { if (g.clock.now - arrived < 0.6) bus.rattle(); else open() })
    shop.hint = () => (opened ? null : { tap: { x: s.x + 24, y: s.y } })
    g.after(0.7, () => { if (!opened) void ask().then(() => g.after(0.5, open)) })
  })
  shop.hint = () => null
  s.touchable = false
  bus.open()
  const c = new Customer(g, who, null, 0, 0, onTap), l = layout(g).customer, r = c.person.root
  shop.customer = c
  r.at((s.x + 25 - l.x) / l.s, (s.y + 72 - l.y) / l.s); c.person.feel('joy')
  void r.pop(1.1)
  await g.wait(0.22)
  c.person.stride = who === 'teyze' ? 24 : 46
  await r.to({ x: 0, y: 0 }, { d: 0.65, ease: 'inOut' })
  c.person.stride = 0; c.state = 'happy'
  shelf.rest(false)
  bus.shut(); offLayout()
  g.sfx('dat'); g.sfx('motor', { vol: 0.6 })
  void s.to({ x: g.view.x + g.view.w + 260 }, { d: 0.85, ease: 'in' }).then(() => s.remove())
  void g.tween(hair, { curtain: 0 }, { d: 0.5, ease: 'inOut' })
  return c
}

/** Whatever is still in the beard falls out of it and onto the shelf. */
function rain(shop: Shop): void {
  const { g, nest } = shop
  nest.items.filter(h => (THINGS as readonly string[]).includes(h.id)).forEach((h, i) => {
    const p = nest.where(h), t = new Loose(g, h.id as ThingId, h.which, { x: h.x, y: h.y })
    nest.remove(h)
    t.sprite.at(p.x, p.y); t.sprite.scale = 0.3
    g.after(i * 0.16, () => void shop.shelf.put(t, { d: 0.6, height: 190 }))
  })
  for (const h of [...nest.items]) nest.remove(h)
}
