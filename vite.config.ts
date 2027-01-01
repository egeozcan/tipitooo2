import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { defineConfig, type Plugin } from 'vite'

/** Lists every built file in a small service worker, so that the app opens without a network. */
const offline = (): Plugin => ({
  name: 'offline',
  apply: 'build',
  closeBundle() {
    const root = 'dist', files: string[] = []
    const walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : files.push(relative(root, p)) } }
    walk(root)
    const list = files.filter(f => f !== 'sw.js').sort()
    const hash = createHash('sha1')
    for (const f of list) if (!f.endsWith('.mp3')) hash.update(f).update(readFileSync(join(root, f)))
    const sw = readFileSync('scripts/sw.template.js', 'utf8')
      .replace('__VERSION__', hash.digest('hex').slice(0, 10))
      .replace('__FILES__', JSON.stringify(['./', ...list.filter(f => !f.endsWith('.mp3')).map(f => './' + f)]))
      .replace('__AUDIO__', JSON.stringify(Object.fromEntries(list.filter(f => f.endsWith('.mp3')).map(f => ['./' + f, createHash('sha1').update(readFileSync(join(root, f))).digest('hex').slice(0, 10)]))))
    writeFileSync(join(root, 'sw.js'), sw)
  },
})

export default defineConfig({
  base: './',
  plugins: [offline()],
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 1500 },
})
