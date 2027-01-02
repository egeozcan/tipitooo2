import type { Pt, Sprite } from '../../kit'
import type { Kitchen } from './kitchen'
import { MOUTH, lidArt } from './pot-art'

/** Its size while it lies on the grass. */
const LYING = 0.4, REACH = 200
/** And as a hat. */
const HAT = 0.36

/** The big lid. It lies still on the grass: whoever puts it on has decided to. */
export class Lid {
  /** What is held and touched; the dome inside it has its own size, so that it can be small on the grass and big on the pot. */
  readonly sprite: Sprite
  readonly dome: Sprite
  place: 'away' | 'grass' | 'hand' | 'fly' | 'pot' = 'away'
  /** Let go above the pot. */
  onDrop: () => void = () => {}
  private finger: Pt = { x: 0, y: 0 }
  /** The child let go herself. */
  private meant = false
  /** On Döndü's head. */
  private worn = false
  private drag

  constructor(private k: Kitchen) {
    const { g } = k
    this.sprite = g.add('', { parent: k.layers.top })
    this.dome = g.add(lidArt(), { parent: this.sprite, scale: LYING })
    this.sprite.setHit([-88, -66, 176, 116]); this.sprite.visible = false
    this.drag = g.drag(this.sprite, {
      home: false, keep: true, quiet: true, lift: 1.05,
      onGrab: p => { this.finger = p; this.place = 'hand'; k.lastTouch = g.clock.now; void this.dome.to({ scale: 0.7, rot: -7 }, { d: 0.25, ease: 'back' }); g.sfx('grab', { pitch: 0.7 }); k.tune.tin(0.8, 0.5) },
      onMove: p => { this.finger = p },
      onEnd: cancelled => { this.meant = !cancelled; this.back() },
      onMiss: () => { const m = k.pot.mouth, d = (p: Pt) => Math.hypot(p.x - m.x, p.y - m.y); if (this.meant && Math.min(d(this.finger), d(this.sprite)) < REACH && !k.paused) this.onDrop() },
    })
    g.tap(this.sprite, () => this.rattle())
    k.extras.add(() => this.update())
    g.onLayout(() => { if (this.worn) { const { head } = k.dondu; this.sprite.at(head.x, head.y) } else if (this.place === 'grass' || this.place === 'fly') this.lie() })
  }
  private lie(): void { const { lid } = this.k.l; this.sprite.stop(); this.place = 'grass'; this.sprite.at(lid.x, lid.y); this.sprite.rot = 0; this.dome.stop(); this.dome.scale = LYING; this.dome.rot = 0 }
  private update(): void { this.drag.enabled = (this.place === 'grass' && !this.k.paused) || this.place === 'hand' }
  rattle(): void { this.k.g.sfx('tikir', { vol: 0.8 }); this.k.tune.tin(1.1, 0.5); void this.dome.wobble(8); void this.dome.squash(0.06) }
  /** Lying on the pot: lets somebody out on one side (0…1), and rattles. */
  gape(open: number, side: number, shake: number): void {
    const t = this.k.g.clock.now
    this.sprite.at(-side * open * 26, MOUTH.y - open * 50 - Math.abs(Math.sin(t * 27)) * shake * 16); this.sprite.rot = -side * open * 15 + Math.sin(t * 34) * shake * 4
  }
  /** Rolls in from the side and falls flat. */
  async rollIn(): Promise<void> {
    const { g, l } = this.k
    this.place = 'fly'; this.sprite.visible = true
    this.sprite.at(l.offstage, l.lid.y - 40); this.sprite.rot = 500
    void this.sprite.to({ rot: 0 }, { d: 1, ease: 'out' })
    await this.sprite.to({ x: l.lid.x, y: l.lid.y }, { d: 1, ease: 'out' })
    if (this.place !== 'fly') return
    this.place = 'grass'
    void this.dome.wobble(14); this.k.tune.tin(0.7, 0.8); g.sfx('tikir', { vol: 0.5 })
  }
  private back(): void {
    const { g, l } = this.k
    this.place = 'fly'
    void this.dome.to({ scale: LYING, rot: 0 }, { d: 0.3 })
    void this.sprite.to({ rot: 0 }, { d: 0.3 })
    void this.sprite.leap(l.lid.x, l.lid.y, { d: 0.4, height: 50 }).then(() => { if (this.place === 'fly') { this.place = 'grass'; this.k.tune.tin(0.75, 0.7); g.sfx('drop', { vol: 0.5 }) } })
  }
  /** Flipped off by a pot that is not full enough. */
  flipOff(): void { const { g } = this.k; g.sfx('gegir'); this.k.tune.tin(1, 1); void this.k.pot.rig.squash(0.16); this.k.pot.flash('cheeky', 1); this.sprite.stop(); this.back(); this.sprite.rot = -360; void this.sprite.to({ rot: 0 }, { d: 0.45 }) }
  /** Stands up once, so that everybody has seen it, and then keeps still. */
  standUp(): void { const { g } = this.k; if (this.place !== 'grass') return; void this.dome.to({ rot: -62 }, { d: 0.35, ease: 'back' }).then(async () => { await g.wait(0.5); await this.dome.to({ rot: 0 }, { d: 0.4, ease: 'bounce' }) }); void this.sprite.hop(34, 0.6); this.k.tune.tin(1.2, 0.6) }
  /** Dan! It lands on the pot and becomes part of it. */
  async close(): Promise<void> {
    const { g, pot } = this.k, m = pot.mouth
    this.sprite.stop(); this.place = 'fly'; this.worn = false
    void this.dome.to({ scale: 1, rot: 0 }, { d: 0.22 })
    await this.sprite.leap(m.x, m.y, { d: 0.26, height: 60 })
    this.ride(); this.dome.stop(); this.dome.scale = 1; this.dome.rot = 0
    this.k.tune.dong(0.8, 1); g.sfx('thud', { pitch: 1.2 }); void pot.rig.squash(0.2)
    g.burst(m.x, m.y + 60, { n: 16, shape: 'dot', colors: ['#ffffff', '#F4A868'], power: 420, spread: 360, size: 16, life: 0.5 })
  }
  /** Moves with the pot from now on. Fingers go through it, because whoever drags here wants to stir. */
  private ride(): void { this.place = 'pot'; this.k.world.steaming = 0; this.sprite.moveTo(this.k.pot.rig); this.sprite.at(0, MOUTH.y); this.sprite.rot = 0; this.sprite.scale = 1; this.sprite.touchable = false }
  /** Leaves the pot: from now on it is somewhere in the meadow. */
  private unhook(): void { if (this.place !== 'pot') return; const p = this.k.pot.at(this.sprite.x, this.sprite.y); this.sprite.moveTo(this.k.layers.top); this.sprite.at(p.x, p.y); this.sprite.touchable = true }
  /** Where to put it while she tips the pot? On her head. */
  async hat(height = 70): Promise<void> {
    const { head } = this.k.dondu
    this.unhook(); this.place = 'fly'; this.worn = true; this.k.tune.tin(1, 0.7)
    void this.dome.to({ scale: HAT, rot: -9 * this.k.l.dondu.side }, { d: 0.35 })
    if (height > 200) { this.sprite.rot = 720; void this.sprite.to({ rot: 0 }, { d: 0.9 }) }
    await this.sprite.leap(head.x, head.y, { d: height > 200 ? 0.9 : 0.4, height })
    this.k.tune.tin(0.9, 0.9)
  }
  /** Rolls back to its place on the grass. */
  rollBack(): void { const { l, tune } = this.k; this.unhook(); this.place = 'fly'; this.worn = false; void this.dome.to({ scale: LYING, rot: 0 }, { d: 0.7 }); void this.sprite.to({ rot: 360 }, { d: 0.95, ease: 'out' }).then(() => { this.sprite.rot = 0 }); void this.sprite.leap(l.lid.x, l.lid.y, { d: 0.95, height: 230 }).then(() => { if (this.place === 'fly') { this.place = 'grass'; tune.tin(0.7, 1); void this.dome.wobble(12) } }) }
}
