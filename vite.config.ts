import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'

/** Lists every built file in a small service worker, so that the app opens without a network. */
const offline = (): Plugin => {
  let root = 'dist'
  return {
    name: 'offline',
    apply: 'build',
    configResolved(c) { root = resolve(c.root, c.build.outDir) },
    closeBundle() {
      const files: string[] = []
      const walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : files.push(relative(root, p)) } }
      walk(root)
      // The service worker keeps the sounds on its own, as the page asks for them.
      const list = files.filter(f => f !== 'sw.js' && !f.endsWith('.mp3')).sort(), hash = createHash('sha1')
      for (const f of list) hash.update(f).update(readFileSync(join(root, f)))
      writeFileSync(join(root, 'sw.js'), readFileSync('scripts/sw.template.js', 'utf8')
        .replace('__VERSION__', hash.digest('hex').slice(0, 10))
        .replace('__FILES__', JSON.stringify(['./', ...list.map(f => './' + f)])))
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [offline()],
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 1500 },
})
