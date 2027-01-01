import type { Kind } from './people'
import { cushionsFor, type House, type Step } from './house'
import { L } from './lines'

/** `lone`: one guest on one cushion, which was no work and counts for nothing. */
export type Outcome = 'first' | 'repaired' | 'lone'

export interface Turn {
  /** Who rings of their own accord, in this order. */
  coming: Kind[]
  /** The child rings: who would come, how many cushions they may need at most, and how many a hint suggests. */
  bell?: { next: () => Kind | null; upTo: number; wish: number }
  /** They ring by themselves, but the child may ring for more. */
  extra?: { next: () => Kind | null; upTo: number }
  /** Lace hangs over the glass: the dings can only be heard and light flowers. */
  lace?: boolean
  /** Dede sleeps across the arm, so the child has to ring until the sofa is full. */
  turned?: boolean
  /** Said with the first ding. */
  hello?: string
  /** Enişte and Komşu may introduce themselves. Not when Babaanne calls everybody away right after this round. */
  meet?: boolean
}

/** Büyük Yenge rings once per puff of her skirt. */
const dingsOf = (kinds: Kind[]): { kind: Kind; again: boolean }[] =>
  kinds.flatMap(kind => (kind === 'yenge' ? [false, true] : [false]).map(again => ({ kind, again })))

/** One round: rings, the child readies the sofa and opens the door, everybody gets a cushion. */
export async function playTurn(h: House, t: Turn): Promise<Outcome> {
  const { g, room, sofa, voice } = h, slowChild = h.level === 1
  let ringing = t.coming.length > 0, heard = 0, wantsIn = false, done = false
  let lastDing = g.clock.now, handover = !t.bell, invited = false, nosed = !!t.bell
  let jammed = !!t.turned, beckoned = 0

  // --- dings that come by themselves
  const dings = dingsOf(t.coming)
  /** Dings that are counted by ear wait until nobody speaks any more, unless the child is already at the door. */
  const silence = async () => {
    if (!t.lace || !voice.talking) return
    for (let s = 0; voice.talking && s < 2.5 && !wantsIn; s += 0.05) await g.wait(0.05)
    if (!wantsIn) await g.wait(0.3)
  }
  const play = async (again: boolean) => {
    await silence()
    h.snd.hushed = true
    for (const [i, d] of dings.entries()) {
      while (h.reading) await g.wait(0.1)
      if (done) { h.snd.hushed = false; return }
      room.ring()
      if (t.lace) { if (again) { room.light(i, false); await g.wait(0.02) } room.bump(i) }
      else if (!again && !d.again) room.arrive(d.kind)
      const at = room.kinds.indexOf(d.kind)
      if (d.kind === 'yenge' && !t.lace) { room.puff(at, d.again); h.snd.puf() } else if (again && !t.lace) room.press(at)
      if (!again) {
        if (!d.again) h.outside.push(d.kind)
        heard++
        if (heard === 1 && t.hello) h.begin(t.hello)
        if (d.again) voice.line(L.tipi.yenge, { queue: true })
        lastDing = g.clock.now
      }
      await g.wait(wantsIn || i === dings.length - 1 ? 0.16 : t.lace ? 0.8 : 0.5)
    }
    h.snd.hushed = false
  }
  /** Dings are being heard again; they have been; Tipi has just invited to touch the lace. */
  let replaying = false, replayed = false, invitedToLace = false, listenHint = false
  let litUntil = Infinity
  const replay = async () => {
    if (replaying || ringing || done || h.airborne) return
    replaying = true; replayed = true; invitedToLace = false
    if (t.lace) { room.lightsOut(); room.stir() }
    await play(true)
    if (t.lace) litUntil = g.clock.now + (slowChild ? 999 : 3)
    replaying = false
  }
  /** Tipi shows how to touch the lace; when he has finished, the dings answer, unless the child has been faster. */
  const demonstrate = async () => {
    invitedToLace = true
    do await g.wait(0.1); while (voice.talking)
    if (invitedToLace) void replay()
  }
  // The time to think, and the wait for the hand, start with the last ding.
  if (ringing) void play(false).then(() => { ringing = false; h.touched(); if (t.lace) litUntil = g.clock.now + (slowChild ? 999 : 1) })

  // --- the child rings
  const ringOne = () => {
    if (h.doorOpen || h.airborne) { h.pokeBell(); return }
    const callers = t.bell ?? t.extra
    // One ding, one cushion: this bell brings nobody, so a touch only repeats what has rung, and while it rings it just clicks.
    if (!callers) { if (ringing || replaying || done) { room.bellTik(); room.stir() } else void replay(); return }
    const kind = h.needed < callers.upTo ? callers.next() : null
    if (!kind) { room.bellTik(); full = true; return }
    room.ring(); room.glintBell(false)
    h.outside.push(kind); room.arrive(kind)
    lastDing = g.clock.now; heard++
    if (slowChild) voice.count(h.needed, { each: true })
    if (kind === 'yenge') room.puff(h.outside.length - 1, true)
  }
  let full = false
  /** From the bell to the arm: noses on the glass, hands that point down at the sofa. */
  const giveOver = () => {
    if (handover || done) return
    handover = true
    room.glintBell(false)
    room.pressAll(true)
    // The jog always means "this way", so it is left out when there are cushions enough.
    if (sofa.n < h.needed && !t.turned) { g.after(0.5, () => sofa.jog(1)); voice.line(L.tipi.handover) }
    g.after(1.2, () => { if (!done) room.glint(true) })
  }

  /** The best thing to do now, and the words for it. */
  const next = (): Step | null => {
    if (done || h.airborne || replaying) return null
    const need = h.needed
    if (t.bell && !handover && need < t.bell.wish) return h.tapOn('bell', t.turned ? L.tipi.turned : L.tipi.ring)
    if (ringing && need === h.taken) return null
    if (!jammed && sofa.n !== need && (!ringing || sofa.n < need)) {
      // Nobody can know how many cushions are missing when the flowers are out: first the dings, then the arm.
      if (t.lace && !ringing && (invitedToLace || (!replayed && g.clock.now > litUntil))) return h.tapOn('glass', L.tipi.listen)
      return sofa.n < need ? h.armStep(1, L.tipi.handover) : h.armStep(-1, L.tipi.push)
    }
    return ringing ? null : h.tapOn('handle', L.tipi.ready)
  }
  let ringAgain = !!t.bell && !t.turned
  await new Promise<void>(resolve => {
    h.scene = {
      jammed: () => jammed,
      // While there are dings to be heard, nobody says how long the sofa is.
      get mute() { return !!t.lace && (ringing || replaying) },
      bell: ringOne,
      glass: () => { if (!t.lace) h.pokeGlass(); else if (ringing || replaying) { h.snd.pit(); room.stir() } else void replay() },
      handle: () => {
        if (done || h.airborne) return
        if (ringing || h.outside.length) { wantsIn = true; return }
        void h.emptyDoormat().then(() => { if (t.bell) room.glintBell(true) })
      },
      rested: () => {
        if (!done && !ringing && h.outside.length) room.glint(true)
      },
      clicked: () => { invitedToLace = false },
      hintAfter: () => (slowChild ? 6.5 : 12),
      next,
      // Whoever has pulled the arm at once has never heard whose turn it is.
      hinted: () => { if (ringAgain && next()?.say === L.tipi.ring) { ringAgain = false; voice.line(L.tipi.ring) } },
      // Noses press on the glass one by one, and each lights a cushion that is still to be filled.
      tipi: () => {
        if (t.lace) {
          // As long as the flowers of a replay are lit, the arm comes next.
          if (!ringing && !replaying && sofa.n !== h.needed && (!replayed || g.clock.now > litUntil)) void demonstrate()
          return
        }
        let c = h.taken
        h.outside.forEach((k, i) => {
          g.after(i * 0.35, () => { if (!done) room.press(i) })
          for (let s = cushionsFor([k]); s > 0; s--) sofa.mark(c++, i)
        })
      },
    }
    const stop = g.tick(dt => {
      // While the child looks at the album, the time to think stands still.
      if (h.reading) { lastDing += dt; litUntil += dt; beckoned += dt; return }
      const now = g.clock.now, quiet = now - lastDing
      if (t.lace && !replaying && now > litUntil) room.lightsOut()
      if (t.bell && !handover) {
        // Numbers that are still waiting to be counted aloud come first.
        if (voice.counting) { /* later */ } else if (full) giveOver()
        else if (t.turned) { /* only a full sofa ends the ringing */ } else if (h.outside.length >= 2 && quiet > 1.5 && h.still > 1.4) giveOver()
        // A single guest looks lonely: he waves, and the bell invites again.
        else if (h.outside.length === 1 && quiet > 2.5 && now - beckoned > 4) { beckoned = now; room.press(0); room.glintBell(true) }
      }
      if (!ringing && heard && !t.bell) {
        if (!nosed && quiet > 1.5 && slowChild && !t.lace) { nosed = true; room.pressAll(true) }
        // Little children get more time to look before the door invites them.
        if (quiet > (slowChild && sofa.rest ? 3.5 : 1.5)) room.glint(true)
      }
      if (t.turned && h.outside.length && quiet > 1.5) room.glint(true)
      // Only when it is true: guests are waiting, nobody rings any more, and there is a cushion for everybody.
      if (t.bell && !invited && quiet > 2.8 && h.still > 1.2 && sofa.rest && !voice.talking && next()?.say === L.tipi.ready) { invited = true; room.glint(true); voice.line(L.tipi.ready) }
      if (t.lace && !ringing && !replaying && !listenHint && h.still > 5 && quiet > 5 && sofa.n !== h.needed) { listenHint = invitedToLace = true; h.suggest(); room.babaFace('happy', 1) }
      if (wantsIn && !ringing && !done && h.outside.length) { done = true; stop(); resolve() }
    })
  })

  // --- the door opens
  const exact = sofa.n === h.needed, lone = h.needed === 1
  room.glint(false); room.glintBell(false)
  h.scene = { ...waiting(h), jammed: () => jammed }
  await h.chargeIn(exact && t.meet)
  if (jammed) {
    jammed = false
    if (!exact) { h.sendDede('pouf', { height: 60 }); await g.wait(0.3) }
  }
  if (!exact) {
    if (h.way > 0) voice.line(L.aile.budge)
    await h.untilItFits()
  }
  return exact ? (lone ? 'lone' : 'first') : 'repaired'
}

/** The scene while people are in the air or a misfit is being put right. */
export const waiting = (h: House): House['scene'] => ({
  next: () => (h.airborne || !h.way || !h.doorOpen ? null : h.armStep(h.way, h.explain())),
  hintAfter: () => 4,
  handle: () => { if (h.way) h.ask() },
  bell: () => h.pokeBell(),
  tipi: () => h.ask(),
})

/**
 * CUK! Everybody has a cushion: the door shuts, a first-try fit bounces, tea is poured and sipped.
 * `line` is left out when Babaanne speaks right after it.
 */
export async function celebrate(h: House, how: Outcome, line = true): Promise<void> {
  const { g, voice } = h
  // The sofa stays as it is while everybody is happy: it shows the number that has just been found.
  h.scene = { next: () => null, max: () => h.sofa.n, mute: true }
  h.snd.cuk()
  h.faces()
  h.seated.forEach((p, i) => { void p.sp.squash(0.16); h.sofa.bounceCushion(i % h.sofa.n) })
  if (h.dede.where !== 'pouf') h.sendDede('pouf')
  g.after(0.25, () => h.shutDoor())
  // Whoever landed on a cushion of his own has introduced himself by now; after a misfit he does it here.
  if (line && !h.introduced && !(how === 'repaired' && h.introduction())) voice.line(how === 'repaired' ? L.tipi.repaired : L.tipi.fit)
  if (how === 'first') await h.bounce()
  await h.tea()
}
