import { C, darken, lighten } from './kit/color'
import { cloud, flower, sun, tree } from './kit/art'
import { defineGame } from './kit/game'
import { hills } from './kit/art'
import { cut, type Sprite } from './kit/svg'
import { stickers, store } from './kit/store'
import type { GameMeta } from './kit/types'
import { games } from './registry'
import { SHARED } from './shared-lines'
import { stickerArt } from './shell'

export const bookMeta: GameMeta = { id: 'defter', title: 'Çıkartma Defteri', skill: '', color: C.grape, icon: '', sticker: '' }

/** The sticker book: a picture on which every sticker won so far can be moved around for ever. */
export const book = defineGame(g => {
  const have = stickers.all()
  const saved: Record<string, [number, number]> = store.get('book', {})
  g.background(g => {
    const { x, y, w, h } = g.view, G = g.H
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#8fdcf2"/>
      <g transform="translate(${g.W * 0.8} ${G * 0.16})">${sun(44)}</g>
      <g transform="translate(${g.W * 0.24} ${G * 0.14})">${cloud(190)}</g><g transform="translate(${g.W * 0.55} ${G * 0.24})">${cloud(130)}</g>
      ${hills(x, w, G * 0.5, 34, 2, h, lighten(C.grass, 0.25))}${hills(x, w, G * 0.66, 28, 3, h, C.grass, 1)}${hills(x, w, G * 0.86, 18, 2, h, darken(C.grass, 0.14))}
      <g transform="translate(${g.W * 0.08} ${G * 0.7})">${tree(250, C.lime)}</g><g transform="translate(${g.W * 0.93} ${G * 0.76})">${tree(210, darken(C.grass, 0.1), C.cocoa, 4)}</g>
      <g transform="translate(${g.W * 0.4} ${G * 0.95})">${flower(80)}</g><g transform="translate(${g.W * 0.62} ${G * 0.93})">${flower(70, C.lemon, 7)}</g>`
  })
  g.music('calm')
  const n = games.length, all: { id: string; s: Sprite }[] = []
  const slot = (i: number) => {
    const cols = g.portrait ? 4 : Math.ceil(n / 4) || 1, rows = Math.ceil(n / cols)
    const x = 70 + ((i % cols) + 0.5) * ((g.W - 140) / cols), y = 150 + (Math.floor(i / cols) + 0.5) * ((g.H - 200) / rows)
    return { x, y }
  }
  const spots = games.map(m => g.add(have[m.id] ? '' : `<circle r="50" fill="${C.snow}" opacity=".35"/><circle r="50" fill="none" stroke="${C.snow}" stroke-width="6" stroke-dasharray="14 13" stroke-linecap="round" opacity=".8"/>`, { layer: 'back', hit: 55 }))
  spots.forEach((s, i) => { if (!have[games[i].id]) g.tap(s, () => { void s.wobble(); g.sfx('hmm', { vol: 0.5 }) }) })
  /** Everywhere on the page, but not under the two buttons in the corners. */
  const keep = (p: { x: number; y: number }) => {
    const v = g.view, x = Math.max(v.x + 40, Math.min(v.x + v.w - 40, p.x)), y = Math.max(v.y + 50, Math.min(v.y + v.h - 40, p.y))
    return { x, y: Math.min(x - v.x, v.x + v.w - x) < 150 ? Math.max(v.y + 165, y) : y }
  }
  const place = (id: string, i: number) => {
    const p = saved[id]
    return Array.isArray(p) && p.every(Number.isFinite) ? keep({ x: p[0] * g.W, y: p[1] * g.H }) : slot(i)
  }
  games.forEach((m, i) => {
    if (!have[m.id]) return
    const s = g.add(`<g transform="translate(-65 -65) scale(.65)">${stickerArt(m)}</g>`, { scale: 0, hit: 62 })
    all.push({ id: m.id, s })
    g.after(0.05 * i, () => { void s.to({ scale: 1 }, { d: 0.5, ease: 'back' }) })
    g.drag(s, {
      home: false, lift: 1.25,
      limit: keep,
      onEnd: () => {
        saved[m.id] = [s.x / g.W, s.y / g.H]
        store.set('book', saved)
        void s.squash(); g.sfx('pop', { pitch: 0.8 + (i % 7) * 0.1 })
      },
    })
  })
  g.onLayout(() => {
    spots.forEach((s, i) => { const p = slot(i); s.at(p.x, p.y) })
    games.forEach((m, i) => { const e = all.find(a => a.id === m.id); if (e) { const p = place(m.id, i); e.s.at(p.x, p.y) } })
  })
  g.nextMove(() => (all[0] ? { drag: [all[0].s, { x: g.W / 2, y: g.H * 0.55 }] } : null))
  void g.instruct(all.length ? SHARED.book : SHARED.emptyBook)
})
void cut
