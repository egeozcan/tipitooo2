import { C, cut, el, lighten, mix, star, type Game, type Sprite } from '../../kit'
import { album, bell, bellBracket, cabinet, camera, clockFace, doily, doorFrame, doorHandle, doorLeaf, drape, FROST, hallway, laceFlower, LACE_DARK, pendulum, plank, RUG, scenery, SHAPE, teapot } from './art'
import { layout, type Lay } from './layout'
import { CHEEK, faceOf, LACE, lookOf, pointingArm, portrait, seatsOf, standingBabaanne, teaGlass, TEA, type Kind } from './people'
import type { Sound } from './sound'

const ID = 'kay-biraz'
/** How much of a person can be seen behind the glass: from the hips to the hat. */
const BUST = { w: 78, h: 152 }
interface Shape { kind: Kind; body: Sprite; press: Sprite }

/** Everything along the wall: door with glass and lace, bell, cabinet, shelf, clock and Babaanne on her feet. */
export class Room {
  readonly camera: Sprite; readonly album: Sprite; readonly baba: Sprite
  private leaf: Sprite; private glass: Sprite; private crowd: Sprite; private laceCloth: Sprite; private handle: Sprite; private glintH: Sprite
  private bell: Sprite; private bracket: Sprite; private glintB: Sprite
  private cabinet: Sprite; private plank: Sprite; private clock: Sprite
  private babaHead: Sprite; private pot: Sprite; private babaTea: Sprite; private stream: Sprite
  private clip: SVGRectElement
  private shapes: Shape[] = []
  private flowers: Sprite[] = []
  private nextNose = 0
  private babaBusy = 0
  open = false
  laced = false

  constructor(private g: Game, private lay: Lay, private snd: Sound) {
    g.defs(`<style>.${ID}-shape [fill]:not([fill="none"]){fill:${SHAPE}}.${ID}-shape [stroke]{stroke:${SHAPE}}.${ID}-shape [opacity]{opacity:1}</style><clipPath id="${ID}-glass"><rect rx="10"/></clipPath>`)
    this.clip = g.root.querySelector(`#${ID}-glass rect`)!
    g.background(g => { const l = layout(g.portrait, 1); return scenery(g.view, l) + hallway(l) + doorFrame(l) })
    const back = { layer: 'back', inert: true } as const
    this.clock = g.add('', back)
    this.cabinet = g.add('', back); this.plank = g.add('', back)
    this.album = g.add(album(), back); this.camera = g.add(camera(), back)
    this.leaf = g.add('', back)
    this.glass = g.add('', { parent: this.leaf, inert: true })
    this.crowd = g.add('', { parent: this.glass, inert: true })
    this.crowd.el.setAttribute('clip-path', `url(#${ID}-glass)`)
    this.laceCloth = g.add('', { parent: this.glass, inert: true, alpha: 0 })
    this.handle = g.add(doorHandle(), { parent: this.leaf, inert: true })
    this.glintH = g.add(glint(), { parent: this.handle, inert: true, alpha: 0 })
    this.bracket = g.add(bellBracket(), back)
    this.bell = g.add(bell(), back)
    this.glintB = g.add(glint(), { ...back, alpha: 0 })
    this.baba = g.add(standingBabaanne(), back)
    this.babaTea = g.add(teaGlass(), { parent: this.baba, inert: true, x: -49, y: -14, scale: 1.05 })
    this.stream = g.add('', { parent: this.baba, inert: true })
    g.add(cut.stroke('M-23 -40Q-38 -30 -46 -12', '#B79BDD', 13, { sh: 2 }) + `<circle cx="-46" cy="-10" r="7.500" fill="#F6C9A4"/>`, { parent: this.baba, inert: true })
    this.pot = g.add(teapot(), { parent: this.baba, inert: true, x: 26, y: -18, scale: 0.72 })
    g.add(cut.stroke('M24 -40Q44 -36 30 -18', '#B79BDD', 13, { sh: 2 }) + `<circle cx="30" cy="-17" r="7.500" fill="#F6C9A4"/>`, { parent: this.baba, inert: true })
    const l = lookOf('babaanne')
    this.babaHead = g.add(`${l.skull}<g class="mask">${faceOf('babaanne', { mood: 'smile' })}</g>${l.hat}`, { parent: this.baba, inert: true, y: l.headY })
    this.baba.idle('breathe', 0.8, 2.8)
    this.glintH.idle('pulse', 2, 1.1); this.glintB.idle('pulse', 2, 1.1)
    this.relay(lay)
  }

  relay(l: Lay): void {
    this.lay = l
    const hx = l.door.x + l.door.w
    this.leaf.draw(doorLeaf(l)).at(hx, l.door.y)
    for (const s of [this.glass, this.handle]) s.moveTo(this.leaf)
    this.glass.draw(`<rect width="${l.glass.w}" height="${l.glass.h}" rx="10" fill="${FROST}"/><path d="M${l.glass.w * 0.12} ${l.glass.h * 0.4}L${l.glass.w * 0.42} 12H${l.glass.w * 0.58}L${l.glass.w * 0.12} ${l.glass.h * 0.6}Z" fill="#fff" opacity=".35"/>`).at(l.glass.x - hx, l.glass.y - l.door.y)
    this.crowd.moveTo(this.glass); this.laceCloth.moveTo(this.glass)
    this.clip.setAttribute('width', String(l.glass.w)); this.clip.setAttribute('height', String(l.glass.h))
    this.handle.at(l.handle.x - hx, l.handle.y - l.door.y); this.glintH.at(26, -16)
    this.bracket.at(l.bell.x, l.bell.y - 12)
    this.bell.at(l.bell.x, l.bell.y - 22); this.glintB.at(l.bell.x - 16, l.bell.y - 2)
    this.cabinet.draw(cabinet(l.cabinet)).at(l.cabinet.x, l.cabinet.y)
    this.plank.draw(plank(l.shelf)).at(l.shelf.x, l.shelf.y)
    this.album.at(l.shelf.x + 26, l.shelf.y + l.shelf.h - 24)
    this.camera.stop()
    if (!this.camera.data.grown) this.camera.at(l.shelf.x + 77, l.shelf.y + l.shelf.h - 24)
    else { this.camera.at(l.photo.x, l.photo.y + 34); this.camera.scale = l.photo.s * 1.6 }
    this.clock.draw(clockFace()).at(l.clock.x, l.clock.y)
    if (!this.clock.data.arm) this.clock.data.arm = this.g.add(pendulum(), { layer: 'back', inert: true }).idle('sway', 3.4, 1.428)
    ;(this.clock.data.arm as Sprite).at(l.clock.x, l.clock.y)
    this.baba.at(l.baba.x, l.baba.y); this.baba.scale = l.baba.s
    this.hangLace()
    this.arrangeShapes(true)
  }

  // ---------------------------------------------------------------- door

  swing(open: boolean): void {
    this.open = open
    this.g.sfx(open ? 'creak' : 'thud', { pitch: open ? 1.5 : 1.3, vol: open ? 0.7 : 0.5 })
    if (open) this.glint(false)
    void this.leaf.to({ sx: open ? 0.13 : 1, sy: open ? 1.025 : 1 }, { d: open ? 0.3 : 0.24, ease: open ? 'back' : 'out' })
  }
  /** Somebody touches the door. `show`: guests are waiting, so the handle flashes as well. */
  rattle(show = false): void {
    void this.handle.wobble(22); this.g.sfx('click', { pitch: 0.9 })
    if (!this.open) { void this.leaf.shake(3); if (show) this.flash() }
  }
  /** One bright flash of the handle, whether it glints or not. */
  flash(): void {
    const s = this.glintH
    s.alpha = 1
    void s.pop(1.7)
    this.g.after(0.5, () => { if (!s.data.on) void s.to({ alpha: 0 }, { d: 0.25 }) })
  }
  /** The handle glints as long as the door can be opened. */
  glint(on: boolean): void { this.shine(this.glintH, on) }
  glintBell(on: boolean): void { this.shine(this.glintB, on) }
  private shine(s: Sprite, on: boolean): void {
    if (!!s.data.on === on) return
    s.data.on = on
    void s.to({ alpha: on ? 1 : 0 }, { d: 0.25 })
  }

  // ---------------------------------------------------------------- behind the glass

  get kinds(): Kind[] { return this.shapes.map(s => s.kind) }
  /** Somebody turns up behind the glass. */
  arrive(kind: Kind): void {
    const body = this.g.add('', { parent: this.crowd, inert: true })
    const art = this.g.add(`<g class="${ID}-shape">${portrait(kind, { legs: false, blank: true })}</g>`, { parent: body, inert: true })
    const l = lookOf(kind), press = this.g.add(pressedArt(kind, this.shapes.length), { parent: body, inert: true, y: l.headY, alpha: 0 })
    body.data = { art }
    art.idle('bob', 0.9, 1.1 + (this.shapes.length % 3) * 0.17)
    this.shapes.push({ kind, body, press })
    this.arrangeShapes(false)
    body.y += 70; body.alpha = 0.2
    this.arrangeShapes(false)
  }
  /** Rows of up to four cells; nobody overlaps, Büyük Yenge takes two cells. */
  private arrangeShapes(jump: boolean): void {
    const { w, h } = this.lay.glass, cells = this.shapes.reduce((n, s) => n + seatsOf(s.kind), 0)
    const perRow = cells <= 2 ? 2 : cells === 3 ? 3 : 4, rows: Shape[][] = [[]]
    let used = 0
    for (const s of this.shapes) {
      const k = seatsOf(s.kind)
      if (used + k > perRow) { rows.push([]); used = 0 }
      rows[rows.length - 1].push(s); used += k
    }
    const cw = w / perRow, ch = h / rows.length, k = Math.min(cw / BUST.w, ch / BUST.h, 1.25)
    rows.forEach((row, r) => {
      const width = row.reduce((n, s) => n + seatsOf(s.kind), 0) * cw
      let x = (w - width) / 2
      for (const s of row) {
        const cell = cw * seatsOf(s.kind), to = { x: x + cell / 2, y: h - r * ch - 10 * k, scale: k, alpha: 1 - r * 0.18 }
        x += cell
        if (jump) { s.body.stop(); s.body.at(to.x, to.y); s.body.scale = k; s.body.alpha = to.alpha } else void s.body.to(to, { d: 0.32, ease: 'back' })
      }
    })
  }
  /** They have charged in, or gone. */
  clearShapes(): void { this.shapes.forEach(s => s.body.remove()); this.shapes = []; this.nextNose = 0 }
  /** Swap one shape for somebody else. */
  replace(i: number, kind: Kind): void {
    const old = this.shapes[i], kinds = this.kinds
    if (!old) return
    kinds[i] = kind
    this.shapes.forEach(s => s.body.remove()); this.shapes = []
    for (const k of kinds) this.arrive(k)
    this.arrangeShapes(true)
    void this.shapes[i].body.pop(1.3)
  }
  hopShape(i: number): void { void this.shapes[i]?.body.hop(22, 0.32) }
  /** The bell has been touched while it may not ring: a hop of the lace, or of everybody behind the glass. */
  stir(): void {
    if (this.laced) void this.laceCloth.hop(9, 0.28)
    else this.shapes.forEach((_, i) => this.hopShape(i))
  }
  /** Shapes lift their tea glasses to the house, and lower them again. */
  toast(): void {
    this.shapes.forEach((s, i) => {
      const cup = s.body.$('.cup'), [x, y] = lookOf(s.kind).glass, side = Math.sign(x) || 1, t = { v: 0 }
      const arm = el('path', { fill: 'none', stroke: SHAPE, 'stroke-width': 15, 'stroke-linecap': 'round' }, cup?.parentElement ?? s.body.art)
      const lift = () => {
        const cx = x * 1.4, cy = y - 66 * t.v
        cup?.setAttribute('transform', `translate(${cx} ${cy}) scale(1.25)`)
        arm.setAttribute('d', `M${side * 20} -32Q${cx + side * 6} ${cy + 34} ${cx} ${cy + 14}`)
      }
      lift()
      const at = i * 0.07
      this.g.after(at, () => this.hopShape(i))
      void this.g.tween(t, { v: 1 }, { d: 0.3, delay: at, ease: 'back', onUpdate: lift })
        .then(() => this.g.tween(t, { v: 0 }, { d: 0.35, delay: 1.5, onUpdate: lift })).then(() => arm.remove())
    })
  }
  /** Büyük Yenge's skirt puffs up a little with each of her two dings. */
  puff(i: number, full: boolean): void {
    const b = this.shapes[i]?.body
    if (!b) return
    const art = b.data.art as Sprite
    art.sx = full ? 0.72 : 0.5
    void art.to({ sx: full ? 1 : 0.72 }, { d: 0.4, ease: 'elastic' })
  }
  /** A face and two palms squash flat against the glass; with `point` one hand shows down to the sofa instead. */
  press(i: number, point = false): void {
    const s = this.shapes[i]
    if (!s) return
    const arm = s.press.$('.point'), jab = { v: 0 }
    arm?.setAttribute('display', point ? '' : 'none')
    s.press.$('.free')?.setAttribute('display', point ? 'none' : '')
    if (point) void this.g.tween(jab, { v: 1 }, { d: 1.3, delay: 0.2, ease: 'linear', onUpdate: () => arm?.setAttribute('transform', `${ARM} translate(${(-5 * Math.sin(jab.v * Math.PI * 3) ** 2).toFixed(1)} 0)`) })
    s.press.alpha = 1; s.press.sx = 0.5; s.press.sy = 1.3
    void s.press.to({ sx: 1, sy: 1 }, { d: 0.35, ease: 'elastic' })
    void s.body.squash(0.1)
    const t = (s.press.data.t = this.g.clock.now)
    this.g.after(point ? 1.7 : 1, () => { if (s.press.data.t === t) void s.press.to({ alpha: 0 }, { d: 0.25 }) })
  }
  pressAll(point = false, gap = 0.12): void { this.shapes.forEach((_, i) => this.g.after(i * gap, () => { this.press(i, point); this.g.sfx('squeak', { pitch: 0.7 + i * 0.05, vol: 0.4 }) })) }
  /** Count from the first one again. */
  firstNose(): void { this.nextNose = 0 }
  /** Whose turn it is to squash a nose when the glass is touched. */
  nextToPress(): number { const i = this.nextNose % Math.max(1, this.shapes.length); this.nextNose = i + 1; return i }

  // ---------------------------------------------------------------- lace

  /** Hang the lace over the glass, or take it down. */
  setLace(on: boolean): void {
    if (this.laced === on) return
    this.laced = on
    this.hangLace()
    if (on) { this.laceCloth.sy = 0.05; this.laceCloth.alpha = 1; void this.laceCloth.to({ sy: 1 }, { d: 0.5, ease: 'back' }); this.g.sfx('swish') } else this.laceCloth.alpha = 0
  }
  private hangLace(): void {
    const { w, h } = this.lay.glass, r = Math.min(24, w / 8.6), lit = this.flowers.map(f => !!f.data.lit)
    let holes = ''
    for (let x = 12; x < w; x += 16) for (const y of [12, h / 2 - 4]) holes += `<circle cx="${x}" cy="${y}" r="3" fill="${LACE_DARK}"/>`
    this.laceCloth.draw(`<rect x="-6" y="-8" width="${w + 12}" height="14" rx="7" fill="#B98A2E"/><g transform="translate(${w / 2} 0)">${drape(w - 2, h - 4)}</g>${holes}`)
    this.flowers = Array.from({ length: 8 }, (_, i) => {
      const f = this.g.add('', { parent: this.laceCloth, inert: true, x: (w / 4) * ((i % 4) + 0.5), y: h * (i < 4 ? 0.29 : 0.7) })
      f.data = { r, lit: lit[i] }
      return f
    })
    this.flowers.forEach((_, i) => this.paintFlower(i))
  }
  private paintFlower(i: number): void {
    const f = this.flowers[i], { r, lit } = f.data
    f.draw(lit ? cut.circle(0, 0, r * 0.95, mix(LACE, RUG, 0.12), { sh: 2 }) + laceFlower(r, RUG, C.lemon) : laceFlower(r * 0.86, LACE_DARK, LACE))
  }
  light(i: number, on: boolean): void {
    const f = this.flowers[i]
    if (!f || !!f.data.lit === on) return
    f.data.lit = on
    this.paintFlower(i)
    if (on) void f.pop(1.4)
  }
  lightsOut(): void { this.flowers.forEach((_, i) => this.light(i, false)) }
  /** A nose bumps into the lace from behind, under flower `i`. */
  bump(i: number): void {
    const f = this.flowers[i]
    if (!f) return
    const b = this.g.add(`<circle r="${f.data.r * 1.5}" fill="${mix(LACE, CHEEK, 0.35)}"/><circle r="${f.data.r * 0.9}" cy="3" fill="${mix(LACE, CHEEK, 0.75)}"/>`, { parent: this.laceCloth, inert: true, x: f.x, y: f.y, scale: 0.2 })
    f.toFront()
    void b.to({ scale: 1 }, { d: 0.12, ease: 'back' }).then(() => b.to({ scale: 0.1, alpha: 0 }, { d: 0.3, delay: 0.12 })).then(() => b.remove())
    this.light(i, true)
    void this.laceCloth.wobble(1.2)
  }

  // ---------------------------------------------------------------- bell, cabinet, shelf, Babaanne

  ring(): void {
    this.snd.ding()
    void this.bell.wobble(24)
    this.g.fx.ring(this.lay.bell.x, this.lay.bell.y + 8, 62, '#FFE7A8', 0.45)
  }
  bellTik(): void { this.snd.tik(); this.shiver() }
  /** The bell moves, but does not ring. */
  shiver(): void { void this.bell.shake(5) }
  clink(): void {
    this.cabinet.art.querySelectorAll<SVGGElement>('.cup').forEach((c, i) => {
      const at = c.getAttribute('transform')!.split(' rotate')[0], t = { v: 1 }
      void this.g.tween(t, { v: 0 }, { d: 0.7, delay: i * 0.03, ease: 'elastic', onUpdate: () => c.setAttribute('transform', `${at} rotate(${(t.v * 13).toFixed(1)})`) })
      this.g.note('bell', ['C6', 'E6', 'G6', 'A6', 'C7'][i % 5], { vol: 0.09, delay: i * 0.045, dur: 0.4 })
    })
    void this.cabinet.shake(3)
  }
  /** Tilt the pot; tea runs into the glass in her other hand. */
  pour(): void {
    const now = this.g.clock.now
    this.babaFace('happy', 1.2)
    void this.pot.wobble(6)
    if (now < this.babaBusy) return
    this.babaBusy = now + 1.3
    this.g.sfx('cay', { vol: 0.8 })
    void this.pot.to({ rot: -24, y: -34 }, { d: 0.2, ease: 'back' })
    this.g.after(0.2, () => this.stream.draw(cut.stroke('M-30 -61Q-46 -58 -49 -24', TEA, 4.5, { sh: 0 })))
    const tea = this.babaTea.$('.tea'), t = { v: 0.1 }
    void this.g.tween(t, { v: 1 }, { d: 0.8, delay: 0.25, onUpdate: () => tea?.setAttribute('transform', `translate(0 12) scale(1 ${t.v})`) })
    this.g.after(1, () => { this.stream.draw(''); void this.pot.to({ rot: 0, y: -18 }, { d: 0.3, ease: 'back' }) })
  }
  babaFace(mood: 'smile' | 'happy' | 'wow' | 'joy', sec = 0): void {
    const put = (m: typeof mood) => { const e = this.babaHead.$('.mask'); if (e) e.innerHTML = faceOf('babaanne', { mood: m }) }
    put(mood)
    void this.babaHead.wobble(6)
    if (sec) this.g.after(sec, () => put('smile'))
  }

  /** The camera grows for the photo, or goes back on its shelf. */
  growCamera(on: boolean): void {
    const l = this.lay, c = this.camera
    c.data.grown = on
    if (on) {
      this.g.layers.front.insertBefore(c.el, this.g.layers.front.firstChild)
      void c.to({ x: l.photo.x, y: l.photo.y + 34, scale: l.photo.s * 1.6 }, { d: 0.5, ease: 'back' })
      this.g.sfx('slideUp', { vol: 0.5 })
    } else {
      this.g.layers.back.appendChild(c.el)
      void c.to({ x: l.shelf.x + 77, y: l.shelf.y + l.shelf.h - 24, scale: 1 }, { d: 0.35 })
    }
  }
  /** Somebody touches the shelf while there are no photos yet: album and camera hop, and the flash goes off by itself. */
  snapshot(): void {
    const { g, camera } = this
    this.hopCamera(); void this.album.hop(22, 0.36)
    g.sfx('click', { pitch: 1.3 }); g.sfx('deklansor', { vol: 0.4 })
    if (camera.data.grown) return
    const f = g.add(`<circle r="26" fill="#fff" opacity=".75"/><path d="${star(52, 9, 0.42, 2)}" fill="#fff"/>`, { layer: 'back', inert: true, x: camera.x - 20, y: camera.y - 40, scale: 0.2 })
    void f.to({ scale: 1, rot: 20 }, { d: 0.14 }).then(() => f.to({ scale: 1.25, alpha: 0 }, { d: 0.3 })).then(() => f.remove())
  }
  hopCamera(): void { void this.camera.hop(16, 0.34) }
}

const glint = (): string => `<path d="${star(24, 4, 0.26, 2)}" fill="#fff"/><path d="${star(15, 4, 0.3, 1.5)}" fill="#FFE9A8" transform="rotate(45)"/>`
/** Where the pointing arm starts, seen from the middle of the head, and which way it points: down to the sofa. */
const ARM = 'translate(27 27) rotate(134)'
const MOODS = ['wow', 'joy', 'happy'] as const
/**
 * Somebody who presses against the window. Where a face touches frosted glass it can be seen clearly, so this is the
 * person in his own colours, wide-eyed or squinting, with cheeks, nose and palms squashed flat. Centre of the head at 0,0.
 */
function pressedArt(kind: Kind, i: number): string {
  const l = lookOf(kind), pale = lighten(l.skin, 0.5), twins = kind === 'ikiz'
  const flat = (x: number, y: number, k: number) => [-1, 1].map(s => `<ellipse cx="${x + s * 19.5 * k}" cy="${y + 11.5 * k}" rx="${9.5 * k}" ry="${8 * k}" fill="${CHEEK}"/><ellipse cx="${x + s * 19.5 * k}" cy="${y + 12 * k}" rx="${7 * k}" ry="${5.8 * k}" fill="${pale}"/>`).join('') +
    `<ellipse cx="${x}" cy="${y + 7 * k}" rx="${5 * k}" ry="${3.8 * k}" fill="${pale}"/>`
  const palm = (s: number) => `<g class="${s > 0 ? 'free' : ''}" transform="translate(${s * 33} 33)"><ellipse rx="10" ry="11" fill="${l.skin}"/>${[-6, 0, 6].map(x => `<ellipse cx="${x}" cy="-11" rx="3.400" ry="7" fill="${l.skin}"/>`).join('')}<ellipse cy="1" rx="6.500" ry="7" fill="${pale}"/></g>`
  return `<ellipse cy="4" rx="${twins ? 50 : 43}" ry="${twins ? 34 : 41}" fill="#fff" opacity=".5"/>` + palm(-1) + palm(1) +
    `<g transform="scale(1.06 1.03)">${l.skull}${faceOf(kind, { mood: MOODS[i % 3], squashed: true, look: [0, 0.4] })}${twins ? flat(-18, 1, 0.66) + flat(18, 4, 0.66) : flat(0, 0, 1)}${l.hat}</g>` +
    `<g class="point" display="none" transform="${ARM}">${pointingArm(kind)}</g>`
}
