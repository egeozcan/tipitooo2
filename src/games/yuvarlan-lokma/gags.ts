import type { EaseName, Game } from '../../kit'
import type { Anim, Guest } from './guest'
import { P } from './palette'
import { type Part, wrap } from './parts'
import type { PastryId } from './pastries'
import { linesOf } from './talk'
import type { ThingId } from './things'

/** A flow of movements that can be cut at any moment: after `stop` no `await` in it ever returns, so nothing stacks. */
export class Act {
  private cancels = new Set<() => void>()
  alive = true
  constructor(readonly g: Game, readonly guest: Guest) {}
  private gate(p: Promise<void>): Promise<void> { return new Promise(res => { void p.then(() => { if (this.alive) res() }) }) }
  to(goal: Partial<Anim>, d = 0.2, ease: EaseName = 'out'): Promise<void> {
    return this.gate(this.alive ? this.g.tween(this.guest.anim, goal, { d, ease }) : Promise.resolve())
  }
  wait(sec: number): Promise<void> { return this.gate(this.g.wait(sec)) }
  /** Calls `fn` every frame for `sec` seconds, `t` counts the seconds. */
  async loop(sec: number, fn: (t: number) => void): Promise<void> {
    let t = 0
    const off = this.g.tick(dt => { t += dt; fn(Math.min(t, sec)) })
    this.cancels.add(off)
    await this.wait(sec)
    off(); this.cancels.delete(off)
  }
  stop(): void { this.alive = false; for (const c of this.cancels) c(); this.cancels.clear() }
}

interface Cue {
  a: Act; g: Game; guest: Guest
  /** Forwards: +1 when he looks to the right. */
  f: 1 | -1
  /** Turn that puts him on his feet; all turns count from here. */
  up: number
  /** How long the joke goes on: 1.2 s, or as long as his line. */
  sec: number
  /** Room to move towards his nose (negative: away from it) without leaving the stage. */
  slide: number
}
type Gag = (c: Cue) => Promise<void>

/** Every beat of something that steps: `n` beats, `on` at each one. */
async function beats(c: Cue, n: number, sec: number, on: (i: number) => void): Promise<void> {
  const from = c.guest.anim.beat
  let last = -1
  await c.a.loop(sec, t => {
    const b = (t / sec) * n
    c.guest.anim.beat = from + b
    const i = Math.min(n - 1, Math.floor(b))
    if (i > last) { last = i; on(i) }
  })
  c.guest.anim.beat = 0
}
const flour = (c: Cue, dir: number) => { const p = c.guest.partPoint('feet', 20); c.g.burst(p.x + dir * 40, c.guest.ground - 8, { n: 4, shape: 'dot', colors: ['#fff', P.cream], power: 170, gravity: 120, life: 0.5, size: 14, angle: dir > 0 ? -25 : -155, spread: 50 }) }

/** Nose down, popo up: the feet stay where they are. */
const bend = (c: Cue, deg: number, d = 0.22) => c.a.to({ turn: c.up + deg * c.f, plant: 1, sx: 1, sy: 1 }, d, 'back')

const GAGS: Record<ThingId, Record<Part, Gag>> = {
  // ---------------------------------------------------------------- the hat lifts
  hat: {
    head: async c => {
      await c.a.to({ sy: 0.9, sx: 1.07 }, 0.12)
      void c.a.to({ sy: 1, sx: 1, turn: c.up + 20 * c.f }, 0.25, 'back'); c.g.sfx('pop', { pitch: 0.8 })
      await c.a.to({ lift: 50, tip: -16, hold: 1 }, 0.25, 'back')
      c.guest.flash('joy', c.sec)
      await c.a.wait(Math.max(0.35, c.sec - 0.75))
      void c.a.to({ turn: c.up }, 0.25)
      await c.a.to({ lift: 0, tip: 0 }, 0.25, 'in'); c.g.sfx('tap')
    },
    face: async c => {
      // Peekaboo: the hat is a lid for his face.
      for (let i = 0; i < 2; i++) {
        void c.a.to({ turn: c.up + 7 * c.f, sy: 0.94 }, 0.14)
        await c.a.to({ lift: -26, big: 1.25, arms: 0.2 }, 0.14); await c.a.wait(0.16)
        c.guest.flash('joy', 0.5); c.g.sfx('kikir', { pitch: 1 + i * 0.15 })
        void c.a.to({ turn: c.up - 12 * c.f, sy: 1.03 }, 0.18, 'back')
        await c.a.to({ lift: 62, big: 1, arms: 0.9 }, 0.2, 'back'); await c.a.wait(0.12)
      }
      await c.a.to({ lift: 0, arms: 0, turn: c.up }, 0.2, 'in')
    },
    popo: async c => {
      await c.a.to({ sy: 0.88, sx: 1.09, turn: c.up - 8 * c.f }, 0.14)
      c.guest.flash('cheeky', c.sec + 0.4)
      await bend(c, 74, 0.26)
      c.g.sfx('pop', { pitch: 0.75 })
      await c.a.to({ lift: 50, tip: 14, hold: 1 }, 0.26, 'back')
      await c.a.wait(c.sec * 0.42)
      void c.a.to({ lift: 14, tip: 0 }, 0.14); await c.a.to({ turn: c.up + 64 * c.f }, 0.14)
      c.g.sfx('pop', { pitch: 0.95 })
      void c.a.to({ turn: c.up + 78 * c.f }, 0.18, 'back'); await c.a.to({ lift: 56, tip: 14 }, 0.18, 'back')
      await c.a.wait(c.sec * 0.3)
      await c.a.to({ lift: 0, tip: 0 }, 0.18, 'in'); c.g.sfx('tap')
    },
    feet: async c => {
      // Head over heels, and the feet say good evening.
      await c.a.to({ sy: 0.84, sx: 1.12 }, 0.14)
      c.g.sfx('whoosh')
      void c.a.to({ sy: 1, sx: 1 }, 0.2); void c.a.to({ up: 90 }, 0.2).then(() => c.a.to({ up: 0 }, 0.2, 'in'))
      await c.a.to({ turn: c.up + 180 * c.f }, 0.4, 'inOut'); c.g.sfx('lap')
      c.guest.flash('joy', 0.9)
      await c.a.to({ lift: 54, tip: 15 }, 0.2, 'back'); await c.a.wait(0.3)
      await c.a.to({ lift: 0, tip: 0 }, 0.15, 'in'); c.g.sfx('tap')
      void c.a.to({ up: 90 }, 0.18).then(() => c.a.to({ up: 0 }, 0.18, 'in'))
      await c.a.to({ turn: c.up + 360 * c.f }, 0.36, 'inOut'); c.g.sfx('lap')
      c.guest.anim.turn = c.up
    },
  },
  // ---------------------------------------------------------------- the bow tie spins
  bow: {
    head: async c => {
      // Helicopter.
      c.g.sfx('kanat'); c.guest.flash('wow', c.sec + 0.3)
      void c.a.to({ spin: 360 * 11 }, c.sec + 0.5, 'linear')
      await c.a.to({ sy: 0.85, sx: 1.1 }, 0.16)
      void c.a.to({ sy: 1.06, sx: 0.96, arms: 1 }, 0.2)
      await c.a.to({ up: 96, turn: c.up - 9 * c.f }, 0.35, 'out')
      await c.a.loop(c.sec * 0.45, t => { c.guest.anim.turn = c.up + Math.sin(t * 9) * 9; c.guest.anim.dx = Math.sin(t * 6) * 14 })
      await c.a.to({ up: 0, dx: 0, turn: c.up, sy: 1, sx: 1, arms: 0 }, 0.22, 'in'); c.g.sfx('lap')
      await c.a.to({ sy: 0.8, sx: 1.15, spin: 360 * 12 }, 0.08); await c.a.to({ sy: 1, sx: 1 }, 0.25, 'back')
      c.guest.anim.spin = 0
    },
    face: async c => {
      // A propeller on the nose: the wind blows his cheeks out.
      c.g.sfx('kanat', { pitch: 1.2 }); c.guest.flash('wow', c.sec)
      void c.a.to({ spin: 360 * 10, turn: c.up - 12 * c.f, push: 0.5 }, c.sec, 'out')
      await c.a.loop(c.sec, t => { const w = Math.sin(t * 46) * (1 - t / c.sec); c.guest.anim.sx = 1.05 + w * 0.07; c.guest.anim.sy = 0.98 - w * 0.05; c.guest.anim.arms = 0.25 + w * 0.15 })
      c.guest.anim.spin = 0
      await c.a.to({ turn: c.up, push: 0, sx: 1, sy: 1, arms: 0 }, 0.18)
    },
    popo: async c => {
      // Outboard motor.
      c.guest.flash('joy', c.sec + 0.5); c.g.sfx('motor')
      await bend(c, 48, 0.2)
      void c.a.to({ spin: 360 * 14 }, c.sec + 0.4, 'linear')
      const go = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2)
      await c.a.loop(c.sec * 0.55, t => { const k = t / (c.sec * 0.55); c.guest.anim.dx = c.f * c.slide * go(k); c.guest.anim.up = Math.abs(Math.sin(t * 40)) * 7; if (Math.sin(t * 34) > 0.94) flour(c, -c.f) })
      await c.a.loop(c.sec * 0.35, t => { const k = t / (c.sec * 0.35); c.guest.anim.dx = c.f * c.slide * (1 - go(k)); c.guest.anim.up = Math.abs(Math.sin(t * 40)) * 5 })
      c.guest.anim.spin = 0; c.guest.anim.up = 0; c.guest.anim.dx = 0
    },
    feet: async c => {
      // Tap-dance.
      c.guest.flash('joy', c.sec)
      let last = -1
      void c.a.to({ spin: 360 * 4, arms: 0.8 }, c.sec, 'linear')
      await c.a.loop(c.sec, t => {
        const b = t * 8, i = Math.floor(b)
        if (i > last) { last = i; c.g.note('wood', i % 3 ? 76 : 70, { vol: 0.7 }); flour(c, i % 2 ? 1 : -1) }
        c.guest.anim.up = Math.abs(Math.sin(b * Math.PI)) * 24; c.guest.anim.turn = c.up + Math.sin(b * Math.PI * 0.5) * 9
      })
      c.guest.anim.spin = 0
      await c.a.to({ up: 0, turn: c.up, arms: 0 }, 0.12)
    },
  },
  // ---------------------------------------------------------------- the shoes step
  shoes: {
    head: async c => {
      // They drum on his head while he looks for them.
      c.guest.flash('grumpy', c.sec)
      await beats(c, Math.round(c.sec * 4), c.sec, i => {
        c.g.note('wood', i % 2 ? 64 : 60, { vol: 0.9 })
        c.guest.anim.sy = 0.9; c.guest.anim.sx = 1.06; void c.a.to({ sy: 1, sx: 1, turn: c.up + (i % 2 ? 7 : -7) }, 0.2, 'back')
      })
      c.guest.flash('wow', 0.4)
      await c.a.to({ turn: c.up }, 0.14)
    },
    face: async c => {
      c.guest.flash('grumpy', c.sec)
      await beats(c, Math.round(c.sec * 5), c.sec, i => {
        c.g.sfx('squeak', { pitch: i % 2 ? 1.2 : 1, vol: 0.7 })
        c.guest.anim.dx = -7 * c.f; c.guest.anim.sx = 0.94; void c.a.to({ dx: 0, sx: 1, turn: c.up - (i % 2 ? 9 : 3) * c.f }, 0.18, 'back')
      })
      await c.a.to({ turn: c.up, dx: 0 }, 0.14)
    },
    popo: async c => {
      // Three kicks, three hops forwards.
      const n = 3, each = Math.max(0.36, (c.sec - 0.2) / n)
      await bend(c, 34, 0.18)
      for (let i = 0; i < n; i++) {
        await c.a.to({ beat: i % 2 ? 1.5 : 0.5, lift: 20 }, each * 0.3, 'inBack')
        c.g.sfx('boing', { pitch: 1 + i * 0.2 }); c.guest.flash('wow', each)
        const p = c.guest.partPoint('popo', 20); c.g.burst(p.x, p.y, { n: 5, shape: 'star', colors: [P.gold, '#fff'], power: 240, life: 0.45, size: 12 })
        void c.a.to({ lift: -6, beat: i % 2 ? 2 : 1 }, 0.07); void c.a.to({ up: 46 }, each * 0.28).then(() => c.a.to({ up: 0 }, each * 0.28, 'in'))
        await c.a.to({ dx: (c.f * c.slide * (i + 1)) / n, turn: c.up + (34 + 14) * c.f }, each * 0.6)
      }
      c.guest.anim.beat = 0
      await c.a.to({ dx: 0, lift: 0, turn: c.up }, 0.25, 'inOut')
    },
    feet: async c => {
      c.guest.flash('happy', c.sec)
      await beats(c, Math.round(c.sec * 5), c.sec, i => {
        c.g.note('snare', 60, { vol: 0.28 }); c.g.note('wood', i % 2 ? 62 : 58, { vol: 0.6 })
        void c.a.to({ up: 15, turn: c.up + (i % 2 ? 7 : -7), arms: i % 2 ? 0.5 : 0.1 }, 0.09).then(() => c.a.to({ up: 0 }, 0.09, 'in'))
      })
      await c.a.to({ turn: c.up, arms: 0, up: 0 }, 0.14)
    },
  },
  // ---------------------------------------------------------------- the moustache wags
  moustache: {
    head: async c => {
      // A new hairdo, tossed back.
      c.guest.flash('cheeky', c.sec)
      void c.a.to({ beat: 3 }, c.sec, 'linear')
      await c.a.to({ turn: c.up + 20 * c.f, sy: 0.95 }, 0.25); c.g.sfx('swish', { pitch: 0.8 })
      await c.a.to({ turn: c.up - 22 * c.f, sy: 1.04, arms: 0.3, tip: -14 }, 0.3, 'back'); await c.a.wait(c.sec * 0.25)
      await c.a.to({ turn: c.up, sy: 1, arms: 0, tip: 0 }, 0.3, 'back')
    },
    face: async c => {
      // Twirled up at the ends, very pleased with himself.
      c.guest.flash('cheeky', c.sec); c.g.sfx('slideUp', { vol: 0.6 })
      void c.a.to({ turn: c.up - 9 * c.f, pat: 0.9, arms: 0.1 }, 0.2)
      await beats(c, 6, c.sec * 0.8, () => {})
      await c.a.to({ turn: c.up, pat: 0, arms: 0 }, 0.2)
    },
    popo: async c => {
      // A tail! He runs round and round after it.
      c.guest.flash('joy', c.sec + 0.3)
      await bend(c, 58, 0.22)
      await beats(c, 4, c.sec * 0.3, () => c.g.sfx('swish', { pitch: 1.3, vol: 0.5 }))
      c.g.sfx('whoosh'); c.guest.anim.plant = 0
      void c.a.loop(c.sec * 0.6, t => { c.guest.anim.beat = t * 9; c.guest.anim.up = Math.abs(Math.sin(t * 9)) * 26 })
      await c.a.to({ turn: c.up - 720 * c.f }, c.sec * 0.6, 'inOut')
      c.guest.anim.turn = c.up; c.guest.anim.up = 0; c.guest.anim.beat = 0
      c.guest.flash('sleepy', 0.4)
      await c.a.loop(0.35, t => { c.guest.anim.turn = c.up + Math.sin(t * 18) * 9 * (1 - t / 0.35) })
    },
    feet: async c => {
      // Ice skates.
      c.guest.flash('happy', c.sec)
      const w = c.slide * 0.8
      for (const [x, s] of [[1, 1], [-0.4, -1], [0, 0]] as const) {
        c.g.sfx('swish', { pitch: 1.2, vol: 0.7 })
        void c.a.to({ turn: c.up + 15 * s * (w * c.f < 0 ? -1 : 1), arms: s ? 0.7 : 0, beat: c.guest.anim.beat + 1 }, c.sec * 0.3, 'inOut')
        await c.a.to({ dx: x * w * c.f }, c.sec * 0.32, 'inOut')
      }
      c.guest.anim.beat = 0
      await c.a.to({ turn: c.up }, 0.1)
    },
  },
  // ---------------------------------------------------------------- the glasses blink
  glasses: {
    head: async c => {
      c.guest.flash('wow', c.sec, { look: [0, -1] }); c.g.sfx('hmm', { pitch: 1.5 })
      void c.a.to({ turn: c.up - 15 * c.f, lift: 12 }, 0.2, 'back')
      await blink(c, c.sec)
      await c.a.to({ turn: c.up, lift: 0, open: 0 }, 0.18)
    },
    face: async c => {
      c.guest.flash('wow', c.sec); c.g.sfx('boing', { pitch: 1.3 })
      for (let i = 0; i < 2; i++) { await c.a.to({ big: 1.5, sy: 1.05, dx: 8 * c.f }, 0.22, 'back'); await c.a.wait(c.sec * 0.14); await c.a.to({ big: 1, sy: 0.97, dx: 0 }, 0.13); c.g.sfx('tap', { pitch: 1.2 }) }
      await c.a.to({ sy: 1 }, 0.14)
    },
    popo: async c => {
      // Backwards, looking where he is going.
      c.guest.flash('smile', c.sec + 0.3)
      await bend(c, 52, 0.2)
      void blink(c, c.sec * 0.85)
      const n = 5, each = (c.sec * 0.7) / n
      for (let i = 1; i <= n; i++) {
        c.g.note('wood', 55 + i, { vol: 0.5 })
        void c.a.to({ up: 15 }, each * 0.45).then(() => c.a.to({ up: 0 }, each * 0.45, 'in'))
        await c.a.to({ dx: (-c.f * Math.abs(c.slide) * 0.7 * i) / n, turn: c.up + (52 + (i % 2 ? 9 : -6)) * c.f }, each, 'inOut')
      }
      c.guest.flash('wow', 0.4); await c.a.wait(c.sec * 0.15)
      await c.a.to({ dx: 0, open: 0, turn: c.up }, 0.28, 'inOut')
    },
    feet: async c => {
      // On his back, so that the toes can see something too.
      await c.a.to({ sy: 0.88 }, 0.1)
      c.g.sfx('boing', { pitch: 0.9 }); c.guest.flash('happy', c.sec)
      await c.a.to({ turn: c.up - 82 * c.f, sy: 1 }, 0.25, 'back')
      void c.a.to({ lift: 10 }, 0.15)
      await blink(c, c.sec * 0.8)
      await c.a.to({ turn: c.up, lift: 0, open: 0 }, 0.25, 'back'); c.g.sfx('lap')
    },
  },
}
/** The eyes in the biscuit panes open, look left and right and blink. */
async function blink(c: Cue, sec: number): Promise<void> {
  await c.a.to({ open: 1 }, 0.12, 'back'); c.g.sfx('pop', { pitch: 1.3, vol: 0.6 })
  void c.a.to({ beat: 2 }, sec - 0.12, 'inOut')
  await c.a.wait(sec * 0.4); await c.a.to({ open: 0 }, 0.06); await c.a.to({ open: 1 }, 0.08)
  await c.a.wait(Math.max(0.05, sec * 0.6 - 0.3)); c.guest.anim.beat = 0
}

/** Shortest turn that puts him on his feet; a headstand falls towards the middle of the counter. */
function upright(angle: number, towards: number): number {
  const r = wrap(angle)
  return Math.abs(Math.abs(r) - 180) < 1 ? 180 * (towards >= 0 ? 1 : -1) : -r
}
/** He stands up, shows what the thing on `part` can do, and flops back into his pose. */
export async function perform(a: Act, o: { part: Part; id: ThingId; sec: number; slide: number; towards: number }): Promise<void> {
  const { g, guest } = a, up = upright(guest.angle, o.towards), f = guest.pose.dir
  guest.focus = o.part
  if (guest.syrup) guest.syrup.holds = true
  if (up) {
    g.sfx('whoosh', { pitch: 1.3, vol: 0.5 })
    void a.to({ up: 34 }, 0.13).then(() => a.to({ up: 0 }, 0.13, 'in'))
    await a.to({ turn: up }, 0.26, 'inOut')
  }
  await GAGS[o.id][o.part]({ a, g, guest, f, up, sec: o.sec, slide: o.slide })
  await a.to({ turn: up, plant: 0, lift: 0, spin: 0, tip: 0, open: 0, big: 1, arms: 0, pat: 0, hold: 0, push: 0, dx: 0, up: 0, sx: 1, sy: 1 }, 0.16)
  if (up) {
    void a.to({ up: 26 }, 0.11).then(() => a.to({ up: 0 }, 0.13, 'in'))
    await a.to({ turn: 0 }, 0.24, 'in'); g.sfx('lap', { vol: 0.8 })
    guest.anim.sy = 0.86; guest.anim.sx = 1.1; await a.to({ sy: 1, sx: 1 }, 0.22, 'back')
  }
}
/** What he says while he shows something off: most of it is about his popo. */
export function gagLine(who: PastryId, id: ThingId, part: Part): string | null {
  const { gag } = linesOf(who)
  return part === 'popo' ? gag[id] : part === 'head' && id === 'shoes' && 'shoesOnHead' in gag ? gag.shoesOnHead : null
}
