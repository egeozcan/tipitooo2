import type { Game } from '../../kit'
import type { Garage } from './garage'
import { L as SAY } from './lines'
import { midDoor } from './layout'
import { rustemPushing } from './people'
import type { Real } from './real'

type Alive = () => boolean
/** Says a line and gives it the time it takes, but never waits longer than `max` seconds for it. */
const spoken = (g: Game, line: string, max: number): Promise<void> => Promise.race([g.say(line), g.wait(max)])
/** "Aaa! İkizim varmış!" is shouted in the very moment of the POF, so that nobody has to wait for it. Only on the first drive of a visit. */
export function shout(h: Garage, real: Real): void {
  if (!h.talks && real.drivers.length === 2 && !real.d.sky) h.shouted = spoken(h.g, SAY.rustem.twin, 1.6)
}
/** A spin round the yard without any customer. Resolves when it is nearly out of the door; the rest happens by itself. A push of the mirror (`cut`) hurries it. */
export async function testDrive(h: Garage, real: Real, alive: Alive, cut: Promise<void>): Promise<void> {
  const n = real.drivers.length
  if (!(await (real.d.sky ? twoDecks : n === 2 ? twoDrivers : n === 1 ? oneDriver : nobody)(h, real, alive, cut))) return
  h.leaving = 'now'
  const out = h.goOut(real, undefined, alive).then(ok => { if (ok && alive()) void h.away(real) })
  await Promise.race([out, h.g.wait(real.d.sky ? 1.2 : 0.75)])
}
/** "Bu yana!" "O yana!" Each wants to go his own way, so they go neither: sideways it is. */
async function twoDrivers(h: Garage, real: Real, alive: Alive, cut: Promise<void>): Promise<boolean> {
  // The very first time it is a scene of its own. Whoever comes back gets the twin, two honks and off, and the shouting on the next drive.
  const { g } = h, first = h.talks === 0, words = h.talks < 2 && (!first || h.firstVisit), root = real.root, x = root.x
  h.talks++
  h.whole = first && h.firstVisit
  if (first) {
    // The twin stops copying: a wink, and that was the last thing they did in step.
    real.face([{ mood: 'wow', look: [1, 0] }, { mood: 'cheeky' }])
    void real.drivers[1].s.hop(18, 0.3)
    await g.wait(0.55); if (!alive()) return false
    real.face([{ mood: 'joy', look: [1, 0] }, { mood: 'joy', look: [-1, 0] }])
    void real.drivers[0].s.hop(18, 0.3)
    await h.shouted; if (!alive()) return false
  } else real.face([{ mood: 'happy' }, { mood: 'cheeky' }])
  for (const side of [0, 1]) {
    const dir = side ? 1 : -1, far = words ? 28 : 18
    if (words) void g.say(side ? SAY.rustem.thatWay : SAY.rustem.thisWay)
    real.face(side ? [{ mood: 'grumpy', look: [1, 0] }, { mood: 'joy' }] : [{ mood: 'joy' }, { mood: 'grumpy', look: [-1, 0] }])
    h.usta.look(side ? 'front' : 'left')
    g.note('brass', side ? 57 : 53, { dur: words ? 0.2 : 0.3, vol: 0.28 })
    void real.drivers[side].s.squash(-0.2)
    void root.to({ rot: dir * (3 + far * 0.11), x: x + dir * far }, { d: 0.26, ease: 'back' })
    // Both have pulled: whoever wants the mirror back now gets it, and off they go at once.
    if (side) { h.whole = false; h.leaving = 'soon' }
    await (side ? Promise.race([g.wait(words ? 0.72 : 0.35), cut]) : g.wait(words ? 0.72 : 0.35)); if (!alive()) return false
  }
  void root.to({ rot: 0, x }, { d: 0.16 })
  real.face({ mood: 'joy' }); real.honk({ dur: 0.35 })
  void g.say(words ? SAY.rustem.sideways : SAY.gulbahar.done)
  return true
}
/** Wheels below and wheels above: this one rolls out head over heels. */
async function twoDecks(h: Garage, real: Real, alive: Alive): Promise<boolean> {
  real.face({ mood: 'wow' })
  void real.root.squash(0.2); real.honk()
  await h.g.wait(0.4); if (!alive()) return false
  real.face({ mood: 'joy' }); void h.g.say(SAY.gulbahar.done)
  return true
}
/** All alone at the wheel: a look to the left, a look to the right, a shrug. */
async function oneDriver(h: Garage, real: Real, alive: Alive): Promise<boolean> {
  const { g } = h, me = real.drivers[0].s
  for (const look of [-1, 1]) {
    real.face({ mood: 'wow', look: [look, 0] }); void me.to({ rot: look * 9 }, { d: 0.2, ease: 'back' }); g.sfx('tap', { pitch: 0.8 + look * 0.1 })
    await g.wait(0.42); if (!alive()) return false
  }
  void me.to({ rot: 0 }, { d: 0.2 }); void me.squash(-0.22); real.face({ mood: 'cheeky' }); g.sfx('boing', { pitch: 1.4, vol: 0.6 })
  await g.wait(0.35); if (!alive()) return false
  void g.say(SAY.gulbahar.done); real.honk()
  return true
}
/** Nobody at the wheel: Rüstem and Gülbahar push, first against each other, then together. */
async function nobody(h: Garage, real: Real, alive: Alive): Promise<boolean> {
  const { g, usta } = h, L = h.L, root = real.root, half = real.w * L.S, me = g.add(rustemPushing({ mood: 'grumpy', hat: 'cap' }), { x: root.x - half - 300, y: L.gy + 22, scale: L.S, parent: h.stand, inert: true })
  const over = () => { if (!me.removed) void me.to({ alpha: 0 }, { d: 0.15 }).then(() => me.remove()) }
  // A short one is shoved a little way in first, so that both pushers can be seen.
  const shove = Math.max(0, Math.min(50, g.W - 130 - root.x - half)), x = root.x + shove
  // Twice in a visit it is a scene; after that everybody knows what to do.
  const again = h.pushes++ >= 2
  if (again) void g.say(SAY.gulbahar.done); else void g.say(SAY.gulbahar.pushAll)
  void me.to({ x: x - half - 46 * L.S }, { d: 0.3 })
  void root.to({ x }, { d: 0.2, delay: 0.12 })
  void usta.go(Math.min(g.W - 20, x + half + 92), L.gy + 14, 0.34).then(() => { if (alive()) usta.pose({ arm: 'push', look: [1, 0] }) })
  await g.wait(0.45); if (!alive()) { over(); return false }
  g.sfx('creak'); void root.to({ sx: root.sy * 0.93, sy: root.sy * 1.05 }, { d: 0.2, ease: 'back' })
  for (let i = 0; i < (again ? 1 : 4); i++) { void root.shake(5); void me.squash(0.08); await g.wait(0.14); if (!alive()) { over(); return false } }
  me.draw(rustemPushing({ mood: 'wow', hat: 'cap' })); g.sfx('pop'); void root.to({ sx: root.sy }, { d: 0.3, ease: 'elastic' })
  await g.wait(again ? 0.12 : 0.3); if (!alive()) { over(); return false }
  // Together, then: out it goes, and Rüstem after it.
  root.sx = root.sy = L.S
  me.draw(rustemPushing({ mood: 'joy', hat: 'cap' })); void usta.home(0.5)
  g.sfx('slideUp', { pitch: 0.9 })
  void me.to({ scale: 0.66 * L.S }, { d: 0.9 })
  void (async () => { for (let i = 1; i <= 4 && !me.removed; i++) await me.leap(me.x + (midDoor(L) - half * 0.5 - me.x) * (i / 4), me.y + (L.yard + 18 - me.y) * (i / 4), { d: 0.25, height: 26 }); over() })()
  return true
}
