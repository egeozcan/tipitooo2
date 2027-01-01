import type { Pt } from '../../kit'
import { Baby, colourOf } from './baby'
import type { Ingredient } from './ingredient'
import { TINT, type Kind } from './ingredient-art'
import type { Kitchen } from './kitchen'
import { KERCHIEF } from './layout'
import type { Lid } from './lid'
import { L } from './lines'
import { P } from './palette'
import { MOUTH } from './pot-art'
import { LID_AFTER } from './rounds'
import { tableArt } from './scenery'

const QUEUED = true
/** Stirring out is quicker at the end: half a turn is more than enough for each. */
const QUICK = 120
/** Nobody touches the rattling lid: after this long it goes on by itself. */
const PATIENCE = 4
/** Nobody touches anything in the band: Döndü tucks them in. */
const BEDTIME = 25
/** Three notes: every pot joins in on the beat. */
const BEAT = 0.35

/** From the child's lid to the last good night. `earlier` are the soups of other days, newest last. */
export async function finale(k: Kitchen, lid: Lid, recipe: readonly Kind[], earlier: readonly Kind[][]): Promise<void> {
  await writeRecipe(k, lid)
  await hush(k, lid, colourOf(recipe))
  const baby = await birth(k, lid, recipe)
  await band(k, lid, baby, earlier)
}

/** Every soup that is stirred back prints its picture on a blank kerchief. */
async function writeRecipe(k: Kitchen, lid: Lid): Promise<void> {
  const { g, talk, line, pot } = k, crew = k.members, left = new Set(crew)
  crew.forEach((it, i) => { it.slot = i; line.hang(i, it.kind, false, 0.15 + i * 0.13) })
  k.perStep = QUICK
  k.dondu.feel('wow', 2.2); talk.say(L.dondu.forgot); talk.task(L.tipi.print, QUEUED)
  const open = { v: 0 }, gape = (dt: number) => {
    const shake = Math.max(0, k.tension) + (k.cur ? 0.25 : 0)
    open.v += ((k.cur ? 0.35 + k.p * 0.65 : 0) - open.v) * Math.min(1, dt * 14)
    lid.gape(open.v, Math.sign(k.l.bob.x), shake)
  }
  k.extras.add(gape)
  await new Promise<void>(finish => {
    const stamp = (it: Ingredient) => {
      if (!left.delete(it)) return
      const at = k.l.pegs[it.slot]
      it.aim = null
      line.print(it.slot); line.cheer(it.slot); it.feel('joy', 1.2)
      g.sfx('snap', { pitch: 0.7 }); g.sfx('squish', { pitch: 1.2 }); g.burst(at.x, at.y - KERCHIEF, { n: 12, shape: ['dot', 'star'], colors: [TINT[it.kind], '#ffffff'], power: 280, size: 15 })
      pot.fill(left.size / crew.length)
      if (!left.size) finish()
    }
    const launch = (it: Ingredient, d: number, h: number) => {
      // It hits its own kerchief, şap, and drops onto its elastic.
      it.aim = () => { const q = k.l.pegs[it.slot]; return { x: q.x, y: q.y - KERCHIEF } }
      k.send(it, 'line', { d, h, spin: 360, land: () => { stamp(it); k.send(it, 'line', { d: 0.2, h: 8 }) } })
    }
    k.rules = {
      closed: true,
      launch: (it, o) => { k.tune.tin(1.1, 0.6); launch(it, o.d * 0.7, o.h * 0.5) },
      grabbed: it => { if (it.before!.place === 'line') stamp(it) },
      dropped: it => { launch(it, 0.3, 40); return true },
      tapped: p => { if (!k.onPot(p)) return false; lid.rattle(); k.knock(); return true },
      way: () => -1,
      hint: () => (left.size ? k.circle(-1) : null),
    }
    k.paused = false
    g.after(0.5, () => void g.showHint())
  })
  k.extras.delete(gape); lid.gape(0, 1, 0)
  for (let i = 0; i < crew.length; i++) line.tie(i, true)
}

/** The pot is empty but for one drop. Lid back on. Hush … and something rattles. Any touch hurries it along. */
async function hush(k: Kitchen, lid: Lid, colour: string): Promise<void> {
  const { g, talk, pot } = k
  let hurried = false
  const pause = (sec: number) => { const until = g.clock.now + sec; return g.until(() => hurried || g.clock.now > until) }
  k.rules = { done: true, hint: () => null, touched: () => { hurried = true; void pot.rig.squash(0.06) } }
  await pause(0.4)
  pot.feel('wow'); k.dondu.feel('wow', 3); talk.say(L.dondu.empty)
  void lid.hat()
  await g.tween(pot, { tilt: 112 }, { d: 0.55, delay: 0.15, ease: 'inOut' })
  const lip = pot.at(60, MOUTH.y - 84), drop = g.add(`<path d="M0 -26C12 -6 18 2 18 12A18 18 0 0 1 -18 12C-18 2 -12 -6 0 -26Z" fill="${colour}"/><ellipse cx="-6" cy="12" rx="4" ry="7" fill="#fff" opacity=".7"/>`, { parent: k.layers.air, x: lip.x, y: lip.y, scale: 0.1, inert: true })
  await drop.to({ scale: 1.3, y: lip.y + 18 }, { d: 0.28, ease: 'back' })
  void drop.to({ y: k.l.pot.y + 10 }, { d: 0.32, ease: 'in' }).then(() => { drop.remove(); g.sfx('drip'); g.burst(lip.x, k.l.pot.y + 10, { n: 7, shape: 'drop', colors: [colour], power: 200, angle: -90, spread: 120, size: 12 }) })
  await pause(0.6)
  await g.tween(pot, { tilt: 0 }, { d: 0.35, ease: 'back' })
  await lid.close()
  pot.feel('sleepy')
  await pause(1)
}

/** Two eyes, a tiny toot, and POF: the cauldron has had a baby. */
async function birth(k: Kitchen, lid: Lid, recipe: readonly Kind[]): Promise<Baby> {
  const { g, talk, pot } = k
  let knocks = 0, busy = false, since = 0, turned = 0, rattled = 0
  const open = { v: 0 }
  const born = new Promise<void>(finish => {
    const gape = (dt: number) => {
      since += dt; rattled += dt
      lid.gape(open.v, 1, 0)
      if (!busy && rattled > 1.5) { rattled = 0; lid.rattle(); void pot.rig.wobble(3) }
      if (since > PATIENCE) knock()
    }
    const knock = () => {
      if (busy) return
      busy = true; since = 0; rattled = 0; turned = 0
      if (++knocks < 3) void (knocks === 1 ? blink() : toot()).then(() => { busy = false; since = 0 })
      else { k.extras.delete(gape); pot.darken(false); finish() }
    }
    const blink = async () => {
      // Somebody looks out of the dark.
      const eyes = g.add(`<g class="eyes">${[62, 124].map(x => `<circle cx="${x}" cy="-8" r="27" fill="#fff"/><circle cx="${x + 3}" cy="-3" r="15" fill="#2b2657"/><circle cx="${x + 9}" cy="-9" r="5.5" fill="#fff"/>`).join('')}</g>`, { parent: pot.hollow, y: MOUTH.y + 2, inert: true })
      lid.rattle(); g.sfx('creak', { pitch: 1.3, vol: 0.6 })
      // The spoon makes room, so that both eyes can be seen.
      const far = g.portrait ? 236 : 190
      void g.tween(k, { spoon: Math.round((k.spoon - far) / 360) * 360 + far }, { d: 0.25 })
      await g.tween(open, { v: 1.9 }, { d: 0.25, ease: 'back' })
      const e = eyes.$('.eyes')!
      for (const s of [0.1, 1, 0.1, 1]) { e.setAttribute('transform', `scale(1 ${s})`); if (s < 1) g.sfx('click', { pitch: 1.6 }); await g.wait(s < 1 ? 0.09 : 0.24) }
      await g.tween(open, { v: 0 }, { d: 0.16, ease: 'in' })
      eyes.remove(); lid.rattle()
    }
    const toot = async () => {
      await g.tween(open, { v: 0.9 }, { d: 0.12 })
      g.sfx('melodi-duut', { pitch: 2, vol: 0.7 })
      const m = pot.at(150, MOUTH.y), s = g.add(`<ellipse rx="40" ry="18" fill="none" stroke="${P.steam}" stroke-width="13"/>`, { parent: k.layers.air, x: m.x, y: m.y, scale: 0.3, inert: true })
      void s.to({ x: m.x + 60, y: m.y - 130, scale: 1, alpha: 0 }, { d: 0.9 }).then(() => s.remove())
      await g.tween(open, { v: 0 }, { d: 0.2, ease: 'bounce' })
      lid.rattle(); await g.wait(0.15)
    }
    k.extras.add(gape); pot.darken(true)
    lid.rattle(); pot.flash('wow', 1); k.dondu.feel('wow', 2)
    talk.say(L.dondu.whoRattles); talk.task(L.tipi.whoIsIt, QUEUED)
    k.rules = { done: true, touched: knock, emptyStir: deg => { if ((turned += Math.abs(deg)) > 240) knock() }, hint: () => (busy ? null : { tap: pot.mouth }) }
  })
  await born
  const baby = new Baby(k, recipe, 0.42), m = pot.mouth, s = baby.pot.sprite
  let landed = false
  // In front of everything, until it stands on the meadow.
  s.moveTo(k.layers.top); s.at(m.x, m.y + 30); s.scale = 0.1
  k.rules = {
    done: true, tapped: p => { if (!landed || !baby.has(p)) return false; if (baby.performing) baby.peek(); else { baby.poke(); perform() } return true },
    hint: () => (landed && !falling && (!baby.performing || baby.show!.elapsed > 2.8) ? { tap: baby.middle } : null),
  }
  void lid.hat(330)
  g.sfx('pop', { pitch: 0.7 }); g.sfx('thud', { pitch: 1.5 }); void pot.rig.squash(0.34); pot.feel('joy'); k.dondu.feel('joy', 3); k.dondu.twirl(2)
  g.burst(m.x, m.y, { n: 40, shape: ['star', 'heart', 'paper'], power: 700, angle: -90, spread: 150, size: 24, life: 1.2 })
  talk.say(L.dondu.baby); talk.quietTask(L.tipi.tapPot)
  s.rot = -720; void s.to({ rot: 0 }, { d: 0.85, ease: 'linear' }); void s.to({ scale: 0.42 }, { d: 0.5 })
  await s.leap(k.l.baby.x, k.l.baby.y, { d: 0.85, height: 260 })
  landed = true; s.moveTo(k.layers.meadow); s.scale = 0.42; baby.at(k.l.baby)
  const place = g.onLayout(() => baby.at(k.l.baby))
  k.tune.tin(1.5, 1); void baby.pot.rig.squash(0.34); baby.pot.feel('joy'); g.sfx('minik-kikir')
  let fell: () => void = () => {}, falling = false
  const down = new Promise<void>(r => { fell = r })
  // Like mother, like child; only that it falls over afterwards.
  function perform(): void {
    if (baby.performing || falling) return
    baby.perform({ step: 0.6, onStep: i => k.line.cheer(i), onEnd: () => { falling = true; void tumble(k, baby).then(fell) } })
  }
  await g.wait(0.15)
  perform()
  await down
  place()
  return baby
}
async function tumble(k: Kitchen, baby: Baby): Promise<void> {
  const { g } = k, { pot } = baby
  pot.flash('dizzy', 2.4)
  await pot.faceUs()
  // Towards the middle, so that nothing of it leaves the picture.
  await g.tween(pot, { tilt: k.l.portrait ? -96 : 96 }, { d: 0.35, ease: 'in' })
  k.tune.tin(1.3, 1); g.sfx('thud', { pitch: 1.8, vol: 0.6 }); void pot.rig.squash(0.2)
  k.talk.say(L.dondu.likeMother); k.dondu.feel('joy', 2)
  await g.wait(0.75)
  await g.tween(pot, { tilt: 0 }, { d: 0.4, ease: 'back' })
  pot.feel('happy'); pot.flash('joy', 0.8); void pot.rig.squash(0.14)
}

/** The baby and its brothers and sisters make music for as long as she likes. The lid on the big pot ends it. */
async function band(k: Kitchen, lid: Lid, baby: Baby, earlier: readonly Kind[][]): Promise<void> {
  const { g, talk, pot } = k, others = earlier.slice(-2), size = () => (g.portrait ? [0.34, 0.32, 0.3] : [0.42, 0.38, 0.28])[others.length], pots = [baby, ...others.map(r => new Baby(k, r, size()))]
  // Alone on the table it would cover the face of its mother when the screen stands upright.
  const seats = () => (pots.length === 1 ? [g.portrait ? 2 : 1] : pots.length === 2 ? [0, 2] : [1, 0, 2]), waiting = new Set<Baby>(), played = new Set<Baby>(), seated = new Set<Baby>()
  const table = g.add('', { parent: k.layers.meadow, inert: true }), seat = (i: number): Pt => k.l.table.pots[seats()[i]]
  let over = false, clock = 0, settled = false, lulled = false
  table.toBack()
  const offTable = g.onLayout(() => { const t = k.l.table; table.at(t.at.x, t.at.y); table.draw(tableArt(t.w, t.legs)); for (const b of pots) void b.pot.sprite.to({ scale: size() }, { d: 0.3 }); pots.forEach((b, i) => { if (seated.has(b)) b.at(seat(i)) }) })
  // The ingredients have done their work; their pictures stay.
  for (const [i, it] of k.crew.entries()) { it.feel('joy'); k.leaveLine(it); void it.sprite.leap(k.l.offstage, k.l.pegs[4].y, { d: 0.7 + i * 0.09, height: 120 }).then(() => k.remove(it)) }
  table.scale = 0.2; void table.to({ scale: 1 }, { d: 0.4, ease: 'back' }); g.sfx('thud', { pitch: 1.1 })
  for (const [i, b] of pots.entries()) {
    if (b !== baby) b.at({ x: k.l.offstage, y: seat(i).y })
    b.pot.feel('happy')
    g.after(0.15 + i * 0.22, () => { seated.add(b); void b.pot.sprite.leap(seat(i).x, seat(i).y, { d: 0.6, height: 200 }).then(() => { void b.pot.rig.squash(0.3); k.tune.tin(1 + i * 0.12, 0.8) }) })
  }
  g.after(0.15 + pots.length * 0.22 + 0.45, () => { settled = true })

  const play = (b: Baby) => { b.poke(); if (!b.performing && settled) { waiting.add(b); played.add(b) } }
  const tick = (dt: number) => {
    const was = clock
    clock += dt
    if (Math.floor(was / BEAT) !== Math.floor(clock / BEAT)) { for (const b of waiting) b.perform({ step: BEAT * 2, peep: true, vol: 0.9 }); waiting.clear() }
    const all = played.size === pots.length
    if (all && !lulled) { lulled = true; talk.quietTask(L.tipi.bedtime) }
    // Here, too, the lid is the way out, so the hand takes its time.
    g.hintAfter = all ? LID_AFTER : 6.5
    if (g.clock.now - k.lastTouch > BEDTIME && !pots.some(b => b.performing)) end()
  }
  let end: () => void = () => {}
  const bed = new Promise<void>(finish => { end = () => { if (over || lid.place === 'hand') return; over = true; void lid.close().then(finish) } })
  lid.onDrop = end
  lid.rollBack()
  k.lastTouch = g.clock.now
  k.rules = {
    done: true,
    touched: p => { const b = pots.find(x => x.has(p)); if (b) void b.pot.rig.squash(0.14) },
    tapped: p => { const b = pots.find(x => x.has(p)); if (!b || over) return false; play(b); return true },
    hint: () => {
      if (over || !settled) return null
      const b = pots.find(x => !played.has(x))
      if (b) return { tap: b.middle }
      return lid.place === 'grass' ? { drag: [lid.sprite, pot.mouth] } : null
    },
  }
  k.extras.add(tick)
  g.earn()
  talk.task(pots.length > 1 ? L.tipi.tapPots : L.tipi.tapPot, QUEUED)
  await bed
  k.extras.delete(tick); offTable(); k.paused = true; g.hintAfter = 6.5
  for (const b of pots) { b.show?.stop(); b.pot.wearWig(false); b.pot.lift(0); b.pot.feel('sleepy') }
  pot.feel('sleepy'); k.dondu.feel('sleepy', 8)
  await talk.cheer(L.dondu.goodNight)
  await g.wait(1.2)
}
