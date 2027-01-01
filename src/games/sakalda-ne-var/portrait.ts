import { blob, type Pt } from '../../kit'
import { portraitHead } from './dede'
import type { Hair } from './hair'
import type { Place } from './plan'
import { P } from './palette'
import { ENDS, thingArt, type ThingId } from './things'

const CLIP = 'sakalda-ne-var-portrait', K = 0.172

/** Dede as the child has combed him, small enough for the golden frame, with everything that sticks out of the beard. */
export function portraitArt(hair: Hair, curls: number, shown: readonly (Pt & Pick<Place, 'id' | 'which'>)[]): string {
  const [behind, before] = portraitHead(curls)
  const end = (p: Pt, id: ThingId, which: number) => {
    const e = ENDS[id][which]
    return `<g transform="translate(${p.x} ${p.y})"><path d="${blob(72, 46, 9, 0.1, 3)}" fill="${P.inside}"/><g clip-path="url(#${CLIP}-end)"><g transform="translate(0 14) rotate(${-90 - e.dir}) translate(${-e.x} ${-e.y})">${thingArt(id)}</g></g><path d="M-64 16Q0 48 64 16L52 56Q0 74 -52 56Z" fill="${P.combed}"/></g>`
  }
  return `<defs><clipPath id="${CLIP}"><rect x="-59" y="-64" width="118" height="128"/></clipPath><clipPath id="${CLIP}-end"><path d="M-58 -260H58V0Q0 40 -58 0Z"/></clipPath></defs>
    <g clip-path="url(#${CLIP})"><g transform="translate(0 -23) scale(${K})"><path d="M-360 170C-330 90 -200 10 0 0S330 90 360 170V600H-360Z" fill="${P.gown}"/>${behind}<path d="M-100 -10H100L270 170L230 340H-230L-270 170Z" fill="${hair.deep}"/>${hair.outline().map(s => `<path d="${s.d}" fill="${s.fill}"/>`).join('')}${shown.map(s => end(s, s.id, s.which)).join('')}${before}</g></g>`
}
