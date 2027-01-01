import { cut, type Move, type Pt } from '../../kit'
import { SETS } from './doodles'
import { ENOUGH, GH, GW } from './glass'
import { L } from './lines'
import { NAMES } from './passengers'
import { clearIn, type Field } from './reading'
import type { Ride, Scene } from './ride'

const QUIET = 14, OWN_EVERY = 1.2
/** Size of the stamp and its postmark. */
const STAMP = 0.68
/**
 * Where they hide the least of the drawing: top right, where stamps belong, or in another corner; the postmark beside the
 * stamp, or under it when there are lines. Its waves always run towards the middle.
 */
function stampSpot(f: Field): { side: number; stamp: Pt; seal: Pt } {
  const spots = [false, true].flatMap(under => [[1, 0], [-1, 0], [1, 1], [-1, 1]].map(([side, low]) => {
    const stamp = { x: side > 0 ? GW - 86 : 86, y: low ? GH - 96 : 96 }, seal = under ? { x: stamp.x - side * 12, y: stamp.y + (low ? -84 : 84) } : { x: stamp.x - side * 74, y: stamp.y - 2 }
    return { side, stamp, seal, hides: clearIn(f, stamp.x - 54, stamp.y - 62, 108, 124) + clearIn(f, seal.x - (side > 0 ? 132 : 42), seal.y - 44, 174, 88) }
  }))
  return spots.reduce((best, q) => (q.hides < best.hides - 5 ? q : best))
}

/** The last stop above the harbour: every touch sends up a rocket, and the rockets colour the child's lines. */
export class Finale implements Scene {
  readonly playful = true
  /** A tap only launches; whoever wants to go on drawing pulls a line. So the picture survives the party. */
  readonly tapsDraw = false
  bellLit = false
  /** Nobody has drawn in the tunnel. Then taps leave dots, too, until there is something for the rockets to light. */
  private blank = false
  get wantsDots(): boolean { return this.on && this.blank && this.r.glass.ink < 300 }
  /** Still no line worth a postcard. */
  private get bare(): boolean { return this.blank && this.r.glass.ink < ENOUGH }
  private on = false
  private touches = 0
  private touchedAt = 0
  private askedAt = -9
  private over: (() => void) | null = null
  constructor(private r: Ride) {}

  async run(): Promise<void> {
    const { r } = this, { g, bus, out, glass, speech, snd } = r
    r.scene = this
    speech.say(L.tipi.lastStop, { ride: true, now: true })
    g.earn()
    g.sfx('fren', { vol: 0.55 }); void out.brake()
    out.startBay()
    // Glass wiped clean has no lines to light: everybody breathes, and what hides in the fog comes back.
    if (glass.wipedShare > (glass.hidden && glass.page.wiped ? 0.45 : 0.7) || glass.ink < 60) this.steam(0.2)
    else bus.sway(1)
    await g.wait(0.35)
    await g.tween(out, { bay: 1 }, { d: 0.9, ease: 'out' })
    snd.music('finale')
    void g.tween(glass, { opacity: 0.72 }, { d: 1 })
    out.onBurst = (_, big) => {
      snd.burst(big)
      if (big && g.rnd.chance(0.35)) for (const n of NAMES) if (!bus.crew[n].busy) void bus.crew[n].s.hop(12)
    }
    this.on = this.bellLit = true; this.touchedAt = g.clock.now
    this.blank = glass.ink < 60
    glass.keep()
    this.look()
    this.launch({ x: 360, y: 230 }, 330)
    g.after(0.9, () => { if (this.touches < 5) speech.say(L.tipi.fireworks, { instruct: true, times: 2 }); if (this.bare) r.showMove() })
    // The show goes on by itself, and ends only when nobody has touched anything for a good while.
    let own = 0
    const stopTick = g.tick(dt => {
      if ((own += dt) >= OWN_EVERY && this.on) { own = 0; this.launch({ x: g.rnd.float(110, 610), y: g.rnd.float(110, 400) }, g.rnd.float(250, 320)) }
      if (this.on && !r.fingers.busy && g.clock.now - this.touchedAt > QUIET) this.over?.()
    })
    await new Promise<void>(done => { this.over = done })
    this.on = this.bellLit = false; stopTick()
    // Who has rubbed the whole pane clear while it was flashing still gets the drawing of the tunnel on the postcard.
    if (glass.wipedShare > 0.5 && glass.hidden) { this.steam(0); await g.wait(1.9) }
    // Nobody has touched the glass at all? Then the last rocket writes something on it.
    if (glass.ink < 60) SETS[3][0].forEach((p, i, all) => { if (i) glass.line(all[i - 1], p) })
    out.lightEverything(); void g.tween(glass, { opacity: 0.36, night: 0.92 }, { d: 0.8 })
    snd.burst(true); this.look()
    await g.wait(0.9)
    this.postmark()
    await g.wait(1.5)
    // For the pole, now that the flash has gone.
    r.keep(r.snap().toDataURL('image/jpeg', 0.82))
  }
  /** All four breathe, and the drawing in the fog comes back. */
  private steam(delay: number): void {
    const { r } = this, { g, bus } = r
    const fog = () => { g.sfx('hoh', { vol: 0.65, pitch: 0.85 }); r.changeSheet(NAMES.map(n => bus.toGlass(bus.crew[n].mouth))) }
    NAMES.forEach((n, i) => g.after(delay + i * 0.05, () => void bus.breath(n, i ? {} : { onBlow: fog })))
  }
  private look(): void {
    const { g, bus } = this.r
    bus.everybody('wow'); g.sfx('oooo')
    NAMES.forEach((n, i) => g.after(i * 0.07, () => { if (!bus.crew[n].busy) void bus.crew[n].s.hop(34) }))
    g.after(1.6, () => bus.everybody('joy'))
  }
  private launch(p: Pt, r?: number): void { this.r.out.launch(p, r); this.r.snd.rocket() }

  bell(): void { if (this.on) { this.r.snd.bell(); this.launch({ x: 360, y: 250 }, 540) } }
  touched(p: Pt, q: Pt | null): void {
    if (!this.on) return
    this.touches++; this.touchedAt = this.r.g.clock.now
    // Beside the glass a finger still aims: straight above it.
    const at = q ?? this.r.bus.toGlass(p)
    this.launch({ x: Math.max(60, Math.min(GW - 60, at.x)), y: q ? q.y : Math.max(90, Math.min(300, at.y * 0.4)) })
  }
  drawn(): void { this.touchedAt = this.r.g.clock.now }
  move(): Move | null {
    if (this.on && this.bare) return { path: SETS[3][this.touches % 3].map(p => this.r.bus.toStage(p)) }
    return this.on && (this.touches < 5 || this.r.g.clock.now - this.askedAt < 4) ? { tap: this.r.bus.toStage({ x: 180 + (this.touches % 5) * 90, y: 180 + (this.touches % 2) * 130 }) } : null
  }
  hint(asked: boolean): boolean {
    const now = this.r.g.clock.now
    // Whoever asks wants more, so the show goes on.
    if (asked) this.askedAt = this.touchedAt = now
    this.r.speech.say(this.on ? (this.bare ? L.tipi.draw : L.tipi.fireworks) : L.tipi.lastStop, { times: 2, instruct: true, asked })
    return this.on
  }

  /** Pat! The window is a postcard. */
  private postmark(): void {
    const { g, bus, glass } = this.r
    glass.hideGhost()
    const teeth = (n: number, w: number, x: number, y: number, dx: number, dy: number) => Array.from({ length: n }, (_, i) => `<circle cx="${x + dx * (i + 0.5) * (w / n)}" cy="${y + dy * (i + 0.5) * (w / n)}" r="7"/>`).join('')
    const stamp = `<g fill="#FFFDF7">${teeth(8, 152, -64, -76, 0, 1)}${teeth(8, 152, 64, -76, 0, 1)}${teeth(7, 128, -64, -76, 1, 0)}${teeth(7, 128, -64, 76, 1, 0)}</g>` + cut.rect(-64, -76, 128, 152, 4, '#FFFDF7', { sh: 5 }) + `<rect x="-52" y="-64" width="104" height="128" rx="3" fill="#35B7C9"/><g fill="none" stroke="#C9762E" stroke-width="24"><circle r="30"/></g><g fill="#FFF0C2">${[0, 1, 2, 3, 4, 5, 6].map(i => `<circle cx="${(Math.cos(i * 0.9) * 30).toFixed(1)}" cy="${(Math.sin(i * 0.9) * 30).toFixed(1)}" r="4"/>`).join('')}</g>`
    const { side, stamp: at, seal: sealAt } = stampSpot(glass.read())
    const post = `<g fill="none" stroke="#FFFDF7" stroke-width="7" stroke-linecap="round" opacity=".9"><circle r="58"/><circle r="40"/>${[-24, 0, 24].map(y => `<path d="M${side > 0 ? -190 : 82} ${y}q18 -13 36 0t36 0t36 0"/>`).join('')}</g>`
    const parent = bus.onPane, frame = g.add('', { parent, inert: true, scale: 1.12, alpha: 0 }), mark = g.add(stamp, { parent, inert: true, scale: 2.4, alpha: 0, rot: 5 * side }), seal = g.add(post, { parent, inert: true, scale: 2, alpha: 0, rot: -12 * side })
    // They come down from above; once they lie there, they turn with the screen.
    let down = false
    const lie = () => { const { k } = bus.lay.glass; frame.scale = k; mark.scale = seal.scale = k * STAMP }
    g.onLayout(() => {
      const c = bus.toStage({ x: GW / 2, y: GH / 2 }), s = bus.toStage(at), m = bus.toStage(sealAt)
      frame.draw(`<path d="M${-GW / 2 - 6} ${-GH / 2 - 6}h${GW + 12}v${GH + 12}h${-GW - 12}Z M${-GW / 2 + 24} ${-GH / 2 + 24}v${GH - 48}h${GW - 48}v${-GH + 48}Z" fill="#FFFDF7" fill-rule="evenodd"/>`)
      frame.at(c.x, c.y); mark.at(s.x, s.y); seal.at(m.x, m.y)
      if (down) lie()
    })
    const { k } = bus.lay.glass
    void frame.to({ scale: k, alpha: 1 }, { d: 0.25, ease: 'back' }); g.sfx('snap')
    void mark.to({ scale: k * STAMP, alpha: 1 }, { d: 0.22, delay: 0.35, ease: 'in' })
    void seal.to({ scale: k * STAMP, alpha: 1 }, { d: 0.2, delay: 0.75, ease: 'in' })
    g.after(0.56, () => g.sfx('drop')); g.after(0.95, () => { g.sfx('thud'); void frame.squash(0.02); down = true; lie() })
  }
}
