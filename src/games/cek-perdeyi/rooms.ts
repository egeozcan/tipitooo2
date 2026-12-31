import { C, darken, lighten } from '../../kit'
import { ALL, BLUE, LAMP, RED, TINT, YELLOW, at, type Mask } from './light'

/*
 * What a room is made of besides its light: something that hangs and something that stands, in the one darker
 * step of the light (and a few patches of the lighter one). Detail lies between x 90 and 510, so that at the
 * sides, where only one blind hangs, its nearly pure colour can be seen.
 */
const path = (d: string, c: string, attrs = '') => `<path d="${d}" fill="${c}" ${attrs}/>`
const line = (d: string, c: string, w: number) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const dot = (x: number, y: number, r: number, c: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
/** Moves by itself, see `Animator`: kind, amount, period in seconds, phase. */
const live = (kind: string, amount: number, period: number, phase: number, art: string) => `<g data-a="${kind} ${amount} ${period} ${phase}">${art}</g>`

/** Water from above, down to a wavy edge at `y`. */
const waves = (y: number) => `M56 0H628V${y}Q606 ${y + 22} 584 ${y}` + Array.from({ length: 12 }, (_, i) => `T${540 - i * 44} ${y}`).join('') + 'Z'
const hex = (x: number, y: number, r: number) => 'M' + [0, 1, 2, 3, 4, 5].map(i => `${(x + Math.cos((i / 6) * 6.2832 + 0.5236) * r).toFixed(1)} ${(y + Math.sin((i / 6) * 6.2832 + 0.5236) * r).toFixed(1)}`).join('L') + 'Z'

/** Hangs from y = 0. */
function hanging(m: Mask): string {
  const t = TINT[m]
  switch (m) {
    case RED: return path('M0 0H530V20C520 34 498 34 492 34C480 34 482 56 468 56C452 56 458 26 440 26C424 26 428 92 408 92C388 92 394 34 374 34C356 34 360 60 344 60C328 60 332 28 312 28C292 28 300 128 276 128C252 128 262 44 242 44C224 44 228 74 210 74C192 74 198 30 178 30C160 30 166 104 146 104C126 104 134 36 118 36C100 36 98 62 80 62C62 62 66 26 48 26C30 26 34 44 18 44C6 44 0 34 0 26Z', t.decor) +
      path('M270 40C262 66 266 92 274 104C268 108 260 84 262 60ZM402 30C396 46 398 62 404 72C398 74 392 58 394 44Z', t.hi) + live('drip', 1, 2.6, 0, dot(276, 148, 9, t.decor)) + live('drip', 1, 3.2, 0.5, dot(146, 124, 7, t.decor))
    case YELLOW: return [[118, 24], [172, 24], [226, 24], [334, 24], [388, 24], [442, 24], [145, 71], [199, 71], [361, 71], [415, 71], [469, 71], [172, 118], [442, 118], [496, 24]].map(([x, y], i) =>
      path(hex(x, y, 28), i % 5 === 2 ? t.hi : t.decor) + (i % 5 === 2 ? '' : path(hex(x, y, 16), i % 3 ? t.light : t.hi))).join('') + live('sway', 3, 3, 0, path('M428 140C420 160 432 176 442 176C452 176 462 160 456 140Z', t.decor))
    case BLUE: return live('drift', 9, 4.4, 0, path(waves(44), t.hi)) +
      live('drift', -10, 3.7, 0.3, path(waves(22), lighten(t.hi, 0.35)))
    case RED | YELLOW: return live('pulse', 0.05, 3.4, 0, at(236, 128, dot(0, 0, 92, t.decor) + dot(0, 0, 78, t.light) + dot(0, 0, 64, t.hi)))
    case YELLOW | BLUE: return [[126, 150, 0], [214, 92, 0.3], [330, 120, 0.6], [470, 170, 0.15]].map(([x, len, ph]) => at(x, -6, live('sway', 4, 3.8, ph, line(`M0 0Q14 ${len * 0.5} 0 ${len}`, t.decor, 9) +
      [0.3, 0.55, 0.8, 1].map((f, i) => leaf(6 * Math.sin(f * 3), len * f, i % 2 ? 1 : -1, i === 2 ? t.hi : t.decor)).join('')))).join('') + path('M70 0H570V20Q530 44 500 24Q476 36 452 26Q420 50 380 24Q330 44 296 22Q240 46 206 24Q170 44 140 24Q100 42 70 20Z', t.decor)
    case RED | BLUE: return [[180, -16], [300, 0], [420, 16]].map(([x, a], i) => at(x, 0, `<g transform="rotate(${-a})">${live('sway', 9, 2.4, i / 3, path('M-9 0H9L62 460H-62Z', i % 2 ? t.hi : t.decor, 'opacity=".8"'))}</g>` + path('M-18 0H18L13 22H-13Z', t.fig))).join('')
    case ALL: return live('sway', 3, 5, 0, path('M150 56A40 40 0 1 0 190 108A32 32 0 1 1 150 56Z', t.hi)) + [[260, 60, 4], [330, 110, 3], [420, 50, 5], [480, 120, 3], [230, 150, 3], [120, 170, 3]].map(([x, y, r]) => dot(x, y, r, t.hi)).join('')
  }
  return ''
}
const leaf = (x: number, y: number, s: number, c: string) => path(`M${x} ${y}C${x + s * 14} ${y - 18} ${x + s * 44} ${y - 14} ${x + s * 50} ${y + 8}C${x + s * 36} ${y + 20} ${x + s * 12} ${y + 16} ${x} ${y}Z`, c)

/** Stands on y = 0. */
function standing(m: Mask): string {
  const t = TINT[m]
  switch (m) {
    case RED: return path('M0 0V-30C30 -40 50 -20 80 -22C110 -22 120 -34 130 -60C140 -96 176 -92 188 -58C196 -36 226 -44 240 -22C262 -10 330 -12 352 -24C372 -48 396 -40 410 -66C424 -98 464 -90 474 -54C482 -30 508 -30 540 -34V0Z', t.decor) + path('M150 -58C154 -72 164 -76 170 -70C162 -62 160 -48 162 -36C152 -38 148 -48 150 -58ZM432 -58C438 -70 448 -72 452 -64C444 -56 444 -46 446 -36C436 -38 430 -48 432 -58Z', t.hi) +
      path('M196 0C204 -18 250 -14 300 -16C350 -14 396 -18 404 0Z', t.hi) + [[228, 0], [300, 0.4], [372, 0.7]].map(([x, ph]) => live('rise', 70, 2.4, ph, dot(x, -10, 9, t.hi))).join('')
    case YELLOW: return path('M30 0V-14C70 -30 120 -40 160 -30C190 -58 230 -40 260 -34C300 -20 330 -44 372 -40C410 -60 460 -54 476 -34C510 -28 540 -30 570 -16V0Z', t.decor) + path('M130 -14C160 -26 200 -30 236 -20C200 -16 160 -10 130 -14ZM350 -20C390 -36 430 -36 462 -20C420 -20 390 -14 350 -20Z', t.hi)
    case BLUE: return [[112, 150, 0], [150, 210, 0.3], [336, 130, 0.5], [478, 220, 0.2], [504, 130, 0.7]].map(([x, h, ph]) => at(x, 0, live('sway', 5, 3.4, ph, path(`M-13 0C-26 ${-h * 0.2} 6 ${-h * 0.32} -8 ${-h * 0.5}C-20 ${-h * 0.68} 6 ${-h * 0.8} 0 ${-h}C18 ${-h * 0.8} 0 ${-h * 0.64} 12 ${-h * 0.5}C24 ${-h * 0.32} 0 ${-h * 0.18} 13 0Z`, t.decor)))).join('') +
      path('M70 0V-16C120 -28 190 -22 240 -14C320 -22 440 -32 610 -14V0Z', t.decor) + [[190, 0], [372, 0.45], [430, 0.75]].map(([x, ph]) => live('rise', 300, 4.2, ph, `<circle cx="${x}" cy="-30" r="10" fill="none" stroke="${lighten(t.hi, 0.3)}" stroke-width="5"/>`)).join('')
    case RED | YELLOW: return path('M30 0V-40C100 -96 180 -132 240 -120C330 -100 380 -60 540 -100V0Z', t.decor) + path('M30 0C120 -10 240 -76 330 -56C400 -40 460 -20 540 -44V0Z', t.hi) +
      at(486, -88, path('M-9 0V-74Q-9 -84 0 -84Q9 -84 9 -74V0ZM-9 -26H-22Q-30 -26 -30 -34V-52Q-30 -58 -25 -58Q-20 -58 -20 -52V-38H-9ZM9 -36H20V-60Q20 -66 25 -66Q30 -66 30 -60V-34Q30 -26 22 -26H9Z', t.decor))
    case YELLOW | BLUE: return [[106, -34], [150, -6], [330, 8], [500, 30], [470, -4]].map(([x, a], i) => at(x, 6, `<g transform="rotate(${a})">${live('sway', 3, 3.2, i / 5, fern(i % 2 ? 130 : 170, i === 2 ? t.hi : t.decor, t.light))}</g>`)).join('') + path('M70 0V-14C130 -30 200 -16 260 -22C340 -10 440 -34 570 -14V0Z', t.decor)
    case RED | BLUE: {
      let s = path('M66 -92H534V0H66Z', t.decor)
      for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) {
        if ((r + c) % 2) continue
        const y0 = -92 + [0, 22, 52][r], y1 = -92 + [22, 52, 92][r], edge = (y: number, i: number) => { const f = (y + 92) / 92, l = 110 - 60 * f, w = 380 + 120 * f; return l + (w * i) / 6 }
        s += path(`M${edge(y0, c).toFixed(1)} ${y0}H${edge(y0, c + 1).toFixed(1)}L${edge(y1, c + 1).toFixed(1)} ${y1}H${edge(y1, c).toFixed(1)}Z`, t.hi)
      }
      return s
    }
    case ALL: return path('M66 -44H534V0H66Z', t.decor)
  }
  return ''
}
/** Big cut-paper leaf, tip up. */
const fern = (h: number, c: string, rib: string) => {
  const cut = [0.2, 0.36, 0.52, 0.68, 0.82]
  const side = (s: number) => cut.map((f, i) => { const w = Math.sin(f * 2.7 + 0.25) * h * 0.36; return `C${(s * w * 0.8).toFixed(1)} ${(-h * (f - 0.09)).toFixed(1)} ${(s * w).toFixed(1)} ${(-h * (f + 0.02)).toFixed(1)} ${(s * w).toFixed(1)} ${(-h * (f + 0.08)).toFixed(1)}Q${(s * w * 0.5).toFixed(1)} ${(-h * (f + 0.04)).toFixed(1)} ${(s * (i === 4 ? 0 : 7)).toFixed(1)} ${(-h * (i === 4 ? 1 : f + 0.07)).toFixed(1)}` }).join('')
  return path(`M0 0${side(1)}Z`, c) + path(`M0 0${side(-1)}Z`, c) + line(`M0 0V${-h * 0.9}`, rib, 4)
}

/** The compartment by lamplight: luggage above, a soft seat below. */
function lamplit(top: number, bottom: number, small: boolean): string {
  const wood = '#F1D9A6', deep = '#E2BE82', red = '#E9A07E'
  const rack = line('M96 0H504', deep, 9) + line('M130 0V-34M300 0V-34M470 0V-34', deep, 7) + line('M110 14H490', wood, 6)
  const bag = `<path d="M-18 -60Q-18 -74 0 -74Q18 -74 18 -60" fill="none" stroke="${deep}" stroke-width="7"/>` + path('M-54 -46Q-54 -60 -40 -60H40Q54 -60 54 -46V0H-54Z', red) + path('M-34 -60H-22V0H-34ZM22 -60H34V0H22Z', lighten(red, 0.35))
  const box = path('M-34 -40H34V0H-34Z', wood) + path('M-38 -48H38V-34H-38Z', deep) + line('M0 -48V0', red, 7)
  const seat = path('M96 0V-150Q96 -176 122 -176H478Q504 -176 504 -150V0Z', wood) + path('M112 -56V-146Q112 -160 126 -160H290V-56ZM310 -56V-160H474Q488 -160 488 -146V-56Z', lighten(wood, 0.4)) +
    path('M90 -58Q90 -72 104 -72H496Q510 -72 510 -58V-20H90Z', deep) + path('M104 -20H140V0H104ZM460 -20H496V0H460Z', darken(deep, 0.12)) + [200, 400].map(x => dot(x, -112, 6, deep)).join('')
  return at(300, top + (small ? 62 : 86), at(-300, 0, at(196, -6, bag) + at(392, -6, box) + rack), { s: small ? 0.7 : 1 }) + at(300, bottom, at(-300, 0, seat), { s: small ? 0.72 : 1 })
}

/** Scenery of a room between two heights; a room in a bunk is a smaller one. */
export function decor(m: Mask, top: number, bottom: number): string {
  const small = bottom - top < 300
  if (!m) return `<rect x="0" y="${top}" width="600" height="${bottom - top}" fill="${LAMP}"/>` + lamplit(top, bottom, small)
  // Bunks are as wide as ever, only lower.
  const wide = (art: string, y: number) => `<g transform="translate(0 ${y})${small ? ' scale(1 .62)' : ''}">${art}</g>`
  return wide(hanging(m), top) + wide(standing(m), bottom)
}
