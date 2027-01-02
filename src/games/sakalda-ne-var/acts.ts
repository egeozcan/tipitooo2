import { C } from '../../kit'
import type { Customer } from './customer'
import { biscuitArt, hoodArt, stripPath } from './dough'
import { layout } from './layout'
import type { Loose } from './loose'
import { P } from './palette'

/** What an act may do to the rest of the shop. */
export interface Stage { shake: (power: number) => void; dance: () => void }
type Act = (c: Customer, t: Loose, live: () => boolean, shop: Stage) => Promise<void>

/** The thing has arrived in front of the customer: into their hands, or behind them. */
function hold(c: Customer, t: Loose, where: 'hands' | 'behind'): void {
  const l = layout(c.g).customer
  t.adopt(where === 'hands' ? c.hands : c.behind, l.x, l.y, l.s)
  t.place = 'customer'
}
/** Where the screen ends right beside them, they come in a little with something large. `reach`: how far it sticks out on their left, in their own units. */
function comeIn(c: Customer, reach: number): void {
  const l = layout(c.g).customer, x = reach - (l.x - c.g.view.x) / l.s
  if (x <= 0) return
  // As long as the picture is needed, it stays where it is.
  if (c.state === 'happy') void c.stand.to({ x: l.x + x * l.s }, { d: 0.24 })
  else for (const s of [c.person.root, c.behind]) void s.to({ x }, { d: 0.24 })
}
/** The middle of the crank of the bicycle, and its handlebar, for somebody who sits on it: grip and stem. */
const CRANK = { x: -17, y: -38 }, GRIP = { x: -96, y: -139 }, STEM = { x: -70, y: -151 }
/** Feet on pedals that may not be there. */
function pedal(c: Customer, t: Loose, sec: number, speed: number, live: () => boolean, wheels: Element[] = []): void {
  const { person: p, g } = c, from = g.clock.now, m = t.id === 'bike' ? CRANK : { x: -8, y: -52 }
  let a = 0
  const stop = g.tick((dt, now) => {
    if (!live() || now - from > sec) return stop()
    a += dt * speed
    p.pose.lfx = m.x + Math.cos(a) * 26; p.pose.lfy = m.y + Math.sin(a) * 24; p.pose.rfx = m.x - Math.cos(a) * 26; p.pose.rfy = m.y - Math.sin(a) * 24
    for (const w of wheels) w.setAttribute('transform', `rotate(${(-a * 57) % 360})`)
  })
}
/** Up he goes. Returns how high he sits. */
async function mount(c: Customer, t: Loose): Promise<number> {
  const bike = t.id === 'bike', seat = bike ? -12 : -28
  hold(c, t, 'behind')
  comeIn(c, bike ? 166 : 130)
  // Everything looks to the right in its drawing, and the street is on the left.
  void t.sprite.to({ x: bike ? -24 : 0, y: -86, rot: 0, sx: -0.84, sy: 0.84 }, { d: 0.2 })
  await c.person.root.to({ y: -46 }, { d: 0.16, ease: 'out' })
  // A bicycle is held by its handlebar; on everything else he only pretends.
  void c.person.to(bike ? { lhx: GRIP.x, lhy: GRIP.y, rhx: STEM.x, rhy: STEM.y, lean: -9, lfx: -42, lfy: -40, rfx: 8, rfy: -36 } : { lhx: -48, lhy: -196, rhx: -26, rhy: -190, lfx: -30, lfy: -46, rfx: 16, rfy: -60 }, 0.18)
  await c.person.root.to({ y: seat }, { d: 0.12, ease: 'in' })
  void t.sprite.squash(0.2)
  return seat
}

// ------------------------------------------------------------------ right: a triumph, and out into the street

const happy: Record<string, Act> = {
  async tarik(c, t, live) {
    const { g, person: p, stand } = c
    await mount(c, t); if (!live()) return
    p.feel('joy')
    pedal(c, t, 3, 17, live, [...t.sprite.art.querySelectorAll('.wheel')])
    g.sfx('vin'); g.note('bell', 88, { vol: 0.5 }); g.note('bell', 88, { vol: 0.5, delay: 0.16 })
    await g.wait(0.45)
    // One hand for the handlebar, one for everybody in the shop.
    void p.to(t.id === 'bike' ? { lean: 3, rhx: 66, rhy: -296 } : { lean: 14 }, 0.3)
    await stand.to({ rot: 17, x: Math.max(stand.x, layout(g).customer.x + 26) }, { d: 0.34, ease: 'back' })
    g.sfx('whoosh')
    for (let i = 0; i < 3; i++) g.after(i * 0.08, () => g.burst(stand.x + 20, stand.y - 10, { n: 5, colors: [P.floorDark, C.snow], shape: 'dot', power: 160, gravity: -30, size: 26, life: 0.6 }))
    c.onExit()
    await stand.to({ x: g.view.x - 230 }, { d: 0.6, ease: 'in' })
  },
  async hamdi(c, t, live, shop) {
    const { g, person: p } = c, l = layout(g).customer
    hold(c, t, 'hands')
    p.feel('happy')
    void p.to({ lhx: -40, lhy: -128, rhx: 40, rhy: -128 }, 0.18)
    await t.sprite.to({ x: 0, y: -132, rot: 0, scale: 0.72 }, { d: 0.2, ease: 'back' }); if (!live()) return
    c.hideBall()
    // The dough runs through the whole shop …
    const strip = { w: 30, wave: 3 }, dough = c.extra('', 'front'), y0 = l.y - 104 * l.s, x0 = l.x - 40 * l.s, far = g.view.x + g.view.w + 60 - x0
    const show = () => dough.draw(`<g transform="translate(${x0} ${y0})"><path d="${stripPath(strip.w, strip.wave, g.clock.now)}" fill="${C.ink}" opacity=".16" transform="translate(3 8)"/><path d="${stripPath(strip.w, strip.wave, g.clock.now)}" fill="${P.dough}"/><path d="M14 -8H${Math.max(20, strip.w - 20)}" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".7"/></g>`)
    t.adopt(g.layers.front, 0, 0, 1, { x: l.x, y: l.y, k: l.s })
    g.sfx('slideUp'); void p.to({ lean: 9, rhx: 70, rhy: -120 }, 0.3)
    const roll = g.tick(() => { if (!live()) return roll(); t.sprite.at(x0 + strip.w, y0 - 46 * l.s); t.sprite.rot += 21 })
    await g.tween(strip, { w: far }, { d: 0.75, ease: 'inOut', onUpdate: show }); if (!live()) return
    shop.shake(0.5)
    // … and comes back like a rubber band.
    void g.tween(strip, { wave: 34 }, { d: 0.25 })
    g.sfx('boyoyoyng')
    await g.tween(strip, { w: 60 }, { d: 0.32, ease: 'in', onUpdate: show }); if (!live()) return
    roll(); dough.visible = false
    const s = t.sprite
    s.moveTo(c.behind); s.at(74, -96); s.rot = 64; s.scale = 0.6
    const hood = c.extra(hoodArt(), p.root), f = p.facePoint
    hood.at(40, -190); hood.scale = 0.6
    void hood.to({ scale: 1 }, { d: 0.3 })
    await hood.leap(f.x, f.y - 26, { d: 0.34, height: 130 }); if (!live()) return
    g.sfx('squish', { pitch: 0.7 }); p.feel('joy'); c.dropBoard()
    void p.to({ headY: 6, lean: 0, lhx: -86, lhy: -206, rhx: 60, rhy: -96 }, 0.3, 'elastic')
    await g.wait(0.45)
    await strideOff(c, 0.95)
  },
  async teyze(c, t, live, shop) {
    const { g, person: p } = c
    hold(c, t, 'behind'); comeIn(c, 174)
    void p.to({ lhx: -33, lhy: -140, rhx: 33, rhy: -140 }, 0.2)
    await t.sprite.to({ x: 0, y: -262, rot: 0, scale: 1 }, { d: 0.24, ease: 'back' }); if (!live()) return
    g.sfx('thud'); shop.shake(1); p.feel('cheeky')
    const spin = { v: 90 }, off = g.tick(dt => { if (!live() || t.sprite.removed) return off(); t.sprite.rot += spin.v * dt; spin.v = Math.min(620, spin.v + 900 * dt) })
    await g.wait(0.75); if (!live()) return
    for (let i = 0; i < 4; i++) g.after(0.12 + i * 0.3, () => { g.sfx('thud', { pitch: 1 + (i % 2) * 0.2 }); shop.shake(1) })
    await strideOff(c, 1.35)
  },
  async melahat(c, t, live, shop) {
    const { g, person: p } = c
    hold(c, t, 'hands')
    void p.to({ lhx: 34, lhy: -140, rhx: 92, rhy: -122, headRot: -4 }, 0.2)
    await t.sprite.to({ x: 92, y: -166, rot: -12, scale: 0.72 }, { d: 0.24, ease: 'back' }); if (!live()) return
    p.feel('wow')
    void p.to({ lean: -5 }, 0.15)
    await g.wait(0.16); if (!live()) return
    ;[62, 66, 69, 74, 73, 74].forEach((n, i) => g.note('brass', n, { dur: i > 4 ? 0.6 : 0.13, vol: 0.5, delay: i * 0.12 }))
    shop.dance()
    void p.to({ lean: 8 }, 0.5)
    for (let i = 0; i < 6; i++) g.after(i * 0.12, () => {
      const l = layout(g).customer
      void t.sprite.pop(1.14); g.burst(l.x + 150 * l.s, l.y - 235 * l.s, { n: 3, shape: 'note', colors: [C.snow, C.lemon, C.pink], angle: -50, spread: 70, power: 420, gravity: -60, size: 30, life: 1.2 })
    })
    await g.wait(1.15); if (!live()) return
    p.feel('joy'); void p.to({ lean: 0, lhx: -58, lhy: -210 }, 0.3)
    await g.wait(0.2)
    await strideOff(c, 0.95)
  },
}
/** Walks off to the left with everything. */
async function strideOff(c: Customer, d: number): Promise<void> {
  c.onExit()
  c.person.stride = c.who === 'teyze' ? 24 : 50
  await c.stand.to({ x: c.g.view.x - 230 }, { d, ease: 'in' })
}

// ------------------------------------------------------------------ wrong: a gag

const silly: Record<string, Act> = {
  async tarik(c, t, live) {
    const { g, person: p } = c
    const seat = await mount(c, t); if (!live()) return
    const hop = (y: number, d: number, ease: 'out' | 'in') => { if (t.id === 'bike') void c.behind.to({ y: y - seat }, { d, ease }); return p.root.to({ y }, { d, ease }) }
    p.feel('happy'); pedal(c, t, 0.95, 24, live)
    for (let i = 0; i < 3 && live(); i++) {
      g.sfx('boing', { pitch: 1 + i * 0.16 })
      void c.behind.squash(0.18)
      await hop(seat - 46, 0.13, 'out'); if (!live()) return
      await hop(seat, 0.14, 'in')
    }
    p.feel('wow'); void p.to({ lfx: -26, lfy: -34, rfx: 20, rfy: -34 }, 0.15)
  },
  async hamdi(c, t, live) {
    const { g, person: p } = c
    hold(c, t, 'hands')
    void p.to({ lhx: -44, lhy: -170, rhx: 44, rhy: -170 }, 0.18)
    await t.sprite.to({ x: 0, y: -182, rot: 0, scale: 0.6 }, { d: 0.22, ease: 'back' }); if (!live()) return
    await t.sprite.to({ y: -122 }, { d: 0.13, ease: 'in' }); if (!live()) return
    g.sfx('thud', { pitch: 1.5 }); g.sfx('squish')
    c.hideBall()
    g.burst(layout(g).customer.x, layout(g).customer.y - 100 * c.scale, { n: 9, colors: [C.snow, P.dough], shape: 'dot', power: 210, size: 15 })
    const b = c.extra(biscuitArt(t.id), c.hands)
    b.at(0, -104); b.sy = 0.2
    void t.sprite.to({ x: 108, y: -208, scale: 0.5, rot: 16 }, { d: 0.25 }); void p.to({ lhx: -46, lhy: -98, rhx: 88, rhy: -178 }, 0.25)
    await b.to({ y: -108, sx: 1, sy: 1 }, { d: 0.45, ease: 'elastic' }); if (!live()) return
    p.feel('wow', [0.4, 0.6])
    await g.wait(0.35)
  },
  async teyze(c, t, live) {
    const { g, person: p } = c
    hold(c, t, 'behind'); comeIn(c, 142)
    void p.to({ lhx: -33, lhy: -140, rhx: 33, rhy: -140 }, 0.2)
    await t.sprite.to({ x: 0, y: -250, rot: 0, scale: 0.9 }, { d: 0.24, ease: 'back' }); if (!live()) return
    p.feel('wow', [0, 0.6]); g.sfx('slideUp', { pitch: 0.8 })
    const kick = g.tick((_dt, now) => { if (!live()) return kick(); p.pose.lfx = -11 + Math.sin(now * 19) * 9; p.pose.rfx = 11 - Math.sin(now * 19) * 9; p.pose.lfy = p.pose.rfy = 4 })
    void c.behind.to({ y: -120 }, { d: 0.75, ease: 'inOut' })
    await p.root.to({ y: -120 }, { d: 0.75, ease: 'inOut' }); if (!live()) return
    g.sfx('slideDown')
    void c.behind.to({ y: 0 }, { d: 0.35, ease: 'in' })
    await p.root.to({ y: 0 }, { d: 0.35, ease: 'in' })
    kick(); void p.root.squash(0.3); g.sfx('thud', { pitch: 1.6 })
  },
  async melahat(c, t, live) {
    const { g, person: p } = c
    hold(c, t, 'hands')
    void p.to({ lhx: 34, lhy: -140, rhx: 92, rhy: -122 }, 0.2)
    await t.sprite.to({ x: 92, y: -166, rot: -12, scale: 0.72 }, { d: 0.24, ease: 'back' }); if (!live()) return
    p.feel('wow'); void p.to({ lean: -6 }, 0.16)
    await g.wait(0.18); if (!live()) return
    g.tone({ wave: 'sawtooth', from: 300, to: 130, dur: 0.75, vol: 0.2, vib: [11, 0.12], lp: 1500 })
    void t.sprite.shake(22); void p.to({ lean: 8, headRot: 24 }, 0.6, 'elastic')
    const l = layout(g).customer
    g.burst(l.x + 150 * l.s, l.y - 220 * l.s, { n: 1, shape: 'note', colors: ['#8d86a8'], power: 90, gravity: 420, size: 34, life: 1 })
    await g.wait(0.75)
  },
}

/** Comparing with the picture: look up, look down, shrug, smile. */
async function compare(c: Customer, t: Loose, live: () => boolean): Promise<void> {
  const { g, person: p } = c, up: [number, number] = g.portrait ? [1, -0.7] : [0.1, -1]
  p.feel('smile', up); void p.to({ headRot: -7, lean: 0 }, 0.2); void c.card?.sprite.pop(1.14)
  await g.wait(0.42); if (!live()) return
  p.feel('wow', [0, 0.8]); void p.to({ headRot: 6 }, 0.18)
  await g.wait(0.3); if (!live()) return
  const l = p.look, out = l.shoulderW + 34, left = { lhx: -out, lhy: 6 - l.shoulder }, right = { rhx: out, rhy: 6 - l.shoulder }
  p.feel('joy')
  // Nothing may hang in the air: whatever they hold stays in one hand, and only the other one shrugs.
  const arms = {
    tarik: t.id === 'bike' ? right : { ...left, ...right },
    hamdi: { rhx: p.pose.rhx + 8, rhy: p.pose.rhy - 14 },
    teyze: { ...left, rhx: 8, rhy: -152 },
    melahat: { ...left, rhy: p.pose.rhy - 10 },
  }[c.who]
  void p.to({ headRot: c.who === 'tarik' ? 13 : -12, headY: 5, ...arms }, 0.25)
  if (c.who !== 'tarik') void t.sprite.to({ x: t.sprite.x + (c.who === 'hamdi' ? 8 : 0), y: t.sprite.y - (c.who === 'hamdi' ? 14 : 10) }, { d: 0.25, ease: 'back' })
  g.sfx('hmm', { pitch: 1.2 })
  await g.wait(0.5)
}

export const triumph = (c: Customer, t: Loose, live: () => boolean, shop: Stage): Promise<void> => happy[c.who](c, t, live, shop)
/** The gag and the silent beat after it. Resolves false when something else came in between. */
export async function mistake(c: Customer, t: Loose, live: () => boolean, shop: Stage, onShrug: () => void): Promise<boolean> {
  c.raiseCard()
  await silly[c.who](c, t, live, shop); if (!live()) return false
  onShrug()
  await compare(c, t, live)
  return live()
}
