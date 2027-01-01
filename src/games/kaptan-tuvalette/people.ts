import { C, cut, darken, face, lighten, type Game, type Mood, type Sprite } from '../../kit'
import { at, bar, dot, fill, line, oval, P } from './palette'
import { INK_OF, print, type Theme } from './prints'

type XY = readonly [number, number]
/** Somebody who lives in a room: about 150 high, feet on 0,0, with one half-second number of their own. */
export interface Person {
  root: Sprite
  sleeve: string
  skin: string
  /** Middle of the forehead of everybody in the group, and how big those heads are: for turbans and wigs. */
  heads: readonly XY[]
  r: number
  /** Whatever sits on the heads goes in here, so that it moves with them. `floor` is the floor in its units. */
  hat: Sprite
  floor: number
  act: () => void
  mood: (m: Mood) => void
  /** The same head close up, for the porthole of an occupied cabin: about 75 wide, middle of the face at 0,0. */
  peek: (m: Mood) => string
}
type Maker = (g: Game, root: Sprite) => Omit<Person, 'root'>

const shoe = (x: number, c: string, s: 1 | -1 = 1) => at(x, 0, fill('M-9 0V-8Q-8 -15 0 -15Q7 -15 9 -10Q20 -9 21 0Z', c), `scale(${s} 1)`)
const head = (skin: string, rx: number, ry = rx) =>
  dot(-rx, 3, rx * 0.24, darken(skin, 0.12)) + dot(rx, 3, rx * 0.24, darken(skin, 0.12)) + cut.ellipse(0, 0, rx, ry, skin, { sh: 4 }) + oval(-rx * 0.4, -ry * 0.55, rx * 0.32, ry * 0.16, lighten(skin, 0.35), `transform="rotate(-24 ${-rx * 0.4} ${-ry * 0.55})"`)
/** A face that can change. */
function look(g: Game, parent: Sprite, x: number, y: number, size: number, first: Mood, gap = 20): (m: Mood) => void {
  const f = g.add(face(first, size, { gap }), { parent, x, y })
  return m => { f.draw(face(m, size, { gap })) }
}

/** Çaycı Bahri: a very long face, a teaspoon behind the ear, and a tray that stays level however deep he bows. */
const bahri: Maker = (g, root) => {
  const skin = P.pale, vest = '#B2354A'
  g.add(bar(-15, -46, 13, 40, 5, '#3A3557') + bar(3, -46, 13, 40, 5, '#3A3557') + shoe(-9, C.ink, -1) + shoe(9, C.ink), { parent: root })
  const torso = g.add(cut.path('M-23 6C-31 -28 -28 -58 0 -60C28 -58 31 -28 23 6Z', P.enamel, { sh: 4 }) + fill('M-24 0C-30 -28 -27 -52 -12 -58L0 -34L12 -58C27 -52 30 -28 24 0Z', vest) +
    cut.path('M-23 -16H23L27 32Q0 40 -27 32Z', '#FFFFFF', { sh: 4 }) + bar(-10, -2, 20, 15, 4, '#E3EAF0') + fill('M0 -53L-13 -60V-46ZM0 -53L13 -60V-46Z', C.ink) + dot(0, -53, 3.5, C.ink), { parent: root, y: -46 })
  const hd = g.add(line('M20 -40L31 -58', '#AEB9C6', 4) + oval(32, -61, 5, 7, '#C6D0DA', 'transform="rotate(30 32 -61)"') + at(0, -36, head(skin, 23, 35)) +
    cut.path('M-24 -44C-28 -70 -10 -78 6 -76C22 -74 28 -62 24 -46C18 -58 6 -62 -4 -58C-14 -56 -22 -54 -24 -44Z', '#2D2740', { sh: 0 }) + bar(-4.5, -40, 9, 18, 4.5, darken(skin, 0.14)), { parent: torso, y: -58 })
  const mood = look(g, hd, 0, -36, 0.62, 'smile', 19)
  g.add(line('M-13 -21Q0 -27 13 -21', '#2D2740', 4.5), { parent: hd })
  g.add(line('M-20 0Q-34 16 -24 34', P.enamel, 13) + dot(-22, 36, 7.5, skin), { parent: torso, y: -46, back: true })
  const arm = g.add(cut.stroke('M0 0L20 16L32 -4', P.enamel, 13, { sh: 3 }) + dot(33, -8, 8, skin), { parent: torso, x: 19, y: -46 })
  const tray = g.add(cut.ellipse(0, 0, 25, 5.5, '#B9C4CF', { sh: 3 }) + at(-9, -12, print('cay', 22)) + at(10, -13, print('cay', 24)), { parent: arm, x: 35, y: -18 })
  return {
    sleeve: P.enamel, skin, heads: [[0, -62]], r: 24, hat: g.add('', { parent: hd }), floor: 104, mood,
    // The tea kitchen is never shut.
    peek: () => '',
    act() {
      mood('joy')
      const o = { v: 0 }
      const pose = () => { torso.rot = 34 * o.v; hd.rot = 14 * o.v; arm.rot = -20 * o.v; tray.rot = -14 * o.v }
      void g.tween(o, { v: 1 }, { d: 0.18, ease: 'back', onUpdate: pose }).then(() => g.tween(o, { v: 0 }, { d: 0.42, ease: 'elastic', onUpdate: pose })).then(() => mood('smile'))
    },
  }
}

/** Three who have slept through their stop. They topple like dominoes. */
const sleepers: Maker = (g, root) => {
  g.add(bar(-61, -44, 8, 44, 3, darken(P.teak, 0.25)) + bar(53, -44, 8, 44, 3, darken(P.teak, 0.25)) + cut.rect(-66, -86, 132, 14, 6, P.teak, { sh: 3 }) + cut.rect(-66, -66, 132, 14, 6, P.teak, { sh: 3 }), { parent: root })
  const bun = (x: number, y: number, r: number) => dot(x, y, r, '#A4452E')
  const curls = bun(-15, -64, 15) + bun(15, -64, 15) + bun(0, -74, 16) + bun(-20, -50, 11) + bun(20, -50, 11), fringe = cut.path('M-20 -62Q-16 -80 0 -78Q16 -80 20 -62Q8 -70 0 -68Q-8 -70 -20 -62Z', '#A4452E', { sh: 0 })
  const one = (x: number, up: number, coat: string, skin: string, hair: string, over: string, rest: number) => {
    const s = g.add(cut.path(`M-19 4C-23 -22 -18 ${-40 - up} 0 ${-42 - up}C18 ${-40 - up} 23 -22 19 4Z`, coat, { sh: 3 }) + hair + at(0, -56 - up, head(skin, 20)) + over, { parent: root, x, y: -40, rot: rest })
    return { s, rest, mood: look(g, s, 0, -52 - up, 0.55, 'sleepy', 17) }
  }
  const all = [
    one(-39, 8, '#4F8A5B', P.tan, '', cut.path('M-28 -76L0 -104L28 -76Q0 -66 -28 -76Z', '#F2EFE4', { sh: 3 }) + line('M-12 -82H8M-6 -89H6', '#A7A5B5', 2.6) + line('M-11 -55Q0 -62 11 -55', '#8C8594', 5), 5),
    one(0, 2, '#D9608A', P.pale, curls, fringe, -4),
    one(38, -10, '#3D7FC4', P.brown, '', cut.path('M-21 -48C-22 -72 -10 -74 0 -74C10 -74 22 -72 21 -48Q0 -56 -21 -48Z', C.marigold, { sh: 3 }) + dot(0, -76, 7, '#FFE39A'), 7),
  ]
  const bubble = g.add(`<circle r="8" fill="#BFE3FF" stroke="#7DBDEB" stroke-width="2.500"/>` + dot(-2.5, -3, 2, '#fff'), { parent: all[2].s, x: 9, y: -34 }).idle('pulse', 3, 2.6)
  g.add(cut.rect(-66, -46, 132, 13, 6, lighten(P.teak, 0.12), { sh: 4 }) + [[-39, '#3A3557'], [0, '#7C3A5C'], [38, '#2F4D73']].map(([x, c]) => bar(+x - 12, -36, 10, 26, 4, String(c)) + bar(+x + 2, -36, 10, 26, 4, String(c)) + shoe(+x - 7, C.ink, -1) + shoe(+x + 7, C.ink)).join(''), { parent: root })
  const mood = (m: Mood) => all.forEach(a => a.mood(m))
  return {
    sleeve: '#D9608A', skin: P.pale, heads: [[-39, -116], [0, -110], [38, -94]], r: 19, hat: g.add('', { parent: root }), floor: 0, mood,
    // The one in the middle wakes up, if only just.
    peek: m => at(0, 90, curls + at(0, -58, head(P.pale, 20)) + fringe + at(0, -54, face(m === 'smile' ? 'sleepy' : m, 0.55, { gap: 17 })), 'scale(1.6)'),
    act() {
      void bubble.pop(1.9)
      all.forEach((a, i) => void a.s.to({ rot: 27 }, { d: 0.14, delay: i * 0.09, ease: 'in' }).then(() => a.s.to({ rot: a.rest }, { d: 0.6, delay: 0.18 - i * 0.03, ease: 'elastic' })))
    },
  }
}

/** The engine room's cat, too fat for anything but riding a piston. Four sooty socks. */
const cat: Maker = (g, root) => {
  const fur = '#F0893A', soot = '#37334F'
  const rider = g.add(bar(-8, 6, 16, 60, 4, '#C3CDD8') + cut.rect(-40, -4, 80, 12, 6, '#7E8CA0', { sh: 3 }), { parent: root, y: -48 })
  const body = g.add(cut.stroke('M-34 -14Q-62 -10 -54 16Q-50 30 -60 38', fur, 14, { sh: 3 }) + line('M-57 32L-60 38', soot, 14) +
    cut.path('M-30 -78L-34 -100L-13 -86Q0 -90 13 -86L34 -100L30 -78C46 -58 54 -2 34 -1Q0 4 -34 -1C-54 -2 -46 -58 -30 -78Z', fur, { sh: 5 }) + fill('M-29 -84L-31 -94L-20 -87ZM29 -84L31 -94L20 -87Z', '#FFC7A0') +
    oval(0, -17, 25, 17, '#FFE1C2') + line('M-6 -86V-76M6 -86V-76M0 -88V-74', darken(fur, 0.22), 4.5) + line('M-43 -38Q-36 -38 -31 -34M-45 -24Q-37 -25 -32 -21M43 -38Q36 -38 31 -34M45 -24Q37 -25 32 -21', darken(fur, 0.22), 4.5) +
    oval(-16, -3, 13, 8, soot) + oval(16, -3, 13, 8, soot), { parent: rider, y: -3 }).idle('breathe', 1.6, 3)
  const mood = look(g, body, 0, -54, 0.72, 'smile', 21)
  g.add(line('M-24 -47L-46 -51M-24 -42L-45 -40M24 -47L46 -51M24 -42L45 -40', '#FFF4E4', 2.6), { parent: body })
  g.add(cut.rect(-33, -46, 66, 48, 7, '#8593A6', { sh: 4 }) + bar(-33, -36, 66, 10, 0, '#C9784A') + bar(-26, -46, 9, 46, 3, '#A9B5C3') + [-22, 0, 22].map(x => dot(x, -10, 3.4, '#5D6A7D')).join(''), { parent: root })
  return {
    sleeve: fur, skin: soot, heads: [[0, -82]], r: 30, hat: g.add('', { parent: body }), floor: 51, mood,
    peek: m => cut.path('M-37 -4L-35 -46Q-21 -42 -9 -31H9Q21 -42 35 -46L37 -4Z', fur, { sh: 3 }) + fill('M-31 -19L-30 -37L-17 -30ZM31 -19L30 -37L17 -30Z', '#FFC7A0') + cut.ellipse(0, 0, 40, 34, fur, { sh: 3 }) + oval(0, 15, 20, 14, '#FFE1C2') +
      line('M-8 -30V-20M8 -30V-20M0 -32V-17', darken(fur, 0.22), 4.5) + at(0, 2, face(m, 0.86, { gap: 21 })) + line('M-27 9L-45 5M-27 14L-44 15M27 9L45 5M27 14L44 15', '#FFF4E4', 5) + line('M-27 9L-45 5M-27 14L-44 15M27 9L45 5M27 14L44 15', darken(fur, 0.3), 2.2),
    act() {
      mood('wow')
      void rider.to({ y: -88 }, { d: 0.13, ease: 'out' }).then(() => { void body.squash(-0.22); return rider.to({ y: -48 }, { d: 0.42, ease: 'bounce' }) }).then(() => mood('smile'))
    },
  }
}

/** The engineer in his bath. When he ducks, his cap stays behind on the foam; so does the duck, which has one, too. */
const bather: Maker = (g, root) => {
  const skin = P.tan
  const cap = (k: number) => at(0, 0, cut.path('M-24 0C-28 -22 -12 -26 0 -26C12 -26 28 -22 24 0Z', '#3E6FB5', { sh: 3 }) + line('M-13 -21L-15 -4M0 -23V-4M13 -21L15 -4', '#FFFFFF', 4) + bar(-25, -5, 50, 8, 4, '#2B4F88') + fill('M-22 2Q0 14 22 2Z', '#1F3B69'), `scale(${k})`)
  // Seen from the front, a bath ends at its rim: whoever ducks must not come out underneath.
  g.defs('<clipPath id="kaptan-tuvalette-bath"><path d="M-200 -900H200V-24H-200Z"/></clipPath>')
  const water = g.add('', { parent: root })
  water.el.setAttribute('clip-path', 'url(#kaptan-tuvalette-bath)')
  const beard = cut.path('M0 -4C8 -11 22 -8 26 2C18 10 6 8 0 3C-6 8 -18 10 -26 2C-22 -8 -8 -11 0 -4Z', '#B4552B', { sh: 2 })
  const man = g.add(cut.path('M-34 30C-36 -14 -20 -20 0 -20C20 -20 36 -14 34 30Z', skin, { sh: 4 }) + line('M-7 4Q0 9 7 4', darken(skin, 0.25), 3) + at(0, -44, head(skin, 27, 27)), { parent: water, y: -56 })
  const mood = look(g, man, 0, -43, 0.68, 'happy', 21)
  g.add(at(0, -30, beard), { parent: man })
  const hat = g.add('', { parent: man }), topper = g.add(cap(1.06), { parent: man, y: -64, rot: -5 })
  const foam = (x: number, y: number, r: number) => dot(x, y + 2, r, '#CBE6F5') + dot(x, y, r, '#fff')
  g.add(foam(-40, -58, 13) + foam(-22, -64, 14) + foam(24, -63, 14) + foam(42, -57, 12) + foam(2, -58, 14) +
    cut.path('M-62 -56H62Q60 -4 32 -4H-32Q-60 -4 -62 -56Z', '#F6FAFC', { sh: 5 }) + fill('M-58 -30Q-52 -4 -32 -4H32Q52 -4 58 -30Q0 -14 -58 -30Z', '#D5E3EC') + cut.rect(-67, -61, 134, 13, 6.5, '#FFFFFF', { sh: 3 }) + fill('M-40 -5L-46 4H-30L-26 -5ZM40 -5L46 4H30L26 -5Z', P.gold), { parent: root })
  const duck = g.add(cut.path('M-15 0C-19 -14 -8 -14 -3 -13C-6 -30 15 -31 14 -17C14 -13 18 -10 16 -3Q14 4 0 4Q-12 4 -15 0Z', C.lemon, { sh: 2 }) + fill('M13 -21L23 -18L13 -14Z', '#F2802F') + dot(8, -21, 2.4, C.ink) + at(4, -28, cap(0.36)), { parent: root, x: 41, y: -66 }).idle('bob', 0.4, 2.1)
  return {
    sleeve: '#3E6FB5', skin, heads: [[0, -64]], r: 28, hat, floor: 56, mood,
    peek: m => at(0, 52, at(0, -44, head(skin, 27, 27)) + at(0, -43, face(m, 0.68, { gap: 21 })) + at(0, -30, beard) + at(0, -62, cap(1.06), 'rotate(-5)'), 'scale(1.18)'),
    act() {
      mood('sleepy')
      topper.y = -64
      const o = { v: 0 }
      const pose = () => { man.y = -56 + 74 * o.v; topper.y = -64 - 42 * o.v }
      void g.tween(o, { v: 1 }, { d: 0.14, ease: 'in', onUpdate: pose }).then(() => { const p = root.center(); g.burst(p.x, p.y - 70, { n: 9, shape: 'bubble', colors: ['#7DC4F2', '#fff'], power: 170, gravity: -160, size: 18 }); void duck.hop(16); return g.wait(0.1) })
        .then(() => g.tween(o, { v: 0 }, { d: 0.45, ease: 'back', onUpdate: pose })).then(() => mood('happy'))
    },
  }
}

/** The deck boy, greener than whatever he was told to paint. */
const deckBoy: Maker = (g, root) => {
  const skin = P.brown, green = INK_OF.depo
  const splat = g.add(fill('M-4 -26Q8 -30 10 -16Q24 -22 26 -8Q36 0 22 8Q26 24 10 20Q0 32 -8 20Q-24 26 -22 10Q-36 4 -24 -8Q-24 -22 -12 -16Q-14 -24 -4 -26Z', green) + dot(34, -22, 6, green) + dot(-34, 22, 5, green), { parent: root, x: 34, y: -146, scale: 0, inert: true })
  g.add(bar(-16, -34, 14, 28, 5, '#3B66A8') + bar(2, -34, 14, 28, 5, '#3B66A8') + oval(-13, -4, 13, 6, skin) + oval(13, -4, 13, 6, skin), { parent: root })
  const body = g.add(cut.path('M-25 6C-28 -24 -22 -46 0 -47C22 -46 28 -24 25 6Q0 14 -25 6Z', '#fff', { sh: 4 }) + line('M-22 -31Q0 -25 22 -31M-25 -18Q0 -12 25 -18', '#D8452F', 5.5) +
    fill('M-27 2C-27 -6 -24 -14 -14 -15H14C24 -14 27 -6 27 2Q24 12 0 13Q-24 12 -27 2Z', '#3B66A8') + line('M-13 -14L-17 -42M13 -14L17 -42', '#3B66A8', 6) + at(4, -2, print('depo', 21), 'rotate(16)'), { parent: root, y: -34 })
  const top = at(0, -30, head(skin, 29, 27)) + fill('M-29 -34Q-28 -58 0 -58Q28 -58 29 -34Q14 -48 0 -46Q-14 -48 -29 -34Z', '#3A2520') + cut.path('M-25 -52Q0 -44 25 -52L22 -64Q0 -58 -22 -64Z', '#fff', { sh: 2 }) + fill('M-20 -62Q-16 -76 0 -76Q16 -76 20 -62Q0 -57 -20 -62Z', '#fff') + line('M-23 -56Q0 -48 23 -56', '#3B66A8', 3.4)
  const spots = [[-21, -15], [-15, -12], [21, -15], [15, -12]].map(([x, y]) => dot(x, y, 1.7, '#7A4327')).join('') + at(-20, -44, fill('M-5 -4Q6 -8 7 1Q6 8 -4 6Z', green))
  const hd = g.add(top, { parent: body, y: -42 })
  const mood = look(g, hd, 0, -27, 0.72, 'cheeky', 21)
  g.add(spots, { parent: hd })
  const arm = g.add(cut.line([[0, 0], [-27, -8]], '#fff', 13, { sh: 3 }) + line('M-12 -10L-10 3', '#D8452F', 5) + line('M-30 -2L-38 -40', '#B9824C', 7) + cut.path('M-48 -40L-31 -44L-34 -66Q-44 -72 -52 -60Z', green, { sh: 3 }) + dot(-31, -9, 8.5, skin), { parent: body, x: -19, y: -34 })
  g.add(cut.path('M-17 -30H17L14 0H-14Z', '#C3CDD8', { sh: 4 }) + oval(0, -30, 17, 5.5, green) + fill('M8 -29Q10 -12 14 -14L16 -29Z', green), { parent: root, x: 46, y: 2 })
  return {
    sleeve: '#D8452F', skin, heads: [[0, -58]], r: 28, hat: g.add('', { parent: hd }), floor: 76, mood,
    peek: m => at(0, 33, top + at(0, -27, face(m, 0.72, { gap: 21 })) + spots, 'scale(1.16)'),
    act() {
      mood('joy')
      void arm.to({ rot: -26 }, { d: 0.1 }).then(() => arm.to({ rot: 96 }, { d: 0.13, ease: 'in' })).then(() => {
        splat.scale = 0.2; splat.alpha = 1
        g.sfx('squish', { pitch: 1.3, vol: 0.5 })
        void splat.to({ scale: 1 }, { d: 0.35, ease: 'elastic' }).then(() => splat.to({ alpha: 0 }, { d: 1.2, delay: 0.8 }))
        return arm.to({ rot: 0 }, { d: 0.5, ease: 'elastic', delay: 0.08 })
      }).then(() => mood('cheeky'))
    },
  }
}

/** A choir of three sizes, one robe pattern and a single hymn sheet for the smallest. */
const choir: Maker = (g, root) => {
  const robe = '#7D45B8'
  const one = (x: number, tall: number, wide: number, skin: string, hair: string) => {
    const s = g.add(cut.path(`M${-wide * 0.55} ${-tall + 34}Q0 ${-tall + 18} ${wide * 0.55} ${-tall + 34}L${wide} -3Q0 5 ${-wide} -3Z`, robe, { sh: 4 }) + fill(`M${-wide * 0.96} -10Q0 -2 ${wide * 0.96} -10L${wide} -3Q0 5 ${-wide} -3Z`, P.gold) +
      cut.path(`M-14 ${-tall + 32}Q0 ${-tall + 42} 14 ${-tall + 32}L9 ${-tall + 50}L0 ${-tall + 42}L-9 ${-tall + 50}Z`, '#fff', { sh: 0 }) + at(0, -tall + 17, head(skin, 20) + hair), { parent: root, x })
    return { s, mood: look(g, s, 0, -tall + 20, 0.55, 'happy', 17) }
  }
  const bun = dot(0, -25, 9, '#E9B94C') + cut.path('M-20 0C-23 -22 -8 -24 0 -24C8 -24 23 -22 20 0Q14 -14 0 -13Q-14 -14 -20 0Z', '#E9B94C', { sh: 0 })
  const all = [
    one(-37, 148, 21, P.tan, cut.path('M-20 -4C-22 -24 -8 -26 2 -25C14 -25 22 -16 20 -4Q12 -15 0 -14Q-14 -14 -20 -4Z', '#4A2E22', { sh: 0 })),
    one(2, 122, 26, P.pale, bun),
    one(41, 92, 20, P.brown, [[-15, -13], [-6, -19], [6, -19], [15, -13], [-19, -3], [19, -3]].map(([x, y]) => dot(x, y, 7.5, '#33231F')).join('')),
  ]
  g.add(cut.path('M-17 0L0 5L17 0V-20L0 -15L-17 -20Z', '#fff', { sh: 3 }) + line('M-12 -12L-4 -9.500M4 -9.500L12 -12M-12 -6L-4 -3.500M4 -3.500L12 -6M0 -14V4', '#B9A3D0', 2), { parent: all[2].s, y: -27 })
  const mood = (m: Mood) => all.forEach(a => a.mood(m))
  return {
    sleeve: robe, skin: P.pale, heads: [[-37, -144], [2, -118], [41, -88]], r: 19, hat: g.add('', { parent: root }), floor: 0, mood,
    peek: m => at(0, 0, head(P.pale, 20) + bun + at(0, 3, face(m, 0.55, { gap: 17 })), 'scale(1.7)'),
    act() {
      mood('wow')
      all.forEach((a, i) => void a.s.to({ sy: 1.12, sx: 0.94 }, { d: 0.12, delay: i * 0.06, ease: 'back' }).then(() => a.s.to({ sy: 1, sx: 1 }, { d: 0.5, delay: 0.2, ease: 'elastic' })))
      const p = root.center()
      g.burst(p.x, p.y - 130, { n: 5, shape: 'note', colors: [INK_OF.koro, '#B98AE8'], power: 230, angle: -90, spread: 90, gravity: -30, size: 24, life: 1 })
      g.after(0.55, () => mood('happy'))
    },
  }
}

const MAKERS: Record<Theme, Maker> = { cay: bahri, salon: sleepers, makine: cat, hamam: bather, depo: deckBoy, koro: choir }
export function person(g: Game, theme: Theme, parent: Sprite): Person {
  const root = g.add('', { parent }), who = MAKERS[theme](g, root)
  // Three have to fit where one stands.
  if (who.heads.length > 1) root.scale = 0.86
  return { root, ...who }
}
/** What makes their half second heard, besides the room's note. */
export function noiseOf(g: Game, t: Theme): void {
  switch (t) {
    case 'cay': g.sfx('ding', { pitch: 1.5, vol: 0.6 }); break
    case 'salon': g.sfx('horul', { vol: 0.7 }); [0, 0.09, 0.18].forEach((delay, i) => g.note('tom', 50 - i * 3, { vol: 0.4, delay })); break
    case 'makine': g.sfx('miyav'); g.noise({ from: 900, to: 300, dur: 0.18, vol: 0.12 }); break
    case 'hamam': g.sfx('bubble', { pitch: 0.8 }); g.sfx('drip', { pitch: 0.8, vol: 0.6 }); break
    case 'depo': g.sfx('swish', { pitch: 1.2 }); break
    case 'koro': ['C5', 'E5', 'G5'].forEach((n, i) => g.note('choir', n, { dur: 0.6, vol: 0.18, delay: i * 0.06 })); break
  }
}
