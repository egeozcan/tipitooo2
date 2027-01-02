import type { Move, Pt, Sprite } from '../../kit'
import { L } from './lines'
import { LUMPS, type LumpId } from './lumps'
import { moveOf, sing } from './moves'
import { fromBehind, sitter } from './nuriye'
import type { Play } from './play'
import { bigQuilt } from './quilt'
import type { Lump } from './shelf'
import { RANK } from './speech'

const BEAT = 0.5
/** Seconds until she makes up her own mind where to sit. */
const PATIENCE = 11.5

/**
 * Where the last scene takes place. First everybody stands in a `row`; once she sits, she has the middle and
 * the others sit `beside` her. In the end all of them come up by `rise` while the huge quilt covers their feet.
 */
const stageOf = (p: Play) => p.g.pos(
  { row: 694, first: 238, gap: 113, size: 1.18, seat: 668, lady: 650, big: 1.42, cx: 500, beside: [196, 330, 670, 804], rise: 76, hem: 604, pamuk: 74 },
  { row: 872, first: 68, gap: 113, size: 1.1, seat: 846, lady: 826, big: 1.3, cx: 350, beside: [64, 166, 536, 638], rise: 96, hem: 762, pamuk: 118 },
)

/** The mattress has gone. She falls (that is `onFloor`), wakes up, and needs somewhere to sit. */
export async function finale(p: Play, dir: number, tune: readonly LumpId[], onFloor: () => void): Promise<void> {
  const line = [...tune].reverse(), order = [...line, ...LUMPS.filter(x => !line.includes(x))]
  p.hint = () => null
  p.onHer = () => {}
  p.close()
  // There is no mattress left that Tipi could ask for.
  void p.g.instruct('', { silent: true })
  await crash(p, dir, onFloor)

  const row = new Row(p, order)
  p.pick = at => row.touch(at)
  await row.gather()
  await row.march()
  const seat = await choose(p, row)
  await sitDown(p, row, seat)
  await tuckIn(p, row)
}

/** Whoosh goes the mattress; for a moment nothing happens. Then the quilts shoot out, and she comes down. */
async function crash(p: Play, dir: number, onFloor: () => void): Promise<void> {
  const { g, tower } = p, left = tower.floors.length
  const down = new Promise<void>(done => { tower.onLand = (_n, _fall, y) => { if (!tower.floors.length) { p.puff(9, 700, y); done() } } })
  p.bed.shoot(dir)
  g.sfx('whoosh'); g.noise({ from: 1200, to: 5200, dur: 0.3, vol: 0.3, q: 1 })
  p.beat.hush()
  tower.still = true
  tower.toss(left ? 24 : 190, left ? 0.5 + left * 0.12 : 0.42)
  if (left) await g.wait(0.4)
  for (let i = 0; tower.floors.length; i++) {
    p.launch(tower.floors[0], i % 2 ? -1 : 1, true)
    await g.wait(0.12)
  }
  await down
  tower.onLand = () => {}
  tower.her.hush()
  p.storkLeaves()
  onFloor()
  g.tone({ from: 95, to: 30, dur: 0.7, vol: 0.35 })
  for (const s of [-1, 1]) g.burst(p.lay.cx + s * 160, p.lay.bed.top, { n: 14, colors: ['#FFF9EE', '#EBDDEC'], shape: 'dot', power: 420, angle: -90, spread: 150, size: 30, gravity: 60, life: 1.3 })
  p.pamuk.look('wow')
  for (const l of p.shelf.here) { p.shelf.look(l, 'wow'); void l.sprite.hop(30) }
  await g.wait(0.6)
  p.speech.say(RANK.sleep, L.nuriye.there, { force: true })
  await g.wait(0.6)
}

/** The six of them in a row in front, flat as pides. */
class Row {
  readonly lumps: Lump[]
  private open: ((l: Lump) => void) | null = null
  /** Set while she sits on somebody. */
  seated: Lump | null = null
  lady: Sprite | null = null
  constructor(private p: Play, order: readonly LumpId[]) {
    this.lumps = order.map(id => p.shelf.get(id))
    p.g.onLayout(() => { for (const l of this.lumps) if (l.sprite.data.lined) this.stand(l) })
  }
  /** How far everybody has come up for the huge quilt, 0 … 1. */
  readonly up = { t: 0 }
  spot(l: Lump): Pt {
    const s = stageOf(this.p), rest = this.lumps.filter(x => x !== this.seated), i = rest.indexOf(l)
    if (!this.seated) return { x: s.first + this.lumps.indexOf(l) * s.gap, y: s.row }
    return { x: s.beside[i], y: s.row - this.up.t * s.rise }
  }
  /** She hugs one of them like a teddy. */
  get teddy(): Lump | null { return this.seated && this.lumps.filter(x => x !== this.seated)[4] }
  /** How big they are here; `tall` = 1 when they stretch, less when they are flat. */
  size(tall = 0.66): { sx: number; sy: number } { const { size } = stageOf(this.p); return { sx: size, sy: size * tall } }
  stand(l: Lump): void {
    const q = this.spot(l), s = l.sprite, k = this.size(0.66 + this.up.t * 0.34)
    s.stop(); s.at(q.x, q.y); s.rot = 0; s.sx = k.sx; s.sy = k.sy
  }
  async gather(): Promise<void> {
    const { g, shelf } = this.p
    await Promise.all(this.lumps.map(async (l, i) => {
      await g.wait(i * 0.07)
      l.where = 'flying'
      l.sprite.toFront(); shelf.look(l, 'happy')
      void l.sprite.to(this.size(), { d: 0.4 })
      const q = this.spot(l)
      await l.sprite.leap(q.x, q.y, { d: 0.42, height: 110 })
      g.sfx('tap', { pitch: 0.7 + i * 0.1 })
      l.sprite.data.lined = true
      // The screen may have been turned while they were in the air.
      this.stand(l)
    }))
  }
  /** Eight beats on the spot: everybody plays a solo in tower order, and all together at the end. */
  async march(): Promise<void> {
    const { g, shelf } = this.p
    let turn = 0
    // They answer to taps all the while, but nobody has to be told so.
    g.hintAfter = Infinity
    this.p.hint = () => ({ tap: { x: this.lumps[turn].sprite.x, y: this.lumps[turn].sprite.y - 30 } })
    for (let b = 0; b < 8; b++) {
      turn = b % 6
      const solo = b < 6 ? this.lumps[b] : null
      g.note(b % 2 ? 'snare' : 'kick', 60, { vol: 0.35 }); g.note('hat', 60, { vol: 0.25, delay: BEAT / 2 })
      for (const l of this.lumps) {
        const star = !solo || l === solo
        if (star) { sing(g, l.id, { full: !!solo, vol: solo ? 0.55 : 0.4 }); shelf.look(l, 'joy') } else if (l.mood === 'joy') shelf.look(l, 'smile')
        void l.sprite.hop(star ? 58 : 12, 0.38)
        void l.sprite.to({ rot: (b + this.lumps.indexOf(l)) % 2 ? 7 : -7 }, { d: 0.12 })
      }
      await g.wait(BEAT)
    }
    this.p.hint = () => null
    for (const l of this.lumps) void l.sprite.to({ rot: 0 }, { d: 0.15 })
  }
  freeze(): void { for (const l of this.lumps) { this.p.shelf.look(l, 'wow'); void l.sprite.squash(-0.12) } }
  /** Wait until the child has tapped somebody. */
  pickOne(): Promise<Lump> { return new Promise(res => { this.open = l => { this.open = null; res(l) } }) }
  take(l: Lump): void { this.open?.(l) }
  touch(at: Pt): object | null {
    const l = this.lumps.find(x => x.sprite.data.lined && Math.abs(x.sprite.x - at.x) < 60 && at.y > x.sprite.y - 118 && at.y < x.sprite.y + 40)
    if (l) {
      if (this.open) this.open(l)
      else { void l.sprite.hop(34, 0.36); sing(this.p.g, l.id, { full: true, vol: 0.45 }); this.p.shelf.flash(l, 'joy', 0.6) }
      return {}
    }
    const s = this.lady
    if (s && Math.abs(at.x - s.x) < 130 && at.y > s.y - 280 && at.y < s.y + 20) { void s.wobble(5); this.p.g.sfx('boing', { pitch: 0.7, vol: 0.6 }); return {} }
    return null
  }
}

/** She gets up and backs towards them, bottom first. Somebody is going to be sat on. */
async function choose(p: Play, row: Row): Promise<Lump> {
  const { g, tower } = p
  row.freeze()
  tower.her.peep()
  g.sfx('pop', { pitch: 1.6 })
  p.speech.say(RANK.sleep, L.nuriye.slept, { force: true })
  await g.wait(0.9)
  const s = stageOf(p), lady = g.add(fromBehind(), { parent: p.floor, x: s.cx, y: s.lady - 34, scale: 0.9 })
  row.lady = lady
  tower.group.visible = false
  void lady.squash(-0.25)
  g.sfx('slideUp', { pitch: 0.7, vol: 0.6 })
  let t = 0, stay = false
  const aim = { x: s.cx }
  const sway = g.tick(dt => {
    t += dt
    const now = stageOf(p), near = Math.min(1, t / 1.3)
    if (stay) return
    aim.x = now.cx + Math.sin(Math.max(0, t - 1.3) * 0.9) * g.pos(190, 110)
    // Beep, beep, beep: small steps backwards, a swing of the hips with each.
    lady.at(aim.x, now.lady - 34 + near * 34 - Math.abs(Math.sin(t * 6)) * 5); lady.scale = 0.9 + near * (now.big - 0.9); lady.rot = Math.sin(t * 6) * 3.5
  })
  await g.wait(1.1)
  for (const [i, l] of row.lumps.entries()) g.after(i * 0.05, () => { p.shelf.look(l, 'sad'); void l.sprite.squash(0.3) })
  g.sfx('bubble', { pitch: 0.6 })
  p.speech.task(L.tipi.seat)
  const trombone = row.lumps.find(l => l.id === 'trombone')!
  g.hintAfter = 4.5
  p.idle = 0
  p.hint = (): Move => ({ tap: { x: trombone.sprite.x, y: trombone.sprite.y - 56 } })
  const own = g.tick(() => { if (p.idle > PATIENCE) row.take(g.rnd.pick(row.lumps)) })
  const seat = await row.pickOne()
  own(); stay = true; sway()
  p.hint = () => null
  return seat
}

/** Hop, and down she goes. */
async function sitDown(p: Play, row: Row, seat: Lump): Promise<void> {
  const { g } = p, lady = row.lady!, s = stageOf(p)
  row.seated = seat
  p.shelf.look(seat, 'wow')
  g.sfx('slideDown', { pitch: 1.2, vol: 0.7 })
  seat.sprite.data.lined = false
  void seat.sprite.to({ x: s.cx, y: s.seat }, { d: 0.34 })
  const teddy = row.teddy!
  teddy.sprite.data.lined = false
  // The others jump aside.
  for (const l of row.lumps) if (l !== seat && l !== teddy) { const q = row.spot(l); void l.sprite.leap(q.x, q.y, { d: 0.4, height: 60 }) }
  void lady.to({ rot: 0 }, { d: 0.2 })
  await lady.leap(s.cx, s.seat - 26, { d: 0.44, height: 150 })
  lady.draw(sitter()); lady.scale = s.big
  seat.sprite.stop(); seat.sprite.toFront()
  void lady.squash(0.42)
  // The big moment.
  if (seat.id === 'trombone') g.sfx('vooort'); else { sing(g, seat.id, { full: true, vol: 0.9 }); g.sfx('vooort', { pitch: 1.3, vol: 0.4 }) }
  g.tone({ from: 120, to: 38, dur: 0.4, vol: 0.35 })
  g.burst(s.cx, s.seat - 20, { n: 24, shape: ['note', 'star', 'dot'], power: 560, angle: -90, spread: 170, size: 20 })
  for (const l of row.lumps) if (l !== seat && l !== teddy) { p.shelf.look(l, 'joy'); void l.sprite.hop(70, 0.5) }
  p.pamuk.look('joy')
  snoreOn(p, row, seat, teddy)
  await g.wait(1.9)
  p.speech.task(L.tipi.again)
  const heard = new Set(g.load<LumpId[]>('snores', [])), before = heard.size
  heard.add(seat.id)
  g.save('snores', [...heard])
  // Secret: all six have been sat on.
  if (heard.size === LUMPS.length && before < heard.size) { g.sfx('magic'); g.burst(s.cx, s.seat - 260, { n: 30, shape: 'star', power: 420, life: 1.6, gravity: 120 }) }
}
/** Asleep again already. Her snore comes out of whoever she sits on, and rocks her in their own way. */
function snoreOn(p: Play, row: Row, seat: Lump, teddy: Lump): void {
  const { g, beat } = p, lady = row.lady!
  let since = 0
  const snore = (b: number) => {
    if (b === 0) { g.sfx('hor', { vol: 0.35 }); sing(g, seat.id, { full: true, vol: 0.5 }) }
    if (b === 2) { g.sfx('pis', { vol: 0.35 }); g.burst(seat.sprite.x + 90, seat.sprite.y - 40, { n: 4, shape: 'note', power: 190, angle: -60, spread: 60, gravity: -80, life: 1.3, size: 22 }) }
  }
  // The first snore starts a moment after the bump, on a bar line of its own.
  g.after(0.8, () => {
    beat.now = 0
    beat.on(snore); beat.play(); snore(0)
    p.shelf.look(seat, 'sleepy'); p.shelf.look(teddy, 'sleepy')
    for (const l of row.lumps) p.shelf.look(l, 'sleepy')
  })
  g.tick(dt => {
    since += dt
    const s = stageOf(p), live = Math.min(1, Math.max(0, since - 0.8)), t = beat.t, m = moveOf(seat.id, t), y = s.seat - row.up.t * s.rise
    const puff = live * Math.max(0, Math.sin((Math.min(2, t) / 2) * Math.PI)), hug = Math.min(1, since * 3)
    seat.sprite.at(s.cx, y); seat.sprite.rot = 0
    seat.sprite.sx = s.size * 1.75 * (1 + puff * 0.08); seat.sprite.sy = s.size * 0.42 * (1 + puff * 0.4)
    lady.at(s.cx + m.x * live, y - 26 - puff * 14 - m.y * live * 0.8); lady.rot = m.r * live * 1.5; lady.scale = s.big
    lady.$('.snore')?.setAttribute('transform', `translate(0 20) scale(${(0.7 + puff * 0.7).toFixed(3)}) translate(0 -20)`)
    lady.$('.belly')?.setAttribute('transform', `scale(1 ${(1 + puff * 0.05).toFixed(3)})`)
    // The teddy hops into her lap and rides up and down with her.
    const x = lady.x + Math.sin((lady.rot * Math.PI) / 180) * 70, lap = lady.y - 20 * s.big, k = s.size * 0.86, w = teddy.sprite
    w.at(w.x + (x - w.x) * hug, w.y + (lap - w.y) * hug); w.rot = lady.rot; w.sx = k; w.sy = k * (0.92 + puff * 0.1)
  })
}

/** One quilt is big enough for all of them. */
async function tuckIn(p: Play, row: Row): Promise<void> {
  const { g, pamuk } = p, quilt = g.add('', { layer: 'front' }), width = () => g.view.w + 320
  g.onLayout(() => { const s = stageOf(p); quilt.draw(bigQuilt(width(), g.view.y + g.view.h - s.hem + 80)); quilt.at(s.cx + (1 - row.up.t) * (width() + 40), s.hem) })
  pamuk.busy = true
  for (const x of pamuk.scatter()) void x.sprite.to({ x: g.view.x + g.view.w + 200, rot: 60 }, { d: 0.4, ease: 'in' }).then(() => x.sprite.remove())
  pamuk.look('joy', 'push')
  g.sfx('whoosh'); g.sfx('zip', { vol: 0.5 })
  // He runs across with its corner; everybody stretches up to look out over the hem.
  const from = pamuk.body.x
  await g.tween(row.up, { t: 1 }, {
    d: 1.15, ease: 'inOut', onUpdate: () => {
      const s = stageOf(p), t = row.up.t
      quilt.at(s.cx + (1 - t) * (width() + 40), s.hem + Math.sin(t * Math.PI) * -26)
      pamuk.body.at(from + (s.pamuk - from) * t, s.row - s.rise * t - Math.abs(Math.sin(t * 18)) * 12 * (1 - t))
      pamuk.body.rot = -7 * (1 - t)
      for (const l of row.lumps) if (l.sprite.data.lined) row.stand(l)
    },
  })
  pamuk.look('sleepy', 'slurp')
  for (const l of row.lumps) if (l.sprite.data.lined) void l.sprite.squash(-0.14)
  g.sfx('squish', { pitch: 0.6, vol: 0.5 })
  g.onLayout(() => pamuk.body.at(stageOf(p).pamuk, stageOf(p).row - stageOf(p).rise))
  await g.wait(1.6)
}
