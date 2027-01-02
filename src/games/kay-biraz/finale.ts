import type { Sprite } from '../../kit'
import { Guest } from './actors'
import { Photographer } from './album'
import { doily, flowerAt, sofaSize } from './art'
import type { House, Step } from './house'
import { L } from './lines'
import type { Guests } from './mixes'
import { DECK, seatsOf, type Expression, type Kind } from './people'
import { waiting } from './rounds'
import { wheeze } from './visits'

/** A tap on somebody goes one further in this list. */
const FACES: Expression[] = [{ mood: 'joy' }, { mood: 'wow' }, { mood: 'cheeky' }, { mood: 'yum', hat: true }]
const PUSH = 70

/** Babaanne has no seat; then the cushions are counted, a photo is taken, and the sofa claps shut. */
export async function finale(h: House): Promise<void> {
  await seatBabaanne(h)
  await countCushions(h)
  await firstPhoto(h)
  await family(h)
}

async function seatBabaanne(h: House): Promise<void> {
  const { g, sofa, room } = h
  h.begin(L.babaanne.where)
  room.babaFace('wow', 2.5)
  h.touched()
  let came = false
  h.scene = { max: () => h.taken + 1, jammed: () => came, next: () => (sofa.n === h.taken && !came ? h.armStep(1, L.tipi.handover) : null), hintAfter: () => 4, bell: () => h.pokeBell() }
  // A cushion that is already free will do.
  while (sofa.n <= h.taken) await g.wait(0.03)
  came = true
  sofa.letGo()
  await g.wait(0.15)
  const spare = sofa.n - h.taken - 1
  if (spare > 0) { sofa.shut(h.taken + 1); h.snd.click(h.taken + 1); h.placeZones() }
  const b = new Guest(g, sofa.people, 'babaanne')
  b.place({ x: h.lay.baba.x, y: h.lay.baba.y, sx: h.lay.baba.s })
  room.baba.visible = false
  h.seated.push(b); h.arrange(); h.placeZones()
  b.express({ mood: 'joy' })
  g.sfx('whoosh')
  h.airborne = true
  await b.fly(() => h.poseOf(b), { d: 0.6, height: 150 })
  h.airborne = false
  h.snd.cuk(); h.snd.puf()
  void sofa.arm.wobble(5)
  h.seated.forEach(p => void p.sp.squash(p === b ? 0.35 : 0.15))
  await g.wait(0.35)
}

/** All legs go up and bare the cushion fronts. Touched in any order, each gets the next number. */
async function countCushions(h: House): Promise<void> {
  const { g, sofa, voice } = h, total = h.taken, counted = new Set<number>(), waitingLine: number[] = []
  h.airborne = false
  voice.line(L.babaanne.feet)
  h.seated.forEach((p, i) => g.after(i * 0.05, () => { p.legsUp(true); void p.fly(() => h.poseOf(p), { d: 0.28, height: 12, soft: true }); p.express({ mood: 'happy' }); void p.sp.squash(-0.12); g.sfx('boing', { pitch: 1.1 + i * 0.05, vol: 0.35 }) }))
  const front = (i: number) => ({ x: sofa.cushionX(i), y: h.lay.feet - flowerAt(sofaSize(h.lay)).up })
  const blank = () => Array.from({ length: total }, (_, i) => i).filter(i => !counted.has(i) && !waitingLine.includes(i))
  h.scene = {
    jammed: () => true, sweep: () => true, hintAfter: () => 4,
    next: () => { const i = blank()[0]; return i === undefined ? null : { move: { tap: front(i) }, say: L.tipi.count } },
    // Every touch is answered at once: its flower lights up. The puffs and numerals follow the voice, see below.
    seat: (i, who) => {
      const both = who?.seats === 2 ? [i, ...[who.seat, who.seat + 1].filter(j => j !== i)] : [i]
      for (const j of both.filter(j => blank().includes(j))) { waitingLine.push(j); sofa.number(j, 0) }
      sofa.bounceCushion(i); h.snd.seat(i + 1, 0.25); who?.wiggleFeet()
      return true
    },
    tipi: () => blank().forEach((i, k) => g.after(k * 0.08, () => void sofa.unit(i)?.pop(1.05))),
  }
  h.touched()
  let asked = false, nudge = g.clock.now + 2
  while (counted.size < total) {
    const i = waitingLine.shift()
    if (i === undefined) {
      if (!asked && h.still > 3 && !voice.talking && !h.reading) { asked = true; voice.line(L.tipi.count) }
      if (g.clock.now > nudge) { nudge = g.clock.now + 1.6; const b = blank(); if (b.length) void sofa.unit(g.rnd.pick(b)).wobble(1.6) }
      await g.wait(0.04)
      continue
    }
    counted.add(i)
    const n = counted.size, sitter = h.seated.find(p => i >= p.seat && i < p.seat + p.seats)
    sofa.number(i, n); sofa.bounceCushion(i)
    h.snd.seat(n, 0.65); h.snd.puf()
    g.burst(front(i).x, front(i).y, { n: 6, shape: 'dot', colors: ['#FFF8EC', '#F2C65C'], power: 170, size: 10, life: 0.5, gravity: 200 })
    voice.count(n, { brisk: true })
    sitter?.wiggleFeet(); void sitter?.sp.hop(16, 0.28)
    sitter?.express({ mood: 'joy' })
    // The wave trails a fast finger, two cushions a second and none left out. Only the last number is heard to its end.
    await g.wait(0.42)
    for (let t = 0.42; voice.counting && t < (n === total ? 1.6 : waitingLine.length ? 0.5 : 1.2); t += 0.03) await g.wait(0.03)
  }
  h.scene = { next: () => null, jammed: () => true, sweep: () => true }
  await g.wait(0.3)
  h.snd.cuk()
  // Coming down, feet and skirt would hide half of every numeral: the flowers return, and the total stands alone for a moment.
  for (let i = 0; i < total; i++) sofa.number(i, null)
  h.popNumeral(total)
  h.seated.forEach((p, i) => { p.legsUp(false); void p.fly(() => h.poseOf(p), { d: 0.28, height: 0 }); void p.sp.hop(40, 0.45); h.snd.seat(i + 1, 0.3, i * 0.05) })
  await g.wait(0.4)
}

async function firstPhoto(h: House): Promise<void> {
  const { g, room, voice } = h, camera = new Photographer(h)
  h.photographer = camera
  room.growCamera(true); h.placeZones()
  lookAtCamera(h)
  voice.line(L.tipi.photo)
  h.touched()
  let taken = false
  h.scene = {
    jammed: () => { room.hopCamera(); return true }, sweep: () => true, hintAfter: () => 4,
    camera: () => { taken = true; camera.snap() },
    seat: (_i, who) => who ? pullFace(h, who) : false,
    next: () => (taken ? null : h.tapOn('camera', L.tipi.photo)),
    tipi: () => room.hopCamera(),
  }
  const wave = g.every(2.4, () => { if (!taken && h.still > 1.2) room.hopCamera() })
  while (!taken) await g.wait(0.04)
  wave()
}
function lookAtCamera(h: House): void {
  for (const p of h.seated) p.express({ mood: 'happy', look: [Math.max(-1, Math.min(1, (h.lay.photo.x - p.sp.x) / 260)), -0.9] })
}
function pullFace(h: House, who: Guest): boolean {
  const k = (who.sp.data.face = ((who.sp.data.face ?? -1) + 1) % FACES.length)
  who.express(FACES[k])
  who.hop(22, 0.3)
  h.sofa.bounceCushion(who.seat)
  h.snd.seat(who.seat + 1, 0.5)
  h.greet(who.kind)
  return true
}

/** Everybody fits: faces, camera and slam are live, for as long as the child likes. Then the encore, until Dede gets his doily. */
async function family(h: House): Promise<void> {
  const { g, voice } = h
  let slams = 0
  // Two of them show what can be done now, unless the child has already gone on.
  g.after(1.4, () => {
    if (slams || h.reading) return
    voice.line(L.tipi.faces)
    h.seated.slice(0, 2).forEach((p, i) => g.after(0.3 + i * 0.5, () => { if (!slams) pullFace(h, p) }))
  })
  await playWithFamily(h, slams)
  for (;;) {
    await slam(h, ++slams)
    if (await alone(h, slams)) return
    await playWithFamily(h, slams)
  }
}

/** Resolves when the arm has been pushed home. */
async function playWithFamily(h: House, slams: number): Promise<void> {
  const { g, room, voice, sofa } = h
  h.touched()
  let pushed = false, told = false
  h.scene = {
    ...waiting(h),
    sweep: () => h.way === 0,
    seat: (_i, who) => h.way === 0 && who ? pullFace(h, who) : false,
    camera: () => { if (h.way === 0) h.photographer?.snap() },
    // Before the first slam the arm goes nowhere but home.
    max: slams ? undefined : () => h.taken,
    push: dx => { if (!pushed && dx < -PUSH) pushed = true; return pushed },
    tapArm: () => { if (h.way) return false; sofa.jog(-1); h.snd.puf(); return true },
    next: () => (pushed || h.airborne ? null : h.way ? h.armStep(h.way, h.explain()) : { move: { drag: [arm(h, 0), arm(h, -PUSH * 1.5)] }, say: L.tipi.push }),
    hintAfter: () => (h.way ? 4 : told ? 17 : 10),
    hinted: () => { if (!told && !h.way) { told = true; voice.line(L.tipi.push) } },
    tipi: () => sofa.jog(-1),
  }
  while (!pushed) {
    await g.wait(0.03)
    if (h.way) { await h.untilItFits(); fits(h) }
  }
  room.growCamera(false)
}
const arm = (h: House, dx: number) => ({ x: h.sofa.armX + dx, y: h.lay.feet - h.lay.arm.h * 0.42 })
/** Somebody has pulled the family straight in the encore: tea at once, and on with the game. */
function fits(h: House): void {
  h.snd.cuk(); h.faces()
  h.seated.forEach(p => { p.pour(1); void p.sp.squash(0.15) })
  h.voice.line(L.tipi.repaired)
  h.room.growCamera(true); h.placeZones()
  h.g.after(0.6, () => { if (!h.way) lookAtCamera(h) })
}

/** The sofa claps shut and fires everybody out of the door; the tea stays level. */
async function slam(h: House, slams: number): Promise<void> {
  const { g, room, voice, sofa } = h, l = h.lay, family = [...h.seated]
  h.scene = { next: () => null }
  h.airborne = true
  h.touched()
  // From here on everything is a bonus, and the child may leave whenever she likes: the sticker is hers.
  if (slams === 1) g.earn()
  h.photographer?.file()
  if (h.dede.where !== 'pouf') h.sendDede('pouf')
  room.swing(true)
  wheeze(h)
  g.sfx('firla')
  g.tone({ from: 300, to: 1500, dur: 0.7, vol: 0.16, vib: [9, 0.05] })
  h.seated = []
  const gap = Math.min(0.07, 0.6 / family.length)
  await Promise.all([...family].reverse().map(async (p, i) => {
    p.legsUp(false); p.pour(1, 0.05)
    p.express({ mood: i % 3 === 1 ? 'wow' : 'joy' })
    p.sp.toFront()
    const out = { x: l.door.x + l.door.w * 0.5, y: l.floor - 70 * l.scale, sx: l.scale * 0.5 }
    await p.fly(() => out, { d: 0.95, height: l.portrait ? 300 : 210, spin: (i % 2 ? 1 : -1) * (1 + (i % 3 === 0 ? 1 : 0)), delay: 0.05 + i * gap })
    g.sfx('pop', { pitch: 1.2 + i * 0.06, vol: 0.5 })
    p.leave()
  }))
  h.outside = family.map(p => p.kind)
  h.shutDoor()
  void room.camera.shake(4)
  g.burst(l.door.x + l.door.w / 2, l.floor, { n: 14, shape: ['paper', 'dot'], colors: ['#FFF8EC', '#F2C65C'], power: 260, angle: -90, spread: 160 })
  for (const k of h.outside) room.arrive(k)
  room.toast()
  h.resize(3)
  h.airborne = false
  if (slams === 1) voice.line(L.tipi.slam)
  g.after(0.25, () => {
    if (h.doorOpen) return
    h.sendDede('sofa', { d: 0.6, height: 130 })
    g.after(0.6, () => { h.snd.puf(); voice.line(L.dede.mine, { queue: true }) })
  })
}

/** Dede has the sofa to himself. True when he has got his doily and may sleep; false when the door is opened again. */
async function alone(h: House, slams: number): Promise<boolean> {
  const { g, room, voice, sofa } = h
  let open = false, asleep = false, busy = false, tipi = 0, shown = false
  // Lying flat it is squashed to 0.42, so its touch area is that much taller.
  const cloth = g.add(doily(46), { layer: 'front', hitRect: [-64, -150, 128, 300] })
  cloth.toBack()
  const rest = () => ({ x: sofa.pouf.x, y: sofa.pouf.y - 56 * sofa.pouf.scale })
  const lie = () => { cloth.at(rest().x, rest().y); cloth.sx = 1; cloth.sy = 0.42; cloth.visible = h.dede.where === 'sofa' }
  lie()
  /** Dede's turn: from the third slam on, when asked for help twice, or once after a long quiet. */
  const isDue = () => slams >= 3 || tipi >= 2 || (!shown && h.still > 15)
  const drag = g.drag(cloth, {
    targets: () => [{ x: h.dedeCap.x, y: h.dedeCap.y, r: 220 }], lift: 1, home: rest(),
    onGrab: () => { busy = true; h.touched(); cloth.stop(); cloth.sx = 1.15; cloth.sy = 1.15; void cloth.wobble(10) },
    onMove: (_p, near) => { h.touched(); if (near) h.dede.peek(false) },
    onEnd: () => { h.touched(); if (cloth.sy === 1.15 && !cloth.held) void cloth.to({ sx: 1, sy: 0.42 }, { d: 0.3 }).then(() => { busy = false }) },
    onDrop: () => { asleep = true; return true },
  })
  g.tap(cloth, () => { h.touched(); void cloth.wobble(14); h.snd.pit(); void h.dede.sp.shake(6); g.sfx('horlama', { pitch: 1.1, vol: 0.4 }) })
  const follow = g.tick(() => { drag.home = rest(); if (!busy && !asleep) lie() })

  // Ding! They are back.
  const back = g.after(1.5, async () => {
    while (h.reading) await g.wait(0.1)
    if (open || asleep) return
    room.ring(); h.dede.peek(true); room.pressAll(false, 0.07); room.glint(true)
    if (slams === 1) voice.line(L.tipi.again, { queue: true })
    g.after(1.6, () => h.dede.peek(false))
  })
  h.scene = {
    min: () => 1,
    handle: () => { open = true },
    bell: () => {
      const k = h.coming < 10 ? stranger(h, 10 - h.coming) : null
      if (!k) { room.bellTik(); return }
      room.ring(); h.outside.push(k); room.arrive(k)
      voice.count(h.coming, { each: true })
    },
    // One shape swaps places with somebody who has not been here: the child casts her own photo.
    glass: () => h.pokeGlass(i => {
      const k = stranger(h, seatsOf(h.outside[i]), true)
      if (k) { h.outside[i] = k; room.replace(i, k); g.sfx('pop', { pitch: 1.2 }) }
    }),
    rested: () => room.glint(true),
    next: (): Step | null => (open || asleep || h.dede.where !== 'sofa' ? null : isDue() ? { move: { drag: [cloth, { x: h.dedeCap.x, y: h.dedeCap.y }] }, say: L.tipi.doily } : h.tapOn('handle', L.tipi.again)),
    hintAfter: () => (slams >= 3 ? 7 : 8),
    hinted: () => { if (isDue()) { shown = true; voice.line(L.tipi.doily) } },
    tipi: () => { tipi++ },
  }
  h.touched()
  while (!open && !asleep) await g.wait(0.03)
  back(); follow(); drag.off()
  room.glint(false)
  if (asleep) { await sleep(h, cloth); return true }

  void cloth.to({ alpha: 0, scale: 0.4 }, { d: 0.2 }).then(() => cloth.remove())
  h.dede.peek(false)
  h.sendDede('pouf', { d: 0.6, height: 170 })
  h.scene = waiting(h)
  const exact = sofa.n === h.coming
  await h.chargeIn()
  if (exact) {
    h.snd.cuk(); voice.line(L.tipi.fit)
    h.chain = 3
    h.seated.forEach(p => p.pour(1))
    await h.bounce()
    room.growCamera(true); h.placeZones(); lookAtCamera(h)
  } else {
    if (h.way > 0) voice.line(L.aile.budge)
    // Ten storeys: the one under the ceiling salutes.
    const top = h.seated.reduce((a, b) => (b.layer > a.layer ? b : a), h.seated[0])
    if (sofa.n === 1 && h.taken >= 10) {
      top.toast(true); top.express({ mood: 'joy', squashed: true })
      g.sfx('toot')
      g.after(1.6, () => top.toast(false))
    }
  }
  return false
}
/** Somebody who is not among the family yet and needs no more than `room` cushions. */
function stranger(h: House, room: number, same = false): Kind | null {
  const all: Kind[] = [...h.g.rnd.shuffle(DECK), 'ikiz', 'yenge']
  return all.find(k => !h.outside.includes(k) && (same ? seatsOf(k) === room : seatsOf(k) <= room)) ?? null
}

/** The doily settles on Dede's head, the light goes down, the family whispers. */
async function sleep(h: House, cloth: Sprite): Promise<void> {
  const { g, room, voice } = h
  // Nothing may cut off the whisper: noses squash on the glass without a sound, and the bell holds its tongue.
  const nose = () => room.press(room.nextToPress())
  h.scene = { next: () => null, min: () => h.sofa.n, max: () => h.sofa.n, mute: true, glass: nose, bell: () => { room.shiver(); nose() } }
  h.dede.peek(false)
  // As wide as on the sticker: the cap disappears under it.
  const { x, y, k } = h.dedeCap
  void cloth.to({ x, y, sx: k * 0.95, sy: k * 0.48, rot: -14 }, { d: 0.35, ease: 'back' })
  g.sfx('swish')
  await g.wait(0.4)
  void h.dede.sp.squash(0.12)
  h.setLamp(false); h.dim(true)
  g.music(null)
  voice.line(L.aile.hush)
  room.pressAll(false, 0.06)
  g.onLayout(() => cloth.at(h.dedeCap.x, h.dedeCap.y))
  await g.wait(2.4)
}
