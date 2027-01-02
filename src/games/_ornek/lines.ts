import type { Cast } from '../../kit'

/** Everybody but Tipi who speaks. The keys are the same as in L. */
export const CAST: Cast = { top: { voice: 'tiny', style: 'excited, giggly little ball' } }

export const L = {
  tipi: {
    pop: 'Balonları patlat, çocuk uyansın!',
    drag: 'Şimdi topu sepete koy!',
    trace: 'Yolu parmağınla çiz!',
    end: 'Hepsi bitti!',
  },
  top: { in: 'Yihuu, sepetteyim!' },
} as const
