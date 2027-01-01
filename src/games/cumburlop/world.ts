import { C, cut, darken, el, lighten, setMarkup, type Game, type Pt, type Sprite } from '../../kit'
import { basin, closeUp, DEPTH, GAP, GAP_RUN, mixCam, POLE, restCam, runCam, SHEET_H, sheetsIn, STANDING, TOWER, TOWER_L, TOWER_R, type Cam, type Scene } from './layout'
import { P } from './palette'
import { Sheet } from './sheet'
import { Pool } from './water'

const STOREY = [P.coral, P.sun, P.aqua, '#C77BD9'] as const
/** One storey of the tower and its sheet. */
interface Row { storey: Sprite; hook: Sprite; flash: Sprite; sheet: Sheet; hit: Sprite; swing: { a: number; v: number } }

const storeyArt = (i: number) => {
  const c = STOREY[i], tilt = [-1.6, 1.4, -1.2, 1.8][i]
  const planks = [-34, 0, 34].map(y => `<path d="M-70 ${y}H70" stroke="${darken(c, 0.12)}" stroke-width="3" opacity=".6"/>`).join('')
  const trim = Array.from({ length: 6 }, (_, k) => `<path d="M${-78 + k * 26} -74H${-52 + k * 26}V-62Q${-65 + k * 26} -46 ${-78 + k * 26} -62Z" fill="${k % 2 ? P.cream : darken(c, 0.16)}"/>`).join('')
  return `<g transform="rotate(${tilt})">${cut.rect(-74, -72, 148, 146, 16, c, { sh: 7 })}${planks}<circle r="56" fill="${darken(c, 0.14)}"/><circle r="56" fill="none" stroke="${P.cream}" stroke-width="4" stroke-dasharray="11 12" stroke-linecap="round" opacity=".9"/><g>${trim}</g>
    ${[[-62, 62], [62, 62]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="${lighten(c, 0.45)}"/>`).join('')}</g>`
}
const hookArt = `<g transform="translate(0 -52)">${cut.rect(-17, -11, 34, 20, 7, P.navy, { sh: 2 })}${cut.stroke('M0 4V40C0 58 -24 60 -25 42', '#F2B430', 11, { sh: 3 })}<path d="M-2 8V34" stroke="#FFE08A" stroke-width="3.500" stroke-linecap="round"/><circle cx="-25" cy="41" r="7.500" fill="#F2B430"/></g>`
const boardArt = `${cut.path('M-66 -8H286Q296 -8 296 2Q296 12 286 12H-66Z', P.coral, { sh: 7 })}<path d="M-66 -8H286Q292 -8 295 -3H-66Z" fill="${lighten(P.coral, 0.35)}"/>${[200, 232, 264].map(x => `<path d="M${x} -8h15l-10 20h-15Z" fill="${P.cream}"/>`).join('')}`

/** What people leave lying around; seen where the screen is taller than the scene. Flip-flops that can only be Halit's. */
const LITTER = `<g transform="translate(-262 0) rotate(-6)">${cut.rect(-118, -40, 236, 80, 8, P.cream, { sh: 5 })}${[-92, -46, 0, 46, 92].map(x => `<rect x="${x - 10}" y="-40" width="20" height="80" fill="${P.coral}"/>`).join('')}</g>
  <g transform="translate(20 4)">${[-22, 24].map((x, i) => `<g transform="translate(${x} ${i * 8}) rotate(${i ? 12 : -6})">${cut.path('M-15 -50C-15 -66 15 -66 15 -50L12 46C12 60 -12 60 -12 46Z', '#FF8A1F', { sh: 4 })}<path d="M0 -38L-12 -8M0 -38L12 -8" stroke="${P.cream}" stroke-width="6" stroke-linecap="round"/></g>`).join('')}</g>
  <g transform="translate(206 -4)"><path d="M-30 -24Q0 -72 30 -24" fill="none" stroke="${P.cream}" stroke-width="6"/>${cut.path('M-36 -26H36L26 36Q24 42 18 42H-18Q-24 42 -26 36Z', P.aqua, { sh: 5 })}<path d="M-36 -26H36L34 -12H-34Z" fill="${lighten(P.aqua, 0.4)}"/><path d="M62 44L86 -34" stroke="${P.wood}" stroke-width="8" stroke-linecap="round"/><path d="M52 34L74 42L66 66Q56 72 48 62Z" fill="${P.magenta}"/></g>`

/** Tower, sheets, board and pool on one sprite that is moved and scaled like a camera. All positions follow from the state on every frame. */
export class World {
  readonly root: Sprite
  /** People on the lift, on the board or falling above the first sheet, and in the pool. */
  readonly liftSlot: Sprite; readonly topSlot: Sprite; readonly poolSlot: Sprite; readonly deckSlot: Sprite
  /** Like the root, but in front of the pictures. */
  readonly overSlot: Sprite
  readonly rows: Row[] = []
  readonly pool: Pool
  readonly lift: Sprite
  cam: Cam = { x: 0, y: 0, s: 1 }
  /** 0 = planning view, 1 = the camera falls with the diver and the sheets have sprung apart. */
  run = 0
  /** 0…1: how close the camera has come to the pool alone, or to the pool with the bathers beside it. */
  near = 0
  private nearTo: 'pool' | 'deck' = 'deck'
  /** What the falling camera looks at, in column units. */
  look = STANDING
  gap = GAP
  /** 0 = the lift is down at the pool, 1 = up at the board. */
  liftAt = 1
  scene: Scene = 1
  private from: Scene = 1
  private change = { t: 1 }
  private shakeBy = 0
  private follow = STANDING
  private readonly ground: Sprite; private readonly litter: Sprite; private readonly frame: SVGGElement
  private readonly board: Sprite
  private key = ''

  constructor(private g: Game, parent: Sprite, over: Sprite) {
    const add = (markup = '', inert = true, to: Sprite = this.root) => g.add(markup, { parent: to, inert })
    this.root = g.add('', { parent }); this.overSlot = g.add('', { parent: over })
    this.ground = add(`<path d="M-5000 -10H5000V4000H-5000Z" fill="${P.sand}"/><path d="M-5000 -10H5000V8H-5000Z" fill="${lighten(P.sand, 0.5)}"/><path d="M-5000 62H5000M-5000 150H5000M-5000 270H5000" stroke="${darken(P.sand, 0.07)}" stroke-width="5"/><path d="${Array.from({ length: 40 }, (_, i) => `M${-2400 + i * 130} 10l${(i - 20) * 2.5} 50M${-2340 + i * 130} 66l${(i - 20) * 3} 80`).join('')}" stroke="${darken(P.sand, 0.07)}" stroke-width="5"/>`)
    this.litter = g.add(LITTER, { parent: this.ground, inert: true })
    const poolBack = add()
    this.frame = el('g', {}, add().art)
    this.liftSlot = add('', false)
    this.lift = add(`${cut.rect(-64, 0, 128, 14, 7, P.navy, { sh: 4 })}<path d="M-58 2V-64M58 2V-64" stroke="${P.navy}" stroke-width="7" stroke-linecap="round"/><path d="M-58 -40H58" stroke="${P.navy}" stroke-width="5" opacity=".55"/>`, true, this.liftSlot)
    const tower = add('', false), rowsG = add('', false)
    this.board = add(boardArt); this.board.at(-250, 10)
    const hits = add('', false)
    for (let i = 3; i >= 0; i--) {
      const card = add('', true, rowsG), slot = add('', false, rowsG), front = add('', true, rowsG)
      const storey = add(storeyArt(i), true, tower), flash = add('<rect x="-74" y="-72" width="148" height="146" rx="16" fill="#fff"/>', true, tower), hook = add(hookArt, true, tower)
      flash.alpha = 0
      this.rows[i] = { storey, hook, flash, sheet: new Sheet(card, slot, front, STOREY[i]), hit: add('', false, hits), swing: { a: 0, v: 0 } }
    }
    this.topSlot = add('', false); this.poolSlot = add('', false)
    const poolFront = add(), spray = add()
    this.deckSlot = add('', false)
    this.pool = new Pool(g, poolBack, poolFront, spray)
    spray.toFront()
  }
  /** Height of the lift floor. */
  get liftY(): number { return (1 - this.liftAt) * (this.waterY - 10) }
  get count(): number { return sheetsIn(this.scene) }
  rowY(i: number): number { return this.gap * (i + 0.5) }
  /** The water line. Glides while the tower grows. */
  get waterY(): number { return this.gap * (sheetsIn(this.from) + (sheetsIn(this.scene) - sheetsIn(this.from)) * this.change.t) }
  /** The planning camera of this scene, whatever the camera does now. */
  get rest(): Cam { return mixCam(restCam(this.g.portrait, this.from), restCam(this.g.portrait, this.scene), this.change.t) }
  toGlass(p: Pt): Pt { return { x: this.cam.x + p.x * this.cam.s, y: this.cam.y + p.y * this.cam.s } }
  toColumn(p: Pt, cam = this.cam): Pt { return { x: (p.x - cam.x) / cam.s, y: (p.y - cam.y) / cam.s } }

  /** Rebuild for another number of sheets. */
  setScene(scene: Scene, d = 0.7): void {
    this.from = this.scene; this.scene = scene; this.change.t = 0
    if (d) void this.g.tween(this.change, { t: 1 }, { d, ease: 'inOut' }); else this.change.t = 1
    this.rows.forEach((r, i) => {
      const on = i < this.count, y = this.rowY(i)
      // A new storey is at its place, and still invisible, before the tower has grown past it.
      if (on && !r.storey.visible) { r.storey.alpha = r.hook.alpha = 0; r.storey.at(TOWER, y); r.hook.at(TOWER, y); r.sheet.card.at(0, y); r.sheet.front.at(0, y) }
      for (const s of [r.storey, r.hook, r.hit, r.sheet.card, r.sheet.front]) s.visible = on
    })
  }
  /** Move in on the payoff, or back (`null`). */
  focus(on: 'pool' | 'deck' | null, d = 0.8): void {
    if (on) this.nearTo = on
    void this.g.tween<World>(this, { near: on ? 1 : 0 }, { d, ease: 'inOut' })
  }
  shake(by: number): void { this.shakeBy = Math.max(this.shakeBy, by) }
  /** The board whips down and swings out. */
  bounceBoard(deg = 7): void { this.board.rot = deg; void this.board.to({ rot: 0 }, { d: 0.9, ease: 'elastic' }) }
  flashRow(i: number): void {
    const r = this.rows[i]
    r.flash.alpha = 0.75; void r.flash.to({ alpha: 0 }, { d: 0.45 }); void r.storey.pop(1.07)
  }
  nudgeHook(i: number, v = 260): void { this.rows[i].swing.v += v }

  tick(dt: number, now: number): void {
    const { g } = this, n = this.count, gap = (this.gap = GAP + (GAP_RUN - GAP) * this.run), water = this.waterY
    this.follow += (this.look - this.follow) * (1 - Math.exp(-dt * 13))
    const rc = runCam(g.portrait), rest = this.rest
    // At the bottom the camera waits for her: the water comes to rest in the lower third.
    const fall: Cam = { x: rc.x, s: rc.s, y: Math.max(g.H * 0.45 - rc.s * this.follow, g.H * (g.portrait ? 0.72 : 0.74) - rc.s * water) }
    this.cam = mixCam(rest, fall, this.run)
    if (this.near > 0) {
      const [l, r] = this.pool.walls, left = this.nearTo === 'pool' ? rest.x + rest.s * (l - 26) : 0, floor = GAP * (water / gap) + DEPTH + 24
      // Upright there is room below: a strip of beach stays in the picture.
      const bottom = g.portrait ? Math.min(1090, g.view.y + g.view.h - 60) : g.H - 14
      this.cam = mixCam(this.cam, closeUp(rest, left, rest.x + rest.s * (r + 26), rest.y + rest.s * floor, g.W, bottom), this.near)
    }
    this.shakeBy *= Math.exp(-dt * 7)
    const q = this.shakeBy > 0.3 ? this.shakeBy : 0
    for (const s of [this.root, this.overSlot]) { s.at(this.cam.x + Math.sin(now * 61) * q, this.cam.y + Math.cos(now * 73) * q); s.scale = this.cam.s }
    this.rows.forEach((r, i) => {
      if (i >= n) return
      const y = this.rowY(i)
      // A new storey appears as the tower grows past it.
      r.storey.alpha = r.hook.alpha = Math.max(0, Math.min(1, ((water - gap * i) / gap - 0.5) * 2))
      for (const s of [r.storey, r.flash, r.hit]) s.at(TOWER, y)
      r.sheet.card.at(0, y); r.sheet.front.at(0, y); r.hook.at(TOWER, y)
      r.swing.v += (-r.swing.a * 150 - r.swing.v * 3.2) * dt; r.swing.a += r.swing.v * dt
      r.hook.rot = Math.max(-38, Math.min(38, r.swing.a))
    })
    this.ground.at(0, water)
    this.litter.visible = g.portrait
    this.litter.at(0, (1100 - rest.y) / rest.s - GAP * (water / gap)); this.litter.scale = 0.85 / rest.s
    for (const s of Object.values(this.pool.parts)) s.at(0, water)
    const [l0, r0] = basin(g.portrait, this.from), [l1, r1] = basin(g.portrait, this.scene), t = this.change.t
    this.pool.setWalls(Math.round(l0 + (l1 - l0) * t), Math.round(r0 + (r1 - r0) * t))
    this.pool.tick(dt, now)
    this.lift.at(TOWER, this.liftY)
    this.drawFrame(water, gap)
    const h = Math.max(SHEET_H, Math.min(gap, 118 / this.cam.s))
    const key = h.toFixed(0)
    if (key !== this.key) { this.key = key; for (const r of this.rows) r.hit.setHit([TOWER_L - TOWER, -h / 2, POLE - TOWER_L, h]) }
  }
  private frameKey = ''
  /** Poles and the folding lattice, as long as the tower is now. */
  private drawFrame(water: number, gap: number): void {
    const key = `${water.toFixed(0)} ${gap.toFixed(0)}`
    if (key === this.frameKey) return
    this.frameKey = key
    const l = TOWER_L + 12, r = TOWER_R - 12, half = 60
    let x = ''
    for (let y = 0, i = 0; y < water - 1; y += gap, i++) {
      const top = i ? y - gap / 2 + half : 16, end = Math.min(water, y + gap / 2 - half)
      x += `M${l} ${top}L${r} ${end}M${r} ${top}L${l} ${end}`
    }
    const last = water - gap / 2 + half
    x += `M${l} ${last}L${r} ${water}M${r} ${last}L${l} ${water}`
    const rail = `M${l} 0V${water}M${r} 0V${water}`
    setMarkup(this.frame, `<path d="${rail}" stroke="${C.ink}" stroke-width="13" opacity=".14" transform="translate(4 5)"/><path d="${x}" stroke="${P.deep}" stroke-width="10" stroke-linecap="round"/><path d="${rail}" stroke="${P.cream}" stroke-width="13"/><path d="${rail}" stroke="${P.magenta}" stroke-width="13" stroke-dasharray="20 20"/>
      <path d="M${l} 8V-96" stroke="${P.cream}" stroke-width="11" stroke-linecap="round"/><path d="M${l} -92C${l + 30} -106 ${l + 44} -78 ${l + 76} -90L${l + 62} -70L${l + 74} -50C${l + 44} -42 ${l + 30} -66 ${l} -54Z" fill="${P.magenta}"/>
      <path d="M${POLE + 2} -64V${water + 6}" stroke="${C.ink}" stroke-width="18" opacity=".14" transform="translate(4 5)"/><path d="M${POLE + 2} -64V${water + 6}" stroke="${P.cream}" stroke-width="18" stroke-linecap="round"/><path d="M${POLE + 2} -50V${water}" stroke="${P.aqua}" stroke-width="18" stroke-dasharray="26 26"/><circle cx="${POLE + 2}" cy="-74" r="17" fill="${P.sun}"/><circle cx="${POLE - 4}" cy="-80" r="5" fill="#FFF1B8"/>`)
  }
}
