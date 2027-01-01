import type { Game } from '../../kit'
import type { Guest, Head } from './guest'
import { freshLook, type Eyes, type Mouth } from './heads'
import type { Umbrella } from './outside'
import type { Reaction } from './reading'

/** Everything a head at the window can do. A new act cuts off the one before; `alive` tells whether this one still counts. */
export class Actor {
  private turn = 0
  constructor(private g: Game, readonly h: Head, private umbrella: Umbrella) {}

  /** Back to a calm face; returns the check for the new act. */
  private start(): () => boolean {
    const mine = ++this.turn, { h } = this, fresh = freshLook()
    this.g.clock.stop(h.look); this.g.clock.stop(h.hand)
    void this.g.tween(h, { tilt: 0, sx: 1, sy: 1, shy: 0 }, { d: 0.15 })
    h.hand.show = 0
    Object.assign(h.look, fresh, { gap: h.look.gap, lx: h.look.lx, ly: h.look.ly, flat: h.look.flat })
    return () => mine === this.turn
  }
  /** Stop acting, for instance to leave. */
  rest(): void { this.start() }
  /** Still for the photo, this very moment: nothing before the face, and proud of what it wears (or not). */
  pose(bare: boolean): void {
    this.start()
    const { h } = this
    this.g.clock.stop(h)
    Object.assign(h, { tilt: 0, sx: 1, sy: 1, shy: 0, roll: 0, crisp: Math.round(h.crisp) })
    Object.assign(h.look, { swell: 1, lid: 0, flat: 0 })
    if (bare) this.face('cross', 'wavy'); else this.face('open', 'grin')
  }
  /** Bye-bye, on the right (1) or on the left (-1) of the face. */
  async wave(side: number): Promise<void> {
    const { g, h } = this, alive = this.start()
    this.face('happy', 'grin')
    Object.assign(h.hand, { x: side * 226, y: -70, rot: side * -14, show: 0 }); void g.tween(h.hand, { show: 1 }, { d: 0.2, ease: 'back' })
    for (let i = 0; i < 5; i++) { await g.tween(h.hand, { rot: side * (i % 2 ? -18 : 16) }, { d: 0.14, ease: 'inOut' }); if (!alive()) return }
  }
  private face(eyes: Eyes, mouth: Mouth): void { this.h.look.eyes = eyes; this.h.look.mouth = mouth }
  private async nod(deg: number, d = 0.2): Promise<void> { await this.g.tween(this.h, { tilt: deg }, { d, ease: 'inOut' }) }
  private pop(amount: number): void { this.h.sx = 1 + amount; this.h.sy = 1 - amount; void this.g.tween(this.h, { sx: 1, sy: 1 }, { d: 0.6, ease: 'elastic' }) }

  /** The bell was pressed too early, or somebody poked the nose. */
  hop(): void { this.pop(0.14); this.g.sfx('boing', { pitch: 1.2, vol: 0.6 }) }
  async giggle(): Promise<void> {
    const alive = this.start()
    this.face('happy', 'grin'); this.g.sfx('giggle', { pitch: this.h.scale > 1.5 ? 0.6 : this.h.scale < 0.7 ? 1.4 : 1 })
    for (const a of [5, -5, 4, -4, 0]) { await this.nod(a, 0.09); if (!alive()) return }
    this.face('open', 'smile')
  }

  async react(r: Reaction): Promise<void> {
    const { g, h } = this, alive = this.start()
    const until = async (sec: number) => { await g.wait(sec); return alive() }
    switch (r) {
      case 'oh': {
        this.face('shut', 'smile')
        if (!await until(0.18)) return
        this.face('wide', 'oh'); h.look.brow = 1; g.sfx('pop', { pitch: 1.3 })
        h.look.swell = 1.45; void g.tween(h.look, { swell: 1.12 }, { d: 0.8, ease: 'elastic' }); this.pop(-0.1)
        if (!await until(1)) return
        h.look.mouth = 'grin'
        for (const a of [-6, 6, 0]) { await this.nod(a, 0.25); if (!alive()) return }
        break
      }
      case 'frame': {
        this.face('happy', 'proud'); await this.nod(-9, 0.3)
        if (!await until(0.7)) return
        this.face('wink', 'proud'); await this.nod(9, 0.3); g.sfx('sparkle', { vol: 0.5 })
        if (!await until(0.8)) return
        await this.nod(0)
        break
      }
      case 'bare': {
        this.face('cross', 'wavy'); g.sfx('hmm', { pitch: 1.2 })
        void g.tween(h, { sx: 1.07, sy: 1.07 }, { d: 0.35 })
        for (const a of [-7, 7, -4]) { await this.nod(a, 0.32); if (!alive()) return }
        await this.nod(0)
        return
      }
      case 'rainbow': {
        this.face('wide', 'grin'); this.twirl()
        for (const a of [-8, 8, -8, 8, 0]) { await this.nod(a, 0.3); if (!alive()) return }
        break
      }
      case 'hair': {
        this.face('open', 'smile'); h.look.brow = 0.8
        // Inside the window, however close to its edge the crown is.
        const top = Math.max(-176, -(Math.abs(h.rot) > 90 ? 530 - h.y : h.y - 30) / h.scale)
        Object.assign(h.hand, { x: 80, y: top, rot: -64, show: 0 }); void g.tween(h.hand, { show: 1 }, { d: 0.25, ease: 'back' })
        if (!await until(0.25)) return
        for (let i = 0; i < 4; i++) {
          void g.tween(h.hand, { y: top - 22, x: i % 2 ? 90 : 34 }, { d: 0.15 }); if (!await until(0.15)) return
          void g.tween(h.hand, { y: top + 8 }, { d: 0.12, ease: 'in' }); if (!await until(0.12)) return
          g.sfx('tap', { pitch: 0.7, vol: 0.5 }); this.pop(0.04)
        }
        this.face('happy', 'proud'); void g.tween(h.hand, { show: 0 }, { d: 0.25 })
        if (!await until(0.7)) return
        break
      }
      case 'beard': {
        this.face('open', 'smile'); h.look.brow = 0.6
        Object.assign(h.hand, { x: 34, y: 96, rot: -10, show: 0 }); void g.tween(h.hand, { show: 1 }, { d: 0.25, ease: 'back' })
        void this.nod(8, 0.3)
        if (!await until(0.3)) return
        for (let i = 0; i < 3; i++) {
          void g.tween(h.hand, { y: 180 }, { d: 0.28, ease: 'inOut' }); g.sfx('rustle', { vol: 0.5 }); if (!await until(0.28)) return
          void g.tween(h.hand, { y: 100 }, { d: 0.16 }); if (!await until(0.16)) return
        }
        this.face('happy', 'proud'); void g.tween(h.hand, { show: 0 }, { d: 0.25 }); await this.nod(0)
        break
      }
      case 'who': {
        this.face('open', 'oh'); h.look.brow = 1
        for (const a of [-13, 13, 0]) { void g.tween(h, { sx: a ? 0.93 : 1 }, { d: 0.25 }); await this.nod(a, 0.3); if (!await until(0.28)) return }
        h.look.mouth = 'grin'; this.pop(0.08)
        break
      }
    }
    if (await until(1.2)) this.face('open', 'smile')
  }

  private twirl(): void { void this.g.tween(this.umbrella, { rot: this.umbrella.rot + Math.PI * 3 }, { d: 1.9, ease: 'inOut' }); this.g.sfx('whoosh', { pitch: 0.8 }) }

  /** Everybody's own little number, behind the drawing, which stays where it is. */
  async show(): Promise<void> {
    const { g, h } = this, alive = this.start()
    const until = async (sec: number) => { await g.wait(sec); return alive() }
    switch (h.who) {
      case 'uncle':
        this.face('open', 'proud')
        for (let i = 0; i < 6; i++) { void g.tween(h.look, { brow: i % 2 ? -0.7 : 1.5 }, { d: 0.12 }); g.sfx('boing', { pitch: (h.scale > 1.5 ? 0.7 : 1.2) + (i % 2) * 0.3, vol: 0.35 }); if (!await until(0.19)) return }
        this.face('wink', 'grin')
        break
      case 'auntie':
        this.face('open', 'smile'); void this.nod(-8, 0.25)
        for (let i = 0; i < 3; i++) { h.look.lid = 1; g.sfx('tap', { pitch: 1.5, vol: 0.4 }); if (!await until(0.12)) return; h.look.lid = 0; if (!await until(0.16)) return }
        await this.nod(0); this.face('wink', 'smile')
        break
      case 'hood':
        this.face('open', 'smile'); void g.tween(h, { shy: 1 }, { d: 0.2 }); g.sfx('swish')
        if (!await until(0.85)) return
        void g.tween(h, { shy: 0 }, { d: 0.14, ease: 'back' }); this.face('wide', 'grin'); this.pop(-0.14); g.sfx('squeak')
        break
      case 'cat':
        this.face('shut', 'tongue'); Object.assign(h.hand, { x: 40, y: 70, rot: -20, show: 0 }); void g.tween(h.hand, { show: 1 }, { d: 0.25, ease: 'back' })
        if (!await until(0.5)) return
        this.face('happy', 'smile')
        for (let i = 0; i < 3; i++) {
          void g.tween(h.hand, { x: 92, y: -150, rot: -52 }, { d: 0.22, ease: 'inOut' }); if (!await until(0.24)) return
          void g.tween(h.hand, { x: 96, y: 0, rot: -58 }, { d: 0.26, ease: 'inOut' }); g.sfx('rustle', { pitch: 1.3, vol: 0.4 }); if (!await until(0.27)) return
        }
        void g.tween(h.hand, { show: 0 }, { d: 0.2 })
        break
      case 'boy':
        for (const a of [14, -14, 14, -14, 0]) { this.face(a > 0 ? 'wink' : 'wide', 'tongue'); await this.nod(a, 0.24); if (!alive()) return }
        g.sfx('giggle', { pitch: 1.2 })
        break
      case 'mouse':
        this.face('happy', 'grin'); g.sfx('squeak', { pitch: 1.4 })
        for (let i = 0; i < 6; i++) { void g.tween(h.look, { brow: i % 2 ? -1 : 1 }, { d: 0.08 }); await this.nod(i % 2 ? 5 : -5, 0.11); if (!alive()) return }
        await this.nod(0)
        break
      case 'melon':
        g.sfx('drumroll', { vol: 0.5 }); void g.tween(h, { roll: h.roll + 360 }, { d: 1.3, ease: 'inOut' })
        if (!await until(1.35)) return
        this.pop(0.12); g.sfx('thud', { pitch: 1.4, vol: 0.6 })
        break
      case 'simit':
        // Like a coin that is about to fall over.
        for (let i = 0; i < 8; i++) {
          const k = 1 - i / 8, d = 0.09 + k * 0.08
          void g.tween(h, { sx: i % 2 ? 1 : 1 - 0.62 * k, tilt: (i % 2 ? 9 : -9) * k }, { d, ease: 'inOut' })
          g.note('wood', 72 + i, { vol: 0.25 }); if (!await until(d)) return
        }
        void g.tween(h, { sx: 1, tilt: 0 }, { d: 0.12 })
        break
      case 'moon':
        g.sfx('sparkle', { vol: 0.6 }); void g.tween(h, { twirl: h.twirl + Math.PI * 6 }, { d: 1.7, ease: 'inOut' })
        for (const a of [-7, 7, -7, 0]) { await this.nod(a, 0.4); if (!alive()) return }
        break
    }
    if (await until(1.1)) this.face('open', 'smile')
  }
  /** A thing without a face shrugs. */
  async shrug(): Promise<void> {
    const alive = this.start()
    for (const a of [-10, 10, -6, 0]) { this.g.sfx('tap', { pitch: 0.6, vol: 0.4 }); await this.nod(a, 0.24); if (!alive()) return }
  }
  /** A bare twin looks daggers at the other one. */
  sulk(side: number): void {
    this.start()
    this.face('open', 'sad'); this.h.look.brow = -1
    void this.nod(side * 9, 0.3)
  }
  /** Tık tık: here is still room. */
  async knock(x: number, y: number, tick: () => void): Promise<void> {
    // On the chin the arm comes from below, higher up from the side, so that it never hides the face.
    const { g, h } = this, alive = this.start(), rot = y > 0 ? -16 : -76, a = (rot * Math.PI) / 180
    const off = (d: number) => ({ x: x - Math.sin(a) * d, y: y + Math.cos(a) * d })
    this.face('open', 'grin'); h.look.brow = 0.8
    Object.assign(h.hand, { ...off(44), rot, show: 0 }); void g.tween(h.hand, { show: 1 }, { d: 0.28, ease: 'back' })
    await g.wait(0.35)
    for (let i = 0; i < 2; i++) {
      if (!alive()) return
      tick()
      for (let k = 0; k < 2; k++) { void g.tween(h.hand, off(22), { d: 0.07 }); await g.wait(0.08); if (!alive()) return; void g.tween(h.hand, off(44), { d: 0.07 }); await g.wait(0.08); if (!alive()) return }
      await g.wait(0.5)
    }
    if (alive()) void g.tween(h.hand, { show: 0 }, { d: 0.25 })
  }
}

export const actorsFor = (g: Game, guest: Guest, u: Umbrella): Actor[] => guest.heads.map(h => new Actor(g, h, u))
