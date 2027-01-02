// Records what is missing and packs it: one mp3 per game (public/audio/<id>.mp3) plus src/audio/manifest.json.
//   node scripts/build-audio.mjs [ids…] [--lines-only] [--dry]     (default: every game and `shared`)
// Single recordings are cached in .audio-cache, so only new or changed lines cost anything.
// Every spoken take is transcribed and compared with the text. A mismatch is heard by a second model and recorded again if
// that one does not understand it either. Every sound is heard by that model, too: does it fit its description, is it
// pleasant? The best take stays, and whatever never was good is listed at the end for a human ear.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..'), CACHE = join(ROOT, '.audio-cache'), OUT = join(ROOT, 'public/audio'), RATE = 44100
const args = process.argv.slice(2), dry = args.includes('--dry'), linesOnly = args.includes('--lines-only')
const wanted = args.filter(a => !a.startsWith('--'))
for (const d of [CACHE, OUT]) mkdirSync(d, { recursive: true })
const config = existsSync(join(ROOT, 'scripts/voice.config.json')) ? readFileSync(join(ROOT, 'scripts/voice.config.json'), 'utf8') : ''
const roleKey = config ? JSON.parse(config).roles : {}

// ------------------------------------------------------------------ what to record
const gamesDir = join(ROOT, 'src/games')
const ids = readdirSync(gamesDir, { withFileTypes: true }).filter(d => d.isDirectory() && !d.name.startsWith('_') && existsSync(join(gamesDir, d.name, 'meta.ts'))).map(d => d.name)
const strings = v => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : [])
const plan = {}
{
  const { SHARED } = await import(join(ROOT, 'src/shared-lines.ts'))
  const titles = ids.map(id => /\btitle:\s*(['"`])((?:\\.|(?!\1).)*)\1/.exec(readFileSync(join(gamesDir, id, 'meta.ts'), 'utf8'))?.[2].replace(/\\(.)/g, '$1')).filter(Boolean)
  plan.shared = { lines: [...new Set([...strings(SHARED), ...titles])].map(text => ({ text, role: 'tipi', style: '' })), sounds: {} }
}
for (const id of ids) {
  const mod = await import(join(gamesDir, id, 'lines.ts')), sounds = join(gamesDir, id, 'sounds.json'), lines = []
  for (const [who, part] of Object.entries(mod.L)) for (const text of strings(part)) lines.push({ text, role: mod.CAST?.[who]?.voice ?? 'tipi', style: mod.CAST?.[who]?.style ?? '' })
  plan[id] = { lines, sounds: existsSync(sounds) ? JSON.parse(readFileSync(sounds, 'utf8')) : {} }
}
const todo = Object.keys(plan).filter(id => !wanted.length || wanted.includes(id))
const key = o => createHash('sha1').update(JSON.stringify(o)).digest('hex').slice(0, 16)
const jobs = todo.flatMap(id => [
  ...plan[id].lines.map(l => ({ id, kind: 'line', ...l, file: join(CACHE, key(['v', l, roleKey[l.role]]) + '.bin') })),
  ...(linesOnly ? [] : Object.entries(plan[id].sounds)).map(([name, s]) => ({ id, kind: 'sound', name, prompt: s.prompt, sec: s.sec, file: join(CACHE, key(['s', s.prompt, s.sec]) + '.bin') })),
])
const missing = jobs.filter(j => !existsSync(j.file))
console.log(`${jobs.length} clips in ${todo.length} packs, ${missing.length} to record (${missing.filter(j => j.kind === 'line').reduce((n, j) => n + j.text.length, 0)} characters, ${missing.filter(j => j.kind === 'sound').length} sounds)`)
if (dry) process.exit(0)

// ------------------------------------------------------------------ record
const TAKES = 5
/** Letters only, long vowels shortened ("Ayyy" = "Ay"), spaces dropped: what counts is what was said. */
const plain = s => s.toLocaleLowerCase('tr').replace(/\[[^\]]*\]|\([^)]*\)/g, '').replace(/[âîû]/g, c => ({ â: 'a', î: 'i', û: 'u' })[c]).replace(/[^a-zçğıöşü]/g, '').replace(/(.)\1+/g, '$1')
/** 0 = the same text; otherwise the share of letters that differ. */
function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let k = 1; k <= b.length; k++) next[k] = Math.min(next[k - 1] + 1, row[k] + 1, row[k - 1] + (a[i - 1] === b[k - 1] ? 0 : 1))
    row = next
  }
  return row[b.length] / Math.max(1, a.length)
}
async function recordLine(j, { tts, hear, ask }) {
  let best = null
  for (let take = 1; take <= TAKES && best?.off !== 0; take++) {
    const audio = await tts(j.text, { role: j.role, style: j.style }), heard = await hear(audio)
    let off = distance(plain(j.text), plain(heard))
    // Rare words, throat clearing and laughs are often misheard although they are right.
    if (off || /\[/.test(heard)) off = (await ask(audio, SAID(j.text))).ok === true ? 0 : off + 0.05
    if (!best || off < best.off) best = { audio, heard, off, take }
  }
  writeFileSync(j.file, best.audio)
  writeFileSync(j.file + '.json', JSON.stringify({ text: j.text, heard: best.heard, off: best.off, takes: best.take }))
}
const SAID = text => `This is a cartoon voice for a Turkish children's game. The script says exactly: "${text}"
Listen to what is really said, in Turkish. First write down verbatim what you hear, then compare with the script. Sighs, laughs, throat clearing and drawn-out vowels are fine. A wrong, missing, added or unintelligible word is not fine, and neither is a wrong vowel (for example u heard as ö).
Answer with JSON only: {"heard":"...","ok":true|false}`
const FITS = prompt => `This is a sound effect for a Turkish game for children from 4 years. It should be: "${prompt}"
Listen and describe in at most 12 words what you really hear. Then judge: does it fit the description well enough that a child takes it for that, and is it pleasant (not harsh, scary or distorted, no intelligible speech, no music that was not asked for)?
Answer with JSON only: {"heard":"...","fits":0-10,"pleasant":0-10}`
/** Good enough to stop at once. */
const GOOD = 8
async function recordSound(j, { sfx, ask }) {
  let best = null
  for (let take = 1; take <= TAKES && !(best?.score >= GOOD); take++) {
    const audio = await sfx(j.prompt, j.sec), { heard, fits = 0, pleasant = 0 } = await ask(audio, FITS(j.prompt)), score = Math.min(fits, pleasant + 1)
    if (!best || score > best.score) best = { audio, heard, score, take }
  }
  writeFileSync(j.file, best.audio)
  writeFileSync(j.file + '.json', JSON.stringify({ name: j.name, prompt: j.prompt, heard: best.heard, score: best.score, takes: best.take }))
}
const failed = []
if (missing.length) {
  const models = await import('./tts.mjs')
  let next = 0, done = 0
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (next < missing.length) {
      const j = missing[next++]
      try { await (j.kind === 'line' ? recordLine : recordSound)(j, models) }
      catch (e) { failed.push(j); console.error(`  failed: ${j.text ?? j.name}: ${e.message}`) }
      if (++done % 40 === 0 || done === missing.length) console.log(`  ${done}/${missing.length}`)
    }
  }))
}

// ------------------------------------------------------------------ pack
const LINE = 0.136, SOUND = 0.095, EAR = 0.77
/** What the ear gets from a small loudspeaker: little below 300 Hz, a bit more above 1.5 kHz. A growling giant needs more level than a piping mouse. */
function heard(x, high = 1.6, rest = 1) {
  const y = new Float32Array(x.length), a = Math.exp(-2 * Math.PI * 300 / RATE), b = Math.exp(-2 * Math.PI * 1500 / RATE)
  let low = 0, low2 = 0, mid = 0
  for (let i = 0; i < x.length; i++) {
    low = x[i] * (1 - a) + low * a
    const h = x[i] - low
    low2 = h * (1 - a) + low2 * a
    const k = h - low2
    mid = k * (1 - b) + mid * b
    y[i] = mid * rest + (k - mid) * high
  }
  return y
}
/** Decode, cut silence at both ends, bring to the same loudness. */
function clip(j) {
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', j.file, '-f', 'f32le', '-ac', '1', '-ar', String(RATE), '-'], { maxBuffer: 1 << 28 })
  const pcm = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength))
  const win = Math.round(RATE * 0.01), level = []
  for (let i = 0; i < pcm.length; i += win) { let s = 0; for (let k = i; k < Math.min(pcm.length, i + win); k++) s += pcm[k] ** 2; level.push(Math.sqrt(s / win)) }
  const top = Math.max(...level), gate = Math.max(0.0016, top * 0.018)
  let a = level.findIndex(v => v > gate), b = level.findLastIndex(v => v > gate)
  if (a < 0) return null
  a = Math.max(0, a - 2) * win; b = Math.min(pcm.length, (b + 8) * win)
  const cut = pcm.slice(a, b), line = j.kind === 'line', size = x => Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length)
  // Dark voices get some air, or their consonants drown.
  const dark = line ? Math.min(1.3, Math.max(0, 0.8 - size(heard(cut)) / size(cut)) * 6) : 0
  if (dark) { const air = heard(cut, 1, 0); for (let i = 0; i < cut.length; i++) cut[i] += air[i] * dark }
  // Loudness of the parts where something is heard: once as measuring devices weigh it, once as a tablet gives it.
  const loudness = x => {
    const e = []
    for (let i = 0; i < x.length; i += win) { let s = 0; for (let k = i; k < Math.min(x.length, i + win); k++) s += x[k] ** 2; e.push(s / win) }
    const most = Math.max(...e), list = e.filter(v => v > most * 0.0144)
    return Math.sqrt(list.reduce((s, v) => s + v, 0) / list.length)
  }
  const air = heard(cut, 1, 0), k = loudness(cut.map((v, i) => v + air[i] * 0.58)), ear = loudness(heard(cut)), flat = loudness(cut)
  let peak = 0; for (const v of cut) peak = Math.max(peak, Math.abs(v))
  const limit = (v, a, b) => Math.min(b, Math.max(a, v))
  const want = line ? (LINE / k) * limit((k / ear) * EAR, 0.84, 1.3) : limit(SOUND / ear, 0.06 / flat, 0.156 / flat)
  if (process.env.LEVELS) console.log('LEVEL', j.kind, (ear / k).toFixed(3), (20 * Math.log10(want * flat / (line ? 0.13 : 0.12))).toFixed(1), j.text ?? j.prompt)
  const gain = Math.min(want, 0.95 / peak * (line ? 1.7 : 1.35)), fade = Math.round(RATE * 0.006)
  for (let i = 0; i < cut.length; i++) {
    const v = cut[i] * gain * Math.min(1, i / fade, (cut.length - 1 - i) / (fade * 4))
    cut[i] = Math.tanh(v * 1.05) // soft limit instead of clipping
  }
  return cut
}
const manifestPath = join(ROOT, 'src/audio/manifest.json')
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')), GAP = Math.round(RATE * 0.28)
for (const k of Object.keys(manifest)) if (!plan[k]) delete manifest[k]
const odd = []
for (const id of todo) {
  const pack = { file: `${id}.mp3`, lines: {}, sounds: {} }, parts = [new Float32Array(GAP)]
  let at = GAP
  for (const j of jobs.filter(j => j.id === id)) {
    if (!existsSync(j.file)) continue
    const c = clip(j), note = existsSync(j.file + '.json') ? JSON.parse(readFileSync(j.file + '.json', 'utf8')) : null
    if (note?.off) odd.push(`${id}: "${j.text}" was understood as "${note.heard}" (${j.file.split('/').pop()})`)
    if (note?.score < 6) odd.push(`${id}: sound ${j.name} (${note.score}/10) is "${note.heard}" instead of "${j.prompt}" (${j.file.split('/').pop()})`)
    if (!c) { odd.push(`${id}: silent: ${j.text ?? j.name}`); continue }
    const sec = c.length / RATE
    if (j.kind === 'line' && (sec > 1.6 + j.text.length * 0.16 || sec < 0.18 + j.text.length * 0.028)) odd.push(`${id}: ${sec.toFixed(1)} s for "${j.text}" (${j.file.split('/').pop()})`)
    ;(j.kind === 'line' ? pack.lines : pack.sounds)[j.kind === 'line' ? j.text : j.name] = [+(at / RATE).toFixed(3), +sec.toFixed(3)]
    parts.push(c, new Float32Array(GAP)); at += c.length + GAP
  }
  const all = new Float32Array(at); let o = 0
  for (const p of parts) { all.set(p, o); o += p.length }
  if (!Object.keys(pack.lines).length && !Object.keys(pack.sounds).length) continue
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'f32le', '-ac', '1', '-ar', String(RATE), '-i', '-', '-b:a', '64k', join(OUT, pack.file)], { input: Buffer.from(all.buffer) })
  // The address changes with the content, so that no cache ever mixes old sound with a new table.
  pack.file += '?' + key([...all.slice(0, 1), at, pack.lines, pack.sounds]).slice(0, 8)
  manifest[id] = pack
  console.log(`  ${id}: ${Object.keys(pack.lines).length} lines, ${Object.keys(pack.sounds).length} sounds, ${(at / RATE).toFixed(0)} s`)
}
writeFileSync(manifestPath, JSON.stringify(manifest, null, 1) + '\n')
if (odd.length) console.log('Listen to these:\n  ' + odd.join('\n  '))
if (failed.length) { console.error(`${failed.length} recordings failed; run again`); process.exit(1) }
