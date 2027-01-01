import type { Game, Song } from '../../kit'

const PENTATONIC = [0, 2, 4, 7, 9]
/** Sleepy bathhouse marimba. */
export const SLEEPY: Song = { track: 'hamam', bpm: 84, root: 60, scale: PENTATONIC, chords: [0, 3, 1, 2], bass: 'x...x...', arp: 'x.x..x..', hat: '......x.', lead: 0.13, insts: { arp: 'marimba', lead: 'kalimba', hat: 'shaker' }, vol: 0.9 }
/** Only the bass goes on while everybody holds their breath. */
export const HUSHED: Song = { ...SLEEPY, level: 0.4, arp: undefined, hat: undefined, lead: 0, bass: 'x.x.x.x.' }

/** The six trapdoors land on C D E G A C, so every gang plays its own tune. */
const LANDING = ['C4', 'D4', 'E4', 'G4', 'A4', 'C5']

/** Everything in here echoes from the tiles. */
export class Hall {
  constructor(private g: Game) {}
  play(name: string, o: { pitch?: number; vol?: number } = {}): void {
    const { pitch = 1, vol = 1 } = o
    this.g.sfx(name, { pitch, vol })
    this.g.after(0.17, () => this.g.sfx(name, { pitch, vol: vol * 0.3 }))
    this.g.after(0.34, () => this.g.sfx(name, { pitch, vol: vol * 0.1 }))
  }
  note(pitch: string | number, vol = 0.5, delay = 0): void {
    for (const [d, v] of [[0, 1], [0.19, 0.35], [0.38, 0.14]]) this.g.note('marimba', pitch, { vol: vol * v, delay: delay + d })
  }
  /** Somebody lands in the foam below trapdoor `door`. */
  land(door: number): void { this.play('lop', { pitch: 0.85 + door * 0.06 }); this.note(LANDING[door]); this.g.note('bass', LANDING[door].replace(/\d/, '2'), { vol: 0.4 }) }
  /** The fat chord of a gang that got it right. */
  chord(): void { for (const [i, n] of ['C3', 'G3', 'C4', 'E4', 'G4', 'C5'].entries()) { this.g.note('brass', n, { vol: 0.16, dur: 0.7, delay: i * 0.012 }); this.note(n, 0.3, i * 0.012) } }
  /** One brass bowl. */
  ting(pitch = 1): void { this.g.sfx('bell', { pitch, vol: 0.7 }); this.g.sfx('ding', { pitch: pitch * 0.5, vol: 0.5 }) }
}

/** The finale dances in nine: 2 + 2 + 2 + 3, with claps and brass bowls. Returns a function that ends it. */
export function nineEight(g: Game): () => void {
  const eighth = 0.155, bar = eighth * 9
  const tune = [[67, 0, 69, 0, 72, 0, 74, 72, 69], [72, 0, 69, 0, 67, 0, 64, 67, 69], [67, 0, 69, 0, 72, 0, 76, 74, 72], [69, 0, 67, 0, 64, 0, 62, 64, 60]]
  let n = 0
  const play = () => {
    const t = tune[n++ % tune.length]
    t.forEach((m, i) => {
      const delay = i * eighth, beat = i === 0 || i === 2 || i === 4 || i === 6
      if (m) g.note('marimba', m, { vol: 0.3, delay })
      if (beat) { g.note('bass', i === 0 ? 36 : 43, { vol: 0.3, delay }); g.note('darbuka', 'C3', { vol: 0.22, delay }) }
      if (i === 2 || i === 6 || i === 8) g.note('clap', 60, { vol: 0.22, delay })
      if (i === 0) g.note('bell', 84, { vol: 0.12, delay })
    })
  }
  play()
  return g.every(bar, play)
}
