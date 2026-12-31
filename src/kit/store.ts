/** localStorage that never throws. Everything lives under the `tipitooo:` prefix. */
const P = 'tipitooo:'
const memory = new Map<string, string>()

export const store = {
  get<T>(key: string, fallback: T): T {
    let raw: string | null | undefined
    try { raw = localStorage.getItem(P + key) } catch { /* storage blocked */ }
    raw ??= memory.get(P + key)
    if (raw == null) return fallback
    try { return JSON.parse(raw) as T } catch { return fallback }
  },
  set(key: string, value: unknown): void {
    const raw = JSON.stringify(value)
    memory.set(P + key, raw)
    try { localStorage.setItem(P + key, raw) } catch { /* storage blocked or full */ }
  },
  clear(): void {
    memory.clear()
    try {
      for (const k of Object.keys(localStorage)) if (k.startsWith(P)) localStorage.removeItem(k)
    } catch { /* storage blocked */ }
  },
}

export interface Settings { sound: boolean; music: boolean; voice: boolean; captions: boolean }
const DEFAULTS: Settings = { sound: true, music: true, voice: true, captions: true }
export const settings: Settings = { ...DEFAULTS, ...store.get<Partial<Settings>>('settings', {}) }
const listeners = new Set<() => void>()
export function setSetting<K extends keyof Settings>(key: K, value: Settings[K]): void {
  settings[key] = value
  store.set('settings', settings)
  listeners.forEach(fn => fn())
}
export const onSettings = (fn: () => void) => { listeners.add(fn); return () => listeners.delete(fn) }

export const stickers = {
  all: (): Record<string, number> => store.get('stickers', {}),
  has: (id: string): boolean => !!stickers.all()[id],
  award(id: string): boolean {
    const s = stickers.all()
    const first = !s[id]
    s[id] = (s[id] ?? 0) + 1
    store.set('stickers', s)
    return first
  },
}
