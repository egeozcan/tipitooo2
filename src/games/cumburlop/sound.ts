import type { Game, Song } from '../../kit'
import type { Pic } from './plan'
import type { Who } from './rig'

/** Sunny plucks and a shaker: a beach bar in the morning. */
export const BEACH: Song = {
  track: 'beach', bpm: 108, root: 65, scale: [0, 2, 4, 5, 7, 9, 11], chords: [0, 3, 4, 0, 5, 3, 1, 4], bass: 'x..x..x.', arp: '..x.x.xx', hat: 'x.xxx.xx', lead: 0.14,
  insts: { arp: 'pluck', lead: 'marimba', hat: 'shaker' }, vol: 0.85,
}
/** Everybody performs at their own pitch. */
const VOICE: Record<Who, number> = { nine: 0, halit: -5, topac: -3, amca: -8, defne: 7, hanim: 2 }
const CRY: Partial<Record<Who, string>> = { nine: 'nineAaa', halit: 'halitOoo', topac: 'topacHuuu' }
const STEPS = [0, 2, 4, 5, 7, 9, 11, 12]

export class Sound {
  private whistle: ReturnType<Game['steady']> | null = null
  constructor(private g: Game) {}

  /** What a pose sounds like, hung or performed: tınn, zıp, fiyt, fısss, fırrr. Every plan is a tune. */
  pose(pic: Pic, who: Who = 'nine', vol = 1): void {
    const { g } = this, n = VOICE[who], k = 2 ** (n / 12)
    switch (pic) {
      case 'star': g.note('bell', 84 + n, { vol: 0.5 * vol, dur: 1.2 }); g.note('bell', 91 + n, { vol: 0.22 * vol, delay: 0.03, dur: 0.9 }); break
      case 'ball': g.tone({ wave: 'triangle', from: 190 * k, to: 620 * k, dur: 0.16, vol: 0.32 * vol }); g.tone({ wave: 'sine', from: 380 * k, to: 760 * k, dur: 0.07, vol: 0.18 * vol, delay: 0.13 }); break
      case 'pencil': g.tone({ from: 820 * k, to: 2100 * k, dur: 0.2, vol: 0.2 * vol, vib: [12, 0.02] }); break
      case 'teapot': g.noise({ type: 'bandpass', from: 2600 * k, to: 4600 * k, q: 2.5, dur: 0.42, vol: 0.2 * vol, attack: 0.05 }); g.tone({ from: 1250 * k, to: 1420 * k, dur: 0.36, vol: 0.07 * vol, vib: [22, 0.03], delay: 0.05 }); break
      case 'takla': for (let i = 0; i < 6; i++) g.tone({ wave: 'triangle', from: (330 + i * 70) * k, to: (430 + i * 90) * k, dur: 0.05, vol: 0.2 * vol, delay: i * 0.045 }); g.noise({ from: 700, to: 2400, dur: 0.3, vol: 0.12 * vol, q: 3 })
    }
  }
  /** How high somebody giggles and chirps. */
  pitch(who: Who): number { return 2 ** (VOICE[who] / 12) }
  /** Çıt. */
  clip(): void { this.g.sfx('click', { pitch: 1.2 }); this.g.note('wood', 79, { vol: 0.5, delay: 0.02 }) }
  /** Fıt! Through a hole without touching it; one note higher every time. */
  fit(nth: number): void {
    const n = 72 + STEPS[nth % STEPS.length]
    this.g.noise({ type: 'highpass', from: 2600, to: 5200, dur: 0.07, vol: 0.22 })
    this.g.note('marimba', n, { vol: 0.75 }); this.g.note('bell', n + 12, { vol: 0.16, delay: 0.02, dur: 0.7 })
  }
  /** Stuck, for the `nth` time in this dive: higher every time. */
  jam(nth = 0): void { const k = 1 + nth * 0.2; this.g.sfx('boing', { pitch: 0.7 * k }); this.g.sfx('thud', { pitch: 1.3 * k, vol: 0.7 }) }
  /** Cırrrt! */
  rip(nth = 0): void { this.g.sfx('kagitYirt', { pitch: 1 + nth * 0.12 }); for (let i = 0; i < 5; i++) this.g.noise({ type: 'bandpass', from: 1500 + i * 500, to: 3000 + i * 500, q: 1.4, dur: 0.07, vol: 0.22, delay: i * 0.045 }) }
  /** Fiyuuu… goes down with the diver. */
  fall(who: Who): void { const c = CRY[who]; if (c) this.g.sfx(c, { vol: 0.5 }); this.whistle?.stop(); this.whistle = this.g.steady({ wave: 'sine', pitch: 1500, vol: 0.055 }) }
  /** 0 = on the board, 1 = at the water. */
  falling(t: number, stuck: boolean): void { this.whistle?.set({ pitch: 1500 * 0.2 ** Math.max(0, Math.min(1, t)), vol: stuck ? 0 : 0.055 }) }
  quiet(): void { this.whistle?.stop(); this.whistle = null }
  plip(): void { this.g.tone({ from: 620, to: 1250, dur: 0.06, vol: 0.14 }) }
  sip(): void { this.g.sfx('drip', { pitch: 0.9 }); this.g.sfx('splash', { pitch: 1.5, vol: 0.4 }) }
  /** The splash says its own name: a thud, a gurgle, a fat pop. `big`: everybody at once. */
  cumburlop(big = false): void {
    const { g } = this, v = big ? 1 : 0.8
    g.sfx('koca', { vol: 0.7 * v })
    g.tone({ from: 105, to: 38, dur: 0.34, vol: 0.35 }); g.noise({ type: 'lowpass', from: 420, to: 120, dur: 0.3, vol: 0.35 * v })
    for (let i = 0; i < 6; i++) g.tone({ from: 130 + (i % 3) * 60, to: 330 + (i % 2) * 120, dur: 0.07, vol: 0.2 * v, delay: 0.2 + i * 0.055 })
    g.noise({ from: 700, to: 2400, q: 0.7, dur: 0.7, vol: 0.28 * v, attack: 0.15, delay: 0.16 })
    g.tone({ from: 240, to: 860, dur: 0.12, vol: 0.34, delay: 0.62 }); g.noise({ type: 'lowpass', from: 900, dur: 0.07, vol: 0.2, delay: 0.62 })
  }
  /** Foooş! */
  drench(): void { const { g } = this; g.sfx('fos', { vol: 0.75 }); g.noise({ type: 'lowpass', from: 3800, to: 500, dur: 0.85, vol: 0.26, attack: 0.02 }); g.noise({ from: 1600, to: 700, q: 0.6, dur: 0.5, vol: 0.22, delay: 0.05 }); g.tone({ from: 190, to: 60, dur: 0.25, vol: 0.3 }) }
  /** Löp. */
  lop(): void { this.g.sfx('sapka'); this.g.tone({ from: 520, to: 210, dur: 0.1, vol: 0.28 }) }
  /** Çın: the lift is up. */
  ready(): void { this.g.note('bell', 88, { vol: 0.34, dur: 0.9 }); this.g.note('bell', 83, { vol: 0.2, delay: 0.09, dur: 0.9 }) }
}
