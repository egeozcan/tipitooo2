import manifestJson from '../audio/manifest.json'
import tracksJson from '../audio/tracks.json'
import { onSettings, settings } from './store'

/** One mp3 per game (and one called `shared`): spoken lines and recorded sounds, cut by [start, duration] in seconds. */
interface Pack { file: string; lines: Record<string, [number, number]>; sounds: Record<string, [number, number]> }
const manifest = manifestJson as unknown as Record<string, Pack>
/** Where each recorded loop begins and ends in its file, in seconds. */
const tracks = tracksJson as unknown as Record<string, [number, number]>
/** The `?` part changes with the content, so that no old copy of a file is played with new times. */
const trackFile = (name: string) => `audio/music/${name}.mp3?${tracks[name].join('-')}`
/** Every sound file of the app, for keeping them on the device. */
export const soundFiles = (): string[] => [...Object.values(manifest).map(p => `audio/${p.file}`), ...Object.keys(tracks).map(trackFile)].map(f => import.meta.env.BASE_URL + f)
const packs = new Map<string, Promise<AudioBuffer | null>>()
const ready = new Map<string, AudioBuffer>()

let ctx: AudioContext | null = null
let master: GainNode, sfxBus: GainNode, musicBus: GainNode, voiceBus: GainNode, musicGate: GainNode
let noiseBuf: AudioBuffer
/** Tests run silently. */
export const audioOff = new URLSearchParams(location.search).has('dev')

function ensure(): AudioContext | null {
  if (audioOff) return null
  if (ctx) return ctx
  try {
    const AC = window.AudioContext ?? (window as any).webkitAudioContext
    ctx = new AC({ latencyHint: 'interactive' }) as AudioContext
  } catch { return null }
  const comp = ctx.createDynamicsCompressor()
  comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.18
  master = ctx.createGain()
  // The compressor lets the start of a loud sound through. What would go over the top is rounded off instead of cracking.
  const trim = ctx.createGain(), soft = ctx.createWaveShaper(), KNEE = 0.7
  trim.gain.value = 0.5
  soft.curve = Float32Array.from({ length: 2049 }, (_, i) => { const x = (i / 1024 - 1) * 2 * 0.85, a = Math.abs(x); return Math.sign(x) * (a < KNEE ? a : KNEE + (0.97 - KNEE) * Math.tanh((a - KNEE) / (0.97 - KNEE))) })
  master.connect(comp).connect(trim).connect(soft).connect(ctx.destination)
  sfxBus = ctx.createGain(); musicBus = ctx.createGain(); voiceBus = ctx.createGain()
  sfxBus.gain.value = 0.85; voiceBus.gain.value = 1.25
  musicGate = ctx.createGain(); musicBus.connect(musicGate)
  for (const b of [sfxBus, musicGate, voiceBus]) b.connect(master)
  // A small warm room around notes and effects. The voices stay dry, so that every word is clear.
  const room = ctx.createConvolver(), send = ctx.createGain(), n = Math.round(ctx.sampleRate * 0.9), air = ctx.createBuffer(2, n, ctx.sampleRate)
  for (const ch of [0, 1]) {
    const d = air.getChannelData(ch)
    let soft = 0
    for (let i = 0; i < n; i++) { const t = i / ctx.sampleRate; soft += (Math.random() * 2 - 1 - soft) * (0.55 * Math.exp(-t * 3) + 0.08); d[i] = soft * Math.exp(-t * 6.5) * Math.min(1, t / 0.012) }
  }
  room.buffer = air; send.gain.value = 0.3
  for (const b of [sfxBus, musicGate]) b.connect(send)
  send.connect(room).connect(master)
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const d = noiseBuf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  applySettings()
  return ctx
}
function applySettings(): void {
  if (!ctx) return
  // A line that is just being spoken has already planned to raise the music again.
  for (const b of [master, musicBus]) b.gain.cancelScheduledValues(ctx.currentTime)
  master.gain.setTargetAtTime(settings.sound ? 0.9 : 0, ctx.currentTime, 0.03)
  musicBus.gain.setTargetAtTime(settings.music ? 0.5 : 0, ctx.currentTime, 0.1)
}
onSettings(applySettings)

/** Browsers only allow sound after a touch. Called on every touch; cheap when already running. */
export function unlock(): void {
  const c = ensure()
  if (c && c.state !== 'running' && !document.hidden) void c.resume().catch(() => {})
}
for (const ev of ['pointerdown', 'pointerup', 'touchend', 'keydown']) window.addEventListener(ev, unlock, { capture: true, passive: true })
document.addEventListener('visibilitychange', () => {
  if (!ctx) return
  if (document.hidden) void ctx.suspend().catch(() => {})
  else void ctx.resume().catch(() => {})
})
const running = () => ctx?.state === 'running'
/** Waking up takes a moment on the first touch, so a line waits for it instead of giving up. */
async function awake(): Promise<boolean> {
  if (document.hidden) return false // somebody has put the app away: it must not start to talk in a pocket
  if (!running()) await Promise.race([ctx?.resume().catch(() => {}), new Promise(r => setTimeout(r, 800))])
  return running()
}

/** Start loading a recorded pack. Resolves to null when there is none. */
export function loadPack(id: string): Promise<AudioBuffer | null> {
  const p = manifest[id]
  const c = ensure()
  if (!p || !c) return Promise.resolve(null)
  let job = packs.get(id)
  if (!job) {
    // Decoded sound is big: only the game before this one stays in memory.
    for (const old of [...packs.keys()].filter(k => k !== 'shared').slice(0, -1)) { packs.delete(old); ready.delete(old) }
    job = fetch(`${import.meta.env.BASE_URL}audio/${p.file}`)
      .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then(b => c.decodeAudioData(b))
      .then(b => { ready.set(id, b); return b })
      .catch(() => { packs.delete(id); return null })
    packs.set(id, job)
  }
  return job
}
export const hasLine = (id: string, text: string): boolean => !!manifest[id]?.lines[text]
export const lineSeconds = (id: string, text: string): number | null => manifest[id]?.lines[text]?.[1] ?? null

/** Play one recorded line. Resolves null if it can't be played, else a handle. */
export async function playLine(id: string, text: string): Promise<{ stop: () => void; ended: Promise<void> } | null> {
  const cut = manifest[id]?.lines[text]
  if (!cut || !ensure()) return null
  const buf = ready.get(id) ?? (await Promise.race([loadPack(id), new Promise<null>(r => setTimeout(r, 1500, null))]))
  if (!buf || !(await awake())) return null
  const s = ctx!.createBufferSource()
  s.buffer = buf
  s.connect(voiceBus)
  const ended = new Promise<void>(r => { s.onended = () => r() })
  s.start(0, Math.max(0, cut[0] - 0.03), cut[1] + 0.1)
  duck(cut[1] + 0.2)
  return { stop: () => { try { s.stop() } catch { /* already over */ } }, ended }
}
/** Lower the music, and the effects a little, while somebody talks. */
export function duck(sec: number): void {
  if (!ctx) return
  const g = musicBus.gain, t = ctx.currentTime, e = sfxBus.gain
  e.cancelScheduledValues(t)
  e.setTargetAtTime(0.58, t, 0.06)
  e.setTargetAtTime(0.85, t + sec, 0.25)
  if (!settings.music) return
  g.cancelScheduledValues(t)
  g.setTargetAtTime(0.2, t, 0.08)
  g.setTargetAtTime(0.5, t + sec, 0.35)
}

/** How loud a game wants its music right now: 1 = normal, 0 = silent. Separate from the music switch and from ducking. */
export function musicLevel(level: number, sec = 0.4): void {
  if (!ctx) return
  const g = musicGate.gain, t = ctx.currentTime
  g.cancelScheduledValues(t)
  g.setTargetAtTime(Math.max(0, Math.min(1.5, level)), t, Math.max(0.01, sec / 3))
}

// ------------------------------------------------------------------------------------ building blocks

export interface ToneOpts {
  wave?: OscillatorType
  /** Start and end frequency in Hz. */
  from: number; to?: number
  /** Seconds. */
  dur?: number; delay?: number; vol?: number; attack?: number
  /** Vibrato: rate in Hz and depth as a fraction of the pitch. */
  vib?: [number, number]
  /** Low-pass filter cutoff. */
  lp?: number
}
export interface NoiseOpts {
  type?: BiquadFilterType; from: number; to?: number; q?: number
  dur?: number; delay?: number; vol?: number; attack?: number
}
const env = (g: GainNode, t: number, vol: number, a: number, dur: number) => {
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + a)
  g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(a + 0.02, dur))
}
/** One gliding tone. The brick most cartoon noises are made of. */
export function tone(o: ToneOpts): void {
  if (!running() || !settings.sound) return
  const c = ctx!, t = c.currentTime + (o.delay ?? 0), dur = o.dur ?? 0.2
  const s = c.createOscillator(), g = c.createGain()
  s.type = o.wave ?? 'sine'
  s.frequency.setValueAtTime(Math.max(20, o.from), t)
  if (o.to) s.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + dur)
  if (o.vib) {
    const l = c.createOscillator(), lg = c.createGain()
    l.frequency.value = o.vib[0]; lg.gain.value = o.from * o.vib[1]
    l.connect(lg).connect(s.frequency); l.start(t); l.stop(t + dur + 0.05)
  }
  env(g, t, o.vol ?? 0.25, o.attack ?? 0.008, dur)
  if (o.lp) {
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp
    s.connect(f).connect(g)
  } else s.connect(g)
  g.connect(sfxBus)
  s.start(t); s.stop(t + dur + 0.05)
}
/** One burst of filtered noise: wind, water, crumbs, paper. */
export function noise(o: NoiseOpts): void {
  if (!running() || !settings.sound) return
  const c = ctx!, t = c.currentTime + (o.delay ?? 0), dur = o.dur ?? 0.2
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain()
  s.buffer = noiseBuf; s.loop = true
  f.type = o.type ?? 'bandpass'; f.Q.value = o.q ?? 1
  f.frequency.setValueAtTime(o.from, t)
  if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + dur)
  env(g, t, o.vol ?? 0.25, o.attack ?? 0.008, dur)
  s.connect(f).connect(g).connect(sfxBus)
  s.start(t, Math.random() * 0.8); s.stop(t + dur + 0.05)
}

const NOTE: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }
/** 'C4', 'F#5', 'Bb3' or a MIDI number → Hz. */
export function hz(n: string | number): number {
  let m: number
  if (typeof n === 'number') m = n
  else {
    const x = /^([a-gA-G])([#b]?)(-?\d)$/.exec(n)
    if (!x) return 440
    m = NOTE[x[1].toLowerCase()] + (x[2] === '#' ? 1 : x[2] === 'b' ? -1 : 0) + (Number(x[3]) + 1) * 12
  }
  return 440 * 2 ** ((m - 69) / 12)
}
export type Instrument =
  | 'marimba' | 'bell' | 'kalimba' | 'pluck' | 'bass' | 'flute' | 'organ' | 'brass' | 'choir' | 'accordion'
  | 'kick' | 'snare' | 'hat' | 'shaker' | 'clap' | 'tom' | 'wood' | 'darbuka'

/** Play a pitched note or drum. `delay` in seconds from now. */
export function note(inst: Instrument, pitch: string | number = 'C4', o: { dur?: number; vol?: number; delay?: number; music?: boolean } = {}): void {
  if (!running() || !settings.sound) return
  play(inst, hz(pitch), ctx!.currentTime + (o.delay ?? 0), o.dur, o.vol ?? 0.5, o.music ? musicBus : sfxBus)
}
function play(inst: Instrument, f: number, t: number, dur0: number | undefined, vol: number, out: AudioNode): void {
  const c = ctx!
  const partial = (type: OscillatorType, freq: number, v: number, dur: number, a = 0.005, to?: number) => {
    const s = c.createOscillator(), g = c.createGain()
    s.type = type; s.frequency.setValueAtTime(freq, t)
    if (to) s.frequency.exponentialRampToValueAtTime(to, t + dur)
    env(g, t, v * vol, a, dur)
    s.connect(g).connect(out); s.start(t); s.stop(t + dur + 0.05)
  }
  const hiss = (type: BiquadFilterType, freq: number, q: number, v: number, dur: number) => {
    const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain()
    s.buffer = noiseBuf; s.loop = true; fl.type = type; fl.frequency.value = freq; fl.Q.value = q
    env(g, t, v * vol, 0.002, dur)
    s.connect(fl).connect(g).connect(out); s.start(t, Math.random() * 0.8); s.stop(t + dur + 0.05)
  }
  const held = (types: [OscillatorType, number, number][], a: number, cutoff: number, vib = 0) => {
    const dur = dur0 ?? 0.5, g = c.createGain(), lp = c.createBiquadFilter()
    lp.type = 'lowpass'; lp.frequency.value = cutoff
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(vol, t + a)
    g.gain.setValueAtTime(vol, t + Math.max(a, dur - 0.06))
    g.gain.linearRampToValueAtTime(0.0001, t + Math.max(a, dur - 0.06) + 0.12)
    for (const [type, ratio, v] of types) {
      const s = c.createOscillator(), sg = c.createGain()
      s.type = type; s.frequency.value = f * ratio; sg.gain.value = v
      if (vib) {
        const l = c.createOscillator(), lg = c.createGain()
        l.frequency.value = 5.2; lg.gain.value = f * ratio * vib
        l.connect(lg).connect(s.frequency); l.start(t); l.stop(t + dur + 0.15)
      }
      s.connect(sg).connect(lp); s.start(t); s.stop(t + dur + 0.15)
    }
    lp.connect(g).connect(out)
  }
  switch (inst) {
    case 'marimba': partial('sine', f, 0.8, dur0 ?? 0.5); partial('sine', f * 4, 0.18, 0.1); break
    case 'bell': partial('sine', f, 0.5, dur0 ?? 1.1); partial('sine', f * 2.76, 0.18, 0.6); partial('sine', f * 5.4, 0.08, 0.3); break
    case 'kalimba': partial('triangle', f, 0.6, dur0 ?? 0.7); partial('sine', f * 3, 0.12, 0.12); break
    case 'pluck': partial('sawtooth', f, 0.2, dur0 ?? 0.3); partial('triangle', f, 0.5, dur0 ?? 0.45); break
    case 'bass': partial('triangle', f, 0.8, dur0 ?? 0.35); partial('sine', f, 0.5, dur0 ?? 0.4); break
    case 'flute': held([['sine', 1, 0.5], ['triangle', 2, 0.07]], 0.05, 2600, 0.006); break
    case 'organ': held([['sine', 1, 0.35], ['sine', 2, 0.2], ['sine', 3, 0.1]], 0.02, 4000); break
    case 'brass': held([['sawtooth', 1, 0.28], ['square', 1, 0.08]], 0.05, 1700, 0.004); break
    case 'choir': held([['triangle', 1, 0.3], ['triangle', 1.006, 0.25], ['sine', 2, 0.1]], 0.09, 1500, 0.009); break
    case 'accordion': held([['sawtooth', 1, 0.12], ['sawtooth', 1.008, 0.12], ['square', 1, 0.05]], 0.04, 2400); break
    case 'kick': partial('sine', 130, 0.9, 0.22, 0.003, 45); break
    case 'tom': partial('sine', f * 1.4, 0.8, 0.3, 0.003, f * 0.7); break
    case 'snare': hiss('highpass', 1600, 0.7, 0.4, 0.14); partial('triangle', 190, 0.35, 0.1); break
    case 'hat': hiss('highpass', 7000, 0.7, 0.25, 0.05); break
    case 'shaker': hiss('bandpass', 5200, 1.2, 0.3, 0.09); break
    case 'clap': hiss('bandpass', 1500, 1.4, 0.6, 0.12); break
    case 'wood': partial('sine', f * 2, 0.6, 0.08); partial('triangle', f * 3.1, 0.2, 0.05); break
    case 'darbuka': partial('sine', f, 0.8, 0.22, 0.002, f * 0.6); hiss('bandpass', f * 9, 1.5, 0.25, 0.06); break
  }
}

// ------------------------------------------------------------------------------------ named effects

const synth: Record<string, (p: number, v: number) => void> = {
  tap: (p, v) => { tone({ from: 520 * p, to: 760 * p, dur: 0.07, vol: 0.2 * v }) },
  pop: (p, v) => { tone({ from: 320 * p, to: 980 * p, dur: 0.09, vol: 0.32 * v }) },
  grab: (p, v) => { tone({ from: 300 * p, to: 560 * p, dur: 0.12, vol: 0.24 * v, wave: 'triangle' }) },
  drop: (p, v) => { tone({ from: 420 * p, to: 170 * p, dur: 0.14, vol: 0.32 * v }); noise({ from: 500, dur: 0.05, vol: 0.12 * v }) },
  snap: (p, v) => { tone({ from: 900 * p, to: 1500 * p, dur: 0.05, vol: 0.22 * v }); note('marimba', 76, { vol: 0.35 * v, delay: 0.04 }) },
  click: (p, v) => { tone({ wave: 'square', from: 1500 * p, to: 800 * p, dur: 0.03, vol: 0.1 * v }) },
  whoosh: (p, v) => { noise({ from: 400 * p, to: 2200 * p, dur: 0.32, vol: 0.28 * v, attack: 0.1, q: 1.4 }) },
  swish: (p, v) => { noise({ from: 2500 * p, to: 900 * p, dur: 0.18, vol: 0.2 * v, attack: 0.03, q: 1.2 }) },
  boing: (p, v) => { tone({ from: 160 * p, to: 420 * p, dur: 0.45, vol: 0.3 * v, vib: [16, 0.16], wave: 'triangle' }) },
  slideUp: (p, v) => { tone({ from: 300 * p, to: 1300 * p, dur: 0.5, vol: 0.2 * v, vib: [7, 0.02] }) },
  slideDown: (p, v) => { tone({ from: 1200 * p, to: 240 * p, dur: 0.55, vol: 0.2 * v, vib: [7, 0.02] }) },
  squish: (p, v) => { noise({ from: 900 * p, to: 250 * p, dur: 0.2, vol: 0.35 * v, q: 3 }); tone({ from: 260 * p, to: 110 * p, dur: 0.18, vol: 0.2 * v }) },
  squeak: (p, v) => { tone({ from: 1100 * p, to: 1750 * p, dur: 0.09, vol: 0.14 * v }); tone({ from: 1700 * p, to: 1200 * p, dur: 0.1, vol: 0.12 * v, delay: 0.09 }) },
  splash: (p, v) => { noise({ from: 1800 * p, to: 500 * p, dur: 0.45, vol: 0.34 * v, q: 0.8 }); [0.06, 0.14, 0.22].forEach((d, i) => tone({ from: 500 + i * 180, to: 1000 + i * 200, dur: 0.07, vol: 0.12 * v, delay: d })) },
  drip: (p, v) => { tone({ from: 700 * p, to: 1500 * p, dur: 0.07, vol: 0.2 * v }) },
  bubble: (p, v) => { tone({ from: 280 * p, to: 720 * p, dur: 0.13, vol: 0.24 * v }) },
  crunch: (p, v) => { [0, 0.07, 0.15].forEach(d => noise({ from: 1700 * p, to: 700 * p, dur: 0.06, vol: 0.34 * v, delay: d, q: 1.6 })) },
  munch: (p, v) => { [0, 0.16, 0.32].forEach(d => { noise({ from: 900 * p, to: 400 * p, dur: 0.09, vol: 0.3 * v, delay: d, q: 2 }); tone({ from: 220 * p, to: 140 * p, dur: 0.08, vol: 0.12 * v, delay: d }) }) },
  thud: (p, v) => { tone({ from: 140 * p, to: 50 * p, dur: 0.22, vol: 0.55 * v }); noise({ type: 'lowpass', from: 300, dur: 0.1, vol: 0.25 * v }) },
  knock: (p, v) => { [0, 0.16].forEach(d => note('wood', 60 + Math.round(12 * Math.log2(p)), { vol: 0.8 * v, delay: d })) },
  bell: (p, v) => { note('bell', 84 + Math.round(12 * Math.log2(p)), { vol: 0.5 * v }) },
  ding: (p, v) => { note('bell', 79 + Math.round(12 * Math.log2(p)), { vol: 0.4 * v }) },
  sparkle: (p, v) => { [84, 88, 91, 96, 100].forEach((n, i) => note('bell', n + Math.round(12 * Math.log2(p)), { vol: 0.16 * v, delay: i * 0.055, dur: 0.6 })) },
  good: (_p, v) => { [72, 76, 79].forEach((n, i) => note('marimba', n, { vol: 0.5 * v, delay: i * 0.08 })) },
  yay: (_p, v) => { [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => note(i > 3 ? 'bell' : 'marimba', n, { vol: 0.42 * v, delay: i * 0.085 })); [0, 0.34, 0.51].forEach(d => note('clap', 60, { vol: 0.3 * v, delay: d })) },
  hmm: (p, v) => { tone({ from: 300 * p, to: 250 * p, dur: 0.18, vol: 0.18 * v, wave: 'triangle' }); tone({ from: 240 * p, to: 290 * p, dur: 0.24, vol: 0.18 * v, wave: 'triangle', delay: 0.2 }) },
  giggle: (p, v) => { [0, 0.11, 0.22, 0.33, 0.45].forEach((d, i) => tone({ from: (760 - i * 40) * p, to: (980 - i * 55) * p, dur: 0.08, vol: 0.13 * v, delay: d, wave: 'triangle' })) },
  chirp: (p, v) => { [0, 0.1].forEach(d => tone({ from: 1800 * p, to: 2700 * p, dur: 0.07, vol: 0.12 * v, delay: d })) },
  toot: (p, v) => { [60, 60, 67].forEach((n, i) => note('brass', n + Math.round(12 * Math.log2(p)), { vol: 0.32 * v, delay: [0, 0.16, 0.32][i], dur: [0.12, 0.12, 0.45][i] })) },
  zip: (p, v) => { noise({ from: 1200 * p, to: 4800 * p, dur: 0.24, vol: 0.2 * v, q: 6 }) },
  rustle: (p, v) => { [0, 0.07, 0.13, 0.22].forEach(d => noise({ type: 'highpass', from: 3000 * p, dur: 0.06, vol: 0.13 * v, delay: d })) },
  creak: (p, v) => { tone({ wave: 'sawtooth', from: 130 * p, to: 210 * p, dur: 0.4, vol: 0.08 * v, vib: [24, 0.1], lp: 1300 }) },
  drumroll: (_p, v) => { for (let i = 0; i < 16; i++) note('snare', 60, { vol: (0.12 + i * 0.012) * v, delay: i * 0.05 }) },
  magic: (p, v) => { for (let i = 0; i < 9; i++) note('bell', 72 + [0, 4, 7, 11, 12, 16, 19, 23, 24][i] + Math.round(12 * Math.log2(p)), { vol: 0.13 * v, delay: i * 0.045, dur: 0.7 }) },
  toy: (p, v) => { tone({ wave: 'square', from: 900 * p, to: 1300 * p, dur: 0.06, vol: 0.05 * v }) },
}
export const SFX_NAMES = Object.keys(synth)
const lastPlayed = new Map<string, number>()

/**
 * Play a sound by name. Looks for a recorded sound of the current game first, then a shared recorded one,
 * then the synthesised one. Repeats within 40 ms are dropped so that mashing never becomes a wall of noise.
 */
export function sfx(name: string, o: { pitch?: number; vol?: number; game?: string; like?: string } = {}): void {
  if (audioOff && !synth[name] && !synth[o.like ?? '']) console.error(`unknown sound "${name}"`)
  if (!running() || !settings.sound) return
  const now = ctx!.currentTime
  if (now - (lastPlayed.get(name) ?? -1) < 0.04) return
  lastPlayed.set(name, now)
  const p = o.pitch ?? 1, v = o.vol ?? 1
  for (const id of [o.game, 'shared']) {
    const cut = id ? manifest[id]?.sounds[name] : undefined
    const buf = id ? ready.get(id) : undefined
    if (!cut || !buf) continue
    const s = ctx!.createBufferSource(), g = ctx!.createGain()
    s.buffer = buf; s.playbackRate.value = p; g.gain.value = 0.7 * v
    s.connect(g).connect(sfxBus); s.start(0, cut[0], cut[1])
    return
  }
  ;(synth[name] ?? synth[o.like ?? ''])?.(p, v)
}

/** A sound that goes on until stopped, for things that follow a finger. */
export function steady(o: { wave?: OscillatorType | 'wind'; pitch?: number; vol?: number }): { set: (s: { pitch?: number; vol?: number }) => void; stop: () => void } {
  if (!running()) return { set() {}, stop() {} }
  const c = ctx!, g = c.createGain(), t = c.currentTime
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.vol ?? 0.12, t + 0.06)
  let freq: AudioParam, src: AudioScheduledSourceNode
  if (o.wave === 'wind') {
    const s = c.createBufferSource(), f = c.createBiquadFilter()
    s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.Q.value = 2; f.frequency.value = o.pitch ?? 600
    s.connect(f).connect(g); freq = f.frequency; src = s
  } else {
    const s = c.createOscillator()
    s.type = o.wave ?? 'triangle'; s.frequency.value = o.pitch ?? 300
    s.connect(g); freq = s.frequency; src = s
  }
  g.connect(sfxBus); src.start()
  let stopped = false
  const handle = {
    set(s: { pitch?: number; vol?: number }) {
      if (stopped) return
      if (s.pitch != null) freq.setTargetAtTime(Math.max(20, s.pitch), c.currentTime, 0.03)
      if (s.vol != null) g.gain.setTargetAtTime(Math.max(0, s.vol), c.currentTime, 0.03)
    },
    stop() {
      if (stopped) return
      stopped = true; steadies.delete(handle)
      g.gain.cancelScheduledValues(c.currentTime)
      g.gain.setTargetAtTime(0, c.currentTime, 0.04)
      src.stop(c.currentTime + 0.3)
    },
  }
  steadies.add(handle)
  return handle
}
const steadies = new Set<{ stop: () => void }>()
export const stopSteadies = () => [...steadies].forEach(s => s.stop())

// ------------------------------------------------------------------------------------ music

export interface Song {
  bpm: number
  /** Root note as MIDI number, e.g. 60. */
  root: number
  scale: readonly number[]
  /** One scale degree (0-based) per bar. */
  chords: readonly number[]
  /** Steps per bar, default 8. 9 makes a 9/8 dance: give the patterns 9 characters. */
  steps?: number
  /** One character per step: `x` plays, `.` rests. */
  bass?: string; arp?: string; hat?: string; kick?: string; snare?: string
  /** Chance per step that the melody plays. */
  lead?: number
  insts?: { bass?: Instrument; arp?: Instrument; lead?: Instrument; hat?: Instrument; kick?: Instrument; snare?: Instrument }
  vol?: number
  /** Name of a recorded loop (scripts/music.config.json). It is played instead; the rest of the song is for when it can't be loaded. */
  track?: string
  /** How loud the recorded loop is, 1 = normal. The same loop at another level goes on where it is. */
  level?: number
}
const MAJ = [0, 2, 4, 5, 7, 9, 11], PENTA = [0, 2, 4, 7, 9], MIN = [0, 2, 3, 5, 7, 8, 10], HIJAZ = [0, 1, 4, 5, 7, 8, 10], DOR = [0, 2, 3, 5, 7, 9, 10], LYD = [0, 2, 4, 6, 7, 9, 11]
const songs: Record<string, Song> = {
  calm: { bpm: 76, root: 60, scale: MAJ, chords: [0, 3, 4, 0], bass: 'x.......', arp: 'x.x.x.x.', lead: 0.12, insts: { arp: 'kalimba', lead: 'bell' } },
  bouncy: { bpm: 116, root: 60, scale: MAJ, chords: [0, 4, 5, 3], bass: 'x...x...', arp: '..x...x.', hat: '.x.x.x.x', kick: 'x...x...', lead: 0.22, insts: { arp: 'pluck', lead: 'marimba', hat: 'shaker' } },
  silly: { bpm: 126, root: 58, scale: LYD, chords: [0, 1, 0, 4], bass: 'x..x..x.', arp: '.x..x..x', snare: '..x...x.', lead: 0.2, insts: { arp: 'accordion', lead: 'pluck', snare: 'wood' } },
  sneaky: { bpm: 96, root: 57, scale: DOR, chords: [0, 0, 3, 4], bass: 'x.x..x..', arp: '......x.', hat: 'x.x.x.x.', lead: 0.14, insts: { arp: 'pluck', lead: 'marimba', hat: 'hat' } },
  dreamy: { bpm: 66, root: 62, scale: PENTA, chords: [0, 2, 1, 3], bass: 'x.......', arp: 'x..x..x.', lead: 0.16, insts: { arp: 'bell', lead: 'flute', bass: 'choir' } },
  sea: { bpm: 84, root: 57, scale: MAJ, chords: [0, 5, 3, 4], bass: 'x..x....', arp: 'x.xx.x..', hat: '....x...', lead: 0.12, insts: { arp: 'kalimba', lead: 'flute', hat: 'shaker' } },
  market: { bpm: 112, root: 62, scale: HIJAZ, chords: [0, 0, 1, 0], bass: 'x..x..x.', arp: '..x..x..', kick: 'x..x..x.', hat: '.xx.xx.x', lead: 0.24, insts: { arp: 'pluck', lead: 'flute', kick: 'darbuka', hat: 'hat' } },
  kitchen: { bpm: 108, root: 65, scale: MAJ, chords: [0, 5, 1, 4], bass: 'x.x.x.x.', arp: '...x...x', snare: '..x...x.', lead: 0.18, insts: { arp: 'organ', lead: 'marimba', snare: 'hat' } },
  parade: { bpm: 112, root: 60, scale: MAJ, chords: [0, 0, 3, 4], bass: 'x...x...', arp: 'x.x.x.x.', snare: 'x.xxx.x.', kick: 'x...x...', lead: 0.1, insts: { arp: 'marimba', lead: 'flute' } },
  night: { bpm: 60, root: 57, scale: MIN, chords: [0, 5, 3, 4], bass: 'x.......', arp: 'x...x...', lead: 0.12, insts: { arp: 'bell', lead: 'kalimba', bass: 'choir' } },
}
export const SONG_NAMES = Object.keys(songs)

let songTimer = 0, songGain: GainNode | null = null, wanted: Song | null = null
/** Background music: a recorded loop if the song has one, else quiet generated music that never quite repeats. Pass a name, your own `Song`, or null to stop. */
export function music(what: string | Song | null): void {
  wanted = typeof what === 'string' ? (songs[what] ? { track: what, ...songs[what] } : null) : what
  const song = wanted, name = song?.track
  if (loop && loop.name !== name) stopLoop()
  if (song && name && name in tracks && ensure()) {
    generate(null)
    if (loop) { loop.out.gain.setTargetAtTime(LOOP_GAIN * (song.level ?? 1), ctx!.currentTime, 0.3); return }
    void loadLoop(name).then(buf => { if (wanted === song && !loop) { if (buf) startLoop(name, buf, song.level ?? 1); else generate(song) } })
  } else generate(song)
}
/** The loops are all equally loud (see build-music.mjs). About 12 dB below the voices, and 8 dB less while somebody talks (see duck). */
const LOOP_GAIN = 0.5
const loops = new Map<string, Promise<AudioBuffer | null>>(), places = new Map<string, number>()
let loop: { name: string; src: AudioBufferSourceNode; out: GainNode; since: number } | null = null
function loadLoop(name: string): Promise<AudioBuffer | null> {
  let job = loops.get(name)
  if (!job) {
    for (const old of [...loops.keys()].slice(0, -1)) loops.delete(old)
    job = fetch(`${import.meta.env.BASE_URL}${trackFile(name)}`)
      .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then(b => ctx!.decodeAudioData(b))
      .catch(() => { loops.delete(name); return null })
    loops.set(name, job)
  }
  return job
}
function startLoop(name: string, buf: AudioBuffer, level: number): void {
  const c = ctx!, [from, to] = tracks[name], src = c.createBufferSource(), out = c.createGain(), place = places.get(name) ?? 0
  src.buffer = buf; src.loop = true; src.loopStart = from; src.loopEnd = to
  out.gain.value = 0.0001
  out.gain.setTargetAtTime(LOOP_GAIN * level, c.currentTime, place ? 0.5 : 0.12)
  src.connect(out).connect(musicBus)
  src.start(0, from + place)
  loop = { name, src, out, since: c.currentTime - place }
}
/** It fades, and next time it goes on from here. */
function stopLoop(): void {
  const { name, src, out, since } = loop!, [from, to] = tracks[name], t = ctx!.currentTime
  places.set(name, (t - since) % (to - from))
  out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(0, t, 0.2); src.stop(t + 1.5)
  loop = null
}
function generate(song: Song | null): void {
  clearInterval(songTimer)
  if (songGain && ctx) {
    const g = songGain
    g.gain.setTargetAtTime(0, ctx.currentTime, 0.2)
    setTimeout(() => g.disconnect(), 1500)
    songGain = null
  }
  if (!song || !ensure()) return
  const c = ctx!, out = c.createGain()
  // About 12 dB below the voices, and 8 dB less while somebody talks (see duck).
  out.gain.value = (song.vol ?? 1) * 0.95
  out.connect(musicBus); songGain = out
  const stepDur = 60 / song.bpm / 2
  const bar = song.steps ?? 8
  let step = 0, next = c.currentTime + 0.15, last = 4
  const deg = (d: number, oct = 0) => {
    const n = song.scale.length, o = Math.floor(d / n)
    return song.root + song.scale[((d % n) + n) % n] + 12 * (o + oct)
  }
  const on = (p: string | undefined, i: number) => p?.[i % p.length] === 'x'
  const I = song.insts ?? {}
  songTimer = window.setInterval(() => {
    if (c.state !== 'running') return
    if (next < c.currentTime) next = c.currentTime + 0.05
    while (next < c.currentTime + 0.25) {
      const i = step % bar, chord = song.chords[Math.floor(step / bar) % song.chords.length]
      if (on(song.bass, i)) play(I.bass ?? 'bass', hz(deg(chord, -1)), next, I.bass ? stepDur * 7 : undefined, 0.45, out)
      if (on(song.arp, i)) play(I.arp ?? 'kalimba', hz(deg(chord + [0, 2, 4, 2][Math.floor(i / 2) % 4])), next, stepDur * 1.6, 0.3, out)
      if (on(song.hat, i)) play(I.hat ?? 'hat', 440, next, undefined, 0.22, out)
      if (on(song.kick, i)) play(I.kick ?? 'kick', 110, next, undefined, 0.4, out)
      if (on(song.snare, i)) play(I.snare ?? 'snare', 330, next, undefined, 0.2, out)
      if (song.lead && Math.random() < song.lead * (i % 2 ? 0.6 : 1.3)) {
        last = Math.max(0, Math.min(9, last + Math.round(Math.random() * 4 - 2)))
        play(I.lead ?? 'bell', hz(deg(chord + last, last > 5 ? 0 : 1)), next, stepDur * 1.8, 0.24, out)
      }
      step++; next += stepDur
    }
  }, 60)
}
