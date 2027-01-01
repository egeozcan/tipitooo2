import { CLOCK, PARLOUR } from './sound'
import { L } from './lines'
import type { House } from './house'
import type { Level } from './layout'
import type { Guests } from './mixes'
import type { Kind } from './people'
import { celebrate, playTurn, waiting, type Outcome } from './rounds'

/** A: three relatives fall in at once and squash each other on a single cushion. */
export async function visitA(h: House, who: Guests): Promise<void> {
  const { g, room, voice } = h
  const kinds = who.many({ 1: 3, 2: g.rnd.int(3, 4), 3: g.rnd.int(4, 5) }[h.level])
  let burst = false
  // The joke needs one cushion: the first touch of arm, bell or handle only makes the door burst open sooner.
  h.scene = { next: () => null, jammed: () => { burst = true; return true }, bell: () => { burst = true; room.ring() }, handle: () => { burst = true }, glass: () => h.pokeGlass() }
  await g.wait(0.5)
  for (const k of kinds) { room.ring(); room.arrive(k); h.outside.push(k); if (!burst) await g.wait(0.27) }
  for (let t = 0; h.reading || (t < 0.45 && !burst); t += 0.05) await g.wait(0.05)
  h.scene = waiting(h)
  await h.chargeIn()
  voice.line(L.aile.budge)
  h.touched()
  let shown = false
  g.after(1.1, () => { if (!shown && h.way > 0 && h.still > 0.9) { shown = true; h.ask(); g.after(0.5, () => void g.showHint()) } })
  await h.untilItFits()
  await celebrate(h, 'repaired', false)
}

/** B: the child rings and readies the sofa; then it is full, and more of them ring. */
export async function visitB(h: House, who: Guests): Promise<[Outcome, Outcome]> {
  const { g } = h, upTo = h.level === 1 ? 4 : 6, wish = g.rnd.int(3, h.level === 1 ? 4 : 5)
  h.voice.line(L.tipi.ring, { queue: true })
  h.room.glintBell(true)
  const one = await playTurn(h, { coming: [], bell: { next: () => who.next(), upTo, wish }, meet: true })
  await celebrate(h, one)
  if (h.level < 3) await breath(h)
  g.progress(2, 6)
  const coming = h.level === 3 ? await mixUp(h, who) : who.many(h.level === 1 ? 1 : g.rnd.int(1, 2))
  // One cushion stays in reserve for Babaanne, or for one ding too many.
  const two = await playTurn(h, { coming, hello: L.tipi.coming, extra: { next: () => (who.left ? who.next() : null), upTo: h.lay.max - 1 } })
  await celebrate(h, two, false)
  return [one, two]
}
/** C: only listening helps; then come guests who are not worth one cushion each. */
export async function visitC(h: House, who: Guests, turned: boolean): Promise<[Outcome, Outcome]> {
  const { g } = h
  g.save('turnNext', !turned)
  g.music(turned ? PARLOUR : CLOCK)
  let one: Outcome
  if (turned) {
    const empty = g.rnd.int(3, Math.min(5, h.sofa.n - 1)), stay = h.taken - empty
    const go = [...h.seated].reverse()
    while (h.taken > stay && go.length) getUp(h, who, [go.shift()!], false)
    h.begin(L.misafir.leaving)
    await g.wait(0.6)
    h.sendDede('arm', { height: 140 })
    h.reseat()
    h.voice.line(L.tipi.turned, { queue: true })
    h.room.glintBell(true)
    const free = h.sofa.n - h.taken
    one = await playTurn(h, { coming: [], turned: true, meet: true, bell: { next: () => (who.left ? who.next() : null), upTo: Math.min(9, h.sofa.n + 2), wish: h.taken + free } })
  } else {
    one = await playTurn(h, { coming: who.many({ 1: 3, 2: g.rnd.int(3, 4), 3: g.rnd.int(4, 6) }[h.level]), lace: true, meet: true })
  }
  g.music(PARLOUR)
  await celebrate(h, one)
  if (h.level < 3) await breath(h)
  g.progress(4, 6)
  const coming: Kind[] = h.level === 3 ? await mixUp(h, who) : h.level === 2 && twinsNext(h) ? [who.next(), 'ikiz'] : ['yenge']
  const two = await playTurn(h, { coming, hello: L.tipi.coming, meet: true })
  await celebrate(h, two)
  return [one, two]
}
const twinsNext = (h: House): boolean => {
  const t = h.g.load('twins', false)
  h.g.save('twins', !t)
  return t
}

/** Some get up, the others move left; then others ring. */
async function mixUp(h: House, who: Guests): Promise<Kind[]> {
  const m = who.mix(h.seated.map(p => p.kind))
  if (m.leave) {
    getUp(h, who, h.g.rnd.sample(h.seated, m.leave), true)
    await h.g.wait(0.2)
    h.reseat()
    await h.g.wait(0.2)
  }
  return who.cast(m)
}
function getUp(h: House, who: Guests, people: House['seated'], speak: boolean): void {
  if (speak) h.begin(L.misafir.leaving)
  who.back(people.map(p => p.kind))
  h.sendOff(people)
}

/** A breath between two rounds of the same visit, so that the total can be heard. */
async function breath(h: House): Promise<void> {
  for (let t = 0; t < 0.8 && h.voice.talking; t += 0.1) await h.g.wait(0.1)
}

/** The visit is over: Babaanne calls, everybody hops off, and the empty sofa can be pushed shut. */
export async function goodbye(h: House, who: Guests, line: string, level: Level): Promise<void> {
  const { g, sofa } = h
  h.voice.line(line, { queue: true })
  h.room.babaFace('happy', 2)
  await g.wait(0.2)
  who.back(h.seated.map(p => p.kind))
  h.sendOff([...h.seated])
  h.scene = {
    min: () => 1, mute: true, next: () => (sofa.n > 1 ? h.armStep(-1, L.tipi.push) : null),
    // Before the listening round no ding may sound that means nobody.
    bell: h.room.laced ? () => { h.room.bellTik(); h.room.stir() } : undefined,
  }
  h.touched()
  await g.wait(0.7)
  // Left alone for a moment, the sofa shuts itself.
  while (h.reading || (sofa.n > 1 && (sofa.held || h.still < 1.5))) await g.wait(0.05)
  if (sofa.n > 1) wheeze(h)
  await g.wait(level === h.level ? 0.1 : 0.35)
  h.resize(level)
}
/** The accordion sofa claps shut. */
export function wheeze(h: House): void {
  h.g.sfx('koruk')
  h.g.tone({ wave: 'sawtooth', from: 520, to: 150, dur: 0.4, vol: 0.06, lp: 1500, vib: [11, 0.03] })
  h.sofa.shut(1)
  h.g.after(0.18, () => { h.snd.puf(); void h.sofa.arm.squash(0.14) })
  h.placeZones()
}

/** Both rounds at the first try: one level up. Both misfits: one down. */
export function nextLevel(level: Level, [a, b]: [Outcome, Outcome]): Level {
  const by = a === 'first' && b === 'first' ? 1 : a === 'repaired' && b === 'repaired' ? -1 : 0
  return Math.max(1, Math.min(3, level + by)) as Level
}
