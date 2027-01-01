import { cut, darken, el, lighten, setMarkup, type Control, type Game, type Pt, type Sprite } from '../../kit'
import { silhouette, still } from './figure'
import { pictureSize, POLE, RACK_PICTURE, rackCells, TOWER, TOWER_L } from './layout'
import { P, PIC_COLOUR } from './palette'
import { simulate, START, type Hook, type Pic, type State } from './plan'
import type { Who } from './rig'
import type { World } from './world'

const MOOD = { star: 'happy', ball: 'joy', pencil: 'wow', teapot: 'cheeky' } as const
/** Arrow once round the rim. */
const ARROW = (() => {
  const r = 46, at = (deg: number, k = r) => { const a = (deg * Math.PI) / 180; return `${(Math.cos(a) * k).toFixed(1)} ${(Math.sin(a) * k).toFixed(1)}` }
  return `<path d="M${at(-62)}A${r} ${r} 0 1 1 ${at(-118)}" fill="none" stroke="${P.sun}" stroke-width="9" stroke-linecap="round"/><path d="M${at(-106, r - 16)}L${at(-92, r)}L${at(-112, r + 15)}Z" fill="${P.sun}" stroke="${P.sun}" stroke-width="5" stroke-linejoin="round"/>`
})()
const figureIn = (who: Who, s: State, k: number) => `<g transform="scale(${k})">${silhouette(who, s.pose, P.cream, 6)}${still(who, s.pose, MOOD[s.pose as keyof typeof MOOD] ?? 'smile', undefined, true)}</g>`
/** A round board with one figure, radius 60. The figure is a group of its own, so that it can turn over. */
function pictureArt(pic: Pic, who: Who, pose: State['pose']): string {
  const c = PIC_COLOUR[pic]
  return `${cut.circle(0, 0, 60, darken(c, 0.2), { sh: 6 })}<circle r="54" fill="${c}"/><path d="M-50 -18A54 54 0 0 1 20 -50Q-20 -30 -50 -18Z" fill="${lighten(c, 0.35)}" opacity=".7"/>${pic === 'takla' ? ARROW : ''}
    <g class="fig">${pic === 'takla' ? figureIn(who, { pose, flip: false }, 0.4) : figureIn(who, { pose, flip: false }, 0.56)}</g><circle cy="-52" r="5.500" fill="${P.cream}"/><circle cy="-52" r="2.800" fill="${P.navy}"/>`
}

interface Picture {
  pic: Pic
  sprite: Sprite
  /** Number of its hook, or of its cell in the rack. */
  hook: number | null; cell: number
  /** Distance to where it belongs; springs back to nothing. */
  dx: number; dy: number; vx: number; vy: number
  swing: number; spin: number
  size: number
  turn: number; goal: number
  /** What the somersault picture shows. */
  pose: State['pose']
  gone: boolean
  inner: SVGGElement
  ctl: Control[]
}

/** Rack, hooks and all pictures. Where a picture belongs is data; where it is drawn follows from that on every frame. */
export class Pictures {
  /** What hangs: one entry per hook. */
  hooks: (Picture | null)[] = []
  enabled = false
  /** 1 = the rack is there, 0 = slid out of the picture. */
  shown = 0
  selected: Picture | null = null
  /** The picture that leans out of the rack to help. */
  leaning: Picture | null = null
  held: Picture | null = null
  private cells: (Picture | null)[] = []
  private kinds: Pic[] = []
  private endless = false
  /** Without a rack, pictures that are dropped anywhere go back to their hook. */
  hasRack = true
  private who: Who = 'nine'
  private readonly board: Sprite; private readonly layer: Sprite
  private near = -1
  private aim: Pt = { x: 0, y: 0 }
  private cancelled = false
  private all = new Set<Picture>()

  constructor(private g: Game, private world: World, parent: Sprite, private on: {
    /** The plan is different now. `row`: the hook that got something (or lost it). */
    changed: (row: number, pic: Pic | null) => void
    /** A finger on a hanging picture. */
    tapped: (row: number) => void
    touched: () => void
  }) {
    this.board = g.add('', { parent, inert: true })
    this.layer = g.add('', { parent })
    g.onLayout(() => this.drawBoard())
  }
  get plan(): Hook[] { return this.hooks.map(p => p?.pic ?? null) }
  /** What lies in the rack now (endless racks always have everything). */
  get stock(): Pic[] { return this.cells.filter(p => p !== null).map(p => p.pic) }

  /** New puzzle: everything old flies off. */
  deal(rows: number, rack: Pic[], endless: boolean, hung: Hook[], who: Who): void {
    for (const p of this.all) this.discard(p)
    this.who = who; this.endless = endless; this.hasRack = rack.length > 0; this.kinds = [...rack]
    this.selected = this.leaning = null
    this.cells = rack.map((pic, i) => this.make(pic, { cell: i }))
    this.hooks = Array.from({ length: rows }, (_, i) => (hung[i] ? this.make(hung[i], { hook: i }) : null))
    this.drawBoard(); this.reveal()
  }
  /** Another diver: the same pictures show somebody else. */
  recast(who: Who): void {
    this.who = who
    for (const p of this.all) if (!p.gone) this.paint(p)
  }
  /** Nobody needs the rack now. Once it has slid away, its pictures are blank until the next `recast`, because six people falling are enough to draw. */
  stow(): void {
    void this.g.tween(this, { shown: 0 }, { d: 0.5, ease: 'in' }).then(() => { if (this.shown < 0.01) for (const p of this.all) if (p.hook === null) p.inner.replaceChildren() })
  }
  private make(pic: Pic, at: { hook?: number; cell?: number }, quiet = false): Picture {
    const sprite = this.g.add('', { parent: this.layer }), inner = el('g', {}, sprite.art)
    const p: Picture = { pic, sprite, hook: at.hook ?? null, cell: at.cell ?? -1, dx: 0, dy: 0, vx: 0, vy: 0, swing: 0, spin: 0, size: quiet ? 1 : 0.01, turn: 0, goal: 0, pose: 'pencil', gone: false, inner, ctl: [] }
    sprite.setHit(62)
    this.paint(p); this.all.add(p)
    if (!quiet) void this.g.tween(p, { size: 1 }, { d: 0.4, ease: 'back', delay: 0.06 * (at.cell ?? at.hook ?? 0) })
    const drag = this.g.drag(sprite, {
      home: false, keep: true, quiet: true, lift: 1.08,
      onGrab: pt => this.grab(p, pt),
      onMove: pt => this.carry(p, pt),
      onEnd: c => { this.cancelled = c; this.letGo(p) },
      onMiss: () => { if (!this.cancelled) this.drop(p) },
    })
    p.ctl = [drag, this.g.tap(sprite, () => this.tap(p))]
    return p
  }
  private paint(p: Picture): void { setMarkup(p.inner, pictureArt(p.pic, this.who, p.pic === 'takla' ? p.pose : (p.pic as State['pose']))) }
  /** Gone at once: another one of its kind lies in the same place. */
  private drown(p: Picture): void { p.gone = true; for (const c of p.ctl) c.off(); p.sprite.remove(); this.all.delete(p) }
  private discard(p: Picture): void {
    if (p.gone) return
    p.gone = true
    for (const c of p.ctl) c.off()
    p.sprite.touchable = false
    void this.g.tween(p, { size: 0.01 }, { d: 0.22, ease: 'in' }).then(() => { p.sprite.remove(); this.all.delete(p) })
  }

  // ------------------------------------------------------------------ hands

  private usable(p: Picture): boolean { return this.enabled && !p.gone }
  private grab(p: Picture, pt: Pt): void {
    this.on.touched()
    this.aim = pt
    if (!this.usable(p)) return
    this.held = p
    if (this.leaning === p) this.leaning = null
    this.g.sfx('grab', { pitch: 1 + p.cell * 0.05 })
    p.vx = p.vy = 0
    // An endless rack shows at once that there are more.
    if (this.endless && p.hook === null && p.cell >= 0) { this.cells[p.cell] = this.make(p.pic, { cell: p.cell }, true); this.cells[p.cell]!.sprite.toBack(); p.cell = -1 }
  }
  private carry(p: Picture, pt: Pt): void {
    if (this.held !== p) return
    p.spin += (pt.x - this.aim.x) * 1.6
    this.aim = pt
    const row = this.rowAt(pt)
    if (row !== this.near) { this.near = row; if (row >= 0) { this.g.sfx('tap', { pitch: 1.2 + row * 0.12, vol: 0.5 }); this.world.nudgeHook(row, 140) } }
  }
  private letGo(p: Picture): void {
    if (this.held !== p) return
    this.held = null; this.near = -1
    // Keep it where the finger left it; the spring does the rest.
    const home = this.homeOf(p)
    p.dx = p.sprite.x - home.x; p.dy = p.sprite.y - home.y
    if (p.hook === null && p.cell < 0) this.toRack(p)
  }
  private drop(p: Picture): void {
    if (!this.usable(p)) return
    const row = this.rowAt(this.aim)
    if (row >= 0) return this.hang(p, row)
    if (p.hook === null || !this.hasRack) { this.g.sfx('swish', { vol: 0.6 }); return }
    const from = p.hook
    this.hooks[from] = null; p.hook = null
    this.toRack(p); this.g.sfx('swish'); this.settle(from, null)
  }
  /** The row under a finger: anywhere between tower and pole, with 40 units to spare. */
  private rowAt(pt: Pt): number {
    const w = this.world, q = w.toColumn(pt), slack = 40 / w.cam.s
    if (q.x < TOWER_L - slack || q.x > POLE + slack || q.y < -150 || q.y > w.waterY + slack) return -1
    return Math.max(0, Math.min(w.count - 1, Math.floor(q.y / w.gap)))
  }
  private tap(p: Picture): void {
    this.letGo(p)
    if (!this.usable(p)) return
    // Lifted off an endless stack and put straight back: it is the top one again.
    if (this.endless && p.hook === null && this.cells[p.cell] !== p) { const twin = this.cells[p.cell]; if (twin) this.drown(twin); this.cells[p.cell] = p }
    const sel = this.selected
    if (p.hook !== null) {
      if (sel) { this.select(null); this.hang(sel, p.hook) } else this.on.tapped(p.hook)
      return
    }
    const bare = this.hooks.map((h, i) => (h ? -1 : i)).filter(i => i >= 0)
    if (this.wanted?.pic === p.pic && this.wanted.row !== null) { this.hang(p, this.wanted.row); return }
    if (bare.length === 1) { this.hang(p, bare[0]); return }
    if (sel === p) { this.select(null); this.g.sfx('tap'); return }
    this.select(p); this.g.sfx('pop', { pitch: 1.1 }); void p.sprite.pop(1.1)
    this.hooks.forEach((_, i) => this.world.nudgeHook(i, 320))
  }
  /** Full help: this picture knows its hook when it is tapped. */
  wanted: { pic: Pic; row: number | null } | null = null
  select(p: Picture | null): void { this.selected = p }
  /** A tap on a row while a picture is standing up. True if it took it. */
  offer(row: number): boolean {
    const p = this.selected
    if (!p || !this.enabled) return false
    this.select(null); this.hang(p, row)
    return true
  }

  // ------------------------------------------------------------------ where things belong

  hang(p: Picture, row: number): void {
    const old = this.hooks[row], from = p.hook, at = { x: p.sprite.x, y: p.sprite.y }
    if (old === p) { this.g.sfx('snap', { pitch: 0.9 }); p.spin += 160; this.on.changed(row, p.pic); return }
    // Whoever was dragged has left a twin behind already; whoever was tapped leaves one now.
    if (from === null && p.cell >= 0 && this.cells[p.cell] === p) this.cells[p.cell] = this.endless ? this.make(p.pic, { cell: p.cell }, true) : null
    if (from !== null) this.hooks[from] = null
    if (old) {
      const o = { x: old.sprite.x, y: old.sprite.y }
      old.hook = null
      if (from !== null) { this.hooks[from] = old; old.hook = from; this.world.nudgeHook(from) } else this.toRack(old)
      const h = this.homeOf(old); old.dx = o.x - h.x; old.dy = o.y - h.y
    }
    this.hooks[row] = p; p.hook = row; p.cell = -1
    const h = this.homeOf(p)
    p.dx = at.x - h.x; p.dy = at.y - h.y; p.vx = p.vy = 0
    p.sprite.toFront()
    p.spin += 220
    this.world.nudgeHook(row, 300)
    this.settle(row, p.pic)
  }
  private toRack(p: Picture): void {
    p.hook = null
    if (!this.hasRack) return
    const from = { x: p.sprite.x, y: p.sprite.y }
    if (this.endless) {
      p.cell = this.kinds.indexOf(p.pic)
      // The stack swallows it on arrival.
      this.g.after(0.3, () => { if (p.cell >= 0 && p.hook === null && this.cells[p.cell] !== p && this.held !== p) this.drown(p) })
    } else {
      const own = this.kinds.findIndex((k, i) => k === p.pic && !this.cells[i])
      p.cell = own >= 0 ? own : this.cells.findIndex(c => !c)
      if (p.cell < 0) { p.cell = this.cells.length; this.cells.push(null) }
      this.cells[p.cell] = p
    }
    const h = this.homeOf(p)
    p.dx = from.x - h.x; p.dy = from.y - h.y
  }
  private settle(row: number, pic: Pic | null): void { this.reveal(); this.on.changed(row, pic) }
  /** Every hanging picture shows the diver exactly as she will be in its row. */
  private reveal(): void {
    const states = simulate(this.plan)
    this.hooks.forEach((p, i) => {
      if (!p) return
      const before = i ? states[i - 1] : START, s = states[i]
      this.turnTo(p, s.flip)
      if (p.pic === 'takla' && p.pose !== before.pose) { p.pose = before.pose; this.paint(p) }
    })
    for (const c of this.all) if (c.hook === null && !c.gone) { this.turnTo(c, false); if (c.pic === 'takla' && c.pose !== 'pencil') { c.pose = 'pencil'; this.paint(c) } }
  }
  private turnTo(p: Picture, flip: boolean): void {
    const goal = flip ? 180 : 0
    if (goal === p.goal) return
    p.goal = goal
    void this.g.tween(p, { turn: goal }, { d: 0.45, ease: 'back' })
  }
  /** The sprite of a kind in the rack, or the picture on a hook. */
  find(from: 'rack' | number, pic: Pic): Picture | null { return from === 'rack' ? this.cells.find(c => c?.pic === pic) ?? null : this.hooks[from] }
  private rackOffset(): Pt { const k = 1 - this.shown; return this.g.portrait ? { x: 0, y: k * 420 } : { x: k * (this.g.view.x + this.g.view.w - 680), y: 0 } }
  hookSpot(row: number): Pt { return this.world.toGlass({ x: TOWER, y: this.world.rowY(row) }) }
  cellSpot(cell: number): Pt { const c = rackCells(this.g.portrait, Math.max(1, this.cells.length))[Math.max(0, cell)] ?? { x: 860, y: 424 }, o = this.rackOffset(); return { x: c.x + o.x, y: c.y + o.y } }
  /** Somewhere on the tower, between two hooks. */
  get between(): Pt { const { world: w } = this; return w.toGlass({ x: TOWER, y: w.gap * Math.max(1, Math.floor(w.count / 2)) }) }
  /** Along the pictures in the rack, for a hand that means "one of these". `but`: kinds that are not meant. */
  along(but: readonly Hook[] = []): Pt[] {
    // Two columns are walked like a snake.
    const order = this.g.portrait || this.cells.length <= 3 ? [0, 1, 2, 3, 4] : [0, 1, 3, 2, 4], all = order.map(i => this.cells[i]).filter(p => !!p), some = all.filter(p => !but.includes(p.pic))
    return (some.length ? some : all).map(p => this.homeOf(p))
  }
  homeOf(p: Picture): Pt { return p.hook !== null ? this.hookSpot(p.hook) : this.cellSpot(p.cell) }

  tick(dt: number, now: number): void {
    const { world: w } = this, o = this.rackOffset(), hung = (pictureSize(w.rest.s) / 120) * (w.cam.s / w.rest.s)
    // In a close-up nobody needs the plan.
    this.layer.alpha = 1 - w.near; this.layer.visible = w.near < 1
    this.board.at(o.x, o.y); this.board.visible = this.shown > 0.01 && this.hasRack
    for (const p of this.all) {
      const held = this.held === p
      if (!held) {
        // A springy way home: fast, one small overshoot.
        for (const [d, v] of [['dx', 'vx'], ['dy', 'vy']] as const) { p[v] += (-p[d] * 420 - p[v] * 30) * dt; p[d] += p[v] * dt }
        const h = this.homeOf(p)
        p.sprite.at(h.x + p.dx, h.y + p.dy)
      }
      const on = p.hook !== null && !held, rackUp = p === this.selected ? Math.sin(now * 7) * 5 - 12 : p === this.leaning ? Math.sin(now * 5) * 6 - 8 : 0
      p.spin += (-p.swing * 130 - p.spin * 4.5) * dt; p.swing += p.spin * dt
      const swing = Math.max(-34, Math.min(34, p.swing)) + (on ? w.rows[p.hook!].swing.a * 0.5 : 0) + (p === this.leaning ? Math.sin(now * 5) * 9 : 0)
      const near = held ? RACK_PICTURE / 120 : on ? hung : RACK_PICTURE / 120
      const size = near * p.size * (p === this.selected ? 1.1 : 1)
      p.inner.setAttribute('transform', `translate(0 ${rackUp.toFixed(1)}) scale(${size.toFixed(3)}) translate(0 -52) rotate(${swing.toFixed(1)}) translate(0 52)`)
      // In the rack the somersault keeps showing what it does.
      const roll = p.pic === 'takla' && p.hook === null && !held ? (now * 90) % 360 : p.turn
      p.inner.querySelector('.fig')?.setAttribute('transform', `rotate(${roll.toFixed(1)})`)
    }
  }
  /** Everything wobbles that has to do with this hook. */
  rattle(row: number): void { const p = this.hooks[row]; if (p) { p.spin += 260; void p.sprite.pop(1.08) } this.world.nudgeHook(row, 300) }
  flash(row: number): void { const p = this.hooks[row]; if (p) void p.sprite.pop(1.25) }

  private drawBoard(): void {
    const { g } = this, cells = rackCells(g.portrait, Math.max(1, this.cells.length))
    const pegs = cells.map(c => `<circle cx="${c.x}" cy="${c.y}" r="54" fill="${darken('#FFF0D0', 0.07)}"/><circle cx="${c.x}" cy="${c.y - 54}" r="7" fill="${P.coral}"/>`).join('')
    if (g.portrait) {
      const l = 14, r = 686
      this.board.draw(`<path d="M${l + 50} 990V1046M${r - 50} 990V1046" stroke="${darken(P.wood, 0.25)}" stroke-width="18" stroke-linecap="round"/>${cut.rect(l, 848, r - l, 160, 26, P.wood, { sh: 9 })}<rect x="${l + 12}" y="860" width="${r - l - 24}" height="134" rx="18" fill="#FFF0D0"/>${pegs}`)
      return
    }
    const l = 726, r = 994, scallops = Array.from({ length: 8 }, (_, i) => { const w = (r - l + 24) / 8, x = l - 12 + i * w; return `<path d="M${x} 150H${x + w}V182Q${x + w / 2} 208 ${x} 182Z" fill="${i % 2 ? P.cream : P.coral}"/>` }).join('')
    this.board.draw(`<path d="M${l + 26} 690V730M${r - 26} 690V730" stroke="${darken(P.wood, 0.25)}" stroke-width="16" stroke-linecap="round"/>${cut.rect(l, 156, r - l, 540, 22, P.wood, { sh: 9 })}<rect x="${l + 13}" y="170" width="${r - l - 26}" height="513" rx="14" fill="#FFF0D0"/>${pegs}
      <g opacity=".16" transform="translate(3 9)"><path d="M${l - 12} 150H${r + 12}V186H${l - 12}Z" fill="${P.navy}"/></g>${scallops}${cut.rect(l - 16, 138, r - l + 32, 20, 10, P.wood, { sh: 4 })}`)
  }
}
