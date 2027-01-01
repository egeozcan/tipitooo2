import type { Pt, Rect, Sprite } from '../../kit'
import { photo } from './captain'
import { ROOMS, type Costume, type Deal } from './deck'
import { L } from './lines'
import { at, bar, fill, line, oval, P } from './palette'
import { print, sing, stamped, type Theme } from './prints'
import type { Arrival } from './voyage'
import { TIPSY, type World } from './world'

/** What follows when the paper has reached the loo: picture strip, flush, the captain's entrance and his next glass of tea. */

/** The paper whips across the picture: the way once more, as prints and as a tune. */
export async function strip(w: World, prints: readonly Theme[], sec: number): Promise<void> {
  const { g, ship } = w, shown = prints.slice(-9), n = shown.length
  const board = g.add('', { inert: true }), cards = shown.map(() => g.add('', { parent: board, scale: 0 }))
  const lay = (): void => {
    const rows = g.portrait && n > 5 ? 2 : 1, per = Math.ceil(n / rows), size = Math.min(180, (g.W - 60) / per)
    cards.forEach((c, i) => {
      const row = Math.floor(i / per), inRow = row < rows - 1 ? per : n - per * (rows - 1)
      c.draw(stamped(shown[i], size, size)).at((i % per - (inRow - 1) / 2) * size, (row - (rows - 1) / 2) * size)
    })
    board.at(g.W / 2, g.pos(335, 470))
  }
  const stopLaying = g.onLayout(lay)
  g.sfx('firr', { pitch: 1.2, vol: 0.6 })
  const step = Math.min(0.24, (sec * 0.8) / n)
  cards.forEach((c, i) => g.after(i * step, () => { void c.to({ scale: 1 }, { d: 0.2, ease: 'back' }); sing(g, shown[i]) }))
  await w.beat(sec)
  stopLaying()
  // Whoosh, in through the window it goes.
  const win = ship.l.window, to = ship.stage({ x: win.x + win.w / 2, y: win.y + win.h / 2 })
  g.sfx('swish', { pitch: 0.8 })
  void board.to({ x: to.x, y: to.y, scale: 0.08, rot: -30 }, { d: 0.26, ease: 'in' }).then(() => { board.remove(); ship.shakeLoo(9) })
}

/** Hangs from a point far above the picture, so that it swings like something long. */
const LONG = 460
const chainArt = (): string =>
  line(`M0 0V${LONG}`, '#8792A6', 3) + `<path d="M0 4V${LONG - 4}" stroke="#A9B3C4" stroke-width="9" stroke-linecap="round" stroke-dasharray="8 13"/>` +
  at(0, LONG, fill('M-15 6Q-17 -4 0 -5Q17 -4 15 6L20 38Q20 50 0 50Q-20 50 -20 38Z', '#2b2657', 'opacity=".16" transform="translate(2 4)"') + fill('M-13 6Q-15 -4 0 -5Q15 -4 13 6L20 38Q20 50 0 50Q-20 50 -20 38Z', '#fff') + fill('M-13 6Q-15 -4 0 -5L-8 50Q-20 49 -20 38Z', '#DCE6EF') + bar(-19, 33, 38, 6, 3, P.open))

/** The chain drops down in front of the window. Pulled: whoosh, out strides the captain, and he keeps still for a photo. */
export async function flush(w: World, a: Arrival): Promise<void> {
  const { g, ship, captain, waiter } = w, { costume } = a
  ship.beg(false)
  ship.setShadow({ costume, left: a.left, prints: a.prints, prop: a.prop })
  const chain = g.add(chainArt(), { parent: ship.layer.top })
  const hang = (): void => { chain.at(ship.l.window.x + ship.l.window.w / 2 + 6, ship.l.window.y + 66 - LONG) }
  hang(); ship.onPlace.add(hang)
  chain.y -= 170; void chain.to({ y: chain.y + 170 }, { d: 0.45, ease: 'bounce' })
  g.sfx('rustle', { pitch: 1.4 }); g.after(0.2, () => g.sfx('ding', { pitch: 0.8, vol: 0.6 }))
  chain.idle('sway', 1.6, 1.5)
  await w.ask(() => {
    const c = ship.stage({ x: ship.l.window.x + ship.l.window.w / 2, y: ship.l.window.y + 80 })
    return { x: c.x - 80, y: c.y - 105, w: 160, h: 210 }
  }, () => { void chain.wobble(4); g.sfx('ding', { pitch: 0.9, vol: 0.4 }) })

  // Pull: down it goes, and everything holds its breath for a moment.
  ship.onPlace.delete(hang)
  chain.calm(); g.sfx('luk', { pitch: 0.8 }); g.sfx('click')
  void chain.to({ y: chain.y + 26 }, { d: 0.09 }).then(() => chain.to({ y: chain.y - 280 }, { d: 0.5, ease: 'inBack' })).then(() => chain.remove())
  void w.beat(0.42)
  await g.wait(0.12)
  g.music(null); ship.steady(true, 0.5)
  g.sfx('fos'); ship.shakeLoo(26)
  g.noise({ type: 'lowpass', from: 300, to: 1500, dur: 0.8, vol: 0.28 })
  spray(w)
  await g.wait(0.22)
  void ship.door(1, 0.09)
  await g.wait(0.1)

  // Out he comes, much too tall for that door.
  captain.dress({ costume, left: a.left, prints: a.prints, prop: a.prop })
  captain.mood('happy'); captain.rest(0); captain.root.visible = true; ship.captainIn(false)
  captain.stand(w.doorstep)
  const size = ship.l.size
  captain.root.scale = size * 0.55; void captain.root.to({ scale: size }, { d: 0.42, ease: 'back' })
  captain.hat.sy = 0.35; void captain.hat.to({ sy: 1 }, { d: 0.9, ease: 'elastic', delay: 0.22 })
  g.sfx('whoosh')
  await captain.go(w.stage, 0.46, 3)
  captain.mood('joy'); captain.proud()
  void g.cheer(L.kaptan[costume])
  const c = captain.head.center(); g.burst(c.x, c.y - 40, { n: 18, shape: 'paper', colors: ['#fff', '#E9F0F6', '#FFC629'], power: 420, spread: 160, angle: -90, size: 22 })
  await w.beat(1.15)
  await takePhoto(w, costume)
  void ship.door(0, 0.3)
  waiter.serve()
}
/** Water out of every gap of the loo. */
function spray({ g, ship }: World): void {
  const { door, window: win, deck } = ship.l, k = ship.cam.scale
  const spots: [Pt, number][] = [[{ x: door.x, y: deck - 8 }, -150], [{ x: door.x + door.w, y: deck - 60 }, -40], [{ x: win.x + win.w / 2, y: win.y + 6 }, -90]]
  for (const [p, angle] of spots) { const s = ship.stage(p); g.burst(s.x, s.y, { n: 13, shape: 'drop', colors: ['#fff', '#9FD3EE', '#5FA3C8'], power: 260 * k, angle, spread: 60, size: 15 * k }) }
}
/** Click! The picture flies into its empty frame; for a captain who hangs there already the frame just says hello. */
async function takePhoto(w: World, costume: Costume): Promise<void> {
  const { g, ship, mem, shown } = w, had = shown.includes(costume), isNew = mem.photo(costume)
  if (had) { ship.hopFrames(c => c === costume); g.sfx('ding', { pitch: 1.2 }); return }
  const f = ship.frameSpot(costume), s = ship.l.stand
  g.sfx('click', { pitch: 1.4 }); g.fx.ring(ship.stage(s).x, ship.stage({ x: s.x, y: s.y - 70 }).y, 260, '#fff', 0.35)
  const p = g.add(bar(-f.w / 2 - 3, -f.h - 3, f.w + 6, f.h + 6, 6, '#fff') + at(-f.w / 2 + 2, -f.h + 2, photo(costume, f.w - 4, f.h - 4, true, w.captain.wears)), { parent: ship.layer.top, x: s.x + 20, y: s.y - 30, scale: 0.4, inert: true, rot: -14 })
  void p.to({ rot: 0, scale: 1 }, { d: 0.4 })
  await p.leap(f.x + f.w / 2, f.y + f.h, { d: 0.4, height: 40 })
  p.remove()
  shown.push(costume); ship.setFrames(shown); ship.popFrame(costume)
  g.sfx('ding', { pitch: 1.5 }); g.note('bell', 84, { vol: 0.5 })
  const c = ship.stage({ x: f.x + f.w / 2, y: f.y + f.h / 2 }); g.burst(c.x, c.y, { n: 9, shape: 'star', colors: ['#FFC629', '#fff'], power: 260, size: 18, life: 0.6 })
  if (isNew && shown.length === 4) w.ringDue = true
  // The one thing nobody would guess: there is somebody in every frame.
  if (mem.sessions === 1 && !w.toldFour && shown.length < 4) { w.toldFour = true; w.say.soon(L.tipi.four, 5) }
}

const glassArea = (w: World) => (): Rect => {
  const c = w.waiter.glass.center()
  return { x: c.x - 78, y: c.y - 82, w: 156, h: 164 }
}
/** Tea. He should not, but he does, and back he runs. Resolves as soon as the next roll may fall. */
export async function tea(w: World, joke: 0 | 1 | 2): Promise<void> {
  const { g, ship, captain, waiter, say } = w
  await w.ask(glassArea(w), () => { void waiter.glass.wobble(18); g.sfx('ding', { pitch: 1.3, vol: 0.4 }) })
  waiter.glass.calm()
  void ship.guide.act()
  if (joke === 1) {
    // He turns up his nose at it; only his hand does not.
    say.answer(L.kaptan.tea[1])
    captain.snub(true); void captain.hat.wobble(9)
    await w.beat(0.8)
    captain.sneak(true)
    await w.beat(0.5)
    captain.mood('cheeky', [-9, 4])
    await w.beat(0.35)
    captain.snub(false); captain.sneak(false)
  }
  await drink(w)
  if (joke === 0) say.answer(L.kaptan.tea[0])
  if (joke === 2) { say.answer(L.kaptan.tea[2]); captain.mood('grumpy'); void captain.dance(1.5); hopping(w); await w.beat(1.5) }
  captain.mood('wow'); captain.squeeze(); g.sfx('boing', { pitch: 0.7 })
  await g.wait(0.34)
  void runBack(w)
  await g.wait(0.42)
}
async function drink(w: World): Promise<void> {
  const { g, captain, waiter } = w, { glass } = waiter
  captain.drink(true)
  const { x, y } = w.ship.l.stand
  await glass.leap(x - 22, y - 66, { d: 0.26, height: 24 })
  captain.mood('yum')
  void glass.to({ rot: 58, scale: 0.8 }, { d: 0.15 })
  for (let i = 0; i < 3; i++) { g.sfx('luk', { pitch: 0.9 + i * 0.14 }); void captain.body.squash(-0.07); void captain.hat.wobble(5); await g.wait(0.17) }
  void glass.leap(glass.x - 70, w.ship.l.deck + 60, { d: 0.4, height: 60 }).then(() => { glass.visible = false; glass.rot = 0; glass.scale = 1 })
  captain.drink(false)
}
function hopping({ g }: World): void { for (let i = 0; i < 7; i++) g.after(i * 0.21, () => g.sfx('boing', { pitch: 1.1 + (i % 2) * 0.2, vol: 0.35 })) }

/** Off he goes. His hair takes a moment longer to understand. */
async function runBack(w: World): Promise<void> {
  const { g, ship, captain, waiter } = w, { hat } = captain
  const from = ship.layer.top, k = captain.root.scale
  const h = captain.head.center(), left = ship.local(h)
  hat.moveTo(from); hat.at(left.x, left.y); hat.scale = k; hat.rot = 0
  void ship.door(1, 0.1); waiter.leave(0.12)
  g.sfx('swish', { pitch: 1.3 })
  for (let i = 0; i < 5; i++) g.after(i * 0.08, () => g.sfx('tap', { pitch: 0.8, vol: 0.6 }))
  const run = captain.go(w.doorstep, 0.4, 5)
  void captain.root.to({ scale: k * 0.6 }, { d: 0.2, delay: 0.24, ease: 'in' })
  g.after(0.14, () => { void ship.zoom('ship', 0.55) })
  await run
  captain.root.visible = false
  await g.wait(0.12)
  // Oh! And after him.
  g.sfx('pop', { pitch: 1.4 })
  const d = w.doorstep()
  void hat.to({ rot: -50, scale: k * 0.4 }, { d: 0.2, ease: 'in' })
  await hat.to({ x: d.x, y: d.y - 60 }, { d: 0.2, ease: 'in' })
  hat.alpha = 0; hat.scale = 1
  ship.slam(); ship.captainIn(true); ship.beg(true)
  ship.steady(false); g.music(TIPSY)
}

/** Round 4: tea for everyone, on Bahri. Six gulps, twelve knees, six doors. */
export async function teaForAll(w: World, feast: Deal): Promise<void> {
  const { g, ship, captain, waiter, say } = w
  say.answer(L.bahri.tea)
  await w.ask(glassArea(w), () => { void waiter.glass.wobble(18); g.sfx('ding', { pitch: 1.3, vol: 0.4 }) })
  waiter.glass.calm()
  void ship.guide.act()
  void ship.zoom('ship', 0.45)
  const from = { x: waiter.glass.x, y: waiter.glass.y }
  const small = ROOMS.slice(1).map((r, i) => {
    const s = g.add(oval(0, 17, 18, 4, '#B9C4CF') + print('cay', 32), { parent: ship.layer.top, ...from, inert: true }), p = ship.l.at[r], { person, front } = ship.cabins[r]
    g.after(0.1 + i * 0.05, () => g.sfx('swish', { pitch: 1 + i * 0.1, vol: 0.4 }))
    void s.to({ rot: 360 }, { d: 0.5, delay: 0.1 + i * 0.05 })
    // Whoever is in an occupied cabin gets it at the porthole.
    void s.leap(front ? p.x : person.root.x + 26, front ? p.y + 20 : p.y - 4, { d: 0.5 + i * 0.05, height: 90 }).then(() => s.to({ rot: 420 }, { d: 0.12 }))
    return s
  })
  await drink(w)
  ROOMS.slice(1).forEach((r, i) => g.after(i * 0.06, () => { g.sfx('luk', { pitch: 0.8 + i * 0.12, vol: 0.7 }); void ship.cabins[r].person.root.hop(9, 0.2); ship.peep(r, true) }))
  await g.wait(0.3)
  small.forEach(s => void s.to({ alpha: 0, y: s.y + 30 }, { d: 0.2 }).then(() => s.remove()))
  // One second of dreadful silence.
  for (const r of ROOMS.slice(1)) { const p = ship.cabins[r].person; p.mood('wow'); void p.root.squash(0.2) }
  captain.mood('wow'); captain.squeeze(); g.sfx('boing', { pitch: 0.6 }); g.note('wood', 72); g.note('wood', 72, { delay: 0.16 })
  await w.beat(0.6)
  ship.setDeal(feast); ship.shutStalls()
  await runBack(w)
}
