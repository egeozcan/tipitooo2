import type { Game } from '../../kit'
import type { Nut } from './nut'
import { LOOKS, type Kind } from './nut-art'

/** One step of the laughing chord, in seconds. Everything that laughs or snores together meets on this grid. */
export const STEP = 0.18

interface Voice { sfx: string; pitch: number; vol: number; note: string; clap: string }
const VOICES: Record<Exclude<Kind, 'fistik'>, Voice> = {
  ceviz: { sfx: 'ceviz', pitch: 1, vol: 0.9, note: 'C3', clap: 'x..xx..' },
  // He laughs without a sound; only his note and his scarf give him away.
  findik: { sfx: '', pitch: 1, vol: 0, note: 'G3', clap: '.x.x.x.' },
  kestane: { sfx: 'kikir', pitch: 0.85, vol: 0.7, note: 'A4', clap: 'x.x..x.' },
  badem: { sfx: 'horla', pitch: 1.15, vol: 0.6, note: 'C4', clap: 'x......' },
  leblebi: { sfx: 'kikir', pitch: 1.35, vol: 0.8, note: 'C6', clap: 'xxx.xx.' },
  dede: { sfx: 'dev', pitch: 1, vol: 1, note: 'C2', clap: 'x.x.x.x' },
}
export const voiceOf = (n: Nut): Voice => {
  if (n.kind !== 'fistik') return VOICES[n.kind]
  const l = LOOKS[n.look]
  return { sfx: l.laugh, pitch: l.pitch, vol: 0.8, note: l.note, clap: l.clap }
}

/** ÇIT! A dry little crack, then the nut's own note. */
export function crack(g: Game, n: Nut, vol = 1): void {
  const deep = n.kind === 'ceviz' ? 0.5 : 1
  g.noise({ type: 'highpass', from: 2600 * deep, dur: 0.035, vol: 0.34 * vol })
  g.tone({ wave: 'square', from: 2300 * deep, to: 500 * deep, dur: 0.045, vol: 0.16 * vol })
  g.sfx('crunch', { pitch: 1.3 * deep, vol: 0.5 * vol })
  g.note('marimba', voiceOf(n).note, { vol: 0.5 * vol, delay: 0.03 })
}
/** Pfff: air that escapes from one corner of the mouth. */
export function pfff(g: Game, vol = 1, deep = 1): void {
  g.noise({ from: 1500 * deep, to: 600 * deep, q: 1.1, dur: 0.26, vol: 0.26 * vol })
  g.tone({ wave: 'sawtooth', from: 150 * deep, to: 110 * deep, dur: 0.24, vol: 0.1 * vol, vib: [34, 0.3], lp: 700 })
}
/** The shell claps and the note sounds in the nut's own rhythm. */
export function claps(g: Game, n: Nut, steps: number, vol = 1): void {
  const v = voiceOf(n)
  for (let i = 0; i < steps; i++) {
    if (v.clap[i % v.clap.length] !== 'x') continue
    g.note('marimba', v.note, { vol: 0.24 * vol, delay: i * STEP })
    if (n.kind === 'fistik' || n.kind === 'ceviz') g.note('wood', n.kind === 'ceviz' ? 'C4' : v.note, { vol: 0.2 * vol, delay: i * STEP + 0.05 })
  }
}
export function laughOut(g: Game, n: Nut, vol = 1): void {
  const v = voiceOf(n)
  if (v.sfx) g.sfx(v.sfx, { pitch: v.pitch, vol: v.vol * vol })
  claps(g, n, 7, vol)
}
/** A shell that shuts again with a little breath. */
export function shutDown(g: Game, n: Nut): void {
  g.noise({ from: 900, to: 400, dur: 0.22, vol: 0.1, attack: 0.05 })
  g.note('wood', n.kind === 'ceviz' ? 'C4' : 'G4', { vol: 0.35, delay: 0.16 })
}
export function yawn(g: Game, pitch = 1): void { g.sfx('esne', { pitch, vol: 0.7 }) }
/** Tak: a nut drops into its hollow. */
export function tak(g: Game, n: Nut, vol = 1): void {
  const p = n.kind === 'ceviz' ? 0.6 : n.kind === 'leblebi' ? 1.35 : 1
  g.note('wood', p < 1 ? 'G3' : p > 1 ? 'G4' : 'C4', { vol: 0.9 * vol })
  g.tone({ from: 260 * p, to: 120 * p, dur: 0.09, vol: 0.22 * vol })
}
