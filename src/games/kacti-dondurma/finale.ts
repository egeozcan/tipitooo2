import type { Pt } from '../../kit'
import { coneArt } from './cone'
import { L } from './lines'
import { dist, Track } from './paths'
import type { Person } from './person'
import { LAST_NOTE, TUNE } from './sound'
import type { Trick } from './trick'
import type { World } from './world'

const SERVE_R = 110

/** The cone does the child's own trick, everybody freezes, and the one who never reached for it gets it. */
export async function babyWins(w: World, trick: Trick | null): Promise<void> {
  const { g, cone, noises, talk, kamil, baby, people } = w, { stand } = w.s
  // Tak: into the stand. Everybody breathes out.
  void g.tween(cone.pos, { x: stand.x, y: stand.y - 46 }, { d: 0.16, ease: 'in' })
  await g.wait(0.16)
  noises.knock(1); cone.sprite.draw(coneArt(cone.flavour, false)); void cone.sprite.squash(0.25)
  g.noise({ from: 900, to: 260, dur: 0.6, vol: 0.12, attack: 0.2 })
  for (const p of people) p.strike({ up: -12, tilt: p.lag ? -5 : 5, turn: { x: 0, y: 0.4 } }, { eyes: 'asleep', mouth: 'oo' })
  await g.wait(0.45)

  // And off it goes again, by itself.
  const line = trick ? new Track([...trick.pts]) : new Track(oval(w)), start = { ...cone.pos }, first = line.at(0)
  for (const p of people) p.chase()
  g.sfx('boing'); cone.sprite.draw(coneArt(cone.flavour))
  if (trick) talk.line(L.kamil.copies)
  const hop = { t: 0 }
  await g.tween(hop, { t: 1 }, { d: 0.34, ease: 'inOut', onUpdate: () => { cone.pos = { x: start.x + (first.x - start.x) * hop.t, y: start.y + (first.y - start.y) * hop.t - Math.sin(hop.t * Math.PI) * 60 } } })
  const fly = { s: 0 }, notes = TUNE[5]
  let played = 0
  await g.tween(fly, { s: line.length }, { d: 1.4, ease: 'linear', onUpdate: () => {
    cone.pos = line.at(fly.s)
    if (played < notes.length && fly.s >= (line.length * played) / notes.length) noises.ting(notes[played++], 0.5)
  } })

  // Nobody moves. Only a dummy falls.
  for (const p of [...people, kamil]) p.strike({ slide: 0, lean: 0 }, { eyes: 'wide', mouth: 'oo' })
  await g.wait(0.22)
  baby.open()
  await g.wait(0.42)
  const from = { ...cone.pos }, m = baby.mouthAt, leap = { t: 0 }
  g.sfx('whoosh')
  await g.tween(leap, { t: 1 }, { d: 0.42, ease: 'inOut', onUpdate: () => {
    cone.pos = { x: from.x + (m.x - from.x) * leap.t, y: from.y + (m.y + 50 - from.y) * leap.t - Math.sin(leap.t * Math.PI) * 130 }
    cone.size = 1 - leap.t * 0.45
  } })
  cone.hide()
  // The note everybody has been waiting for.
  noises.ting(LAST_NOTE, 0.6); g.note('bell', 'C4', { dur: 2, vol: 0.5 }); g.sfx('lop')
  g.burst(m.x, m.y, { n: 16, shape: ['heart', 'drop'], colors: [cone.flavour, '#FF8FB1', '#FFFDF7'], power: 400, size: 20 })
  void baby.eat()
  // Six mouths snap at air and six noses go düt, one after the other from the pram outwards. This is what the whole session was for: let it be seen.
  const near = [...people].sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x))
  near.forEach((p, i) => g.after(i * 0.06, () => void p.snapAir({ keepRed: true, hold: 2, sound: () => noises.honk(p.look.pitch) })))
  kamil.wag(); kamil.chase()
  w.meanwhile = () => ({ tap: baby.headAt })
  await g.wait(0.25)
  talk.line(L.gelin.baby)
  await g.wait(1)
  w.meanwhile = null
}

/** Now everybody gets one: a single sweep can serve all six. */
export async function shareOut(w: World): Promise<void> {
  const { g, cone, steer, talk, people, kamil } = w, waiting = new Set<Person>(people)
  const faceAt = (p: Person): Pt => ({ x: p.headAt.x, y: p.headAt.y + 58 })
  let idle = 0, springing = 0
  w.standOut = false; void w.stand.to({ alpha: 0 }, { d: 0.25 })
  for (const p of people) p.beg()
  g.hintAfter = 5
  await new Promise<void>(resolve => {
    const serve = (p: Person, from: Pt) => {
      if (!waiting.delete(p)) return
      g.sfx('lop', { pitch: p.look.pitch }); g.after(0.12, () => g.sfx('yalama', { vol: 0.6, pitch: p.look.pitch }))
      const fly = g.add(coneArt(cone.flavour, false), { x: from.x, y: from.y, inert: true }), to = p.mouthAt
      void fly.to({ x: to.x + 40, y: to.y + 50, scale: 0.66 }, { d: Math.min(0.34, Math.max(0.14, dist(from, to) / 1900)) }).then(() => { fly.remove(); p.take(coneArt(served, false)); p.face.set({ nose: 'creamy' }); p.hop(34); g.burst(to.x, to.y, { n: 6, shape: 'heart', power: 240, size: 16 }) })
      const served = cone.flavour
      if (waiting.size) void cone.fresh(cone.pos)
      else { steer.live = false; steer.release(); cone.hide(); g.after(0.5, resolve) }
    }
    w.round = {
      hungry: () => [],
      // An open mouth is an invitation: whoever taps it instead of bringing the cone means the same.
      tapped: p => {
        if (!waiting.has(p) || !cone.visible) return false
        if (g.clock.now >= springing) { springing = g.clock.now + 0.07; serve(p, { ...cone.pos }) }
        return true
      },
      drawn: q => {
        for (const p of waiting) if (dist(q, faceAt(p)) < SERVE_R * 0.86 || dist({ x: q.x, y: q.y - 60 }, p.headAt) < SERVE_R * 0.86) {
          if (g.clock.now < springing) return
          springing = g.clock.now + 0.07
          return serve(p, { ...cone.pos })
        }
      },
      move: () => {
        // One sweep along everybody who still waits, starting at the nearer end.
        const left = [...waiting].sort((a, b) => a.x - b.x), way = cone.pos.x > w.g.W / 2 ? left.reverse() : left
        return way.length ? { path: [{ ...cone.pos }, ...way.map(faceAt)] } : null
      },
      layout: () => { if (!steer.held && cone.visible) cone.jump(w.s.start5); places(w) },
    }
    void w.freshCone(w.s.start5)
    void talk.task(L.tipi.share)
    // Nobody has to: Kâmil deals out what is left.
    const stop = g.tick(dt => {
      if (!waiting.size) return stop()
      idle = steer.idle > 0.2 ? idle + dt : 0
      if (idle < 10) return
      idle = 9.6
      const p = [...waiting][0]
      kamil.wag(); serve(p, kamil.handAt(1))
    })
  })
  g.hintAfter = 6.5
}
/** `World.people` holds the queue back row first. */
const ORDER = [0, 2, 4, 1, 3, 5] as const
const places = (w: World) => w.people.forEach((p, i) => { const at = w.s.queue[ORDER[i]]; p.at(at.x, at.y, p.scale) })

/** All lick in time to the last phrase. */
export async function lastLick(w: World): Promise<void> {
  const { g, people, baby, kamil, noises, talk } = w
  w.round = { layout: () => places(w) }
  kamil.strike({ turn: { x: 0.5, y: -0.2 }, tilt: 5 }, { eyes: 'happy', mouth: 'grin' })
  talk.line(L.kamil.end); kamil.droop(-0.3); kamil.hop(22)
  for (const [i, n] of [...TUNE[5], LAST_NOTE].entries()) {
    const wait = i === 6 ? 0.52 : 0.27
    if (i === 6) await g.wait(wait - 0.27)
    noises.ting(n, 0.5); g.note('marimba', n, { vol: 0.45 })
    people.forEach((p, k) => { if ((k + i) % 2 === 0 || i === 6) { p.lick(0.26); p.hop(i === 6 ? 60 : 20, 0.26) } })
    if (i % 2 === 0) { baby.lick(); kamil.hop(i === 6 ? 40 : 12, 0.26) }
    await g.wait(0.27)
  }
  await g.wait(0.25)
}
function oval(w: World): Pt[] {
  const { area } = w.s, cx = (area.x0 + area.x1) / 2, cy = (area.top + area.bottom) / 2
  return Array.from({ length: 61 }, (_, i) => { const a = Math.PI * (1 + i / 30); return { x: cx + Math.cos(a) * (area.x1 - area.x0) * 0.42, y: cy + Math.sin(a) * (area.bottom - area.top) * 0.42 } })
}
