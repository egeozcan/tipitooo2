import type { Game } from '../../kit'
import type { Who } from './cast'
import type { DoorKind } from './scenery'

/** Every noise of the building, and the little saz band that plays along with a knock. */

interface Hit { vol?: number; pitch?: number; delay?: number }

/** What a door answers when it is knocked: wood "tok", metal "bonng", glass "tınn", the tiny one "tik". */
export function doorSound(g: Game, kind: DoorKind, { vol = 1, pitch = 1, delay = 0 }: Hit = {}): void {
  switch (kind) {
    case 'wood':
      g.tone({ from: 210 * pitch, to: 92 * pitch, dur: 0.13, vol: 0.34 * vol, delay })
      g.note('wood', 55 + Math.round(12 * Math.log2(pitch)), { vol: 0.75 * vol, delay })
      g.noise({ type: 'lowpass', from: 1300, dur: 0.035, vol: 0.2 * vol, delay })
      break
    case 'metal':
      g.tone({ from: 175 * pitch, dur: 0.8, vol: 0.22 * vol, delay, attack: 0.004 })
      g.tone({ from: 175 * 2.76 * pitch, dur: 0.5, vol: 0.09 * vol, delay })
      g.tone({ from: 175 * 5.4 * pitch, dur: 0.18, vol: 0.05 * vol, delay })
      g.noise({ from: 900, dur: 0.05, vol: 0.2 * vol, delay, q: 2 })
      break
    case 'glass':
      g.note('bell', 86 + Math.round(12 * Math.log2(pitch)), { vol: 0.5 * vol, delay, dur: 0.6 })
      g.tone({ from: 320 * pitch, to: 190 * pitch, dur: 0.07, vol: 0.2 * vol, delay })
      break
    case 'tiny':
      g.note('wood', 74 + Math.round(12 * Math.log2(pitch)), { vol: 0.95 * vol, delay })
      g.tone({ from: 1250 * pitch, to: 700 * pitch, dur: 0.045, vol: 0.2 * vol, delay })
  }
}
/** A bump pops: each a little higher than the last. */
export const bumpSound = (g: Game, i: number): void => { const f = 420 * 2 ** (i / 9); g.tone({ from: f, to: f * 1.9, dur: 0.07, vol: 0.2 }) }
/** Knocked too early: something soft gets squashed. */
export const pifSound = (g: Game): void => { g.noise({ type: 'lowpass', from: 700, to: 200, dur: 0.16, vol: 0.32 }); g.tone({ wave: 'triangle', from: 170, to: 95, dur: 0.14, vol: 0.2 }) }
/** A bump swells during a long wait. */
export const swellSound = (g: Game, sec: number): void => g.tone({ wave: 'sawtooth', from: 95, to: 190, dur: sec, vol: 0.055, attack: sec * 0.6, vib: [17, 0.12], lp: 900 })
/** "Kim o?" without words: a reedy call that slides up at the end. */
export function callSound(g: Game, pitch = 1): void {
  g.tone({ wave: 'sawtooth', from: 294 * pitch, dur: 0.17, vol: 0.1, lp: 1500, vib: [6, 0.012], attack: 0.03 })
  g.tone({ wave: 'sawtooth', from: 349 * pitch, to: 466 * pitch, dur: 0.42, vol: 0.11, lp: 1700, vib: [6, 0.015], attack: 0.04, delay: 0.2 })
}
/** Somebody comes up the stairs. */
export const stepSound = (g: Game, vol: number): void => { g.tone({ from: 135, to: 68, dur: 0.08, vol: 0.26 * vol }); g.noise({ type: 'lowpass', from: 620, dur: 0.045, vol: 0.2 * vol }) }
/** Everybody has a noise of their own. */
export function ownSound(g: Game, who: Who, { vol = 1, delay = 0 }: Hit = {}): void {
  switch (who) {
    case 'kamil': g.noise({ from: 1500, to: 700, dur: 0.1, vol: 0.34 * vol, q: 1.2, delay }); g.tone({ from: 340, to: 170, dur: 0.08, vol: 0.2 * vol, delay }); break
    case 'hacer': g.tone({ from: 150, to: 48, dur: 0.24, vol: 0.5 * vol, delay }); g.tone({ from: 640, dur: 0.12, vol: 0.05 * vol, delay }); break
    case 'ikizler': g.note('clap', 60, { vol: 0.7 * vol, delay }); break
    case 'tahsin': g.tone({ from: 590, dur: 0.42, vol: 0.14 * vol, delay }); g.tone({ from: 1410, dur: 0.25, vol: 0.07 * vol, delay }); g.noise({ from: 2400, dur: 0.03, vol: 0.18 * vol, delay }); break
    case 'belma': g.tone({ from: 560, to: 1250, dur: 0.08, vol: 0.24 * vol, delay }); g.noise({ from: 900, to: 400, dur: 0.09, vol: 0.16 * vol, q: 2, delay }); break
    case 'orhan': g.note('wood', 67, { vol: 0.8 * vol, delay }); g.note('wood', 72, { vol: 0.4 * vol, delay: delay + 0.05 })
  }
}

/** Calls `onStep` on every step of a beat, a breath early, with the exact remaining delay for the sounds. */
export class Groove {
  private off: () => void
  constructor(g: Game, beat: number, onStep: (step: number, delay: number) => void) {
    let next = g.clock.now + 0.03, step = 0
    this.off = g.tick((_, now) => {
      if (next > now + 0.014) return
      onStep(step++, Math.max(0, next - now))
      next += beat
    })
  }
  stop(): void { this.off() }
}

/** Two bars in Hijaz; the saz leans on 3+3+2. */
const TUNE = [62, 62, 63, 66, 66, 67, 66, 63, 62, 62, 63, 66, 63, 62, 60, 62]
const BASS: Record<number, number> = { 0: 38, 3: 45, 6: 43 }
/** One step of the accompaniment. Every guest at the party adds a layer (1–5). */
export function bandStep(g: Game, step: number, layers: number, delay: number, vol = 1): void {
  const i = step % 8, accent = i in BASS, pitch = TUNE[step % 16]
  g.note('pluck', pitch, { vol: (accent ? 0.34 : 0.18) * vol, delay })
  if (accent) {
    g.note('pluck', 50, { vol: 0.2 * vol, delay })
    g.note('bass', BASS[i], { vol: 0.42 * vol, delay })
    g.note('kick', 36, { vol: 0.42 * vol, delay })
  }
  if (layers > 1) g.note('shaker', 60, { vol: (i % 2 ? 0.34 : 0.18) * vol, delay })
  if (layers > 2 && (i === 2 || i === 6)) g.note('clap', 60, { vol: 0.28 * vol, delay })
  if (layers > 3 && accent) g.note('accordion', pitch + 7, { vol: 0.34 * vol, dur: 0.16, delay })
  if (layers > 4) g.note('bell', pitch + 24, { vol: (accent ? 0.16 : 0.07) * vol, dur: 0.25, delay })
}
/** The stairwell hums to itself. */
export const HUM = { track: 'stairwell', bpm: 58, root: 50, scale: [0, 1, 4, 5, 7, 8, 10], chords: [0, 0, 3, 0], bass: 'x.......', arp: '....x...', lead: 0.05, insts: { bass: 'choir', arp: 'kalimba', lead: 'kalimba' }, vol: 0.7 } as const
