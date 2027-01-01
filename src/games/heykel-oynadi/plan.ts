import type { Game } from '../../kit'
import { CAST, STATUES, type Who } from './cast'
import type { Snapshot } from './figure'
import { IMPOSTORS, type Item } from './items'
import type { Notch, Part, Pose } from './rig'

export interface StatuePlan { home: Snapshot; after: Snapshot; changed: Part[] }
export interface RoundPlan {
  kind: 'limb' | 'invent' | 'object' | 'trade' | 'poses'
  statues: StatuePlan[]
  /** Limbs that can be bent. All others shine gold. */
  free: Part[]
  /** Things on the floor once the light is back. */
  loose: Item[]
  /** Dusty outlines from the start. */
  marks: boolean
  puffs: boolean
}
export interface Saved { sessions: number; step: number; secrets: string[]; pose: Snapshot | null }
export const NEW: Saved = { sessions: 0, step: 0, secrets: [], pose: null }

const NOTCHES: readonly Notch[] = [0, 1, 2]
const pose = (armL: Notch, armR: Notch, leg: Notch, head: Notch): Pose => ({ armL, armR, leg, head })
export const dressed = (who: Who, p: Pose): Snapshot => ({ who, pose: p, item: CAST[who].item, faceItem: CAST[who].faceItem })

/** Decides who comes, how they stand, and what goes wrong in the dark. */
export class Planner {
  /** How hard today's next round is, 0…4. Falls again after a round that was not remembered. */
  step: number
  private remembered = 0
  private helped = false
  private order: Who[]
  private pair: [Who, Who]
  private first: boolean

  constructor(private g: Game, readonly saved: Saved) {
    this.step = saved.step
    this.first = saved.sessions === 0
    this.order = this.first ? ['pasa', 'hanim', 'pasa'] : g.rnd.shuffle(STATUES)
    this.pair = this.first ? ['pasa', 'bebek'] : [this.order[2], this.order[3]]
    if (!this.first) this.order = [this.order[0], this.order[1], g.rnd.pick(this.pair)]
  }
  /** Round 2 starts with a statue without a pose. */
  who(round: number): Who { return this.order[round] }

  round(n: number): RoundPlan {
    const { g, step, first } = this, { rnd } = g
    const base = { loose: [], marks: false, puffs: step < 2 }
    if (n === 0) {
      const who = this.who(0), home = dressed(who, first ? pose(0, 2, 1, 1) : this.anyPose())
      const changed: Part[] = step < 2 ? ['armL'] : [this.one(home.pose)]
      return { ...base, kind: 'limb', statues: [this.change(home, changed)], free: ['armL', 'armR', 'leg', 'head'], marks: step < 2 }
    }
    if (n === 1) {
      const home = dressed(this.who(1), pose(1, 1, 1, 1))
      return { ...base, kind: 'invent', statues: [{ home, after: home, changed: [] }], free: ['armL', 'armR', 'leg', 'head'] }
    }
    if (n === 2) {
      const home = dressed(this.who(2), first ? pose(1, 2, 1, 1) : this.anyPose()), plan = this.change(home, [first ? 'leg' : rnd.pick(['leg', 'armL'] as const)])
      const others = rnd.shuffle(IMPOSTORS), wrong: Item = first ? 'leek' : others[0], decoy = others.find(i => i !== wrong)!
      plan.after = { ...plan.after, item: wrong }
      return { ...base, kind: 'object', statues: [plan], free: ['armL', 'leg', 'head'], loose: rnd.shuffle(step >= 2 ? [home.item!, decoy] : [home.item!]) }
    }
    const [a, b] = this.pair, session = this.saved.sessions + 1
    if (step >= 4 || (session >= 5 && (session - 5) % 3 === 0)) return { ...base, ...this.swappedPoses(a, b) }
    // Both raise their right arm; the free arm is on the hip or out, so that it is never like the other.
    const homes = [a, b].map((who, i) => dressed(who, first ? pose(i ? 1 : 0, 2, i ? 1 : 0, 1) : pose(rnd.pick([0, 1]), 2, rnd.pick(NOTCHES), 1)))
    const who = rnd.int(0, 1), plans = homes.map((h, i) => this.change(h, step >= 2 || i === who ? ['armL'] : []))
    const faces = first || (this.pair.every(w => CAST[w].faceItem) && rnd.chance(0.6)), key = faces ? 'faceItem' : 'item'
    const things = plans.map(p => p.home[key])
    plans.forEach((p, i) => { p.after = { ...p.after, [key]: things[1 - i] } })
    return { ...base, kind: 'trade', statues: plans, free: ['armL'] }
  }

  /** They wear each other's pose. Bending one destroys the clue for the other. */
  private swappedPoses(a: Who, b: Who): Pick<RoundPlan, 'kind' | 'statues' | 'free'> {
    const { rnd } = this.g, legs = rnd.sample(NOTCHES, 2), arms = rnd.shuffle<Notch>([0, 1]), whole = this.step >= 4
    const homes = [a, b].map((who, i) => dressed(who, pose(arms[i], 2, legs[i], 1)))
    const statues = homes.map((home, i): StatuePlan => {
      const other = homes[1 - i].pose
      return { home, after: { ...home, pose: { ...home.pose, armL: other.armL, leg: whole ? other.leg : home.pose.leg } }, changed: whole ? ['armL', 'leg'] : ['armL'] }
    })
    return { kind: 'poses', statues, free: whole ? ['armL', 'leg'] : ['armL'] }
  }

  /** What moves on the child's own pose. */
  disturb(home: Snapshot): StatuePlan {
    const { rnd } = this.g, { step } = this, arm = rnd.pick(['armL', 'armR'] as const), headToo = home.pose.head === 1 || step >= 3
    const parts: Part[] = step >= 3 && rnd.chance(0.5) ? ['armL', 'armR'] : [arm]
    if (step >= 2 && parts.length < 2 && headToo) parts.push('leg', 'head')
    else parts.push(headToo && rnd.chance(0.5) ? 'head' : 'leg')
    return this.change(home, parts)
  }

  private change(home: Snapshot, parts: Part[]): StatuePlan {
    const { rnd } = this.g, p = { ...home.pose }
    if (parts.includes('armL') && parts.includes('armR')) {
      const pairs = NOTCHES.flatMap(l => NOTCHES.map(r => [l, r] as const)).filter(([l, r]) => l !== r && l !== p.armL && r !== p.armR)
      ;[p.armL, p.armR] = rnd.pick(pairs)
    } else for (const arm of ['armL', 'armR'] as const) {
      if (!parts.includes(arm)) continue
      const other = arm === 'armL' ? p.armR : p.armL
      p[arm] = rnd.pick(NOTCHES.filter(n => n !== home.pose[arm] && n !== other))
    }
    for (const part of ['leg', 'head'] as const) if (parts.includes(part)) p[part] = rnd.pick(NOTCHES.filter(n => n !== home.pose[part]))
    // The very first change is the plainest one: the arm on the hip sticks straight out.
    return { home, after: { ...home, pose: p }, changed: [...parts] }
  }
  private one(p: Pose): Part { return this.g.rnd.pick((['armL', 'armR', 'leg', 'head'] as const).filter(x => x !== 'head' || p.head === 1 || this.step >= 3)) }
  /** Arms never alike, legs and head mostly calm. */
  private anyPose(): Pose {
    const { rnd } = this.g, [l, r] = rnd.sample(NOTCHES, 2)
    return pose(l, r, rnd.pick([0, 1, 1, 2] as const), rnd.pick([0, 1, 1, 2] as const))
  }

  /** After each round. Two remembered rounds among the last three lift the step for the next session, unless one needed the dusty outlines: luck is no memory. */
  judge(round: number, remembered: boolean, helped: boolean): void {
    this.helped ||= helped
    if (!remembered) this.step = Math.max(0, this.step - 1)
    else if (round > 0) this.remembered++
  }
  get nextStep(): number { return Math.min(4, this.saved.step + (this.remembered >= 2 && !this.helped ? 1 : 0)) }
}
