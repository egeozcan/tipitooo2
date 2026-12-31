import { audioOff, duck, hasLine, lineSeconds, playLine } from './audio'
import { settings } from './store'

/** Tipi's voice: a recorded clip when there is one, else the device's Turkish voice, else just the caption. */
const synth: SpeechSynthesis | null = typeof speechSynthesis === 'undefined' ? null : speechSynthesis
let voice: SpeechSynthesisVoice | null = null
function choose(): void {
  const all = (synth?.getVoices() ?? []).filter(v => /^tr/i.test(v.lang))
  const like = [/yelda/i, /emel/i, /google/i, /filiz/i, /natural|enhanced|premium/i]
  voice = like.map(r => all.find(v => r.test(v.name))).find(Boolean) ?? all[0] ?? null
}
if (synth) { choose(); synth.addEventListener?.('voiceschanged', choose) }

let turn = 0
let stopNow: (() => void) | null = null

/** How long a line roughly takes, in seconds. */
export const seconds = (pack: string, text: string): number => lineSeconds(pack, text) ?? 0.5 + text.length * 0.068

export function hush(): void {
  turn++
  stopNow?.(); stopNow = null
  try { synth?.cancel() } catch { /* some browsers throw when idle */ }
}

/** Speak one line, cutting off the one before. `done` is called once, when the line is over or was cut. */
export function speak(pack: string, text: string, done: () => void): void {
  hush()
  const mine = turn
  let finished = false
  const end = () => { if (!finished) { finished = true; clearTimeout(guard); done() } }
  // Some voices never report the end, so no line may last forever.
  const guard = setTimeout(end, seconds(pack, text) * 1000 * 1.8 + 1800)
  stopNow = end
  if (audioOff || !settings.sound || !settings.voice) { clearTimeout(guard); setTimeout(end, seconds(pack, text) * 1000); return }
  const device = () => {
    if (mine !== turn) return end()
    if (!synth || !voice) { setTimeout(end, seconds(pack, text) * 1000); return }
    const u = new SpeechSynthesisUtterance(text)
    u.voice = voice; u.lang = 'tr-TR'; u.rate = 0.95; u.pitch = 1.2
    u.onend = u.onerror = end
    duck(seconds(pack, text) + 0.4)
    try { synth.speak(u) } catch { end() }
  }
  if (!hasLine(pack, text)) return device()
  void playLine(pack, text).then(h => {
    if (mine !== turn) { h?.stop(); return end() }
    if (!h) return device()
    stopNow = () => { h.stop(); end() }
    void h.ended.then(end)
  })
}
