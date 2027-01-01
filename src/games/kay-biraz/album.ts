import { cut, type Game, type Mood, type Sprite } from '../../kit'
import { closeTag, drape, LACE_DARK, laceFlower, PIPING, RUG, STRIPE, VELVET, WALL } from './art'
import type { House } from './house'
import { faceOf, LACE, lookOf, seatsOf, type Kind } from './people'

/** One photo: who sat where, and what they looked like. It is drawn again from this. */
export interface Photo { row: { k: Kind; m: Mood; h?: boolean }[] }
export const loadPhotos = (g: Game): Photo[] => g.load<Photo[]>('photos', [])
export const keepPhoto = (g: Game, p: Photo): void => g.save('photos', [...loadPhotos(g), p].slice(-6))

/** The family on the sofa, as a print `w` wide with a white border, centred. A long row is seen from farther away. */
export function print(p: Photo, w = 260): string {
  const h = w * 0.64, iw = w - 18, ih = h - 33, cells = p.row.reduce((n, q) => n + seatsOf(q.k), 0)
  const step = iw / (Math.max(3, cells) + 0.5), far = step < 42, k = Math.min(step / 49, ih / (far ? 208 : 140))
  const hips = far ? ih - 60 * k : ih + 2, back = hips - 98 * k, left = -(cells * step) / 2
  let x = left
  const people = p.row.map(({ k: kind, m, h: hidden }, i) => {
    const l = lookOf(kind), cx = x + (step * seatsOf(kind)) / 2
    x += step * seatsOf(kind)
    const hat = hidden ? l.hat.replaceAll('<g class="hat">', `<g class="hat" transform="translate(0 ${l.hatDrop})">`) : l.hat
    return `<g transform="translate(${cx.toFixed(1)} ${(hips + (i % 2 ? -5 : 6) * k).toFixed(1)}) scale(${k.toFixed(3)})"><g class="head">${l.back}${l.torso}${far ? l.legs : ''}<g transform="translate(0 ${l.headY})">${l.skull}${faceOf(kind, { mood: m })}${hat}</g>${kind === 'yenge' ? l.front : ''}</g></g>`
  }).join('')
  const each = (fn: (cx: number) => string) => Array.from({ length: cells }, (_, i) => fn(left + (i + 0.5) * step)).join('')
  const put = (cx: number, y: number, s: number, art: string) => `<g transform="translate(${cx.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(3)})">${art}</g>`
  return cut.rect(-w / 2, -h / 2, w, h, 5, '#FFFDF7', { sh: 6 }) +
    // A nested picture crops what does not fit into the frame.
    `<svg x="${-iw / 2}" y="${9 - h / 2}" width="${iw}" height="${ih}" viewBox="${-iw / 2} 0 ${iw} ${ih}" style="overflow:hidden"><rect x="${-iw / 2}" width="${iw}" height="${ih}" fill="${WALL}"/>` +
    [-2, -1, 0, 1, 2].map(i => `<rect x="${(i * 0.2 - 0.05) * iw}" width="${iw * 0.1}" height="${ih}" fill="${STRIPE}"/>`).join('') +
    `<rect x="${left - 9}" y="${back}" width="${cells * step + 18}" height="${ih}" rx="${14 * k}" fill="${VELVET}"/><rect x="${left - 9}" y="${hips + 4 * k}" width="${cells * step + 18}" height="${8 * k}" fill="${PIPING}"/>` +
    each(cx => put(cx, back - 2, k * 0.62, drape(40, 30)) + (far ? put(cx, hips + 48 * k, k * 0.8, laceFlower(18, LACE, LACE_DARK)) : '')) + people + '</svg>'
}

/**
 * The open album: one spread with the last six photos. The game waits until it is shut, and every touch that is not on a
 * photo shuts it. False if there is nothing to show yet.
 */
export function openAlbum(h: House): boolean {
  if (h.reading) return true
  const { g } = h, front = g.layers.front, photos = loadPhotos(g), opened = g.clock.now
  if (!photos.length) return false
  h.reading = true
  const cover = g.add('', { parent: front, alpha: 0 }), book = g.add('', { parent: front })
  const slots = Array.from({ length: 6 }, () => g.add('', { parent: book }).idle('sway', 0.12, 3))
  // On the corner of the right page, where no photo is.
  const cross = g.add(closeTag(), { parent: book, hit: 64 }).idle('pulse', 2.5, 1.3)
  const off = g.onLayout(() => {
    const { w, h: hh, x, y, aside } = g.pos({ w: 860, h: 496, x: 500, y: 394, aside: 72 }, { w: 560, h: 720, x: 350, y: 564, aside: 0 }), v = g.view
    const corner = { x: w / 2 - g.pos(40, 34), y: -hh / 2 + g.pos(54, -10) }
    cover.draw(`<rect x="${v.x - 50}" y="${v.y - 50}" width="${v.w + 100}" height="${v.h + 100}" fill="#2b2657" opacity=".5"/>`)
    book.stop(); book.at(x, y); book.scale = 1
    book.draw(cut.rect(-w / 2 - 16, -hh / 2 - 14, w + 32, hh + 30, 24, RUG, { sh: 12 }) + cut.rect(-w / 2, -hh / 2, w / 2 + 3, hh, 12, '#FFF3DC', { sh: 3 }) + cut.rect(-3, -hh / 2, w / 2 + 3, hh, 12, '#FFF3DC', { sh: 3 }) +
      `<rect x="-9" y="${-hh / 2}" width="18" height="${hh}" fill="#2b2657" opacity=".1"/>`)
    for (const s of [...slots, cross]) s.moveTo(book)
    cross.at(corner.x, corner.y)
    h.bookmark = { x: x + corner.x, y: y + corner.y }
    slots.forEach((s, i) => {
      // Three to a page, one below the other; where the page is wide they are pasted in zigzag.
      const row = i % 3, page = i < 3 ? -1 : 1, card = Math.min(236, w / 2 - 38)
      s.at((page * w) / 4 + (row % 2 ? aside : -aside), (row - 1) * (hh / 3 - 2))
      s.rot = [-3, 2, -1.5, 2.5, -2, 3][i]
      s.draw(photos[i] ? print(photos[i], card) : `<rect x="${-card * 0.44}" y="${-card * 0.28}" width="${card * 0.88}" height="${card * 0.56}" rx="10" fill="none" stroke="${LACE_DARK}" stroke-width="6" stroke-dasharray="1 13" stroke-linecap="round"/>${laceFlower(24, LACE, LACE_DARK)}`)
      // A finger that only just misses a photo still means the photo.
      if (photos[i]) s.setHit([-card / 2 - 8, -hh / 6 + 2, card + 16, hh / 3 - 4])
    })
  })
  void cover.to({ alpha: 1 }, { d: 0.2 })
  book.scale = 0.2
  void book.to({ scale: 1 }, { d: 0.35, ease: 'back' })
  g.sfx('rustle')
  const close = () => {
    // The second tap of a quick pair still belongs to the shelf.
    if (!h.reading || g.clock.now - opened < 0.45) return
    h.reading = false
    h.touched()
    off(); g.sfx('swish')
    void cover.to({ alpha: 0 }, { d: 0.18 }).then(() => cover.remove())
    void book.to({ scale: 0.1, alpha: 0 }, { d: 0.2, ease: 'in' }).then(() => book.remove())
  }
  for (const s of [cover, book, cross]) g.tap(s, close)
  let looked = 0
  slots.forEach((s, i) => g.tap(s, () => {
    if (!photos[i]) { close(); return }
    h.touched()
    void s.pop(1.08)
    if (++looked % 3 === 0) void cross.wobble(16)
    // The people in the photo bounce up the scale.
    s.art.querySelectorAll<SVGGElement>('.head').forEach((head, k) => {
      const t = { v: 0 }
      h.snd.seat(k + 1, 0.5, k * 0.11)
      void g.tween(t, { v: 1 }, { d: 0.34, delay: k * 0.11, ease: 'linear', onUpdate: () => head.setAttribute('transform', `translate(0 ${(-34 * Math.sin(t.v * Math.PI)).toFixed(1)})`) })
    })
  }))
  return true
}

/** Flash, and a print that shows itself for a moment before it is slapped into the album. */
export class Photographer {
  private flash: Sprite
  private card: Sprite | null = null
  constructor(private h: House) { this.flash = h.g.add('', { layer: 'front', inert: true, alpha: 0 }) }

  snap(): void {
    const { h } = this, { g, lay: l } = h, v = g.view
    const photo: Photo = { row: h.seated.map(p => ({ k: p.kind, m: p.mood.mood, h: p.mood.hat })) }
    keepPhoto(g, photo)
    this.flash.draw(`<rect x="${v.x - 50}" y="${v.y - 50}" width="${v.w + 100}" height="${v.h + 100}" fill="#fff"/>`).toFront()
    this.flash.alpha = 0.92
    void this.flash.to({ alpha: 0 }, { d: 0.4 })
    g.sfx('deklansor'); g.noise({ type: 'highpass', from: 5200, to: 1800, dur: 0.22, vol: 0.14 })
    void h.room.camera.squash(0.25)
    this.file()
    const at = l.portrait ? { x: 350, y: 500 } : { x: 560, y: 268 }
    const card = this.card = g.add(print(photo, l.portrait ? 300 : 320), { layer: 'front', inert: true, x: l.photo.x, y: l.photo.y, scale: 0.15, rot: -30 })
    void card.to({ ...at, scale: 1, rot: 4 }, { d: 0.34, ease: 'back' })
    g.after(1.25, () => { if (this.card === card) this.file() })
  }
  /** Put the print away. */
  file(): void {
    const { g, room, lay: l } = this.h, card = this.card
    this.card = null
    void card?.to({ x: l.shelf.x + 26, y: l.shelf.y + 52, scale: 0.12, rot: -8 }, { d: 0.26, ease: 'in' }).then(() => { card.remove(); void room.album.pop(1.35); g.sfx('snap') })
  }
}
