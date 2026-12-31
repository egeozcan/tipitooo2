import type { Move, Pt } from '../../kit'
import { LOOKS, type Who } from './cast'
import { SCALE } from './layout'
import { L } from './lines'
import { clamp, dist, Track } from './paths'
import type { Person } from './person'
import { Ribbon } from './ribbon'
import { TUNE } from './sound'
import { findTrick, type Trick } from './trick'
import type { World } from './world'

/** From left to right; every other one stands in the back row. */
const QUEUE: readonly Who[] = ['nezaket', 'alev', 'necati', 'karpuz', 'gelin', 'damat']
const BACK_FIRST = [0, 2, 4, 1, 3, 5]
/** Kâmil puts the stand out after this long, even if some noses are still pale. */
const LONG_ENOUGH = 40
const STAND_R = 100

/** Round 5: tease the whole queue for as long as you like. Resolves when a cone is let go over the stand. */
export async function teaseTheQueue(w: World): Promise<Trick | null> {
  const { g, steer, cone, kamil, noises, talk, baby } = w, off = g.view.x + g.view.w + 120
  let best: Trick | null = null, shown: Ribbon | null = null, trail: Pt[] = [], tune = 0, busyUntil = 0, over = false, sinceStand = 0, playing = 0
  const crew: Person[] = []

  // The pram rolls to the front, the others line up behind it.
  w.bigPram = true
  const pram = { ...w.s.pram, k: w.s.pramScale }, to = w.s.bigPram
  baby.sprite.moveTo(w.sheets.near)
  void g.tween(pram, { x: to.x, y: to.y, k: 1 }, { d: 0.8, ease: 'inOut', onUpdate: () => { baby.sprite.at(pram.x, pram.y); baby.sprite.scale = pram.k } }).then(() => w.refresh())
  for (const i of BACK_FIRST) {
    const at = w.s.queue[i], p = w.add(QUEUE[i], { x: off + i * 90, y: at.y }, SCALE.queue, 10, i % 2 === 0)
    p.lag = i * 0.08; p.crowded = true
    void p.walk(at.x, 0.8 + i * 0.06)
    crew[i] = p
  }
  const bride = crew[4], groom = crew[5], other = (p: Person) => (p === bride ? groom : p === groom ? bride : undefined)
  const pale = () => crew.filter(p => p.face.nose === 'pale')

  // ---------------------------------------------------------------- the child's own trick

  const lay = (t: Trick) => {
    const old = shown
    if (old) void old.fade(0, 0.25).then(() => old.remove())
    const r = (shown = new Ribbon(g, w.sheets.hands, new Track([...t.pts]), { own: true, onShow: true }))
    void r.unroll(Infinity, 0.6)
    // On top of everybody at first, so that it can be seen whole; then it hangs behind their heads.
    g.after(1.9, () => { if (shown === r) { r.moveTo(w.sky) } })
  }
  const judge = () => {
    const t = findTrick(trail)
    if (!t || (best && t.turn < best.turn)) return
    const first = !best
    best = t; trail = trail.slice(-20)
    g.save('tricks', [t.pts.map(p => ({ x: Math.round(p.x), y: Math.round(p.y) })), ...older].slice(0, 3))
    g.sfx('magic', { vol: 0.8 })
    lay(t)
    if (first) talk.line(L.kamil.rainbow)
  }
  const older = g.load<Pt[][]>('tricks', []).slice(0, 2)

  // ---------------------------------------------------------------- hats

  let heading: number | null = null, turned = 0, circles: number[] = [], lastPoint: Pt | null = null, hatsAt = -9, lastMove = 0, hatsSaid = false
  const countCircles = (q: Pt) => {
    if (!lastPoint) { lastPoint = q; return }
    if (dist(q, lastPoint) < 18) return
    const h = Math.atan2(q.y - lastPoint.y, q.x - lastPoint.x), now = g.clock.now
    if (now - lastMove > 0.4) turned = 0
    lastMove = now
    if (heading != null) turned += Math.atan2(Math.sin(h - heading), Math.cos(h - heading))
    heading = h; lastPoint = q
    if (Math.abs(turned) < Math.PI * 2) return
    turned -= Math.sign(turned) * Math.PI * 2
    circles = [...circles.filter(t => now - t < 3), now]
    if (circles.length >= 2 && now - hatsAt > 5) { circles = []; hatsAt = now; mixHats() }
  }
  const mixHats = () => {
    const everybody = [...crew, kamil], from = g.rnd.int(1, everybody.length - 1)
    g.sfx('boing', { pitch: 1.2 }); g.sfx('whoosh')
    everybody.forEach((p, i) => { p.wear(LOOKS[everybody[(i + from) % everybody.length].who]); p.hop(24) })
    if (!hatsSaid && !g.isTalking) { hatsSaid = true; talk.line(L.kamil.hats) }
  }

  // ---------------------------------------------------------------- teasing

  const gasp = () => { for (const p of crew) if (!p.busy) { p.hop(30); p.strike({}, { eyes: 'wide', mouth: 'aaa' }); g.after(0.55, () => { if (p.face.nose !== 'creamy' || !p.busy) p.chase() }) } }
  const fullMiss = async (p: Person) => {
    busyUntil = g.clock.now + 0.4
    const note = TUNE[5][tune++ % TUNE[5].length]
    noises.ting(note, 0.5); g.note('marimba', note, { vol: 0.4 })
    judge()
    if (!(await p.miss({ grab: () => noises.aaa(p.look.pitch), honk: () => { noises.honk(p.look.pitch); if (other(p)) p.face.set({ nose: 'red' }) }, other: other(p) }))) return
    await g.wait(0.22)
    if (!over) p.chase()
  }
  const setStand = () => {
    if (w.standOut) return
    w.standOut = true
    g.earn()
    const { stand } = w, y = w.s.stand.y
    stand.y = y - 70; void stand.to({ alpha: 1 }, { d: 0.12 }); void stand.to({ y }, { d: 0.35, ease: 'bounce' })
    g.after(0.14, () => noises.knock(1))
    if (!g.isTalking) talk.line(L.kamil.stand); else void talk.after(L.kamil.stand)
    kamil.strike({ slide: 26, lean: 7, right: () => ({ x: w.s.stand.x - 40, y: w.s.stand.y - 70 }), aim: () => w.s.stand, grip: 0.9, look: () => w.s.stand, turn: { x: 0.8, y: 0.5 } }, { eyes: 'open', mouth: 'grin' })
    g.after(1.8, () => { if (!over) kamil.chase() })
  }
  const nearStand = () => w.standOut && cone.pos.y > w.s.counter.top - 26 && dist(cone.pos, { x: w.s.stand.x, y: w.s.stand.y - 20 }) < STAND_R
  let atBell = false, atBaby = false, lonely = 0
  const stopTick = g.tick(dt => {
    if (over) return
    playing += dt
    const now = g.clock.now, s = cone.scoop
    // Only those near the cone stretch out their hands: twelve arms at once would be a hedge.
    for (const p of crew) p.greed += (clamp(1.25 - dist(s, p.headAt) / 380, 0.2, 1) - p.greed) * Math.min(1, dt * 6)
    if (steer.live && (playing > LONG_ENOUGH || (!pale().length && now > busyUntil + 1))) setStand()
    if (!steer.live) return
    const bell = dist(cone.pos, steer.bellAt)
    if (bell < 90 && steer.held && !atBell) { atBell = true; w.strikeBell(); gasp() } else if (bell > 160) atBell = false
    const b = dist(s, baby.headAt)
    if (b < 110 && steer.held && !atBaby) { atBaby = true; baby.bump(); g.after(0.25, () => { g.sfx('ooo'); gasp() }) } else if (b > 165) atBaby = false
    if (steer.held && cone.still > 0.35 && cone.still - dt <= 0.35) judge()
    // A cone that hangs about is too much for the nearest one.
    lonely = steer.held || cone.still < 0.1 ? 0 : lonely + dt
    if (lonely > 2) {
      lonely = -5
      const p = crew.filter(p => !p.busy).sort((a, b) => dist(a.headAt, s) - dist(b.headAt, s))[0]
      if (p) void p.creep(s, () => { g.sfx('hap', { pitch: p.look.pitch }); if (!steer.held) cone.hop(54) })
    }
  })

  /** Past a pale nose and once round in the open air above the queue. */
  const swirl = (): Move => {
    const target = pale()[0] ?? crew[2], h = target.headAt, { sky } = w.s, dir = h.x < sky.x ? 1 : -1, cx = clamp(h.x + dir * 90, 190, g.W - 190), pts: Pt[] = [{ ...cone.pos }, { x: h.x - dir * 8, y: h.y + 62 }, { x: h.x + dir * 12, y: h.y + 40 }]
    for (let i = 0; i <= 14; i++) { const a = Math.PI / 2 - dir * (i / 14) * Math.PI * 1.9; pts.push({ x: cx + dir * 30 + Math.cos(a) * 95, y: sky.y + Math.sin(a) * 74 }) }
    return { path: pts }
  }
  await new Promise<void>(resolve => {
    w.round = {
      hungry: () => (g.clock.now < busyUntil ? [] : crew),
      hap: p => void fullMiss(p),
      eaten: async () => { trail = []; await g.wait(0.6); if (!over) await w.freshCone(w.s.start5) },
      grabbed: () => { trail = [{ ...steer.at }]; heading = lastPoint = null; turned = 0 },
      drawn: q => { const last = trail.at(-1); if (!last || dist(last, q) > 8) trail.push(q); if (trail.length > 320) trail.splice(0, 60); countCircles(q) },
      dropped: () => {
        judge(); trail = []
        if (w.standOut) sinceStand++
        if (nearStand() && !over) { over = true; resolve() }
      },
      // Free play comes first; every second hint leads to the stand once it is there.
      move: () => (over ? null : w.standOut && (sinceStand + Math.floor(steer.idle / 10)) % 2 ? { path: [{ ...cone.pos }, { x: w.s.stand.x + 60, y: w.s.stand.y - 160 }, { x: w.s.stand.x, y: w.s.stand.y - 12 }] } : swirl()),
      layout: () => {
        crew.forEach((p, i) => p.at(w.s.queue[i].x, w.s.queue[i].y, SCALE.queue))
        if (shown && best) { best = { ...best, pts: into(w, best.pts) }; shown.remove(); lay(best) }
        if (!over && !steer.held && cone.visible) cone.jump(w.s.start5)
      },
    }
    w.lay(null)
    g.after(0.7, () => { void w.freshCone(w.s.start5); void talk.task(L.tipi.tease) })
  })
  stopTick()
  steer.live = false
  w.ownRibbon = shown
  return best
}
/** After the screen has turned: the same trick, moved (never squeezed) into the new path area. */
function into(w: World, pts: readonly Pt[]): Pt[] {
  const { area } = w.s, xs = pts.map(p => p.x), ys = pts.map(p => p.y), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2
  const hw = (Math.max(...xs) - Math.min(...xs)) / 2, hh = (Math.max(...ys) - Math.min(...ys)) / 2, k = Math.min(1, (area.x1 - area.x0) / 2 / hw, (area.bottom - area.top) / 2 / hh)
  const nx = clamp(cx, area.x0 + hw * k, area.x1 - hw * k), ny = clamp(cy, area.top + hh * k, area.bottom - hh * k)
  return pts.map(p => ({ x: nx + (p.x - cx) * k, y: ny + (p.y - cy) * k }))
}
