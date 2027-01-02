// Runs check-game.mjs for every game, a few at a time.   node scripts/check-all.mjs [--quick] [--jobs 3]
import { spawn } from 'node:child_process'
import { existsSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..'), dir = join(ROOT, 'src/games')
const args = process.argv.slice(2), j = args.indexOf('--jobs'), jobs = j >= 0 ? +args[j + 1] : 3
const pass = args.filter(a => a === '--quick' || a === '--no-shots')
const ids = readdirSync(dir).filter(d => !d.startsWith('_') && existsSync(join(dir, d, 'index.ts')))

function check(id) {
  return new Promise(done => {
    let out = ''
    const p = spawn(process.execPath, [join(ROOT, 'scripts/check-game.mjs'), id, ...pass])
    p.stdout.on('data', d => { out += d })
    p.stderr.on('data', d => { out += d })
    p.on('close', code => done({ ok: !code, notes: out.split('\n').filter(l => l.startsWith('  ! ') || l.startsWith('  ✗ ')) }))
  })
}

const bad = []
let next = 0
async function worker() {
  while (next < ids.length) {
    const id = ids[next++], r = await check(id)
    if (!r.ok) bad.push(id)
    console.log([`${r.ok ? '✓' : '✗'} ${id}`, ...r.notes].join('\n'))
  }
}
await Promise.all(Array.from({ length: jobs }, worker))
console.log(bad.length ? `\n${bad.length} of ${ids.length} games fail: ${bad.join(', ')}` : `\nAll ${ids.length} games pass.`)
process.exit(bad.length ? 1 : 0)
