// Writes down what a game sounds like while it is played: voices, music and effects together, as the child hears them.
//   node scripts/record-sound.mjs <id> <out.wav> [--sec 60] [--seed 1] [--only voice|music|sfx] [--judge]
// The sound is rendered offline, in step with the test clock, so a busy machine cannot make it stutter.
// --judge lets an audio model (see tts.mjs) say what it thinks of the mix.
import { readFileSync, writeFileSync } from 'node:fs'
import { open, shutdown } from './lib/harness.mjs'

const args = process.argv.slice(2), opt = (n, d) => (args.includes(n) ? Number(args[args.indexOf(n) + 1]) : d)
const [id, out] = args, SEC = opt('--sec', 60), seed = opt('--seed', 1), only = args.includes('--only') ? args[args.indexOf('--only') + 1] : ''

/** Runs in the page before anything else: an offline context instead of the loudspeaker, and timers that follow the test clock. */
function virtualSound({ sec }) {
  const RATE = 48000, FRAME = RATE / 30, V = (window.__sound = { n: 0, lines: [] })
  const real = { setTimeout: window.setTimeout.bind(window), resume: OfflineAudioContext.prototype.resume }
  const ctx = new OfflineAudioContext(1, RATE * sec, RATE)
  Object.defineProperty(ctx, 'state', { get: () => 'running' })
  ctx.resume = async () => {}
  window.AudioContext = function () { return ctx }
  let timers = [], next = 1e6, on = false
  const plain = { setTimeout: window.setTimeout, clearTimeout: window.clearTimeout, setInterval: window.setInterval, clearInterval: window.clearInterval }
  const time = () => V.n / 30
  const add = every => (fn, ms = 0, ...a) => {
    if (!on) return every ? plain.setInterval.call(window, fn, ms, ...a) : plain.setTimeout.call(window, fn, ms, ...a)
    timers.push({ id: ++next, at: time() + ms / 1000, every: every ? Math.max(0.01, ms / 1000) : 0, run: () => fn(...a) })
    return next
  }
  window.setTimeout = add(false); window.setInterval = add(true)
  window.clearTimeout = window.clearInterval = i => { plain.clearTimeout.call(window, i); timers = timers.filter(t => t.id !== i) }
  const stopAt = n => ctx.suspend((n * FRAME) / RATE)
  let arrived = stopAt(1)
  V.take = () => { on = true }
  V.start = async () => {
    V.done = ctx.startRendering()
    await arrived; V.n = 1
    const T = window.__tipi, advance = T.advance
    T.advance = async ms => {
      for (let t = 0; t < ms - 0.01; t += 1000 / 30) {
        if (V.n + 1 >= sec * 30) return
        for (const x of [...timers]) if (timers.includes(x) && x.at <= time()) { if (x.every) x.at += x.every; else timers = timers.filter(y => y !== x); x.run() }
        await advance(1000 / 30)
        arrived = stopAt(V.n + 1)
        await real.resume.call(ctx)
        await arrived; V.n++
      }
    }
  }
  V.finish = async () => {
    await real.resume.call(ctx)
    const d = (await V.done).getChannelData(0), pcm = new Int16Array(d.length)
    let peak = 0
    for (let i = 0; i < d.length; i++) { peak = Math.max(peak, Math.abs(d[i])); pcm[i] = Math.max(-1, Math.min(1, d[i])) * 32767 }
    let s = ''; const b = new Uint8Array(pcm.buffer)
    for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768))
    return { peak, data: btoa(s) }
  }
}

const t = await open(id, {
  seed, prepare: async page => {
    await page.addInitScript(virtualSound, { sec: SEC })
    // Alone, the music plays at its full level: nobody talks.
    if (only === 'music') await page.addInitScript(() => localStorage.setItem('tipitooo:settings', JSON.stringify({ sound: true, music: true, voice: false, captions: true })))
    await page.route('**/src/kit/audio.ts*', async route => {
      const r = await route.fetch(), body = await r.text()
      await route.fulfill({ response: r, body: body.replace(/has\((['"])dev\1\)/, 'has("silent")').replace(/\[\s*sfxBus,\s*musicGate,\s*voiceBus\s*\]/, only ? `[${{ voice: 'voiceBus', music: 'musicGate', sfx: 'sfxBus' }[only]}]` : '$&') })
    })
  },
})
// The pack has to be there before time begins.
await t.page.evaluate(async id => { const a = await import('/src/kit/audio.ts'); a.unlock(); await a.loadPack(id); await a.loadPack('shared') }, id)
// Once more from the door, now that everything is loaded and the timers are ours.
await t.page.evaluate(() => { window.__sound.take(); location.hash = '' })
await t.page.waitForFunction(() => !window.__tipi)
await t.page.evaluate(id => { location.hash = id }, id)
await t.page.waitForFunction(() => window.__tipi)
await t.page.evaluate(() => window.__sound.start())
const n = () => t.page.evaluate(() => window.__sound.n)
// A child usually lets Tipi finish.
const listen = async () => { for (let i = 0; i < 25 && await t.page.evaluate(() => window.__tipi?.g.isTalking); i++) await t.advance(200) }
await listen()
while ((await n()) < SEC * 30 - 2) {
  const s = await t.state(), m = s && !s.finished ? await t.move() : null
  if (m) { await t.do(m); await t.advance(500) } else await t.advance(400)
  await listen()
  if (!s) break
}
const said = (await t.state())?.said ?? [], { peak, data } = await t.page.evaluate(() => window.__sound.finish())
await shutdown()
const pcm = Buffer.from(data, 'base64'), head = Buffer.alloc(44)
head.write('RIFF', 0); head.writeUInt32LE(36 + pcm.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(1, 22)
head.writeUInt32LE(48000, 24); head.writeUInt32LE(96000, 28); head.writeUInt16LE(2, 32); head.writeUInt16LE(16, 34); head.write('data', 36); head.writeUInt32LE(pcm.length, 40)
writeFileSync(out, Buffer.concat([head, pcm]))
console.log(`${id}: ${SEC} s, peak ${peak.toFixed(2)}, ${said.length} lines: ${said.join(' / ')}`)
if (args.includes('--judge')) {
  const { ask } = await import('./tts.mjs')
  console.log(JSON.stringify(await ask(readFileSync(out), `This is the whole sound of a Turkish game for children from 4 years while it is being played: a narrator, character voices, background music and sound effects. These lines are spoken: ${said.map(s => `"${s}"`).join(' ')}
You are a sound director for children's television. Listen to all of it. Judge strictly:
- voices: is every line easy to understand over music and effects? Which ones are not?
- music: what is it like, does it suit small children, would it get on one's nerves after five minutes, are there wrong or ugly notes, does the rhythm stumble?
- effects: is anything too loud, harsh, frightening or annoying? At what second?
- balance: what is too loud or too quiet?
Answer with JSON only: {"voices":0-10,"music":0-10,"effects":0-10,"balance":0-10,"music_description":"...","problems":["second: what", ...]}`), null, 1))
}
process.exit(0)
