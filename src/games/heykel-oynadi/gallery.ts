import { type Game, type Pt, type Sprite } from '../../kit'
import { Figure, type Snapshot } from './figure'
import { places } from './layout'
import { frameArt } from './scenery'

export const sameLook = (a: Snapshot, b: Snapshot) => a.who === b.who && a.pose.armL === b.pose.armL && a.pose.armR === b.pose.armR && a.pose.leg === b.pose.leg && a.pose.head === b.pose.head

/** Puts a figure on a violet card, `w` × `h`, centred on 0,0. */
export function drawPicture(at: Sprite, s: Snapshot, w: number, h: number, faint = false): void {
  at.draw(`<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="5" fill="${faint ? 'none' : '#5B2BB5'}"/>${faint ? '' : `<path d="M${-w / 2} ${h / 2}V${h * 0.3}Q0 ${h * 0.2} ${w / 2} ${h * 0.3}V${h / 2}Z" fill="#46208F"/>`}<g class="who" transform="translate(0 ${h * 0.4}) scale(${Math.min(w / 410, h / 640)})"${faint ? ' opacity=".2"' : ''}></g>`)
  at.$('.who')!.append(Figure.of(s, faint ? 'dark' : 'day').el)
}

/** The same card with a figure from the left hand to the thing in the right one, as big as it gets; `legs` or only down to the hips. */
export function drawCloseUp(at: Sprite, s: Snapshot, w: number, h: number, legs: boolean): void {
  // A little window of its own cuts off what does not fit.
  at.draw(`<svg x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" overflow="hidden"><rect width="${w}" height="${h}" rx="5" fill="#5B2BB5"/><path d="M0 ${h}V${h * 0.8}Q${w / 2} ${h * 0.7} ${w} ${h * 0.8}V${h}Z" fill="#46208F"/><g class="who" transform="translate(${w * 0.595} ${legs ? h * 0.955 : h * 1.28}) scale(${w / 445})"></g></svg>`)
  at.$('.who')!.append(Figure.of(s).el)
}

/** Six gold frames on the wall. They keep what the child invents. */
export class Gallery {
  readonly pictures: (Snapshot | null)[] = [null, null, null, null, null, null]
  private frames: Sprite[]
  private canvases: Sprite[]
  private next = 0

  constructor(private g: Game) {
    this.frames = this.pictures.map(() => g.add(frameArt(), { layer: 'back' }))
    this.canvases = this.frames.map(f => g.add('', { parent: f }))
    g.onLayout(() => this.frames.forEach((f, i) => { const p = places(g).frame(i); f.at(p.x, p.y) }))
  }
  get filled(): Snapshot[] { return this.pictures.filter(p => p !== null) }
  /** Faint outlines of poses still to be found. */
  hint(missing: Snapshot[]): void { missing.slice(0, 6).forEach((s, i) => { if (!this.pictures[i]) drawPicture(this.canvases[i], s, 66, 82, true) }) }

  /** The picture flies from the statue into the next frame. Returns false when it hangs there already. */
  hang(s: Snapshot, from: Pt, scale: number): boolean {
    const known = this.pictures.findIndex(p => p && sameLook(p, s))
    if (known >= 0) { void this.frames[known].wobble(9); return false }
    let i = this.pictures.indexOf(null)
    if (i < 0) { i = this.next; this.next = (this.next + 1) % 6 }
    this.pictures[i] = s
    const { g } = this, fly = g.add('', { ...from, scale: scale * 6.5, layer: 'front', inert: true }), to = places(g).frame(i)
    drawPicture(fly, s, 66, 82)
    g.sfx('whoosh')
    void fly.to({ x: to.x, y: to.y, scale: 1, rot: 360 }, { d: 0.6, ease: 'inOut' }).then(() => {
      fly.remove()
      this.redraw(i)
      void this.frames[i].pop(1.3)
      g.sfx('ding'); g.burst(to.x, to.y, { n: 8, shape: 'star', power: 220, size: 12 })
    })
    return true
  }
  put(s: Snapshot): void { const i = this.pictures.indexOf(null); if (i >= 0 && !this.pictures.some(p => p && sameLook(p, s))) { this.pictures[i] = s; this.redraw(i) } }
  redraw(i: number): void { const s = this.pictures[i]; if (s) drawPicture(this.canvases[i], s, 66, 82) }

  at(p: Pt): number { return this.frames.findIndex(f => Math.abs(f.x - p.x) < 58 && Math.abs(f.y - p.y) < 62) }
  swing(i: number): void {
    const j = this.frames[i]
    void j.wobble(this.g.rnd.pick([-16, 16])); this.g.sfx('knock', { pitch: 1.2 + i * 0.1, vol: 0.5 })
  }
  /** Take all pictures off the wall. */
  empty(): void { for (const c of this.canvases) c.draw('') }
}
