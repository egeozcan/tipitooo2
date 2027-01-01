import type { Who } from './body'
import { L } from './lines'
import { pose, type Pose } from './poses'
import { squeal } from './rides'
import type { Rider } from './rider'
import type { Shape } from './shapes'
import type { Show } from './show'
import type { Wrestler } from './wrestler'

/** How a big ride ends is decided by the dough: its commonest shape. About three seconds each. */
export async function ending(show: Show, shape: Shape): Promise<void> {
  const { g } = show
  // The last rides have to be over, also the short ones: they end by setting everybody free, in the middle of the scene.
  await Promise.race([g.until(() => show.riders.every(r => !r.airborne && !r.busy)), g.wait(1.4)])
  for (const r of show.riders) { r.busy = true; r.asleep = false; r.puppet.shiver = 0; r.puppet.moustache(r.who); r.bucketOf(r.who) }
  if (shape === 'spike') await oneUmbrella(show)
  else if (shape === 'bump') await mixedUp(show)
  else if (shape === 'hill') await oneBed(show)
  else await upsideDown(show)
  for (const r of show.riders) { r.busy = r.airborne = false; r.puppet.take('rest') }
}

type Spot = { x: number; y: number; rot: number }
const RAD = Math.PI / 180
/** A place in this bucket, seen from the stage … */
const outOf = ({ unit }: Rider, at: Spot): Spot => {
  const c = Math.cos(unit.rot * RAD) * unit.scale, s = Math.sin(unit.rot * RAD) * unit.scale
  return { x: unit.x + at.x * c - at.y * s, y: unit.y + at.x * s + at.y * c, rot: at.rot + unit.rot }
}
/** … and a place on the stage, seen from this bucket. */
const into = ({ unit }: Rider, at: Spot): Spot => {
  const c = Math.cos(unit.rot * RAD) / unit.scale, s = Math.sin(unit.rot * RAD) / unit.scale, x = at.x - unit.x, y = at.y - unit.y
  return { x: x * c + y * s, y: y * c - x * s, rot: at.rot - unit.rot }
}
/**
 * Jumps out of one bucket into another. A bucket hides whatever is lower than its rim, also far beside it, so he changes over
 * at the top of the jump, where his feet are above both. `rim`: he sits down on it. `legs`: how much of them is left when he has landed.
 */
async function hopOver(show: Show, p: Wrestler, from: Rider, to: Rider, goal: Spot & { rim?: boolean; legs?: number }, d: number): Promise<void> {
  const start = { ...p.at }, t = { n: 0 }
  const { rim, legs = 0 } = goal
  let over = false
  await show.g.tween(t, { n: 1 }, {
    d, ease: 'linear',
    onUpdate: () => {
      const a = outOf(from, start), b = outOf(to, goal), side = Math.max(0, Math.min(1, (t.n - 0.12) / 0.76)), s = side * side * (3 - 2 * side)
      if (!over && t.n >= 0.5) { over = true; (rim ? to.outside : to.inside).append(p.root) }
      Object.assign(p.at, into(over ? to : from, { x: a.x + (b.x - a.x) * s, y: a.y + (b.y - a.y) * t.n - Math.sin(t.n * Math.PI) * 170, rot: a.rot + (b.rot - a.rot) * t.n }))
      p.legs = Math.max(legs, Math.min(1, (1 - t.n) * 4))
    },
  })
}
const arrive = (r: Rider) => { const p = r.puppet; p.legs = p.flap = 0; p.at.x = p.at.y = p.at.rot = 0; r.airborne = false }

/** All three off the top of the screen. */
async function allOff(show: Show): Promise<void> {
  const { g } = show
  show.riders.forEach((r, i) => g.after(i * 0.07, () => {
    const p = r.puppet, t = { n: 0 }, far = (r.home.y - g.view.y + 190) / show.l.size
    r.airborne = true; r.kick(520)
    p.take('fly', 'squeal', 0.1); p.legs = 1; p.flap = 1
    squeal(show, r, 1, 1.1)
    void g.tween(t, { n: 1 }, { d: 0.42, ease: 'linear', onUpdate: () => { p.at.y = -far * t.n ** 1.2 } })
  }))
  g.sfx('boing')
  await g.wait(0.62)
  show.hush(0.6)
}

/** One tiny umbrella for three: Minik holds it, huge Hüsmen hangs from his foot, and Dursun from Hüsmen's. */
async function oneUmbrella(show: Show): Promise<void> {
  const { g } = show, mid = show.riders.find(r => r.seat === 1)!, line = (['minik', 'husmen', 'dursun'] as Who[]).map(w => show.rider(w)!)
  await allOff(show)
  await g.wait(0.4)
  // For this scene they all live in the middle bucket; the lowest is drawn in front.
  for (const r of line) { mid.inside.append(r.puppet.root); r.puppet.at.x = r.puppet.at.y = r.puppet.at.rot = 0; r.puppet.flap = 0.1 }
  const [minik, husmen, dursun] = line.map(r => r.puppet)
  minik.take('umbrella', 'proud', 0.01); minik.umbrella(0.86)
  husmen.take('hangOn', 'wide', 0.01); dursun.take('hangOn', 'sorry', 0.01)
  g.sfx('pop', { pitch: 1.8 })
  show.talk.say(L.minik.umbrella, 3)
  // Small in the distance, so that the whole chain fits between the lifted bucket and the speech bubble. Each hangs from the feet of the one above.
  const rim = (mid.home.y - g.view.y) / show.l.size, k = Math.max(0.43, Math.min(0.65, (rim - 310) / 830)), foot = (p: Wrestler) => 18 + p.b.legs * 1.3, grip = (p: Wrestler) => 22 + p.b.headR - p.b.headY
  const up = { h: foot(husmen) + grip(dursun), m: foot(husmen) + grip(dursun) + foot(minik) + grip(husmen) }, t = { n: 0 }
  for (const p of [minik, husmen, dursun]) { p.size = k; p.legs = 1 }
  const chain = (n: number) => {
    const y = -foot(dursun) * k - (rim + 20) * (1 - n), swing = Math.sin(n * 11) * (1 - n * 0.6)
    for (const [p, above, late] of [[dursun, 0, 1], [husmen, up.h, 0.62], [minik, up.m, 0.3]] as const) { p.at.x = swing * 46 * late; p.at.y = y - above * k; p.at.rot = Math.cos(n * 11 - late) * 9 * (1 - n * 0.6) }
  }
  await g.tween(t, { n: 1 }, { d: 2.4, ease: 'out', onUpdate: () => chain(t.n) })
  // KÜT! One bucket, three moustaches.
  minik.umbrella(0)
  const from = line.map(r => r.puppet.at.y), to = [-186, -98, 0], s = { n: 0 }
  for (const p of [minik, husmen, dursun]) { p.take('hang', 'baffled', 0.12); p.legs = 0; p.flap = 0; p.at.rot = 0 }
  for (const [i, pitch] of [1.2, 1, 0.8].entries()) g.after(0.05 + i * 0.07, () => { g.sfx('thud', { pitch }); mid.kick(-420) })
  await g.tween(s, { n: 1 }, { d: 0.22, ease: 'in', onUpdate: () => line.forEach((r, i) => { const p = r.puppet; p.at.y = from[i] + (to[i] - from[i]) * s.n; p.at.x *= 1 - s.n; p.size = k + (1 - k) * s.n }) })
  g.burst(mid.home.x, mid.home.y + 80, { n: 16, shape: 'dot', colors: ['#FFF4E0', '#F6DDB0'], power: 320, size: 20, angle: -90, spread: 170 })
  for (const p of [minik, husmen, dursun]) { p.stretch.y = 0.7; void g.tween(p.stretch, { y: 1 }, { d: 0.7, ease: 'elastic' }) }
  await g.wait(0.8)
  g.sfx('kikir')
  for (const p of [minik, husmen, dursun]) p.take('hang', 'grin')
  await g.wait(0.75)
  await home(show, mid)
}

/** Back from the shared bucket, everybody to his own. */
async function home(show: Show, mid: Rider): Promise<void> {
  const { g } = show
  g.sfx('boing', { pitch: 1.2 })
  await Promise.all(show.riders.map(async (r, i) => {
    r.puppet.take('fly', 'grin', 0.12)
    await hopOver(show, r.puppet, mid, r, { x: 0, y: 0, rot: 0 }, 0.55 + i * 0.05)
    arrive(r); r.kick(-420); g.sfx('thud', { pitch: 1.3, vol: 0.6 })
  }))
}

/** They come down in the wrong buckets, with the wrong moustaches, and stay like that until the next ride. */
async function mixedUp(show: Show): Promise<void> {
  const { g } = show
  await allOff(show)
  const row = show.row, owners = row.map(r => r.who), shift = g.rnd.pick([1, 2])
  row.forEach((r, i) => { const other = owners[(i + shift) % 3]; r.puppet.moustache(other) })
  // The buckets stay where they are.
  const seats = row.map(r => r.seat), raised = row.map(r => r.raised)
  row.forEach((r, i) => { const n = (i + 1) % 3; r.moveTo(seats[n], owners[n], raised[n]); show.carry(r) })
  await g.wait(0.45)
  await Promise.all(show.riders.map(async (r, i) => {
    const p = r.puppet, far = (r.home.y - g.view.y + 190) / show.l.size, t = { n: 0 }
    await g.wait(i * 0.16)
    await g.tween(t, { n: 1 }, { d: 0.42, ease: 'linear', onUpdate: () => { p.at.y = -far * (1 - t.n ** 2) } })
    arrive(r); r.kick(-620); g.sfx('thud', { pitch: 0.8 + i * 0.2 })
    p.take('grip', 'baffled', 0.1); p.stretch.y = 0.68; void g.tween(p.stretch, { y: 1 }, { d: 0.65, ease: 'elastic' })
  }))
  await g.wait(0.45)
  for (const r of show.riders) { r.puppet.take('tidy', 'baffled'); r.puppet.look.x = r.seat === 0 ? 1 : -1 }
  g.sfx('hmm', { pitch: 0.8 })
  await g.wait(0.8)
  for (const r of show.riders) r.puppet.take('shrug', 'grin')
  g.sfx('kikir')
  await g.wait(0.6)
}

/** Everybody asleep in one bucket, each with his neighbour's thumb in his mouth. */
async function oneBed(show: Show): Promise<void> {
  const { g } = show, mid = show.riders.find(r => r.seat === 1)!, husmen = show.rider('husmen')!, dursun = show.rider('dursun')!, minik = show.rider('minik')!
  const place = new Map([[dursun, { x: -64, y: -20, rot: -8, legs: 1, rim: true }], [husmen, { x: 6, y: -58, rot: 4, legs: 1 }], [minik, { x: 68, y: -20, rot: 10, legs: 1, rim: true }]])
  g.sfx('creak'); g.sfx('swish')
  // Hüsmen sits in it, the other two on its rim, and lean on him.
  await Promise.all([husmen, dursun, minik].map(async r => {
    r.puppet.take('rock', 'asleep', 0.3)
    await hopOver(show, r.puppet, r, mid, place.get(r)!, 0.6)
  }))
  g.sfx('thud', { pitch: 0.9, vol: 0.5 }); mid.kick(-300)
  const thumb = (from: Rider, side: 'l' | 'r', to: Rider) => {
    const a = place.get(from)!, m = to.puppet.mouth, b: Partial<Pose> = side === 'l' ? { lx: m.x - a.x, ly: m.y - a.y, lb: -0.3 } : { rx: m.x - a.x, ry: m.y - a.y, rb: 0.3 }
    void g.tween(from.puppet.p, b, { d: 0.35, ease: 'back' })
  }
  for (const r of [husmen, dursun, minik]) Object.assign(r.puppet.p, pose('hang', r.puppet.b, r.who === 'dursun'))
  thumb(husmen, 'l', dursun); thumb(minik, 'l', husmen); thumb(husmen, 'r', minik)
  for (let i = 0; i < 2; i++) { g.sfx('horlama', { pitch: [1, 0.75][i] }); for (const [k, n] of [72, 67].entries()) g.note('bell', n, { vol: 0.16, delay: 0.5 + k * 0.3 }); await g.wait(1) }
  g.sfx('pop'); for (const r of show.riders) r.puppet.take('cover', 'wide', 0.1)
  await g.wait(0.35)
  await home(show, mid)
}

/** Buckets upside down. Three moustaches look out. */
async function upsideDown(show: Show): Promise<void> {
  const { g } = show
  const turn = (r: Rider, from: number, to: number) => {
    const t = { n: from }
    g.sfx('whoosh', { pitch: 1.2, vol: 0.5 })
    return g.tween(t, { n: to }, { d: 0.42, ease: 'inOut', onUpdate: () => { r.flip(t.n); r.off.y = -Math.sin(Math.abs(t.n) * Math.PI) * 120 } }).then(() => { r.off.y = 0; r.kick(-480); g.sfx('knock', { pitch: 0.8 }) })
  }
  await Promise.all(show.riders.map(async r => { r.puppet.take('duck', 'wide', 0.1); await g.wait(0.12 * (r.seat + 1)); await turn(r, 0, 1) }))
  const wag = g.tick(() => { for (const r of show.riders) r.flip(1) })
  await g.wait(0.5); g.sfx('kikir', { pitch: 0.7 })
  await g.wait(0.9)
  show.talk.say(L.minik.peek, 3)
  wag()
  await Promise.all(show.riders.map(async r => { await g.wait(0.1 * r.seat); await turn(r, 1, 0); r.puppet.take('high', 'grin', 0.15) }))
  await g.wait(0.45)
}
