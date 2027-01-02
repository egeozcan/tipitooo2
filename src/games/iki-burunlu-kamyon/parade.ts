import { C, cut, type Game, type Sprite } from '../../kit'
import { layout } from './layout'
import { L as SAY } from './lines'
import { cat, usta } from './people'
import { P, put } from './palette'
import { bell, drumCart } from './props'
import { Real } from './real'
import { horn } from './rig'
import { shutterArt, square } from './scenery'
import { type Double, sizeOf } from './vehicles'

const handle = (): string => `<path d="M0 -60V-30" stroke="${P.dark}" stroke-width="12" stroke-linecap="round"/>` + cut.path('M-58 -32H58Q66 -32 64 -22Q56 44 0 46Q-56 44 -64 -22Q-66 -32 -58 -32ZM-34 -10Q-26 20 0 20Q26 20 34 -10Z', P.lorry, { sh: 6, attrs: 'fill-rule="evenodd"' }) + `<path d="M-46 -20H46" stroke="#FF9A8C" stroke-width="8" stroke-linecap="round"/>`
const lights = (g: Game): string => {
  const v = g.view, x0 = v.x - 20, n = Math.ceil(v.w / 150) + 1, cols = [P.grip, P.lorry, '#9CE0C0', '#9CC6FF', '#FF9AB8']
  let s = ''
  for (let i = 0; i < n; i++) {
    const a = x0 + i * 150, y = 104
    s += `<path d="M${a} ${y}Q${a + 75} ${y + 62} ${a + 150} ${y}" stroke="#7A4B5C" stroke-width="4" fill="none"/>`
    for (const [j, t] of [0.18, 0.5, 0.82].entries()) s += `<circle cx="${a + 150 * t}" cy="${y + 4 * 31 * t * (1 - t) + 9}" r="17" fill="#FFF3C4" opacity=".35"/><circle cx="${a + 150 * t}" cy="${y + 4 * 31 * t * (1 - t) + 9}" r="9" fill="${cols[(i * 3 + j) % 5]}"/>`
  }
  return s
}

/** The evening parade. Everything that was rung today comes crab-hopping towards us and dances, for as long as the child likes. Gives back the favourite. */
export async function parade(g: Game, rung: readonly Double[], clear: () => void, chosen: (d: Double) => void): Promise<Double> {
  // The shutter falls once across the whole picture, and behind it the evening has come.
  const v0 = { down: 0 }, curtain = g.add('')
  const shutterH = () => g.view.h + 80
  const edge = () => 84 + (g.view.y + g.view.h + 40 - 84) * v0.down
  const hang = () => curtain.at(g.view.x - 20, edge() - shutterH())
  const off = g.onLayout(() => { curtain.draw(shutterArt(g.view.w + 40, shutterH(), '#3C8F8C')); hang() })
  curtain.y -= 120
  g.sfx('kepenk'); g.sfx('drumroll')
  await g.tween(v0, { down: 1 }, { d: 0.4, ease: 'in', onUpdate: hang })
  g.sfx('thud')
  clear()
  const scene = g.add('', { inert: true })
  const list = rung.slice(-6), dancers: Real[] = [], box = g.add(''), busy = new Set<Real>()
  const size = (d: Double) => Math.min(286 / sizeOf(d).w, 150 / sizeOf(d).h, 0.6)
  const gul = g.add(usta({ look: [0.6, -0.6] }), { hitRect: [-100, -310, 200, 322] }).idle('breathe', 0.5, 4.5)
  const drummers = g.add(drumCart(true) + put(-88, 12, cat(1, 'glad'), { s: 0.62 }), { hit: 90 })
  const gong = g.add(bell(), { hit: 64 })
  const pull = g.add(handle(), { hitRect: [-65, -58, 130, 112] })
  pull.visible = false
  curtain.toFront()
  const spot = (i: number) => layout(g).parade[i]
  // Ends the parade. Made before anything can be touched, so that no pull is ever lost.
  let drumming = 0, closing = false, close: () => void = () => {}
  const closed = new Promise<void>(r => { close = r })
  /** The handle hangs there, ready to be pulled. */
  let hung = false
  const place = () => {
    scene.draw(square(g) + lights(g))
    dancers.forEach((r, i) => { const p = spot(i); r.root.stop().at(p.x, p.y + 62); r.root.scale = size(r.d); r.root.rot = 0 })
    const p = g.pos([104, 692, 0.57], [100, 985, 0.82])
    gul.at(p[0], p[1]); gul.scale = p[2]
    drummers.at(...g.pos<[number, number]>([470, 628], [350, 868])); drummers.scale = g.pos(1.18, 1.35)
    const b = layout(g).bell
    gong.at(b.x, b.y); gong.scale = b.s
    if (closing) return
    pull.stop().at(layout(g).handle.x, layout(g).handle.y)
    if (!pull.held) { v0.down = 0; hang() }
  }

  let fav = list[list.length - 1], crowned: Real | null = null, taps = 0
  const crown = (r: Real) => {
    if (crowned !== r) { crowned?.adorn(false); r.adorn(); crowned = r; fav = r.d; chosen(fav) }
  }
  const tapped = (r: Real) => {
    if (closing) return
    taps++
    crown(r); r.honk({ dur: 0.45, up: 0 }); r.trick(); r.face({ mood: 'joy' })
    void r.root.hop(50, 0.45)
    g.burst(r.root.x, r.root.y - 90, { n: 16, power: 420 })
  }
  const all = async () => {
    for (const [i, r] of dancers.entries()) g.after(i * 0.07, () => { void r.root.hop(56, 0.5); r.face({ mood: 'joy' }) })
    ;[48, 53, 57, 60, 65].forEach((n, i) => g.note('brass', n, { vol: 0.16, dur: 0.8, delay: i * 0.03 }))
  }
  g.tap(gong, () => { g.sfx('can'); void gong.squash(0.2); g.fx.ring(gong.x, gong.y, 110, C.lemon); void all() })
  g.tap(drummers, () => { void drummers.squash(0.2); g.note('darbuka', 90, { vol: 0.9 }); g.note('tom', 41, { vol: 0.9 }); g.sfx('miyav', { pitch: 1.3, vol: 0.5 }) })
  // Gülbahar looks at whoever touches her, slowly, and raises one eyebrow.
  let away: (() => void) | null = null
  g.tap(gul, () => { away?.(); gul.draw(usta({ look: [0, 0.3], brow: true })); void gul.squash(-0.05); g.sfx('tap', { pitch: 0.5 }); away = g.after(1.8, () => gul.draw(usta({ look: [0.6, -0.6] }))) })

  // The only way out: a red handle that has to be pulled, and pulled far.
  let from = 0
  const PULL = 150, ctl = g.drag(pull, { home: false, lift: 1.05, quiet: true, keep: true, front: false,
    onGrab: () => { from = layout(g).handle.y; g.sfx('creak', { pitch: 1.2 }) },
    limit: p => {
      const y = Math.max(from, Math.min(from + 420, p.y)), dy = y - from
      if (Math.abs(dy - Math.round(dy / 24) * 24) < 3) g.sfx('kepenk', { pitch: 1.5, vol: 0.25 })
      v0.down = dy / (g.view.y + g.view.h + 40 - 84); hang()
      return { x: layout(g).handle.x, y }
    },
    onEnd: cancelled => {
      const dy = pull.y - from
      pull.stop()
      if (dy >= PULL && !cancelled) { closing = true; ctl.enabled = false; close(); return }
      if (dy > 4) g.sfx('kepenk', { vol: 0.6 })
      void pull.to({ y: from }, { d: 0.5, ease: 'bounce', onUpdate: () => { if (closing) return; v0.down = (pull.y - from) / (g.view.y + g.view.h + 40 - 84); hang() } })
    } })
  ctl.enabled = false
  /** It drops out of the shutter only once there is something to be seen: nobody shuts the shop on an empty square. */
  const letDown = async () => {
    const { x, y } = layout(g).handle
    pull.visible = true; pull.at(x, y - 120)
    g.sfx('kepenk', { pitch: 1.3, vol: 0.5 })
    await pull.to({ y }, { d: 0.55, ease: 'bounce' })
    pull.toFront()
    hung = ctl.enabled = true
  }

  const offPlace = g.onLayout(place)
  g.music('parade')
  g.earn()
  await g.tween(v0, { down: 0 }, { d: 0.5, ease: 'inOut', onUpdate: hang })
  void g.instruct(SAY.tipi.parade)
  const beat = g.every(0.577, () => { drumming++; void drummers.squash(drumming % 2 ? 0.07 : 0.12); g.note('darbuka', drumming % 4 === 3 ? 130 : 90, { vol: 0.35, music: true }) })

  // One every 0.6 s, the back row first, towards us.
  let here = 0
  void (async () => {
    for (const [i, d] of list.entries()) {
      if (closing) return
      const p = spot(i), r = new Real(g, d, { x: g.W / 2 + (p.x - g.W / 2) * 0.35, y: g.pos(238, 274), scale: size(d) * 0.16, parent: box })
      dancers.push(r); busy.add(r)
      const wide = Math.max(r.w, 62 / size(d)), tall = Math.max(sizeOf(d).h + 30, 120 / size(d))
      r.root.setHit([-wide, 20 - tall, 2 * wide, tall])
      const ctl = g.tap(r.root, () => tapped(r))
      ctl.enabled = false
      horn(g, d.id, 2, { dur: 0.16, vol: 0.14 })
      r.edgeOn()
      void r.crab({ x: p.x, y: p.y + 62, scale: size(d) }, { sec: 0.8 }).then(() => { busy.delete(r); if (++here === Math.min(3, list.length)) void letDown(); if (!r.gone) { ctl.enabled = true; r.edgeOn(false); void r.root.to({ x: spot(i).x, y: spot(i).y + 62 }, { d: 0.15 }); r.root.idle(i % 2 ? 'bob' : 'sway', i % 2 ? 1.1 : 0.9, 1.154) } })
      await g.wait(0.6)
    }
  })()

  const untried = () => dancers.find((r, i) => !busy.has(r) && r !== crowned && i >= taps % Math.max(1, dancers.length)) ?? dancers.find(r => !busy.has(r))
  g.nextMove(() => {
    if (closing) return null
    if (taps >= 3 && hung) { const h = layout(g).handle; return { drag: [pull as Sprite, { x: h.x, y: h.y + 260 }] } }
    const r = untried(); if (!r) return null
    const c = r.root; return { tap: { x: c.x, y: c.y - 50 } }
  })
  g.hintAfter = 6.5
  g.onHelp(() => { void g.instruct(taps >= 3 && hung ? SAY.tipi.shutter : SAY.tipi.parade); void g.showHint(); return true })
  let told = false
  const tell = g.every(0.5, () => { if (taps >= 3 && hung && !told && !g.isTalking) { told = true; void g.instruct(SAY.tipi.shutter) } })

  await closed
  tell(); beat()
  g.sfx('kepenk')
  void pull.to({ y: g.view.y + g.view.h + 160 }, { d: 0.5, ease: 'in' })
  await g.tween(v0, { down: 1 }, { d: 0.45, ease: 'in', onUpdate: hang })
  g.sfx('thud')
  offPlace(); off()
  for (const s of [scene, box, gul, drummers, gong, pull, curtain]) s.remove()
  return fav
}
