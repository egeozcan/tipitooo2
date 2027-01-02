import { C, cloud, type Game, type Pt, type Rect, type Sprite } from '../../kit'
import { beggingArm, longArm, thumbArm } from './actor'
import { photo, shadowArt, type Outfit } from './captain'
import { COSTUMES, linkKey, LINKS, ROOMS, type Costume, type Deal, type Place, type RoomId } from './deck'
import { alongPipe, ARROW, dirOf, exitSpot, FLOOR, floorOf, inside, layout, nearPipe, pipeMouth, PIPE_W, roomRect, type Dir, type Lay } from './layout'
import { at, bar, line, P } from './palette'
import { turban, wig } from './paper'
import { noiseOf, person, type Person } from './people'
import { sing, type Theme } from './prints'
import { cabinFront, deepSea, doorway, flapArt, funnelArt, FURNITURE, hatchway, hullArt, lighthouse, looArt, mouthArt, pane, pipeArt, pipePath, puff, RINGS, roomWall, seaBand, skyArt, stallFrame, TEAPOT, toiletDoor, wheelhouseArt } from './scenery'

interface Stall { root: Sprite; leaf: Sprite; arm: Sprite; open: boolean }
interface Cabin { theme: Theme; person: Person; furniture: Sprite; front: Sprite | null; peeper: Sprite | null; stall: Stall | null }
type Thing = { kind: 'room'; room: RoomId } | { kind: 'pipe'; mouth: boolean } | { kind: 'loo' | 'wheelhouse' | 'funnel' | 'light' | 'sea' | 'sky' }

/** Way keys: a link key, or one of the two ways to the loo. */
const wayKey = (from: RoomId, to: Place): string => (to === 'loo' ? (from === 'A1' ? 'ladder' : 'pipe') : linkKey(from, to))
/** The loo door is never quite shut while an arm hangs out of it. */
const AJAR = 0.93, HEEL = -1.5, LIGHTHOUSE = 9
/** How far the sea goes on outside of the picture, so that it still fills it when the camera steps back. */
const SEA = 340

/**
 * The ferry and the sea around it. It only shows things; what may happen is decided elsewhere.
 * All positions come from the layout and the last deal, so `place()` can rebuild it at any moment.
 */
export class Ship {
  l: Lay
  /** Camera, floating hull, and the ship's own units inside it. */
  readonly cam: Sprite
  readonly hull: Sprite
  private readonly inner: Sprite
  /** Back to front. `play` holds the roll and whoever handles it, `top` the captain and whatever comes out on deck. */
  readonly layer: Record<'base' | 'stalls' | 'people' | 'ways' | 'trail' | 'play' | 'fronts' | 'roof' | 'pipe' | 'top', Sprite>
  readonly cabins: Record<RoomId, Cabin>
  /** Bahri when he is not at home: he leans in, toots, and serves tea on deck. */
  readonly guide: Person
  private readonly ways = new Map<string, Sprite>()
  private readonly flap: Sprite
  private readonly loo: { art: Sprite; leaf: Sprite; arm: Sprite; glass: Sprite; shadow: Sprite; spring: Sprite }
  private readonly wheel: { art: Sprite; frames: Sprite[] }
  /** It stands in front of the pipe, so that its rings can always be seen. */
  readonly funnel: Sprite
  private readonly teapot: Sprite
  private readonly pipes: { art: Sprite; bulge: Sprite }
  private readonly sea: { back: Sprite; front: Sprite; deep: Sprite }
  private readonly clouds: Sprite[]
  private readonly light: Sprite
  private lightAt = -4
  /** Until when the lighthouse beams at whoever has touched it, and the flap of the pipe claps. */
  private beaming = 0
  private clapping = 0
  private face = ''
  private sailed = 0
  private deal: Deal | null = null
  private outfit: Outfit = { costume: 'wig', left: 5, prints: [], prop: null }
  private photos: readonly Costume[] = []
  private rings = 0
  private shot: 'ship' | 'deck' | 'far' = 'ship'
  /** What has to fit into the picture above the roof deck when the camera steps back. */
  private tall: () => number = () => 0
  private readonly heel = { v: HEEL }
  /** Circling helplessly, or finally sailing straight on. */
  circling = true
  /** Until when the hand at the loo door has something better to do than waving. */
  private pointing = 0
  /** It waves harder when nobody comes. */
  urgent = false
  /** Runs after every new layout: whatever stands on the ship puts itself back. */
  readonly onPlace = new Set<() => void>()
  /** The lighthouse has just come into view. */
  onLighthouse: (() => void) | null = null

  constructor(private g: Game, themes: Record<RoomId, Theme>) {
    this.l = layout(g.portrait)
    this.light = g.add('', { layer: 'back', inert: true })
    this.light.visible = false
    this.clouds = [0, 1, 2].map(i => g.add(puff([1, 0.7, 0.85][i]), { layer: 'back', inert: true }))
    this.cam = g.add('')
    this.hull = g.add('', { parent: this.cam })
    this.inner = g.add('', { parent: this.hull })
    const group = () => g.add('', { parent: this.inner })
    this.layer = { base: group(), stalls: group(), people: group(), ways: group(), trail: group(), play: group(), fronts: group(), roof: group(), pipe: group(), top: group() }
    this.sea = { deep: g.add('', { parent: this.cam, inert: true }), back: g.add('', { parent: this.cam, inert: true }), front: g.add('', { parent: this.cam, inert: true }) }
    for (const k of [...LINKS.map(l => linkKey(...l)), 'ladder', 'pipe']) this.ways.set(k, g.add('', { parent: this.layer.ways }))
    this.flap = g.add(flapArt(), { parent: this.layer.ways })
    this.cabins = Object.fromEntries(ROOMS.map(r => [r, {
      theme: themes[r], person: person(g, themes[r], this.layer.people), furniture: g.add(FURNITURE[themes[r]], { parent: this.layer.stalls }), front: null, peeper: null, stall: null,
    }])) as Record<RoomId, Cabin>
    this.teapot = g.add(at(0, 46, TEAPOT), { parent: this.cabins.A1.furniture, y: -46 })
    this.guide = person(g, 'cay', this.layer.play)
    this.guide.root.visible = false
    const roof = (art = '') => g.add(art, { parent: this.layer.roof })
    this.loo = { art: roof(), glass: roof(), shadow: roof(), arm: roof(beggingArm(P.coat, P.pale, 16, true)), leaf: roof(), spring: g.add('', { parent: this.layer.top, inert: true, scale: 0 }) }
    this.loo.leaf.sx = AJAR
    this.wheel = { art: roof(), frames: COSTUMES.map(() => roof()) }
    this.pipes = { art: g.add('', { parent: this.layer.pipe }), bulge: g.add('', { parent: this.layer.pipe, scale: 0 }) }
    this.funnel = g.add('', { parent: this.layer.pipe })
    g.defs('<clipPath id="kaptan-tuvalette-pane"><circle r="50"/></clipPath>')
    g.background(() => skyArt(g, layout(g.portrait)))
    g.onLayout(() => this.place())
    g.tick((dt, now) => this.live(dt, now))
    g.every(1.7, () => this.smoke())
  }

  // ---------------------------------------------------------------- laying out

  place(): void {
    const g = this.g, l = (this.l = layout(g.portrait)), v = g.view
    this.hull.at(l.pivot.x, l.pivot.y); this.inner.at(-l.pivot.x, -l.pivot.y)
    this.cam.stop(); this.aim(0)
    this.layer.base.draw(hullArt(l) + ROOMS.map(r => at(l.at[r].x, l.at[r].y, roomWall(this.cabins[r].theme, l.room.w, l.room.h))).join(''))
    this.loo.art.draw(looArt(l))
    this.loo.glass.draw(pane(l.window.w, l.window.h)).at(l.window.x, l.window.y)
    this.loo.shadow.at(l.window.x, l.window.y)
    this.loo.leaf.draw(toiletDoor(l.door.w, l.door.h - 4)).at(l.door.x, l.door.y + l.door.h - 4)
    this.loo.arm.at(l.door.x + l.door.w * AJAR + 2, l.door.y + 84)
    this.wheel.art.draw(wheelhouseArt(l))
    this.funnel.draw(funnelArt(l.funnel.w, l.funnel.h, this.rings)).at(l.funnel.x + l.funnel.w / 2, l.funnel.y + l.funnel.h)
    this.funnel.setHit([-l.funnel.w / 2 - 8, -l.funnel.h - 12, l.funnel.w + 16, l.funnel.h + 24])
    const wide = v.w + 900
    this.sea.deep.draw(deepSea(wide, l.sea + 74)).at(v.x - SEA, 0)
    this.sea.back.draw(seaBand(wide, l.sea, 8, 150, 400, '#24508A', '#4F7FB4'))
    this.sea.front.draw(seaBand(wide, l.sea + 34, 10, 190, 70, P.sea, '#3A5F96'))
    this.sea.deep.toFront()
    this.clouds.forEach((c, i) => c.at(v.x + v.w * [0.12, 0.55, 0.9][i], v.y + [60, 40, 150][i]))
    this.stack()
    this.showDeal(); this.showFrames(); this.showShadow()
    this.onPlace.forEach(fn => fn())
  }
  /** Upright, a tall wig pokes through the ceiling: whoever lives upstairs is in front of it. */
  private stack(): void { if (this.g.portrait) for (const r of ['A3', 'A2', 'A1', 'B3', 'B2', 'B1'] as const) { const { root } = this.cabins[r].person; if (root.el.parentNode === this.layer.people.art || root.el.parentNode === this.layer.people.el) root.toFront() } }
  private aim(d: number): Promise<void> {
    const { close: c, deck, sea } = this.l, s = Math.min(1, (sea - 14) / (sea - deck + this.tall()))
    const k = this.shot === 'deck' ? c : this.shot === 'far' ? { s, dx: (this.g.W / 2) * (1 - s), dy: sea * (1 - s) } : { s: 1, dx: 0, dy: 0 }
    if (!d) { this.cam.at(k.dx, k.dy); this.cam.scale = k.s; return Promise.resolve() }
    return this.cam.to({ x: k.dx, y: k.dy, scale: k.s }, { d, ease: 'inOut' })
  }
  /** Look at the whole ship, or go close to the roof deck. */
  zoom(to: 'ship' | 'deck', d = 0.5): Promise<void> { this.shot = to; return this.aim(d) }
  /** Step back just far enough for something `tall` (ship units, asked anew for every layout) on the roof deck. */
  stepBack(tall: () => number, d = 0.5): Promise<void> { this.tall = tall; this.shot = 'far'; return this.aim(d) }
  /** Stage units → ship units, and back. */
  local(p: Pt): Pt {
    const { cam, hull, l: { pivot: o } } = this, a = (-hull.rot * Math.PI) / 180, x = (p.x - cam.x) / cam.scale - hull.x, y = (p.y - cam.y) / cam.scale - hull.y
    return { x: x * Math.cos(a) - y * Math.sin(a) + o.x, y: x * Math.sin(a) + y * Math.cos(a) + o.y }
  }
  stage(p: Pt): Pt {
    const { cam, hull, l: { pivot: o } } = this, a = (hull.rot * Math.PI) / 180, x = p.x - o.x, y = p.y - o.y
    return { x: (x * Math.cos(a) - y * Math.sin(a) + hull.x) * cam.scale + cam.x, y: (x * Math.sin(a) + y * Math.cos(a) + hull.y) * cam.scale + cam.y }
  }
  /** What a finger at `p` (ship units) means, outside of the ways and the roll. */
  whatAt(p: Pt): Thing {
    const l = this.l, room = ROOMS.find(r => inside(p, roomRect(l, r), 4)), { far } = nearPipe(l, p), rim = pipeMouth(l), s = this.stage(p)
    if (inside(p, l.funnel, 3)) return { kind: 'funnel' }
    // The pipe runs in front of rooms, loo and wheelhouse. Beside them it is only as wide as it looks; towards sea and sky a finger may miss it by more.
    if (!this.cabins.B3.front && Math.abs(p.x - rim.x) < 18 && Math.abs(p.y - rim.y) < 64) return { kind: 'pipe', mouth: true }
    if (far < PIPE_W / 2 + 6 && !inside(p, l.loo)) return { kind: 'pipe', mouth: false }
    if (room) return { kind: 'room', room }
    if (inside(p, l.loo, 8)) return { kind: 'loo' }
    if (inside(p, l.wheelhouse, 8)) return { kind: 'wheelhouse' }
    if (inside(p, l.funnel, 12)) return { kind: 'funnel' }
    if (far < PIPE_W) return { kind: 'pipe', mouth: false }
    if (this.light.visible && Math.abs(s.x - this.light.x) < 60 && s.y < this.light.y && s.y > this.light.y - this.tower - 90) return { kind: 'light' }
    return { kind: p.y > l.sea - 10 ? 'sea' : 'sky' }
  }

  // ---------------------------------------------------------------- a deal

  setDeal(d: Deal): void { this.deal = d; ROOMS.forEach(r => { this.cabins[r].person.hat.draw(''); this.cabins[r].person.root.visible = true }); this.showDeal() }
  /** Something about the running deal has changed; nobody loses their hat. */
  changeDeal(d: Deal): void { this.deal = d; this.showDeal() }
  private showDeal(): void {
    const { l, g, deal } = this, half = l.room.w / 2, gapY = l.at.B1.y - l.at.A1.y
    const drop = l.room.h - FLOOR, between = (l.portrait ? l.at.A2.y - l.at.A1.y : gapY) - l.room.h + FLOOR
    for (const [a, b] of LINKS) {
      const key = linkKey(a, b), open = !deal?.shut.includes(key), w = this.ways.get(key)!, dir = dirOf(l, a, b)
      if (dir === 'right') w.draw(doorway(open)).at((l.at[a].x + l.at[b].x) / 2, floorOf(l, a))
      else w.draw(hatchway(open, drop, between)).at(l.at[a].x, floorOf(l, a))
    }
    this.ways.get('ladder')!.draw(hatchway(!deal?.looShut, drop, l.at.A1.y - l.room.h / 2 - l.deck)).at(l.at.A1.x, l.deck)
    const pipe = !!deal?.pipe && !deal.looShut, mouth = pipeMouth(l)
    this.ways.get('pipe')!.draw(mouthArt(pipe)).at(mouth.x, mouth.y)
    this.flap.at(mouth.x - 2, mouth.y - 58).visible = pipe
    this.pipes.art.draw(pipeArt(l, pipe))
    for (const r of ROOMS) {
      const c = this.cabins[r], p = l.at[r], fl = floorOf(l, r), narrow = this.shelf(r)
      c.person.root.at(this.seat(r), fl - 3)
      c.furniture.at(p.x + narrow, fl - 2).visible = !deal?.feast || r === 'A1'
      // Whoever lives there is at the porthole now: the room beside the front is empty.
      const taken = deal?.occupied === r
      if (taken) c.person.root.visible = c.furniture.visible = false
      else if (c.front) c.person.root.visible = true
      if (taken && !c.front) {
        c.front = g.add('', { parent: this.layer.fronts })
        c.peeper = g.add('', { parent: this.layer.fronts, inert: true })
      } else if (!taken && c.front) { c.front.remove(); c.peeper!.remove(); c.front = c.peeper = null }
      c.front?.draw(cabinFront(l.room.w, l.room.h)).at(p.x, p.y)
      if (c.peeper) { c.peeper.at(p.x, p.y - 12); this.peep(r, false) }
      if (deal?.feast && r !== 'A1') {
        c.stall ??= this.makeStall(c)
        c.stall.root.at(p.x + narrow - 2, fl - 1); c.stall.arm.at(p.x + narrow - 36, fl - 85)
        c.stall.arm.visible = !c.stall.open
      } else if (c.stall) { c.stall.arm.remove(); c.stall.root.remove(); c.stall = null }
    }
  }
  /** Residents keep clear of the door on their left, furniture of the door or the trumpet on its right. */
  private seat(r: RoomId): number {
    const { l } = this, door = LINKS.some(([a, b]) => b === r && dirOf(l, a, b) === 'right')
    return l.at[r].x - (door ? (this.cabins[r].person.heads.length > 1 ? 58 : 66) : 86)
  }
  private shelf(r: RoomId): number { return r === 'B3' ? 60 : LINKS.some(([a, b]) => a === r && dirOf(this.l, a, b) === 'right') ? 76 : 92 }
  private makeStall(c: Cabin): Stall {
    const { g } = this, root = g.add(stallFrame(), { parent: this.layer.stalls })
    const mirrored = (art: string) => `<g transform="scale(-1 1)">${art}</g>`
    // In front of the ladder, or nobody would see it.
    const arm = g.add(mirrored(beggingArm(c.person.sleeve, c.person.skin, 3)), { parent: this.layer.ways })
    const leaf = g.add(mirrored(toiletDoor(76, 142)), { parent: root, x: 38, sx: AJAR })
    return { root, leaf, arm, open: false }
  }
  /** The feast begins: the whole crew runs for the loo and slams the door, one after the other. */
  shutStalls(): void {
    ROOMS.filter(r => this.cabins[r].stall).forEach((r, i) => {
      const { person: p, stall } = this.cabins[r]
      const s = stall!, x = p.root.x
      s.leaf.sx = 0.22; s.arm.scale = 0
      void s.root.pop(1.3)
      p.mood('wow')
      void p.root.to({ x: s.root.x }, { d: 0.22, delay: i * 0.11, ease: 'in' }).then(() => {
        p.root.visible = false; p.root.x = x; p.mood('smile')
        this.g.sfx('thud', { pitch: 1 + i * 0.12, vol: 0.7 }); this.g.note('tom', 48 + i * 3, { vol: 0.5 })
        void s.leaf.to({ sx: AJAR }, { d: 0.12 }); void s.root.shake(8); void s.arm.to({ scale: 1 }, { d: 0.4, ease: 'back', delay: 0.15 })
      })
    })
  }
  /** Whoever waits behind the door of `r` bursts out in a paper wig `h` high. */
  burstOut(r: RoomId, h: number): void {
    const c = this.cabins[r], s = c.stall
    if (s && !s.open) {
      s.open = true
      void s.arm.to({ scale: 0 }, { d: 0.12 }).then(() => { s.arm.visible = false })
      void s.leaf.to({ sx: 0.2 }, { d: 0.14 })
      const { root } = c.person, x = this.seat(r), y = floorOf(this.l, r) - 3
      root.at(s.root.x, y); root.visible = true
      // Right over the roll: for this moment nobody else matters.
      root.moveTo(this.layer.play)
      void root.leap(x, y, { d: 0.42, height: 84 })
      this.g.after(0.7, () => { root.moveTo(this.layer.people); this.stack() })
    }
    c.person.mood('joy')
    this.wear(r, h)
    void c.person.hat.pop(1.5)
  }

  /** Paper round the heads of `r`: a turban (0), or a wig of that height. */
  wear(r: RoomId, h: number | null): void {
    const { hat, heads, r: size, floor } = this.cabins[r].person
    if (h === null) { hat.draw(''); return }
    hat.draw(h ? heads.map(([x, y], i) => at(x, y + size * 0.3, wig(h * [1, 0.8, 0.9][i] + 8, size * 2.5))).join('') : turban(heads, size, floor))
    void hat.pop(1.25)
  }
  /** The resident's half second. */
  perform(r: RoomId, up = 0): void {
    const c = this.cabins[r]
    sing(this.g, c.theme, { up })
    if (c.front) { this.peep(r, true); void c.front.squash(0.04); this.g.sfx('knock', { vol: 0.5 }); this.g.after(0.7, () => this.peep(r, false)); return }
    if (!c.person.root.visible) {
      if (c.stall) { void c.stall.root.shake(9); void c.stall.arm.wobble(30); this.g.sfx('knock', { vol: 0.5 }) } else if (r === 'A1') this.whistle()
      return
    }
    noiseOf(this.g, c.theme)
    c.person.act()
  }
  /** Bahri is out on an errand, so his teapot answers: up it hops and lets off steam. */
  private whistle(): void {
    const { g, teapot } = this, { furniture: f } = this.cabins.A1
    void teapot.hop(30, 0.42); void teapot.wobble(14)
    g.noise({ type: 'highpass', from: 2600, to: 5200, dur: 0.42, vol: 0.16, attack: 0.05 }); g.sfx('squeak', { pitch: 1.3, vol: 0.5 })
    for (let i = 0; i < 4; i++) {
      const s = g.add(cloud(30 + i * 5, '#fff', { sh: 0 }), { parent: f, x: 34, y: -112, scale: 0, inert: true }), delay = 0.08 + i * 0.13
      void s.to({ x: 34 - i * 12, y: -158 - i * 13, scale: 1 }, { d: 0.6, delay })
      void s.to({ alpha: 0 }, { d: 0.35, delay: delay + 0.5 }).then(() => s.remove())
    }
  }
  /** The resident of an occupied cabin looks out of the porthole. */
  peep(r: RoomId, up: boolean): void {
    const { peeper, person: p } = this.cabins[r]
    peeper?.draw(`<g clip-path="url(#kaptan-tuvalette-pane)"><circle r="50" fill="${P.glow}"/>${at(0, up ? 8 : 43, p.peek(up ? 'wow' : 'smile'))}<path d="M-30 -34L-6 -48M-40 -18L6 -46" stroke="#fff" stroke-width="5" opacity=".6"/></g>`)
    if (up) void peeper?.pop(1.12)
  }
  arm(r: RoomId, d: Dir, parent: Sprite): Sprite {
    const p = this.cabins[r].person
    return this.g.add(longArm(p.sleeve, p.skin), { parent, inert: true, rot: { right: 0, down: 90, left: 180, up: -90 }[d] })
  }
  /** The sleeve of such an arm ends inside its cabin `r`, however far the arm is drawn back. */
  tuck(arm: Sprite, r: RoomId, d: Dir): void {
    const { l } = this, a = ARROW[d], c = l.at[r], room = (a.x ? (c.x - arm.x) * a.x + l.room.w / 2 : (c.y - arm.y) * a.y + l.room.h / 2) - 40
    arm.art.querySelectorAll('.sleeve').forEach(s => s.setAttribute('width', Math.max(0, Math.min(160, room - 16)).toFixed(1)))
  }
  wiggle(from: RoomId, to: readonly Place[]): void { for (const t of to) { const w = this.ways.get(wayKey(from, t)); void (dirOf(this.l, from, t) === 'up' || dirOf(this.l, from, t) === 'down' ? w?.shake(9) : w?.wobble(6)); void w?.pop(1.1) } }
  rattle(from: RoomId, to: Place): void { void this.ways.get(wayKey(from, to))?.shake(8) }

  // ---------------------------------------------------------------- roof deck

  setShadow(o: Outfit): void { this.outfit = o; this.showShadow() }
  private showShadow(): void {
    const { w, h } = this.l.window, k = 0.34
    this.loo.shadow.draw(`<svg x="0" y="0" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${at(w / 2 + 6, h + 46, shadowArt(this.outfit), `scale(${k})`)}<path d="M${w * 0.62} 0H${w * 0.8}L${w * 0.3} ${h}H${w * 0.12}Z" fill="#fff" opacity=".16"/></svg>`)
  }
  /** The shadow's new hair shoots up over the roof. */
  springShadow(): void {
    const { x, y, w, h } = this.l.window, s = this.loo.spring
    s.draw(`<svg x="-75" y="-260" width="150" height="260" viewBox="-75 -260 150 260">${at(6, 46, shadowArt(this.outfit), 'scale(.34)')}</svg>`).at(x + w / 2, y + h)
    s.stop(); s.alpha = 1; s.scale = 0.7
    this.g.sfx('slideUp', { pitch: 1.15, vol: 0.7 })
    void s.to({ scale: 1.5 }, { d: 0.3, ease: 'back' }).then(() => s.to({ scale: 1 }, { d: 0.22, delay: 0.25, ease: 'in' })).then(() => { s.scale = 0 })
  }
  /** Loo door: 0 shut, 1 wide open. */
  door(open: number, d = 0.16): Promise<void> { return this.loo.leaf.to({ sx: AJAR - 0.72 * open }, { d, ease: open ? 'out' : 'in' }) }
  slam(): void {
    void this.door(0, 0.1).then(() => { this.g.sfx('thud'); this.g.noise({ type: 'lowpass', from: 420, dur: 0.16, vol: 0.3 }); this.shakeLoo(12) })
  }
  shakeLoo(by: number): void { for (const s of [this.loo.art, this.loo.leaf, this.loo.glass, this.loo.shadow]) void s.shake(by) }
  /** Without the captain there is no shadow in the window, nor over the roof. */
  captainIn(on: boolean): void { this.loo.shadow.visible = this.loo.spring.visible = on }
  /** The arm out of the loo door. */
  beg(on: boolean): void {
    if (on) { this.loo.arm.draw(beggingArm(P.coat, P.pale, 16, true)); this.pointing = 0 }
    void this.loo.arm.to({ scale: on ? 1 : 0 }, { d: 0.2, ease: on ? 'back' : 'in' })
  }
  /** It stops waving and points at the roll. */
  pointAt(p: Pt): void {
    const a = this.loo.arm, rot = (Math.atan2(p.y - a.y, p.x - a.x) * 180) / Math.PI
    this.pointing = this.g.clock.now + 0.9
    void a.to({ rot: Math.max(-20, Math.min(100, rot)) }, { d: 0.18, ease: 'back' })
  }
  /** All is well in there. */
  thumbUp(delay = 0.3): void {
    const a = this.loo.arm.stop()
    a.draw(thumbArm()); a.rot = 0; a.scale = 0
    this.pointing = this.g.clock.now + 1e6
    void a.to({ scale: 1.25 }, { d: 0.35, ease: 'back', delay })
  }

  setFrames(photos: readonly Costume[]): void { this.photos = [...photos]; this.showFrames() }
  private showFrames(): void { COSTUMES.forEach((_, i) => this.showFrame(i)) }
  private showFrame(i: number): void {
    const { x, y, w, h, step } = this.l.frame, taken = this.photos.includes(COSTUMES[i])
    this.wheel.frames[i].draw(bar(-w / 2 - 1, -h - 1 + 4, w + 6, h + 4, 5, C.ink, 'opacity=".2"') + bar(-w / 2 - 3, -h - 3, w + 6, h + 6, 6, taken ? P.gold : '#D9B27F') + at(-w / 2 + 2, -h + 2, photo(COSTUMES[i], w - 4, h - 4, taken))).at(x + i * step + w / 2, y + h)
  }
  frameSpot(c: Costume): Rect { const { x, y, w, h, step } = this.l.frame; return { x: x + COSTUMES.indexOf(c) * step, y, w, h } }
  hopFrames(which: (c: Costume) => boolean): void {
    COSTUMES.filter(which).forEach((c, k) => void this.g.wait(k * 0.07).then(() => { void this.wheel.frames[COSTUMES.indexOf(c)].hop(14, 0.36) }))
  }
  popFrame(c: Costume): void { this.showFrame(COSTUMES.indexOf(c)); void this.wheel.frames[COSTUMES.indexOf(c)].pop(1.35) }
  setRings(n: number, paint = false): void {
    const { funnel: f } = this.l
    this.rings = n
    this.funnel.draw(funnelArt(f.w, f.h, n))
    const fresh = paint ? this.funnel.$(`.ring${(n - 1) % RINGS}`) : null
    if (!fresh) return
    // The new ring paints itself round the funnel from left to right, and the funnel is proud of it.
    this.g.after(0.66, () => {
      const { funnel: q } = this.l, c = this.stage({ x: q.x + q.w / 2, y: q.y + q.h * 0.6 })
      void this.funnel.pop(1.16)
      this.g.burst(c.x, c.y, { n: 14, shape: 'star', colors: n > RINGS ? ['#FFF3B8', '#fff'] : [C.tomato, '#FFC629', '#fff'], power: 330, size: 20, life: 0.7 })
    })
    const o = { v: 0 }
    const clip = () => { fresh.setAttribute('transform', `translate(${(-f.w / 2) * (1 - o.v)} 0) scale(${Math.max(0.01, o.v)} 1)`) }
    clip(); void this.g.tween(o, { v: 1 }, { d: 0.7, ease: 'inOut', onUpdate: clip })
  }

  // ---------------------------------------------------------------- pipe

  /** A bulge as big as the roll races through the pipe. */
  async gulp(d: number): Promise<void> {
    const b = this.pipes.bulge, probe = this.g.add(`<path d="${pipePath(this.l)}" fill="none"/>`, { parent: this.layer.pipe, inert: true })
    const path = probe.el.querySelector('path')!, o = { t: 0 }, W = PIPE_W * 0.86
    b.draw(bar(-W, -W, W * 2, W * 2, W * 0.9, '#D9A31D') + bar(-W + 3, -W + 1, W * 2 - 8, W * 2 - 9, W * 0.8, P.open) + line(`M${-W * 0.5} ${-W * 0.62}H${W * 0.2}`, '#FFE08A', 7)); b.scale = 1
    const off = this.g.tick((_dt, now) => { b.sx = 1 + Math.sin(now * 26) * 0.09; b.sy = 1 - Math.sin(now * 26) * 0.09 })
    await this.g.tween(o, { t: 1 }, { d, ease: 'inOut', onUpdate: () => { const p = path.getPointAtLength(o.t * path.getTotalLength()); b.at(p.x, p.y) } })
    off(); probe.remove()
    await b.to({ scale: 0 }, { d: 0.08 })
  }
  /** Somebody knocks at the pipe at `p` (ship units). An open one carries the knock down to its mouth, which snaps: that is where one gets in. A shut one only goes "tonk". */
  knockPipe(p: Pt): void {
    const { g, l } = this, mouth = this.ways.get('pipe')!
    if (!this.flap.visible) {
      g.tone({ wave: 'triangle', from: 175, to: 112, dur: 0.24, vol: 0.34 }); g.note('wood', 43, { vol: 0.7 })
      void this.pipes.art.shake(7); void mouth.shake(7)
      return
    }
    const o = { s: nearPipe(l, p).along }, W = PIPE_W * 0.78
    const b = g.add(bar(-W, -W, W * 2, W * 2, W * 0.9, '#E0AB23') + bar(-W + 3, -W + 1, W * 2 - 8, W * 2 - 9, W * 0.8, P.open) + line(`M${-W * 0.5} ${-W * 0.58}H${W * 0.2}`, '#FFE08A', 6), { parent: this.layer.pipe, inert: true, scale: 0.6 })
    b.toBack(); this.pipes.art.toBack()
    const ride = () => { const q = alongPipe(this.l, o.s); b.at(q.x, q.y) }
    ride(); void b.to({ scale: 1 }, { d: 0.16, ease: 'back' })
    void this.pipes.art.shake(5)
    g.note('tom', 50, { vol: 0.6 }); g.tone({ from: 130, to: 260, dur: 0.4, vol: 0.2 })
    void g.tween(o, { s: 0 }, { d: 0.22 + o.s / 2400, ease: 'in', onUpdate: ride }).then(() => {
      b.remove()
      const rim = pipeMouth(this.l), c = this.stage(rim)
      this.clapping = g.clock.now + 0.9
      void mouth.pop(1.24)
      g.noise({ type: 'bandpass', from: 700, to: 2800, q: 1.3, dur: 0.42, vol: 0.28 })
      for (const d of [0.12, 0.34, 0.56]) g.note('clap', 60, { vol: 0.35, delay: d })
      g.burst(c.x - 14, c.y, { n: 12, shape: 'paper', colors: ['#fff', '#E9F0F6', '#FFE08A'], power: 460, angle: 180, spread: 70, gravity: 160, size: 24, life: 0.9 })
      for (const [i, dy] of [-26, 20, -4].entries()) {
        const s = g.add(puff(0.2), { parent: this.layer.play, x: rim.x - 16, y: rim.y + dy, scale: 0.4, inert: true })
        void s.to({ x: rim.x - 74 - i * 22, y: rim.y + dy * 1.6, scale: 1.1, alpha: 0 }, { d: 0.75, delay: i * 0.05 }).then(() => s.remove())
      }
    })
  }

  // ---------------------------------------------------------------- alive

  steady(on: boolean, d = 0.8): void { void this.g.tween(this.heel, { v: on ? 0 : HEEL }, { d, ease: 'back' }) }
  jump(height: number): void {
    void this.hull.hop(height, 0.6)
    this.g.after(0.55, () => this.splash())
  }
  splash(): void {
    const { hull: h, sea } = this.l
    this.g.sfx('splash')
    for (const x of [h.x, h.x + h.w]) this.g.burst(x, sea, { n: 14, shape: 'drop', colors: ['#fff', '#8FC4E6', '#4F7FB4'], power: 480, angle: -90, spread: 80, size: 22 })
  }
  private smoke(): void {
    if (this.shot === 'deck') return
    const { funnel: f } = this.l, s = this.g.add(puff(0.24), { parent: this.layer.roof, x: f.x + f.w / 2, y: f.y - 4, scale: 0.4, inert: true, back: true })
    void s.to({ x: s.x + (this.circling ? 46 : -150), y: s.y - 90, scale: 1.4, alpha: 0 }, { d: 2.6 }).then(() => s.remove())
  }
  private live(dt: number, now: number): void {
    const { l, sea, g: { view: v } } = this
    this.hull.rot = this.heel.v + Math.sin(now * 1.5) * 0.45
    this.sailed += dt * (this.circling ? 1 : 2.2)
    sea.back.x = v.x - SEA - ((this.sailed * 26) % 150); sea.front.x = v.x - SEA - ((this.sailed * 44) % 190); sea.deep.x = v.x - SEA - ((now * 9) % 180)
    this.passBy(dt, now)
    if (now > this.pointing) {
      const busy = this.urgent || Math.sin(now * 1.9) > -0.35
      this.loo.arm.rot = busy ? Math.sin(now * 11) * (this.urgent ? 24 : 15) : this.loo.arm.rot * 0.9
    }
    for (const r of ROOMS) { const s = this.cabins[r].stall; if (s && !s.open) s.arm.rot = Math.sin(now * 10 + l.at[r].x) * 15 }
    if (now < this.clapping) this.flap.rot = Math.abs(Math.sin((this.clapping - now) * 14.2)) * 74
    else if (this.flap.visible) this.flap.rot = Math.max(0, Math.sin(now * 3.1)) * 46 + Math.max(0, Math.sin(now * 12.4)) * 8
  }
  /** Going round in circles, one sees the same clouds and the same lighthouse again and again. */
  private passBy(dt: number, now: number): void {
    const { g: { view: v }, light } = this, wind = this.circling ? 46 : 16
    for (const c of this.clouds) { c.x -= wind * dt; if (c.x < v.x - 130) c.x = v.x + v.w + 130 }
    this.lightAt += dt * (this.circling ? 1 : 0.6)
    if (this.lightAt > LIGHTHOUSE && this.shot !== 'deck') { this.lightAt = 0; this.onLighthouse?.() }
    const t = this.lightAt / 6
    light.visible = t >= 0 && t < 1
    if (!light.visible) return
    const tall = this.tower, [gap, foot] = this.l.portrait ? [440, 772] : [862, 530]
    const mood = !this.circling || now < this.beaming ? 'joy' : t < 0.66 ? 'wow' : 'sleepy'
    if (this.face !== mood + tall) { this.face = mood + tall; light.draw(lighthouse(mood, tall)) }
    // It comes in fast, stares for a while where the ship leaves some sky free, and drops behind again.
    const from = v.x + v.w + 90, to = v.x - 90
    light.at(t < 0.25 ? from + (gap + 40 - from) * (1 - (1 - t / 0.25) ** 2) : t < 0.65 ? gap + 40 - ((t - 0.25) / 0.4) * 70 : gap - 30 + (to - gap + 30) * ((t - 0.65) / 0.35) ** 1.6, foot + this.cam.y / 2)
    light.rot = Math.sin(now * 5) * (mood === 'wow' ? 1.6 : 0.4)
  }
  private get tower(): number { return this.l.portrait ? 800 : 500 }
  /** The lighthouse is not used to being tickled. */
  tickleLight(): void { this.beaming = this.g.clock.now + 1.1; void this.light.squash(0.05); void this.light.wobble(5); this.g.sfx('boing', { pitch: 0.55, vol: 0.8 }) }
  /** Where the exit from `from` to `to` can be seen and pointed at. */
  exit(from: RoomId, to: Place): Rect { return exitSpot(this.l, from, to) }
}
