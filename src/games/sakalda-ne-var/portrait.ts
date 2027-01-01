import { blob, type Pt } from '../../kit'
import { portraitHead } from './dede'
import type { Hair } from './hair'
import type { Place } from './plan'
import { P } from './palette'
import { ENDS, thingArt, type ThingId } from './things'

const CLIP = 'sakalda-ne-var-portrait', K = 0.19
/** The hair behind the combed strands, with an uneven lower edge. */
const LINING = 'M-100 -10H100C230 60 290 150 262 300Q232 330 226 372Q196 340 178 330Q166 372 142 400Q118 356 96 346Q74 388 46 412Q28 366 4 352Q-20 384 -50 408Q-68 362 -92 348Q-118 382 -146 396Q-160 352 -180 332Q-206 350 -232 366Q-236 326 -262 300C-290 150 -230 60 -100 -10Z'

/** Dede as the child has combed him, small enough for the golden frame, with everything that sticks out of the beard. */
export function portraitArt(hair: Hair, curls: number, shown: readonly (Pt & Pick<Place, 'id' | 'which'>)[]): string {
  const [behind, before] = portraitHead(curls)
  const end = (p: Pt, id: ThingId, which: number) => {
    const e = ENDS[id][which]
    return `<g transform="translate(${p.x} ${p.y})"><path d="${blob(72, 46, 9, 0.1, 3)}" fill="${P.inside}"/><g clip-path="url(#${CLIP}-end)"><g transform="translate(0 14) rotate(${-90 - e.dir}) translate(${-e.x} ${-e.y})">${thingArt(id)}</g></g><path d="M-64 16Q0 48 64 16L52 56Q0 74 -52 56Z" fill="${P.combed}"/></g>`
  }
  return `<defs><clipPath id="${CLIP}"><rect x="-59" y="-64" width="118" height="128"/></clipPath><clipPath id="${CLIP}-end"><path d="M-58 -260H58V0Q0 40 -58 0Z"/></clipPath></defs>
    <g clip-path="url(#${CLIP})"><g transform="translate(0 -25) scale(${K})"><path d="M-360 170C-330 90 -200 10 0 0S330 90 360 170V600H-360Z" fill="${P.gown}"/>${behind}<path d="${LINING}" fill="${hair.deep}"/>${hair.outline().map(s => `<path d="${s.d}" fill="${s.fill}"/>`).join('')}${shown.map(s => end(s, s.id, s.which)).join('')}${before}</g></g>`
}
