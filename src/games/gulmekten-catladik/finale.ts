import { ease, type Game, type Move, type Pt, type Song, type Sprite } from '../../kit'
import { dist, layout } from './layout'
import { L } from './lines'
import { Nut } from './nut'
import { kernelArt, napkinArt, panArt, throneArt } from './props'
import { P } from './palette'
import { tak } from './sound'
import type { Shop } from './shop'
import type { Stage } from './story'

/** Dede's size when he stands on the counter. */
const BIG = 1.6
const HALAY: Song = { track: 'halay',
  bpm: 126, root: 57, scale: [0, 1, 4, 5, 7, 8, 10], chords: [0, 0, 1, 0, 3, 1, 0, 0], bass: 'x..x..x.', arp: 'x.xxx.xx', kick: 'x..x..x.', hat: '.xx.xx.x', lead: 0.5, vol: 1.5,
  insts: { arp: 'accordion', lead: 'accordion', kick: 'darbuka', hat: 'hat' },
}
/** Steps of the halay per second. */
const BEAT = 2.1

export async function finale(stage: Stage): Promise<void> {
  const { board } = stage
  board.onDrop = () => {}
  stage.shop.jarsAway()
  const kernels = new Kernels(stage.g, stage.shop)
  await openJars(stage, kernels)
  const nuts = lineUp(stage, kernels)
  await makeHimLaugh(stage, nuts)
  await halay(stage, nuts, kernels)
}

// ------------------------------------------------------------------------------------------ the jars

/** The jars jump onto the counter; every tap lets one out. Nothing touched for 3 s: one pops by itself. */
async function openJars({ g, board, shop, talk }: Stage, kernels: Kernels): Promise<void> {
  const t = L.tipi
  shop.jarsOut = true
  board.clearCounter()
  board.hush()
  const left = [0, 1, 2, 3]
  const place = () => shop.jars.forEach((j, i) => { const p = layout(g).finale.jars[i]; j.sprite.at(p.x, p.y); j.sprite.scale = 1.22 })
  shop.jars.forEach((j, i) => {
    const p = layout(g).finale.jars[i]
    j.sprite.toFront()
    void j.sprite.to({ scale: 1.22 }, { d: 0.5, delay: i * 0.12 })
    g.after(i * 0.12, () => void j.sprite.leap(p.x, p.y, { d: 0.55, height: 90 }).then(() => { j.restless = true; g.note('bell', 72 + i * 4, { vol: 0.4 }); g.sfx('thud', { vol: 0.5, pitch: 1.4 }) }))
  })
  kernels.behindJars()
  await g.wait(0.95)
  const stopLayout = g.onLayout(place)
  talk.task(t.jars)
  let untouched = -1.5
  const pop = (i: number) => {
    const k = left.indexOf(i)
    if (k < 0) { void shop.jars[i].sprite.wobble(8); g.sfx('ding', { pitch: 1 + i * 0.1, vol: 0.6 }); return }
    left.splice(k, 1); untouched = 0
    const jar = shop.jars[i], snore = jar.full === 'snore', from = jar.burst(), c = jar.sprite
    if (snore) { g.sfx('horla'); g.after(0.7, () => g.sfx('kavanoz', { pitch: 0.9 })) } else g.sfx('kavanoz', { pitch: 1 + i * 0.07 })
    g.burst(c.x, c.y - 60, { n: 18, shape: ['star', 'paper'], colors: [P.moon, P.lit, P.kernel, '#ff8fa3'], angle: -90, spread: 80, power: 560, size: 20 })
    from.forEach((p, n) => kernels.jump(i * 2 + n, p))
    board.tray.hop(14)
    for (const n of board.seated) { n.watch = { x: c.x, y: c.y }; void n.sprite.hop(18, 0.3) }
  }
  const taps = shop.jars.map((j, i) => { j.sprite.setHit([-54, -62, 108, 122]); return g.tap(j.sprite, () => pop(i)) })
  g.nextMove(() => (left.length ? { tap: shop.jars[left[0]].sprite } : null))
  const stop = g.tick(dt => { untouched = g.input.busy ? 0 : untouched + dt; if (untouched > 3 && left.length) pop(left[0]) })
  await g.until(() => !left.length)
  stop(); stopLayout(); taps.forEach(x => x.off())
  await g.wait(0.9)
}

/** Kernels that got out: they dance on the tray first and on the empty shelf afterwards. */
class Kernels {
  private all: { s: Sprite; i: number }[] = []
  private onShelf = false
  /** 1 = they dance, 0 = they hold their breath. */
  energy = 1
  /** They are small and stand in pairs: each pair is one thing to touch. */
  private pairs: Sprite[]
  constructor(private g: Game, private shop: Shop) {
    this.pairs = [0, 1, 2, 3].map(k => g.add(''))
    this.pairs.forEach((p, k) => {
      g.tap(p, () => this.all.filter(({ i }) => i >> 1 === k).forEach(({ s, i }) => { void s.hop(shop.hush ? 12 : 46, 0.34); if (!shop.hush) g.sfx('chirp', { pitch: 1.15 + i * 0.06, vol: 0.5 }) }))
    })
    g.onLayout(() => { this.all.forEach(k => { const p = this.spot(k.i); k.s.at(p.x, p.y) }); this.placePairs() })
    g.tick(() => this.all.forEach(({ s, i }) => {
      const t = g.clock.now * Math.PI * BEAT + (i % 2) * Math.PI
      s.rot = Math.sin(t) * 11 * this.energy
      s.sy = 1 + Math.cos(t * 2) * 0.07 * this.energy
    }))
  }
  private spot(i: number): Pt {
    const l = layout(this.g)
    return this.onShelf ? l.finale.kernels[i] : l.finale.dancers[i]
  }
  /** Above the tray, but never in the way of a jar. */
  behindJars(): void { for (const p of this.pairs) this.shop.jars[0].sprite.el.before(p.el) }
  private placePairs(): void {
    this.pairs.forEach((p, k) => {
      const a = this.spot(k * 2), b = this.spot(k * 2 + 1), w = Math.abs(a.x - b.x) + 84
      p.at((a.x + b.x) / 2, (a.y + b.y) / 2).setHit([-w / 2, -82, w, 110])
      p.touchable = this.all.some(({ i }) => i >> 1 === k)
    })
  }
  jump(i: number, from: Pt): void {
    const { g } = this, p = this.spot(i), s = g.add(kernelArt('joy'), { x: from.x, y: from.y, inert: true })
    this.all.push({ s, i }); this.placePairs()
    void s.leap(p.x, p.y, { d: 0.62 + (i % 2) * 0.12, height: 200 }).then(() => g.sfx('chirp', { pitch: 1 + i * 0.06, vol: 0.5 }))
  }
  toShelf(): void {
    this.onShelf = true; this.placePairs(); this.pairs.forEach(p => p.toFront())
    this.all.forEach(({ s, i }) => this.g.after(i * 0.05, () => { const p = this.spot(i); s.toFront(); void s.leap(p.x, p.y, { d: 0.6, height: 120 }) }))
  }
  look(mood: 'awake' | 'joy'): void { this.all.forEach(({ s }) => s.draw(kernelArt(mood))) }
  hop(): void { this.all.forEach(({ s, i }) => this.g.after(i * 0.04, () => void s.hop(40, 0.35))) }
}

// ------------------------------------------------------------------------------------------ Dede comes down

interface Guest { nut: Nut; /** 0 or 1: sits on that pan. */ pan: number | null }
/** Whoever stands further back is drawn first. Held ones stay on top. */
function inDepth(g: Game, guests: Guest[]): void {
  const at = (x: Guest) => (x.pan == null ? layout(g).finale.nuts[guests.indexOf(x)] : layout(g).finale.pans[x.pan]).y
  for (const x of [...guests].sort((a, b) => at(a) - at(b))) if (!x.nut.sprite.held) x.nut.sprite.toFront()
}

/** Silence. The nuts climb down, the empty tray ducks behind the counter, and Dede's scales thud onto it. */
function lineUp({ g, board, shop }: Stage, kernels: Kernels): Guest[] {
  kernels.energy = 0
  kernels.look('awake')
  const nuts = board.release()
  // Somebody has to sleep through the biggest laugh of all.
  if (!nuts.some(n => n.kind === 'badem')) {
    const twin = nuts.find((n, i) => nuts.findIndex(m => m.kind === n.kind) < i) ?? nuts[nuts.length - 1], c = twin.sprite
    const badem = new Nut(g, 'badem')
    badem.sprite.at(c.x, c.y)
    nuts.splice(nuts.indexOf(twin), 1)
    nuts.push(badem)
    void c.leap(c.x, g.view.y - 200, { d: 0.6, height: 0 }).then(() => twin.remove())
  }
  // Two walnuts are too wide to stand side by side.
  const wide = nuts.flatMap((n, i) => (n.kind === 'ceviz' ? [i] : []))
  if (wide.length === 2 && wide[1] - wide[0] === 1) { const [n] = nuts.splice(wide[1], 1); nuts.splice(wide[0] > 2 ? 0 : 5, 0, n) }
  const guests: Guest[] = nuts.map(nut => ({ nut, pan: null }))
  const sky = { x: g.W / 2, y: -200 }
  guests.forEach(({ nut }, i) => {
    nut.watch = sky; nut.lean = 0; nut.muffled = false
    nut.feel(0)
    nut.settle(nut.kind === 'badem' ? 'sleep' : 'laugh', 0.5)
    const p = layout(g).finale.nuts[i]
    void nut.sprite.to({ scale: 0.8 }, { d: 0.4, delay: 0.25 + i * 0.06 })
    g.after(0.25 + i * 0.06, () => void nut.sprite.leap(p.x, p.y, { d: 0.5, height: 120 }).then(() => tak(g, nut, 0.5)))
  })
  void board.tray.duck()
  shop.jarsOut = false
  shop.jars.forEach((j, i) => g.after(0.1 + i * 0.06, () => { const p = layout(g).jars[i]; void j.sprite.to({ scale: layout(g).jarScale }, { d: 0.5 }); void j.sprite.leap(p.x, p.y, { d: 0.55, height: 70 }) }))
  g.after(0.2, () => kernels.toShelf())
  return guests
}

/** Beam, chains and pans. The pans hang at the places the layout gives them, lower when somebody sits in one. */
class Pans {
  private beam: Sprite
  private pans: Sprite[]
  /** How far each pan has sunk, and the beam's tilt follows from it. */
  readonly sink = [0, 0]
  /** Somebody sits there: then it is no toy. */
  readonly used = [false, false]
  constructor(private g: Game, before: Sprite, shop: Shop) {
    this.beam = g.add('', { inert: true })
    this.pans = [0, 1].map(() => g.add(panArt(), { hitRect: [-95, -52, 190, 100] }))
    this.pans.forEach((p, i) => g.tap(p, () => {
      void p.wobble(5); if (!shop.hush) g.sfx('ding', { pitch: 0.7 + i * 0.2, vol: 0.7 })
      if (this.used[i] || this.sink[i] > 1) return
      const o = { v: 16 }
      void g.tween(o, { v: 0 }, { d: 0.6, ease: 'elastic', onUpdate: () => { if (!this.used[i]) { this.sink[i] = o.v; this.draw() } } })
    }))
    for (const s of [this.beam, ...this.pans]) before.el.before(s.el)
    g.onLayout(() => this.draw())
    for (const s of [this.beam, ...this.pans]) { s.alpha = 0; void s.to({ alpha: 1 }, { d: 0.25 }) }
  }
  at(i: number): Pt { const p = layout(this.g).finale.pans[i]; return { x: p.x, y: p.y + this.sink[i] } }
  draw(): void {
    const l = layout(this.g).finale, top = l.pans[0].y - 168, mid = l.dede.x
    const end = (i: number) => ({ x: l.pans[i].x, y: top + this.sink[i] * 0.7 }), a = end(0), b = end(1)
    const arm = (e: Pt) => `M${mid} ${top - 34}Q${(mid + e.x) / 2} ${top - 46} ${e.x} ${e.y}`
    const chains = [0, 1].map(i => { const e = end(i), p = this.at(i); return `<path d="M${e.x} ${e.y}L${p.x - 92} ${p.y}M${e.x} ${e.y}L${p.x + 92} ${p.y}" stroke="${P.brassDark}" stroke-width="5" stroke-dasharray="9 5" stroke-linecap="round" fill="none"/>` }).join('')
    this.beam.draw(`${chains}<path d="${arm(a)}${arm(b)}" stroke="#2b2657" opacity=".15" stroke-width="18" fill="none" stroke-linecap="round" transform="translate(2 6)"/><path d="${arm(a)}${arm(b)}" stroke="${P.brass}" stroke-width="18" fill="none" stroke-linecap="round"/><path d="${arm(a)}${arm(b)}" stroke="${P.brassLight}" stroke-width="5" fill="none" stroke-linecap="round" transform="translate(0 -4)"/>${[a, b].map(e => `<circle cx="${e.x}" cy="${e.y}" r="13" fill="${P.brassDark}"/><circle cx="${e.x}" cy="${e.y}" r="6" fill="${P.brassLight}"/>`).join('')}`)
    this.pans.forEach((p, i) => p.at(this.at(i).x, this.at(i).y))
  }
}

// ------------------------------------------------------------------------------------------ ÇAAAT

function seatDede(g: Game, shop: Shop): Pt {
  const l = layout(g), d = l.finale.dede, top = d.y + 56 * BIG
  shop.throne.draw(throneArt((l.counter[0] + 42 - top) / BIG))
  return { x: d.x, y: top }
}
async function makeHimLaugh({ g, shop, talk }: Stage, guests: Guest[]): Promise<void> {
  const { dede, perch } = shop, t = L.tipi
  await g.wait(0.95)
  shop.face()
  shop.dedeDown = true
  const to = seatDede(g, shop)
  perch.toFront()
  perch.scale = BIG
  perch.at(to.x, g.view.y - 260)
  inDepth(g, guests)
  await perch.to({ y: to.y }, { d: 0.38, ease: 'in' })
  g.sfx('thud', { pitch: 0.6 }); g.sfx('bell', { pitch: 0.5, vol: 0.6 })
  void perch.squash(0.14)
  guests.forEach(({ nut }) => void nut.sprite.hop(34, 0.34))
  const pans = new Pans(g, perch, shop)
  dede.sprite.touchable = true

  let won = false
  const place = () => {
    const p = seatDede(g, shop)
    perch.at(p.x, p.y)
    pans.draw()
    guests.forEach((x, i) => { if (x.nut.sprite.held) return; const q = x.pan == null ? layout(g).finale.nuts[i] : onPan(x.pan); x.nut.sprite.at(q.x, q.y); x.nut.sprite.scale = 0.8 })
    inDepth(g, guests)
  }
  const onPan = (k: number): Pt => { const p = pans.at(k); return { x: p.x, y: p.y - 34 } }
  const stopLayout = g.onLayout(place)
  const free = () => [0, 1].filter(k => !guests.some(x => x.pan === k))
  const sit = (k: number, down: boolean) => {
    const from = pans.sink[k], o = { v: from }
    pans.used[k] = down
    void g.tween(o, { v: down ? 26 : 0 }, { d: 0.5, ease: 'elastic', onUpdate: () => {
      pans.sink[k] = o.v; pans.draw()
      for (const x of guests) if (x.pan === k && !x.nut.sprite.held && !g.clock.isTweening(x.nut.sprite)) { const p = onPan(k); x.nut.sprite.at(p.x, p.y) }
    } })
  }
  const back = (x: Guest) => { const i = guests.indexOf(x), p = layout(g).finale.nuts[i]; inDepth(g, guests); void x.nut.sprite.leap(p.x, p.y, { d: 0.45, height: 80 }) }
  const brows = () => { dede.pull = guests.filter(x => x.pan != null && x.nut.kind !== 'badem').length; return dede.pull }

  const drags = guests.map(x => {
    const s = x.nut.sprite
    g.tap(s, () => {
      if (x.nut.mood === 'sleep') { void s.pop(1.1); x.nut.peepEye(); if (!won) talk.remark(L.badem.resting, 6) } else if (shop.hush) x.nut.gasp()
      else { void s.pop(1.1); if (x.nut.mood !== 'laugh') x.nut.settle('laugh'); x.nut.laugh(0.8) }
    })
    return g.drag(s, {
      keep: true, home: false, quiet: true, lift: 1.1,
      // Dropped on Dede himself or on somebody who sits there already, a nut takes the nearest free pan.
      targets: () => {
        const l = layout(g).finale, open = free(), nearest = open.sort((a, b) => dist(l.pans[a], s) - dist(l.pans[b], s))[0]
        return nearest == null ? [] : [...l.pans.map((p, k) => ({ ...p, r: 140, k: open.includes(k) ? k : nearest })), { ...l.dede, r: 150, k: nearest }]
      },
      onGrab: () => {
        g.sfx('grab'); void g.tween(x.nut.body, { lift: 1 }, { d: 0.12 })
        if (x.pan != null) { const k = x.pan; x.pan = null; sit(k, false); dede.pull = -1; dede.feel(brows()) }
      },
      onEnd: () => { void g.tween(x.nut.body, { lift: 0 }, { d: 0.14 }) },
      onMiss: () => { back(x); g.sfx('swish', { vol: 0.5 }) },
      onDrop: tgt => {
        if (won || g.input.frozen) { back(x); return true }
        const k = x.pan = tgt.k as number, p = onPan(k), far = dist(p, s) > 170
        const land = () => { if (x.pan !== k || s.held) return; sit(k, true); tak(g, x.nut); g.sfx('ding', { pitch: 0.7 + k * 0.2 }); void s.squash(0.2); if (x.nut.kind !== 'badem') raise(brows()) }
        void s.to({ scale: 0.8 }, { d: 0.12 })
        if (far) { g.sfx('whoosh', { pitch: 1.2, vol: 0.5 }); void s.leap(p.x, p.y + 20, { d: 0.42, height: 130 }).then(land) } else void s.to({ x: p.x, y: p.y + 20 }, { d: 0.12 }).then(land)
        if (x.nut.kind === 'badem') sendOff(x)
        else {
          x.nut.laugh()
          if (brows() === 2) { won = true; brace() }
        }
        return true
      },
    })
  })
  /** One white eyebrow for each laugh beside him. */
  const raise = (n: number) => {
    shop.face()
    dede.pull = 0; dede.feel(n)
    if (n === 1) { dede.pose.wave = 4; g.tween(dede.pose, { wave: 1.6 }, { d: 1.2 }) }
  }
  /** Badem only makes him yawn. She shuffles off again. */
  const sendOff = (x: Guest) => {
    g.miss(undefined, { quiet: true })
    shop.face()
    void dede.doze(1.1).then(() => { if (!won) { dede.settle('shut'); raise(brows()) } })
    g.after(1.3, () => { if (x.pan == null || x.nut.sprite.held) return; const k = x.pan; x.pan = null; back(x); sit(k, false) })
  }

  /**
   * The last fight has begun: he neither turns his back nor sleeps nor frowns any more, whatever is done to him. Who
   * pokes him now only makes it harder for him.
   */
  const brace = () => {
    shop.face()
    dede.settle('shut', 0.2)
    g.tap(dede.sprite, () => { void dede.sprite.wobble(3); dede.bulge(!shop.hush) })
  }

  talk.task(t.dede)
  const move = (): Move | null => {
    if (won) return null
    const x = guests.find(y => y.pan == null && y.nut.kind !== 'badem' && !y.nut.sprite.held), k = free()[0]
    return x && k != null ? { drag: [x.nut.sprite, layout(g).finale.pans[k]] } : null
  }
  g.nextMove(move)
  await g.until(() => won)
  for (const d of drags) d.enabled = false
  const p = dede.pose
  // He fights it with everything he has.
  talk.tell(L.dede.wont)
  p.eyes = 'open'
  dede.going = 'laugh'
  void g.tween(p, { puff: 0.7, wave: 8, browL: 1.3, browR: 1.3, smile: 0.2 }, { d: 1.5 })
  const shakes = g.every(0.07, () => { dede.body.x = (dede.body.x > 0 ? -1 : 1) * Math.min(9, 2 + p.puff * 8) })
  await g.wait(1.9)
  p.eyes = 'tight'
  shop.hush = true
  void g.tween(p, { puff: 1.25, wave: 10 }, { d: 0.5 })
  void g.tween(dede.body, { sx: 1.07, sy: 1.05 }, { d: 0.5 })
  await g.wait(0.7)
  // The shop holds its breath.
  shakes(); dede.body.x = 0
  p.eyes = 'open'; p.wave = 0; p.lidL = p.lidR = -0.1
  for (const x of guests) { if (x.nut.kind !== 'badem') { x.nut.settle('shut', 0.1); void g.tween(x.nut.pose, { browL: 1, browR: 1, smile: -0.1 }, { d: 0.12 }) } x.nut.watch = layout(g).finale.dede }
  await g.wait(1.4)
  stopLayout()
  burst(g, shop)
  g.onLayout(place)
}

function burst(g: Game, shop: Shop): void {
  const { dede, perch } = shop, p = dede.pose, c = layout(g).finale.dede
  g.progress(5, 5)
  shop.hush = false
  shop.faceNow()
  g.tap(dede.sprite, () => { void dede.sprite.pop(1.05); dede.laugh(0.5) })
  dede.going = null; dede.mood = 'laugh'
  p.eyes = 'joy'
  for (const d of [0, 0.05, 0.11]) { g.noise({ type: 'highpass', from: 1500 - d * 6000, dur: 0.06, vol: 0.35, delay: d }); g.tone({ wave: 'square', from: 1500, to: 200, dur: 0.07, vol: 0.18, delay: d }) }
  g.sfx('crunch', { pitch: 0.5 }); g.sfx('thud', { pitch: 0.5 }); g.sfx('dev')
  void g.tween(p, { open: 1, puff: 0, lidL: 0, lidR: 0, smile: 1 }, { d: 0.8, ease: t => (t >= 1 ? 1 : ease.elastic(t) * 1.02) })
  dede.body.sy = 1.2; dede.body.sx = 0.9
  void g.tween(dede.body, { sx: 1, sy: 1 }, { d: 0.9, ease: 'elastic' })
  // His eyebrows shoot up and land upside down: now he looks delighted.
  p.browL = p.browR = 4.2
  void g.tween(p, { browL: 5.5, browR: 5.5 }, { d: 0.3 }).then(() => { p.flip = 1; void g.tween(p, { browL: 0.7, browR: 0.7 }, { d: 0.6, ease: 'bounce' }) })
  void perch.squash(0.18)
  g.fx.ring(c.x, c.y, 420, P.lit, 0.7); g.fx.ring(c.x, c.y, 260, '#ffffff', 0.5)
  g.burst(c.x, c.y, { n: 46, shape: ['paper', 'star'], colors: ['#b08a5e', '#eccb95', P.moon, P.scarf, P.kernel, '#ffffff'], power: 900, size: 24, life: 1.5 })
  // The bang rings every jar.
  shop.jars.forEach((j, i) => g.after(0.1 + i * 0.09, () => { void j.sprite.wobble(16); g.note('bell', [84, 88, 91, 96][i], { vol: 0.45 }) }))
}

// ------------------------------------------------------------------------------------------ halay

/** Everybody dances in a row; whoever is touched takes the napkin and leads. Each tap makes it longer. */
async function halay({ g, shop, talk }: Stage, guests: Guest[], kernels: Kernels): Promise<void> {
  const dancers = guests.filter(x => x.nut.kind !== 'badem'), badem = guests.find(x => x.nut.kind === 'badem')!.nut
  g.after(0.75, () => talk.tell(L.dede.relief))
  await g.wait(0.35)
  kernels.look('joy'); kernels.energy = 1.5; kernels.hop()
  for (const x of guests) x.pan = null
  inDepth(g, guests)
  dancers.forEach((x, i) => {
    const p = layout(g).finale.nuts[guests.indexOf(x)]
    g.after(i * 0.07, () => { x.nut.settle('laugh'); x.nut.laugh(0.6); void x.nut.sprite.leap(p.x, p.y, { d: 0.5, height: 130 }) })
  })
  await g.wait(0.9)
  g.music(HALAY)
  let left = 8, danced = 0, leader: Nut = dancers[dancers.length - 1].nut
  const napkin = g.add(napkinArt(), { inert: true }), started = g.clock.now
  g.onLayout(() => napkin.toFront())
  napkin.scale = 0.1; void napkin.to({ scale: 1 }, { d: 0.3, ease: 'back' })
  /** Where the leader holds it. */
  const hand = (): Pt => ({ x: leader.sprite.x + 50, y: leader.sprite.y - 48 - Math.abs(Math.sin((g.clock.now - started) * Math.PI * BEAT)) * 16 })
  const fly = { t: 1, x: hand().x, y: hand().y }
  const stop = g.tick(() => {
    const t = (g.clock.now - started) * Math.PI * BEAT
    dancers.forEach(({ nut }, i) => {
      // Two steps to the right, one kick: the whole row moves as one.
      const phase = Math.sin(t), lead = nut === leader ? 1.5 : 1
      nut.body.y = -Math.abs(phase) * 24 * lead; nut.body.x = Math.sin(t * 0.5) * 26; nut.body.rot = Math.sin(t * 0.5 + i * 0.1) * 11 * lead
    })
    shop.dede.body.rot = Math.sin(t * 0.5) * 5; shop.dede.body.y = -Math.abs(Math.sin(t)) * 7
    const h = hand()
    napkin.at(fly.x + (h.x - fly.x) * fly.t, fly.y + (h.y - fly.y) * fly.t - Math.sin(fly.t * Math.PI) * 70)
    napkin.rot = Math.sin(t * 2) * 26
  })
  const takeLead = (n: Nut) => {
    left = Math.min(25 - danced, left + 3)
    g.sfx('pop', { pitch: 1.3 }); g.note('darbuka', 'A3', { vol: 0.8 }); g.note('darbuka', 'E4', { vol: 0.6, delay: 0.12 })
    void n.sprite.pop(1.25)
    n.laugh(0.5)
    g.burst(n.sprite.x, n.sprite.y - 50, { n: 6, shape: 'note', colors: [P.scarf, P.moon, '#ffffff'], angle: -90, spread: 90, power: 320, gravity: 200, size: 24 })
    if (leader === n || n.kind === 'dede') return
    leader = n; fly.x = napkin.x; fly.y = napkin.y; fly.t = 0
    void g.tween(fly, { t: 1 }, { d: 0.35, ease: 'inOut' })
  }
  dancers.forEach(({ nut }) => g.tap(nut.sprite, () => takeLead(nut)))
  g.tap(shop.dede.sprite, () => { shop.dede.laugh(0.5); takeLead(shop.dede) })
  let next = 0
  g.nextMove(() => (left > 0.8 ? { tap: dancers[next % dancers.length].nut.sprite } : null))
  const turns = g.every(1.2, () => { next++ })
  const clock = g.tick(dt => { left -= dt; danced += dt })
  await g.until(() => left <= 0)
  clock(); turns(); stop()
  g.nextMove(() => null)
  // And who slept through all of it?
  g.music(null)
  for (const { nut } of dancers) { void g.tween(nut.body, { x: 0, y: 0, rot: 0 }, { d: 0.2 }); nut.watch = badem.sprite }
  await g.wait(0.35)
  g.tween(badem.pose, { lidR: 0.1 }, { d: 0.35 })
  void badem.sprite.to({ scale: 1.05, y: badem.sprite.y - (g.portrait ? 38 : 0) }, { d: 0.3, ease: 'back' }) // Clear of the row in front.
  badem.sprite.toFront()
  talk.tell(L.badem.whoSlammed)
  await g.wait(1.9)
  for (const { nut } of dancers) { nut.laugh(0.8); void nut.sprite.hop(40, 0.4) }
  kernels.hop()
  await g.wait(0.35)
}
