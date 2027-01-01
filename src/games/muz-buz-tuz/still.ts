import type { Mood } from '../../kit'
import { put, type Body, type Pose } from './body'
import { browArt } from './brow'
import { JOINS, springPrints } from './joins'
import { STRING, THINGS } from './things'
import type { Thing } from './words'

/** A star with things under it and on it, as it stands on the podium. */
export interface Pile { star: Thing; joins: readonly Thing[] }

/** Things to stand on are made for somebody about 190 wide, so they grow with whoever stands on them. */
export const footing = (b: Body): number => Math.max(0.86, Math.min(1.3, b.w / 205))
/** Height of everything together, for fitting it into a frame. */
export function stackHeight(b: Body, joins: readonly Thing[]): number {
  const k = footing(b)
  let h = b.h
  for (const j of joins) h += JOINS[j].under ? -JOINS[j].under!.seat.y * k : 0
  if (joins.some(j => JOINS[j].where === 'on' && j !== 'şal' && j !== 'çay')) h += 46
  return h
}
/** The newest trick that leaves an expression decides the face; who sleeps, sleeps on. */
export const moodOf = (joins: readonly Thing[]): Mood | null => (joins.includes('ay') ? 'sleepy' : joins.length ? JOINS[joins[joins.length - 1]].mood : null)

/** The whole pile as one drawing: for bubbles, posters, and the backs of the blocks. Stands on 0,0. `part` may change the drawing of each thing, null being the one that is stood on and worn on. */
export function still(b: Body, joins: readonly Thing[], o: { marks?: boolean; brow?: boolean; mood?: Mood | null; pose?: Pose; part?: (t: Thing | null, art: string) => string } = {}): string {
  const k = footing(b), part = o.part ?? ((_t, art) => art), ons = joins.filter(j => JOINS[j].on)
  const worn = ons.map(j => { const { back, front } = JOINS[j].on!(b, !!o.marks, joins.includes('tuz')); return { back: back && part(j, back), front: part(j, front) } })
  const mood = o.brow ? 'grumpy' : o.mood !== undefined ? o.mood : moodOf(joins)
  const doze = joins.includes('ay') ? 'rotate(8)' : ''
  let art = `<g transform="${doze}">${worn.map(w => w.back ?? '').join('')}${part(null, b.draw(mood, o.pose ?? 'idle'))}${worn.map(w => w.front).join('')}${o.brow ? put(b.face.x, b.face.y - 37 * b.face.s, browArt(), `scale(${(b.face.s * 0.62).toFixed(2)})`) : ''}</g>`
  for (const j of joins) {
    const u = JOINS[j].under
    if (!u) continue
    if (o.marks) { art = `<g transform="scale(${k.toFixed(3)})">${part(j, springPrints())}</g>${put(0, -62, art)}`; continue }
    art = `<g transform="scale(${k.toFixed(3)})">${part(j, u.back)}</g>${put(u.seat.x * k, u.seat.y * k, art)}${u.front ? `<g transform="scale(${k.toFixed(3)})">${part(j, u.front)}</g>` : ''}`
  }
  return art
}
type Look = Parameters<typeof still>[2] & {
  /** Flat and wide things hang in the middle of the frame, too, instead of standing on its lower edge. */
  middle?: boolean
}
/** The same, fitted into a frame: its middle at 0,0. */
export function framed(b: Body, joins: readonly Thing[], w: number, h: number, o: Look = {}): string {
  const tall = stackHeight(b, joins) + (o.marks && joins.includes('yay') ? -30 : 0), s = Math.min(w / (b.w * 1.06), h / tall)
  return `<g transform="translate(0 ${((o.middle ? tall * s : h) / 2).toFixed(1)}) scale(${s.toFixed(3)})">${still(b, joins, o).replace(STRING, '')}</g>`
}
export const pileArt = (p: Pile, w: number, h: number, o: Look = {}): string => framed(THINGS[p.star], p.joins, w, h, o)
