import '@fontsource-variable/fredoka/index.css'
import './style.css'
import { book, bookMeta } from './book'
import { hasLine, sfx, soundFiles } from './kit/audio'
import { store } from './kit/store'
import type { GameMeta } from './kit/types'
import { hush, speakName } from './kit/voice'
import { buildMenu } from './menu'
import { findGame, loadStart, rolesOf } from './registry'
import { DEV, h, openRoom, type Room } from './shell'

const app = document.getElementById('app')!
if (DEV) document.documentElement.classList.add('dev')
const iris = h('div', 'iris')
let room: Room | null = null, inBook = false, opening = 0, chosenAt = -1e4, from = { x: innerWidth / 2, y: innerHeight / 2 }

/** The entry before this one in the browser's history is the menu. */
let menuBehind = false
/** Going home goes back in the history, so that the back button does not open the game again. */
function go(id: string): void {
  if (id) { location.hash = `#${id}`; menuBehind = true; return }
  const at = location.hash, home = () => { if (location.hash === at) location.replace('#') }
  if (menuBehind) { menuBehind = false; history.back(); setTimeout(home, 300) } else home()
}
const menu = buildMenu({
  play(m, at) {
    // Two fingers on two pictures, or a double tap: the first one counts.
    if (performance.now() - chosenAt < 700) return
    chosenAt = performance.now(); from = at; speakTitle(m); go(m.id)
  },
  book() { from = { x: innerWidth - 60, y: 60 }; go(bookMeta.id) },
})
app.append(menu.el, iris)

function speakTitle(m: GameMeta): void {
  sfx('pop', { pitch: 1.2 })
  if (!DEV) speakName(hasLine('shared', m.title) ? 'shared' : '', m.title)
}
/** A paper circle grows out of the tapped picture, and later shrinks back into it. */
async function cover(color: string): Promise<void> {
  iris.style.background = color
  iris.style.setProperty('--x', `${from.x}px`); iris.style.setProperty('--y', `${from.y}px`)
  iris.classList.add('on')
  if (!DEV) await new Promise(r => setTimeout(r, 430))
}
const uncover = () => iris.classList.remove('on')

/** A new version is online and the files of this one are gone: start afresh, but not again and again. */
function renew(): boolean {
  try {
    if (Date.now() - Number(sessionStorage.getItem('tipitooo:renewed') ?? 0) < 60000) return false
    sessionStorage.setItem('tipitooo:renewed', String(Date.now()))
  } catch { return false }
  location.reload()
  return true
}
const wanted = (): string => { try { return decodeURIComponent(location.hash.slice(1)) } catch { return '' } }

async function route(): Promise<void> {
  const id = wanted(), mine = ++opening
  const m = id === bookMeta.id ? bookMeta : findGame(id)
  if (!m) {
    menuBehind = false
    if (!room) { uncover(); hush(); return } // gone back before the game was there
    const c = iris.style.background || '#ffb52e'
    await cover(c)
    if (mine !== opening) return
    room.close(); room = null; hush()
    menu.el.classList.remove('away'); menu.refresh()
    menu.focus(inBook ? null : store.get('last', ''))
    uncover()
    return
  }
  try {
    const job = Promise.all([m === bookMeta ? book : loadStart(m.id), rolesOf(m.id)])
    await cover(m.color)
    const loaded = await job.catch(e => { if (mine === opening && renew()) return null; throw e })
    if (!loaded) return
    const [start, roles] = loaded
    if (mine !== opening) return
    room?.close()
    inBook = m === bookMeta
    if (!inBook) store.set('last', m.id)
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
  // Once everything is quiet, the sounds of all games come in for playing without a network, unless the family saves data.
  const thrifty = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
  if (!thrifty) void navigator.serviceWorker.ready.then(r => setTimeout(() => r.active?.postMessage({ sounds: soundFiles().map(f => new URL(f, location.href).href) }), 10000))
}
