import type { Game } from '../../kit'
import type { Act } from './gags'
import type { Guest } from './guest'
import { layoutOf } from './layout'
import { P } from './palette'
import type { Stand } from './stand'

/** The sieve flies over and golden sugar rains on him. Once it has begun it follows him, whatever the child does next. */
export async function pourGold(g: Game, guest: Guest, stand: Stand, act: Act): Promise<void> {
  const { k } = layoutOf(g), from = stand.toStage({ x: 0, y: -330 })
  // If he is lifted into the stand meanwhile, his own numbers are those of the plate.
  const above = () => { const up = stand.guests.includes(guest), c = up ? stand.toStage(guest.centre()) : guest.centre(); return { x: c.x, y: Math.max(60, c.y - 246 * (up ? stand.group.scale : k)) } }
  const sieve = g.add(stand.sieve.art.innerHTML, { layer: 'front', inert: true, x: from.x, y: from.y, scale: 0.55 })
  for (const f of stand.couple) f.mood('joy')
  guest.setFace('joy')
  void act.to({ arms: 1 }, 0.3)
  void sieve.to({ scale: 1.15 * k }, { d: 0.45 })
  void sieve.leap(above().x, above().y, { d: 0.45, height: 60 })
  g.after(0.5, () => {
    g.sfx('altin')
    let n = 0
    const stop = g.every(0.05, () => {
      const to = above()
      sieve.at(sieve.x + (to.x - sieve.x) * 0.3, sieve.y + (to.y - sieve.y) * 0.3)
      sieve.rot = Math.sin(n * 2.2) * 9
      if (n === 6) guest.gild()
      g.burst(sieve.x + g.rnd.float(-46, 46) * k, sieve.y + 64 * k, { n: 5, shape: ['dot', 'star'], colors: [P.gold, P.gold2, '#fff'], power: 60, gravity: 900, life: 0.8, size: 15 })
      if (++n < 24) return
      stop()
      void sieve.to({ y: -160, alpha: 0 }, { d: 0.5, ease: 'in' }).then(() => sieve.remove())
      g.sfx('sparkle'); stand.clap()
    })
  })
  await act.wait(1.8)
  await act.to({ arms: 0 }, 0.15)
}
