// Draws the app icon (public/icon.svg and the PNG sizes) from the kit's own Tipi.   node scripts/make-icons.mjs
import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { createServer } from 'vite'

const ROOT = resolve(import.meta.dirname, '..'), out = f => join(ROOT, 'public', f)
const vite = await createServer({ root: ROOT, configFile: false, logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } })
const { tipi, sun } = await vite.ssrLoadModule('/src/kit/art.ts')
await vite.close()
const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#ffb52e"/>' +
  `<g transform="translate(256 262) scale(3.1)" opacity=".55">${sun(70, '#ffe9a8', false)}</g><g transform="translate(222 292) scale(2.05)">${tipi('joy')}</g></svg>`
writeFileSync(out('icon.svg'), svg)
const { chromium } = createRequire(import.meta.url)('playwright')
const browser = await chromium.launch(), page = await browser.newPage()
for (const size of [180, 192, 512]) {
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(`<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`)
  await page.screenshot({ path: out(`icon-${size}.png`) })
}
await browser.close()
