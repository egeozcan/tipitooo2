import { type Game } from '../../kit'
import { L as SAY } from './lines'
import { usta, type UstaLook } from './people'
import { ID, put } from './palette'
import { grip, post } from './props'
import { shutterArt } from './scenery'
import { type Double, doubleArt, sizeOf } from './vehicles'

/** The shop is shut. Gülbahar wonders about all those Rüstems, and the mirror has one more trick. */
export async function finale(g: Game, kept: Double): Promise<void> {
  g.music('night')
  g.background(g => {
    const v = g.view, x = Math.min(v.x, -700), w = Math.max(v.x + v.w, 1700) - x, y = Math.min(v.y, -700), fl = g.pos(610, 800)
    return `<g transform="translate(${x} ${y})">${shutterArt(w, fl - y, '#3C8F8C')}</g><rect x="${x}" y="${fl}" width="${w}" height="1200" fill="#B9AFC0"/><rect x="${x}" y="${fl}" width="${w}" height="14" fill="#8F85A0"/><ellipse cx="${g.W / 2}" cy="${fl + 70}" rx="${g.W * 0.62}" ry="86" fill="#FFF1C9" opacity=".4"/>` +
      put(g.pos(905, 600), fl + g.pos(60, 178), doubleArt(kept, [{ mood: 'sleepy' }, { mood: 'sleepy' }]), { s: Math.min(150 / sizeOf(kept).w, 72 / sizeOf(kept).h) })
  })
  // At the meeting point there are about 90 of her units between her and the middle: the two of them stand apart, and come nose to nose.
  const size = () => g.pos(1.72, 1.9), her = () => ({ x: g.W * g.pos(0.35, 0.255), y: g.pos(670, 890) }), START = 0.75, MEET = 0.5
  const root = g.add('', { inert: true }), band = g.add(''), pole = g.add('', { inert: true }), handle = g.add(grip(), { hitRect: [-64, -58, 128, 116] })
  let m = START, ready = false, done = false, meet: () => void = () => {}
  const met = new Promise<void>(r => { meet = r })
  const draw = (look: UstaLook = {}) => root.draw(`<clipPath id="${ID}-glass"><rect class="glass" y="-420" height="470"/></clipPath><g id="${ID}-her"><g transform="scale(-1 1)">${usta(look)}</g></g>
    <g clip-path="url(#${ID}-glass)"><rect class="glass" y="-420" height="470" fill="#C9F0FF" opacity=".55"/><use class="twin" href="#${ID}-her"/><path class="shine" d="M0 -430L60 -430L-60 60L-120 60ZM84 -430L104 -430L-16 60L-36 60Z" fill="#fff" opacity=".28"/></g>`)
  const follow = () => {
    const s = size(), h = her(), x = m * g.W, fold = (x - h.x) / s
    root.at(h.x, h.y); root.scale = s
    root.el.querySelectorAll('.glass').forEach(r => { r.setAttribute('x', fold.toFixed(1)); r.setAttribute('width', String(g.W)) })
    root.$('.twin')?.setAttribute('transform', `translate(${(fold * 2).toFixed(1)} 0) scale(-1 1)`)
    root.$('.shine')?.setAttribute('transform', `translate(${(fold * 1.3 + 130).toFixed(1)} 0)`)
    pole.at(x, her().y - 400 * s); handle.at(x, g.pos(625, 905))
  }
  draw()
  g.onLayout(() => {
    if (done) return
    pole.draw(post(400 * size() - 20, `${ID}-pole`)); band.setHit([g.view.x, 130, g.view.w, g.view.h]); follow()
  })
  const roll = async () => {
    const o = { m }
    for (let i = 0; i < 4; i++) g.after(i * 0.2, () => g.sfx('creak', { pitch: 1.1 + i * 0.1 }))
    await g.tween(o, { m: Math.max(MEET, m - 0.13) }, { d: 0.8, ease: 'inOut', onUpdate: () => push(o.m) })
  }
  let squeak = 0
  const push = (to: number) => {
    if (done) return
    squeak += Math.abs(to - m)
    if (squeak > 0.04) { squeak = 0; g.sfx('squeak', { pitch: 0.5, vol: 0.35 }) }
    m = Math.min(0.9, Math.max(MEET, to)); follow()
    if (m <= MEET + 0.012 && !done) { done = true; meet() }
  }
  let from = 0, rolling = false
  const slide = (x0: () => number) => ({ home: false as const, lift: 1, keep: true, quiet: true, front: false, onGrab: () => { from = m; g.sfx('grab') }, limit: (p: { x: number; y: number }) => { push(from + (p.x - x0()) / g.W); return { x: x0() ? handle.x : 0, y: x0() ? handle.y : 0 } } })
  const tap = () => { if (!rolling && !done) { rolling = true; void roll().then(() => { rolling = false }) } }
  let hx = 0
  const grab = slide(() => hx)
  const a = g.drag(handle, { ...grab, onGrab: () => { hx = handle.x; grab.onGrab() } }), b = g.drag(band, slide(() => 0))
  const c = g.tap(handle, tap), d = g.tap(band, tap)
  ready = true
  g.nextMove(() => (ready && !done ? { drag: [handle, { x: g.W * (MEET - 0.03), y: handle.y }] } : null))
  g.hintAfter = 5
  g.onHelp(() => { void g.instruct(SAY.tipi.push); void g.showHint(); return true })
  void g.instruct(SAY.tipi.push, { silent: true })
  void g.say(SAY.gulbahar.howMany)
  await met
  for (const x of [a, b, c, d]) x.off()

  // ÇANG, POF! There are two of them now. Nobody says a word.
  g.music(null)
  const s = size(), h = her()
  g.sfx('can'); g.sfx('pop', { pitch: 0.5 })
  void pole.to({ y: -1400, rot: 20 }, { d: 0.4, ease: 'in' }); void handle.to({ y: -700 }, { d: 0.4, ease: 'in' })
  root.remove()
  const one = g.add(usta(), { inert: true }), two = g.add(usta(), { inert: true })
  // Half the distance between them, in Gülbahar units.
  const v = { off: (g.W / 2 - h.x) / s }
  const stand = () => { const p = her(), k = size(); one.at(g.W / 2 - v.off * k, p.y); two.at(g.W / 2 + v.off * k, p.y); one.sx = -k; one.sy = two.scale = k }
  g.onLayout(stand)
  g.fx.ring(g.W / 2, h.y - 200 * s, 300, '#fffdf7', 0.5); g.burst(g.W / 2, h.y - 200 * s, { n: 30, shape: ['star', 'paper'], power: 620 })
  void one.hop(30); void two.hop(30)
  await g.wait(0.75)
  one.draw(usta({ look: [-1, 0] })); two.draw(usta({ look: [-1, 0] }))
  // Nose to nose.
  void one.to({ rot: 4 }, { d: 0.5, ease: 'inOut' }); void two.to({ rot: -4 }, { d: 0.5, ease: 'inOut' })
  await g.tween(v, { off: 80 }, { d: 0.5, ease: 'inOut', onUpdate: stand })
  await g.wait(0.55)
  for (const her of [one, two]) {
    her.draw(usta({ look: [-1, 0], blink: true })); g.sfx('click', { pitch: her === one ? 0.8 : 1 }); g.note('wood', her === one ? 72 : 76, { vol: 0.9 })
    await g.wait(0.16)
    her.draw(usta({ look: [-1, 0] }))
    await g.wait(0.34)
  }
  one.draw(usta({ look: [-1, 0], grin: true })); void one.squash(0.05)
  void g.say(SAY.gulbahar.okay); await g.wait(0.95)
  two.draw(usta({ look: [-1, 0], grin: true })); void two.squash(0.05)
  void g.say(SAY.gulbahar.goes); await g.wait(1)
  g.sfx('sparkle')
}
