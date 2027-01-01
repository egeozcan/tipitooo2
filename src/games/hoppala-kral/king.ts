import type { Game, Mood, Pt, Sprite } from '../../kit'
import { arm, coil, crown, head, JOINT, kingFace, leg, robe, sock } from './king-art'
import { clamp, Gaze, Spring, steps } from './motion'

/** Turns of arms, legs and feet in degrees; `reach` stretches the arms, `up` lifts him off his bottom. */
interface Pose { al: number; ar: number; reach: number; ll: number; lr: number; fl: number; fr: number; tilt: number; up: number; squat: number; front?: boolean; mood: Mood }
type Limbs = Omit<Pose, 'front' | 'mood'>
const SIT: Pose = { al: -30, ar: 30, reach: 1, ll: 70, lr: -70, fl: -90, fr: 90, tilt: 0, up: 0, squat: 0, mood: 'smile' }
const pose = (p: Partial<Pose>): Pose => ({ ...SIT, ...p })
export const POSES = {
  sit: SIT,
  hungry: pose({ al: -46, ar: 46, tilt: -5, mood: 'sad' }),
  /** Both hands on the crown, head drawn in: low board. */
  duck: pose({ al: 184, ar: -184, reach: 1.42, squat: 0.13, mood: 'sad', front: true }),
  /** One hand is enough for the high one. */
  duckOne: pose({ ar: -184, reach: 1.42, squat: 0.06, tilt: -4, mood: 'smile', front: true }),
  /** One foot towards the step. */
  stretch: pose({ al: 60, ar: -75, ll: 78, lr: -104, fr: 66, tilt: -12, mood: 'cheeky' }),
  giveUp: pose({ al: 24, ar: -24, tilt: 9, squat: 0.08, mood: 'sad' }),
  /** Nothing on his head, and there it is. */
  point: pose({ al: 184, ar: -96, reach: 1.3, tilt: 6, mood: 'wow', front: true }),
  pointBack: pose({ al: 96, ar: -12, reach: 1.25, tilt: -5, mood: 'cheeky' }),
  ride: pose({ al: 146, ar: -146, ll: 112, lr: -112, tilt: -4, mood: 'joy' }),
  rideWild: pose({ al: 168, ar: -118, reach: 1.1, ll: 128, lr: -96, tilt: 7, mood: 'joy' }),
  tickled: pose({ al: -52, ar: 52, ll: 100, lr: -100, squat: 0.05, mood: 'joy' }),
  proud: pose({ al: -46, ar: -128, reach: 1.1, tilt: -7, mood: 'happy' }),
  glad: pose({ al: 138, ar: -138, ll: 92, lr: -92, mood: 'joy' }),
  run: pose({ al: 62, ar: -62, ll: 0, lr: 0, fl: 90, fr: 90, up: 30, tilt: -6, mood: 'happy' }),
  runRight: pose({ al: 62, ar: -62, ll: 0, lr: 0, fl: -90, fr: -90, up: 30, tilt: 6, mood: 'happy' }),
  // In the picture frame.
  noble: pose({ al: -62, ar: 20, tilt: -11, ll: 84, lr: -84, mood: 'smile' }),
  beauty: pose({ al: 176, ar: -52, reach: 1.15, tilt: 13, mood: 'cheeky', front: true }),
  squashed: pose({ al: 112, ar: -112, ll: 96, lr: -96, squat: 0.16, mood: 'wow' }),
  hang: pose({ al: 180, ar: -180, reach: 1.35, ll: 26, lr: -26, fl: -20, fr: 20, mood: 'joy' }),
  /** At the table: so near and yet so far. */
  reachOut: pose({ al: -34, ar: -92, reach: 1.5, tilt: 8, mood: 'sad' }),
  float: pose({ al: 74, ar: -74, ll: 52, lr: -52, fl: -50, fr: 50, mood: 'wow' }),
  /** Rolled up in the tablecloth. */
  wrapped: pose({ al: -60, ar: 60, mood: 'wow' }),
} satisfies Record<string, Pose>
export type PoseName = keyof typeof POSES

/** Kral Pofuduk, too lazy to walk. Crown and all follow him a little late. */
export class King {
  readonly root: Sprite
  /** Everything of him, for things that he wears. Same origin as the art. */
  readonly body: Sprite
  readonly head: Sprite
  name: PoseName = 'sit'
  /** Point on the stage that he watches, or null for straight ahead. */
  watch: () => Pt | null = () => null
  talking = () => false
  private p: Limbs = { ...SIT }
  private arms: [Sprite, Sprite]
  private legs: [Sprite, Sprite]
  private feet: [Sprite, Sprite]
  private face: Sprite
  private gaze: Gaze
  private crown: Sprite
  private coil: Sprite
  private crownUp = new Spring(0, 240, 9)
  private crownTip = new Spring(0, 170, 8)
  private tilt = new Spring(0, 190, 15)
  private worn: Sprite[] = []
  private brim: Sprite
  private last = { x: 0, y: 0, vx: 0, vy: 0 }
  private mood: Mood = 'smile'
  private moodUntil = 0
  private running = 0
  private hasCrown = true
  private wiggle = 0
  /** Lean in degrees that the carpet gives him. */
  lean = 0

  constructor(private g: Game, k: number) {
    this.root = g.add('', { scale: k, inert: true })
    this.body = g.add('', { parent: this.root })
    const add = (art: string, x: number, y: number, parent: Sprite = this.body) => g.add(art, { parent, x, y })
    add(robe(), 0, 0)
    const limb = (side: 1 | -1) => { const l = add(leg(), side * JOINT.leg[0], JOINT.leg[1]); return [l, add(sock(side), 0, 24, l)] as const }
    const [l, r] = [limb(-1), limb(1)]
    this.legs = [l[0], r[0]]; this.feet = [l[1], r[1]]
    this.arms = [add(arm(-1), -JOINT.arm[0], JOINT.arm[1]), add(arm(1), JOINT.arm[0], JOINT.arm[1])]
    this.head = add('', 0, JOINT.head[1])
    add(head(), 0, 0, this.head)
    this.face = add(kingFace('smile'), 0, 0, this.head)
    this.gaze = new Gaze(this.face, 5)
    this.coil = add(coil(), 0, -42, this.head)
    this.crown = add(crown(), 0, -52, this.head); this.crown.scale = 0.92
    this.brim = add('', 0, -42 - 110, this.head)
    g.tick((dt, now) => this.live(dt, now))
  }

  get crowned(): boolean { return this.hasCrown }
  set crowned(on: boolean) { this.hasCrown = on; this.coil.visible = this.crown.visible = on; this.crownUp.x = on ? -46 : 0 }
  /** Dresses him: something on his head, something round his middle with a part in front and one behind, or nothing. */
  wear(art: { head?: string; front?: string; back?: string } | null): void {
    for (const s of this.worn) s.remove()
    this.worn = []
    if (!art) return
    const { g, body, head } = this
    if (art.back) { const s = g.add(art.back, { parent: body }); s.toBack(); this.worn.push(s) }
    if (art.front) { const s = g.add(art.front, { parent: body }); head.el.parentNode!.insertBefore(s.el, head.el); this.worn.push(s) }
    if (art.head) this.worn.push(g.add(art.head, { parent: head, y: -42 }))
  }
  /** What he wears gets a knock. */
  rattle(): void { for (const s of this.worn) void s.squash(0.16) }
  /** Top of a teapot on his head. */
  get tip(): Pt { return this.brim.center() }
  /** Where the middle of the crown is on the stage. */
  get crownAt(): Pt { return this.crown.center() }

  pose(name: PoseName, d = 0.28): void {
    const { front, mood, ...goal }: Pose = POSES[name]
    this.name = name
    this.running = name === 'run' || name === 'runRight' ? this.running || 0.01 : 0
    void this.g.tween(this.p, goal, { d, ease: 'back' })
    for (const a of this.arms) front ? a.toFront() : a.el.parentNode!.insertBefore(a.el, this.head.el)
    this.setMood(mood)
  }
  /** The face for a while; then the one of his pose comes back. */
  express(mood: Mood, sec = 0.9): void { this.setMood(mood); this.moodUntil = this.g.clock.now + sec }
  /** Back to the face of his pose. */
  relax(): void { if (this.moodUntil) this.moodUntil = this.g.clock.now }
  private setMood(m: Mood): void {
    this.moodUntil = 0
    if (m === this.mood) return
    this.mood = m; this.face.draw(kingFace(m)); this.gaze.find()
  }
  /** A bump from below or above; the crown takes it badly. */
  jolt(v: number): void { this.crownUp.v -= v; this.crownTip.v += v * 0.6 }
  tickle(): void { this.wiggle = 0.7; this.express('joy', 0.8); this.jolt(160) }
  /** He was moved somewhere else without a movement. */
  settle(): void { this.last = { x: this.root.x, y: this.root.y, vx: 0, vy: 0 } }

  private live(dt: number, now: number): void {
    const { p, body, root } = this
    if (this.moodUntil && now > this.moodUntil) this.setMood(POSES[this.name].mood)
    this.wiggle = Math.max(0, this.wiggle - dt)
    const wig = Math.sin(now * 38) * this.wiggle
    if (this.running) this.running += dt
    const run = this.running ? Math.sin(this.running * 30) * 44 : 0, breath = Math.sin(now * 2.6)
    this.legs[0].rot = p.ll + run + wig * 26; this.legs[1].rot = p.lr - run - wig * 26
    this.feet[0].rot = p.fl; this.feet[1].rot = p.fr
    this.arms[0].rot = p.al + wig * 10 - (this.running ? run * 0.5 : breath * 1.5); this.arms[1].rot = p.ar + wig * 10 - (this.running ? run * 0.5 : -breath * 1.5)
    this.arms[0].sy = this.arms[1].sy = p.reach
    // The head stays a little more upright than he does; upside down in a picture it goes along with him.
    this.head.rot = this.tilt.to(p.tilt + clamp(this.lean, -20, 20) * -0.35 + wig * 8, dt) + breath * 0.8
    this.head.y = JOINT.head[1] + p.squat * 46 + breath * 1.2
    body.y = -p.up + (this.running ? -Math.abs(Math.sin(this.running * 30)) * 7 : 0)
    body.sy = 1 - p.squat + breath * 0.012; body.sx = 1 + p.squat * 0.6 - breath * 0.008
    root.rot = this.lean
    const at = this.watch()
    if (at) { const d = { x: at.x - root.x, y: at.y - (root.y - 110 * root.scale) }, l = Math.max(60, Math.hypot(d.x, d.y)); this.gaze.look((d.x / l) * 1.1, d.y / l, dt) } else this.gaze.look(0, 0, dt)
    this.followCrown(dt)
    const mouth = this.face.$('.mouth')
    if (mouth) { const open = this.talking() ? 0.75 + Math.abs(Math.sin(now * 11)) * 0.55 : 1; mouth.setAttribute('transform', open === 1 ? '' : `translate(0 ${(12 * (1 - open)).toFixed(1)}) scale(1 ${open.toFixed(2)})`) }
  }
  private followCrown(dt: number): void {
    const { root, last } = this, t = Math.max(0.004, dt), vx = clamp((root.x - last.x) / t, -900, 900), vy = clamp((root.y - last.y) / t, -900, 900)
    // What happens to his bottom reaches the crown upside down.
    this.crownUp.v -= clamp(vy - last.vy, -260, 260) * 0.75; this.crownTip.v -= clamp(vx - last.vx, -300, 300) * 0.28
    this.last = { x: root.x, y: root.y, vx, vy }
    steps(dt, h => { this.crownUp.to(0, h); this.crownTip.to(0, h) })
    if (this.crownUp.x > 5) { this.crownUp.x = 5; this.crownUp.v *= -0.4 }
    const up = clamp(-this.crownUp.x, -5, 74), tip = clamp(this.crownTip.x, -24, 24)
    this.crown.y = -52 - up; this.crown.x = Math.sin((tip * Math.PI) / 180) * (up + 14); this.crown.rot = tip
    this.coil.sy = clamp((12 + up) / 12, 0.5, 7); this.coil.rot = tip * 0.4
  }
}
