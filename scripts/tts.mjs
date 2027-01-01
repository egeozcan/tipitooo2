// Turkish speech and sound effects through fal.ai, for the build-time audio scripts.
//
//   import { tts, sfx } from './tts.mjs'
//   await tts('Hadi, çek bakalım!')                                        -> Buffer (WAV)
//   await tts('Kim o?', { role: 'giant', style: 'slow, deep, deadpan' })   -> Buffer (WAV)
//   await hear(wav)                                                        -> what was understood
//   await sfx('cartoon pop', 1)                                            -> Buffer (MP3)
//   await compose('lazy marimba tune, 84 bpm, instrumental')              -> Buffer (MP3), about two minutes
//   await ask(audio, 'question; answer with JSON only')                    -> what an audio model answers
//
// Voices live in voice.config.json. `style` is a short English acting note that
// fills "{style}" in the role's params; without one the role's defaultStyle is used.
// Requests go through curl because Node's fetch ignores HTTPS_PROXY by default; the
// proxy adds the fal credentials. Roles with pitch != 1 also need ffmpeg.
import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'

const config = JSON.parse(readFileSync(new URL('./voice.config.json', import.meta.url), 'utf8'))

const SFX_MODEL = 'fal-ai/elevenlabs/sound-effects/v3'
const MUSIC_MODEL = 'google/lyria-4'
const HEAR_MODEL = 'fal-ai/elevenlabs/speech-to-text/scribe-v2'
const ASK_MODEL = ['openrouter/router/audio', 'google/gemini-3.1-pro-preview']
const ATTEMPTS = 5
const REQUEST_TIMEOUT_S = 120
const DOWNLOAD_TIMEOUT_S = 60

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function run(command, args, input) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ['pipe', 'pipe', 'pipe'] })
    const out = []
    let err = ''
    child.stdout.on('data', (chunk) => out.push(chunk))
    child.stderr.on('data', (chunk) => (err += chunk))
    child.stdin.on('error', () => {}) // the exit code reports a child that stopped reading
    child.on('error', reject)
    child.on('close', (code) => {
      if (code === 0) resolve({ out: Buffer.concat(out), err })
      else reject(new Error(`${command} exited with ${code}: ${err.trim()}`))
    })
    child.stdin.end(input)
  })
}

/** One HTTP request, retried with backoff on 408, 429, 5xx and network errors. */
async function request(url, { json, timeout }) {
  const args = ['-sS', '-m', String(timeout), '-w', '%{stderr}%{http_code}', url]
  if (json) args.push('-H', 'content-type: application/json', '--data-binary', '@-')
  let lastError
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    if (attempt) await sleep(1000 * 2 ** (attempt - 1) + Math.random() * 500)
    let answer
    try {
      answer = await run('curl', args, json && JSON.stringify(json))
    } catch (error) {
      lastError = error // no HTTP answer: network failure or timeout
      continue
    }
    const status = Number(answer.err.slice(-3))
    const body = answer.out
    if (status >= 200 && status < 300 && body.length) return body
    lastError = new Error(`${url} answered ${status}: ${body.toString().slice(0, 300)}`)
    if (status >= 400 && status < 500 && status !== 408 && status !== 429) break
  }
  throw lastError
}

async function generate(model, body, audioPath) {
  const answer = JSON.parse(await request(`https://fal.run/${model}`, { json: body, timeout: REQUEST_TIMEOUT_S }))
  const url = audioPath.split('.').reduce((value, key) => value?.[key], answer)
  if (!url) throw new Error(`${model} returned no ${audioPath}`)
  return request(url, { timeout: DOWNLOAD_TIMEOUT_S })
}

const fill = (value, style) =>
  typeof value === 'string'
    ? value.replaceAll('{style}', () => style)
    : value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, fill(item, style)]))
      : value

/** Moves pitch and formants together and keeps the tempo. */
async function shiftPitch(audio, pitch) {
  const filter = `aresample=48000,asetrate=${Math.round(48000 * pitch)},aresample=24000,atempo=${1 / pitch}`
  const args = ['-v', 'error', '-i', 'pipe:0', '-af', filter, '-ac', '1', '-f', 's16le', 'pipe:1']
  const { out: samples } = await run('ffmpeg', args, audio)
  // ffmpeg cannot write the sizes in a WAV header to a pipe, so the header is made here.
  const header = Buffer.alloc(44)
  header.write('RIFF', 0)
  header.writeUInt32LE(36 + samples.length, 4)
  header.write('WAVEfmt ', 8)
  header.writeUInt32LE(16, 16)
  header.writeUInt16LE(1, 20) // PCM
  header.writeUInt16LE(1, 22) // mono
  header.writeUInt32LE(24000, 24)
  header.writeUInt32LE(48000, 28)
  header.writeUInt16LE(2, 32)
  header.writeUInt16LE(16, 34)
  header.write('data', 36)
  header.writeUInt32LE(samples.length, 40)
  return Buffer.concat([header, samples])
}

export async function tts(text, { role = 'tipi', style = '' } = {}) {
  const voice = config.roles[role]
  if (!voice) throw new Error(`Unknown voice role "${role}"; use one of ${Object.keys(config.roles).join(', ')}`)
  const note = style.trim().replace(/\.+$/, '') || voice.defaultStyle
  const body = { ...fill(voice.params, note), [voice.textField]: text }
  const audio = await generate(voice.model, body, voice.audioPath)
  return voice.pitch && voice.pitch !== 1 ? shiftPitch(audio, voice.pitch) : audio
}

/** What a speech recogniser understands in a WAV recording. Noises come back in [brackets]. */
export async function hear(wav) {
  const body = { audio_url: `data:audio/wav;base64,${wav.toString('base64')}`, language_code: 'tur', tag_audio_events: true, diarize: false }
  return JSON.parse(await request(`https://fal.run/${HEAR_MODEL}`, { json: body, timeout: REQUEST_TIMEOUT_S })).text ?? ''
}

/** seconds: up to 30. The model makes nothing shorter than half a second. */
export function sfx(prompt, seconds) {
  return generate(SFX_MODEL, { text: prompt, duration_seconds: Math.max(0.5, seconds), prompt_influence: 0.5 }, 'audio.url')
}

/** A piece of music of about two minutes. */
export const compose = prompt => generate(MUSIC_MODEL, { prompt }, 'audio.url')

/** Lets a model listen to a recording and answer a question about it with a JSON object. */
export async function ask(audio, question) {
  // Half a second of silence around it, so that very short sounds are not lost.
  const { out } = await run('ffmpeg', ['-v', 'error', '-i', 'pipe:0', '-af', 'adelay=300,apad=pad_dur=0.5', '-ac', '1', '-b:a', '96k', '-f', 'mp3', 'pipe:1'], audio)
  const body = { model: ASK_MODEL[1], audio_url: `data:audio/mpeg;base64,${out.toString('base64')}`, prompt: question, temperature: 0.2, max_tokens: 4000, reasoning: true }
  for (let attempt = 0; attempt < 3; attempt++) {
    const answer = JSON.parse(await request(`https://fal.run/${ASK_MODEL[0]}`, { json: body, timeout: REQUEST_TIMEOUT_S })).output ?? ''
    try { return JSON.parse(/\{.*\}/s.exec(answer)[0]) } catch { /* not JSON: once more */ }
  }
  return {}
}
