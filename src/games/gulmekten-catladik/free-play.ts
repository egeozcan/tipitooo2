import type { Game, Move, Pt, Sprite } from '../../kit'
import type { Placed } from './board'
import { layout } from './layout'
import { L } from './lines'
import type { Nut } from './nut'
import type { Kind } from './nut-art'
import { bracketArt, chain, weightArt, type Seated } from './props'
import { content, moodsOf, WAITING } from './rules'
import type { Stage } from './story'

export type OwnTray = Seated[]

/** Nine guests; three of them wait on the counter at any time. */
const GUESTS: Kind[] = ['leblebi', 'fistik', 'ceviz', 'badem', 'findik', 'leblebi', 'kestane', 'fistik', 'ceviz']
/** The weight comes after this many playings. Early enough to end a visit, late enough that nobody ends it by accident. */
const PLAYS_BEFORE_WEIGHT = 5
/** How far the weight must come down, and how much of the finger's way it follows: pulling it is work, unlike a carried nut. */
const PULL = 150, GIVE = 0.68

/** Round 5: the child's own tray. It has no goal and no end; only the weight on the chain leads on. */
export async function freePlay(stage: Stage, opened: OwnTray | null): Promise<void> {
  const { g, board, shop, talk, memory } = stage
  let plays = 0, turn = 0, busyUntil = 0, weight: Weight | null = null, done = false
  /** Who stands on the counter, the longest waiting first: a hand that showed the same two over and over would be no idea. */
  let counter: Nut[] = []
  /** What the hand shows once the weight hangs there. */
  let show: 'trade' | 'chain' = 'chain'
  board.locked = true
  board.free = true
  shop.setNight(false); shop.face()
  g.music(null)

  const queue: Placed[] = GUESTS.map(kind => ({ kind, seat: WAITING }))
  for (const o of opened ?? []) {
    const i = queue.findIndex(q => q.kind === o.kind)
    if (i >= 0) queue.splice(i, 1)
  }
  const looks = [5, 4, 3, 2, 1, 0].filter(l => l < memory.met && !opened?.some(o => o.kind === 'fistik' && (o.look ?? 0) === l))
  for (const q of queue) if (q.kind === 'fistik') q.look = looks.pop()
  if (opened) {
    board.deal([...opened.map(o => ({ ...o })), ...queue.splice(0, 3)], 'day', { slots: 3 })
    void stage.last?.open()
    talk.task(L.tipi.yours) // At once: whatever is being said about the other tray is no longer true.
  } else board.deal(queue.splice(0, 3), 'day', { slots: 3 })

  /** Play what sits on the tray now, unless something newer happens first. */
  const playTray = async () => {
    const mine = ++turn
    await g.until(() => board.settled || turn !== mine)
    await g.wait(0.25)
    if (turn !== mine) return
    busyUntil = 0
    if (board.held || done) return
    g.save('own', board.seated.map(n => ({ kind: n.kind, look: n.look, seat: n.seat })))
    busyUntil = g.clock.now + 2.2
    g.earn()
    await board.play(4)
    plays++
    if (plays === 1 && !opened) { talk.task(L.tipi.swap); if (!board.held) void g.showHint() }
    if (plays >= PLAYS_BEFORE_WEIGHT && !weight && !done) {
      weight = new Weight(g, () => { done = true }, () => g.after(0.8, () => { if (!done && !board.held && !g.input.busy) help('chain') }))
      talk.task(L.tipi.chain, [], { after: true, still: () => !done })
      g.hintAfter = Infinity // From here on `help` decides which of the two things the hand shows.
    }
  }
  board.onTap = () => {}
  board.onDrop = d => {
    show = 'chain'
    if (!d.trade && queue.length && board.waiting.length < 3) board.bring(queue.shift()!, 0.25)
    counter = [...counter.filter(n => n.seat === WAITING), ...board.waiting.filter(n => !counter.includes(n))]
    if (board.seated.length === 6) { busyUntil = Infinity; void playTray() }
  }

  const nextMove = (): Move | null => {
    if (board.locked || board.held || done || g.clock.now < busyUntil) return null
    if (weight && show === 'chain') return { drag: [weight.sprite, weight.goal] }
    const hollows = layout(g).hollows, n = counter.find(m => m.seat === WAITING) ?? board.waiting[0], full = board.seated.length === 6
    if (!n?.arrived) return null
    // The seat that makes most of them happy, so the hand always shows something worth copying.
    const options = [0, 1, 2, 3, 4, 5].filter(h => full || !board.at(h))
    const score = (h: number) => {
      const all = [...board.seated.filter(m => m.seat !== h), n], moods = moodsOf(all.map(m => m.kind), all.map(m => (m === n ? h : m.seat)), 'day')
      return moods.filter((m, i) => content(all[i].kind, m, 'day')).length
    }
    return { drag: [n.sprite, hollows[options.sort((a, b) => score(b) - score(a))[0]]] }
  }
  g.nextMove(nextMove)
  g.hintAfter = 8
  /**
   * With the weight there are two things to show: how to go on playing and how to stop. Tipi shows them in turn when he
   * is tapped. The hand that comes by itself shows a trade first, and the chain to whoever still does nothing.
   */
  let taps = 0, idle = 0, hands = 0
  const help = (what: typeof show) => { show = what; idle = 0; talk.task(what === 'trade' ? L.tipi.swap : L.tipi.chain); void g.showHint() }
  g.onHelp(() => { if (weight && !done) { help(taps++ % 2 ? 'chain' : 'trade'); return true } })
  g.tick(dt => {
    if (g.input.busy) hands = 0
    if (!weight || g.input.busy || !nextMove()) { idle = 0; return }
    if ((idle += dt) > 22) help(hands++ ? 'chain' : 'trade')
  })

  await g.wait(0.6)
  board.locked = false
  if (opened) await fillJars(stage, opened)
  else talk.task(L.tipi.yours, ['leblebi'], { after: true })
  if (opened) { talk.task(L.tipi.swap, [], { after: true }); void playTray() }
  await g.until(() => done)
  board.locked = true
  turn++
  g.hintAfter = 6.5
}

/** The child skipped rounds: the empty jars catch what last visit's nuts have to say, and Dede remembers it too. */
async function fillJars({ g, board, shop }: Stage, own: OwnTray): Promise<void> {
  const moods = moodsOf(own.map(o => o.kind), own.map(o => o.seat), 'day')
  await g.wait(0.3)
  const empty = [0, 1, 2, 3].filter(i => !shop.jars[i].full)
  if (!empty.length) return
  for (const i of empty) {
    if (!board.held) board.nuts[i]?.beat()
    void shop.collect(i, moods[i] === 'sleep' ? 'snore' : 'laugh', 0.5)
    await g.wait(0.3)
    g.progress(i + 1, 5)
  }
  const latest = g.clock.now + 1.4
  await g.wait(0.4)
  await g.until(() => !g.isTalking || g.clock.now > latest)
  await shop.weaken(0, false)
  g.after(2, () => shop.face())
}

/** A brass kitchen weight. It slides in, hangs still and wants a long, slow pull. */
class Weight {
  readonly sprite: Sprite
  private bracket: Sprite
  private links: Sprite
  private drawn = NaN
  /** `onShort`: really pulled, but not far enough. */
  constructor(g: Game, onPulled: () => void, onShort: () => void) {
    this.bracket = g.add(bracketArt(), { inert: true })
    this.links = g.add('', { inert: true })
    this.sprite = g.add(weightArt(), { hit: 62 })
    const at = (): Pt => layout(g).weight, hook = (): Pt => layout(g).hook
    let pulled = false, held = false, swing = 0
    const place = () => {
      this.bracket.at(hook().x, hook().y); this.links.at(hook().x, hook().y)
      if (!held) this.sprite.at(at().x, at().y)
    }
    g.onLayout(place)
    // It comes down from the bracket.
    this.bracket.scale = 0; void this.bracket.to({ scale: 1 }, { d: 0.3, ease: 'back' })
    this.sprite.y = hook().y + 30; this.sprite.scale = 0.2
    void this.sprite.to({ y: at().y, scale: 1 }, { d: 0.9, ease: 'inOut' })
    g.sfx('slideDown', { vol: 0.3 })
    g.tick(dt => {
      if (this.sprite.removed) return
      const len = Math.round(this.sprite.y - hook().y - 50)
      if (len !== this.drawn) { this.drawn = len; chain(this.links.art, 8, Math.max(12, len)) }
      swing *= Math.exp(-dt * 2)
      const a = Math.sin(g.clock.now * 7) * swing
      this.links.rot = a; this.sprite.rot = a; if (!held) this.sprite.x = at().x - Math.sin((a * Math.PI) / 180) * (this.sprite.y - hook().y)
    })
    g.tap(this.sprite, () => { swing = 9; g.sfx('bell', { pitch: 0.6, vol: 0.7 }) })
    let creak = 0
    const ctl = g.drag(this.sprite, {
      home: false, keep: true, lift: 1.04, quiet: true, front: false,
      limit: p => ({ x: at().x, y: Math.max(at().y - 6, Math.min(at().y + PULL, at().y + (p.y - at().y) * GIVE)) }),
      onGrab: () => { held = true; swing = 0; creak = this.sprite.y; g.sfx('click', { pitch: 0.7 }) },
      onMove: () => {
        if (pulled) return
        if (Math.abs(this.sprite.y - creak) > 24) { creak = this.sprite.y; g.sfx('creak', { pitch: 0.8 + (this.sprite.y - at().y) / 300, vol: 0.7 }) }
        if (this.sprite.y < at().y + PULL - 3) return
        pulled = true
        ctl.enabled = false
        g.sfx('thud'); g.sfx('bell', { pitch: 0.5 })
        onPulled()
      },
      onEnd: cancelled => {
        held = false
        if (!pulled && !cancelled && this.sprite.y > at().y + 26) onShort()
        void this.sprite.to({ y: pulled ? at().y - 190 : at().y }, pulled ? { d: 0.4, ease: 'inBack' } : { d: 0.7, ease: 'elastic' })
        if (pulled) this.leave(); else g.sfx('boing', { vol: 0.6 })
      },
    })
  }
  /** Where a hint must pull to, for the weight to come all the way. */
  get goal(): Pt { return { x: this.sprite.x, y: this.sprite.y + PULL / GIVE + 12 } }
  private leave(): void {
    for (const s of [this.sprite, this.links, this.bracket]) void s.to({ alpha: 0 }, { d: 0.4 }).then(() => s.remove())
  }
}
