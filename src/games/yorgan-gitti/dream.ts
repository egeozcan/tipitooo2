import { C, Sprite, type Pt } from '../../kit'
import { BEAT } from './beat'
import { BUS, bubbleArt, busArt, plainQuilt, puffArt } from './dreamart'
import { L } from './lines'
import { lumpArt, LUMPS, type LumpId } from './lumps'
import { moveOf, sing } from './moves'
import { sleeper } from './nuriye'
import { P, put } from './palette'
import type { Play } from './play'
import { RANK } from './speech'
import type { Floor } from './tower'
import { LANDS } from './travel'

export const LONGEST = 4
const H = 26
/** Shoves are shown at this share of their size, tilts three times as large. */
const MOVES = { x: 0.95, y: 0.8 }, TILTS = 3
/** How long the tower has to lie still before the dream answers, and how much longer strays wait. */
const ANSWER = 2.6, STRAYS = BEAT * 4

/**
 * What she dreams: a ride in a bed on plain quilts with somebody hidden in each. One after the other, bottom first,
 * they shove whatever lies above them. Whoever builds that tower makes the dream come true.
 */
export class Dream {
  wanted: LumpId[] = []
  /** Which of them have been found and show their faces. */
  private seen = new Set<LumpId>()
  /** Dreams solved in this session. */
  solved = 0
  /** Seconds since every quilt of this dream has had its turn; 0 until then. */
  shown = 0
  /** Between a dream that came true and the next one. */
  waking = true
  private bubble: Sprite
  private sky: Sprite
  /** Two little puffs between the cloud and her head: this is hers. */
  private puffs: Sprite[]
  /** Everything that rides; smaller when there are many of them. */
  private ride: Sprite
  private quilts: Sprite[] = []
  private faces: Sprite[] = []
  private her!: Sprite
  private bus!: Sprite
  private clock = 0
  private turn = -1
  /** The tower the last answer was about; it is not answered twice. */
  private answered = ''
  private strayed = ''
  /** Somebody who had no business in this dream was tried along the way. */
  private clean = true
  onTrue: () => void = () => {}

  constructor(private p: Play) {
    const { g } = p
    this.bubble = g.add('', { alpha: 0 })
    this.puffs = [17, 10].map(r => g.add(puffArt(r), { scale: 0 }))
    // It hangs on the wall, behind everybody's heads.
    for (const s of [...this.puffs, this.bubble]) s.toBack()
    this.sky = g.add('', { parent: this.bubble })
    this.ride = g.add('', { parent: this.bubble })
    g.onLayout(() => this.relayout())
    g.tick(dt => this.frame(dt))
  }
  /** Seconds per turn: long dreams go twice as fast, or nobody would watch them to the end. */
  private get pace(): number { return this.wanted.length > 2 ? 2 : 1 }
  private get here(): boolean { return !this.waking && this.wanted.length > 0 }

  /** A new dream of `n` lumps; after the first one it changes as little as possible. */
  begin(n: number): void {
    const { g } = this.p, rest = g.rnd.shuffle(LUMPS.filter(x => !this.wanted.includes(x)))
    if (!this.wanted.length) this.wanted = rest.slice(0, n)
    else if (this.wanted.length < n) this.wanted.splice(g.rnd.int(0, this.wanted.length), 0, rest[0])
    else this.wanted[g.rnd.int(0, n - 1)] = rest[0]
    this.seen.clear(); this.answered = ''; this.clean = true; this.shown = 0
    // Nobody has tried anything yet, so nobody asks for the door either.
    this.strayed = this.present
    this.waking = false
    this.paint()
    this.replay()
    this.bubble.scale = 0.2
    void this.bubble.to({ scale: 1, alpha: 1 }, { d: 0.5, ease: 'back' })
    this.puffs.forEach((s, i) => { void s.to({ scale: 1 }, { d: 0.4, delay: 0.25 - i * 0.15, ease: 'back' }) })
    g.sfx('bubble', { pitch: 0.7 }); g.sfx('sparkle', { vol: 0.5 })
  }
  /** From the beginning, with sound. */
  replay(): void { this.clock = -0.5; this.turn = -1; void this.bubble.pop(1.06) }
  covers(p: Pt): boolean { const b = this.p.lay.bubble; return this.here && p.x > b.x - 8 && p.x < b.x + b.w + 8 && p.y > b.y - 8 && p.y < b.y + b.h + 8 }

  private relayout(): void {
    const b = this.p.lay.bubble
    this.bubble.at(b.x + b.w / 2, b.y + b.h / 2)
    this.paint()
  }
  private paint(): void {
    const { g } = this.p, b = this.p.lay.bubble
    for (const s of [...this.quilts, ...this.faces, this.her, this.bus]) s?.remove()
    const inside = this.ride.art
    // As large as the cloud allows; a high hop may look out over its edge. In a tall cloud the road lies higher.
    const tall = BUS + this.wanted.length * H + 46, free = b.h - 36, k = Math.min(free / tall, (b.w - 12) / 126)
    this.ride.scale = k
    this.ride.y = b.h / 2 - 20 - (free - tall * k) * 0.35
    this.sky.draw(bubbleArt(b.w, b.h, this.ride.y, 'yorgan-gitti-dream'))
    this.bus = g.add(busArt(), { parent: inside })
    this.quilts = this.wanted.map(() => g.add(plainQuilt(), { parent: inside }))
    this.her = g.add(put(0, 0, sleeper(), 0.27), { parent: inside })
    this.faces = this.wanted.map(id => { const f = g.add(lumpArt(id, 'joy'), { parent: inside, scale: 0.36 }); f.visible = this.seen.has(id); return f })
  }

  private frame(dt: number): void {
    if (!this.here) return
    const { p } = this, n = this.wanted.length, len = 4 / this.pace
    this.clock += dt / BEAT
    if (this.shown || this.clock >= n * len) this.shown += dt
    // One bar of nothing but driving after everybody has had a turn.
    const cycle = n * len + 2
    if (this.clock >= cycle) this.clock -= cycle
    const now = this.clock < 0 ? -1 : Math.floor(this.clock / len), t = (this.clock - now * len) * this.pace
    if (now !== this.turn) { this.turn = now; if (now >= 0 && now < n && !p.g.isTalking && !p.tower.held) sing(p.g, this.wanted[now], { vol: 0.16 }) }
    const m = now >= 0 && now < n ? moveOf(this.wanted[now], t) : { x: 0, y: 0, r: 0 }
    const jog = Math.abs(Math.sin(p.g.clock.now * 7)) * 1.6
    let y = -BUS - jog
    this.bus.y = -jog * 0.5
    for (const w of this.bus.art.querySelectorAll('.wheel')) w.setAttribute('transform', `rotate(${(p.g.clock.now * 300) % 360})`)
    this.sky.$('.dash')?.setAttribute('stroke-dashoffset', String((p.g.clock.now * 60) % 30))
    const place = (s: Sprite, above: boolean, up: number) => {
      const r = above ? (m.r * TILTS * Math.PI) / 180 : 0, lift = above ? m.y * MOVES.y : 0
      s.at((above ? m.x * MOVES.x : 0) + Math.sin(r) * up, y - lift); s.rot = above ? m.r * TILTS : 0
    }
    let pivot = y
    this.quilts.forEach((q, i) => {
      place(q, now >= 0 && i > now, pivot - y)
      const bulge = i === now ? 1.35 + Math.sin(t * Math.PI) * 0.1 : 1
      q.sx = i === now ? 1.08 : 1; q.sy = bulge
      this.faces[i].at(q.x + Math.sin((q.rot * Math.PI) / 180) * 13, q.y + 4); this.faces[i].rot = q.rot
      y -= H * bulge
      if (i === now) pivot = y
    })
    place(this.her, now >= 0 && now < n, pivot - y)
    this.drift()
    this.look()
  }
  /** The puffs rise from her head towards the cloud, and never from behind a quilt. */
  private drift(): void {
    const { x, y } = this.p.tower.herBody.at, b = this.p.lay.bubble, side = x > this.bubble.x ? 1 : -1
    const from = { x: this.bubble.x + side * b.w * 0.42, y: this.bubble.y + b.h * 0.3 }, dx = x - 130 * this.p.lay.her - from.x, dy = y - 90 - from.y, d = Math.max(1, Math.hypot(dx, dy))
    const l = this.p.lay, edge = l.cx - side * (l.quiltW / 2 + 22)
    this.puffs.forEach((s, i) => {
      const px = from.x + (dx / d) * (34 + i * 34), py = from.y + (dy / d) * (34 + i * 34)
      s.at(py < y - 20 ? px : side < 0 ? Math.max(px, edge) : Math.min(px, edge), py + Math.sin(this.p.g.clock.now * 2 + i) * 3)
    })
  }

  // ------------------------------------------------------------------ answers

  private get floors(): readonly Floor[] { return this.p.tower.floors }
  /** The tower as a word, to notice when it has changed. */
  private get present(): string { return this.floors.map(f => f.lump).join() }
  private strays(): Floor[] { return this.floors.filter(f => !this.wanted.includes(f.lump)) }
  /** Wanted, but on the wrong side of another wanted one. New floors go to the bottom, so "down" is what a child can mend. */
  private place(f: Floor): 'right' | 'up' | 'down' {
    const all = this.floors, i = all.indexOf(f), me = this.wanted.indexOf(f.lump), at = (o: Floor) => this.wanted.indexOf(o.lump)
    if (all.some((o, k) => k < i && at(o) > me)) return 'down'
    return all.some((o, k) => k > i && at(o) >= 0 && at(o) < me) ? 'up' : 'right'
  }
  /** After a try, once the tower has rested, everybody shows where they belong. */
  private look(): void {
    const { p } = this, { tower } = p, now = this.present
    if (now !== this.answered) this.calm()
    if (!now || tower.rest < ANSWER || tower.held) return
    if (now !== this.answered) {
      this.answered = now
      const found = this.floors.filter(f => this.wanted.includes(f.lump))
      let news = false
      this.seen.clear()
      for (const f of found) {
        const where = this.place(f)
        if (where === 'right') { this.seen.add(f.lump); news ||= !this.faces[this.wanted.indexOf(f.lump)].visible } else tower.dress(f, where)
      }
      this.wanted.forEach((id, i) => { const f = this.faces[i], on = this.seen.has(id); if (on && !f.visible) void f.pop(1.6); f.visible = on })
      const muddled = found.some(f => f.peek !== 'out')
      if (this.strays().length && now !== this.strayed) this.clean = false
      if (this.seen.size === this.wanted.length && !this.strays().length) { void this.comeTrue(); return }
      if (news) { p.g.sfx('sparkle', { vol: 0.7 }); p.g.burst(this.bubble.x, this.bubble.y, { n: 10, shape: 'star', colors: [C.marigold, '#fff'], power: 220, gravity: 100, size: 13 }) }
      if (muddled) p.speech.say(RANK.tipi, L.tipi.muddled, { every: 25 })
    } else if (this.strayed !== now && tower.rest > ANSWER + STRAYS) {
      // Only one at a time wants the door, or a proud tall tower would feel told off.
      this.strayed = now
      const f = this.strays()[0]
      if (f) { tower.dress(f, 'stray'); p.speech.say(RANK.sleep, L.nuriye.stop, { every: 8 }) }
    }
  }
  /** Everybody pulls their heads in again. */
  private calm(): void { for (const f of this.floors) if (f.peek !== 'out') this.p.tower.dress(f, 'out') }

  private async comeTrue(): Promise<void> {
    const { p } = this, { g } = p
    this.waking = true
    this.solved++
    g.sfx('datdat'); g.sfx('good')
    // Solved without a single stray: everybody honks along.
    if (this.clean) this.floors.forEach((f, i) => { sing(g, f.lump, { full: true, vol: 0.5, delay: 0.25 + i * 0.12 }) })
    g.burst(this.bubble.x, this.bubble.y, { n: 24, colors: ['#FFF9EE', '#E4F1F8', C.lemon], shape: ['dot', 'star'], power: 380, size: 20 })
    void this.bubble.to({ scale: 1.5, alpha: 0 }, { d: 0.35 })
    for (const s of this.puffs) void s.to({ scale: 0 }, { d: 0.2 })
    p.room.travel(LANDS[Math.min(LANDS.length, this.solved) - 1])
    for (const f of this.floors) void g.tween(f, { show: 1 }, { d: 0.2 }).then(() => g.tween(f, { show: 0 }, { d: 0.5 }))
    p.tower.shake(260)
    this.onTrue()
    await g.wait(0.9)
    p.speech.say(RANK.sleep, L.nuriye.slow, { every: 14 })
  }
  /** She has woken up: pop. */
  end(): void {
    if (this.waking) return
    this.waking = true
    this.p.g.sfx('pop', { pitch: 0.8 })
    this.p.g.burst(this.bubble.x, this.bubble.y, { n: 18, colors: [P.cotton, '#E4F1F8'], shape: 'dot', power: 320, size: 22, gravity: 60 })
    void this.bubble.to({ scale: 1.25, alpha: 0 }, { d: 0.16 })
    for (const s of this.puffs) void s.to({ scale: 0 }, { d: 0.16 })
  }

  // ------------------------------------------------------------------ help

  /** What the hand would do: take out a stray, then whoever has to go down, else bring the topmost missing one. */
  next(): { whip: Floor } | { bring: LumpId } | null {
    if (!this.here) return null
    const wrong = this.strays()[0] ?? this.floors.find(f => this.place(f) === 'down')
    if (wrong) return { whip: wrong }
    const top = this.missing.at(-1)
    return top ? { bring: top } : null
  }
  get missing(): LumpId[] { return this.here ? this.wanted.filter(id => !this.floors.some(f => f.lump === id)) : [] }
}
