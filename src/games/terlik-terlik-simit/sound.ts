import type { Game, Instrument, Song } from '../../kit'
import { PAINT, type Mark } from './objects'

/** The noise a thing makes on cement: PAT, LÖP, ŞLAP, ŞAP, DANK, TIRRRT, MMF! and HOP. */
export function markSound(g: Game, m: Mark, vol = 1, delay = 0): void {
  const v = vol
  switch (m) {
    case 'terlik': g.noise({ from: 1900, to: 700, q: 0.9, dur: 0.07, vol: 0.34 * v, delay }); g.tone({ from: 330, to: 120, dur: 0.1, vol: 0.34 * v, delay }); break
    case 'simit': g.tone({ from: 150, to: 430, dur: 0.12, vol: 0.34 * v, delay }); g.noise({ type: 'lowpass', from: 700, dur: 0.06, vol: 0.24 * v, delay }); g.tone({ from: 620, to: 900, dur: 0.05, vol: 0.12 * v, delay: delay + 0.1 }); break
    case 'balik': g.noise({ from: 2900, to: 900, q: 0.8, dur: 0.13, vol: 0.34 * v, delay }); g.tone({ from: 520, to: 190, dur: 0.1, vol: 0.24 * v, delay }); g.noise({ from: 2200, to: 1000, q: 1, dur: 0.06, vol: 0.18 * v, delay: delay + 0.12 }); break
    case 'el': g.noise({ from: 1300, q: 1.3, dur: 0.09, vol: 0.4 * v, delay }); g.tone({ from: 230, to: 150, dur: 0.07, vol: 0.28 * v, delay }); break
    case 'tava': for (const [f, a, d] of [[233, 0.26, 0.6], [611, 0.13, 0.45], [1120, 0.08, 0.3], [1873, 0.04, 0.2]]) g.tone({ from: f, dur: d, vol: a * v, delay }); g.noise({ from: 2600, dur: 0.03, vol: 0.2 * v, delay }); break
    case 'tarak': for (let i = 0; i < 7; i++) g.tone({ wave: 'square', from: 620 + i * 130, to: 520 + i * 130, dur: 0.028, vol: 0.09 * v, delay: delay + i * 0.022 }); g.noise({ from: 1500, dur: 0.05, vol: 0.16 * v, delay }); break
    case 'baskan': g.sfx('mmf', { vol: v }); g.tone({ from: 190, to: 70, dur: 0.16, vol: 0.34 * v, delay }); g.noise({ type: 'lowpass', from: 900, to: 300, dur: 0.12, vol: 0.28 * v, delay }); break
    case 'kedi': g.tone({ wave: 'triangle', from: 300, to: 250, dur: 0.2, vol: 0.16 * v, delay }); g.noise({ type: 'lowpass', from: 500, dur: 0.1, vol: 0.2 * v, delay }); break
    case 'hop': g.note('wood', 72, { vol: 0.8 * v, delay }); g.tone({ from: 260, to: 720, dur: 0.17, vol: 0.2 * v, delay }); break
  }
}

const VOICE: Record<keyof typeof PAINT | 'hop', [Instrument, number, number]> = {
  terlik: ['marimba', 0, 0.6], simit: ['bell', 0, 0.5], balik: ['kalimba', 0, 0.65], el: ['pluck', 0, 0.6], tava: ['organ', 0, 0.4], tarak: ['accordion', 0, 0.45], baskan: ['brass', -12, 0.42], kedi: ['flute', 0, 0.5], hop: ['wood', 0, 0.8],
}
const PENTA = [0, 2, 4, 7, 9]
/** What a print plays when paint reaches it: its own instrument, `step` steps up from C4 on the pentatonic scale. */
export function noteFor(g: Game, m: Mark, step: number, delay = 0): void {
  const [inst, shift, vol] = VOICE[m]
  g.note(inst, 60 + PENTA[step % 5] + 12 * Math.floor(step / 5) + shift, { vol, delay, dur: inst === 'brass' || inst === 'organ' || inst === 'accordion' ? 0.26 : undefined })
}

/** The town band: tuba, brushed snare and glockenspiel. While the machine rolls only the snare goes on, so the prints can be heard. */
const BAND: Song = { track: 'band', bpm: 96, root: 60, scale: [0, 2, 4, 5, 7, 9, 11], chords: [0, 3, 4, 0], bass: 'x...x...', arp: '..x...x.', snare: '..x.x.xx', lead: 0.2, insts: { bass: 'brass', arp: 'bell', lead: 'bell', snare: 'shaker' }, vol: 0.8 }
const SNARE: Song = { bpm: 96, root: 60, scale: [0], chords: [0], snare: 'x.x.x.xx', insts: { snare: 'shaker' }, vol: 0.8 }
export class Band {
  private playing: 'band' | 'snare' | 'nothing' = 'nothing'
  private quietFor = 0
  private over = false
  constructor(private g: Game) { this.play('band') }
  private play(what: 'band' | 'snare'): void { if (this.playing !== what) { this.playing = what; this.g.music(what === 'band' ? BAND : SNARE) } }
  /** Call on every frame with whether the machine is rolling. */
  listen(rolling: boolean, dt: number): void {
    if (this.over) return
    if (rolling) { this.quietFor = 0; this.play('snare') } else if ((this.quietFor += dt) > 2.5) this.play('band')
  }
  /** Not a sound. Something embarrassing has happened. */
  hush(): void { this.over = true; this.g.music(null) }
  parade(): void { this.over = true; this.g.music('parade') }
}
