import type { Move, Sprite } from '../../kit'
import { Baby } from './baby'
import type { Ingredient } from './ingredient'
import { RASCALS, isRascal, type Kind, type Rascal } from './ingredient-art'
import type { Kitchen } from './kitchen'
import type { Lid } from './lid'
import { L } from './lines'
import type { Sheep } from './people'
import type { Puzzle } from './recipes'
import { clothArt } from './scenery'

const QUEUED = true
/** How long nobody must have touched anything before the hand points at the lid, which ends the round. */
export const LID_AFTER = 16

/** The pot drinks its soup and grows a tummy; then it is ready for the next one. */
export async function newSoup(k: Kitchen, tummy: number): Promise<void> {
  const { g, pot } = k
  k.pot.quiet(); pot.wearWig(false)
  for (const it of k.crew) if (it.place !== 'pot') void it.sprite.to({ scale: 0 }, { d: 0.2 })
  const level = { v: pot.fullness }
  g.sfx('hup'); pot.flash('yum', 1.1); void pot.rig.squash(-0.12)
  await g.tween(level, { v: 0 }, { d: 0.55, ease: 'inOut', onUpdate: () => pot.fill(level.v) })
  k.clearCrew(); k.line.clear()
  pot.grow(tummy); void pot.rig.squash(0.26); g.sfx('gegir'); pot.flash('cheeky', 0.7)
  await g.wait(0.25)
  k.tune.splash(false)
  await g.tween(level, { v: 1 }, { d: 0.3, onUpdate: () => pot.fill(level.v) })
}
/** Everybody in the pot, in this order; whoever is in `seen` can be watched jumping in. */
async function fillPot(k: Kitchen, order: readonly Kind[], seen: (kind: Kind) => boolean): Promise<void> {
  const { g } = k, from = k.g.portrait ? { x: 760, y: 420 } : { x: 1060, y: 470 }
  const crew = order.map((kind, i) => k.spawn(kind, i, 'pot'))
  // The soup it starts with is only a muddle; nobody asks for its show.
  k.served = true
  let n = 0
  for (const it of crew) if (seen(it.kind)) { const delay = n++ * 0.16; g.after(delay, () => { it.sprite.at(from.x, from.y); it.feel('joy', 1); k.send(it, 'pot', { d: 0.6, h: 210, spin: -720 }) }) }
  if (n) await g.wait(0.6 + (n - 1) * 0.16 + 0.1)
}

// ---------------------------------------------------------------- rounds 1 and 2

const HABIT: Record<Rascal, string> = { trumpet: L.dondu.tooting, top: L.dondu.spinning, ice: L.dondu.shivering, balloon: L.dondu.floating, feather: L.dondu.giggling }

/** Rascals into the basket, vegetables into the soup. `opening`: the very first round, which starts right away. */
export async function rascalRound(k: Kitchen, sheep: Sheep, order: readonly Kind[], o: { opening: boolean; teach: boolean }): Promise<void> {
  const { g, talk, pot } = k, caught: Rascal[] = [], rascals = order.filter(isRascal)
  if (o.opening) for (const [i, kind] of order.entries()) k.spawn(kind, i, 'pot')
  else await fillPot(k, order, kind => !isRascal(kind))
  // The last vegetable already looks out of the soup.
  const last = k.of(order.length - 1)!
  k.halfOut(last)
  sheep.reset()

  const veg = () => k.members.filter(it => !isRascal(it.kind)), out = () => k.members.filter(it => isRascal(it.kind))
  let over = false, asked = false, asking = false, pofs = 0, taps = 0
  const from = k.spoon, stirred = () => Math.abs(k.spoon - from) > 60
  const done = new Promise<void>(finish => {
    const check = () => { if (!over && !out().length && veg().every(it => it.place === 'pot') && !k.cur) { over = true; finish() } }
    // Left out if the rascal has been cooked in again meanwhile; then it is said the next time.
    const hangs = () => out().some(it => it.place === 'line')
    const toBasket = () => {
      if (asked || asking) return
      asking = true
      void talk.task(L.tipi.basket, QUEUED, () => (asked = !over && hangs())).then(() => { asking = false })
    }
    const catchIt = (it: Ingredient) => {
      const kind = it.kind as Rascal
      if (caught.includes(kind)) return
      caught.push(kind)
      const m = sheep.mouth
      k.remove(it); sheep.take(kind); sheep.hungry(false)
      g.hit(); g.sfx('snap', { pitch: 0.8 }); g.sfx('drop'); g.burst(m.x, m.y, { n: 14, shape: ['star', 'paper'], power: 300 })
      if (kind === 'trumpet') g.after(0.25, () => g.sfx('melodi-duut', { pitch: 1.3 }))
      if (!out().length && veg().some(it => it.place !== 'pot')) talk.task(L.tipi.cook)
      check()
    }
    k.rules = {
      cling: true, pegs: order.length,
      popped: it => {
        if (!isRascal(it.kind)) return
        talk.onceNow(it.kind === 'trumpet' ? L.dondu.trumpet : L.dondu.rascal)
        k.dondu.feel('wow', 1.4)
        toBasket()
      },
      // A pot that boils over throws its rascals out, too.
      hung: it => { if (isRascal(it.kind)) toBasket() },
      // Three times POF and still nobody in the basket: Tipi says it again and the hand shows it.
      boiled: () => { if (++pofs % 3 === 0) g.after(1.2, () => { if (!over && hangs()) { talk.task(L.tipi.basket, QUEUED, () => !over && hangs()); void g.showHint() } }) },
      // Whoever only pokes about has not seen yet that one can stir.
      touched: () => { if (o.teach && ++taps % 4 === 0 && !stirred()) g.after(0.5, () => { if (!over && !stirred()) void g.showHint() }) },
      sunk: check, cooked: check,
      grabbed: it => { if (isRascal(it.kind) && sheep.here) sheep.hungry(true) },
      dropped: (it, near) => {
        sheep.hungry(false)
        if (!sheep.here || !(near(sheep.mouth, 130) || sheep.has(it.finger!) || sheep.has(it.sprite))) return false
        if (isRascal(it.kind)) { catchIt(it); return true }
        // Vegetables taste of nothing to a basket. Pöh!
        sheep.spit(); g.sfx('gegir', { pitch: 1.5 }); it.feel('wow', 0.8); k.send(it, 'line', { d: 0.55, h: 150, spin: 360 }); g.miss(undefined, { quiet: true })
        return true
      },
      tapped: p => {
        if (!sheep.has(p)) return false
        sheep.baa()
        const r = k.in('line').find(it => isRascal(it.kind))
        if (r) k.send(r, 'basket', { d: 0.5, h: 150, spin: 360, land: () => catchIt(r) })
        return true
      },
      way: () => (out().some(it => it.place !== 'line') ? -1 : 1),
      hint: () => {
        const hanging = out().find(it => it.place === 'line')
        if (over || out().some(it => it.place === 'basket')) return null
        if (hanging) return sheep.here ? { drag: [hanging.sprite, sheep.mouth] } : null
        return k.circle(out().length ? -1 : 1)
      },
    }
    k.basket = () => sheep.mouth
  })
  // Wherever a rascal looks out, and however it got there, the sheep comes for it: without her the round could not end.
  const watch = () => { if (out().some(it => it.place !== 'pot')) sheep.come() }
  k.extras.add(watch)
  // Asked for help, Tipi says what the hand shows.
  g.onHelp(() => { if (!over) talk.quietTask(k.in('line').some(it => isRascal(it.kind)) ? L.tipi.basket : out().length ? L.tipi.back : L.tipi.cook) })
  k.paused = false
  const begin = () => talk.task(rascals.length > 1 ? L.tipi.two : L.tipi.back, o.opening && QUEUED)
  // First the pot does it, then she wonders why.
  if (o.opening) { k.showOff(rascals[0], rascals[0] === 'trumpet' ? 0.3 : 1.7); g.after(0.4, () => { if (asked || over) return; talk.onceNow(HABIT[rascals[0]]); begin() }) } else begin()
  if (o.teach) g.after(1, () => { if (!stirred()) void g.showHint() })
  await done
  k.extras.delete(watch)
  k.paused = true
  k.rules = { hint: () => null }
  pot.sigh(); pot.feel('joy'); k.dondu.feel('joy', 2)
  sheep.leave()
  await talk.cheer(rascals.length > 1 ? L.dondu.dull : L.dondu.calm)
  await g.wait(0.6); await k.handsOff()
  pot.feel('smile')
}

// ---------------------------------------------------------------- round 3

/** A recipe hangs on the line, and the pot has been cooked in another order. Resolves with how many other soups were made first. */
export async function recipeRound(k: Kitchen, puzzle: Puzzle): Promise<number> {
  const { g, talk, pot, line } = k, { target } = puzzle, n = target.length
  const secret = puzzle.blank.some(Boolean)
  void fillPot(k, puzzle.start, () => true)
  target.forEach((kind, i) => line.hang(i, kind, !puzzle.blank[i], 0.25 + i * 0.16))
  talk.say(secret ? L.dondu.forgot : L.dondu.mixedUp); k.dondu.feel('wow', 2)
  const baby = puzzle.baby ? new Baby(k, target, 0.4, secret) : null, place = baby && g.onLayout(() => baby.at(k.l.baby))
  const demo = () => { demoed = true; baby?.perform({ vol: k.stirring ? 0.4 : 1, onStep: i => line.cheer(i) }) }
  let asked = !secret, others = 0, judged = false, swapSoon = false, won = false, ready = false, demoed = false
  if (baby) { const s = baby.pot.sprite; s.at(k.l.offstage, k.l.baby.y); void s.leap(k.l.baby.x, k.l.baby.y, { d: 0.7, height: 170 }); g.sfx('minik-kikir') }

  const right = (it: Ingredient) => target[it.slot] === it.kind, home = (it: Ingredient) => target.indexOf(it.kind)
  const known = (i: number) => line.kerchiefs[i]?.printed
  /** Hangs here although another kerchief is its own. */
  const strays = () => k.in('line').filter(it => !it.flying && !right(it))
  /** What there is to do now, in the words of Tipi: the same that the hand shows. */
  const task = () => { const stray = strays()[0]; return k.members.every(right) ? L.tipi.cook : !stray ? L.tipi.back : asked && known(home(stray)) ? L.tipi.pictures : L.tipi.copyBaby }
  /** Everybody hangs where he belongs: time to cook. Said once, and only if the kerchiefs have said so, too. */
  const announce = () => {
    const all = k.members, done = all.every(it => right(it) && !it.flying && it.place !== 'hand')
    if (!done) { if (strays().length) ready = false; return }
    if (ready || !all.some(it => it.place === 'line') || !all.every(it => known(it.slot))) return
    ready = true; talk.task(L.tipi.cook, talk.dondu, () => ready && !won)
  }
  const patience = () => { g.hintAfter = !demoed || baby?.performing ? 14 : 6.5 }
  const winner = new Promise<void>(finish => {
    const look = (it: Ingredient) => { judgePlace(it); if (!won) announce() }
    const judgePlace = (it: Ingredient) => {
      if (it.place !== 'line' || won) return
      if (known(it.slot) && right(it)) { line.tie(it.slot, true); it.cheerUp(); it.feel('joy', 1); return }
      if (!known(it.slot)) return
      line.flap(it.slot)
      const to = k.l.pegs[home(it)], from = k.l.pegs[it.slot], d = Math.hypot(to.x - from.x, to.y - 88 - from.y) || 1
      it.feel('squint', 0, known(home(it)) ? [(to.x - from.x) / d, (to.y - 88 - from.y) / d] : [0, 1])
      if (swapSoon) g.after(0.7, tradePlaces)
    }
    /** After every third other soup, two that hang wrong giggle and trade places. */
    const tradePlaces = () => {
      if (!swapSoon || won || k.fingerDown) return
      const a = strays().find(it => { const b = k.of(home(it)); return !!b && b.place === 'line' && !b.flying })
      if (!a) return
      swapSoon = false
      const b = k.of(home(a))!
      g.sfx('minik-kikir'); void a.sprite.wobble(20); void b.sprite.wobble(-20); a.feel('cheeky', 1); b.feel('cheeky', 1)
      g.after(0.6, () => { if (a.place === 'line' && b.place === 'line' && !won) k.swap(a, b) })
    }
    const judge = () => {
      judged = true
      if (k.members.every(right)) { won = true; finish(); return }
      others++; asked = !secret
      // To be seen, not only heard: the pot is taken aback, and every kerchief that got something else hangs its head.
      pot.flash('wow', 1.4); g.sfx('slideDown', { pitch: 1.3, vol: 0.35 })
      for (const it of k.members) if (right(it)) line.cheer(it.slot); else line.droop(it.slot)
      if (others % 3 === 0) swapSoon = true
      k.dondu.feel('wow', 1.6); g.miss(undefined, { quiet: true })
      ready = false; talk.say(L.dondu.another); talk.task(L.tipi.back, QUEUED, () => k.isCooked && !won)
      // What was right is settled: the picture appears by itself.
      for (const it of k.members) if (right(it) && !known(it.slot)) { line.print(it.slot); g.sfx('snap'); g.hit() }
    }
    /** Somebody's turn in the show. His own picture hops, another's flaps: not me! A blank one gives nothing away yet. */
    const turnOf = (it: Ingredient | undefined) => { if (!it) return; if (known(it.slot) && !right(it)) line.flap(it.slot); else line.cheer(it.slot) }
    const perform = () => {
      judged = false
      if (k.members.every(right) && baby) baby.perform({ vol: 0.5 })
      k.perform(k.recipe, { onStep: (_kind, i) => turnOf(k.members[i]), onEnd: judge })
    }
    k.rules = {
      pegs: n,
      hung: look,
      popped: () => { judged = false },
      grabbed: () => { judged = false },
      cooked: perform,
      brokeOff: () => { judged = false },
      tappedPot: () => { if (k.isCooked && !k.performing && judged) perform() },
      tapped: p => { if (!baby?.has(p)) return false; asked = true; baby.poke(); demo(); return true },
      dropped: (it, near) => {
        if (!baby || !near(baby.middle, 105)) return false
        // The baby tastes it, does what it does, and gives it back.
        baby.mimic(it.kind); g.sfx('gegir', { pitch: 1.7 }); k.send(it, it.slot >= 0 ? 'line' : 'pot', { d: 0.6, h: 160, spin: 360, land: () => look(it) })
        return true
      },
      way: () => (k.members.some(it => it.place !== 'line' && !right(it)) ? -1 : 1),
      hint: () => {
        if (won) return null
        if (k.performing) return k.show!.elapsed > 3 ? k.circle(1) : null
        const stray = strays()[0]
        if (stray && !asked && baby) return baby.performing ? null : { tap: baby.middle }
        if (stray) return { drag: [stray.sprite, k.l.pegs[home(stray)]] }
        return k.circle(k.members.some(it => !right(it)) ? -1 : 1)
      },
    }
  })
  g.onHelp(() => { if (!won) talk.quietTask(task()) })
  k.paused = false
  if (baby) {
    // "Look what the baby does!" `still` is asked at the very moment when that line begins, and then it does it. If something else is said instead, it does it anyway,
    // unless a quick child is already watching a soup of her own.
    const first = () => { if (demoed || won) return; if (k.performing) demoed = true; else demo() }
    talk.task(L.tipi.copyBaby, QUEUED, () => { g.after(0.3, first); return true }); g.after(5.5, first)
    // One thing at a time: the hand waits until the baby has finished.
    k.extras.add(patience)
  } else talk.task(L.tipi.pictures, QUEUED)
  await winner
  k.extras.delete(patience); g.hintAfter = 6.5
  k.paused = true; k.rules = { hint: () => null }
  for (let i = 0; i < n; i++) { line.print(i); line.cheer(i); line.tie(i, true) }
  k.dondu.twirl(); k.dondu.feel('joy', 2.4); pot.feel('joy')
  await talk.cheer(L.dondu.thatsIt)
  await g.wait(0.6); await k.handsOff()
  pot.feel('smile')
  if (baby) { place?.(); const s = baby.pot.sprite; g.sfx('minik-kikir'); void s.leap(k.l.offstage, k.l.baby.y, { d: 0.8, height: 150 }).then(() => baby.remove()) }
  return others
}

// ---------------------------------------------------------------- round 4

/** An empty pot, a cloth full of ingredients, and no goal but her own. Resolves with the recipe under the lid. */
export async function inventRound(k: Kitchen, lid: Lid, o: { sure: Kind | null }): Promise<Kind[]> {
  const { g, talk, pot } = k
  const cloth: Sprite = g.add('', { parent: k.layers.meadow, inert: true, scale: 0 }), dress = () => { const c = k.l.cloth; cloth.at(c.at.x, c.at.y); cloth.draw(clothArt(c.w, c.h)) }
  const offCloth = g.onLayout(dress)
  const others = g.rnd.shuffle([...RASCALS, 'pea', 'carrot', 'tomato'] as Kind[]).filter(x => x !== o.sure), stock: Kind[] = o.sure ? [others[0], o.sure, ...others.slice(1)] : others
  let lidReady = false, over = false, leaned = 0, shown: Kind[] = [], askedFor = 0
  const onCloth = () => k.crew.filter(it => it.slot < 0 && it.seat >= 0), free = () => [0, 1, 2, 3].filter(s => !k.crew.some(it => it.slot < 0 && it.seat === s))
  const refill = () => {
    if (over || k.members.length >= 5) return
    for (const seat of free()) {
      const kind = stock.shift()
      if (!kind) return
      const it = k.spawn(kind, -1, 'cloth', seat), s = it.sprite
      s.scale = 0; void s.to({ scale: 1 }, { d: 0.35, ease: 'back', delay: 0.1 * seat }); g.after(0.1 * seat, () => g.sfx('pop', { pitch: 1.2 + seat * 0.1, vol: 0.4 }))
    }
  }
  /** Somebody comes back to the cloth: if it is full, whoever sits there makes room. */
  const takeBack = (it: Ingredient) => {
    const at = it.finger!, { places } = k.l.cloth, far = (s: number) => Math.hypot(places[s].x - at.x, places[s].y - at.y)
    const was = it.slot, empty = free(), seat = (empty.length ? empty : [0, 1, 2, 3]).sort((a, b) => far(a) - far(b))[0]
    if (was >= 0 && !empty.length) { const other = onCloth().find(x => x.seat === seat); if (other) { stock.unshift(other.kind); other.drag.enabled = false; k.crew = k.crew.filter(x => x !== other); void other.sprite.to({ scale: 0 }, { d: 0.18 }).then(() => k.remove(other)) } }
    it.slot = -1; it.seat = seat
    k.send(it, 'cloth', { d: 0.2, h: 10 })
    if (was >= 0) g.after(0.3, () => { if (k.isCooked && !k.performing && !over) play() })
  }
  const play = () => {
    const now = k.recipe
    if (!now.length) return
    const added = now.length === shown.length + 1 && shown.every((x, i) => x === now[i]) ? now.slice(-1) : now
    shown = now
    k.perform(added, { before: added === now ? [] : now.slice(0, -1), onEnd: () => {
      if (now.length < 3) return
      if (!lidReady) { lidReady = true; lid.standUp(); talk.once(now.includes('top') ? L.dondu.bothTurned : L.dondu.neverSeen); talk.task(L.tipi.lidOn, QUEUED) }
      else if (now.length >= 4) talk.once(L.dondu.neverSeen)
    } })
  }
  const nearest = () => { const m = pot.mouth; return onCloth().filter(it => it.place === 'cloth' && !it.flying).sort((a, b) => Math.hypot(a.sprite.x - m.x, a.sprite.y - m.y) - Math.hypot(b.sprite.x - m.x, b.sprite.y - m.y))[0] as Ingredient | undefined }
  const invented = new Promise<void>(finish => {
    lid.onDrop = () => {
      if (over) return
      const inside = k.members.filter(it => it.place === 'pot' || it.place === 'surface')
      if (inside.length < 3) { lid.flipOff(); for (const it of onCloth()) void it.sprite.hop(40, 0.4); g.miss(undefined, { quiet: true }); return }
      over = true; k.paused = true
      k.show?.stop(); pot.wearWig(false)
      k.dunk()
      for (const it of k.in('line')) { k.leaveLine(it); void it.sprite.to({ scale: 0 }, { d: 0.35, delay: 0.25 }); void it.sprite.leap(it.sprite.x, k.l.H + 60, { d: 0.6, height: 90 }).then(() => k.remove(it)) }
      void lid.close().then(finish)
    }
    k.rules = {
      popped: () => { shown = [] },
      grabbed: it => { if (it.before!.place !== 'cloth') shown = [] },
      dropped: it => {
        const c = k.l.cloth, p = it.finger!
        if (Math.abs(p.x - c.at.x) < c.w / 2 + 26 && Math.abs(p.y - c.at.y) < c.h / 2 + 26) { takeBack(it); return true }
        g.after(0.5, refill)
        return false
      },
      cooked: () => { if (!over) play() },
      emptyStir: deg => {
        // The cloth leans in on tiptoe; after one turn the nearest one can't hold back.
        leaned += Math.abs(deg)
        for (const it of onCloth()) if (!it.flying) it.sprite.rot = -Math.min(1, leaned / 360) * 16
        if (leaned < 360) return
        leaned = 0
        for (const it of onCloth()) it.sprite.rot = 0
        const it = nearest()
        if (it) { it.feel('joy', 1); k.intoSoup(it); g.after(0.5, refill) }
      },
      tappedPot: () => { if (k.isCooked && !k.performing) { shown = []; play() } },
      way: () => 1,
      hint: () => {
        if (over) return null
        if (k.performing) return k.show!.elapsed > 3 ? k.circle(1) : null
        if (k.cur || k.in('line').length) return k.circle(1)
        const it = nearest(), inside = k.in('pot').length, exit: Move = { drag: [lid.sprite, pot.mouth] }
        // Nobody else fits in, so the cloth is no way on: either the soup still owes its show, or it is time for the lid.
        if (inside >= 5) return !lidReady ? { tap: k.middle } : lid.place === 'grass' ? exit : null
        if (inside >= 3 && lidReady && lid.place === 'grass' && (!it || askedFor > 0 || g.clock.now - k.lastTouch > LID_AFTER)) return exit
        return it ? { drag: [it.sprite, pot.mouth] } : null
      },
    }
    k.extras.add(watch)
  })
  // The lid ends the round, so the hand is slow to point at it, unless Tipi is asked.
  function watch(): void { g.hintAfter = k.in('pot').length >= 5 ? LID_AFTER : 6.5; if (askedFor && k.lastTouch > askedFor) askedFor = 0; if (leaned && !k.stirring) { leaned = 0; for (const it of onCloth()) it.sprite.rot = 0 } }
  g.onHelp(() => {
    if (over) return
    if (lidReady) askedFor = g.clock.now
    talk.quietTask(lidReady && !k.cur && !k.in('line').length && k.in('pot').length >= 3 ? L.tipi.lidOn : L.tipi.anything)
  })

  void cloth.to({ scale: 1 }, { d: 0.4, ease: 'back' }); g.sfx('swish', { pitch: 0.7 })
  void lid.rollIn()
  await g.wait(0.3)
  refill()
  k.paused = false
  talk.say(L.dondu.tummy); void pot.rig.pop(1.05)
  talk.task(L.tipi.invent, QUEUED)
  g.after(9, () => { if (over || lidReady) return; if (k.members.length) talk.quietTask(L.tipi.anything); else talk.task(L.tipi.anything) })
  await invented
  g.hintAfter = 6.5; k.extras.delete(watch); k.rules = { hint: () => null }
  const recipe = k.recipe
  offCloth(); void cloth.to({ scale: 0 }, { d: 0.35, ease: 'inBack' }).then(() => cloth.remove())
  for (const it of onCloth()) void it.sprite.to({ scale: 0 }, { d: 0.25 }).then(() => k.remove(it))
  return recipe
}
