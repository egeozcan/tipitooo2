import type { Game, Pt, Sprite } from '../../kit'
import type { Box } from './layout'

/** Two contacts closer together than this are one fat finger. */
const ONE_KNOCK = 0.09

export interface Pad {
  readonly sprite: Sprite
  place: (b: Box) => void
  enable: () => void
  /** A finger that landed beside the plate and means the same. */
  knock: (p: Pt) => void
}
/**
 * The invisible plate that feels knocks. Every finger that lands is a knock, also a second hand while the first
 * still rests, so it listens to touches as a drag (first finger, which may go on to rub) and as a tap (all others).
 * It feels nothing until it is enabled. `stir` hears of every touch and movement.
 */
export function knockPad(g: Game, parent: Sprite, o: { knock: (p: Pt) => void; rub: (p: Pt) => void; stir: (p: Pt, landed?: boolean) => void }): Pad {
  const own = g.add('', { parent }), sprite = g.add('<rect fill="transparent"/>', { parent: own }), rect = sprite.$('rect')!
  let last = -1, lifted = -1, rubbed = 0
  const knock = (p: Pt) => {
    if (g.clock.now - last < ONE_KNOCK) return
    last = g.clock.now
    o.knock(p)
  }
  const drag = g.drag(sprite, {
    quiet: true, keep: true, lift: 1,
    limit: () => ({ x: sprite.data.x, y: sprite.data.y }),
    onGrab: p => { rubbed = 0; o.stir(p, true); knock(p) },
    onMove: p => { o.stir(p); if (++rubbed % 4 === 3) { g.noise({ type: 'highpass', from: 2600, dur: 0.07, vol: 0.09 }); o.rub(p) } },
    onEnd: () => { lifted = g.clock.now },
  })
  // The kit reports a short touch as a tap when it ends; that finger has knocked already.
  const tap = g.tap(sprite, () => { if (lifted !== g.clock.now) knock(sprite.center()) })
  drag.enabled = tap.enabled = false
  return {
    sprite, knock,
    enable() { drag.enabled = tap.enabled = true },
    place(b) {
      // The same rectangle all the time: a finger may be resting on it just now.
      for (const [k, v] of Object.entries({ x: -b.w / 2, y: -b.h / 2, width: b.w, height: b.h })) rect.setAttribute(k, String(v))
      sprite.data.x = b.x + b.w / 2; sprite.data.y = b.y + b.h / 2
      sprite.at(sprite.data.x, sprite.data.y)
      drag.home = { x: sprite.x, y: sprite.y }
    },
  }
}
