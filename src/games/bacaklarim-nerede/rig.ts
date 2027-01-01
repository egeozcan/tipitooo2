import { type Mood } from '../../kit'
import { faceOf, HEAD_Y, NECK_Y, person, GROUND, type Part, type Person, type Who } from './people'
import type { Body, Legs, Root } from './poses'

const f1 = (v: number) => +v.toFixed(1)
type V = [number, number]
/** Where the middle joint of a two-part limb goes; the sign of `out` picks the side. A target out of reach is pulled in. */
export function bend([x, y]: V, tx: number, ty: number, l1: number, l2: number, out: number): { mid: V; end: V } {
  let dx = tx - x, dy = ty - y, d = Math.hypot(dx, dy) || 0.01
  const reach = (l1 + l2) * 0.985
  if (d > reach) { dx *= reach / d; dy *= reach / d; d = reach }
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)) * out
  return { mid: [x + (dx * a) / d + (dy * h) / d, y + (dy * a) / d - (dx * h) / d], end: [x + dx, y + dy] }
}
const ARM = 38

/** One drawn copy of a person, or of one half, that can be posed. */
export class Rig {
  readonly markup: string
  private el!: SVGGElement
  private joints = new Map<string, SVGElement>()
  private p: Person
  private faceKey = ''
  constructor(readonly who: Who, readonly part: Part | 'whole', readonly bw = false) {
    const p = (this.p = person(who, bw)), j = (name: string, art: string) => `<g data-j="${name}">${art}</g>`
    const { w } = p.arm, stroke = (n: string, c: string, more = '') => `<path data-j="${n}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`
    const arm = (s: 'L' | 'R') => stroke(`shade${s}`, '#2b2657', 'opacity=".14" transform="translate(2 5)"') + stroke(`arm${s}`, p.arm.skin) + stroke(`sleeve${s}`, p.arm.fill) +
      j(`hand${s}`, (s === 'R' ? p.prop : '') + `<circle r="${w * 0.56}" fill="${p.arm.hand}"/>`)
    const tail = p.tail ? j('tail', p.tail) : ''
    const body = j('body', (p.tailOn === 'body' ? tail : '') + p.torso + j('head', (p.tailOn === 'head' ? tail : '') + p.skull + j('face', '') + p.hat) +
      p.front + arm('L') + arm('R'))
    this.markup = `<g data-j="root">${part === 'body' ? '' : j('legs', p.legs)}${part === 'legs' ? '' : body}</g>`
  }
  /** Take hold of the drawn markup. */
  bind(host: Element): this {
    this.el = host.querySelector<SVGGElement>('[data-j=root]')!
    this.joints.clear()
    for (const n of this.el.querySelectorAll<SVGElement>('[data-j]')) this.joints.set(n.dataset.j!, n)
    // A whole person wears one apron, and it hangs from the body.
    if (this.part === 'whole') this.joints.get('apron')?.remove()
    this.faceKey = ''
    this.mood('smile')
    return this
  }
  get hasBody(): boolean { return this.part !== 'legs' }
  get hasLegs(): boolean { return this.part !== 'body' }

  private set(name: string, t: string): void { this.joints.get(name)?.setAttribute('transform', t) }
  private line(name: string, d: string): void {
    const n = this.joints.get(name)
    if (!n) return
    if (n.tagName === 'path') n.setAttribute('d', d)
    else for (const c of n.children) c.setAttribute('d', d)
  }

  mood(m: Mood, look: [number, number] = [0, 0]): void {
    const key = `${m}${look}`
    if (key === this.faceKey || !this.hasBody) return
    this.faceKey = key
    const [x, y] = this.p.faceAt, n = this.joints.get('face')!
    n.setAttribute('transform', `translate(${x} ${y})`)
    n.innerHTML = faceOf(m, look, this.p.faceSize, this.bw)
  }
  root(r: Root): void {
    this.el.setAttribute('transform', `translate(${f1(r.x)} ${f1(r.y)}) rotate(${f1(r.r)} ${r.px} ${GROUND})${r.sx === 1 ? '' : ` scale(${+r.sx.toFixed(3) || 0.001} 1)`}`)
  }
  body(b: Body): void {
    if (!this.hasBody) return
    this.set('body', `translate(${f1(b.x)} ${f1(b.y)}) rotate(${f1(b.r)} 0 20)`)
    this.set('head', `translate(${f1(b.hx)} ${f1(HEAD_Y + b.hy)}) rotate(${f1(b.hr)} 0 ${NECK_Y - HEAD_Y})`)
    this.set('tail', `translate(${this.p.tailAt[0]} ${this.p.tailAt[1]}) rotate(${f1(b.tail)})`)
    const [sx, sy] = this.p.arm.from
    this.arm('L', [sx, sy], b.lx, b.ly, 1, 0)
    this.arm('R', [-sx, sy], b.rx, b.ry, -1, b.prop)
  }
  private arm(side: 'L' | 'R', from: V, x: number, y: number, out: number, prop: number): void {
    // Elbows point outwards and down. Where that changes sides the arm goes straight for a moment instead of snapping over.
    const side0 = Math.tanh(((x - from[0]) * out * -0.75 - (y - from[1])) / 9)
    const { mid, end } = bend(from, x, y, ARM, ARM, side0 * out)
    // A curve through the elbow: softer than two sticks.
    const c: V = [mid[0] * 1.6 - (from[0] + end[0]) * 0.3, mid[1] * 1.6 - (from[1] + end[1]) * 0.3], t = this.p.arm.sleeve
    const d = `M${f1(from[0])} ${f1(from[1])}Q${f1(c[0])} ${f1(c[1])} ${f1(end[0])} ${f1(end[1])}`
    const lerp = (a: V, b: V): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], c1 = lerp(from, c), cut = lerp(c1, lerp(c, end))
    this.line(`shade${side}`, d); this.line(`arm${side}`, d)
    this.line(`sleeve${side}`, t < 1 ? `M${f1(from[0])} ${f1(from[1])}Q${f1(c1[0])} ${f1(c1[1])} ${f1(cut[0])} ${f1(cut[1])}` : d)
    this.set(`hand${side}`, `translate(${f1(end[0])} ${f1(end[1])}) rotate(${f1(prop)})`)
  }
  /** The gözleme in Naciye's pan: 0 lies still, 1 is as high as she can toss it. `null` = the pan is empty. */
  dough(v: number | null): void {
    const n = this.el.querySelector<SVGGElement>('.dough')
    if (!n) return
    n.style.display = v === null ? 'none' : ''
    if (v !== null) n.setAttribute('transform', `translate(0 ${f1(-34 * v)}) translate(56 -25) rotate(${f1(-24 * v)}) scale(1 ${(1 + 0.5 * v).toFixed(2)}) translate(-56 25)`)
  }
  legs(l: Legs): void {
    if (!this.hasLegs) return
    const { who } = this, foot = (s: 'L' | 'R', x: number, y: number, r: number) => this.set(`foot${s}`, `translate(${f1(x)} ${f1(y)}) rotate(${f1(r)})`)
    if (who === 'naciye') {
      this.set('hips', `translate(0 ${GROUND}) skewX(${f1((Math.atan(-l.hip / GROUND) * 180) / Math.PI)}) translate(0 ${-GROUND})`)
      foot('L', l.lx, l.ly, l.lr); foot('R', l.rx, l.ry, l.rr)
      return
    }
    if (who === 'riza') {
      const spin = (n: string, k: number) => { const e = this.joints.get(n)!; this.set(n, `translate(${e.dataset.x} ${e.dataset.y}) rotate(${f1((l.turn * k * 180) / Math.PI)})`) }
      spin('wheelL', 1); spin('wheelR', 1); spin('wheelF', 2)
      const px = 20 * Math.cos(l.turn), py = 20 * Math.sin(l.turn) + GROUND - 37
      this.line('rod', `M${f1(-52 + px)} ${f1(py)}L${f1(25 + px)} ${f1(py)}`)
      return
    }
    const bike = who === 'suna', hip: [V, V] = bike ? [[-24, 24], [-18, 24]] : [[-22, 34], [22, 34]], part = bike ? 78 : 66
    const L = bend(hip[0], l.lx, l.ly, part, part, bike ? 1 : -1), R = bend(hip[1], l.rx, l.ry, part, part, 1)
    const d = (a: V, b: V, c: V) => `M${f1(a[0])} ${f1(a[1])}L${f1(b[0])} ${f1(b[1])}L${f1(c[0])} ${f1(c[1])}`
    this.line('legL', d(hip[0], L.mid, L.end)); this.line('legR', d(hip[1], R.mid, R.end))
    foot('L', L.end[0], L.end[1], l.lr); foot('R', R.end[0], R.end[1], l.rr)
    if (bike) {
      const deg = (l.turn * 180) / Math.PI
      this.set('crank', `translate(4 152) rotate(${f1(deg + 90)})`)
      for (const n of ['wheelL', 'wheelR']) { const e = this.joints.get(n)!; this.set(n, `translate(${e.dataset.x} ${e.dataset.y}) rotate(${f1(deg * 1.5)})`) }
    }
  }
}
