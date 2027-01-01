import type { Mood } from '../../kit'
import { guestFace, partArt, PASTRY } from './pastries'
import { OUTWARD, type Part } from './parts'
import { thingArt, type ThingId } from './things'

interface Look { mood: Mood; /** Tips him over while his feet stay below. */ turn?: number; wears: Partial<Record<Exclude<Part, 'face'>, ThingId>>; /** Lies over the face. */ front?: string }

/** Lokma standing still, for the menu. */
export function lokmaPortrait({ mood, turn = 0, wears, front = '' }: Look): string {
  const b = PASTRY.lokma, { x, y, size } = b.face
  const slot = (part: Part, out: number) => {
    const [ax, ay] = b.anchor[part], back = part === 'feet' ? -turn : 0, thing = part === 'face' ? undefined : wears[part]
    return `<g transform="rotate(${back}) translate(${ax} ${ay}) rotate(${OUTWARD[part].rot})">${partArt(part, 'lokma')}${thing ? `<g transform="translate(0 ${-out})">${thingArt(thing)}</g>` : ''}</g>`
  }
  return `<g transform="rotate(${turn})">${b.body}${slot('feet', 0)}${slot('popo', 24)}${slot('head', 2)}
    <g transform="translate(${x} ${y}) scale(${size})">${guestFace('lokma', { mood })}</g>${front}${slot('face', 0)}</g>`
}
/** A laugh that shows under a moustache. */
export const laugh = `<path d="M26 34H86C88 62 74 74 56 74S24 62 26 34Z" fill="#8c2340"/><path d="M36 63C44 54 68 54 76 63C71 71 64 74 56 74S41 71 36 63Z" fill="#ff8fa8"/><path d="M38 34h15v12q-7 5 -15 0ZM57 34h13v9q-6 4 -13 0Z" fill="#fff"/>
  <g transform="translate(56 40) scale(.98)">${thingArt('moustache')}</g>`
