import { sfx, loadPack, unlock } from './kit/audio'
import { cloud, flower, sun, tipi, tree } from './kit/art'
import { C, darken, lighten } from './kit/color'
import { setSetting, settings, onSettings, stickers, store } from './kit/store'
import { blob, cut, smooth, star } from './kit/svg'
import type { GameMeta } from './kit/types'
import { hush, speak } from './kit/voice'
import { hasLine } from './kit/audio'
import { icons } from './icons'
import { games } from './registry'
import { SHARED } from './shared-lines'
import { button, h, press, stickerSvg } from './shell'

export interface MenuHost { play: (m: GameMeta, from: { x: number; y: number }) => void; book: () => void }

/** A day with Tipi: the road starts in the morning sky at the top and ends at night at the bottom. */
const DAY = [
  { sky: '#ffcf70', ground: '#ff9f6b' },
  { sky: '#8fdcf2', ground: '#57bd7b' },
  { sky: '#6ccbee', ground: '#a5d64c' },
  { sky: '#ffd45e', ground: '#f58a4b' },
  { sky: '#f48aa8', ground: '#8d5cc9' },
  { sky: '#3c3f94', ground: '#23265f' },
]
const say = (t: string) => speak(hasLine('shared', t) ? 'shared' : '', t, () => {})

export function buildMenu(host: MenuHost): { el: HTMLElement; refresh: () => void; focus: (id: string | null) => void } {
  const el = h('main', 'menu')
  const world = h('div', 'world')
  const scenery = h('div', 'scenery')
  const head = h('header', 'head')
  const letters = [...'Tipitooo'].map((c, i) => `<b style="--i:${i};--c:${[C.tomato, C.marigold, C.grass, C.ocean, C.rose, C.marigold, C.teal, C.tomato][i]}">${c}</b>`).join('')
  const host0 = button('host', `<svg viewBox="-125 -135 260 260" aria-hidden="true">${tipi('idle')}</svg>`, 'Tukan Tipi')
  head.append(h('h1', '', `<span aria-label="Tipitooo 2">${letters}<i>2</i></span>`), host0)
  press(host0, () => {
    sfx('toot'); say(SHARED.hello)
    host0.innerHTML = `<svg viewBox="-125 -135 260 260" aria-hidden="true" class="hop">${tipi('joy')}</svg>`
    setTimeout(() => { host0.innerHTML = `<svg viewBox="-125 -135 260 260" aria-hidden="true">${tipi('idle')}</svg>` }, 1400)
  })

  const tools = h('nav', 'tools')
  const sound = button('tool sound', icons.sound, 'Ses')
  const book = button('tool book', icons.book, 'Çıkartma defteri')
  const dice = button('tool dice', icons.dice, 'Sürpriz oyun')
  const gear = button('tool gear', `${icons.gear}<span class="hint">Büyükler: basılı tutun</span>`, 'Büyükler için: basılı tutun')
  tools.append(dice, book, sound, gear)
  const syncSound = () => { sound.classList.toggle('muted', !settings.sound); sound.setAttribute('aria-pressed', String(settings.sound)) }
  press(sound, () => { setSetting('sound', !settings.sound); if (settings.sound) sfx('ding'); else hush() })
  onSettings(syncSound); syncSound()
  press(book, () => { sfx('pop'); host.book() })
  grownUps(gear, el, () => refresh())

  let scrolledAt = -1e4
  el.addEventListener('scroll', () => { scrolledAt = performance.now() }, { passive: true })
  const road = h('div', 'road')
  const tiles = games.map((m, i) => {
    const b = button('tile', `
      <span class="card"><svg viewBox="0 0 300 300" aria-hidden="true">${m.icon}</svg></span>
      <span class="badge"></span><span class="name">${m.title}</span>`, m.title)
    b.dataset.id = m.id
    b.style.setProperty('--tile', m.color)
    b.style.setProperty('--tilt', `${[-3, 2, -1.5, 3, -2.5, 1.5][i % 6]}deg`)
    press(b, () => {
      const r = b.querySelector('.card')!.getBoundingClientRect()
      host.play(m, { x: r.left + r.width / 2, y: r.top + r.height / 2 })
    }, () => performance.now() - scrolledAt > 120)
    b.addEventListener('pointerdown', () => sfx('tap'))
    return b
  })
  // Whoever touches something else meanwhile has changed their mind.
  let roll = 0
  const settle = () => { clearTimeout(roll); for (const b of tiles) b.classList.remove('chosen') }
  el.addEventListener('pointerdown', settle, true)
  press(dice, () => {
    settle()
    if (!games.length) return
    // Prefer something that has not been played yet.
    const fresh = games.filter(m => !stickers.has(m.id)), pool = fresh.length ? fresh : games
    const m = pool[Math.floor(Math.random() * pool.length)], b = tiles[games.indexOf(m)]
    sfx('drumroll', { vol: 0.7 })
    b.scrollIntoView({ behavior: 'smooth', block: 'center' })
    b.classList.add('chosen')
    roll = window.setTimeout(() => { b.classList.remove('chosen'); if (el.isConnected && !el.classList.contains('away')) b.click() }, 1100)
  })
  world.append(scenery, road, head, ...tiles)
  el.append(world, tools)

  const layout = () => {
    const w = el.clientWidth || innerWidth
    // On a desktop the scroll bar takes some of the width: the buttons stay beside it.
    el.style.setProperty('--bar', `${Math.max(0, el.offsetWidth - w)}px`)
    // A phone on its side: small pictures in one row more, so that a whole row fits under the title.
    const tall = el.clientHeight || innerHeight, low = tall < 500 && w > tall
    const cols = low ? (w < 560 ? 3 : w < 760 ? 4 : 5) : w < 560 ? 2 : w < 860 ? 3 : w < 1180 ? 4 : 5
    const gutter = Math.max(14, w * 0.03), inner = Math.min(w - gutter * 2, 1320), x0 = (w - inner) / 2
    const cw = inner / cols, tile = Math.min(230, cw * 0.82), rowH = tile * 1.42
    const top = low ? 92 : w < 700 ? 190 : Math.min(250, w * 0.24)
    const centers: [number, number][] = []
    tiles.forEach((b, i) => {
      const row = Math.floor(i / cols), k = i % cols, inRow = Math.min(cols, tiles.length - row * cols)
      const col = row % 2 ? cols - 1 - k : k
      const shift = inRow < cols ? ((cols - inRow) * cw * (row % 2 ? -1 : 1)) / 2 : 0
      const x = x0 + (col + 0.5) * cw + shift, y = top + (row + 0.5) * rowH + Math.sin(i * 2.1) * tile * 0.07
      centers.push([x, y])
      b.style.width = `${tile}px`; b.style.left = `${x - tile / 2}px`; b.style.top = `${y - tile / 2}px`
    })
    const rows = Math.ceil(tiles.length / cols), height = Math.max(el.clientHeight, top + rows * rowH + 110)
    world.style.height = `${height}px`
    const d = centers.length > 1 ? smooth([[centers[0][0] - tile * 0.2, centers[0][1] - rowH * 0.6], ...centers], false, 1.1) : ''
    road.innerHTML = `<svg width="${w}" height="${height}" aria-hidden="true"><path d="${d}" stroke="${C.ink}" opacity=".14" stroke-width="${tile * 0.3}" transform="translate(3 9)"/><path d="${d}" stroke="#fff3d6" stroke-width="${tile * 0.3}"/><path d="${d}" stroke="#f0b96b" stroke-width="${tile * 0.035}" stroke-dasharray="${tile * 0.1} ${tile * 0.13}"/></svg>`
    scenery.innerHTML = paint(w, height, top, rowH, rows)
  }
  const refresh = () => {
    tiles.forEach((b, i) => {
      const m = games[i], has = stickers.has(m.id), badge = b.querySelector('.badge')!
      if (has && !badge.firstChild) badge.innerHTML = stickerSvg(m)
      if (!has) badge.replaceChildren()
      b.setAttribute('aria-label', has ? `${m.title}, çıkartması var` : m.title)
    })
    book.classList.toggle('empty', !Object.keys(stickers.all()).length)
  }
  new ResizeObserver(layout).observe(el)
  refresh()
  void loadPack('shared')
  return {
    el, refresh,
    /** Back in the menu, which has stayed where it was: the picture of the last game is in view (`null`: the sticker book). */
    focus: id => {
      const b = id === null ? book : tiles.find(b => b.dataset.id === id), r = b?.getBoundingClientRect()
      if (id !== null && r && (r.top < 0 || r.bottom > innerHeight)) b!.scrollIntoView({ block: 'center' })
      b?.focus({ preventScroll: true })
    },
  }
}

/** Scenery behind the road, from sunrise to night. */
function paint(w: number, height: number, top: number, rowH: number, rows: number): string {
  let s = ''
  const bands = Math.max(1, rows), dayAt = (i: number) => DAY[Math.min(DAY.length - 1, Math.round((i / Math.max(1, bands - 1)) * (DAY.length - 1)))]
  const wave = (y: number, amp: number, seed: number) => {
    const pts: [number, number][] = []
    for (let i = 0; i <= 6; i++) pts.push([(w / 6) * i - (i === 0 ? 40 : 0) + (i === 6 ? 40 : 0), y + Math.sin(i * 1.7 + seed) * amp])
    return smooth(pts, false)
  }
  const fill = (y: number, amp: number, seed: number, c: string) => `<path d="${wave(y, amp, seed)}L${w + 60} ${height}L-60 ${height}Z" fill="${c}"/>`
  const put = (x: number, y: number, k: number, art: string) => `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) scale(${k})">${art}</g>`
  const u = Math.min(1, w / 1000) * 0.5 + 0.45
  s += `<rect width="${w}" height="${height}" fill="${DAY[0].sky}"/>`
  s += put(w * 0.5, top * 0.8, u * 1.9, `<path d="${star(150, 14, 0.74, 20)}" fill="${lighten(DAY[0].sky, 0.35)}"/><circle r="92" fill="${lighten(DAY[0].sky, 0.6)}"/>`)
  s += put(w * 0.1, top * 0.42, u * 0.8, cloud(200)) + put(w * 0.9, top * 0.62, u * 0.95, cloud(220))
  for (let i = 0; i < bands; i++) {
    const d = dayAt(i), y = top + i * rowH, night = d === DAY[DAY.length - 1], dusk = d === DAY[DAY.length - 2]
    if (i > 0) s += fill(y - rowH * 0.2, 16, i * 2, d.sky)
    if (night) for (let k = 0; k < 16; k++) s += put(((k * 173 + i * 61) % 1000) / 1000 * w, y + ((k * 97) % 100) / 100 * rowH * 0.8, 0.12 + (k % 3) * 0.06, `<path d="${star(60)}" fill="${C.lemon}"/>`)
    else if (i > 0 && !dusk) s += put(w * (i % 2 ? 0.86 : 0.13), y + rowH * 0.06, u * 0.7, cloud(200))
    s += fill(y + rowH * 0.52, 20, i * 3 + 1, lighten(d.ground, 0.16)) + fill(y + rowH * 0.66, 14, i * 3 + 2, d.ground)
    const side = i % 2 ? 0.04 : 0.96
    const leaf = darken(d.ground, night ? 0 : 0.16)
    s += put(w * side, y + rowH * 0.74, u * 0.85, tree(230, night ? '#33388a' : leaf, night ? '#1b1d4d' : C.cocoa, i + 1))
    s += put(w * (1 - side), y + rowH * 0.92, u * 0.7, night ? cut.path(blob(60, 40, 7, 0.1, i), '#33388a') : flower(100, i % 2 ? C.snow : C.pink) + `<g transform="translate(48 8) scale(.8)">${flower(100, C.lemon, 7)}</g>`)
  }
  const n = dayAt(bands - 1)
  s += put(w * 0.84, height - rowH * 0.12, u * 0.6, n === DAY[DAY.length - 1] ? `<g transform="translate(0 -40)">${cut.path('M20 -70A72 72 0 1 0 66 38A58 58 0 1 1 20 -70Z', C.lemon)}</g>` : sun(50))
  return `<svg width="${w}" height="${height}" aria-hidden="true">${s}</svg>`
}

/** Settings behind a press-and-hold, so that children don't end up there. */
function grownUps(gear: HTMLButtonElement, host: HTMLElement, changed: () => void): void {
  let timer = 0
  const open = () => {
    clearTimeout(timer); gear.classList.remove('holding')
    if (host.querySelector('.panel') || host.classList.contains('away') || document.querySelector('.iris.on')) return
    const p = h('div', 'panel')
    const box = h('section', 'sheet')
    p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Büyükler için')
    const row = (key: 'sound' | 'music' | 'voice' | 'captions', label: string) => {
      const l = h('label', 'switch', `<input type="checkbox" ${settings[key] ? 'checked' : ''}><span></span>${label}`)
      l.querySelector('input')!.addEventListener('change', e => setSetting(key, (e.target as HTMLInputElement).checked))
      return l
    }
    const close = button('tool close', icons.close, 'Kapat')
    const clear = button('text', 'Çıkartmaları ve kayıtları sil', 'Çıkartmaları ve kayıtları sil')
    let sure = 0, calm = 0
    clear.addEventListener('click', () => {
      // A double tap is no answer, and the question does not stand for ever.
      if (!sure) {
        sure = performance.now(); clear.textContent = 'Hepsi silinsin mi? Bir daha dokunun'
        calm = window.setTimeout(() => { sure = 0; clear.textContent = 'Çıkartmaları ve kayıtları sil' }, 6000)
        return
      }
      if (performance.now() - sure < 800) return
      clearTimeout(calm)
      for (const k of ['stickers', 'book', 'game:', 'last']) store.wipe(k)
      sure = 0; clear.textContent = 'Hepsi silindi'; changed()
    })
    const switches = h('div', 'switches')
    switches.append(row('sound', 'Ses'), row('music', 'Müzik'), row('voice', 'Konuşma'), row('captions', 'Altyazı'))
    box.append(close, h('h2', '', 'Büyükler için'),
      h('p', '', `Dört yaş ve üzeri çocuklar için ${games.length} küçük oyun. Okuma gerekmez, kimse kaybetmez; reklam, satın alma ve hesap yoktur. Çıkartmalar yalnızca bu cihazda saklanır.`),
      h('p', '', 'Çocuk duraksayınca bir el ne yapılacağını gösterir. Oyundayken köşedeki Tipi’ye dokunmak, söyleneni tekrarlatır.'),
      switches,
      h('ul', 'skills', games.map(m => `<li><b>${m.title}</b> ${m.skill}</li>`).join('')), clear,
      // Where the app is published as a claude.ai page, this becomes its share button. Anywhere else it is nothing.
      h('div', 'share', '<claude-share></claude-share>'))
    p.append(box); host.append(p)
    const behind = ([...host.children] as HTMLElement[]).filter(e => e !== p), esc = (e: KeyboardEvent) => { if (e.key === 'Escape') shut() }
    const shut = () => { p.remove(); for (const e of behind) e.inert = false; document.removeEventListener('keydown', esc); gear.focus() }
    for (const e of behind) e.inert = true
    document.addEventListener('keydown', esc)
    press(close, shut)
    // Letting go of the gear is a click on what has just appeared under the finger: that one does not count.
    let began = false
    p.addEventListener('pointerdown', e => { began = e.target === p })
    p.addEventListener('click', e => { if (began && e.target === p) shut() })
    close.focus()
  }
  const down = () => { gear.classList.add('holding'); clearTimeout(timer); timer = window.setTimeout(open, 1300) }
  const up = () => { gear.classList.remove('holding'); clearTimeout(timer) }
  // A short tap tells grown-ups what to do; children can't read it.
  let hint = 0
  const short = () => { gear.classList.add('tip'); clearTimeout(hint); hint = window.setTimeout(() => gear.classList.remove('tip'), 2200) }
  gear.addEventListener('pointerup', () => { if (!host.querySelector('.panel')) short() })
  gear.addEventListener('pointerdown', down)
  for (const e of ['pointerup', 'pointerleave', 'pointercancel']) gear.addEventListener(e, up)
  gear.addEventListener('contextmenu', e => e.preventDefault())
  gear.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open() } })
}
