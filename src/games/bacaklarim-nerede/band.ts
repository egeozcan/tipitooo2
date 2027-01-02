import type { Game, Instrument, Song } from '../../kit'
import { BEAT, BPM } from './palette'
import type { Who } from './people'

/** Everybody hums their own note of the C pentatonic, both halves the same one. */
const NOTE: Record<Who, number> = { riza: 48, can: 57, naciye: 60, suna: 64, ece: 67 }
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12)
export type Voice = Who | 'left' | 'middle' | 'right'
const LAYER: Record<Voice, Partial<Song> & { inst: Song['insts'] }> = {
  suna: { arp: 'x..x..x.', inst: { arp: 'pluck' } }, riza: { arp: 'x.x.x.x.', inst: { arp: 'organ' } },
  naciye: { snare: '..x..xx.', inst: { snare: 'wood' } },
  ece: { lead: 0.22, inst: { lead: 'bell' } }, can: { kick: 'x..x....', inst: { kick: 'tom' } },
  left: { arp: 'x..x..x.', inst: { arp: 'pluck' } }, middle: { snare: '..x..xx.', inst: { snare: 'wood' } }, right: { lead: 0.24, inst: { lead: 'kalimba' } },
}

/** All noises of the shop, and a tune that grows by one instrument for everybody who is whole. */
export class Band {
  private on = new Set<Voice>()
  private playing = ''
  private hum: ReturnType<Game['steady']> | null = null
  private lastPat = -1
  constructor(private g: Game) {
    this.start()
    // New players join in on the bar line, so the tune never stumbles and stays in step with the pictures.
    let bar = 0
    g.tick((_, now) => {
      const n = Math.floor((now + 0.15) / (BEAT * 4))
      if (n !== bar) { bar = n; if ([...this.on].sort().join() !== this.playing) this.start() }
    })
  }
  private start(): void {
    this.playing = [...this.on].sort().join()
    const song: Song = { bpm: BPM, root: 60, scale: [0, 2, 4, 7, 9], chords: [0, 3, 1, 4], bass: 'x...x.x.', hat: '..x...x.', vol: 0.85 }
    const insts: Record<string, Instrument> = { hat: 'shaker' }
    for (const v of this.on) { const { inst, ...part } = LAYER[v]; Object.assign(song, part); Object.assign(insts, inst) }
    this.g.music({ ...song, insts })
  }
  play(who: Iterable<Voice>): void { this.on = new Set(who) }

  /** The valves sing as long as a finger holds a set. */
  humOn(w: Who): void { this.humOff(); this.hum = this.g.steady({ wave: 'triangle', pitch: hz(NOTE[w]), vol: 0.07 }) }
  humOff(): void { this.hum?.stop(); this.hum = null }
  note(w: Who, vol = 0.5, delay = 0): void { this.g.note('kalimba', NOTE[w] + 12, { vol, delay }) }

  foot(w: Who): void {
    const { g } = this
    if (w === 'suna') g.sfx('zil', { pitch: 1.1, vol: 0.7 })
    else if (w === 'riza') g.sfx('cuf', { vol: 0.9 })
    else if (w === 'naciye') { g.note('wood', 72, { vol: 0.6 }); g.note('wood', 67, { vol: 0.5, delay: 0.09 }) }
    else g.noise({ from: w === 'ece' ? 4200 : 2600, to: w === 'ece' ? 6400 : 5200, q: 3, dur: w === 'ece' ? 0.16 : 0.34, vol: 0.16, attack: 0.04 })
  }
  /** Set down again: pat! A mashing hand gets at most one every 80 ms. */
  pat(): void {
    const now = this.g.clock.now
    if (now - this.lastPat < 0.08) return
    this.lastPat = now
    this.g.sfx('gum', { pitch: 1.5, vol: 0.45 })
  }
  gum(vol = 1): void { this.g.sfx('gum', { vol }); this.g.sfx('cizirt', { vol: 0.6 * vol }) }
  /** Two halves lock together. */
  cat(w: Who): void {
    const { g } = this, n = NOTE[w] + 12
    g.sfx('snap'); g.sfx('gum', { pitch: 1.3, vol: 0.7 })
    ;[0, 4, 7, 12].forEach((s, i) => g.note('choir', n + s, { vol: 0.2, dur: 1.1, delay: 0.04 + i * 0.02 }))
    g.note('bell', n + 24, { vol: 0.22, delay: 0.1 })
  }
}
