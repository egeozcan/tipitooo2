import order from './games/order.json'
import type { GameStart } from './kit/game'
import type { Cast, GameMeta, VoiceName } from './kit/types'

/** Every folder in `src/games` with a `meta.ts` is in the menu. `order.json` only sets the sequence. */
// Folders that start with `_` are examples for developers: reachable with `?dev`, never part of the built app.
const metas = import.meta.env.DEV
  ? import.meta.glob<GameMeta>('./games/*/meta.ts', { eager: true, import: 'default' })
  : import.meta.glob<GameMeta>(['./games/*/meta.ts', '!./games/_*/*'], { eager: true, import: 'default' })
const starts = import.meta.env.DEV
  ? import.meta.glob<GameStart>('./games/*/index.ts', { import: 'default' })
  : import.meta.glob<GameStart>(['./games/*/index.ts', '!./games/_*/*'], { import: 'default' })
const lines = import.meta.env.DEV
  ? import.meta.glob<{ L: unknown; CAST?: Cast }>('./games/*/lines.ts')
  : import.meta.glob<{ L: unknown; CAST?: Cast }>(['./games/*/lines.ts', '!./games/_*/*'])
const sounds = import.meta.env.DEV
  ? import.meta.glob<Record<string, { like?: string }>>('./games/*/sounds.json', { eager: true, import: 'default' })
  : import.meta.glob<Record<string, { like?: string }>>(['./games/*/sounds.json', '!./games/_*/*'], { eager: true, import: 'default' })

const rank = (id: string) => { const i = (order as string[]).indexOf(id); return i < 0 ? 999 : i }
const dev = new URLSearchParams(location.search).has('dev')
export const games: GameMeta[] = Object.values(metas).filter(m => m?.id).filter(m => dev || !m.id.startsWith('_')).sort((a, b) => rank(a.id) - rank(b.id) || a.id.localeCompare(b.id))
export const findGame = (id: string): GameMeta | undefined => games.find(g => g.id === id)
export const loadStart = (id: string): Promise<GameStart> => {
  const f = starts[`./games/${id}/index.ts`]
  return f ? f() : Promise.reject(new Error(`no game ${id}`))
}
export const soundsOf = (id: string): Record<string, { like?: string }> => sounds[`./games/${id}/sounds.json`] ?? {}

/** Which character speaks which line of a game. */
export async function rolesOf(id: string): Promise<Map<string, VoiceName>> {
  const map = new Map<string, VoiceName>(), mod = await lines[`./games/${id}/lines.ts`]?.()
  const walk = (v: unknown, voice: VoiceName) => {
    if (typeof v === 'string') map.set(v, voice)
    else if (v && typeof v === 'object') Object.values(v).forEach(x => walk(x, voice))
  }
  for (const [who, part] of Object.entries((mod?.L ?? {}) as Record<string, unknown>)) {
    const c = mod?.CAST?.[who]
    if (c) walk(part, c.voice)
  }
  return map
}
