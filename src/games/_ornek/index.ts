import { C, cloud, cut, defineGame, face, hills, type Move, type Sprite } from '../../kit'
import { L } from './lines'

const balloon = (c: string) => cut.path('M0 -70C46 -70 64 -36 60 -4C54 36 18 56 0 64C-18 56 -54 36 -60 -4C-64 -36 -46 -70 0 -70Z', c) + face('smile', 0.9)

export default defineGame(async g => {
  g.background(g => `<rect x="${g.view.x}" y="${g.view.y}" width="${g.view.w}" height="${g.view.h}" fill="${C.sky}"/>
    <g transform="translate(${g.W * 0.3} 160)">${cloud(220)}</g>${hills(g.view.x, g.view.w, g.H * 0.8, 24, 3, 900, C.grass)}`)
  g.music('bouncy')
  let move: () => Move | null = () => null
  g.nextMove(() => move())

  // Round 1: tap
  g.progress(0, 3)
  void g.instruct(L.tipi.pop)
  const spots = () => g.pos([[300, 340], [500, 300], [700, 340]], [[180, 420], [350, 600], [520, 420]])
  const bs = [C.tomato, C.marigold, C.grape].map(c => g.add(balloon(c), { hit: 80 }).idle('bob'))
  const offLayout = g.onLayout(() => bs.forEach((b, i) => b.at(...(spots()[i] as [number, number]))))
  const left = new Set(bs)
  move = () => { const b = [...left][0]; return b ? { tap: b } : null }
  await new Promise<void>(done => {
    for (const b of bs) g.tap(b, () => {
      if (!left.delete(b)) return
      g.sfx('pop'); g.sfx('tis'); g.burst(b.x, b.y)
      void b.to({ scale: 0 }, { d: 0.15 }).then(() => { b.remove(); if (!left.size) done() })
    })
  })
  offLayout()
  await g.cheer()

  // Round 2: drag
  g.progress(1, 3)
  void g.instruct(L.tipi.drag, { queue: true })
  const basket = g.add(cut.path('M-90 -40H90L66 60H-66Z', C.cocoa)), ball = g.add(cut.circle(0, 0, 58, C.rose) + face('joy', 0.8), { hit: 70 })
  let inside = false
  const d = g.drag(ball, {
    targets: () => [{ x: basket.x, y: basket.y, r: 120 }],
    onDrop: () => { inside = true; g.sfx('drop'); void g.say(L.top.in); void ball.to({ x: basket.x, y: basket.y - 40 }, { d: 0.2 }); return true },
    onMiss: () => g.miss(ball),
  })
  g.onLayout(() => {
    basket.at(...g.pos<[number, number]>([740, 480], [350, 760]))
    d.home = g.pos({ x: 260, y: 400 }, { x: 350, y: 320 })
    if (!inside) ball.at(d.home.x, d.home.y); else ball.at(basket.x, basket.y - 40)
  })
  move = () => (inside ? null : { drag: [ball, basket] })
  while (!inside) await g.wait(0.1)
  await g.cheer()
  basket.remove(); ball.remove()

  // Round 3: trace
  g.progress(2, 3)
  void g.instruct(L.tipi.trace, { queue: true })
  const snail: Sprite = g.add(cut.circle(0, 0, 40, C.lime) + face('smile', 0.7), { inert: true })
  const road = g.add('', { layer: 'back' })
  await new Promise<void>(done => {
    const path = `M150 420C300 200 400 600 550 400S800 300 860 420`
    const t = g.trace({ path, onProgress: (_t, p) => snail.at(p.x, p.y), onDone: done })
    g.onLayout(() => road.draw(`<path d="${path}" stroke="${C.sand}" stroke-width="70" fill="none" stroke-linecap="round"/>`))
    snail.at(150, 420)
    move = () => (t.enabled ? { path: t.rest() } : null)
  })
  move = () => null
  g.progress(3, 3)
  void g.say(L.tipi.end)
  await g.wait(1)
  g.finish()
})
