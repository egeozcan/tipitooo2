import { type Game, type Move, type Pt, type Sprite } from '../../kit'
import type { Bath } from './bath'
import type { Hints } from './hints'
import { layoutOf } from './layout'
import { L } from './lines'
import { P } from './palette'
import { Potato } from './potato'
import { WORN } from './potato-art'
import { foamBand, puffArt } from './props-art'
import { nineEight, SLEEPY } from './sound'
import type { Tellak } from './tellak'
import { TELLAK_WORN } from './tellak-art'
import type { Wear } from './wear'

export type PoseName = 'pyramid' | 'fan' | 'feet' | 'star'
export const POSES: readonly PoseName[] = ['pyramid', 'fan', 'feet']
type Actor = Potato | Tellak
interface Spot { x: number; y: number; rot: number; scale: number }
interface Puff { x: number; y: number; s: Sprite; gone: boolean }

const WIPE = 88, AROUND = 120, SHARE = 0.6
/** How far from its middle a puff still hides something; its thin outermost rim does not count. */
const PUFF = 92
type Circle = readonly [x: number, y: number, r: number]
/** What has to be seen of somebody who is out, in his own units: his face, and what he wears on his head. The rest lies on the face. */
const FACES: Record<'potato' | 'tellak', readonly Circle[]> = { potato: [[0, -70, 46], [0, -90, 40]], tellak: [[0, -122, 46], [0, -70, 38]] }
const ON_HEAD: Partial<Record<Wear, readonly Circle[]>> = { hat: [[0, -13, 40], [-3, -40, 17]], flower: [[0, 0, 27]] }

/** Everybody goes down, foam fills the bathhouse, the child wipes seven bathers free, and they strike a pose. */
export class Finale {
  private phase: 'down' | 'silence' | 'wipe' | 'pose' | 'back' = 'down'
  private root: Sprite; private hill: Sprite; private backRow: Sprite; private mid: Sprite; private frontRow: Sprite; private rim: Sprite; private wall: Sprite; private armsOn: Sprite
  private wheel: Sprite
  private cast: Actor[] = []
  private hidden = new Set<Actor>()
  private arms = new Map<Actor, Sprite>()
  private puffs: Puff[] = []
  private wipedAt = 0
  private skip: () => void = () => {}
  private pose: PoseName = 'pyramid'

  constructor(private bath: Bath, private hints: Hints) {
    const { g } = bath, group = (parent?: Sprite) => g.add('', { parent, inert: true })
    this.root = group()
    this.hill = group(this.root); this.backRow = group(this.root); this.mid = group(this.root); this.frontRow = group(this.root); this.wheel = group(this.root); this.rim = group(this.root)
    this.wall = group(this.root); this.armsOn = group(this.root)
    this.root.visible = false
    g.onLayout(() => this.arrange())
    g.tick((_, now) => { if (this.root.visible) for (const [who, a] of this.arms) a.rot = Math.sin(now * 5 + this.cast.indexOf(who) * 1.3) * 26 })
  }
  private get g(): Game { return this.bath.g }

  /** The whole thing, from the pull of the golden rope until everybody is back on the plank. */
  async run(o: { first: boolean; pose: PoseName }): Promise<void> {
    const { g, bath } = this, { tellak, scene, golden } = bath
    this.phase = 'down'; this.pose = o.pose
    // Drop whatever a finger still holds; from here on the whole screen belongs to the finale.
    g.freeze(); g.thaw()
    bath.live = false; bath.clearQueue(); bath.cancelHover(); bath.enable(false)
    this.hints.follow({ best: () => this.best(), show: () => {} }, 5)
    bath.say(L.tellak.everybody); golden.swing(2); bath.hall.ting()
    await bath.muster()
    await bath.plunge(bath.gang(golden), golden)
    // All are under by now.
    for (const p of bath.crew) { p.take(); p.sprite.visible = false }
    const surface = g.surface({ down: p => this.touch(p), move: p => this.wipe(p) })
    if (o.first) await this.silence()
    await tellak.gulp()
    await tellak.fall()
    await this.swell()
    void g.instruct(L.tipi.wipe)
    await this.reveal()
    await this.strike()
    surface.off()
    await this.goBack()
    scene.on.machine.visible = true
    bath.enable(true)
    g.music(SLEEPY)
    bath.active = null; bath.live = true
  }

  private best(): Move | null {
    if (this.phase === 'silence') return { tap: { x: this.bath.tellak.sprite.x, y: this.bath.tellak.sprite.y - 70 } }
    if (this.phase === 'pose') return this.g.clock.now - this.wipedAt > 1.2 ? { tap: { x: layoutOf(this.g).middle, y: layoutOf(this.g).rows.front - 90 } } : null
    if (this.phase !== 'wipe') return null
    const who = this.cast.find(a => this.hidden.has(a))
    if (!who) return null
    const { x, y } = this.heart(who)
    return { path: [{ x: x - 62, y: y - 44 }, { x: x + 62, y: y - 30 }, { x: x - 58, y: y + 10 }, { x: x + 62, y: y + 30 }, { x: x - 50, y: y + 62 }] }
  }
  private touch(p: Pt): void {
    if (this.phase === 'silence' || this.phase === 'pose') this.skip()
    this.wipe(p)
  }

  // ------------------------------------------------------------------ one last muddy one

  /** He sits. A drop falls. He looks at his stool, he looks at the child. */
  private async silence(): Promise<void> {
    const { g, bath } = this, { tellak } = bath
    g.music(null)
    this.phase = 'silence'
    const over = new Promise<void>(res => { this.skip = res })
    void (async () => {
      await g.wait(0.45); if (this.phase !== 'silence') return
      bath.hall.play('drip', { pitch: 0.8 }); tellak.face('side')
      await g.wait(0.6); if (this.phase !== 'silence') return
      tellak.face('down')
      await g.wait(0.6); if (this.phase !== 'silence') return
      tellak.face('bored')
    })()
    await Promise.race([over, g.wait(2)])
    this.phase = 'down'
  }

  // ------------------------------------------------------------------ foam

  /** Middle of a hidden bather: where wiping frees him. */
  private heart(a: Actor): Pt { const s = this.row(a); return { x: s.x, y: s.y - 62 * s.scale } }
  /** Two rows: Tellak in the middle of the back one, four potatoes in front. */
  private row(a: Actor): Spot {
    const l = layoutOf(this.g), i = this.cast.indexOf(a), r = l.rows
    return i < 3 ? { x: l.middle + (i - 1) * r.backStep, y: r.back, rot: 0, scale: l.big } : { x: l.middle + (i - 4.5) * r.frontStep, y: r.front, rot: 0, scale: l.big }
  }
  private layFoam(): void {
    const v = this.g.view, dx = 110, dy = 96
    for (const p of this.puffs) p.s.remove()
    this.puffs = []
    for (let r = 0, y = v.y - 10; y < v.y + v.h + 90; r++, y += dy) for (let c = 0, x = v.x - 30 + (r % 2) * 55; x < v.x + v.w + 90; c++, x += dx) {
      const wob = Math.sin(r * 7.1 + c * 3.7) * 12
      this.puffs.push({ x: x + wob, y, gone: false, s: this.g.add(puffArt(100, (r * 2 + c) % 3), { parent: this.wall, inert: true, x: x + wob, y }) })
    }
  }
  private async swell(): Promise<void> {
    const { g, bath } = this, { tellak } = bath, v = g.view
    this.cast = [bath.crew[0], tellak, bath.crew[1], ...bath.crew.slice(2)]
    this.hidden = new Set(this.cast)
    this.root.visible = true
    for (const s of [this.hill, this.mid, this.rim, this.backRow, this.frontRow]) s.visible = false
    this.layFoam()
    for (const p of this.puffs) {
      const up = 1 - (p.y - v.y) / v.h
      p.s.scale = 0; p.s.y = p.y + 160
      void p.s.to({ scale: 1, y: p.y }, { d: 0.42, ease: 'back', delay: 0.05 + up * 0.5 })
    }
    for (let i = 0; i < 6; i++) g.after(i * 0.15, () => { g.sfx('fis', { pitch: 0.7 + i * 0.07 }); g.sfx('bubble', { pitch: 0.7 + i * 0.12 }) })
    await g.wait(1)
    // Nobody can see it now: the machine goes up, the bathers take their places.
    bath.scene.on.machine.visible = bath.scene.on.props.visible = false
    tellak.wash()
    this.phase = 'wipe'; this.wipedAt = g.clock.now
    for (const s of [this.hill, this.mid, this.rim, this.backRow, this.frontRow]) s.visible = true
    this.arrange()
    for (const a of this.cast) {
      a.sprite.visible = true; a.sprite.moveTo(this.cast.indexOf(a) < 3 ? this.backRow : this.frontRow)
      const arm = g.add(`<g>${this.armArt(a === tellak)}</g>`, { parent: this.armsOn, inert: true, scale: 0 })
      this.arms.set(a, arm)
      void arm.to({ scale: layoutOf(g).big }, { d: 0.5, ease: 'back', delay: this.cast.indexOf(a) * 0.07 })
    }
    this.arrange()
  }
  private armArt(carrot: boolean): string {
    const [c, light] = carrot ? [P.carrot2, P.carrot] : [P.potato2, P.potato]
    const hand = carrot
      ? `<path d="M-15 -34Q-26 -46 -26 -66Q-26 -90 -2 -91Q22 -90 22 -66Q22 -48 12 -34Z" fill="${P.mitt}"/><path d="M12 -44Q26 -50 33 -56Q40 -66 32 -72Q24 -74 20 -62Z" fill="${P.mitt}"/><rect x="-19" y="-38" width="35" height="12" rx="6" fill="${P.cream}"/>`
      : `<circle cx="13" cy="-44" r="8" fill="${c}"/><circle cy="-48" r="16" fill="${c}"/><circle cx="-3" cy="-52" r="7.500" fill="${light}"/>`
    return `<path d="M0 20V-38" stroke="${c}" stroke-width="22" stroke-linecap="round"/>${hand}<circle cx="-17" cy="16" r="17" fill="${P.foam2}"/><circle cx="17" cy="18" r="19" fill="${P.foam2}"/><circle cx="-15" cy="19" r="15" fill="#fff"/><circle cx="16" cy="21" r="17" fill="#fff"/><circle cx="0" cy="27" r="17" fill="#fff"/>`
  }
  private wipe(p: Pt): void {
    if (this.phase !== 'wipe') return
    this.wipedAt = this.g.clock.now
    let n = 0
    for (const f of this.puffs) if (!f.gone && Math.hypot(f.x - p.x, f.y - p.y) < WIPE) { this.off(f, p); n++ }
    if (n) this.uncover()
  }
  /** One puff slides away from the finger. */
  private off(f: Puff, from: Pt): void {
    const { g } = this, dx = f.x - from.x || 1, dy = f.y - from.y, n = Math.hypot(dx, dy) || 1
    f.gone = true
    g.sfx('fis', { pitch: 0.8 + g.rnd.next() * 0.5 })
    void f.s.to({ x: f.x + (dx / n) * 130, y: f.y + (dy / n) * 90 + 40, scale: 0.3, alpha: 0 }, { d: 0.34, ease: 'out' }).then(() => { f.s.visible = false })
    g.burst(f.x, f.y, { n: 4, shape: 'bubble', colors: ['#fff', P.foam3], power: 170, gravity: -50, size: 20, life: 0.8 })
  }
  /** Whoever has lost most of the foam around him pops out. */
  private uncover(): void {
    for (const a of [...this.hidden]) {
      const h = this.heart(a), near = this.puffs.filter(f => Math.hypot(f.x - h.x, f.y - h.y) < AROUND)
      if (near.filter(f => f.gone).length >= near.length * SHARE) this.free(a)
    }
  }
  /** How high above his heart a puff can still hide something of somebody: what he wears on his head is how the child knows him. Tellak's leaves do not count. */
  private reach(a: Actor): number {
    const { tellak } = this.bath
    return a === tellak ? (this.wearing(a, 'hat') ? 320 : 275) : this.wearing(a, 'hat') ? 280 : this.wearing(a, 'flower') ? 225 : 200
  }
  private wearing(a: Actor, w: Wear): boolean { return a instanceof Potato ? a.wears.includes(w) : a.copy === w }
  /** Face, hat and flower of somebody, in stage units. */
  private sights(a: Actor): Circle[] {
    const s = this.row(a), potato = a instanceof Potato, list = [...FACES[potato ? 'potato' : 'tellak']]
    for (const w of ['hat', 'flower'] as const) if (this.wearing(a, w)) { const [x, y] = (potato ? WORN : TELLAK_WORN)[w]; list.push(...ON_HEAD[w]!.map(([dx, dy, r]): Circle => [x + dx, y + dy, r])) }
    return list.map(([x, y, r]): Circle => [s.x + x * s.scale, s.y + y * s.scale, r * s.scale])
  }
  /** Whether a puff would still hide part of somebody who is out: it lies in front of him, or reaches in from the side. */
  private covers(f: Puff, a: Actor): boolean {
    const h = this.heart(a), dy = f.y - h.y
    return (Math.abs(f.x - h.x) < (dy < -90 && this.wearing(a, 'hat') ? 150 : 125) && dy < 150 && dy > -this.reach(a)) ||
      this.sights(a).some(([x, y, r]) => Math.hypot(f.x - x, f.y - y) < r + PUFF)
  }
  private free(a: Actor): void {
    if (!this.hidden.delete(a)) return
    const { g, bath } = this, h = this.heart(a), spot = this.row(a), n = this.cast.length - this.hidden.size
    for (const f of this.puffs) if (!f.gone && this.covers(f, a)) this.off(f, h)
    const arm = this.arms.get(a)
    this.arms.delete(a)
    if (arm) void arm.to({ scale: 0 }, { d: 0.15 }).then(() => arm.remove())
    bath.hall.ting(0.8 + n * 0.1); g.sfx('kikir', { pitch: 0.9 + n * 0.06 })
    a.sprite.scale = spot.scale * 0.7
    void a.sprite.to({ scale: spot.scale }, { d: 0.6, ease: 'elastic' })
    g.burst(h.x, h.y - 40, { n: 10, shape: ['star', 'bubble'], colors: ['#fff', P.light, P.gold], power: 330, size: 24, gravity: 60, life: 0.8 })
    if (a === bath.tellak) { a.pose.armR = 120; g.after(0.9, () => { a.pose.armR = 6 }) } else (a as Potato).cheer()
  }
  /** Resolves when all seven are out. If the wiping stops, they come by themselves, one after the other. */
  private async reveal(): Promise<void> {
    const { g } = this
    let last = 0
    while (this.hidden.size) {
      await g.wait(0.1)
      const quiet = g.clock.now - this.wipedAt
      if (quiet > 12 && g.clock.now - last > 3) { last = g.clock.now; this.free(this.cast.find(a => this.hidden.has(a))!) }
    }
    await g.wait(0.45)
  }

  // ------------------------------------------------------------------ the pose

  private spot(i: number): Spot {
    const l = layoutOf(this.g), c = l.middle, foot = l.rows.front + (l.portrait ? 8 : 22)
    if (this.pose === 'pyramid') {
      const k = 1.3
      if (i === 1) return { x: c, y: foot - 264, rot: 0, scale: k }
      if (i === 0 || i === 2) return { x: c + (i - 1) * 70, y: foot - 132, rot: 0, scale: k }
      return { x: c + (i - 4.5) * 140, y: foot, rot: 0, scale: k }
    }
    if (this.pose === 'fan') {
      if (i === 1) return { x: c, y: foot + 20, rot: 0, scale: l.big }
      // An upright screen has height to spare but no width: there the fan is a tall one, so that even bobble hats stay inside it.
      const f = l.portrait ? { first: -66, wide: 166, high: 300, k: 1.1 } : { first: -80, wide: 236, high: 236, k: 1.2 }
      const a = f.first * (1 - [0, 3, 4, 5, 6, 2].indexOf(i) / 2.5), r = (a * Math.PI) / 180
      return { x: c + Math.sin(r) * f.wide, y: foot - 6 - Math.cos(r) * f.high, rot: a, scale: f.k }
    }
    if (this.pose === 'feet') return { ...this.row(this.cast[i]), rot: 180, y: this.row(this.cast[i]).y - (i < 3 ? 52 : 60) }
    const a = ((i + 6) % 7) * (360 / 7) + 180, r = (a * Math.PI) / 180, k = layoutOf(this.g).portrait ? 1.35 : 1.18, len = ((i === 1 ? 160 : 116) + 78) * k
    return { x: Math.sin(r) * len, y: -Math.cos(r) * len, rot: a + 180, scale: k }
  }
  /** All seven leap into the picture at once, hold it to the music, and thank for the bath. */
  private async strike(): Promise<void> {
    const { g, bath, cast } = this, l = layoutOf(g), floating = this.pose === 'star'
    const c = { x: l.middle, y: l.rows.back }
    for (const f of this.puffs) if (!f.gone) { f.gone = true; const dx = f.x - c.x, dy = f.y - c.y, n = Math.hypot(dx, dy) || 1; void f.s.to({ x: f.x + (dx / n) * 420, y: f.y + (dy / n) * 420, alpha: 0 }, { d: 0.5, ease: 'in' }) }
    g.sfx('whoosh')
    for (const a of cast) void g.tween(a.pose, { sx: 1.12, sy: 0.84 }, { d: 0.18, delay: 0.2 })
    await g.wait(0.42)
    this.phase = 'pose'; this.wipedAt = g.clock.now
    const stopMusic = nineEight(g)
    bath.hall.chord(); g.sfx('yasasin')
    if (floating) { this.wheel.at(l.middle, this.starMiddle); this.wheel.rot = 0; void this.rim.to({ y: 90 }, { d: 0.4 }); void this.mid.to({ y: 260 }, { d: 0.4 }) } else if (this.pose !== 'feet') void this.mid.to({ y: 150 }, { d: 0.4 })
    const front = floating ? this.wheel : this.frontRow
    // Painted from back to front: the fan behind Tellak, the pyramid from the bottom up, in the star his mitt behind his neighbours.
    const order = { pyramid: [3, 4, 5, 6, 0, 2, 1], fan: [0, 2, 3, 4, 5, 6, 1], star: [1, 0, 2, 3, 4, 5, 6], feet: [] }[this.pose]
    for (const i of order) cast[i].sprite.moveTo(front)
    cast.forEach((a, i) => {
      const s = this.spot(i)
      if (floating) a.sprite.at(a.sprite.x - this.wheel.x, a.sprite.y - this.wheel.y)
      void g.tween(a.pose, { sx: 1, sy: 1, armL: floating ? 100 : 145, armR: floating ? 100 : 145 }, { d: 0.35, ease: 'back' })
      const dive = this.pose === 'feet' ? 240 : 110
      void a.sprite.leap(s.x, s.y, { d: 0.5, height: dive }); void a.sprite.to({ rot: s.rot, scale: s.scale }, { d: 0.46, ease: 'inOut' })
      if (a === bath.tellak) return
      const p = a as Potato
      p.mood('joy')
      if (this.pose === 'feet') void g.tween(p.pose, { long: 1 }, { d: 0.3, delay: 0.3 })
    })
    g.after(0.5, () => { g.sfx('sparkle'); g.burst(c.x, l.rows.front - 180, { n: 24, shape: ['star', 'bubble', 'heart'], colors: [P.light, P.gold, '#fff', P.flower, P.towel], power: 620, size: 26, life: 1.4 }) })
    void g.say(L.patates.lovely); void g.say(L.tellak.meToo, { queue: true })
    if (floating) void this.wheel.to({ rot: 154 }, { d: 5, ease: 'inOut' })
    let beat = 0
    const stopBeat = g.every(0.31, () => {
      if (this.phase !== 'pose') return
      beat++
      cast.forEach((a, i) => {
        void a.sprite.squash(beat % 2 ? 0.05 : -0.04)
        const side = (beat + i) % 2 ? 1 : -1
        if (this.pose === 'feet') void g.tween(a.pose, { legL: 24 * side, legR: -24 * side }, { d: 0.2 }); else if (!floating) void g.tween(a.pose, { spin: side * 4 }, { d: 0.25 })
      })
    })
    const enough = new Promise<void>(res => { const from = g.clock.now; this.skip = () => { if (g.clock.now - from > 1) res() } })
    await Promise.race([enough, g.wait(3)])
    stopBeat(); stopMusic()
  }
  private get starMiddle(): number { return layoutOf(this.g).portrait ? 620 : 385 }

  // ------------------------------------------------------------------ and back to the ropes

  private async goBack(): Promise<void> {
    const { g, bath } = this, { machine, props, stand } = bath.scene.on, { tellak } = bath
    this.phase = 'back'
    machine.visible = props.visible = true
    machine.y = -760; props.y = -760
    g.sfx('gicirt', { pitch: 0.8 }); void machine.to({ y: 0 }, { d: 0.6, ease: 'back' }); void props.to({ y: 0 }, { d: 0.6, ease: 'back' })
    for (const [s, y] of [[this.hill, 520], [this.mid, 420], [this.rim, 160]] as const) void s.to({ y }, { d: 0.55, ease: 'in' })
    await g.wait(0.42)
    for (const a of this.cast) {
      const at = a.sprite.center()
      if (this.wheel.rot) a.sprite.rot += this.wheel.rot
      a.sprite.moveTo(stand); a.sprite.at(at.x, at.y - machine.y)
      a.sprite.rot = ((((a.sprite.rot + 180) % 360) + 360) % 360) - 180
      Object.assign(a.pose, { spin: 0, legL: 0, legR: 0, long: 0, sx: 1, sy: 1, armL: 130, armR: 130 })
    }
    // Tellak takes his stool along on his head.
    tellak.stool.visible = true
    const l = layoutOf(g), home = l.tellak
    const follow = g.tick(() => { tellak.stool.at(tellak.sprite.x, tellak.sprite.y - 172 * tellak.sprite.scale); tellak.stool.scale = tellak.sprite.scale })
    tellak.stool.moveTo(stand)
    await Promise.all(this.cast.map(async (a, i) => {
      await g.wait(i * 0.05)
      const potato = a === tellak ? null : (a as Potato), to = potato ? { x: l.doors[potato.door], y: l.plank + 3 } : { x: home.x, y: home.y + 2 }
      const landing = a.sprite.leap(to.x, to.y, { d: 0.72, height: 170 })
      void a.sprite.to({ rot: 0, scale: potato ? 1 : l.tellakSize }, { d: 0.6, ease: 'inOut' })
      await landing
      if (!potato) return
      potato.take(); potato.state = 'up'; potato.place()
      bath.hall.note(60 + [0, 2, 4, 7, 9, 12][potato.door], 0.4); g.sfx('drop', { pitch: 1 + potato.door * 0.08, vol: 0.5 })
      potato.mood('happy'); void g.tween(potato.pose, { armL: 8, armR: 8 }, { d: 0.3 })
    }))
    follow()
    g.sfx('boing', { pitch: 0.7 })
    void tellak.stool.leap(home.x, home.y + 2, { d: 0.3, height: 30 })
    await g.wait(0.3)
    tellak.sitDown(); void tellak.sprite.squash(0.1)
    g.after(1.6, () => { tellak.dry(); g.burst(tellak.sprite.x, tellak.sprite.y - 120, { n: 9, shape: 'bubble', colors: ['#fff'], power: 150, gravity: -60, size: 18, life: 0.8 }) })
    this.root.visible = false
    for (const p of this.puffs) p.s.remove()
    this.puffs = []
    for (const s of [this.hill, this.mid, this.rim]) s.y = 0
    this.wheel.rot = 0
  }

  // ------------------------------------------------------------------ layout

  private arrange(): void {
    const { g } = this, l = layoutOf(g), far = -700
    this.hill.draw(`<g transform="translate(0 ${l.rows.back - 74})">${foamBand(far, 1700, 62, 1400, '#cfe6ec', '#e6f3f7', 4)}</g><g transform="translate(40 ${l.rows.back - 20})">${foamBand(far - 60, 1700, 70, 1400, P.foam3, P.foam2, 9)}</g>`)
    this.mid.draw(`<g transform="translate(0 ${l.rows.back + 28})">${foamBand(far, 1700, 58, 1400, P.foam3, '#f0f8fa', 7)}</g><g transform="translate(-30 ${l.rows.back + 120})">${foamBand(far, 1700, 66, 1400, P.foam2, P.foam, 2)}</g>`)
    this.rim.draw([24, 112, 198, 282].map((y, i) => `<g transform="translate(${i * -37} ${l.rows.front + y})">${foamBand(far, 1700, 56 + i * 5, 1200, P.foam2, P.foam, 6 + i)}</g>`).join(''))
    if (!this.cast.length) return
    if (this.phase === 'wipe') {
      const wiped = this.puffs.filter(p => p.gone).length
      if (wiped || !this.puffs.length || this.arms.size < this.cast.length) this.relay()
      this.cast.forEach(a => { const s = this.row(a), h = this.heart(a); a.sprite.stop(); a.sprite.at(s.x, s.y); a.sprite.scale = s.scale; a.sprite.rot = 0; this.arms.get(a)?.at(h.x + 6, h.y - 18) })
    } else if (this.phase === 'pose') {
      this.wheel.at(l.middle, this.starMiddle)
      this.cast.forEach((a, i) => { const s = this.spot(i); a.sprite.stop(); a.sprite.at(s.x, s.y); a.sprite.scale = s.scale; a.sprite.rot = s.rot })
    }
  }
  /** Fresh foam for a new screen shape; whoever is out already stays out. */
  private relay(): void {
    this.layFoam()
    for (const a of this.cast) if (!this.hidden.has(a)) for (const f of this.puffs) if (this.covers(f, a)) { f.gone = true; f.s.visible = false }
  }
}
