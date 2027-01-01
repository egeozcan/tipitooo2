import { ease, lighten, type Game, type Pt } from '../../kit'
import { GH, GW } from './glass'
import { P, ROCKETS } from './palette'
import { circle, paint, path, ring, sheet, type Shape } from './shapes'
import { bayPicture, carPicture, CARS, LOOP, SPEED, stripPicture, UMBRELLA, umbrellaPicture, type Car, type District, type Pattern } from './street'

/** An open umbrella behind the glass: whoever holds it, its pattern shows through every line. */
export interface Umbrella { pattern: Pattern; x: number; y: number; rot: number }
interface Burst { x: number; y: number; r: number; t: number; a: string; b: string; seed: number; stamped: boolean }
/** The last burst: colours that stay clean behind the fog. */
const WHEEL = ['#FF4FA0', '#6CCBEE', '#FF7A3D', '#8C5CFF', '#35E0D0', '#FF9FC4', '#5B7BFF', '#FFC21A']
interface Rocket { x: number; y: number; t: number; r: number }
/** A burst grows, stays, fades; never faster than the eye likes. */
const GROW = 0.35, FADE_AT = 0.75, LIFE = 1.7, RISE = 0.42
const NIGHT_GAP = 0.5

const petals = (b: Pick<Burst, 'a' | 'b' | 'seed'>): Shape[] => {
  const n = 12, out: Shape[] = [circle(0, 0, 0.8, b.a)]
  for (let i = 0; i < n; i++) {
    const a = ((i + b.seed) / n) * Math.PI * 2, at = (r: number, o = 0) => `${(Math.cos(a + o) * r).toFixed(3)} ${(Math.sin(a + o) * r).toFixed(3)}`
    out.push(path(`M${at(0.14)}Q${at(0.62, 0.24)} ${at(1)}Q${at(0.62, -0.24)} ${at(0.14)}Z`, i % 2 ? '#FFFDF7' : b.b), circle(Math.cos(a + 0.26) * 0.93, Math.sin(a + 0.26) * 0.93, 0.045, i % 2 ? b.b : b.a))
  }
  return [...out, circle(0, 0, 0.15, '#FFFDF7')]
}

/** Everything behind the glass except the guests' heads: city, vehicles, umbrellas, and the last stop with its rockets. */
export class Outside {
  district: District = 'market'
  private x = 0
  private drive = { v: 1 }
  private car: { kind: Car; x: number } | null = null
  private carIn = Infinity
  private lastCar: Car | null = null
  umbrellas: Umbrella[] = []
  /** The bay of the last stop slides in from the right: 0 … 1. */
  bay = 0
  private lit = sheet(GW, GH, 1)
  private bursts: Burst[] = []
  private rockets: Rocket[] = []
  private sinceBurst = 9
  onCar: (kind: Car) => void = () => {}
  onBurst: (x: number, big: boolean) => void = () => {}

  constructor(private g: Game) {}

  get moving(): boolean { return this.drive.v > 0.5 }
  brake(): Promise<void> { this.car = null; this.carIn = Infinity; return this.g.tween(this.drive, { v: 0 }, { d: 0.6, ease: 'out' }) }
  go(): void { void this.g.tween(this.drive, { v: 1 }, { d: 1.2, ease: 'inOut' }) }
  enter(d: District): void { this.district = d; this.x = this.g.rnd.float(0, LOOP) ; this.umbrellas = []; this.car = null; this.carIn = Infinity }
  /** The first mark on a new pane calls a taxi (or whatever drives along). */
  firstMark(first: boolean): void { if (first) this.lastCar = null; this.carIn = 1.2 }
  private nextCar(): Car {
    const kind = this.lastCar ? this.g.rnd.pick(CARS.filter(k => k !== this.lastCar)) : 'taxi'
    return (this.lastCar = kind)
  }

  tick(dt: number): void {
    this.x = (this.x + SPEED[this.district] * this.drive.v * dt) % LOOP
    if (this.moving && (this.carIn -= dt) <= 0 && !this.car && this.district !== 'tunnel') {
      this.car = { kind: this.nextCar(), x: -840 }
      this.carIn = this.g.rnd.float(7, 9) + 1.5
      this.onCar(this.car.kind)
    }
    if (this.car && (this.car.x += 1050 * dt) > GW + 40) this.car = null
    this.sinceBurst += dt
    for (const r of this.rockets) {
      r.t += dt
      if (r.t < RISE) continue
      // Two big bursts a second are plenty: the others only spark.
      const spark = this.sinceBurst < NIGHT_GAP, [a, b] = this.g.rnd.pick(ROCKETS)
      if (!spark) this.sinceBurst = 0
      this.bursts.push({ x: r.x, y: r.y, r: spark ? 105 : r.r, t: 0, a, b, seed: this.g.rnd.next(), stamped: false })
      this.onBurst(r.x, !spark)
    }
    this.rockets = this.rockets.filter(r => r.t < RISE)
    for (const b of this.bursts) {
      b.t += dt
      if (b.t >= GROW && !b.stamped) { b.stamped = true; this.stamp(b, 0.92) }
    }
    this.bursts = this.bursts.filter(b => b.t < LIFE)
  }

  // ------------------------------------------------------------------ the last stop
  startBay(): void { this.lit.clearRect(0, 0, GW, GH); this.bursts = []; this.rockets = [] }
  launch(p: Pt, r = 300): void { if (this.rockets.length < 6) this.rockets.push({ ...p, r, t: 0 }) }
  /** The very last one: every line stays lit in all colours. */
  lightEverything(): void {
    this.rockets = []; this.sinceBurst = 0
    this.bursts.push({ x: GW / 2, y: GH / 2, r: 620, t: 0, a: '#FFC21A', b: '#FF4FA0', seed: 0, stamped: true })
    const c = this.lit
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2, b = ((i + 1) / 16) * Math.PI * 2
      paint(c, [path(`M360 280L${360 + Math.cos(a) * 700} ${280 + Math.sin(a) * 700}L${360 + Math.cos(b) * 700} ${280 + Math.sin(b) * 700}Z`, WHEEL[i % WHEEL.length])], 0.82)
    }
  }
  private stamp(b: Burst, alpha: number): void {
    const c = this.lit
    c.save(); c.translate(b.x, b.y); c.scale(b.r, b.r); paint(c, petals(b), alpha); c.restore()
  }
  private burst(c: CanvasRenderingContext2D, b: Burst, alpha: number): void {
    const k = ease.out(Math.min(1, b.t / GROW)), fade = 1 - Math.max(0, (b.t - FADE_AT) / (LIFE - FADE_AT))
    c.save(); c.translate(b.x, b.y + Math.max(0, b.t - GROW) * 18); c.scale(b.r * (0.12 + 0.88 * k), b.r * (0.12 + 0.88 * k)); paint(c, petals(b), alpha * fade); c.restore()
  }
  private sparkle(c: CanvasRenderingContext2D, r: Rocket): void {
    const k = ease.out(r.t / RISE), y = GH + 40 + (r.y - GH - 40) * k
    c.strokeStyle = '#FFE79A'; c.lineCap = 'round'; c.lineWidth = 12
    c.beginPath(); c.moveTo(r.x + Math.sin(r.t * 40) * 4, y + 90 * (1.1 - k)); c.lineTo(r.x, y); c.stroke()
    paint(c, [circle(r.x, y, 11, '#FFFDF7')])
  }

  // ------------------------------------------------------------------ picture
  paint(c: CanvasRenderingContext2D, now: number): void {
    c.fillStyle = P.night; c.fillRect(0, 0, GW, GH)
    if (this.bay < 1) {
      const strip = stripPicture(this.district)
      for (let x = -this.x; x < GW; x += LOOP) if (x > -LOOP) c.drawImage(strip.el, x, 0, strip.w + 1, strip.h)
      if (this.car) { const pic = carPicture(this.car.kind); c.drawImage(pic.el, this.car.x, 104 + Math.sin(now * 31) * 3, pic.w * 1.26, pic.h * 1.26) }
    }
    if (this.bay > 0) {
      const x = (1 - this.bay) * GW
      c.drawImage(bayPicture().el, x, 0, GW, GH); c.drawImage(this.lit.canvas, x, 0, GW, GH)
      for (const b of this.bursts) this.burst(c, b, 1)
      for (const r of this.rockets) this.sparkle(c, r)
    } else if (this.district !== 'tunnel') this.rain(c, now)
    for (const u of this.umbrellas) {
      const pic = umbrellaPicture(u.pattern)
      c.save(); c.translate(u.x, u.y); c.rotate(u.rot); c.drawImage(pic.el, -UMBRELLA, -UMBRELLA, pic.w, pic.h); c.restore()
    }
  }
  private rain(c: CanvasRenderingContext2D, now: number): void {
    c.strokeStyle = '#E8F6FF'; c.lineCap = 'round'; c.lineWidth = 5; c.globalAlpha = 0.55
    c.beginPath()
    for (let i = 0; i < 18; i++) {
      const x = (i * 97 + Math.floor(now * 1.7 + i * 0.37) * 53) % 780, y = ((now * 1.7 + i * 0.37) % 1) * 700 - 80
      c.moveTo(x, y); c.lineTo(x - 9 - this.drive.v * 12, y + 44)
    }
    c.stroke(); c.globalAlpha = 1
  }
  /** Bursts shine through the fog around them, too. */
  paintGlow(c: CanvasRenderingContext2D): void {
    // The more there are, the fainter each one: the lines stay the brightest thing in the window.
    const each = 0.3 * Math.min(1, 2.5 / this.bursts.length)
    for (const b of this.bursts) this.burst(c, b, each)
    c.globalAlpha = 0.35
    for (const r of this.rockets) this.sparkle(c, r)
    c.globalAlpha = 1
  }
}
