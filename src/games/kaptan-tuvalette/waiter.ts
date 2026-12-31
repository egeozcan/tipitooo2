import type { Game, Sprite } from '../../kit'
import { type Place, type RoomId } from './deck'
import { dirOf, floorOf } from './layout'
import { at, oval } from './palette'
import { print } from './prints'
import type { Ship } from './ship'

/** Çaycı Bahri on his errands: he leans in to show the way, toots through the empty roll, and brings tea on deck. At home he is missing meanwhile. */
export class Waiter {
  private turn = 0
  private spot: (() => void) | null = null
  /** The glass he offers the captain. */
  readonly glass: Sprite
  constructor(private g: Game, private ship: Ship) {
    this.glass = g.add('', { parent: ship.layer.top })
    this.glass.visible = false
    ship.onPlace.add(() => this.spot?.())
  }
  private get me(): Sprite { return this.ship.guide.root }
  private out(layer: Sprite, spot: () => void): void {
    this.turn++
    this.spot = spot
    this.me.stop(); this.me.moveTo(layer); this.me.visible = true; this.ship.cabins.A1.person.root.visible = false
    this.me.rot = 0; this.me.sx = this.me.sy = 1; this.me.alpha = 1
    spot()
  }
  leave(d = 0.18): void {
    if (!this.spot) return
    const mine = ++this.turn
    this.spot = null
    void this.me.to({ alpha: 0 }, { d }).then(() => { if (mine === this.turn) { this.me.visible = false; this.ship.cabins.A1.person.root.visible = true } })
  }
  /** Leans in through the exit that leads on, and shows it with his tray. */
  lean(from: RoomId, to: Place): void {
    const { ship, me } = this, dir = dirOf(ship.l, from, to)
    this.out(ship.layer.play, () => {
      const l = ship.l, c = l.at[from], fl = floorOf(l, from), half = l.room.w / 2
      if (dir === 'left') { me.at(c.x - half - 10, fl); me.sx = -1; me.rot = 9 }
      else if (dir === 'right') { me.at(c.x + half + 10, fl); me.rot = -9 }
      // Head first down the hatch, or up to the waist out of the one in the floor.
      else if (dir === 'up') { me.at(c.x - 4, c.y - l.room.h / 2 - 84); me.rot = 180 }
      else me.at(c.x + 62, fl + 62)
    })
    me.toBack()
    const x = me.x, y = me.y
    if (dir === 'left' || dir === 'right') { me.x = x + (dir === 'left' ? -70 : 70); void me.to({ x }, { d: 0.35, ease: 'back' }) }
    else { me.y = y + (dir === 'up' ? -90 : 90); void me.to({ y }, { d: 0.35, ease: 'back' }) }
    const mine = this.turn
    this.g.after(0.45, () => { if (mine === this.turn) ship.guide.act() })
    this.g.after(2.6, () => { if (mine === this.turn) this.leave() })
  }
  /** Bends down to the bare tube and blows. */
  toot(room: RoomId): void {
    const { ship, me, g } = this
    this.out(ship.layer.play, () => { me.at(ship.l.at[room].x + 92, floorOf(ship.l, room)); me.sx = -1 })
    me.toBack(); me.sy = 0.2
    void me.to({ sy: 1 }, { d: 0.22, ease: 'back' })
    const mine = this.turn
    g.after(0.3, () => { if (mine === this.turn) void me.to({ rot: -24 }, { d: 0.16, ease: 'back' }) })
    g.after(0.95, () => { if (mine === this.turn) void me.to({ rot: 0 }, { d: 0.3, ease: 'elastic' }) })
    g.after(2.8, () => { if (mine === this.turn) this.leave() })
  }
  /** Pops out of the hatch before the loo with a very large glass. */
  serve(): void {
    const { ship, me, glass } = this
    this.out(ship.layer.top, () => {
      const { door, deck, close } = ship.l
      me.at(door.x + door.w / 2 - 4, deck + 2); me.scale = 0.8
      glass.at(door.x + door.w / 2 + 56, deck - 74); glass.setHit(82 / close.s)
    })
    me.sy = 0.1
    void me.to({ sy: 0.8 }, { d: 0.28, ease: 'back' })
    glass.draw(oval(0, 27, 32, 7, '#B9C4CF') + at(0, 2, print('cay', 52))).toFront()
    glass.visible = true; glass.alpha = 1; glass.scale = 0
    void glass.to({ scale: 1 }, { d: 0.34, ease: 'back', delay: 0.12 })
    glass.idle('pulse', 0.9, 1.3)
    this.g.sfx('ding', { pitch: 1.3 })
  }
}
