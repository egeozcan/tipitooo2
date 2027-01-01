import { mistake, triumph } from './acts'
import { Customer } from './customer'
import { layout } from './layout'
import { L } from './lines'
import type { Loose } from './loose'
import type { Wish } from './plan'
import type { Shop } from './shop'
import { voiceOf } from './sound'

/** Rounds 1 to 3: somebody holds up a picture, and it comes out of the beard. Returns whether the first try was right. */
export async function wishRound(shop: Shop, w: Wish, o: { opening: boolean; first: boolean; last: boolean }): Promise<boolean> {
  const { g, talk, nest, shelf, dede, combing } = shop, lines = L[w.who]
  let clean = true, wrongs = 0, solved = false
  const c: Customer = new Customer(g, w.who, w.want, w.which, w.nibbled, () => {
    if (c.state !== 'waiting') return
    void c.card?.sprite.pop(1.35); voiceOf(g, w.want)
    // A picture of which nothing is left has to be heard: nobody talks over it.
    if (c.card?.nibbled === 3) g.after(1, sing); else talk.say(lines.wish)
    c.person.feel('happy'); g.after(0.8, () => { if (!c.trying && c.state === 'waiting') c.person.feel('smile') })
  })
  shop.customer = c
  const wanted = () => nest.find(w.want), onShelf = () => shelf.find(w.want)?.place === 'shelf'

  /** The picture, and what is on it, draws attention to itself. */
  const sing = () => { if (!solved && c.state === 'waiting') { void c.card?.sprite.pop(1.3); voiceOf(g, w.want) } }
  /** What Tipi had not said yet when something wrong came out. */
  let owed = ''
  const task = o.opening ? L.tipi.comb : w.nibbled ? L.tipi.mice : w.yours ? L.tipi.yours : L.tipi.search
  if (o.opening) {
    // Everything can be touched from the first frame; Tarık has been waiting for a while.
    c.state = 'waiting'
    g.after(0.5, () => { if (!solved) { talk.wait(L.tipi.hello); talk.task(task); if (!combing.strokes) void g.showHint() } })
  } else {
    talk.wait(lines.wish, 6)
    void c.enter().then(() => {
      if (solved) return
      talk.task(onShelf() ? L.tipi.shelf : task)
      // Nothing to see on the card: one has to hear it, now and right after Tipi has asked what it was.
      if (w.nibbled === 3) { g.after(0.25, sing); riddle = true }
      // Whoever has only tapped so far has not met the comb yet.
      if (o.first && !combing.strokes) g.after(0.3, () => void g.showHint())
    })
  }
  shop.advice = () => (onShelf() ? L.tipi.shelf : wanted()?.poke && !wanted()?.until ? L.tipi.pull : task)
  let explained = false
  nest.onShow = h => {
    shop.onShow(h)
    vain = 0
    if (o.first && !o.opening && !explained && h.id !== 'mice') { explained = true; talk.say(L.tipi.pull) }
  }
  combing.onStroke = () => { if (o.opening && !explained && !solved && combing.strokes > 0) { explained = true; talk.wait(L.tipi.pull, 3) } }
  shop.hint = () => {
    if (solved) return null
    // While somebody is still walking in, there is time to comb.
    if (c.state === 'coming') return wanted()?.poke ? null : shop.seek(w.want)
    return o.opening && !combing.strokes && wanted() ? shop.column(wanted()!.x, 90) : shop.seek(w.want)
  }
  const nudge = g.every(1.5, () => {
    const h = wanted()
    if (wrongs < 2 || solved || !h?.poke) return
    void h.poke.sprite.pop(1.16); void c.card?.sprite.pop(1.12)
  })
  // Whoever goes on combing for something that has been on the shelf all the time finds nothing. It calls.
  let vain = 0, silence = 0, called = 0, riddle = false
  combing.onTouch = () => { vain++; return false }
  const call = g.tick((dt, now) => {
    const t = shelf.find(w.want)
    if (solved || c.state !== 'waiting' || c.trying || shop.inAir) { silence = 0; return }
    if (t?.place === 'shelf' && vain > 2 && now - called > 4) { called = now; void t.sprite.hop(54, 0.4); void t.sprite.wobble(10); sing() }
    if (riddle && talk.quiet) { riddle = false; silence = 0; if (c.card?.nibbled === 3) return sing() }
    // A picture of which nothing is left sounds again when the ghost hand comes.
    silence = g.input.busy || riddle ? 0 : silence + dt
    if (silence > g.hintAfter) { silence = -7; if (c.card?.nibbled === 3) sing() }
  })

  await new Promise<void>(done => {
    /** They try whatever comes out first. A new thing cuts the gag with the old one short. */
    const give = async (t: Loose, sure: boolean): Promise<void> => {
      if (c.state !== 'waiting' || solved) return shop.toShelf(t)
      const old = c.cut()
      if (old) shop.reclaim(old)
      const live = c.begin(), right = t.id === w.want
      vain = 0
      c.trying = t
      if (right) { solved = true; c.state = 'happy'; talk.clear(); shop.advice = () => null }
      // The customer's joke comes first: whoever pulls is searching already.
      else for (const s of [task, L.tipi.shelf]) if (talk.unsay(s)) owed = s
      g.sfx('whoosh')
      await t.fly(() => { const l = layout(g).customer; return { x: l.x, y: l.y - 130 * l.s } }, { d: 0.42, height: 130, scale: 0.8 * c.scale })
      shop.landed()
      if (right) return celebrate(t, live)
      if (!live()) return
      // A stroke of the comb that caught an end by accident costs nothing.
      if (sure) clean = false
      const over = await mistake(c, t, live, shop, () => {
        if (sure) { wrongs++; g.miss(undefined, { quiet: true }) }
        dede.twitch(); c.card?.restore()
        // As soon as whoever speaks has finished, and then what Tipi still had to say, unless it was about the nibbled picture.
        talk.unsay(lines.wrong)
        if (!talk.saying(lines.wrong)) talk.wait(lines.wrong, 2)
        if (owed && !(w.nibbled && owed === task)) talk.wait(owed, 5)
        owed = ''
      })
      if (!over) return
      c.trying = null
      shop.reclaim(t); c.relax()
    }
    const celebrate = (t: Loose, live: () => boolean) => {
      g.sfx('good'); g.hit()
      if (clean) g.after(0.5, () => dede.setCurls(dede.curls + 1))
      talk.wait(lines.right, 2.5)
      c.dropCard()
      // The telephone does not wait until the last customer is out of the door.
      c.onExit = () => { shop.pof(); if (o.last) g.after(0.6, done) }
      void triumph(c, t, live, shop).then(() => { c.leave(); done() })
    }
    shop.taker = (t, sure) => void give(t, sure)
    shelf.onTap = t => {
      if (t.place !== 'shelf') return
      if (shop.inAir || c.state !== 'waiting') { void t.sprite.hop(30); g.sfx('tap'); return }
      shop.launch(t); void give(t, true)
    }
  })
  nudge(); call()
  combing.onTouch = () => false
  shop.taker = null
  shelf.onTap = t => { void t.sprite.hop(30); g.sfx('tap') }
  combing.onStroke = () => {}
  nest.onShow = shop.onShow
  return clean
}
