import { L } from './lines'
import { LUMPS, type LumpId } from './lumps'
import { sing } from './moves'
import type { Play } from './play'
import { RANK } from './speech'

/** Rounds 1 to 3: whip every quilt away. The trombone is always in the first tower, everybody by the third. */
export async function rounds(p: Play, total: number): Promise<void> {
  const { g } = p, others = g.rnd.shuffle<LumpId>(['teapot', 'pin', 'duck', 'cheese'])
  const first: LumpId[] = g.rnd.shuffle(others.slice(0, 2))
  p.stack([{ lump: first[0], known: false }, { lump: 'trombone', known: true }, { lump: first[1], known: false }])
  g.progress(0, total)
  g.hintAfter = 1.9
  g.after(0.8, () => p.speech.task(L.tipi.pull))
  let whips = 0
  p.onWhip = f => {
    whips++
    if (f.lump === 'couple') { p.speech.say(RANK.tipi, L.tipi.peace); return }
    if (whips === 2 || g.rnd.chance(0.35)) g.after(0.75, () => p.speech.say(RANK.lump, g.rnd.pick([L.yassi.relief, L.yassi.flat]), { every: 14 }))
  }
  g.after(0.1, () => watchFirstWhip(p))
  await emptied(p)
  await Promise.all([freed(p), p.pamuk.bow(), p.speech.cheer()])

  g.progress(1, total)
  const second = g.rnd.shuffle<LumpId>(['trombone', ...first, 'couple'])
  p.giveJelly()
  await refill(p, second)
  g.after(0.3, () => { p.speech.quarrel(L.nimet.mine, L.hikmet.mine); tugOfWar(p) })
  await emptied(p)
  await Promise.all([freed(p), slurp(p), p.speech.cheer()])

  g.progress(2, total)
  await refill(p, g.rnd.shuffle<LumpId>([...second, ...others.slice(2)]))
  await emptied(p)
  p.storkLeaves()
  await Promise.all([freed(p), p.speech.cheer()])
}

/** A later visit opens with the child's own tallest tower, filled up from below to six. */
export async function remembered(p: Play, tower: readonly LumpId[], total: number): Promise<void> {
  const { g } = p, below = g.rnd.shuffle(LUMPS.filter(x => !tower.includes(x)))
  p.room.break()
  p.stack([...below, ...tower].map(lump => ({ lump, known: true })))
  p.seatStork()
  g.progress(0, total)
  g.hintAfter = 5
  // Tapped again, Tipi says what there is to do.
  g.after(0.8, () => { p.speech.task(L.tipi.pull, { silent: true }); p.speech.say(RANK.tipi, L.tipi.remember, { force: true }) })
  p.onWhip = f => { if (f.lump === 'couple') p.speech.say(RANK.tipi, L.tipi.peace); else if (g.rnd.chance(0.3)) g.after(0.75, () => p.speech.say(RANK.lump, L.yassi.relief, { every: 14 })) }
  await emptied(p)
  p.storkLeaves()
  await Promise.all([freed(p), p.speech.cheer()])
}

/** Hers. His. Hers. His. */
function tugOfWar(p: Play): void {
  const { g, tower } = p, f = tower.floors.find(x => x.lump === 'couple')
  for (let i = 0; i < 6; i++) g.after(i * 0.48, () => {
    if (!f || !tower.floors.includes(f) || tower.held || tower.flying) return
    f.body.vx += (i % 2 ? 1 : -1) * 420
    g.sfx('rustle', { vol: 0.45, pitch: i % 2 ? 0.8 : 1.2 })
  })
}

/** The joke has to land: she really has slept through it. */
function watchFirstWhip(p: Play): void {
  const { g } = p, n = p.tower.floors.length, stop = g.tick(() => {
    if (p.tower.floors.length === n || p.tower.flying) return
    stop()
    g.hintAfter = 5
    g.after(0.9, () => p.speech.say(RANK.tipi, L.tipi.slept))
  })
}
/** Whipping goes on until she lies on the bare mattress. */
async function emptied(p: Play): Promise<void> {
  p.hint = () => {
    const { floors } = p.tower
    return floors.length ? p.showWhip(floors.find(f => f.lump === 'trombone' && floors.length === 3) ?? floors[0]) : null
  }
  await new Promise<void>(done => { p.onBare = done })
  p.onBare = () => {}
  p.hint = () => null
}
/** Everybody who has just been freed sounds a chord. */
async function freed(p: Play): Promise<void> {
  await p.g.wait(0.45)
  for (const [i, l] of p.shelf.here.entries()) {
    sing(p.g, l.id, { vol: 0.42, delay: i * 0.03 })
    void l.sprite.hop(26 + (i % 2) * 10, 0.4); p.shelf.flash(l, 'joy', 1)
  }
}
/** The jelly has trembled long enough. */
async function slurp(p: Play): Promise<void> {
  const { g, pamuk, jelly } = p
  if (!jelly) return
  p.jelly = null
  const at = jelly.center(), mouth = () => ({ x: pamuk.body.x, y: pamuk.body.y - 92 * p.lay.pamuk.s })
  jelly.moveTo(p.air); jelly.at(at.x, at.y); jelly.toFront()
  pamuk.busy = true
  pamuk.look('wow', 'slurp')
  g.sfx('huup'); g.sfx('slideUp', { pitch: 0.8, vol: 0.6 })
  void jelly.to({ sx: 1.7, sy: 0.5 }, { d: 0.4, ease: 'in' })
  await jelly.to({ x: mouth().x - 30, y: mouth().y + 14 }, { d: 0.42, ease: 'in' })
  void jelly.to({ scale: 0.05, x: mouth().x }, { d: 0.12, ease: 'in' }).then(() => jelly.remove())
  void pamuk.body.squash(-0.2)
  g.sfx('bubble', { pitch: 0.7 })
  pamuk.look('yum', 'slurp')
  await g.wait(0.7)
  pamuk.busy = false
  pamuk.look('smile')
}

/** Pamuk ploughs into the shelf, and everything shoots back under her: lumps bottom first. */
async function refill(p: Play, list: readonly LumpId[]): Promise<void> {
  const { g, pamuk, shelf, tower } = p, s = p.lay.shelf
  p.stuffing()
  const to = g.pos({ x: s.x + s.cols * s.cw + 62, y: pamuk.body.y + 4 }, { x: 470, y: pamuk.body.y + 10 })
  await pamuk.stumble(to, 0.75)
  g.sfx('thud'); g.sfx('knock', { pitch: 0.8 }); g.sfx('crunch', { vol: 0.6 })
  g.burst(to.x - 60, to.y - 90, { n: 16, power: 420, shape: ['star', 'paper'] })
  const known = new Set(shelf.here.map(l => l.id)), parcels = pamuk.scatter(), under = () => ({ x: p.lay.cx, y: p.lay.bed.top - 20 })
  // The last one in lies at the bottom.
  await Promise.all([...list].reverse().map(async (id, i) => {
    const lump = shelf.get(id), parcel = parcels[i]
    await g.wait(i * 0.12)
    parcel.sprite.toFront()
    void parcel.sprite.to({ rot: 200, sx: 1.6, sy: 1.4 }, { d: 0.3, ease: 'in' })
    void parcel.sprite.leap(under().x, under().y, { d: 0.3, height: 120 }).then(() => parcel.sprite.remove())
    if (known.has(id)) await shelf.dive(lump, under, 0.3)
    else await g.wait(0.3)
    // Those two are far too busy quarrelling to hide.
    p.tuck(parcel.pattern, id, known.has(id) || id === 'couple', 10, i)
    g.sfx('pop', { pitch: 0.6 + i * 0.1 }); g.noise({ type: 'lowpass', from: 700, to: 260, dur: 0.16, vol: 0.2 })
    g.burst(under().x + (i % 2 ? 210 : -210), under().y, { n: 5, colors: ['#FFF9EE'], shape: 'dot', power: 220, size: 18, life: 0.6 })
    if (tower.floors.length === 6) throughTheCeiling(p)
  }))
  p.stuffed()
  pamuk.load(parcels.slice(list.length).map(x => { x.sprite.remove(); return x.pattern }))
  void pamuk.back()
}
/** Six floors are too many for this shop. */
export function throughTheCeiling(p: Play): void {
  const { g } = p, news = !p.room.broken
  p.room.breakThrough()
  if (news) g.after(0.35, () => p.speech.say(RANK.tipi, L.tipi.ceiling, { force: true }))
  p.seatStork()
}
/** While she is up there, every snore shakes plaster down. */
export function plasterRain(p: Play): void {
  p.beat.on(b => { if (b === 0 && p.tower.floors.length >= 5 && p.room.broken) p.room.crumbs(9) })
}
