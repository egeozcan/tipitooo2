import type { Move } from '../../kit'
import { lonelyLine, type Bath } from './bath'
import type { Hints } from './hints'
import { layoutOf } from './layout'
import { L } from './lines'
import { P } from './palette'
import type { Potato } from './potato'
import type { Rope } from './rope'
import { MAX_WEARS, obeys, picturesOf, starPlan, type Puzzle, type RopeKind } from './rules'
import type { Spare } from './spare'

export interface RoundSetup {
  puzzle: Puzzle
  /** 0, 1 or 2: also the star window that belongs to this round. */
  index: number
  level: number
  /** What Tipi asks for. */
  line: string
  /** The very first round ever: the hand comes after 2.5 s already. */
  first: boolean
}
/** `helped`: the hand showed the answer while the star was still to be had. */
export interface RoundResult { star: boolean; helped: boolean }

/** One puzzle round. Resolves when nobody is left on the plank. */
export function playRound(bath: Bath, hints: Hints, { puzzle, index, level, line, first }: RoundSetup): Promise<RoundResult> {
  const { g, scene, tellak } = bath
  const dirty = puzzle.crew.filter(p => p.muddy).length
  let star: 'open' | 'won' | 'lost' = 'open'
  let light = 0, flicked = false, over = false, helped = false
  /** All the muddy ones are washed: whoever drops now stays in. */
  let clean = false, cleanSince = 0
  const useless = new Set<Rope>()
  /** Those who listen to no rope at all. */
  const loners = new Set(bath.crew.filter(p => !bath.ropesOf(p).length))
  let done!: (r: RoundResult) => void
  const result = new Promise<RoundResult>(res => { done = res })

  const muddyLeft = () => bath.crew.filter(p => p.muddy && p.state !== 'fall')
  const empty = () => bath.crew.every(p => p.state === 'pool')

  // ---------------------------------------------------------------- what the best step is

  let key = '', known: Move | null = null
  const rope = (r: Rope): Move => ({ drag: [r.sprite, { x: r.x, y: layoutOf(g).medal + 92 }] })
  const gift = (who: Potato, what: string): Move | null => {
    const s = bath.spares.find(x => x.wear === what)
    if (!s || who.state !== 'up') return null
    return level < 3 && loners.has(who) ? { tap: s.sprite } : { drag: [s.sprite, { x: who.sprite.x, y: who.sprite.y - 60 }] }
  }
  const think = (): Move | null => {
    const up = bath.standing, muddy = up.filter(p => p.muddy), here = bath.crew.filter(p => p.state === 'up' || p.state === 'climb')
    const most = (list: Potato[]) => [...bath.ropes].map(r => ({ r, n: list.filter(p => bath.ropesOf(p).includes(r)).length })).sort((a, b) => b.n - a.n)[0]
    if (clean) { const m = most(up); return m?.n ? rope(m.r) : null }
    if (star === 'open' && muddy.length === dirty) {
      const plan = starPlan(here, bath.ropes.map(r => r.rule as RopeKind), bath.spares.map(s => s.wear))
      if (plan) return plan.gifts.length ? gift(here[plan.gifts[0].who], plan.gifts[0].what) : rope(bath.ropes[plan.rope])
    }
    const m = most(muddy)
    if (m?.n) return rope(m.r)
    // Nobody muddy listens to any rope: dress one of them, without knocking anything off if possible.
    for (const p of [...muddy].sort((a, b) => a.wears.length - b.wears.length)) for (const s of bath.spares) {
      const wears = [...p.wears, s.wear].slice(-MAX_WEARS)
      if (!p.wears.includes(s.wear) && bath.ropes.some(r => r.rule !== 'everybody' && obeys(wears, r.rule))) return gift(p, s.wear)
    }
    return null
  }
  const best = (): Move | null => {
    if (over || bath.running || !bath.live || bath.spares.some(s => s.flying)) return null
    // Asked in every frame, so it only thinks again when somebody moved or changed clothes.
    const now = bath.crew.map(p => p.state + p.muddy + p.wears.join()).join('|') + star + clean + g.portrait + bath.spares.length
    if (now !== key || !known) { key = now; known = think() }
    return known
  }
  /** The rope that would earn the star, with whatever has to be given first. */
  const twinkle = () => {
    if (clean || star !== 'open') return
    const muddy = muddyLeft().filter(p => p.state === 'up'), r = bath.ropes[puzzle.plan.rope]
    if (!r || r.rule === 'everybody') return
    const rule = r.rule
    for (const p of muddy) if (obeys(p.wears, rule)) p.glow(rule.kind === 'not' ? { lacks: rule.a } : { wears: picturesOf(rule) })
    g.sfx('sparkle', { vol: 0.5 })
    g.after(1.8, () => { if (!bath.running && !bath.ropes.some(x => x.pressed)) for (const p of muddy) p.glow(null) })
  }
  hints.follow({
    best,
    ask: () => {
      const muddy = bath.standing.filter(p => p.muddy).sort((a, b) => b.wears.length - a.wears.length)[0]
      // Round 1 has one idea and round 3 of level 1 too: there the hand shows it straight away.
      return index === 0 || clean || (index === 2 && level === 1) ? null : muddy ?? null
    },
    fidget: () => {
      for (const p of bath.standing) if (p.muddy) p.scratch(1.5)
      if (!clean) g.sfx('rustle', { pitch: 1.3, vol: 0.7 })
      for (const s of bath.spares) void s.sprite.hop(18, 0.35)
    },
    show: () => { if (star === 'open') helped = true; if (first && !clean) void g.instruct(L.tipi.pull); else twinkle() },
  }, first ? 2.5 : 6.5)

  // ---------------------------------------------------------------- after a pull

  /** Washed in one go: they come up arm in arm and turn a somersault together. */
  const somersault = async (gang: Potato[]) => {
    bath.hall.chord(); bath.say(L.tipi.star)
    const at = (i: number) => layoutOf(g).glow.x + (i - (gang.length - 1) / 2) * 98, { glow } = layoutOf(g)
    g.burst(glow.x, glow.y - 30, { n: 26, shape: ['star', 'bubble'], colors: [P.light, '#fff', P.gold], power: 420, gravity: 120, size: 24, life: 1.2, angle: -90, spread: 170 })
    await Promise.all(gang.map((p, i) => p.surface({ x: at(i) })))
    for (const p of gang) { p.mood('joy'); void g.tween(p.pose, { armL: 96, armR: 96, sx: 1.08, sy: 0.88 }, { d: 0.16 }) }
    await g.wait(0.22)
    g.sfx('slideUp', { pitch: 1.1 })
    await Promise.all(gang.map(async (p, i) => {
      void g.tween(p.pose, { sx: 0.96, sy: 1.06 }, { d: 0.15 })
      void g.tween(p.pose, { spin: 360 }, { d: 0.74, ease: 'inOut' })
      await p.sprite.leap(at(i), layoutOf(g).pool, { d: 0.78, height: 235 })
      p.pose.spin = 0; p.pose.sx = p.pose.sy = 1
      bath.hall.land(p.door)
      g.burst(p.sprite.x, layoutOf(g).pool - 30, { n: 10, shape: 'dot', colors: ['#fff', P.foam2], power: 300, size: 26, life: 0.6, angle: -90, spread: 160 })
      p.gleam()
    }))
    // Then everybody swims home, below his own trapdoor.
    for (const p of gang) { void p.sprite.to({ x: layoutOf(g).doors[p.door] }, { d: 0.9, ease: 'inOut' }); void g.tween(p.pose, { armL: 20, armR: 20 }, { d: 0.6, delay: 0.3 }) }
  }
  const allClean = async (won: boolean) => {
    clean = true; cleanSince = g.clock.now
    if (!won) bath.say(dirty === 4 ? L.tipi.four : L.tipi.three)
    // Whoever is still on a cord has no reason to go on climbing.
    for (const p of bath.crew) if (p.state === 'climb') void p.fall().then(() => p.surface())
    if (!bath.standing.length) return
    // There is no mud left to ask about: from now on Tipi only reminds of the ropes.
    void g.instruct(L.tipi.pull, { silent: true })
    await g.wait(won ? 0.5 : 0.9)
    for (const p of bath.standing) { p.after(p.door * 0.05, () => p.cheer()); p.after(1.1 + p.door * 0.06, () => p.cheer()) }
    g.sfx('chirp', { pitch: 0.8 })
    if (index === 0) void g.say(L.patates.usToo, { queue: true, still: () => bath.standing.length > 0 })
  }
  /** Those who are left jump by themselves if the child has had enough, or if no rope moves them. */
  const jump = async (list: Potato[]) => {
    for (const p of list) {
      p.state = 'gulp'
      g.after(p.door * 0.12, () => { p.mood('joy'); void p.sprite.hop(54, 0.4); g.after(0.24, () => void bath.letGo(p, 0).then(() => p.surface())) })
    }
  }
  const finish = async () => {
    over = true; bath.live = false
    bath.clearQueue(); bath.cancelHover()
    // Tipi may finish the sentence; then Tellak has the last word.
    for (let i = 0; i < 5 && (g.isTalking || !empty()); i++) await g.wait(0.1)
    for (const p of bath.crew) p.after(p.door * 0.07, () => { p.mood('joy'); void p.sprite.hop(34, 0.4) })
    void tellak.pat()
    // The steam may already roll in over his last word.
    void g.cheer(L.tellak.done)
    await g.wait(0.45)
    done({ star: star === 'won', helped })
  }
  const stopWatching = g.tick((_, now) => {
    if (over) return stopWatching()
    if (!clean || bath.running) return
    if (empty()) return void finish()
    const up = bath.standing, stuck = up.length > 0 && !up.some(p => bath.ropesOf(p).length)
    if (up.length && now - Math.max(cleanSince, bath.touchedAt) > (stuck ? 1.5 : 4)) void jump(up)
  })

  bath.rules = {
    limit: MAX_WEARS,
    started: gang => {
      light = 0
      const p = gang.find(x => x.muddy && x.state === 'up')
      if (!p || flicked) return
      flicked = true
      // The first muddy wiggle of each round sends a blob across to Tellak.
      g.after(0.42, () => {
        const s = g.add(`<path d="M-11 -4Q-8 -13 3 -11Q14 -8 12 3Q9 13 -3 11Q-14 8 -11 -4Z" fill="${P.mud}"/>`, { parent: scene.on.top, inert: true, x: p.sprite.x + 20, y: p.sprite.y - 90 })
        void s.leap(tellak.sprite.x - 6, tellak.sprite.y - 92, { d: 0.42, height: 90 }).then(() => { s.remove(); tellak.hit() })
      })
    },
    landed: p => {
      if (star !== 'open') return
      light += p.muddy ? 1 : -1
      void scene.slide(index, Math.max(0, Math.min(1, light / dirty)))
    },
    settle: async (gang, r) => {
      const washed = gang.filter(p => p.muddy), dry = gang.filter(p => !p.muddy)
      const left = bath.crew.some(p => p.muddy && !gang.includes(p))
      const won = star === 'open' && washed.length === dirty && !dry.length
      if (won) star = 'won'
      else if (washed.length && star === 'open') star = 'lost'
      if (won) { void scene.slide(index, 1); await somersault(gang); void allClean(true); return }
      if (!left) for (const p of dry) void p.surface()
      else for (const p of dry) void p.surface({ beard: true }).then(there => { if (there) p.after(0.3, () => { if (!clean) void p.climb() }) })
      for (const p of washed) void p.surface().then(() => p.gleam())
      if (star !== 'won') g.after(0.45, () => { void scene.slide(index, 0) })
      if (left && dry.length) g.after(0.25, () => bath.remark(L.patates.more, 5))
      if (!washed.length && left) { useless.add(r); hints.tried(useless.size >= 2); if (useless.size >= 2) useless.clear() } else if (left) hints.tried()
      if (washed.length && !left) void allClean(false)
      else if (washed.length && left) lonely()
      await g.wait(0.45)
    },
    nobody: async r => {
      const taken = new Set(bath.standing.map(p => p.door)), mine = bath.crew.filter(p => p.state === 'pool' && r.rule !== 'everybody' && obeys(p.wears, r.rule)).map(p => p.door)
      await bath.machine.clap(mine.length ? mine : [0, 1, 2, 3, 4, 5].filter(d => !taken.has(d)))
      if (!clean) hints.tried()
    },
    given: p => {
      hints.tried()
      if (loners.has(p) && bath.ropesOf(p).length) {
        loners.delete(p); p.cheer(); bath.say(L.patates.oneOfUs)
        g.after(0.35, () => bath.showRopes(p))
      } else { p.giggle(); bath.showRopes(p) }
    },
    spareTapped: s => {
      const needy = bath.standing.find(p => loners.has(p) && !p.wears.includes(s.wear) && p.wears.length < MAX_WEARS)
      if (needy) void s.give(needy)
      else offer(bath, s)
    },
    golden: () => {},
    door: () => bath.knock(),
  }
  /** He whom no rope can move: he wears nothing, or only what is on no rope. */
  const lonely = () => {
    const p = muddyLeft().find(x => loners.has(x))
    if (p) g.after(0.5, () => { if (p.state === 'up' && loners.has(p) && bath.remark(lonelyLine(p), 7)) p.puzzled() })
  }

  if (index === 2) for (const p of loners) p.after(0.7, () => p.puzzled())
  void g.instruct(line, { queue: true, still: () => !clean && !over })
  bath.live = true
  return result
}

/** A tapped spare rises and waits; those who lack it hold out their arms. The next potato that is touched gets it. */
export function offer(bath: Bath, s: Spare): void {
  const { g } = bath
  if (s.hovering) { void s.sprite.wobble(14); g.sfx('boing', { pitch: 1.4, vol: 0.6 }); return }
  s.hover(true); g.sfx('slideUp', { pitch: 1.2, vol: 0.5 })
  const stop = g.every(0.5, () => {
    if (s.hovering && g.clock.now - bath.touchedAt > 6) s.hover(false)
    if (!s.hovering) stop()
  })
}
