import { C, cut, smooth, type Sprite } from '../../kit'
import { toyBus } from './bus'
import { layout } from './layout'
import { L } from './lines'
import type { Loose } from './loose'
import { P } from './palette'
import type { Shop } from './shop'
import { handset } from './things'
import { voiceOf } from './sound'

const curl = (x: number, y: number, r: number, c: string) => cut.stroke(`M${x - r} ${y + r}C${x - r * 1.3} ${y - r} ${x + r} ${y - r * 1.2} ${x + r * 0.8} ${y}C${x + r * 0.6} ${y + r * 0.7} ${x - r * 0.4} ${y + r * 0.5} ${x - r * 0.1} ${y - r * 0.1}`, c, r * 0.42, { sh: 0 })
/** What the driver sees: nothing but curls. */
const bubble = (tail: number) => `${cut.path(smooth([[-132, 8], [-118, -58], [-50, -84], [34, -86], [112, -62], [134, 6], [112, 66], [40, 86], [-50, 84], [-116, 62]]), C.snow)}${cut.circle(tail * 128, 78, 15, C.snow, { sh: 4 })}${cut.circle(tail * 152, 104, 9, C.snow, { sh: 3 })}
  <g clip-path="url(#sakalda-ne-var-bubble)"><rect x="-140" y="-90" width="280" height="180" fill="${P.fluffy}"/>${[[-96, -50], [-30, -58], [44, -54], [102, -44], [-112, 20], [112, 26]].map(([x, y], i) => curl(x, y, 34, i % 2 ? P.beard : '#DB5E1E')).join('')}<g class="bus">${toyBus()}</g>${[[-84, 56], [-16, 60], [56, 58], [108, 62], [-124, 66]].map(([x, y], i) => curl(x, y, 34, i % 2 ? P.combed : P.beard)).join('')}</g>`

/** Sound waves on both sides of the place where it rings: it can be seen from the other end of the beard, and without hearing anything. */
const waves = (): string => [-1, 1].map(s => `<g transform="scale(${s} 1)">${[[96, 46], [126, 62]].map(([x, h]) => cut.stroke(`M${x} ${-h}Q${x + h * 0.62} 0 ${x} ${h}`, C.snow, 13, { sh: 4 })).join('')}</g>`).join('')

/** Round 4: nobody comes in, but something rings. Resolves when Dede has the receiver at his ear. */
export async function ringing(shop: Shop, spot: { x: number; y: number }): Promise<void> {
  const { g, nest, hair, dede, talk } = shop
  g.defs(`<clipPath id="sakalda-ne-var-bubble"><path d="${smooth([[-120, 8], [-107, -50], [-46, -74], [32, -75], [101, -54], [121, 6], [101, 58], [36, 75], [-46, 74], [-105, 54]])}"/></clipPath>`)
  const h = nest.add('phone', 0, spot, true)
  let pulled = false
  const marks = g.add(waves(), { inert: true, alpha: 0 })
  g.onLayout(() => { if (!marks.removed) { const p = shop.at(h); marks.at(p.x, p.y) } })
  // One stroke of the bell. Once the telephone shows itself, it shakes instead.
  const stroke = () => {
    if (h.poke) return h.poke.wiggle()
    const k = layout(g).beard.s
    marks.alpha = 1; marks.scale = 0.72 * k
    void marks.to({ scale: 1.08 * k }, { d: 0.42, ease: 'out' }); void marks.to({ alpha: 0 }, { d: 0.16, delay: 0.28 })
  }
  // Rings for one second, then listens for two.
  const ring = () => {
    if (pulled) return
    voiceOf(g, 'phone'); stroke(); hair.ring(h)
    dede.mood('wow', [Math.sign(h.x) * 0.8, 1])
    g.after(0.5, () => { if (!pulled) { voiceOf(g, 'phone', 0.8); stroke() } })
    g.after(1, () => { hair.tremble = null; if (!pulled) dede.mood('smile', [Math.sign(h.x) * 0.6, 1]) })
  }
  ring()
  const stop = g.every(3, ring)
  talk.task(L.tipi.ringing)
  shop.hint = () => (pulled ? null : h.poke ? { tap: nest.where(h) } : shop.column(h.x, Math.max(88, h.y - 150), h.y + 130))
  const phone = await new Promise<Loose>(done => {
    shop.taker = t => {
      if (t.id !== 'phone') return void shop.toShelf(t)
      pulled = true; done(t)
    }
  })
  stop(); hair.tremble = null; shop.taker = null; talk.clear(); marks.remove()
  await answer(shop, phone)
}

async function answer(shop: Shop, t: Loose): Promise<void> {
  const { g, dede, talk } = shop
  const side = () => -Math.sign(layout(g).comb.x - layout(g).beard.x)
  const ear = () => { const b = layout(g).beard; return { x: b.x + side() * 118 * b.s, y: b.y - 92 * b.s } }
  await t.fly(ear, { d: 0.42, height: 90, scale: 0.55, rot: side() * 70 })
  t.remove(); shop.landed()
  const line = g.add('', { parent: dede.front })
  // He keeps it at his ear until the beard is the child's, and always in the hand that does not hold the comb.
  g.onLayout(() => { if (!line.removed) line.draw(cut.stroke(`M${side() * 104} -28C${side() * 150} 10 ${side() * 96} 40 ${side() * 130} 84`, P.phoneDark, 9, { sh: 3 }) + `<g transform="translate(${side() * 118} -84) rotate(${side() * 82}) scale(.74)">${handset()}</g>`) })
  void line.squash(0.2); g.sfx('click')
  shop.receiver = line
  const b: Sprite = g.add('', { layer: 'front', inert: true, scale: 0 })
  const off = g.onLayout(() => { dede.mood('wow', [side() * 0.8, 0]); b.draw(bubble(-side())); const f = layout(g).frame; b.at(f.x - (g.portrait ? 76 : 54), f.y + (g.portrait ? -6 : 46)); b.scale = 1 })
  b.scale = 0; void b.to({ scale: 1 }, { d: 0.45, ease: 'back' }); g.sfx('bubble')
  const drive = g.tick((_d, now) => b.$('.bus')?.setAttribute('transform', `translate(${(Math.sin(now * 1.6) * 62).toFixed(1)} ${(4 + Math.sin(now * 23) * 1.6).toFixed(1)}) scale(${Math.cos(now * 1.6) < 0 ? -1 : 1} 1)`))
  talk.wait(L.sofor.lost, 3)
  g.after(3.6, () => { off(); dede.mood('smile'); void b.to({ scale: 0 }, { d: 0.25, ease: 'inBack' }).then(() => { drive(); b.remove() }) })
  await g.wait(1.1)
}
