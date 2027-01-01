import '@fontsource-variable/fredoka/index.css'
import './style.css'
import { book, bookMeta } from './book'
import { hasLine, sfx } from './kit/audio'
import { store } from './kit/store'
import type { GameMeta } from './kit/types'
import { hush, speak } from './kit/voice'
import { buildMenu } from './menu'
import { findGame, loadStart, rolesOf } from './registry'
import { DEV, h, openRoom, type Room } from './shell'

const app = document.getElementById('app')!
if (DEV) document.documentElement.classList.add('dev')
const iris = h('div', 'iris')
let room: Room | null = null, opening = 0, from = { x: innerWidth / 2, y: innerHeight / 2 }

const go = (id: string) => { location.hash = id ? `#${id}` : '#' }
const menu = buildMenu({
  play(m, at) { from = at; speakTitle(m); go(m.id) },
  book() { from = { x: innerWidth - 60, y: 60 }; go(bookMeta.id) },
})
app.append(menu.el, iris)

function speakTitle(m: GameMeta): void {
  sfx('pop', { pitch: 1.2 })
  if (!DEV) speak(hasLine('shared', m.say) ? 'shared' : '', m.say, () => {})
}
/** A paper circle grows out of the tapped picture, and later shrinks back into it. */
async function cover(color: string): Promise<void> {
  iris.style.background = color
  iris.style.setProperty('--x', `${from.x}px`); iris.style.setProperty('--y', `${from.y}px`)
  iris.classList.add('on')
  if (!DEV) await new Promise(r => setTimeout(r, 430))
}
const uncover = () => iris.classList.remove('on')

async function route(): Promise<void> {
  const id = decodeURIComponent(location.hash.slice(1)), mine = ++opening
  const m = id === bookMeta.id ? bookMeta : findGame(id)
  if (!m) {
    if (!room) return
    const c = iris.style.background || '#ffb52e'
    await cover(c)
    if (mine !== opening) return
    room.close(); room = null; hush()
    menu.el.classList.remove('away'); menu.refresh()
    const last = store.get('last', '')
    if (last) menu.focus(last)
    uncover()
    return
  }
  try {
    const job = Promise.all([m === bookMeta ? book : loadStart(m.id), rolesOf(m.id)])
    await cover(m.color)
    const [start, roles] = await job
    if (mine !== opening) return
    room?.close()
    if (m !== bookMeta) store.set('last', m.id)
    menu.el.classList.add('away')
    room = openRoom(app, m, start, roles, () => go(''))
    requestAnimationFrame(uncover)
  } catch (e) {
    reportError(e)
    if (mine === opening) { go(''); uncover() }
  }
}
addEventListener('hashchange', () => void route())
void route()

// Nothing in this app should zoom, select or bounce.
document.addEventListener('gesturestart', e => e.preventDefault())
document.addEventListener('dblclick', e => e.preventDefault())
if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol.startsWith('http') && window.top === window) {
  navigator.serviceWorker.register('./sw.js').catch(() => {})
  // Once everything is quiet, the sounds of all games come in for playing without a network.
  void navigator.serviceWorker.ready.then(r => setTimeout(() => r.active?.postMessage('sounds'), 10000))
}
