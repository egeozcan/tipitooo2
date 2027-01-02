import type { Game } from '../../kit'
import type { LumpId } from './lumps'

/** Shift, lift and tilt (degrees) of everything that lies above a lump. */
export interface Move { x: number; y: number; r: number }

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const soft = (t: number) => { const u = clamp(t, 0, 1); return u * u * (3 - 2 * u) }
/** A shove that starts suddenly and ebbs away within a beat and a half. */
const jerk = (t: number) => (t < 0 ? 0 : t < 0.12 ? t / 0.12 : Math.exp(-(t - 0.12) * 3.2) * Math.cos((t - 0.12) * 2.4))

/** How a lump shoves whatever is above it, `t` beats into a bar of four. Loops without a jump. */
export function moveOf(id: LumpId, t: number): Move {
  const m = { x: 0, y: 0, r: 0 }
  switch (id) {
    case 'trombone': m.y = 40 * Math.sin(Math.PI * clamp(t / 1.1, 0, 1)); break
    case 'teapot': m.y = 40 * soft(t / 0.8) * (1 - soft((t - 3) / 0.7)) + (t > 0.8 && t < 3 ? Math.sin((t - 0.8) * 5.7) * 3 : 0); break
    case 'pin': m.x = 30 * Math.sin((Math.PI / 2) * t); break
    case 'couple': m.x = 25 * (jerk(t - 2) - jerk(t)); break
    case 'duck': m.r = 5 * Math.sin(Math.PI * t); break
    case 'cheese': {
      const step = Math.floor(t), lean = 1.5 * (step + soft((t - step) * 3))
      m.r = t < 3.55 ? lean : 6 * (1 - soft((t - 3.55) / 0.25)) - 1.6 * Math.sin(Math.PI * clamp((t - 3.75) / 0.25, 0, 1))
    }
  }
  return m
}

interface Voice { sfx: string; pitch: number; play: (g: Game, vol: number, delay: number) => void }
/** Every lump has a sound of its own and one note; together they make a chord of C. */
const VOICES: Record<LumpId, Voice> = {
  trombone: { sfx: 'voop', pitch: 1, play: (g, vol, delay) => g.note('brass', 'C3', { vol: vol * 0.55, dur: 0.24, delay }) },
  teapot: { sfx: 'fiit', pitch: 1, play: (g, vol, delay) => g.note('flute', 'G5', { vol: vol * 0.5, dur: 0.24, delay }) },
  pin: { sfx: 'takir', pitch: 1, play: (g, vol, delay) => g.note('marimba', 'D4', { vol: vol * 0.9, delay }) },
  couple: { sfx: 'click', pitch: 1, play: (g, vol, delay) => { g.note('clap', 60, { vol, delay }); g.note('clap', 60, { vol, delay: delay + 0.12 }); g.note('pluck', 'C5', { vol: vol * 0.8, delay }) } },
  duck: { sfx: 'viyk', pitch: 1, play: (g, vol, delay) => g.note('kalimba', 'A4', { vol: vol * 0.9, delay }) },
  cheese: { sfx: 'thud', pitch: 1.3, play: (g, vol, delay) => g.note('bass', 'E3', { vol, delay }) },
}
/** A lump sounds: its note, and with `full` also its noise. */
export function sing(g: Game, id: LumpId, o: { full?: boolean; vol?: number; delay?: number } = {}): void {
  const v = VOICES[id], vol = o.vol ?? 0.5
  v.play(g, vol, o.delay ?? 0)
  if (o.full) g.sfx(v.sfx, { pitch: v.pitch, vol: Math.min(1, vol * 1.3) })
}
/** On which beats of the bar a lump softly plays along while it shoves. */
export const HITS: Record<LumpId, readonly number[]> = { trombone: [0], teapot: [0], pin: [1, 3], couple: [0, 2], duck: [0, 1, 2, 3], cheese: [0, 1, 2, 3] }
