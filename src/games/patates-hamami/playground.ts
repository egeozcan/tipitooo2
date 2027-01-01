import type { Move } from '../../kit'
import type { Bath } from './bath'
import { Finale, POSES, type PoseName } from './finale'
import type { Hints } from './hints'
import { layoutOf } from './layout'
import { L } from './lines'
import type { Potato } from './potato'
import type { Rope } from './rope'
import { offer } from './rounds'
import { plain } from './rules'
import type { Spare } from './spare'
import { WEARS, type Wear } from './wear'

/** Taps on the open door count as "I am leaving" only this long after the tap before. */
const SURE = 0.8
const GIFTS_BEFORE_DOOR = 6

/** Clean potatoes, three pictures and the golden rope: play as long as you like. Resolves when the child goes out through the door. */
export async function playground(bath: Bath, hints: Hints, pics: Wear[], stars: boolean): Promise<void> {
  const { g, tellak } = bath
  const finale = new Finale(bath, hints)
  let gifts = 0, pulls = 0, finales = 0, sinceFinale = 0, busy = false
  let doorOpen = false, tappedAt = 0
  let nextPose = g.load<number>('pose', 0)
  let leave!: () => void
  const gone = new Promise<void>(res => { leave = res })

  // Three pictures: those of round 3, filled up with one that was not here last time.
  const before = g.load<Wear[]>('pictures', []), rest = g.rnd.shuffle(WEARS.filter(w => !pics.includes(w))).sort((a, b) => +before.includes(a) - +before.includes(b))
  const three = [...pics, ...rest].slice(0, 3)
  g.save('pictures', three)

  const shut = () => { if (doorOpen) { doorOpen = false; bath.setDoor(finales ? 0.2 : 0); g.sfx('knock', { pitch: 1.2, vol: 0.4 }) } }
  /** The rope of somebody whom the child would like to see in the water. */
  let wish: Rope | null = null
  const acted = () => { sinceFinale++; wish = null; shut() }
  const nearest = (list: Potato[], x: number) => [...list].sort((a, b) => Math.abs(a.sprite.x - x) - Math.abs(b.sprite.x - x))[0]
  const without = (w: Wear) => bath.standing.filter(p => !p.wears.includes(w))

  const down = (r: Rope): Move => ({ drag: [r.sprite, { x: r.x, y: r.sprite.y + 92 }] })
  /** Mimes dressing and pulling in turn, then the golden rope, and the door only when a good deal has been played. */
  const best = (): Move | null => {
    if (!bath.live || bath.running || busy || bath.spares.some(s => s.flying)) return null
    if (doorOpen) return g.clock.now - tappedAt > SURE + 0.05 ? { tap: bath.exit } : null
    if (wish && bath.gang(wish).some(p => p.state === 'up')) return down(wish)
    if (finales && sinceFinale >= GIFTS_BEFORE_DOOR) return { tap: bath.exit }
    if (!finales && gifts && pulls) return down(bath.golden)
    if (gifts > pulls) {
      const r = bath.ropes.find(x => x.rule !== 'everybody' && x.rule.a === lastGift && bath.gang(x).some(p => p.state === 'up'))
      if (r) return down(r)
    }
    for (let i = 0; i < 3; i++) {
      const s = bath.spares[(gifts + i) % bath.spares.length], list = without(s.wear), p = list[(gifts * 5) % Math.max(1, list.length)]
      if (p) return { drag: [s.sprite, { x: p.sprite.x, y: p.sprite.y - 60 }] }
    }
    const r = bath.ropes.find(x => bath.gang(x).length)
    return r ? down(r) : null
  }
  let lastGift: Wear | null = null, together = false

  bath.rules = {
    limit: 1,
    settle: async (gang, r) => {
      pulls++; acted()
      for (const p of gang) void p.surface().then(there => { if (there) p.after(0.22, () => void p.climb()) })
      if (gang.length > 1) g.after(0.2, () => bath.remark(L.patates.more, 12))
      if (r.rule !== 'everybody') { const w = r.rule.a; g.after(0.5, () => { if (bath.live) void tellak.shape(w) }) }
      await g.wait(0.4)
      if (!finales && gifts) void g.instruct(L.tipi.whoIsLeft, { silent: true })
    },
    // A picture nobody wears: its spare leaps onto the nearest potato, and he drops alone.
    nobody: async r => {
      const s = bath.spares.find(x => r.rule !== 'everybody' && x.wear === r.rule.a), p = s && nearest(bath.standing, r.x)
      const swimming = bath.crew.filter(x => s && x.wears.includes(s.wear))
      if (swimming.length) return bath.machine.clap(swimming.map(x => x.door))
      if (!s || !p || s.flying) return bath.machine.clap([0, 1, 2, 3, 4, 5].filter(d => !bath.standing.some(x => x.door === d)))
      bath.standing.forEach(x => x.glance(s.sprite))
      await s.give(p)
      await g.wait(0.2)
      if (p.state === 'up') await bath.drop([p], r)
    },
    given: (p, w) => {
      gifts++; lastGift = w; acted()
      p.giggle(); bath.showRopes(p)
      const all = bath.crew.every(x => x.wears.includes(w))
      if (all && !together) { bath.say(L.patates.sameTeam); for (const x of bath.standing) x.after(x.door * 0.07, () => x.cheer()) }
      together = all
    },
    tugged: p => { wish = bath.nearRopes(p)[0] ?? null },
    spareTapped: (s: Spare) => {
      if (!s.hovering) return offer(bath, s)
      const p = nearest(without(s.wear), s.sprite.x)
      if (p) void s.give(p); else s.hover(false)
    },
    golden: () => void golden(),
    door: () => door(),
  }

  const golden = async () => {
    shut()
    // The floating star is the reward for three star windows; after that the other poses take turns.
    const pose: PoseName = stars && !finales ? 'star' : POSES[nextPose++ % POSES.length]
    g.save('pose', nextPose % POSES.length)
    await finale.run({ first: !finales, pose })
    finales++; sinceFinale = 0; lastGift = wish = null
    bath.setDoor(0.2)
    guide()
    if (finales > 1) return
    g.progress(4, 4)
    // From here on the bath has been had: leaving by the home button counts as well.
    g.earn()
    void g.instruct(L.tipi.play, { silent: true })
    // Say once how to leave, in the first quiet moment.
    const stop = g.every(0.5, () => { if (doorOpen || bath.running) return; if (bath.remark(L.tipi.door, 60)) stop() })
  }
  const door = () => {
    if (!finales) return bath.knock()
    const now = g.clock.now
    if (doorOpen && now - tappedAt >= SURE) { if (!busy) { busy = true; leave() } return }
    tappedAt = now
    if (doorOpen) g.sfx('knock', { pitch: 0.7, vol: 0.5 })
    else {
      doorOpen = true
      bath.setDoor(1); g.sfx('creak', { pitch: 0.9 })
      for (const p of bath.standing) wave(p, 1.6)
    }
    // Show the second touch to a child who waits; close the door again if nothing comes.
    g.after(2.5, () => { if (doorOpen && tappedAt === now) void g.showHint() })
    g.after(6, () => { if (doorOpen && tappedAt === now) shut() })
  }
  /** Both arms up and swaying. */
  const wave = (p: Potato, sec: number) => {
    p.mood('joy')
    for (let t = 0; t < sec; t += 0.22) p.after(t, () => void g.tween(p.pose, { armL: p.pose.armL > 120 ? 95 : 150, armR: p.pose.armR > 120 ? 95 : 150 }, { d: 0.2 }))
    p.after(sec, () => { p.mood('smile'); void g.tween(p.pose, { armL: 8, armR: 8 }, { d: 0.3 }) })
  }
  const guide = () => hints.follow({
    best,
    fidget: () => { for (const s of bath.spares) void s.sprite.hop(16, 0.35) },
    show: () => { if (!finales && gifts && pulls) void g.instruct(L.tipi.whoIsLeft) },
  })

  // Everybody climbs back up as dressed, new ropes come down, and the golden one unrolls.
  for (const p of bath.crew) p.after(p.door * 0.06, () => void p.climb())
  void bath.swapRopes(three.map((w, hook) => ({ rule: plain(w), hook })))
  bath.setSpares(three)
  void bath.golden.unroll(0.9)
  void g.instruct(L.tipi.play)
  guide()
  bath.live = true

  await gone
  bath.live = false; bath.enable(false)
  bath.say(L.tellak.bye)
  g.sfx('yasasin')
  for (const p of bath.crew) wave(p, 2)
  void tellak.wag()
  g.fx.ring(layoutOf(g).exit.x, layoutOf(g).exit.y, 120, '#ffffff', 0.6)
  await g.wait(1.2)
}
