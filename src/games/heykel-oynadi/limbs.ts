import type { Move, Pt } from '../../kit'
import type { Hall } from './hall'
import type { Statue } from './statue'
import { armAt, armFromFinger, FEET, footFromFinger, footNotchFrom, headFromFinger, notchFrom, type Notch, type Part, type Pose } from './rig'
import type { Grip } from './touch'

export interface Bending {
  /** Called when a limb has found its notch; `changed` is false if it is the old one. */
  onSet: (st: Statue, part: Part, changed: boolean) => void
  onGrab?: (st: Statue, part: Part) => void
  /** A limb that holds was pulled. */
  onHeld?: (st: Statue, part: Part) => void
  /** Taps lead home, and a wrong limb let go in the middle rolls there. */
  helps?: (st: Statue, part: Part) => boolean
}
const DUST = ['#FFFDF7', '#E3E8EE', '#C9D3DC']

export const dust = (h: Hall, p: Pt, n = 8, power = 160) => h.g.burst(p.x, p.y, { n, colors: DUST, shape: 'dot', power, gravity: 420, size: 13, life: 0.6 })

/** Limb jumps into a notch: 0.18 s and the same TOK everywhere. */
export function setLimb(h: Hall, st: Statue, part: Part, n: Notch, quiet = false): void {
  const { g } = h, { fig } = st
  st.notch[part] = n
  const goal = part === 'leg' ? { footX: FEET[n].x, footY: FEET[n].y } : part === 'armL' ? { armL: n, limpL: 0 } : part === 'armR' ? { armR: n, limpR: 0 } : { [part]: n }
  void g.tween(fig, goal, { d: 0.18, ease: 'back' }).then(() => {
    if (quiet || st.notch[part] !== n) return
    g.sfx('tok', { pitch: part === 'head' ? 1.25 : part === 'leg' ? 0.8 : 1 })
    dust(h, st.stage(fig.joint(part)), 7)
    void st.body.squash(0.05)
  })
}
/** A golden limb goes straight back, chin up. */
function swingBack(h: Hall, st: Statue, part: Part): void {
  const { g } = h, { fig } = st, n = st.notch[part]
  void g.tween(fig, part === 'leg' ? { footX: FEET[n].x, footY: FEET[n].y } : { [part]: n }, { d: 0.5, ease: 'elastic' })
  g.after(0.07, () => g.sfx('tok'))
  fig.express('smile', [0, -1])
  void g.tween(fig, { chin: 13 }, { d: 0.12 }).then(() => g.tween(fig, { chin: 0 }, { d: 0.5, ease: 'back', delay: 0.35 }))
  const j = st.stage(fig.joint(part))
  g.fx.ring(j.x, j.y, 44, '#FFC84A', 0.4)
}

/** Stop the figure so that one limb can be held; the others still get where they were going. */
function arrive(h: Hall, st: Statue, except: Part): void {
  const { fig, notch } = st, goal: Record<string, number> = {}
  h.g.clock.stop(fig)
  for (const part of ['armL', 'armR', 'head'] as const) if (part !== except) goal[part] = notch[part]
  if (except !== 'leg') Object.assign(goal, { footX: FEET[notch.leg].x, footY: FEET[notch.leg].y })
  void h.g.tween(fig as unknown as Record<string, number>, goal, { d: 0.14 })
}
/** Take hold of a stone limb. It is heavy: it follows the finger a little late, grinding. */
export function gripLimb(h: Hall, st: Statue, part: Part, p: Pt, on: Bending): Grip {
  const { g } = h, { fig } = st, from = st.fromJoint(part, p), start = st.notch[part], held = st.holds(part)
  const limp = part === 'armL' ? 'limpL' : part === 'armR' ? 'limpR' : null
  arrive(h, st, part)
  if (fig.chin) void g.tween(fig, { chin: 0 }, { d: 0.2 })
  if (limp && fig[limp]) { fig[part as 'armL'] = 0; void g.tween(fig, { [limp]: 0 }, { d: 0.18 }) }
  on.onGrab?.(st, part)
  g.sfx('gicir', { pitch: 1.1 })
  dust(h, st.stage(fig.joint(part)), 4, 90)

  const first = part === 'leg' ? { x: fig.footX, y: fig.footY } : { x: fig[part], y: 0 }
  const read = (q: Pt): Pt => part === 'leg' ? q : { x: part === 'head' ? headFromFinger(q) : armFromFinger(q), y: 0 }
  const offset = { x: first.x - read(from).x, y: first.y - read(from).y }
  let goal = first, ground = 0
  const follow = (q: Pt) => {
    const now = st.fromJoint(part, q), r = read(now)
    // Wherever the limb was gripped, it does not jump; the grip fades as the finger moves on.
    const k = Math.max(0, 1 - Math.hypot(now.x - from.x, now.y - from.y) / 70)
    goal = { x: r.x + offset.x * k, y: r.y + offset.y * k }
    goal = part === 'leg' ? footFromFinger(goal) : { x: Math.max(0, Math.min(2, goal.x)), y: 0 }
  }
  const stop = g.tick(dt => {
    const k = 1 - Math.exp(-dt * 15), give = held ? 0.3 : 1, before = fig.bones(part)[2]
    const to = { x: first.x + (goal.x - first.x) * give, y: first.y + (goal.y - first.y) * give }
    if (part === 'leg') { fig.footX += (to.x - fig.footX) * k; fig.footY += (to.y - fig.footY) * k } else fig[part] += (to.x - fig[part]) * k
    const after = fig.bones(part)[2], step = Math.hypot(after.x - before.x, after.y - before.y)
    const tip = st.stage(after), mid = st.middle
    fig.express(held ? 'smile' : 'peek', [Math.max(-1, Math.min(1, (tip.x - mid.x) / 110)), Math.max(-1, Math.min(1, (tip.y - mid.y + 110) / 150))])
    ground += step
    if (ground > 15) {
      ground = 0
      const speed = Math.min(1, step / 14)
      g.noise({ type: 'bandpass', from: 380 + speed * 240, to: 250, q: 1.4, dur: 0.07, vol: 0.12 + speed * 0.14 })
      dust(h, st.stage(fig.joint(part)), 1, 40)
    }
  })
  return {
    busy: true,
    move: follow,
    up: tap => {
      stop()
      if (held) { swingBack(h, st, part); on.onHeld?.(st, part); return }
      let n: Notch
      if (tap) n = h.tapped(part, st) ? st.nextNotch(part, !!on.helps?.(st, part)) : start
      else {
        n = part === 'leg' ? footNotchFrom(start, goal) : notchFrom(start, goal.x)
        // A limb that stood right stays where the child puts it: only gold goes back.
        if (n === 1 && start !== st.home.pose[part] && on.helps?.(st, part)) n = st.home.pose[part]
      }
      setLimb(h, st, part, n)
      fig.express('smile')
      on.onSet(st, part, n !== start)
    },
  }
}
/** The limb whose outer half is nearest to a touch. */
export function limbAt(statues: Statue[], p: Pt, within = 75): { st: Statue; part: Part; d: number } | null {
  let best: { st: Statue; part: Part; d: number } | null = null
  for (const st of statues) for (const part of ['armL', 'armR', 'leg', 'head'] as const) {
    const d = st.reach(part, p)
    if (d <= within && (!best || d < best.d)) best = { st, part, d }
  }
  return best
}
/** The way a finger takes to bend a limb, for the ghost hand. */
export function bendMove(st: Statue, part: Part, to: Notch): Move {
  const from = st.tip(part), end = st.tip(part, to)
  if (part === 'head' || part === 'leg') return { drag: [from, end] }
  const j = st.fig.joint(part), side = part === 'armL' ? -1 : 1, half = armAt((st.notch[part] + to) / 2).hand
  return { drag: [from, st.stage({ x: j.x + side * half.x, y: j.y + half.y }), end] }
}
/** Which secret a pose is: both arms alike. */
export const secretOf = (p: Pose): [Notch, Notch] | null => (p.armL === p.armR ? [p.armL, p.leg] : null)
