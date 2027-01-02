import { defineGame, type Game, type Sprite } from '../../kit'
import { Band } from './band'
import { moreSets, shopFront } from './cards'
import { folded, shapeOf } from './dough'
import { Guide } from './guide'
import { BENCH_FRONT, benchY, choiceAt, drawingAt, ustaAt, wallAway, wallFor } from './layout'
import { L } from './lines'
import { Memory } from './memory'
import type { Who } from './people'
import { Drawing, outcome, possible, same, type Plan } from './plans'
import { bench, CART, ledge, sceneryDefs, shop, trolley } from './scenery'
import { screenDefs } from './screens'
import { ShopWindow } from './shopwindow'
import { Still } from './still'
import { streetDefs } from './street'
import { Talk } from './talk'
import { toss } from './toss'
import { Usta } from './usta'
import { Wall, type Place } from './wall'
import { H, P } from './palette'

export default defineGame(async (g: Game) => {
  g.defs(screenDefs() + sceneryDefs() + streetDefs())
  g.background(shop)
  const memory = new Memory(g), { visit } = memory
  const [opener, skater, other] = visit % 2 ? (['suna', 'ece', 'can'] as const) : (['riza', 'can', 'ece'] as const)
  /** From the third visit on the fuller rounds are in black and white, with both skaters: only movement tells them apart. */
  const old = visit >= 3
  const cart = g.add('', { layer: 'back', inert: true, alpha: 0 })
  let sets = old ? 2 : 1
  const shelf = g.add('', { layer: 'back', inert: true })
  const band = new Band(g), usta = new Usta(g, band, () => ustaAt(g, sets))
  const counter = g.add('', { layer: 'back', inert: true })
  const furnish = () => { if (!counter.removed) { shelf.draw(ledge(g)); counter.draw(bench(g, sets < 4)) } }
  g.onLayout(furnish)
  const wall = new Wall(g, band), still = new Still(g), talk = new Talk(g, still)
  usta.watch = () => wall.inHand
  usta.table = () => g.pos(benchY(g), BENCH_FRONT)
  /** Set while everybody is whole and Naciye may be touched. */
  let ready: (() => void) | null = null
  const guide = new Guide(g, wall, still, () => !!ready)
  // Scenery that is touched puffs dust.
  g.surface({ yields: true, down: p => {
    guide.touched(); g.sfx('tap', { pitch: 0.6, vol: 0.6 })
    g.burst(p.x, p.y, { n: 6, shape: 'dot', colors: ['#D8C2A4', '#BFA58A', '#CDB6A0'], power: 120, gravity: -40, life: 0.6, size: 15 })
  } })
  let rounds = old ? 3 : 4, done = 0
  g.progress(0, rounds)
  const beat = () => g.progress(++done, rounds)

  let drawing: Drawing | null = null
  let slipped = 0
  /** Naciye is about to whisper her first plan: nobody else has anything to say then. */
  let whispers = false
  /** The gözleme of round 3, kept for later. */
  let plate: Sprite | null = null

  wall.hooks = {
    grabbed: () => guide.touched(),
    dropped: r => guide.dropped(r),
    joined: (who, first) => {
      band.play(wall.pieces.filter(p => p.part === 'whole').map(p => p.who))
      if (first) { void talk.now(L[who].found); return }
      // One drop has made two people whole. The second waits for the first and then jumps for joy once more, unless the story has gone on by then.
      const p = wall.find(who)!, at = g.clock.now
      talk.after(L[who].found, () => g.clock.now - at < 2.2 && wall.calm && !wall.locked && !whispers, () => { p.joy = 1.4; void p.s.sprite.hop(22, 0.38) })
    },
    allWhole: () => { usta.lookAt(-0.8, -0.2) },
    performs: (body, on) => { if (!wall.locked && !guide.due) talk.stack(body, on) },
    refused: who => { if (g.clock.now - slipped > 1.5) { slipped = g.clock.now; void talk.now(L[who].mine) } },
    touched: p => { if (p.who !== 'naciye' || !ready) return false; const go = ready; ready = null; go(); return true },
  }
  /** Until every body stands on its own legs. */
  const solved = () => new Promise<void>(res => { const off = g.tick(() => { if (wall.allWhole && wall.calm) { off(); res() } }) })

  /** Newcomers roll in from the left on a cart, while the wall makes room. */
  async function rollIn(people: readonly Who[], n: number, bw = false): Promise<void> {
    sets = n
    furnish()
    wall.moveTo(() => wallFor(g, n), 0.6)
    usta.moveTo(() => ustaAt(g, sets), 0.6)
    cart.draw(trolley(people.length)); cart.at(-2000, 0)
    g.sfx('creak', { pitch: 1.2 })
    // It rolls on the bench from the start, also while the wall itself is still on its way down.
    const size = () => wall.root.scale * 0.95, top = () => benchY(g) - CART * size()
    const follow = g.tick(() => {
      const riders = people.map(who => wall.find(who)!.s.sprite), { x } = wall.toStage({ x: (riders[0].x + riders[riders.length - 1].x) / 2, y: 0 })
      cart.at(x, top()); cart.scale = size(); cart.alpha = 1
      cart.art.querySelectorAll<SVGElement>('.wheel').forEach(w => w.setAttribute('transform', `translate(${w.dataset.x} 22) rotate(${(x * 3).toFixed(0)})`))
    })
    await wall.enter(people, bw, () => (top() - wall.root.y) / wall.root.scale - H)
    follow()
    void cart.to({ alpha: 0, y: cart.y + CART * size() }, { d: 0.16, ease: 'in' })
  }
  /** Pat! And everything is wrong again: resolves when all have landed. */
  const strike = (places: Place[], bw = false) => new Promise<void>(res => {
    const n = wall.cols
    // Nobody takes hold of a set that is about to come apart.
    wall.lock('strike', true)
    void usta.pat(g.portrait ? { x: 604, y: benchY(g) - 26 } : wall.toStage({ x: n * 104 - 6, y: 60 }), () => { wall.jolt(); void wall.muddle(places, bw).then(() => { wall.lock('strike', false); res() }) })
  })
  /** Legs stand above the wrong body: turning a column over, as in round 1, only makes a new muddle. */
  const crossed = (a: Who, b: Who): Place[] => [
    { who: a, part: 'legs', col: 0, row: 0 }, { who: b, part: 'body', col: 0, row: 1 }, { who: b, part: 'legs', col: 1, row: 0 }, { who: a, part: 'body', col: 1, row: 1 }]
  /** Each body on the next person's legs. */
  const ring = (people: readonly Who[]): Place[] => {
    const col = g.rnd.shuffle(people.map((_, i) => i))
    return people.flatMap((who, i) => [{ who, part: 'body' as const, col: col[i], row: 0 }, { who, part: 'legs' as const, col: col[(i + people.length - 1) % people.length], row: 1 }])
  }

  // ---- Naciye's plans ----
  const legsLast = () => shapeOf(wall.pieces.find(p => p.part !== 'body' && p.col === wall.cols - 1)!.who)
  function propose(): void {
    // Never what would come anyway when every body simply goes to its legs.
    const lazy = legsLast(), list = possible(wall, false).filter(p => p.shape !== lazy), old = memory.missed
    const again = old && (list.find(p => same(p, old)) ?? list.find(p => p.shape === old.shape))
    memory.missed = null
    pin(again || g.rnd.pick(list))
  }
  function pin(plan: Plan): void {
    const cols = memory.path ? wall.cols : 0
    drawing = guide.drawing = new Drawing(g, plan, cols, () => drawingAt(g, sets, cols > 0), () => wall.hopTogether('naciye'))
  }
  /** The very first drawing appears when everybody is whole, and always shows what the next throw will do. */
  function firstDrawing(): () => void {
    pin(outcome(wall))
    return g.tick(() => { if (drawing && !drawing.done && wall.calm) drawing.redraw(outcome(wall)) })
  }

  /** Everybody whole, then Naciye is touched. Returns when the gözleme has landed and he has noticed. */
  async function finishRound(end: 'glass' | 'usta', plans: boolean, landed?: () => void): Promise<void> {
    await solved()
    let off: (() => void) | null = null
    if (plans && !drawing && memory.landed === 0) {
      // She lets the last one shout for joy first.
      off = firstDrawing(); whispers = true; talk.after(L.naciye.plan, () => !wall.locked)
    } else drawing?.flutter()
    // Half a second of grace: a double tap on the last join must not throw before anybody has looked.
    const n = wall.find('naciye')!
    n.joy = 0
    await g.wait(0.45)
    void g.tween(n, { pan: 1 }, { d: 0.35, ease: 'back' }); g.sfx('tava')
    const thrown = new Promise<void>(res => { ready = () => { if (wall.calm) res(); else g.after(0.3, res) } })
    const sizzle = g.every(2.6, () => { if (ready) g.sfx('tava', { vol: 0.35 }) })
    const puff = g.every(0.5, () => { if (n.pan < 0.9 || n.held) return; const q = wall.point(n, 66, -150); g.burst(q.x, q.y, { n: 1, shape: 'dot', colors: ['#FFFDF7'], power: 30, angle: -90, spread: 60, gravity: -60, life: 0.8, size: 15 }) })
    guide.set({ kind: 'fix' })
    await thrown
    off?.(); sizzle(); puff(); whispers = false
    guide.set({ kind: 'none' })
    wall.lock('toss', true)
    const plan = outcome(wall), last = wall.at(wall.cols - 1, 0)!
    // She may have been touched while the pan was still on its way up.
    g.clock.stop(n, ['pan']); n.pan = 0
    drawing?.watch()
    await toss(g, wall, usta, band, { end, touched: c => drawing?.touch(c), landed: () => {
      landed?.()
      if (!drawing) return
      // A match is Naciye's triumph; after any other landing whoever touched it last takes a bow.
      const match = drawing.landed(plan)
      if (match) memory.landed++; else memory.missed = drawing.plan
      g.after(0.5, () => wall.show(match ? n : last))
    } })
    n.s.rigs[0].dough(0)
  }
  const unpin = (unseen = false) => { if (unseen) drawing?.remove(); else void drawing?.leave(); drawing = guide.drawing = null }

  // ------------------------------------------------------------------ round 1
  if (!old) {
    wall.cols = 1
    wall.moveTo(() => wallFor(g, 1))
    wall.add(opener, 'legs', 0, 0); wall.add(opener, 'body', 0, 1)
    wall.jolt(0.8)
    g.after(0.9, () => { if (!wall.allWhole) void talk.now(opener === 'riza' ? L.riza.where : L.suna.where) })
    guide.set({ kind: 'fix', first: true })
    await solved()
    guide.set({ kind: 'none' })
    beat()
    wall.lock('show', true)
    await g.wait(0.55)
    wall.show(wall.find(opener)!)
    if (opener === 'riza') for (let i = 0; i < 3; i++) g.after(i * 0.28, () => { const q = wall.point(wall.find('riza')!, 53, -110); g.fx.ring(q.x, q.y - i * 14, 40 + i * 8, '#FFFDF7', 0.8); g.sfx('cuf', { pitch: 1 + i * 0.12 }) })
    await rollIn(['naciye'], 2)
    talk.after(L.usta.proud)
    wall.lock('show', false)
  } else {
    wall.cols = 2
    wall.moveTo(() => wallFor(g, 2))
    for (const [c, w] of (['naciye', opener] as const).entries()) wall.add(w, 'whole', c, 0)
    await g.wait(0.25)
  }

  // ------------------------------------------------------------------ round 2
  await strike(crossed('naciye', opener))
  if (old) void talk.now(opener === 'riza' ? L.riza.where : L.suna.where)
  void g.say(L.tipi.whose, { queue: true })
  guide.set({ kind: 'fix' })
  await finishRound('glass', false)
  beat()

  // ------------------------------------------------------------------ round 3, from visit 3 on in black and white
  if (old) {
    void wall.leave(wall.find(opener)!)
    await rollIn(['can', 'ece'], 3)
  } else await rollIn([skater], 3)
  const three: Who[] = old ? ['naciye', 'ece', 'can'] : skater === 'can' ? ['naciye', opener, 'can'] : g.rnd.shuffle(['naciye', opener, skater])
  wall.lock('toss', false)
  await strike(ring(three), old)
  const planned = memory.plans && memory.landed > 0
  if (planned) { propose(); void talk.now(L.naciye.plan) }
  guide.set({ kind: 'fix' })
  await finishRound('usta', memory.plans)
  memory.count()
  beat()
  await usta.wonder()
  talk.after(L.usta.order)
  await g.wait(1.2)

  // ------------------------------------------------------------------ two more sets, or the shop window
  const again = await choose()
  if (again) {
    rounds++
    g.progress(done, rounds)
    // He puts the old gözleme on a plate, so that his head is free for the next one.
    const dish = (plate = g.add('', { layer: 'back', inert: true }))
    g.onLayout(() => { if (dish.removed) return; const p = ustaAt(g, 4); dish.at(p.x - 74 * p.s, g.pos(646, 978)); dish.scale = p.s * 0.85 })
    void usta.pocket().then(() => { dish.draw(folded()); void dish.pop() })
    unpin()
    await rollIn([old ? opener : other], 4)
    wall.lock('toss', false)
    await strike(ring(g.rnd.shuffle(['naciye', opener, 'ece', 'can'])), old)
    if (planned || (memory.plans && memory.landed > 0)) { propose(); void talk.now(L.naciye.plan) }
    guide.set({ kind: 'fix' })
    let smiled!: () => void
    const smile = new Promise<void>(res => { smiled = res })
    await finishRound('usta', memory.plans, () => {
      // The bump makes the old one hop off its plate, right into his hand. One that sticks to his face he eats first.
      g.after(0.15, () => { if (usta.shape !== 'flat') dish.remove(); void usta.bite('bench', () => { void talk.now(L.usta.cheese); smiled() }) })
    })
    beat()
    // He smiles at last. That goes on in the shop window, where the child can already play.
    await smile
    // A golden frame wants to be looked at.
    await g.wait(memory.plans && (drawing as Drawing | null)?.perfect ? 1.2 : 0.35)
  }

  // ------------------------------------------------------------------ the shop window
  const door = g.add(`<rect x="-900" y="-900" width="2800" height="2800" fill="${P.panel}"/>`, { layer: 'front' })
  door.at(g.view.x + g.view.w + 950, 0)
  g.sfx('whoosh', { pitch: 0.7 }); g.sfx('bell')
  await door.to({ x: 0 }, { d: 0.32, ease: 'in' })
  unpin(true); usta.clear()
  const shopWindow = new ShopWindow({ g, band, wall, usta, guide, talk, memory, still })
  wall.lock('toss', false)
  shelf.remove(); counter.remove(); plate?.remove()
  shopWindow.build([opener, 'naciye', skater])
  door.toFront()
  await g.wait(0.1)
  void door.to({ x: -(g.view.w + 1900) }, { d: 0.35, ease: 'out' }).then(() => door.remove())
  await shopWindow.open()
  beat()
  g.finish()

  /** Two pictures. The wall steps back while the child decides. */
  function choose(): Promise<boolean> {
    wall.lock('choice', true)
    wall.moveTo(() => wallAway(g), 0.45, 0.6)
    let first = true
    // The pictures are there at once, but he finishes his sentence before he asks.
    talk.after(L.usta.choose, () => first)
    return new Promise(res => {
      const cards = [moreSets(old ? opener : other), shopFront()].map((art, i) => {
        const s = g.add(art)
        g.onLayout(() => { if (s.removed) return; const p = choiceAt(g, i); s.stop(); s.at(p.x, p.y); s.scale = 1 })
        s.scale = 0.5; void s.to({ scale: 1 }, { d: 0.4, ease: 'back', delay: 0.1 + i * 0.12 })
        s.idle('sway', 0.35, 3)
        return s
      })
      g.sfx('pop'); g.sfx('snap')
      cards.forEach((s, i) => g.tap(s, () => {
        if (!first) return
        first = false
        guide.set({ kind: 'none' })
        g.sfx('good'); void s.pop(1.2)
        void cards[1 - i].to({ y: cards[1 - i].y + 60, alpha: 0, scale: 0.6 }, { d: 0.25, ease: 'in' })
        void s.to({ scale: 0.2, alpha: 0 }, { d: 0.3, delay: 0.25, ease: 'inBack' }).then(() => { for (const q of cards) q.remove(); wall.lock('choice', false); res(i === 0) })
      }))
      // The hand taps each picture in turn; it recommends nothing.
      let turn = 0
      const show = (aloud: boolean) => { if (aloud) guide.tell(L.usta.choose); guide.demo({ tap: cards[turn++ % 2] }) }
      guide.set({ kind: 'scene', next: () => (first ? { tap: cards[0] } : null), help: () => { turn %= 2; show(true) }, idle: { after: 5, fn: () => show(turn % 4 === 3) } })
    })
  }
})
