import type { Kind } from './people'
import { cushionsFor, type House } from './house'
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
}

/** Büyük Yenge rings once per puff of her skirt. */
const dingsOf = (kinds: Kind[]): { kind: Kind; again: boolean }[] =>
  kinds.flatMap(kind => (kind === 'yenge' ? [false, true] : [false]).map(again => ({ kind, again })))

/** One round: rings, the child readies the sofa and opens the door, everybody gets a cushion. */
export async function playTurn(h: House, t: Turn): Promise<Outcome> {
  const { g, room, sofa, voice } = h, slowChild = h.level === 1
  let ringing = t.coming.length > 0, heard = 0, wantsIn = false, done = false
  let lastDing = g.clock.now, handover = !t.bell, invited = false, nosed = !!t.bell
  let jammed = !!t.turned, beckoned = 0, listenHint = false

  // --- dings that come by themselves
  const dings = dingsOf(t.coming)
  const play = async (again: boolean) => {
    h.snd.hushed = true
    for (const [i, d] of dings.entries()) {
      while (h.reading) await g.wait(0.1)
      if (done) return
      room.ring()
      if (t.lace) { if (again) { room.light(i, false); await g.wait(0.02) } room.bump(i) }
      else if (!again && !d.again) room.arrive(d.kind)
      const at = room.kinds.indexOf(d.kind)
      if (d.kind === 'yenge' && !t.lace) { room.puff(at, d.again); h.snd.puf() } else if (again && !t.lace) room.press(at)
      if (!again) {
        if (!d.again) h.outside.push(d.kind)
        heard++
        if (heard === 1 && t.hello) voice.line(t.hello)
        if (d.again) voice.line(L.tipi.yenge, { queue: true })
        lastDing = g.clock.now
      }
      await g.wait(wantsIn || i === dings.length - 1 ? 0.16 : t.lace ? 0.8 : 0.5)
    }
    h.snd.hushed = false
  }
  let replaying = false
  const replay = async () => {
    if (replaying || ringing || done || h.airborne) return
    replaying = true
    if (t.lace) room.lightsOut()
    await play(true)
    if (t.lace) { const at = g.clock.now; litUntil = at + (slowChild ? 999 : 3) }
    replaying = false
  }
  let litUntil = Infinity
  if (ringing) void play(false).then(() => { ringing = false; if (t.lace) litUntil = g.clock.now + (slowChild ? 999 : 1) })

  // --- the child rings
  const ringOne = () => {
    if (h.doorOpen || h.airborne) { h.pokeBell(); return }
    const callers = t.bell ?? t.extra
    if (!callers) { room.ring(); void replay(); return }
    const kind = h.needed < callers.upTo ? callers.next() : null
    if (!kind) { room.bellTik(); giveOver(); return }
    room.ring(); room.glintBell(false)
    h.outside.push(kind); room.arrive(kind)
    lastDing = g.clock.now; heard++
    if (slowChild) voice.count(h.needed)
    if (kind === 'yenge') room.puff(h.outside.length - 1, true)
  }
  /** From the bell to the arm: noses on the glass, hands that point down at the sofa. */
  const giveOver = () => {
    if (handover || done) return
    handover = true
    room.glintBell(false)
    room.pressAll(true)
    // The jog always means "this way", so it is left out when there are cushions enough.
    if (sofa.n < h.needed && !t.turned) { g.after(0.5, () => sofa.jog(1)); voice.task(L.tipi.handover) }
    g.after(1.2, () => { if (!done) room.glint(true) })
  }

  if (!t.bell) voice.task(t.lace ? L.tipi.listen : L.tipi.handover, { silent: true })
  await new Promise<void>(resolve => {
    h.scene = {
      jammed: () => jammed,
      bell: ringOne,
      glass: () => { if (t.lace) void replay(); else h.pokeGlass() },
      handle: () => {
        if (done || h.airborne) return
        if (ringing || h.outside.length) { wantsIn = true; return }
        void h.emptyDoormat().then(() => { if (t.bell) room.glintBell(true) })
      },
      rested: () => {
        if (!done && !ringing && h.outside.length) {
          room.glint(true)
          if (t.bell && !invited) { invited = true; g.after(1.2, () => { if (!done && sofa.rest && !voice.talking) voice.task(L.tipi.ready) }) }
        }
      },
      hintAfter: () => (slowChild ? 6.5 : 12),
      move: () => {
        if (done || h.airborne || h.reading) return null
        const need = h.needed
        if (t.bell && !handover && need < t.bell.wish) return h.tapOn('bell')
        if (ringing && need === h.taken) return null
        if (!jammed && sofa.n !== need && (!ringing || sofa.n < need)) return h.armMove(sofa.n < need ? 1 : -1)
        return ringing ? null : h.tapOn('handle')
      },
      // Noses press on the glass one by one, and each lights a cushion that is still to be filled.
      tipi: () => {
        if (t.lace) { void replay(); return }
        let c = h.taken
        h.outside.forEach((k, i) => {
          g.after(i * 0.35, () => { if (!done) room.press(i) })
          for (let s = cushionsFor([k]); s > 0; s--) sofa.mark(c++, i)
        })
      },
    }
    const stop = g.tick(() => {
      const now = g.clock.now, quiet = now - lastDing
      if (t.lace && now > litUntil) { litUntil = Infinity; room.lightsOut() }
      if (t.bell && !t.turned && !handover) {
        if (h.outside.length >= 2 && quiet > 1.5 && h.still > 1.4) giveOver()
        // A single guest looks lonely: he waves, and the bell invites again.
        else if (h.outside.length === 1 && quiet > 2.5 && now - beckoned > 4) { beckoned = now; room.press(0); room.glintBell(true) }
      }
      if (!ringing && heard && !t.bell) {
        if (!nosed && quiet > 1.5 && slowChild && !t.lace) { nosed = true; room.pressAll(true) }
        // Little children get more time to look before the door invites them.
        if (quiet > (slowChild && sofa.rest ? 3.5 : 1.5)) room.glint(true)
      }
      if (t.turned && h.outside.length && quiet > 1.5) room.glint(true)
      if (t.lace && !ringing && !listenHint && h.still > 5 && quiet > 5) { listenHint = true; voice.task(L.tipi.listen); room.babaFace('happy', 1) }
      if (wantsIn && !ringing && !done && h.outside.length) { done = true; stop(); resolve() }
    })
  })

  // --- the door opens
  const exact = sofa.n === h.needed, lone = h.needed === 1
  room.glint(false); room.glintBell(false)
  h.scene = { ...waiting(h), jammed: () => jammed }
  await h.chargeIn()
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
  move: () => (h.airborne || !h.way || !h.doorOpen ? null : h.armMove(h.way)),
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
  h.scene = { move: () => null }
  h.snd.cuk()
  h.faces()
  h.seated.forEach((p, i) => { void p.sp.squash(0.16); h.sofa.bounceCushion(i % h.sofa.n) })
  if (h.dede.where !== 'pouf') h.sendDede('pouf')
  g.after(0.25, () => h.shutDoor())
  const intro = line ? h.introduction() : null
  if (intro) voice.line(intro)
  else if (line && how === 'first') voice.line(L.tipi.fit)
  else if (line) voice.line(L.tipi.repaired)
  if (how === 'first') await h.bounce()
  await h.tea()
}
