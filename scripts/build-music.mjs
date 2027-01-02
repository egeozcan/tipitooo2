// Composes the background music: one seamless loop per entry of music.config.json -> public/audio/music/<name>.mp3 + src/audio/tracks.json.
//   node scripts/build-music.mjs [names…] [--dry]
// A song uses it through `track: '<name>'`; the built-in songs of the kit look for a track of their own name. Without one, the kit plays by itself.
// `shift` moves a piece by semitones where the composer missed the key and children's notes would rub against it.
// Takes are cached in .audio-cache. Every take is heard by an audio model; the best of up to three stays.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { ask, compose } from './tts.mjs'

const ROOT = resolve(import.meta.dirname, '..'), CACHE = join(ROOT, '.audio-cache'), OUT = join(ROOT, 'public/audio/music'), LIST = join(ROOT, 'src/audio/tracks.json')
for (const d of [CACHE, OUT]) mkdirSync(d, { recursive: true })
const config = JSON.parse(readFileSync(join(ROOT, 'scripts/music.config.json'), 'utf8'))
const names = process.argv.slice(2).filter(a => !a.startsWith('--')), todo = Object.keys(config).filter(n => !names.length || names.includes(n))
const TAKES = 3, GOOD = 7.8, RATE = 32000
/** Integrated loudness of every loop, and seconds of its own end and beginning around it, so that a decoder's padding does no harm. */
const LOUD = -20, EDGE = 0.15

const PROMPT = c => `Instrumental background music for a children's game, looped for minutes under spoken Turkish lines. Scene: ${c.brief}. ${c.bpm} bpm, ${c.key}, simple harmony, steady tempo. Starts at once without an intro, keeps the same small ensemble and the same loudness from beginning to end, no build-up, no breakdown, no ending. Small acoustic ensemble, warm soft sound, no piercing high notes, leaves room for speech. No vocals, no humming lyrics, no sound effects.`
const JUDGE = c => `Background music for a game for children from 4 years, looped for minutes under spoken lines. Brief: ${c.brief}.
You are a strict music supervisor for children's television. Listen to all of it. Answer with JSON only:
{"heard":"instruments, melody, mood in one sentence","fits":0-10,"charm":0-10,"quality":0-10,"pleasant_for_5_minutes":0-10,"vocals":true|false,"spooky_or_sad":true|false,"worst":"the worst thing about it"}`

const pcm = (file, rate, filter = 'anull') => {
  const b = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-af', filter, '-f', 'f32le', '-ac', '1', '-ar', String(rate), '-'], { maxBuffer: 1 << 28 })
  return new Float32Array(b.buffer, b.byteOffset, b.length / 4)
}
function loudness(file) {
  const r = execFileSync('sh', ['-c', `ffmpeg -nostats -i "$1" -af ebur128 -f null - 2>&1`, '-', file], { maxBuffer: 1 << 26 }).toString()
  return Number(/I:\s+(-?[\d.]+) LUFS/.exec(r.slice(r.lastIndexOf('Summary')))[1])
}

// ------------------------------------------------------------------ where it can be joined
/** In-place FFT of a power of two. */
function fft(re, im) {
  const n = re.length
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]] } }
  for (let len = 2; len <= n; len <<= 1) {
    const w = (-2 * Math.PI) / len
    for (let i = 0; i < n; i += len) for (let k = 0; k < len / 2; k++) {
      const c = Math.cos(w * k), s = Math.sin(w * k), a = i + k, b = a + len / 2, x = re[b] * c - im[b] * s, y = re[b] * s + im[b] * c
      re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y
    }
  }
}
const HOP = 0.02, LOW = 16000, BANDS = 24
/** Loudness in 24 bands of pitch, every 20 ms. */
function picture(x) {
  const n = 1024, hop = LOW * HOP, count = Math.floor((x.length - n) / hop), out = new Float32Array(count * BANDS)
  const edges = Array.from({ length: BANDS + 1 }, (_, i) => Math.round((70 * (6500 / 70) ** (i / BANDS) * n) / LOW)).map((e, i) => e + i * 0)
  for (let f = 0; f < count; f++) {
    const re = new Float64Array(n), im = new Float64Array(n)
    for (let i = 0; i < n; i++) re[i] = x[f * hop + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n))
    fft(re, im)
    for (let b = 0; b < BANDS; b++) { let e = 1e-7; for (let k = edges[b]; k < Math.max(edges[b] + 1, edges[b + 1]); k++) e += re[k] ** 2 + im[k] ** 2; out[f * BANDS + b] = Math.log10(e) }
  }
  return { out, count }
}
/** The two places a and b that sound most alike for four seconds, so that the music can jump from b back to a. */
function findLoop(file) {
  const x = pcm(file, LOW), { out, count } = picture(x), W = 4 / HOP
  const mean = new Float32Array(BANDS); for (let i = 0; i < out.length; i++) mean[i % BANDS] += out[i] / count
  for (let i = 0; i < out.length; i++) out[i] -= mean[i % BANDS]
  // Everything after the last loud moment is the ending.
  const level = f => { let s = 0; for (let b = 0; b < BANDS; b++) s += out[f * BANDS + b]; return s / BANDS }
  let end = count - 1; while (end > 0 && level(end) < -0.6) end--
  end -= 3 / HOP
  const like = (a, b, step) => {
    let ab = 0, aa = 0, bb = 0
    for (let f = -W / 4; f < W * 0.75; f += step) for (let k = 0; k < BANDS; k++) { const p = out[(a + f) * BANDS + k], q = out[(b + f) * BANDS + k]; ab += p * q; aa += p * p; bb += q * q }
    return ab / Math.sqrt(aa * bb + 1e-9)
  }
  const first = 1.2 / HOP, longest = 72 / HOP, top = []
  for (const shortest of [40, 24, 14]) {
    for (let a = first; a < Math.min(first + 26 / HOP, end); a += 4) for (let b = a + shortest / HOP; b < Math.min(a + longest, end - W * 0.75); b += 4) {
      const s = like(a, b, 10)
      if (top.length < 40 || s > top.at(-1).s) { top.push({ a, b, s }); top.sort((p, q) => q.s - p.s); top.length = Math.min(40, top.length) }
    }
    if (top[0]?.s > 0.8) break
  }
  let best = { s: -1 }
  for (const t of top.slice(0, 12)) for (let d = -5; d <= 5; d++) { const s = like(t.a, t.b + d, 2); if (s > best.s) best = { a: t.a, b: t.b + d, s } }
  // To the sample: the waves themselves have to lie on each other.
  const A = Math.round(best.a * HOP * LOW), B = Math.round(best.b * HOP * LOW), N = LOW * 0.6
  let shift = 0, peak = -Infinity
  for (let d = -400; d <= 400; d++) { let s = 0; for (let i = 0; i < N; i += 2) s += x[A + i] * x[B + d + i]; if (s > peak) { peak = s; shift = d } }
  return { from: A / LOW, to: (B + shift) / LOW, alike: best.s }
}
/** Below this nobody would call the join clean. Then the whole piece plays to its end and begins again. */
const CLEAN = 0.86
/** Cuts the loop out; its last third of a second fades into what comes before the beginning. */
function cutLoop(file, { from, to, alike }, out, shift = 0) {
  const gain = LOUD - loudness(file)
  const x = pcm(file, RATE, `${shift ? `rubberband=pitch=${2 ** (shift / 12)},` : ''}highpass=f=55,equalizer=f=2300:t=q:w=0.7:g=-3,volume=${gain.toFixed(2)}dB,alimiter=limit=0.8:level=false`)
  if (alike < CLEAN) {
    let a = 0, b = x.length - 1
    while (Math.abs(x[a]) < 0.004) a++
    while (Math.abs(x[b]) < 0.004) b--
    from = a / RATE; to = Math.min(b / RATE + 0.5, x.length / RATE)
    // Long enough: it may end where it is quietest, between two phrases.
    if (to - from > 100) {
      let calm = Infinity
      for (let t = from + 70; t < from + 99; t += 0.1) { let e = 0; for (let i = 0; i < RATE; i += 7) e += x[Math.round(t * RATE) + i] ** 2; if (e < calm) { calm = e; to = t + 1 } }
    }
    const last = 2.5 * RATE, e = Math.round(to * RATE)
    for (let i = 0; i < last; i++) x[e - 1 - i] *= i / last
  }
  const a = Math.round(from * RATE), n = Math.round((to - from) * RATE), fade = Math.round(0.33 * RATE), edge = Math.round(EDGE * RATE), loop = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const t = i - (n - fade)
    loop[i] = t < 0 || alike < CLEAN ? x[a + i] : x[a + i] * Math.cos(((t / fade) * Math.PI) / 2) + x[a + i - n] * Math.sin(((t / fade) * Math.PI) / 2)
  }
  const all = new Float32Array(n + 2 * edge)
  for (let i = 0; i < all.length; i++) all[i] = loop[(((i - edge) % n) + n) % n]
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'f32le', '-ac', '1', '-ar', String(RATE), '-i', '-', '-b:a', '64k', out], { input: Buffer.from(all.buffer) })
  return n / RATE
}

// ------------------------------------------------------------------ all of them
const tracks = existsSync(LIST) ? JSON.parse(readFileSync(LIST, 'utf8')) : {}
async function build(name) {
  const c = config[name], key = createHash('sha1').update(PROMPT(c)).digest('hex').slice(0, 16)
  let best = null
  for (let take = 1; take <= TAKES && !(best?.score >= GOOD); take++) {
    const file = join(CACHE, `${key}-${take}.music`)
    if (!existsSync(file)) { if (process.argv.includes('--dry')) { console.log(`${name}: to compose`); return } writeFileSync(file, await compose(PROMPT(c))) }
    if (!existsSync(file + '.json')) {
      const r = await ask(readFileSync(file), JUDGE(c)), loop = findLoop(file)
      writeFileSync(file + '.json', JSON.stringify({ name, ...r, loop }))
    }
    const r = JSON.parse(readFileSync(file + '.json', 'utf8'))
    r.score = (r.fits + r.charm + r.quality + 2 * r.pleasant_for_5_minutes) / 5 - (r.vocals ? 5 : 0) - (r.spooky_or_sad ? 3 : 0) + (r.loop.alike >= CLEAN ? 0.3 : 0) || 0
    if (!best || r.score > best.score) best = { ...r, file, take }
  }
  const sec = cutLoop(best.file, best.loop, join(OUT, name + '.mp3'), c.shift)
  tracks[name] = [EDGE, +(EDGE + sec).toFixed(4)]
  console.log(`${name}: take ${best.take}, score ${best.score.toFixed(1)}, loop ${sec.toFixed(1)} s (alike ${best.loop.alike.toFixed(2)}): ${best.heard} Worst: ${best.worst}`)
}
const queue = [...todo]
await Promise.all([0, 1, 2].map(async () => { for (let n; (n = queue.shift());) await build(n).catch(e => console.log(`${n} failed: ${e.message}`)) }))
if (!process.argv.includes('--dry')) writeFileSync(LIST, JSON.stringify(Object.fromEntries(Object.entries(tracks).sort(([a], [b]) => (a < b ? -1 : 1))), null, 1) + '\n')
