import type { Move, Pt } from '../../kit'
import type { Who } from './cast'
import { coneArt } from './cone'
import { SCALE, spanOf } from './layout'
import { L } from './lines'
import { clamp, dist, trackOf, type Stroke, type Track } from './paths'
import type { Person } from './person'
import { Ribbon } from './ribbon'
import { TUNE } from './sound'
import { trickTrack } from './trick'
import type { World } from './world'

/** One ribbon: who chases, which way it runs, what is said. */
export interface Act {
  cast: readonly Who[]
  /** One stroke for one head, two for a couple. `arch` flies over both, `own` is the child's trick. */
  way: readonly [Stroke] | readonly [Stroke, Stroke] | 'arch' | 'own'
  trick?: readonly Pt[]
  notes: readonly string[]
  task: string
  /** Said once somebody pinches a nose. */
  after: string
}
/** A cone that was eaten off the tip of a nose comes back this far before it, so that it does not hide the creamy face. */
const STEP_BACK = 150
/** How far a body may lean after the cone without getting into the ribbon's way. */
const ROOM: Record<Stroke | 'arch' | 'own', number> = { under: 90, nose: 12, over: 34, round: 8, zigzag: 30, arch: 40, own: 22 }

export function buildTrack(w: World, a: Pick<Act, 'way' | 'trick'>): Track {
  const { s, g } = w, span = (part: 'whole' | 'left' | 'right') => spanOf(s, part, g.portrait)
  if (a.way === 'own') return trickTrack(a.trick!, s.area)
  if (a.way === 'arch') return trackOf([{ kind: 'over', span: span('whole') }])
  return trackOf(a.way.length === 1 ? [{ kind: a.way[0], span: span('whole') }] : [{ kind: a.way[0], span: span('left') }, { kind: a.way[1]!, span: span('right') }])
}
/** The next piece for the ghost hand (and the robot): about 300 units, never a tiny rest. */
export function ahead(w: World, limit = Infinity): Move | null {
  const { ribbon, progress } = w.steer
  if (!ribbon) return null
  const end = Math.min(ribbon.shown, limit)
  let to = progress + 300
  if (end - to < 110) to = end
  if (to - progress < 8) return null
  const n = Math.ceil((to - progress) / 36)
  return { path: Array.from({ length: n + 1 }, (_, i) => ribbon.track.at(progress + ((to - progress) * i) / n)) }
}

/** Customers come from the right. */
function bring(w: World, a: Act, walk: boolean): void {
  const { s, g } = w, pair = a.cast.length === 2, off = g.view.x + g.view.w + 130
  const people = a.cast.map((who, i) => {
    const at = pair ? s.couple[i] : s.single, p = w.add(who, walk ? { x: off + i * 230, y: at.y } : at, pair ? SCALE.couple : SCALE.single, 0)
    if (walk) void p.walk(at.x, 0.95 + i * 0.15)
    return p
  })
  if (pair) { people[0].partner = people[1]; people[1].partner = people[0] }
  w.movePram()
}
/** … and stroll off to the left, each with a cone. */
function sendOff(w: World): void {
  const { g } = w, leaving = [...w.people]
  w.people = []
  leaving.forEach((p, i) => {
    p.partner = null
    p.take(coneArt(w.cone.flavour, false))
    const x = g.view.x - 150 - i * 40
    void p.walk(x, 0.7 + (p.x - x) / 1300).then(() => p.remove())
  })
  w.cone.hide()
}

/** The customers' misses: a couple gets each other's nose. */
function everybodyMisses(w: World, people: readonly Person[]): void {
  people.forEach((p, i) => w.g.after(i * 0.07, () => void p.miss({
    grab: () => w.noises.aaa(p.look.pitch), honk: () => w.noises.honk(p.look.pitch), other: p.partner ?? undefined,
  })))
}

export interface ActOptions {
  /** The very first ribbon: everybody is already there. */
  opening?: boolean
  /** Nobody knows the game yet: the ghost hand comes at once. */
  first?: boolean
  /** Same customers again in the next act. */
  stay?: boolean
  /** Last ribbon of a round. */
  closing?: boolean
}
/** Plays one ribbon, from unrolling it to the customer who walks away. */
export async function playAct(w: World, a: Act, o: ActOptions): Promise<void> {
  const { g, steer, cone, mouths } = w, own = a.way === 'own', ways = typeof a.way === 'string' ? [a.way] : a.way
  if (!w.people.length) bring(w, a, !o.opening)
  let ribbon!: Ribbon, finished = false, eaten = 0
  const place = () => {
    const { s } = w, pair = w.people.length === 2
    w.people.forEach((p, i) => { const at = pair ? s.couple[i] : s.single; p.at(at.x, at.y, pair ? SCALE.couple : SCALE.single); p.room = ROOM[ways[Math.min(i, ways.length - 1)]] * (pair ? 0.6 : 1) })
  }
  const lay = (flipped: Iterable<number> = []) => {
    const track = buildTrack(w, a)
    for (const i of flipped) track.flip(i)
    ribbon?.remove()
    ribbon = new Ribbon(g, w.sheets.ribbon, track, { own, notes: a.notes })
    w.lay(ribbon)
    mouths.tips = track.tips.map(i => ({ s: track.cum[i], who: nearestTo(w.people, track.pts[i]), near: false, rest: 0 }))
  }
  const start = () => ribbon.track.at(steer.progress)
  await new Promise<void>(resolve => {
    w.round = {
      done: () => { if (!finished) { finished = true; resolve() } },
      layout: () => {
        place()
        if (finished) { ribbon.remove(); if (cone.visible) cone.jump(parked(w)); return }
        lay(ribbon.track.flipped); void steer.open(0.01)
        cone.jump(start())
      },
      move: () => (finished ? null : ahead(w)),
      eaten: async () => {
        eaten++
        const nose = mouths.tips.find(t => steer.progress > t.s - STEP_BACK && steer.progress < t.s + 60)
        if (nose) steer.back(nose.s - STEP_BACK)
        await g.wait(0.6); if (finished) return
        await w.freshCone(start())
        if (eaten % 2) return
        await g.wait(0.5)
        const pts = ribbon.track.slice(steer.progress, ribbon.track.length)
        if (!steer.held && !finished) void w.demo(pts, clamp((ribbon.track.length - steer.progress) / 560, 1, 2.6), () => w.people.forEach(p => void p.snapAir({ sound: () => w.noises.honk(p.look.pitch) })))
      },
    }
    place(); lay()
    void begin()
  })
  async function begin(): Promise<void> {
    if (o.opening) { w.noises.knock(); w.kamil.hop(14, 0.3) }
    void cone.fresh(start()); g.sfx('zip', { vol: 0.7 })
    void steer.open(0.5)
    if (own) {
      void w.talk.task(a.task)
      await g.wait(0.55)
      await showTrick(w, ribbon.track)
    } else await g.wait(o.opening ? 0.2 : 0.35)
    steer.live = true
    if (o.first) g.after(0.9, () => { if (!steer.touches) void g.showHint() })
    if (!own) { await g.wait(o.opening ? 0.5 : 0); void w.talk.task(a.task, () => !finished && steer.progress < ribbon.track.length * 0.35) }
  }

  // DANNN: leap, own nose, one line, and off with a cone.
  steer.live = false; steer.release()
  w.strikeBell()
  cone.lean = 0
  void g.tween(cone.pos, parked(w), { d: 0.3, ease: 'back' })
  ribbon.remove()
  w.lay(null)
  everybodyMisses(w, w.people)
  await g.wait(0.6)
  if (o.closing) {
    w.kamil.curls++; w.noises.squeak(w.kamil.curls)
    await g.cheer(a.after)
  } else { w.talk.line(a.after); await g.wait(1) }
  if (o.stay) { w.people.forEach(p => { p.face.set({ nose: 'pale' }); p.chase() }); cone.hide() } else sendOff(w)
  await g.wait(0.2)
}
/** Where the cone waits beside the bell while somebody pinches a nose. */
export const parked = (w: World): Pt => ({ x: w.s.area.x1 - 64, y: w.s.area.bottom - 34 })
const nearestTo = (people: readonly Person[], at: Pt): Person => [...people].sort((a, b) => dist({ x: a.x, y: a.y }, at) - dist({ x: b.x, y: b.y }, at))[0]

/** The cone flies the child's trick once, slowly enough to follow, and hops back to the start. */
async function showTrick(w: World, track: Track): Promise<void> {
  const { cone, g } = w, p = { s: 0 }
  g.sfx('whoosh', { vol: 0.6 })
  await g.tween(p, { s: track.length }, { d: clamp(track.length / 900, 1, 1.7), ease: 'inOut', onUpdate: () => { cone.pos = track.at(p.s) } })
  const from = { ...cone.pos }, to = track.at(0), t = { v: 0 }
  g.sfx('boing', { vol: 0.6 })
  await g.tween(t, { v: 1 }, { d: 0.4, ease: 'inOut', onUpdate: () => { cone.pos = { x: from.x + (to.x - from.x) * t.v, y: from.y + (to.y - from.y) * t.v }; cone.lift = -Math.sin(t.v * Math.PI) * 110 } })
  cone.sprite.squash(0.2)
}

// ------------------------------------------------------------------ the programme

const SINGLES: readonly Who[] = ['alev', 'nezaket', 'necati', 'karpuz']
const MISS: Partial<Record<Who, string>> = { alev: L.alev.miss, nezaket: L.nezaket.miss, necati: L.necati.miss, karpuz: L.karpuz.miss }
const TASK: Record<Exclude<Stroke, 'over'>, string> = { under: L.tipi.under, nose: L.tipi.nose, round: L.tipi.round, zigzag: L.tipi.zigzag }

/** Rounds 1–4. `null` as the last one: fool the master. */
export function programme(w: World, visit: number, tricks: readonly Pt[][]): (Act[] | null)[] {
  const { rnd } = w.g, singles = rnd.shuffle(SINGLES), next = () => singles.pop()!, pair: readonly Who[] = ['gelin', 'damat']
  const single = (way: Stroke, notes: readonly string[]): Act => { const who = next(); return { cast: [who], way: [way], notes, task: TASK[way as 'under'], after: way === 'zigzag' ? L.kamil.zigzag : MISS[who]! } }
  const own = (trick: readonly Pt[], notes: readonly string[]): Act => { const who = next(); return { cast: [who], way: 'own', trick, notes, task: L.tipi.own, after: MISS[who]! } }
  const [first, second] = [TUNE[0].slice(0, 4), TUNE[0].slice(4)]
  const opening = [tricks[0] && visit > 1 ? own(tricks[0], first) : single('under', first), tricks[1] && visit > 2 ? own(tricks[1], second) : single('nose', second)]
  const couple = (way: Act['way'], i: 0 | 1): Act => ({
    cast: pair, way, notes: TUNE[1 + i], task: way === 'arch' ? L.tipi.arch : way[0] === way[1] ? L.tipi.over : L.tipi.pair,
    after: Array.isArray(way) && way.includes('round') && !(i && dizzyBefore) ? L.gelin.dizzy : i ? L.kamil.both : L.damat.miss,
  })
  let dizzyBefore = false
  const two: Act[] = []
  if (visit <= 2) two.push(couple('arch', 0), couple(['over', 'over'], 1))
  else {
    const [a, b, c, d] = rnd.shuffle<Stroke>(['under', 'nose', 'over', 'round'])
    two.push(couple([a, b], 0))
    dizzyBefore = a === 'round' || b === 'round'
    two.push(couple(rnd.chance(0.5) ? [c, d] : [c, a], 1))
  }
  return [opening, two, [single('zigzag', TUNE[3])], visit <= 2 ? [single('round', TUNE[4])] : null]
}
