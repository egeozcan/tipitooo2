import { C, type Game, type Move, type Pt, type Sprite } from '../../kit'
import { bandStep, bumpSound, doorSound, Groove, HUM } from './band'
import { BumpRow } from './bumps'
import type { Who } from './cast'
import type { Floor, House } from './house'
import type { Memory } from './landing'
import { partyPlan, type PartyPlan, type Spot } from './layout'
import { L } from './lines'
import { Chick, Neighbour, type Dancer } from './neighbour'
import { knockPad, type Pad } from './pad'
import { P } from './palette'
import { Basket, Doorstep, plate } from './props'
import { echo, FLURRY, LONELY, nearMiss, read, same, seconds, steps, timing, type Rhythm } from './rhythm'
import { doorOutline, egg as eggArt, handle as handleArt, insideDoor, lantern as lanternArt, mat as matArt, room, rug, shell, stairwell } from './scenery'

const DONE = 1.0
/** While the gold bumps ask to be knocked, a careful child may take longer between two of them. */
const DONE_TEACHING = 1.9
/** While the child judges a guest. The gold bumps are out, so it may just be starting to show how it goes; the same for right and wrong guests, or the handle would tell. */
const DONE_JUDGING = 1.5
const MASH = 6
/** With every so many new secrets the child hears again how to keep one. */
const REMIND = 3
/** Without a tap for so long, the house gives in to all the stomping. */
const ENOUGH = 8
/** So long the first guests need to the door once the secret is settled. Meanwhile the child may still think of a better one. */
const STAIRS = 1
/** So high reach the hats of the guests in the room: a face answers, and not the wall behind it. */
const TALL = 240
/** The door opens so far when somebody only wants to show something. */
const PEEK = 0.5

interface Guest { dancer: Neighbour; spot: number; plate: ReturnType<typeof plate>; way: { t: number }; side: number }
interface Hint { at: number; fn: () => void }
/** One knock of the child being heard. */
interface Hearing { knocks: number[]; window: number; quiet: number; waited: number; hints: Hint[]; done: (waits: number[] | null) => void }

/** The flat at the top, from inside: the child invents the secret knock and decides who comes in. */
export class Party implements Floor {
  readonly root: Sprite
  private plan: PartyPlan
  private back: Sprite
  private rug: Sprite
  private inside: SVGElement
  private leaf: Sprite
  private swing: SVGElement
  private open = { k: 0 }
  private handle: Sprite
  private gold: BumpRow
  private guestRow: BumpRow
  private lantern: Sprite
  private sway = { r: 0, v: 0 }
  private basket: Basket
  /** Under the doormat. */
  private below: Sprite
  private mat: Sprite
  private crowdLayer: Sprite
  private stage: Sprite
  private pad: Pad
  private plates: Sprite
  private loose: Sprite
  private offTick: () => void
  private offSurface: () => void
  private started = false

  /** Everybody dances or fools about: knocks are drum beats. */
  private dancing = false
  /** One dances alone while the others stare: drumming moves nobody else. */
  private alone: Neighbour | null = null
  /** What the guest at the door has knocked, while the child makes up its mind about it. */
  private asked: Rhythm | null = null
  private hearing: Hearing | null = null
  private secretRaw: number[] | null = null
  private secret: Rhythm = { gaps: ['S'], beat: 0.3 }
  private guests: Guest[] = []
  private chicks: Chick[] = []
  /** What the child had better do now, for Tipi's hint and the test robot. */
  private wanted: 'invent' | 'keep' | 'open' | 'teach' | 'egg' | 'drum' | null = null
  private drumTaps = 0
  private sinceTap = 0
  private eggPlate: ReturnType<typeof plate> | null = null
  /** The egg in the middle of the room, and then the halves of its shell, flying to the left (-1) and right (1). */
  private hatching: Sprite | null = null
  private shells: { half: Sprite; side: number }[] = []
  /** Inside the doorway, at the foot of the handle's side: whoever looks in stands here. */
  private sill: Sprite
  private doorstep: Doorstep

  constructor(private g: Game, private house: House, private who: readonly Who[], private memory: Memory, private eggUnderMat: boolean, private chickOf: Who) {
    this.root = house.host()
    this.plan = partyPlan(g)
    const layer = (inert = true) => g.add('', { parent: this.root, inert })
    this.back = layer()
    this.rug = layer()
    this.doorstep = new Doorstep(g, layer())
    this.inside = g.add('<clipPath id="tik-tik-kim-o-way-top"><path/></clipPath><g class="in" clip-path="url(#tik-tik-kim-o-way-top)"></g>', { parent: this.root, inert: true }).$('.in')!
    this.sill = g.add('', { parent: this.inside, inert: true })
    this.leaf = g.add('<g class="swing"><g class="art"></g></g>', { parent: this.root, inert: true })
    this.swing = this.leaf.$('.swing')!
    // Both rows are equally wide, so that they come out at the same scale and can be compared.
    this.guestRow = new BumpRow(g, this.swing, { color: P.plum, width: 280 })
    this.handle = g.add(handleArt(), { parent: this.swing, inert: true })
    const things = layer()
    this.gold = new BumpRow(g, things, { color: P.gold, width: 280 })
    this.lantern = g.add('', { parent: things, inert: true })
    // Everybody stands in front of the doormat: a tall cap or a barbell reaches over it.
    this.below = layer()
    this.mat = layer()
    this.crowdLayer = layer()
    this.stage = layer()
    this.loose = layer()
    const padLayer = layer(false)
    this.plates = layer(false)
    this.pad = knockPad(g, padLayer, { knock: p => this.knock(p), rub: () => {}, stir: (p, landed) => house.stir(p, landed) })
    this.basket = new Basket(g, things, this.plates, () => {}, true)
    this.basket.egg.visible = !eggUnderMat
    this.offTick = g.tick(dt => this.tick(dt))
    const surface = g.surface({ down: p => { house.stir(p, true); this.touchRoom(p) }, move: p => house.stir(p) })
    surface.enabled = false
    this.offSurface = surface.off
    this.wake = () => { surface.enabled = true; this.pad.enable(); this.basket.enable() }
    this.layout()
  }
  /** Until the child arrives here nothing can be touched. */
  private wake: () => void

  layout(): void {
    const { g } = this, plan = (this.plan = partyPlan(g)), d = plan.door, cx = d.x + d.w / 2
    this.back.draw(room(plan, this.house.top, g.portrait) + stairwell(d))
    this.rug.draw(rug(g.portrait)); this.rug.at(plan.mat.x, plan.mat.y + (g.portrait ? 130 : 30))
    const way = this.root.$('#tik-tik-kim-o-way-top path')!
    way.setAttribute('d', doorOutline('wood', d.w, d.h)); way.setAttribute('transform', `translate(${cx} ${d.y + d.h / 2})`)
    this.sill.at(d.x + d.w, d.y + d.h)
    this.doorstep.place({ x: cx, y: plan.floor }, d.w)
    this.leaf.at(cx, plan.floor)
    this.leaf.$('.art')!.innerHTML = `<g transform="translate(0 ${-d.h / 2})">${insideDoor(d.w, d.h)}</g>`
    this.handle.at(plan.handle.x - cx, plan.handle.y - plan.floor)
    this.gold.root.at(plan.gold.x, plan.gold.y)
    this.guestRow.root.at(plan.guest.x - cx, plan.guest.y - plan.floor)
    this.lantern.draw(lanternArt(plan.lantern.drop)); this.lantern.at(plan.lantern.x, plan.lantern.y)
    this.basket.place(plan.basket)
    this.mat.draw(matArt(300)); this.mat.at(plan.mat.x, plan.mat.y)
    this.pad.place(plan.hit)
    this.guests.forEach(x => this.placeGuest(x))
    this.sortCrowd()
    this.placeEgg()
    this.placeHatching()
    this.hang()
  }
  remove(): void { this.offTick(); this.offSurface(); this.gold.remove(); this.guestRow.remove(); this.root.remove() }

  async play(): Promise<void> {
    const { g, memory } = this
    this.started = true
    this.wake()
    g.music(HUM)
    g.onHelp(() => this.help())
    void g.instruct(L.tipi.invent, { queue: true })
    await this.invent()
    await this.visit([this.who[0], this.who[1]], this.secret, true)
    const step = memory.lastStep, late = step > 4
    const near = (): Rhythm => ({ gaps: nearMiss(this.secret.gaps, g.rnd), beat: this.secret.beat })
    // One of the two is grossly wrong, the other one right or muddled. From step 4 the muddle is a near miss.
    const [grossA, grossB] = g.rnd.shuffle([LONELY, FLURRY])
    const wrong = late && g.rnd.chance(0.35) ? near() : grossA
    const other = g.rnd.chance(late ? 0.7 : 0.5) ? (step > 3 ? near() : grossB) : null
    const [a, b] = g.rnd.shuffle([wrong, other])
    await this.visit([this.who[2]], a ?? this.secret, !a)
    await this.visit([this.who[3]], b ?? this.secret, !b)
    await this.find()
    await this.celebrate()
  }

  // ------------------------------------------------------------------ hearing the child

  private knock(p: Pt): void {
    if (!this.started) return
    const { g, hearing: h } = this
    this.house.hideFist()
    if (this.dancing) { this.drum(p); return }
    // The chick comes out in front of the door.
    const who = h ? undefined : this.under(p)
    if (who) { this.react(who); return }
    if (!h) { doorSound(g, 'wood', { vol: 0.28 }); g.fx.ring(p.x, p.y, 40); this.doorstep.hop(); return }
    this.house.mark(p)
    doorSound(g, 'wood')
    void this.leaf.shake(g.rnd.chance(0.5) ? 6 : -6)
    const n = h.knocks.push(g.clock.now)
    h.waited = 0
    if (this.wanted === 'teach') { this.gold.pulse(false); if (n === 1) this.gold.restore(); this.gold.pop(n - 1); bumpSound(g, n - 1) }
    // As long as the secret itself: nobody is waiting for more.
    if (n > this.secret.gaps.length) h.window = DONE
    // One knock and the handle is about to go down; a second one means something else.
    if (n === 1) { void this.handle.to({ rot: 30 }, { d: h.window * 0.8, ease: 'inOut' }); g.sfx('creak', { pitch: 1.3, vol: 0.5 }) }
    if (n === 2) void this.handle.to({ rot: 0 }, { d: 0.2, ease: 'elastic' })
    if (n === MASH) this.heard(h)
  }
  /** Waits for one knock of the child: its waits (none at all for a single "yes"), or null after `quiet` seconds without any. */
  private hear(window: number, o: { quiet?: number; hints?: Hint[] } = {}): Promise<number[] | null> {
    this.calm()
    // The ghost hand always taps twice. That is fine for a new knock, but where one knock says yes it would say the opposite.
    this.house.ghost(!this.wanted || this.wanted === 'invent')
    return new Promise(done => { this.hearing = { knocks: [], window, quiet: o.quiet ?? Infinity, waited: 0, hints: o.hints ?? [], done } })
  }
  /** We have hints of our own: the kit's ghost hand starts counting afresh. */
  private calm(): void { this.house.hush(() => this.move()) }
  private heard(h: Hearing, waits: number[] | null = h.knocks.slice(1).map((t, i) => t - h.knocks[i])): void {
    if (this.hearing !== h) return
    this.hearing = null
    this.house.hideFist(); this.house.ghost(true)
    void this.handle.to({ rot: 0 }, { d: 0.25, ease: 'back' })
    h.done(waits)
  }
  private tick(dt: number): void {
    // The lantern hangs truly plumb and swings when the floor shakes.
    const s = this.sway
    s.v += (-s.r * 30 - s.v * 1.6) * dt; s.r += s.v * dt
    this.lantern.rot = s.r - this.house.leaning
    const h = this.hearing
    if (this.dancing) this.sinceTap += dt
    if (!h) return
    if (h.knocks.length) { if (this.g.clock.now - h.knocks[h.knocks.length - 1] >= h.window) this.heard(h); return }
    if (this.house.busy) return
    h.waited += dt
    if (h.hints.length && h.waited >= h.hints[0].at) { this.calm(); h.hints.shift()!.fn() }
    if (h.waited >= h.quiet) this.heard(h, null)
  }
  private showKnock(waits: readonly number[]): Promise<boolean> {
    return this.house.knock(() => this.plan.fist, waits, () => { doorSound(this.g, 'wood', { vol: 0.6 }); void this.leaf.shake(4) })
  }

  // ------------------------------------------------------------------ the secret

  private async invent(): Promise<void> {
    const { g } = this, tapTap = seconds('S'), pause = seconds('L')
    const lost: Hint[] = [
      { at: 5, fn: () => void this.showKnock([0.3]) },
      { at: 11, fn: () => void g.instruct(L.tipi.invent) },
      { at: 25, fn: () => { const h = this.hearing; void this.showKnock([tapTap, pause]).then(all => { if (all && h && !h.knocks.length) this.heard(h, [tapTap, pause]) }) } },
    ]
    let ideas = 0, lone = 0
    const like = async (waits: readonly number[]) => {
      this.secretRaw = waits.map(w => +w.toFixed(3))
      await this.echo(waits)
      if (ideas++ % REMIND === 0) void g.instruct(L.tipi.keep)
    }
    while (true) {
      const settled = this.secretRaw !== null
      this.wanted = settled ? 'keep' : 'invent'
      // Some children answer every echo with yet another knock: now and then they are told again how to keep one, and the fist shows it at once.
      const one = (at: number): Hint => ({ at, fn: () => void this.showKnock([]) }), again = ideas > 1 && ideas % REMIND === 1
      const waits = await this.hear(DONE, settled ? { quiet: 10, hints: again ? [one(0.2), one(4)] : [one(4)] } : { hints: [...lost] })
      if (waits?.length) { await like(waits); continue }
      if (!this.secretRaw) {
        // Whoever knocks very slowly is heard as one knock after the other. The second time they belong together, or this would never end.
        if (lone++) { await like([pause]); continue }
        await this.echo([]); await this.showKnock([0.3, 0.3])
        continue
      }
      this.wanted = null
      // One stray tap must not settle it: while the first guests are coming up the stairs, a new knock still counts.
      const thoughts = this.hear(DONE, { quiet: STAIRS })
      void this.gild(this.secretRaw); void this.doorstep.come(2, STAIRS - 0.15)
      const other = await thoughts
      if (!other?.length) break
      this.gold.clear(); this.doorstep.leave()
      await like(other)
    }
    g.save('secret', this.secretRaw)
  }
  /** The stairwell knocks it back. */
  private async echo(waits: readonly number[]): Promise<void> {
    const { g } = this, played = echo(waits)
    this.wanted = null
    this.guestRow.set(read(waits).gaps)
    await g.wait(0.12)
    for (let i = 0; i <= played.length; i++) { if (i) await g.wait(played[i - 1]); this.bulge(i) }
    await g.wait(0.15)
  }
  private bulge(i: number, pitch = 0.89): void {
    doorSound(this.g, 'wood', { vol: 0.8, pitch })
    this.guestRow.grow(i)
    void this.leaf.pop(1.025)
    void this.mat.hop(6, 0.18)
    this.doorstep.hop()
  }
  private async gild(waits: readonly number[]): Promise<void> {
    const { g } = this
    this.secret = read(waits)
    this.guestRow.clear()
    // From step 4 a guest may knock once too often: the gold row leaves room for that.
    this.gold.set(this.secret.gaps, false, undefined, this.memory.lastStep > 3 ? 1 : 0)
    for (let i = 0; i < this.gold.count; i++) { this.gold.grow(i); bumpSound(g, i + 3); await g.wait(0.07) }
    this.gold.twinkle()
  }

  // ------------------------------------------------------------------ guests

  private async visit(who: Who[], knock: Rhythm, right: boolean): Promise<void> {
    const { g, memory, gold } = this, pair = who.length > 1, childJudges = !pair && memory.lastStep > 2, fromMemory = memory.lastStep > 4
    this.guestRow.clear()
    if (!pair) {
      this.lookAtDoor()
      const first = !memory.said.has('judge')
      if (first) { memory.said.add('judge'); void g.instruct(L.tipi.judge) }
      await this.doorstep.come(1, first ? 0.7 : 0.45)
    }
    if (fromMemory) gold.sink()
    this.guestRow.set(knock.gaps, false, gold)
    const beats = timing(knock)
    for (let i = 0; i <= beats.length; i++) { if (i) await g.wait(beats[i - 1]); this.bulge(i) }
    if (pair) void g.instruct(L.tipi.arrived)

    // The door listens from the last knock on: some children answer right on the beat.
    let waits: number[] | null = null, told = false
    const verdict = () => { if (this.hearing?.knocks.length) return; told = true; this.verdict(right) }
    this.wanted = right ? 'open' : 'teach'
    if (fromMemory) g.after(0.3, () => { if (right || !this.hearing?.knocks.length) gold.restore() })
    if (childJudges) {
      for (const x of this.guests) x.dancer.mood('blank', [0, 1])
      this.asked = knock
      waits = await this.hear(DONE_JUDGING, { quiet: 4.3 })
      this.asked = null
    }
    if (!waits) {
      const answer = right
        ? this.hear(DONE, { quiet: pair ? 5.3 : 2.7, hints: [{ at: pair ? 2.8 : 1, fn: () => void this.showKnock([]) }] })
        : this.hear(DONE_TEACHING, { hints: [this.lesson()] })
      if (childJudges) verdict(); else g.after(0.3, verdict)
      waits = await answer
    }
    this.wanted = null
    gold.pulse(false)
    const child = waits ?? []
    if (right) await this.answerRight(who, child)
    else if (!child.length) await this.muddledIn(who[0], knock)
    else await this.learn(who[0], child, told)
    gold.restore()
  }
  private lookAtDoor(): void { for (const x of this.guests) { x.dancer.rest(); x.dancer.mood('smile', [x.spot % 2 ? -1 : 1, -0.6]) } }
  /** The room makes up its mind: a nod, or the clicked "cık" with raised eyebrows. */
  private verdict(right: boolean): void {
    const { g } = this
    if (right) {
      for (const x of this.guests) { x.dancer.mood('joy'); x.dancer.bounce(1.4) }
      g.sfx('ding'); return
    }
    for (const x of this.guests) { x.dancer.mood('tut'); x.dancer.chin() }
    g.sfx('tut'); g.after(0.24, () => g.sfx('tut'))
    this.gold.pulse(true)
    g.after(0.4, () => { if (this.wanted === 'teach') void g.instruct(L.tipi.teach) })
  }
  /** Nobody knocks: the fist does it. */
  private lesson(): Hint { return { at: 6, fn: () => void this.fistTeaches() } }
  /** The fist knocks the gold bumps one after the other. That may count as the answer, or just show the child how it goes. */
  private async fistTeaches(counts = true): Promise<void> {
    const h = this.hearing, waits = timing(this.secret), { gold } = this
    gold.pulse(false); gold.restore()
    const all = await this.house.knock(() => this.plan.fist, waits, i => { doorSound(this.g, 'wood', { vol: 0.6 }); gold.pop(i); bumpSound(this.g, i) })
    if (!all || !h || h !== this.hearing || h.knocks.length) return
    if (counts) this.heard(h, waits)
    else { gold.restore(); gold.pulse(true); h.waited = 0 }
  }
  /** The guest knocks once more. The child may answer at any moment. */
  private async knockAgain(knock: Rhythm): Promise<void> {
    const { g, hearing: h, guestRow } = this, waits = timing(knock), busy = () => this.hearing === h && !h?.knocks.length
    if (!h) return
    // The time to think begins afresh after it.
    h.waited = -waits.reduce((a, b) => a + b, 0.3)
    guestRow.clear()
    await g.wait(0.3)
    if (!busy()) return
    guestRow.set(knock.gaps, false, this.gold)
    for (let i = 0; i <= waits.length; i++) { if (i) await g.wait(waits[i - 1]); if (!busy()) return; this.bulge(i) }
  }
  /** Tipi was tapped: the knock that is wanted right now is played again. The kit's hand only ever taps twice, and here two is not one. */
  private help(): boolean {
    const { g, hearing: h, wanted } = this
    if (wanted === 'drum') { this.calm(); void g.instruct(this.whoIsIt); this.fistDrums(); return true }
    if (!h || !wanted) return false
    // The child is in the middle of a knock: that will be answered in a moment.
    if (h.knocks.length || h.waited < 0) return true
    h.waited = 0
    this.calm()
    if (wanted === 'invent') { void g.instruct(L.tipi.invent); void this.showKnock([0.3]) }
    else if (this.asked) { void g.instruct(L.tipi.judge); void this.knockAgain(this.asked) }
    else if (wanted === 'teach') { if (!h.hints.length) h.hints.push(this.lesson()); void g.instruct(L.tipi.teach); void this.fistTeaches(false) }
    else { void g.instruct(wanted === 'keep' ? L.tipi.keep : this.guests.length ? L.tipi.open : L.tipi.arrived); void this.showKnock([]) }
    return true
  }
  private async answerRight(who: Who[], child: readonly number[]): Promise<void> {
    const { g } = this
    if (child.length) {
      if (same(read(child).gaps, this.secret.gaps)) { void g.say(L.komsu.didThat); await g.wait(1.1) } else await this.pointAtGold(who[0])
    }
    await this.comeIn(who, true)
    if (who.length > 1) void g.say(ownLine(who[1]))
    await this.bars(this.secret, 1)
    await this.settle()
  }
  /** The child answered with some other knock: the guest looks round the door and shows which one was meant. */
  private async pointAtGold(who: Who): Promise<void> {
    const { g } = this, guest = new Neighbour(g, who, this.sill), twins = who === 'ikizler', k = 0.8
    // The leaf hides everything to the left of the gap: it is the right twin who looks in.
    guest.at.at(twins ? -142 : -98, 0); guest.at.scale = k
    guest.body.x = -230
    guest.mood('happy', [-0.5, -1.3])
    this.doorstep.leave()
    void this.swingTo(PEEK, 0.25)
    g.sfx('kapi', { pitch: 1.2 })
    await guest.body.to({ x: 0 }, { d: 0.26, delay: 0.06, ease: 'back' })
    guest.point()
    await g.wait(0.12)
    this.gold.twinkle()
    for (let i = 0; i < 2; i++) { guest.jump(16); await g.wait(0.27) }
    await guest.body.to({ x: -260 }, { d: 0.16, ease: 'in' })
    guest.remove()
  }
  /** Let in all the same: marches in with the wrong rhythm, until the whole room stares. */
  private async muddledIn(who: Who, knock: Rhythm): Promise<void> {
    const { g } = this
    await this.comeIn([who], false)
    this.alone = this.guests.find(x => x.dancer.who === who)!.dancer
    for (const x of this.guests) if (x.dancer.who !== who) { x.dancer.rest(); x.dancer.mood('wow', this.towardsStage(x)) }
    await this.bars(knock, 1, who)
    const guest = this.guests.find(x => x.dancer.who === who)!
    guest.dancer.rest(); guest.dancer.mood('wow')
    for (const x of this.guests) if (x !== guest) x.dancer.mood('blank', this.towardsStage(x))
    g.sfx('hmm')
    await g.wait(0.9)
    this.alone = null
    guest.dancer.mood('cheeky'); guest.dancer.jump(30); g.sfx('boing', { pitch: 1.3 })
    await g.wait(0.3)
    await this.bars(this.secret, 1)
    await this.settle()
  }
  /** "Cık!" The guest listens, knocks exactly what the child knocked, and may come in. */
  private async learn(who: Who, child: number[], told: boolean): Promise<void> {
    const { g } = this, waits = echo(child)
    if (!told) { this.verdictQuick() }
    this.guestRow.clear()
    await g.wait(0.35)
    this.guestRow.set(read(child).gaps, false, this.gold)
    for (let i = 0; i <= waits.length; i++) { if (i) await g.wait(waits[i - 1]); this.bulge(i, 1.05) }
    void g.say(L.komsu.learned)
    for (const x of this.guests) x.dancer.mood('joy')
    this.guestRow.twinkle()
    await g.wait(0.55)
    await this.comeIn([who], true)
    await this.bars(read(child), 1)
    await this.settle()
  }
  private verdictQuick(): void {
    this.g.sfx('tut')
    for (const x of this.guests) { x.dancer.mood('tut'); x.dancer.chin() }
  }
  private towardsStage(x: Guest): [number, number] { return [x.dancer.at.x < this.plan.stage.x ? 1 : -1, 0] }

  /** The door flies open and the guests burst in, big, in front of everybody. */
  private async comeIn(who: Who[], welcome: boolean): Promise<void> {
    const { g, plan } = this
    this.dancing = true; this.sinceTap = 0
    g.music(null)
    this.guestRow.clear(); this.doorstep.leave()
    g.sfx('kapi'); void this.swingTo(1, 0.26)
    const c = this.house.stage({ x: plan.door.x + plan.door.w / 2, y: plan.door.y + plan.door.h / 2 })
    // The twins are two: whoever arrives with them stands further away.
    const room = who.includes('ikizler') ? 1.45 : 1
    g.burst(c.x, c.y, { n: 14, power: 560, size: 16, life: 0.7 })
    const fresh = who.map((w, i) => {
      const spot = this.guests.length, dancer = new Neighbour(g, w, this.stage)
      const guest: Guest = { dancer, spot, way: { t: 0 }, side: who.length > 1 ? (i ? room : -room) : 0, plate: plate(g, this.plates, 130, TALL, () => this.poke(guest)) }
      guest.plate.ctl.enabled = false
      this.guests.push(guest); this.placeGuest(guest)
      dancer.body.scale = 0; dancer.body.y = -30
      dancer.mood('joy')
      return guest
    })
    for (const x of this.guests) if (welcome && !fresh.includes(x)) x.dancer.mood('joy')
    await Promise.all(fresh.map((x, i) => x.dancer.body.to({ scale: 1, y: 0 }, { d: 0.32, ease: 'back', delay: 0.1 + i * 0.12 }).then(() => { x.dancer.squash(0.16); x.dancer.jump(24); g.sfx('thud', { vol: 0.5 }) })))
  }
  /** The new ones hop to their places in the room and the door falls shut. */
  private async settle(): Promise<void> {
    const { g } = this, fresh = this.guests.filter(x => !x.way.t)
    for (const x of this.guests) x.dancer.rest()
    await Promise.all(fresh.map((x, i) => {
      g.after(i * 0.12, () => g.sfx('swish'))
      return g.tween(x.way, { t: 1 }, { d: 0.5, delay: i * 0.12, ease: 'inOut', onUpdate: () => this.placeGuest(x) }).then(() => { x.dancer.squash(0.2); g.sfx('thud', { vol: 0.5 }); x.plate.ctl.enabled = true })
    }))
    this.sortCrowd()
    this.dancing = false
    g.music(HUM)
    void this.swingTo(0, 0.18, 'in').then(() => { g.sfx('carpma'); void this.leaf.shake(5) })
    await g.wait(0.3)
  }
  private placeGuest(x: Guest): void {
    const { stage, spots, twins } = this.plan, wide = x.dancer.who === 'ikizler', t = x.way.t
    const spot = spots[x.spot], small = this.plan.small * (wide ? twins.scale : 1), to = wide ? { x: spot.x + Math.sign(stage.x - spot.x) * twins.inwards, y: spot.y } : spot, from: Spot = { x: stage.x + x.side * 105, y: stage.y }
    // On the right they all turn round: what they wave about belongs in the middle of the room, and not in a neighbour's face.
    if (spot.x > stage.x) x.dancer.turn(t)
    x.dancer.at.at(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * 90)
    x.dancer.at.scale = stage.scale * (1 - 0.14 * Math.abs(x.side)) * (1 - t) + small * t
    x.plate.sprite.at(to.x, to.y - TALL / 2)
  }
  /** Whoever has found a place in the room: those further down stand in front. */
  private sortCrowd(): void {
    this.guests.filter(x => x.way.t >= 1).sort((a, b) => a.dancer.at.y - b.dancer.at.y).forEach(x => x.dancer.at.moveTo(this.crowdLayer))
  }
  private poke(x: Guest): void {
    if (this.dancing) { this.drum(this.house.stage({ x: x.dancer.at.x, y: x.dancer.at.y - 120 }), x); return }
    this.react(x.dancer)
  }
  /** Tapped while nobody dances. */
  private react(x: Dancer): void {
    x.sound(); x.beat(1.3); x.jump(26)
    this.g.after(0.5, () => { if (!this.dancing) x.rest() })
  }

  // ------------------------------------------------------------------ dancing

  private get everybody(): Dancer[] { return [...this.guests.map(x => x.dancer), ...this.chicks] }
  /** Whoever stands where the finger has landed. Neighbours who have found a place in the room have plates of their own. */
  private under(p: Pt): Dancer | undefined {
    const { x, y } = this.house.local(p)
    return [...this.everybody].reverse().find(({ at, tall }) => Math.abs(x - at.x) < tall * at.scale * 0.3 && y < at.y + 24 && y > at.y - tall * at.scale - 20)
  }
  /** Some bars of dancing. With `solo`, one dances while everybody else stares. Resolves after `n` bars, or when `until` says so at the end of a bar. */
  private bars(rhythm: Rhythm, n: number, solo?: Who, until?: () => boolean): Promise<void> {
    const { g } = this, { hits, loop } = steps(rhythm.gaps)
    const dancers = solo ? this.guests.filter(x => x.dancer.who === solo).map(x => x.dancer) : this.everybody
    return new Promise(over => {
      const groove = new Groove(g, Math.max(0.18, rhythm.beat), (step, delay) => {
        const i = step % 8
        if (!i) this.calm()
        if (step && !i && (until ? until() : step >= n * 8)) { groove.stop(); over(); return }
        if (!solo) bandStep(g, step, this.guests.length + (this.chicks.length ? 1 : 0), delay)
        if (hits.has(step % loop)) {
          doorSound(g, 'wood', { delay })
          if (!solo) g.note('clap', 60, { vol: 0.4, delay })
          dancers.forEach(d => d.beat())
          void this.mat.hop(6, 0.18)
        } else if (i === 7) dancers.forEach((d, k) => { if (solo || k % 2 === (step >> 3) % 2 || dancers.length < 3) d.flourish(); else d.jump(20) })
        else if (i % 3 === 0) dancers.forEach(d => d.bounce())
      })
    })
  }
  private drum(p: Pt, by?: Guest): void {
    const { g } = this
    this.drumTaps++; this.sinceTap = 0
    this.memory.drums = true
    this.house.mark(p, P.gold)
    doorSound(g, 'wood')
    const d = by?.dancer ?? this.alone ?? this.under(p) ?? this.guests[this.drumTaps % Math.max(1, this.guests.length)]?.dancer
    d?.sound({ vol: 0.8 })
    for (const x of this.alone ? [this.alone] : this.everybody) x.beat(x === d ? 1.35 : 1.1)
    d?.jump(34)
    this.sway.v += this.drumTaps % 2 ? 26 : -26
  }

  // ------------------------------------------------------------------ who knocked?

  /** Hush. The secret again, tiny. The door opens on nobody. */
  private async find(): Promise<void> {
    const { g, gold } = this, waits = timing(this.secret)
    let found = false, hit: ReturnType<typeof plate> | null = null
    const tiny = async () => { for (let i = 0; i <= waits.length; i++) { if (i) await g.wait(waits[i - 1]); if (found) return; this.tik(); if (gold.where(i)) void gold.root.pop(1.02) } }
    g.music(null)
    for (const x of this.guests) { x.dancer.rest(); x.dancer.mood('wow', [x.spot % 2 ? -1 : 1, -0.5]) }
    if (this.eggUnderMat) this.makeMatEgg()
    await g.wait(0.45)
    await new Promise<void>(done => {
      const here = () => { if (!found) { found = true; hit!.ctl.enabled = false; done() } }
      // Sharp ears need not wait for the joke with the door: the egg can be tapped from its first knock on.
      if (!this.eggUnderMat) this.basket.retire()
      hit = this.eggPlate = plate(g, this.plates, this.eggUnderMat ? 260 : 150, 140, here)
      this.placeEgg()
      void (async () => {
        // Light under the door, but nobody's feet.
        void this.doorstep.come(0, 0)
        await tiny()
        await g.wait(0.3)
        if (found) return
        this.doorstep.leave()
        g.sfx('kapi', { pitch: 0.8 }); await this.swingTo(1, 0.4)
        if (found) return
        void g.instruct(L.tipi.nobody)
        for (const x of this.guests) x.dancer.mood('blank', this.towardsStage(x))
        this.wanted = 'egg'
        g.after(2, () => { if (!found) void g.showHint() })
        g.after(8, here)
        while (!found) { await tiny(); await g.wait(1.3) }
      })()
    })
    this.doorstep.leave()
    this.wanted = null
    void this.swingTo(0, 0.25)
    await this.hatch()
  }
  private matEgg: Sprite | null = null
  private makeMatEgg(): void {
    this.matEgg = this.g.add(eggArt(), { parent: this.below, inert: true, scale: 0.3 })
    this.placeEgg()
    this.mat.rot = -3
    this.g.sfx('boing', { pitch: 1.5, vol: 0.5 })
    void this.matEgg.to({ scale: 1 }, { d: 0.4, ease: 'elastic' }); void this.mat.hop(24, 0.35)
  }
  private placeEgg(): void {
    const { mat, basket } = this.plan
    this.matEgg?.at(mat.x + 40, mat.y - 34)
    this.eggPlate?.sprite.at(...(this.eggUnderMat ? [mat.x + 40, mat.y - 40] as const : [basket.x, basket.y] as const))
  }
  private tik(): void {
    if (!this.eggUnderMat) { this.basket.tik(); return }
    this.g.note('wood', 88, { vol: 0.5 })
    void this.matEgg?.wobble(16); void this.mat.hop(8, 0.18)
  }
  /** Everything around the egg that hatches: the screen may turn at any moment. */
  private placeHatching(): void {
    const { x, y } = this.plan.chick
    if (this.hatching) { this.hatching.stop().at(x, y - 62); this.hatching.rot = 0; this.hatching.scale = 1.35 }
    for (const { half, side } of this.shells) half.stop().at(x + side * 170, y + 6)
    this.chicks.forEach((c, i) => c.at.at(x + this.chickSide(i), y))
  }
  private get whoIsIt(): string { return this.chicks.length > 1 ? L.tipi.chicks : L.tipi.chick }
  private chickSide(i: number): number { return this.chicks.length > 1 ? (i ? 62 : -62) : 0 }
  /** "Çıt!" The egg hops into the middle, cracks, and out comes somebody with a guest's hat, tool or legs. */
  private async hatch(): Promise<void> {
    const { g, loose } = this, from = this.matEgg ?? this.basket.egg, start = this.house.local(from.center()), to = this.plan.chick
    from.visible = false
    this.basket.retire()
    const e = (this.hatching = g.add(eggArt(), { parent: loose, x: start.x, y: start.y }))
    g.sfx('boing', { pitch: 1.4 })
    void e.to({ rot: 360 }, { d: 0.55, ease: 'linear' })
    void e.to({ scale: 1.35 }, { d: 0.55 })
    await e.leap(to.x, to.y - 62, { d: 0.55, height: 170 })
    e.rot = 0
    this.lookDown()
    for (let i = 1; i <= 2; i++) {
      await g.wait(0.26)
      e.draw(eggArt(i)); void e.wobble(i % 2 ? 18 : -22); g.sfx('catlak', { pitch: 0.9 + i * 0.25, vol: 0.8 })
    }
    await g.wait(0.34)
    e.remove(); this.hatching = null
    // Only now: the screen may have been turned since the egg jumped.
    const end = this.plan.chick
    this.shells = [-1, 1].map(side => {
      const half = g.add(shell(side < 0), { parent: this.crowdLayer, back: true, x: end.x, y: end.y - 62, scale: 1.35 })
      void half.to({ rot: side * 140 }, { d: 0.6 })
      void half.leap(end.x + side * 170, end.y + 6, { d: 0.6, height: side < 0 ? 190 : 90 }).then(() => half.to({ alpha: 0 }, { d: 0.4, delay: 0.5 })).then(() => half.remove())
      return { half, side }
    })
    g.sfx('pop'); g.sfx('sparkle')
    const c = this.house.stage({ x: end.x, y: end.y - 60 })
    g.burst(c.x, c.y, { n: 18, shape: ['star', 'paper'], colors: [C.lemon, C.snow, C.marigold], power: 460 })
    const count = this.chickOf === 'ikizler' ? 2 : 1
    for (let i = 0; i < count; i++) this.chicks.push(new Chick(g, this.chickOf, this.stage))
    // Everything the party asked for is done. From here on it dances for as long as the child likes, so home is a good way out too.
    g.earn()
    this.chicks.forEach((x, i) => {
      x.at.at(end.x + this.chickSide(i), end.y)
      x.body.scale = 0.2
      void x.body.to({ scale: 1 }, { d: 0.5, ease: 'elastic' })
      x.jump(110); g.after(0.15 + i * 0.2, () => x.sound())
    })
    for (const x of this.guests) { x.dancer.mood('joy'); x.dancer.jump(40) }
    void g.instruct(this.whoIsIt)
    await g.wait(1.5)
  }
  private lookDown(): void { for (const x of this.guests) x.dancer.mood('wow', [x.dancer.at.x < this.plan.chick.x ? 1 : -1, 0.6]) }

  // ------------------------------------------------------------------ the whole house dances

  private async celebrate(): Promise<void> {
    const { g } = this
    this.dancing = true; this.sinceTap = 0; this.drumTaps = 0
    this.wanted = 'drum'
    for (const x of this.everybody) x.mood('joy')
    this.gold.pulse(true)
    // Nobody has drummed for a bar: the fist shows that one can.
    g.after(this.secret.beat * 9, () => { if (!this.drumTaps) this.fistDrums() })
    await this.bars(this.secret, 0, undefined, () => this.sinceTap >= ENOUGH - 1)
    this.wanted = null; this.dancing = false
    this.gold.pulse(false)
    await this.flop()
    g.progress(5, 5)
    g.finish()
  }
  private fistDrums(): void {
    const { secret: { beat } } = this
    void this.house.knock(() => this.plan.fist, [beat * 2, beat], () => { doorSound(this.g, 'wood'); this.everybody.forEach(d => d.beat(1.2)) })
  }
  /** All the stomping has straightened the crooked house. Everybody holds their breath, and it flops over to the other side. */
  private async flop(): Promise<void> {
    const { g, house, everybody } = this, from = house.lean, side = Math.sign(from)
    g.save('lean', -from)
    for (let i = 1; i <= 3; i++) {
      for (const x of everybody) { x.rest(); x.jump(54) }
      await g.wait(0.36)
      g.sfx('thud'); g.tone({ from: 90, to: 38, dur: 0.35, vol: 0.4 })
      void house.leanTo(from * (1 - i / 3), 0.22)
      this.sway.v += 40 * side
      for (const x of [0.15, 0.4, 0.6, 0.85]) { const p = house.stage({ x: g.W * x, y: this.plan.floor + 60 }); g.burst(p.x, p.y, { n: 4, shape: 'dot', colors: ['#fff', P.tile], power: 180, size: 16, angle: -90, spread: 120, life: 0.5 }) }
      await g.wait(0.2)
    }
    for (const x of everybody) { x.rest(); x.mood('puffed') }
    g.sfx('nefes')
    await g.wait(1.25)
    g.sfx('gicirti'); g.sfx('slideDown', { vol: 0.6 })
    for (const x of this.guests) x.dancer.mood('wow', [side > 0 ? -1 : 1, 0])
    const slide = -30 * side
    await house.leanTo(-from, 0.6, 'bounce')
    everybody.forEach((x, i) => { void x.body.to({ x: slide / x.at.scale }, { d: 0.4, delay: i * 0.03, ease: 'back' }); x.squash(0.2) })
    this.sway.v -= 120 * side
    void this.mat.to({ x: this.mat.x + slide }, { d: 0.4, ease: 'back' })
    this.chicks.forEach(x => x.sound())
    await g.wait(0.45)
    g.sfx('kahkaha'); g.sfx('sparkle')
    this.guests.forEach(x => x.dancer.mood('joy', [0, 0], true))
    this.chicks.forEach(x => x.mood('joy'))
    for (const x of everybody) x.flourish()
    void g.say(L.tipi.end)
    await g.wait(1.7)
  }

  // ------------------------------------------------------------------ small things

  private hang(): void {
    const { k } = this.open, h = this.plan.door.w / 2
    this.swing.setAttribute('transform', `translate(${-h} 0) matrix(${1 - 0.88 * k} ${-0.12 * k} 0 1 0 0) translate(${h} 0)`)
  }
  private swingTo(k: number, d: number, ease: 'back' | 'in' = 'back'): Promise<void> { return this.g.tween(this.open, { k }, { d, ease, onUpdate: () => this.hang() }) }
  private touchRoom(p: Pt): void {
    const { g, plan } = this, l = this.house.local(p), floor = l.y > plan.floor, who = this.under(p)
    if (this.dancing) { this.drum(p); return }
    if (who) { this.react(who); return }
    if (Math.abs(l.x - plan.mat.x) < 150 && Math.abs(l.y - plan.mat.y) < 45) { this.patMat(); return }
    if (floor) { g.sfx('thud', { vol: 0.6 }); this.everybody.forEach(x => x.bounce(0.8)) } else g.note('wood', 64, { vol: 0.4 })
    this.sway.v += 14
  }
  /** The doormat hops. If the egg is waiting under it, it answers from there. */
  private patMat(): void {
    const { g } = this
    g.sfx('thud', { vol: 0.5 }); void this.mat.hop(14, 0.3)
    if (this.eggUnderMat && !this.hatching && !this.chicks.length) for (const at of [0.12, 0.29]) g.after(at, () => this.tik())
  }
  private move(): Move | null {
    const n = this.hearing?.knocks.length ?? 0, tap: Move = { tap: this.pad.sprite }
    switch (this.wanted) {
      case 'invent': return this.hearing && n < 3 ? tap : null
      case 'keep': case 'open': return this.hearing && !n ? tap : null
      case 'teach': return this.hearing && n <= this.secret.gaps.length ? tap : null
      case 'egg': return this.eggPlate?.ctl.enabled ? { tap: this.eggPlate.sprite } : null
      case 'drum': return this.drumTaps < 6 ? tap : null
      default: return this.dancing && this.sinceTap > 1.6 ? tap : null
    }
  }
}
const ownLine = (who: Who): string => L[who].hello
