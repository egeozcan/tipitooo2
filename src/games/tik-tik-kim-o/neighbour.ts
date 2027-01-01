import type { Game, Sprite } from '../../kit'
import { ownSound } from './band'
import { chick, chickPoses, finger, kamilFoam, ROLES, type Who } from './cast'
import { visage, type Look } from './palette'
import { Puppet, type Pose } from './puppet'

/** Whoever can stand in a room and jump about to a rhythm. */
export interface Dancer {
  readonly at: Sprite; readonly body: Sprite
  mood: (look: Look, gaze?: [number, number]) => void
  beat: (amp?: number) => void
  flourish: () => void
  bounce: (strength?: number) => void
  rest: () => void
  jump: (height: number) => void
  squash: (amount: number) => void
  /** The noise that is all their own. */
  sound: (o?: { vol?: number; delay?: number }) => void
  /** How tall they are, in units of their own. */
  readonly tall: number
}

/** One neighbour: stands where `at` is, and jumps from pose to pose on every knock. */
export class Neighbour implements Dancer {
  /** Place and size on the floor. */
  readonly at: Sprite
  /** Moves relative to that place: entrances, slides. */
  readonly body: Sprite
  readonly tall = 400
  private puppet: Puppet
  private side = false
  private look: Look = 'happy'
  /** -1: turned round, so that brushes, spoons and deep bows go to the left. */
  private facing: 1 | -1 = 1

  constructor(private g: Game, readonly who: Who, parent: Sprite | Element) {
    this.at = g.add('', { parent })
    this.body = g.add('', { parent: this.at })
    this.puppet = new Puppet(g, this.body, ROLES[who].spec)
    this.puppet.sprite.idle('breathe', 0.7)
    this.mood('happy')
    this.puppet.draw('foam', kamilFoam())
  }
  /** The twins never laugh. Almost never. */
  mood(look: Look, gaze: [number, number] = [0, 0], really = false): void {
    this.look = look
    const serious = this.who === 'ikizler' && !really && look !== 'tut' && look !== 'puffed' && look !== 'wow'
    this.puppet.draw('face', visage(serious ? 'blank' : look, ROLES[this.who].faceSize, [gaze[0] * this.facing, gaze[1]]))
  }
  /** Look somewhere without changing the expression. */
  gaze(x: number, y: number): void { this.mood(this.look, [x, y]) }
  /** Turns round like a sheet of paper, `t` from 0 to 1. */
  turn(t: number): void { this.puppet.sprite.sx = 1 - 2 * t; this.facing = t > 0.5 ? -1 : 1 }
  /** Shows something above the door. */
  point(): void {
    const { point, finger: bare, skin } = ROLES[this.who]
    if (bare) this.puppet.draw('finger', finger(skin))
    this.puppet.pose(point)
  }
  /** A knock: the other pose, snap. `amp` over 1 exaggerates. */
  beat(amp = 1): void {
    this.side = !this.side
    this.puppet.pose(ROLES[this.who][this.side ? 'a' : 'b'], amp)
    this.puppet.squash(0.05 * amp)
  }
  /** The end of a bar. */
  flourish(): void {
    const { flourish, spark } = ROLES[this.who]
    this.puppet.pose(flourish)
    this.puppet.jump(26)
    const p = this.at.center(), k = this.at.scale
    this.g.burst(p.x, p.y - 260 * k, { n: 9, shape: spark.shape, colors: spark.colors, power: 420, size: 22, life: 1, gravity: spark.shape === 'bubble' ? -120 : 700 })
  }
  /** A small dip on the accents, so that nobody stands still between knocks. */
  bounce(strength = 1): void {
    for (const j of ['body', 'bodyL', 'bodyR']) this.puppet.kick(j, { y: 430 * strength, sy: -2.2 * strength })
    this.puppet.kick('head', { y: 160 * strength })
    for (const j of ['handL', 'handR', 'bar', 'case']) this.puppet.kick(j, { y: 260 * strength })
  }
  /** The Turkish "no": the chin goes up. */
  chin(): void { this.puppet.kick('head', { y: -260, r: -120 }); for (const j of ['browL', 'browR']) this.puppet.kick(j, { y: -700 }) }
  rest(): void { this.puppet.pose({}) }
  pose(p: Pose): void { this.puppet.pose(p) }
  jump(height: number): void { this.puppet.jump(height) }
  squash(amount: number): void { this.puppet.squash(amount) }
  sound(o?: { vol?: number; delay?: number }): void { ownSound(this.g, this.who, o) }
  remove(): void { this.puppet.remove(); this.at.remove() }
}

/** What came out of the egg. It has something of `who`. */
export class Chick implements Dancer {
  readonly at: Sprite
  readonly body: Sprite
  readonly tall
  private puppet: Puppet
  private side = false
  private poses
  constructor(private g: Game, who: Who, parent: Sprite) {
    this.at = g.add('', { parent })
    this.body = g.add('', { parent: this.at })
    this.poses = chickPoses(who)
    this.tall = who === 'orhan' ? 210 : 130
    this.puppet = new Puppet(g, this.body, chick(who))
    this.puppet.sprite.idle('breathe', 1.2, 1.4)
    this.mood('happy')
  }
  mood(look: Look, gaze: [number, number] = [0, 0]): void { this.puppet.draw('face', visage(look, 0.8, gaze)) }
  beat(amp = 1): void { this.side = !this.side; this.puppet.pose(this.poses[this.side ? 'a' : 'b'], amp) }
  flourish(): void { this.puppet.pose(this.poses.flourish); this.puppet.jump(46) }
  bounce(strength = 1): void { this.puppet.kick('body', { y: 300 * strength }) }
  rest(): void { this.puppet.pose({}) }
  jump(height: number): void { this.puppet.jump(height) }
  squash(amount: number): void { this.puppet.squash(amount) }
  sound(): void { this.g.sfx('civciv', { pitch: this.g.rnd.float(0.95, 1.15) }) }
}
