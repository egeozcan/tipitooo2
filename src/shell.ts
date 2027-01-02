import { loadPack, sfx, unlock } from './kit/audio'
import { tipi, type TipiPose } from './kit/art'
import { Game, type GameStart } from './kit/game'
import { onSettings, settings, stickers, store } from './kit/store'
import { cut } from './kit/svg'
import { C } from './kit/color'
import type { GameMeta, VoiceName } from './kit/types'
import { icons } from './icons'
import { soundsOf } from './registry'
import { SHARED } from './shared-lines'

const params = new URLSearchParams(location.search)
export const DEV = params.has('dev')

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag)
  if (cls) e.className = cls
  if (html) e.innerHTML = html
  return e
}
export function button(cls: string, html: string, label: string): HTMLButtonElement {
  const b = h('button', cls, html)
  b.type = 'button'
  b.setAttribute('aria-label', label)
  return b
}
let pressed = -1e4
/**
 * Calls `fn` when a button is pressed. Browsers make no `click` while another finger or a resting thumb is on the glass, nor
 * after a finger that has slid a little, so this listens to the finger itself. `click` is for the keyboard.
 * `ready` is asked when the finger comes down: a finger that only stops the scrolling menu chooses nothing.
 */
export function press(b: HTMLElement, fn: () => void, ready: () => boolean = () => true): void {
  let id: number | null = null
  const run = () => { unlock(); fn() }
  b.addEventListener('pointerdown', e => { if (e.button === 0 && ready()) id = e.pointerId })
  b.addEventListener('pointercancel', e => { if (e.pointerId === id) id = null })
  b.addEventListener('pointerup', e => {
    if (e.pointerId !== id) return
    id = null
    // A thumb that has rested here since before a game opened: what it lay on is no longer there.
    if (getComputedStyle(b).visibility === 'hidden' || (document.querySelector('.iris.on') && !b.closest('.iris'))) return
    const r = b.getBoundingClientRect(), edge = 14
    if (e.clientX < r.left - edge || e.clientX > r.right + edge || e.clientY < r.top - edge || e.clientY > r.bottom + edge) return
    pressed = performance.now(); run()
  })
  b.addEventListener('click', e => { if (e.detail === 0 || performance.now() - pressed > 700) run() })
}
/** The round sticker with its white paper edge. */
export const stickerSvg = (m: Pick<GameMeta, 'sticker' | 'color'>, cls = 'sticker'): string =>
  `<svg viewBox="0 0 200 200" class="${cls}" aria-hidden="true">${stickerArt(m)}</svg>`
export const stickerArt = (m: Pick<GameMeta, 'sticker' | 'color'>): string =>
  `${cut.circle(100, 100, 92, C.snow, { sh: 5 })}<circle cx="100" cy="100" r="80" fill="${m.color}"/><g transform="translate(16 16) scale(.84)">${m.sticker}</g>`


export interface Room { close: () => void }
/** Runs one game full screen: stage, home button, Tipi, caption, progress beads and the finale. */
export function openRoom(host: HTMLElement, meta: GameMeta, start: GameStart, roles: Map<string, VoiceName>, onHome: () => void): Room {
  const box = h('div', 'room')
  box.style.setProperty('--tile', meta.color)
  const stage = h('div', 'stage')
  const home = button('corner home', icons.home, 'Oyunlara dön')
  const helper = button('corner helper', svgTipi('idle'), 'Tipi: bir daha söyle')
  const beads = h('div', 'beads'), caption = h('div', 'caption')
  const finale = h('div', 'finale')
  beads.setAttribute('aria-hidden', 'true')
  caption.setAttribute('role', 'status')
  box.append(stage, beads, caption, home, helper, finale)
  host.append(box)

  let game: Game | null = null, session = 0, closed = false, retried = false, pose: TipiPose = 'idle'
  const setPose = (p: TipiPose) => { if (p !== pose) { pose = p; helper.innerHTML = svgTipi(p) } }
  const showCaption = (t: string | null, who: VoiceName = 'tipi') => {
    const on = !!t && (settings.captions || !settings.voice || !settings.sound)
    if (on) { caption.textContent = t; caption.classList.toggle('other', who !== 'tipi') }
    caption.classList.toggle('show', on)
  }
  const leave = () => {
    if (closed) return
    sfx('pop'); onHome()
  }
  press(home, leave)
  press(helper, () => { sfx('tap'); if (game && !game.finished) game.help() })

  function run(): void {
    game?.dispose()
    finale.className = 'finale'; finale.replaceChildren()
    beads.replaceChildren(); showCaption(null); setPose('idle')
    let earned = false, isNew = false
    const earn = () => { if (!earned) { earned = true; isNew = stickers.award(meta.id) } }
    const g: Game = (game = new Game(stage, {
      id: meta.id, sounds: soundsOf(meta.id), roles, round: session++,
      seed: params.has('seed') ? Number(params.get('seed')) + session - 1 : undefined,
      onProgress: (done, total) => {
        while (beads.children.length > total) beads.lastChild!.remove()
        while (beads.children.length < total) beads.append(h('i'))
        ;[...beads.children].forEach((b, i) => b.classList.toggle('on', i < done))
      },
      onEarn: earn,
      onCaption: showCaption,
      onTipi: setPose,
      onFinish: g => celebrate(g, isNew),
    }))
    // Whoever could not keep up once gets coarser canvases from the next game on.
    if (store.get('slow', false)) g.paperShare = 0.6
    else g.every(3, () => { if (g.slow && g.clock.now > 8) store.set('slow', true) })
    if (DEV) {
      const speed = Number(params.get('speed') ?? 1)
      g.clock.speed = speed
      if (params.has('paper')) g.paperShare = Number(params.get('paper'))
      exposeDev(g, params.get('clock') === 'manual')
    }
    if (params.get('clock') !== 'manual' || !DEV) g.clock.start()
    const failed = (e: unknown) => {
      reportError(e)
      if (closed || game !== g || DEV) return
      // What the game has saved may be damaged, or too old. Without it, it starts like the first time.
      if (retried || g.clock.now > 5) return onHome()
      retried = true; store.wipe(`game:${meta.id}:`); run()
    }
    try { Promise.resolve(start(g)).catch(failed) } catch (e) { failed(e) }
  }

  function celebrate(g: Game, early: boolean): void {
    const first = early || !stickers.has(meta.id)
    g.earn()
    setPose('joy')
    g.sfx('yay'); g.confetti()
    g.after(0.7, () => {
      void g.say(g.rnd.pick(first ? SHARED.win : SHARED.winAgain))
      const again = button('big again', icons.again, 'Bir daha oyna')
      const out = button('big out', icons.homeBig, 'Oyunlara dön')
      const st = h('div', 'prize', stickerSvg(meta))
      press(again, () => { if (g === game) { sfx('pop'); run() } })
      press(out, leave)
      const row = h('div', 'row')
      row.append(again, out)
      finale.append(st, row)
      finale.classList.add('show')
      g.sfx('sparkle')
      g.after(1.8, () => g.confetti())
    })
  }

  void loadPack(meta.id)
  run()
  const offSettings = onSettings(() => { if (!settings.captions) showCaption(null) })
  return {
    close() {
      if (closed) return
      closed = true
      offSettings()
      game?.dispose()
      box.remove()
      if (DEV) delete (window as any).__tipi
    },
  }
}
const svgTipi = (p: TipiPose) => `<svg viewBox="-125 -135 260 260" aria-hidden="true" class="tipi ${p}">${tipi(p)}</svg>`

/** Test pages (`?dev`) can read and drive the game. */
function exposeDev(g: Game, manual: boolean): void {
  const channel = new MessageChannel()
  let wake: (() => void) | null = null
  channel.port1.onmessage = () => { wake?.() }
  const macrotask = () => new Promise<void>(r => { wake = r; channel.port2.postMessage(0) })
  const step = (g.clock as any).step.bind(g.clock) as (dt: number) => void
  ;(window as any).__tipi = {
    g, manual,
    /** Let game time pass now (manual clock only). */
    async advance(ms: number, frame = 1000 / 30) {
      for (let t = 0; t < ms && !g.disposed; t += frame) { step(Math.min(frame, ms - t) / 1000); await macrotask() }
    },
    /** The current move with stage and client coordinates. */
    move() {
      const m = g.currentMove()
      if (!m) return null
      const kind = Object.keys(m).find(k => k !== 'sec')!
      const v = (m as any)[kind]
      const list = (Array.isArray(v) ? v : [v]) as any[]
      const raw = list.map(t => (typeof t.center === 'function' ? t.center() : { x: t.x, y: t.y }))
      return { kind, raw, points: raw.map((p: any) => g.toClient(p.x, p.y)), sec: (m as any).sec ?? 0 }
    },
    get state() {
      return { finished: g.finished, disposed: g.disposed, now: g.clock.now, W: g.W, H: g.H, view: g.view, session: g.session, busy: g.input.busy, frozen: g.input.frozen, ...g.log }
    },
  }
}
