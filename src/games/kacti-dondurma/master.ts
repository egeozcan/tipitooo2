import { C, type Move, type Pt } from '../../kit'
import { SCALE } from './layout'
import { L } from './lines'
import { clamp, dist } from './paths'
import { Ribbon } from './ribbon'
import { ahead, buildTrack, parked } from './rounds'
import { TUNE } from './sound'
import type { World } from './world'

/** What Kâmil's face says he will fall for. */
type Mood = 'greedy' | 'giddy' | 'sleepy'
const MOODS: readonly Mood[] = ['greedy', 'giddy', 'sleepy']
const HINT: Record<Mood, string> = { greedy: L.tipi.nose, giddy: L.tipi.round, sleepy: L.tipi.still }
/** How far before the middle of the palm the curl stops. */
const STOP = 84
const OPEN_FOR = 4, HOLD_STILL = 2, FULL_TURN = 300, HINT_AFTER = 6, GIVE_UP = 15

/** Round 4 from the third visit on: Kâmil plays the customer, with his palm flat on the ribbon until the right trick makes him lift it. */
export async function foolTheMaster(w: World, visit: number): Promise<void> {
  const { g, steer, cone, kamil, noises, talk, mouths } = w
  const places = visit >= 8 ? [0.35, 0.55, 0.75] : visit >= 5 ? [0.55, 0.75] : [0.55]
  const moods: Mood[] = []
  for (const _ of places) moods.push(g.rnd.pick(MOODS.filter(m => m !== moods.at(-1))))
  let ribbon!: Ribbon, at = 0, open = false, openLeft = OPEN_FOR, moving = false, stuck = 0, hinted = 0, patting = 0, finished = false, turned = 0, lastAngle: number | null = null, eaten = 0, wrong = 0
  let anchor: Pt = { ...cone.pos }, stillFor = 0
  const pat = { y: 0 }, palmS = (i = at) => ribbon.track.length * places[i], palmAt = () => ribbon.track.at(palmS()), side = (): -1 | 1 => (palmAt().x < w.s.single.x ? -1 : 1), mood = () => moods[at]

  const show = () => {
    const m = mood(), s = side()
    kamil.baseFace = m === 'greedy' ? { eyes: 'wide', mouth: 'want' } : m === 'giddy' ? { eyes: 'dizzy', mouth: 'smile' } : { eyes: 'half', mouth: 'oo' }
    kamil.base = open ? {} : { [s < 0 ? 'left' : 'right']: () => { const p = palmAt(); return { x: p.x, y: p.y + 8 + pat.y } }, slide: 0 }
    kamil.flatHand(1, !open && s > 0); kamil.flatHand(-1, !open && s < 0)
    kamil.chase()
  }
  const gate = () => { const next = open ? at + 1 : at; steer.gate = next < places.length ? palmS(next) - STOP : null }
  const close = () => { open = false; stuck = hinted = turned = stillFor = wrong = 0; lastAngle = null; anchor = { ...cone.pos }; g.sfx('tap', { pitch: 0.5 }); pat.y = -40; void g.tween(pat, { y: 0 }, { d: 0.2, ease: 'in' }); gate(); show(); if (steer.progress > palmS() - STOP) steer.progress = palmS() - STOP }
  const lift = () => { open = true; openLeft = OPEN_FOR; moving = false; g.hit(); gate(); kamil.base = {}; kamil.flatHand(1, false); kamil.flatHand(-1, false) }
  const patPat = () => {
    if (patting > 0) return
    patting = 1.3; wrong++
    kamil.wag()
    void g.tween(pat, { y: -26 }, { d: 0.09 }).then(() => g.tween(pat, { y: 0 }, { d: 0.1, ease: 'in' })).then(() => g.tween(pat, { y: -26 }, { d: 0.09 })).then(() => g.tween(pat, { y: 0 }, { d: 0.1, ease: 'in' }))
    for (const d of [0.17, 0.36]) g.after(d, () => g.sfx('drop', { pitch: 0.8, vol: 0.7 }))
    for (const d of [0.62, 0.8]) g.after(d, () => g.sfx('click', { pitch: 0.7 }))
    if (wrong === 1) void talk.task(HINT[mood()])
    g.miss(undefined, { quiet: true })
  }
  /** A bubble that breathes at his nose until the palm comes down again. */
  const snore = () => {
    const b = g.add(`<circle r="30" fill="#BFE6EE" opacity=".75"/><circle r="30" fill="none" stroke="${C.snow}" stroke-width="4"/><ellipse cx="-10" cy="-12" rx="8" ry="6" fill="${C.snow}"/>`, { parent: w.sheets.near, inert: true })
    const stop = g.tick(() => {
      const n = kamil.noseAt, k = 0.75 + 0.35 * Math.sin(g.clock.now * 3.2)
      b.scale = k; b.at(n.x + 14 + 26 * k, n.y + 8 + 14 * k)
      if (open && !finished) return
      stop(); b.remove(); g.sfx('pop'); g.burst(b.x, b.y, { n: 6, shape: 'drop', colors: ['#BFE6EE'], power: 220, size: 14 })
    })
  }
  const asleep = () => {
    lift(); g.sfx('horlama')
    kamil.strike({ tilt: 15, turn: { x: 0.3, y: 0.7 }, left: () => ({ x: kamil.x - 96, y: kamil.y + 250 }), right: () => ({ x: kamil.x + 96, y: kamil.y + 250 }), grip: 0.6 }, { eyes: 'asleep', mouth: 'oo' })
    snore()
  }
  const place = () => { kamil.at(w.s.single.x, w.s.single.y, SCALE.single) }
  const lay = (part: number) => {
    const track = buildTrack(w, { way: ['under'] })
    ribbon?.remove()
    ribbon = new Ribbon(g, w.sheets.ribbon, track, { notes: TUNE[4] }); ribbon.skip(track.length * part)
    w.lay(ribbon, part); gate()
  }

  /** The right trick for this mood, as something a finger can do. */
  const trick = (): Move => {
    const h = { x: w.s.single.x, y: w.s.single.y }, from = { ...cone.pos }
    if (mood() === 'sleepy') return { hold: from, sec: HOLD_STILL + 0.3 }
    if (mood() === 'greedy') return { path: [from, { x: h.x - 30, y: h.y + 40 }, { x: h.x + 24, y: h.y + 34 }, { x: h.x - 20, y: h.y + 38 }, { x: h.x - 175, y: h.y + 40 }, { x: h.x - 190, y: h.y + 90 }] }
    const a0 = Math.atan2(from.y - h.y, from.x - h.x), r0 = dist(from, h)
    return { path: Array.from({ length: 26 }, (_, i) => { const a = a0 + (i / 25) * 6.1, r = r0 + (155 - r0) * Math.min(1, i / 5); return { x: h.x + Math.cos(a) * r, y: h.y + Math.sin(a) * Math.min(r, 150) } }) }
  }

  // Kâmil hops behind the counter and lays his palm on the ribbon.
  w.round = {}; w.kamilPlays = true
  kamil.greed = 1; kamil.room = 14
  g.sfx('boing', { pitch: 0.7 })
  void kamil.leap(w.s.single, SCALE.single, 0.6, () => w.refresh())
  await g.wait(0.5)
  const stopTick = g.tick(dt => {
    if (finished || !steer.live) return
    patting -= dt
    const h = kamil.headAt, q = steer.at
    if (open) {
      if (cone.speed > 60) moving = true
      if (moving) openLeft -= dt
      if (steer.progress > palmS() + 4) { if (at + 1 < places.length) { at++; close() } else { at = places.length - 1; moving = false; openLeft = Infinity } } else if (openLeft <= 0) { close(); patPat() }
      return
    }
    const waiting = steer.progress > palmS() - STOP - 40
    if (waiting) stuck += dt
    // Pushing on along the ribbon, or past the palm, is no trick.
    if (steer.held && waiting && q.x > palmAt().x + 10 && Math.abs(q.y - palmAt().y) < 90) patPat()
    if (mood() === 'giddy' && steer.held && dist(q, h) < 340) {
      const a = Math.atan2(q.y - h.y, q.x - h.x)
      if (lastAngle != null) turned += (Math.atan2(Math.sin(a - lastAngle), Math.cos(a - lastAngle)) * 180) / Math.PI
      lastAngle = a
      if (Math.abs(turned) > FULL_TURN) { lift(); g.sfx('slideDown', { vol: 0.8 }); void kamil.pirouette(); kamil.strike({ left: () => ({ x: kamil.x - 150, y: kamil.y + 60 }), right: () => ({ x: kamil.x + 150, y: kamil.y + 60 }), grip: 0, tilt: 12 }, { eyes: 'dizzy', mouth: 'aaa' }) }
    } else if (!steer.held) { turned = 0; lastAngle = null }
    if (mood() === 'sleepy') {
      if (dist(cone.pos, anchor) > 40) { anchor = { ...cone.pos }; if (stillFor > 0.8) kamil.chase(); stillFor = 0 }
      if (dist(cone.scoop, h) < 260) stillFor += dt
      if (stillFor > 0.9 && stillFor - dt <= 0.9) { kamil.strike({ tilt: 7, turn: { x: 0, y: 0.5 } }, { eyes: 'half', mouth: 'aaa' }); g.sfx('slideDown', { pitch: 0.5, vol: 0.35 }) }
      if (stillFor > HOLD_STILL) return asleep()
    }
    if (stuck > HINT_AFTER && !steer.held && stuck > hinted) { hinted = stuck + 7; void talk.task(HINT[mood()]); void g.showHint() }
    if (stuck > GIVE_UP) { lift(); g.sfx('kahkaha'); kamil.strike({ tilt: -8, turn: { x: 0, y: -0.5 }, left: () => kamil.chestAt, right: () => kamil.chestAt }, { eyes: 'happy', mouth: 'grin' }); kamil.hop(20) }
  })
  await new Promise<void>(resolve => {
    w.round = {
      done: () => { if (!finished) { finished = true; resolve() } },
      layout: () => { place(); if (finished) { if (cone.visible) cone.jump(parked(w)); return } lay(steer.progress / ribbon.track.length); void steer.open(0.01); cone.jump(ribbon.track.at(steer.progress)); show() },
      hungry: () => (!open && mood() === 'greedy' ? [kamil] : []),
      hap: () => { lift(); void kamil.snapAir({ sound: () => noises.honk(kamil.look.pitch) }) },
      eaten: async () => {
        eaten++
        await g.wait(0.6); if (finished) return
        await w.freshCone(ribbon.track.at(steer.progress))
        await g.wait(0.5)
        const t = trick()
        if (eaten % 2 === 0 && !steer.held && 'path' in t) void w.demo(t.path, 1.5)
      },
      move: () => {
        if (finished) return null
        const limit = steer.gate ?? Infinity
        return ahead(w, limit) ?? (open ? null : trick())
      },
    }
    lay(0); void cone.fresh(ribbon.track.at(0)); g.sfx('zip', { vol: 0.7 })
    void steer.open(0.5).then(() => { if (!finished) close() })
    void talk.task(L.kamil.master)
    g.after(0.35, () => { steer.live = true })
  })

  stopTick()
  steer.live = false; steer.release()
  w.strikeBell()
  void g.tween(cone.pos, parked(w), { d: 0.3, ease: 'back' })
  ribbon.remove(); w.lay(null); mouths.tips = []
  kamil.base = {}; kamil.baseFace = { eyes: 'open', mouth: 'smile' }; kamil.flatHand(1, false); kamil.flatHand(-1, false)
  void kamil.miss({ grab: () => noises.aaa(kamil.look.pitch), honk: () => noises.honk(kamil.look.pitch) })
  await g.wait(0.6)
  kamil.curls++; noises.squeak(clamp(kamil.curls, 0, 5))
  await g.cheer(L.kamil.caught)
  w.kamilPlays = false; w.round = {}
  kamil.greed = 0; kamil.room = 0; kamil.face.set({ nose: 'pale' }); kamil.chase()
  cone.hide()
  void kamil.leap(w.s.kamil, SCALE.kamil, 0.6, () => w.refresh())
  await g.wait(0.2)
}
