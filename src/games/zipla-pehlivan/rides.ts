import { setMarkup } from '../../kit'
import { L } from './lines'
import type { Bell, Goal, Gull, Tray } from './goals'
import { KNOCK } from './layout'
import { K } from './palette'
import { bellArt } from './props'
import type { Rider } from './rider'
import type { Shape } from './shapes'
import type { Show } from './show'

/** How high each of them squeals. The bigger the man, the higher. */
const VOICE = { husmen: ['ciyak', 1.3], dursun: ['ciyak', 0.95], minik: ['hooo', 0.55] } as const
export function squeal(show: Show, r: Rider, vol = 1, up = 1): void { const [name, pitch] = VOICE[r.who]; show.g.sfx(name, { pitch: pitch * up, vol }) }

/** A lump passes below somebody. Every ride begins at once; the promise is over when he sits again. */
export function ride(show: Show, r: Rider, shape: Shape): Promise<void> {
  const goal = show.goalOf(r)
  if (goal?.wish === 'tray') return trayRide(show, r, goal as Tray, shape)
  if (goal?.wish === 'gull') void (goal as Gull).dive(shape === 'dip')
  switch (shape) {
    case 'hill': return hill(show, r)
    case 'bump': return bump(show, r, goal)
    case 'spike': return spike(show, r, goal)
    case 'dip': return dip(show, r)
  }
}

/** Rocked like a baby. */
async function hill(show: Show, r: Rider): Promise<void> {
  const { g } = show, p = r.puppet, quick = show.quick, sec = quick ? 0.5 : 1.25
  r.busy = true; p.shiver = 0
  p.take('rock', 'asleep', 0.15)
  if (!quick) { g.sfx('horlama', { pitch: r.who === 'minik' ? 0.7 : 1.1, vol: 0.6 }); for (const [i, n] of [76, 72].entries()) g.note('bell', n, { vol: 0.2, dur: 0.8, delay: 0.1 + i * 0.3 }) }
  const t = { n: 0 }
  await g.tween(t, { n: 1 }, { d: sec, ease: 'linear', onUpdate: () => { p.at.rot = Math.sin(t.n * Math.PI * (quick ? 2 : 4)) * 9 * (1 - t.n * 0.5) } })
  p.at.rot = 0
  if (show.lullaby && !show.goalOf(r)) r.asleep = true
  else if (!quick) { p.take('tidy', 'wide', 0.12); r.keep(0.4); g.sfx('pop', { pitch: 0.7, vol: 0.5 }) }
  r.busy = false
}

/** Down in the bucket: only eyes and moustache look out. */
async function dip(show: Show, r: Rider): Promise<void> {
  const { g } = show, p = r.puppet, b = p.b, quick = show.quick
  r.busy = true; r.asleep = false; p.shiver = 0
  p.take('duck', 'peek', 0.1)
  g.sfx('slideDown', { pitch: 1.3, vol: 0.5 })
  await g.tween(p.at, { y: b.top - b.headR * 1.75 }, { d: 0.13, ease: 'in' })
  g.sfx('drop', { pitch: 0.8 })
  await g.wait(quick ? 0.2 : 0.7)
  p.take('high', 'grin', 0.16)
  if (!quick && !(show.goalOf(r)?.wish === 'gull')) show.talk.chat(L[r.who].peek, 6, 'peek')
  g.sfx('pop', { pitch: 1.3 }); r.kick(260)
  await g.tween(p.at, { y: 0 }, { d: 0.35, ease: 'back' })
  r.keep(quick ? 0 : 0.45); r.busy = false
}

async function leave(show: Show, r: Rider): Promise<void> {
  const { g } = show, p = r.puppet
  r.busy = r.airborne = true; r.asleep = false; p.shiver = 0
  // Squashed for a blink, then off.
  p.stretch.y = 0.74; r.kick(520)
  p.take('fly', 'squeal', 0.14)
  g.sfx('boing', { pitch: 1.1, vol: 0.8 })
  await g.wait(0.06)
  void g.tween(p.stretch, { y: 1.16 }, { d: 0.1 }).then(() => g.tween(p.stretch, { y: 1 }, { d: 0.5, ease: 'inOut' }))
  void g.tween(p, { legs: 1, flap: 1 }, { d: 0.1 })
}
function land(show: Show, r: Rider, hard: boolean): void {
  const { g } = show, p = r.puppet
  p.at.y = p.at.x = p.at.rot = 0; p.legs = 0; p.flap = 0
  r.airborne = r.busy = false
  p.stretch.y = hard ? 0.68 : 0.84
  void g.tween(p.stretch, { y: 1 }, { d: 0.65, ease: 'elastic' })
  r.kick(hard ? -620 : -260)
  g.sfx('thud', { pitch: hard ? 1 : 1.5, vol: hard ? 0.9 : 0.5 }); g.sfx('squeak', { pitch: 0.7, vol: 0.5 })
  const at = r.home
  g.burst(at.x, at.y + 92, { n: 6, shape: 'dot', colors: ['#FFF4E0', '#F6DDB0'], power: 170, size: 14, life: 0.5, angle: -90, spread: 170 })
}

/** How much longer an arm gets for the last finger's breadth, and what is still missing then. */
const STRETCH = 20, SHORT = 14
/** One good toss, 0.9 s: the head knocks a low bell up, and the hand does not quite reach a high one. */
async function bump(show: Show, r: Rider, goal: Goal | null): Promise<void> {
  const { g, l } = show, p = r.puppet, b = p.b, high = goal?.wish === 'high' ? (goal as Bell) : null
  let low = goal?.wish === 'low' ? (goal as Bell) : null
  r.backIn = 0.95
  await leave(show, r)
  squeal(show, r)
  // How high his crown goes. For a high bell: as high as the tip of his finger, stretched as far as it will go, allows.
  const line = high ? high.rim + SHORT + (16 + STRETCH + b.hand * 2.1) * l.size : l.low[r.seat] - KNOCK
  const rise = r.home.y - b.top * l.size - line, t = { n: 0 }
  show.watch(() => r.head, 0.9)
  if (high) g.after(0.2, () => { if (r.airborne) p.take('reach', 'strain', 0.12) })
  const up = () => { p.at.y = -Math.max(high ? 12 : 40, (rise - r.raised) / l.size) * (1 - (1 - t.n) ** 2) }
  const knock = () => { low?.ring(); low = null; p.stretch.y = 0.86; void g.tween(p.stretch, { y: 1 }, { d: 0.3 }) }
  await g.tween(t, { n: 1 }, { d: 0.42, ease: 'linear', onUpdate: () => { up(); if (low && r.crown.y < low.rim - 8) knock() } })
  if (low) knock()
  if (high) {
    // Hangs in the air a moment longer than physics allows, stretching for that last finger's breadth, while his bucket sinks away below him.
    const arm = p.p.ry, s = { n: 0 }
    await g.tween(s, { n: 1 }, { d: 0.26, onUpdate: () => { p.p.ry = arm - STRETCH * s.n; up() } })
    show.talk.say(L[r.who].finger)
  } else if (show.cheeky()) show.talk.chat(L.civik.hoppa)
  const from = p.at.y
  t.n = 0
  await g.tween(t, { n: 1 }, { d: 0.4, ease: 'linear', onUpdate: () => { p.at.y = from * (1 - t.n ** 2) } })
  land(show, r, true)
  if (!show.quick) { p.take(high ? 'sheepish' : 'tidy', high ? 'sorry' : 'solemn', 0.18); r.keep(0.75) }
}

/** Out of sight. Silence. Pıt! And back he sails below a tiny pink umbrella. */
async function spike(show: Show, r: Rider, goal: Goal | null): Promise<void> {
  const { g, l } = show, p = r.puppet
  r.backIn = show.open ? 1.5 : 3.9
  await leave(show, r)
  squeal(show, r, 1, 1.25); g.sfx('whoosh')
  const bell = goal?.wish === 'high' || goal?.wish === 'low' ? (goal as Bell) : null, t = { n: 0 }
  let met = false
  const away = () => (r.home.y - g.view.y + 190) / l.size
  show.watch(() => r.head, 0.7)
  await g.tween(t, { n: 1 }, {
    d: 0.46, ease: 'linear',
    onUpdate: () => {
      p.at.y = -away() * t.n ** 1.25
      if (!met && bell && !bell.gone && r.crown.y < bell.rim - 4) { met = true; if (bell.high) bell.ring(); else steal(show, r, bell) }
    },
  })
  p.root.style.display = 'none'
  if (!show.open) show.hush(0.75)
  await g.wait(show.open ? 0.35 : 0.78)
  p.root.style.display = ''
  p.flap = 0
  if (show.open) {
    const fall = away()
    await g.tween(t, { n: 0 }, { d: 0.42, ease: 'linear', onUpdate: () => { p.at.y = -fall * (1 - (1 - t.n) ** 2) } })
    land(show, r, true)
    return
  }
  g.sfx('pop', { pitch: 1.7 }); g.sfx('sparkle', { vol: 0.5, pitch: 1.3 })
  await sail(show, r, 2.45, away())
  land(show, r, false)
  if (bell?.gone) {
    p.take('sheepish', 'sorry'); r.keep(1.1)
    show.talk.say(L[r.who].bell)
    setHat(r, false)
    const c = r.crown
    await bell.giveBack({ x: c.x, y: c.y - 84 })
    return
  }
  p.take('tidy', 'solemn', 0.2); r.keep(0.9)
  if (show.cheeky()) show.talk.chat(L[r.who].ahem, 14, 'ahem')
}
/** Down from `height` (in the puppet's units) on an umbrella, swaying. */
export async function sail(show: Show, r: Rider, sec: number, height: number): Promise<void> {
  const { g } = show, p = r.puppet, t = { n: 1 }, side = r.seat === 0 ? -1 : 1
  p.take('umbrella', 'solemn', 0.01); p.umbrella(r.who === 'minik' ? 0.8 : 1)
  p.legs = 1
  await g.tween(t, { n: 0 }, {
    d: sec, ease: 'linear',
    onUpdate: () => {
      const s = (1 - t.n) * 2.5 * Math.PI, k = Math.min(1, t.n * 2.2)
      p.at.y = -height * t.n ** 1.15; p.at.x = Math.sin(s) * 26 * k * side; p.at.rot = Math.cos(s) * 9 * k * side
      p.flap = 0.12
    },
  })
  p.umbrella(0)
}
function steal(show: Show, r: Rider, bell: Bell): void {
  setHat(r, true, bell.lit); bell.take()
  show.g.sfx('bell', { pitch: 0.6 }); show.g.sfx('snap')
  show.mess()
}
/** The stolen bell sits on his head like a cap. */
function setHat(r: Rider, on: boolean, lit = false): void {
  setMarkup(r.puppet.hat, on ? `<g transform="translate(4 ${r.who === 'minik' ? -64 : -66}) rotate(9 0 60) scale(${r.who === 'minik' ? 0.82 : 0.98})">${bellArt()}</g>` : '')
  // It has rung already, and it goes on glowing while he wears it.
  if (lit) r.puppet.hat.querySelector('.glass')?.setAttribute('fill', K.bulb)
}

/** Minik carries the tray: hills are good for it, everything higher ends in everybody's mouth. */
async function trayRide(show: Show, r: Rider, tray: Tray, shape: Shape): Promise<void> {
  const { g } = show, p = r.puppet, hidden = r.depth > 4
  r.busy = true; p.shiver = 0
  if (shape === 'hill') {
    if (!hidden) p.take('hang', 'proud')
    await tray.sweeten()
    await show.sweetened(r, tray)
  } else if (shape === 'dip') {
    if (!hidden) { p.take('duck', 'peek', 0.1); await g.tween(p.at, { y: 46 }, { d: 0.14 }) }
    g.sfx('hmm', { pitch: 1.2, vol: 0.7 })
    await g.wait(0.6)
    if (!hidden) await g.tween(p.at, { y: 0 }, { d: 0.3, ease: 'back' })
  } else {
    const height = shape === 'spike' ? 170 : 90
    r.kick(480)
    if (!hidden) { p.take('fly', 'wide', 0.1); squeal(show, r, 0.8); void g.tween(p.at, { y: -height * 0.35 }, { d: 0.26 }).then(() => g.tween(p.at, { y: 0 }, { d: 0.26, ease: 'in' })) }
    g.sfx('boing')
    await tray.spill(height)
  }
  if (!hidden) r.keep(0.2)
  r.busy = false
}
