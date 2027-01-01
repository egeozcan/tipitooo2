// node scripts/check-game.mjs <id> [--quick] [--view tablet] [--seed 1] [--no-shots]
// node scripts/check-game.mjs <id> --wild 20 [--seed 1]   only random play, with 20 different seeds
// node scripts/check-game.mjs <id> --thumb                 only the runs with a thumb resting on the glass
// Static rules, then a robot plays the game to its end in every screen shape, then badly, then leaves half-way.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { dice, open, play, ROOT, shutdown, VIEWS } from './lib/harness.mjs'

const args = process.argv.slice(2), id = args.find(a => !a.startsWith('--') && args[args.indexOf(a) - 1]?.match(/^--(view|seed|wild)$/) == null)
const opt = n => { const i = args.indexOf('--' + n); return i < 0 ? null : args[i + 1] }
const has = n => args.includes('--' + n)
if (!id) { console.error('usage: node scripts/check-game.mjs <id> [--quick] [--view <name>] [--seed <n>]'); process.exit(2) }
const dir = join(ROOT, 'src/games', id), shots = join(ROOT, '.shots', id)
const bad = [], warn = [], started = Date.now()
const say = (...a) => console.log(...a)

// ---------------------------------------------------------------- static
export function staticCheck() {
  for (const f of ['meta.ts', 'index.ts', 'lines.ts', 'sounds.json']) if (!existsSync(join(dir, f))) bad.push(`missing ${f}`)
  if (bad.length) return
  const files = readdirSync(dir, { recursive: true }).map(String).filter(f => /\.(ts|json)$/.test(f))
  const forbidden = [[/\bMath\.random\b/, 'Math.random (use g.rnd)'], [/\bset(Timeout|Interval)\b/, 'setTimeout/setInterval (use g.after/g.every)'], [/\brequestAnimationFrame\b/, 'requestAnimationFrame (use g.tick)'],
    [/\bDate\.now|new Date\b|performance\.now/, 'real time (use g.clock.now)'], [/\blocalStorage\b/, 'localStorage (use g.save/g.load)'], [/\bfetch\(/, 'fetch'], [/\b(window|document)\.addEventListener/, 'global listeners'],
    [/<image\b|https?:\/\/(?!www\.w3\.org)/, 'external images or links'], [/<foreignObject/i, 'foreignObject'], [/<filter\b|filter=/, 'SVG filters (slow on tablets)'], [/console\.log/, 'console.log']]
  for (const f of files.filter(f => f.endsWith('.ts'))) {
    const src = readFileSync(join(dir, f), 'utf8')
    for (const [re, what] of forbidden) if (re.test(src)) bad.push(`${f}: forbidden ${what}`)
    if (/\p{Extended_Pictographic}/u.test(src.replace(/[©®™↔↕]/g, ''))) bad.push(`${f}: emoji (draw it instead)`)
    for (const m of src.matchAll(/(?<![\w-])id="([^"$]+)/g)) if (!m[1].startsWith(id)) bad.push(`${f}: svg id "${m[1]}" must start with "${id}"`)
    if (/<text\b/.test(src)) warn.push(`${f}: uses <text>; only digits, single letters or the letters game's own words are fine`)
  }
  const s = JSON.parse(readFileSync(join(dir, 'sounds.json'), 'utf8'))
  const kitNames = [...readFileSync(join(ROOT, 'src/kit/audio.ts'), 'utf8').split('const synth')[1].split('const lastPlayed')[0].matchAll(/^  (\w+): \(/gm)].map(m => m[1])
  if (Object.keys(s).length > 10) bad.push('sounds.json: at most 10 recorded sounds')
  for (const [k, v] of Object.entries(s)) {
    if (!v.prompt || !(v.sec > 0 && v.sec <= 4)) bad.push(`sounds.json ${k}: needs an English "prompt" and "sec" up to 4`)
    if (kitNames.includes(k)) bad.push(`sounds.json ${k}: the kit has a sound of that name, and this would silently replace it; choose another name`)
    if (!kitNames.includes(v.like)) bad.push(`sounds.json ${k}: "like" must be one of ${kitNames.join(' ')}`)
  }
  let tsc = ''
  // Only this game and the kit: one syntax error anywhere makes tsc hide all type errors, so a half-written neighbour must stay out.
  const cache = join(ROOT, 'node_modules/.cache'), conf = join(cache, `tsconfig-${id}.json`), own = relative(ROOT, dir)
  mkdirSync(cache, { recursive: true })
  writeFileSync(conf, JSON.stringify({ extends: '../../tsconfig.json', compilerOptions: { incremental: true, tsBuildInfoFile: `tsc-${id}.json` }, include: ['../../src/*.ts', '../../src/kit', `../../${own}`] }))
  try { execFileSync('npx', ['tsc', '-p', conf, '--pretty', 'false'], { cwd: ROOT, encoding: 'utf8' }) } catch (e) { tsc = e.stdout || String(e.stderr || e.message) }
  const found = tsc.split('\n').filter(l => /error/i.test(l)), mine = found.filter(l => l.startsWith(own + '/'))
  if (mine.length) bad.push('type errors:\n    ' + mine.slice(0, 15).join('\n    '))
  else if (found.length) bad.push('the type check failed outside this game (try again in a minute):\n    ' + found.slice(0, 5).join('\n    '))
}
async function lines() {
  const mod = await import(join(dir, 'lines.ts')), all = new Set()
  const walk = v => { if (typeof v === 'string') { if (all.has(v)) bad.push(`lines.ts: "${v}" stands there twice; say one constant from both places`); all.add(v) } else if (v && typeof v === 'object') Object.values(v).forEach(walk) }
  walk(mod.L)
  const voices = ['tipi', 'child', 'woman', 'man', 'granny', 'grandpa', 'tiny', 'giant']
  for (const [k, c] of Object.entries(mod.CAST ?? {})) {
    if (!mod.L?.[k]) bad.push(`lines.ts: CAST.${k} has no lines in L.${k}`)
    if (!voices.includes(c.voice) || !c.style) bad.push(`lines.ts: CAST.${k} needs voice (${voices.join(' ')}) and style`)
  }
  for (const k of Object.keys(mod.L ?? {})) if (k !== 'tipi' && !mod.CAST?.[k]) bad.push(`lines.ts: L.${k} needs an entry in CAST (only "tipi" does not)`)
  if (all.size > 60) warn.push(`lines.ts has ${all.size} lines; about 45 are plenty`)
  if (!all.size) bad.push('lines.ts must export `L` with every spoken line')
  for (const l of all) if (l.split(/\s+/).length > 9) warn.push(`long line (${l.split(/\s+/).length} words): ${l}`)
  return all
}
const { SHARED } = await import(join(ROOT, 'src/shared-lines.ts'))
const KIT_LINES = Object.values(SHARED).flat()

// ---------------------------------------------------------------- runs
let usual = 0 // moves that the robot needs without any trouble
const summary = (name, r, t) => {
  const ok = r.finished && !t.errors.length
  say(`${ok ? '✓' : '✗'} ${name}: ${r.finished ? 'finished' : 'STUCK: ' + r.stuck}; ${r.gameSec.toFixed(0)} s of game time, ${r.moves} moves ${JSON.stringify(r.kinds)}, longest wait ${r.longestWait.toFixed(1)} s`)
  if (!r.finished) bad.push(`${name}: ${r.stuck}`)
  for (const e of new Set(t.errors)) bad.push(`${name}: ${e}`)
  for (const p of r.problems) warn.push(`${name}: ${p}`)
  for (const w of r.waits) warn.push(`${name}: ${w}`)
  if (usual && r.finished && r.moves > usual * 2.5 + 15) warn.push(`${name}: needed ${r.moves} moves where ${usual} are usual; does nextMove suggest something that cannot work?`)
}
/** Plays normally and keeps a contact sheet of what the screen looked like at each new situation. */
async function normal(view, { clock = 'manual', seed = Number(opt('seed') ?? 1) } = {}) {
  const t = await open(id, { view, clock, seed, speed: clock === 'real' ? 3 : 1 }), out = join(shots, view)
  const pics = []
  let last = -9
  const snap = async label => { if (!has('no-shots') && pics.length < 24) pics.push(await t.shot(`${String(pics.length).padStart(2, '0')}-${label}`, { dir: out })) }
  if (!has('no-shots')) rmSync(out, { recursive: true, force: true })
  await t.advance(1200); await snap('start')
  const r = await play(t, { onStep: async (m, s) => { if (s.now - last > 7) { last = s.now; await snap(`${Math.round(s.now)}s-${m.kind}`) } } })
  if (r.finished) { await snap('finale'); await t.advance(1600); await snap('prize') }
  summary(`${view}${clock === 'real' ? ' (real clock, real touches)' : ''}`, r, t)
  if (pics.length) await sheet(t, pics, join(shots, `sheet-${view}.png`), VIEWS[view])
  return { t, r }
}
async function sheet(t, pics, path, { width, height }) {
  const p = await t.page.context().newPage(), cols = width > height ? 4 : 6, w = Math.round(1600 / cols) - 8
  const html = pics.map(f => `<figure style="margin:4px;width:${w}px"><img src="data:image/png;base64,${readFileSync(f).toString('base64')}" style="width:100%;display:block"><figcaption>${f.split('/').pop().slice(0, -4)}</figcaption></figure>`).join('')
  await p.setViewportSize({ width: 1600, height: 400 })
  await p.setContent(`<body style="margin:0;display:flex;flex-wrap:wrap;font:13px sans-serif">${html}`)
  await p.screenshot({ path, fullPage: true }); await p.close()
}
/** A child who drops things, taps scenery and taps ten times in a row before doing the right thing. */
async function clumsy(view, seed) {
  const t = await open(id, { view, seed }), d = dice(seed * 97 + 5)
  const before = async m => {
    const s = await t.state(), k = d()
    const any = () => ({ x: 20 + d() * (s.W - 40), y: 130 + d() * (s.H - 160) })
    if (k < 0.25) { const p = any(); await t.tap(p.x, p.y) }
    else if (k < 0.45 && m.points.length > 1) { const [a, b] = [m.points[0], m.points[1]]; await t.finger([a, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + 30 }]) }
    else if (k < 0.6) { for (let i = 0; i < 6; i++) await t.finger([m.points[0]], { pace: 60 }) }
    else if (k < 0.75) await t.drag([any(), any()])
    else if (k < 0.82) await t.finger([m.points[0], { x: m.points[0].x + 60, y: m.points[0].y + 40 }], { cancel: true })
    await t.advance(d() * 500)
  }
  const r = await play(t, { before, maxSec: 1200 })
  summary(`clumsy child (${view}, seed ${seed})`, r, t)
  await t.close()
}
/** Mashes the glass with a whole hand, then expects the game to be still playable. */
async function mash(view, seed) {
  const t = await open(id, { view, seed }), d = dice(seed + 11)
  await t.advance(600)
  for (let i = 0; i < 90; i++) {
    const s = await t.state(); if (!s || s.finished) break
    const p = () => ({ x: d() * s.W, y: 135 + d() * (s.H - 140) }), m = d() < 0.3 ? await t.move() : null
    if (m) await t.finger(m.points.length > 1 && d() < 0.5 ? [m.points[0], m.points[1]] : [m.points[0]], { pace: 16 })
    else if (d() < 0.6) { const q = p(); await t.tap(q.x, q.y, { pace: 16 }) } else await t.drag([p(), p()], { pace: 16 })
  }
  const r = await play(t, { maxSec: 1200 })
  summary(`after mashing (${view})`, r, t)
  await t.close()
}
/**
 * Random play on anything that can be touched, for a random time; from wherever that leads, nextMove() must still find the way to the end.
 * Odd seeds are impatient: they do the last sensible gesture over and over, without waiting for what it does.
 * Every third seed also turns the screen in between, every fourth does it in the second session, where games behave differently.
 */
async function wild(view, seed) {
  // Nobody looks at these runs: coarse canvases make them much faster on a machine without a graphics chip.
  const t = await open(id, { view, seed, paper: 0.15 }), d = dice(seed * 7919 + 104729)
  d(); d(); const span = 2 + d() * d() * 90, turns = seed % 3 === 1, again = seed % 4 === 0, eager = seed % 2 === 1 || seed % 8 === 0
  if (again) {
    const first = await play(t)
    if (!first.finished) { summary(`first session before wild play (${view}, seed ${seed})`, first, t); return t.close() }
    await t.advance(1500); await t.page.evaluate(() => document.querySelector('.big.again').click()); await t.advance(300)
  }
  const things = () => t.page.evaluate(() => {
    const g = window.__tipi.g, out = []
    for (const r of g.input.regs.values()) if (!r.sprite.removed && r.sprite.el.checkVisibility() && (r.tap?.ctl.enabled || r.drag?.ctl.enabled || r.hold?.ctl.enabled)) {
      // Nothing that is hidden, and not the corner with the home button.
      const c = r.sprite.center(); if (Number.isFinite(c.x + c.y) && (c.x > 130 || c.y > 110)) out.push(c)
    }
    return out
  })
  let s = await t.state(), shape = view, last = eager ? await t.move() : null
  const begun = s.now, until = begun + (eager ? Math.max(span, 25) : span)
  while (s && !s.finished && s.now < until) {
    if (turns && d() < 0.06) { shape = shape === view ? (view === 'tablet' ? 'tablet-portrait' : 'phone') : view; await t.page.setViewportSize(VIEWS[shape]); await t.page.waitForTimeout(60); if (d() < 0.5) await t.advance(150); s = await t.state() }
    const all = await things(), any = () => (all.length && d() < 0.75 ? all[Math.floor(d() * all.length)] : { x: 20 + d() * (s.W - 40), y: 135 + d() * (s.H - 160) }), k = d()
    if (eager && last && d() < 0.85) await t.do(last, { pace: 16 + 30 * d() })
    else if (k < (eager ? 0.2 : 0.4)) { const p = any(); await t.tap(p.x, p.y, { pace: 40 }) }
    else if (k < (eager ? 0.4 : 0.85)) await t.drag([any(), any()], { pace: 16, cancel: d() < 0.08 })
    else { const m = await t.move(); if (m) { last = m; await t.do(m) } }
    if (eager && d() < 0.15) last = (await t.move()) ?? last
    await t.advance(d() < (eager ? 0.6 : 0.3) ? (eager ? 1500 : 1200) * d() : 120 * d())
    s = await t.state()
  }
  // The impatient child does not calm down either: while a scene runs it goes on pushing, grabs whatever is there and is slow to let go.
  const meddle = async recent => {
    if (d() < 0.3) return
    const all = await things(), v = (await t.state())?.view, spot = () => (all.length && d() < 0.8 ? all[Math.floor(d() * all.length)] : v ? { x: v.x + d() * v.w, y: v.y + 135 + d() * (v.h - 150) } : null), a = spot(), b = spot()
    // Mostly what has just worked, often further than needed.
    const m = recent[Math.floor(d() * d() * recent.length)]
    if (m && d() < 0.65) {
      const [p, q] = m.points, far = 0.7 + 1.5 * d()
      return t.do(m.kind === 'drag' && m.points.length === 2 ? { ...m, points: [p, { x: p.x + (q.x - p.x) * far, y: p.y + (q.y - p.y) * far }] } : m, { pace: 20 + 60 * d(), stay: d() < 0.5 ? 900 * d() : 0 })
    }
    if (a && b) return d() < 0.3 ? t.tap(a.x, a.y, { pace: 40 }) : t.drag([a, b], { pace: 20 + 70 * d(), stay: d() < 0.4 ? 1500 * d() : 0 })
  }
  const slow = () => (d() < 0.25 ? { pace: 40 + 60 * d(), stay: 1200 * d() } : undefined)
  const r = await play(t, { maxSec: 1200, ...(eager ? { meddle, slow } : {}) })
  summary(`${eager ? 'impatient' : 'wild'} play for ${(until - begun).toFixed(0)} s${turns ? ', turning the screen' : ''}${again ? ', second session' : ''} (${view}, seed ${seed})`, r, t)
  await t.close()
}
/** A phone in both hands: a thumb rests on the edge of the glass while the child watches. */
async function thumbs(view, seed) {
  const t = await open(id, { view, seed, paper: 0.15 })
  summary(`a thumb resting on the glass (${view})`, await play(t, { maxSec: 900, thumb: dice(seed * 7919) }), t)
  await t.close()
}
/** Turns the screen again and again while playing. */
async function turning() {
  const t = await open(id, { view: 'tablet', seed: 4 })
  let n = 0
  const r = await play(t, { maxSec: 1200, onStep: async () => {
    if (++n % 3) return
    const v = n % 2 ? VIEWS['tablet-portrait'] : n % 4 ? VIEWS.phone : VIEWS.tablet
    await t.page.setViewportSize(v); await t.page.waitForTimeout(60); await t.advance(150)
  } })
  summary('turning the screen', r, t)
  await t.close()
}
/** Leaves half-way, comes back, finishes and plays again. */
async function leaving() {
  const t = await open(id, { view: 'tablet', seed: 2 })
  for (let i = 0; i < 4; i++) { await t.advance(900); await t.do(await t.move()) }
  await t.page.evaluate(() => { window.__old = window.__tipi.g; document.querySelector('.corner.home').click() })
  await t.page.waitForFunction(() => !document.querySelector('.room') && !document.querySelector('.menu').classList.contains('away'), null, { timeout: 5000 }).catch(() => bad.push('leaving: the home button did not lead back to the menu'))
  if (!(await t.page.evaluate(() => window.__old.disposed))) bad.push('leaving: the game was not disposed')
  await t.page.evaluate(id => { location.hash = id }, id)
  await t.page.waitForFunction(() => window.__tipi, null, { timeout: 5000 })
  const r = await play(t)
  summary('leaving and coming back', r, t)
  if (r.finished) {
    await t.advance(1500)
    await t.page.evaluate(() => document.querySelector('.big.again').click())
    await t.advance(300)
    const s = await t.state()
    if (s.finished || s.session !== 1) bad.push('play again did not start a new session')
    summary('second session', await play(t), t)
  }
  await t.close()
}

/** Is there really a picture on the tile and on the sticker, and not just a disc of colour? */
async function pictures(t) {
  const found = await t.page.evaluate(async id => {
    const { default: meta } = await import(`/src/games/${id}/meta.ts`), out = {}
    for (const [k, size] of [['icon', 300], ['sticker', 200]]) {
      const img = new Image(), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 150
      img.src = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="150" height="150" viewBox="0 0 ${size} ${size}">${meta[k]}</svg>`)
      try { await img.decode() } catch { out[k] = 'broken'; continue }
      x.drawImage(img, 0, 0)
      const d = x.getImageData(0, 0, 150, 150).data, n = new Map(); let full = 0
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { full++; const q = (d[i] >> 5) * 64 + (d[i + 1] >> 5) * 8 + (d[i + 2] >> 5); n.set(q, (n.get(q) ?? 0) + 1) }
      out[k] = { filled: Math.round((full / 22500) * 100), colours: [...n.values()].filter(v => v > 60).length }
    }
    return out
  }, id)
  for (const [k, v] of Object.entries(found)) if (v === 'broken' || v.filled < 12 || v.colours < 3) bad.push(`meta.ts: the ${k} is ${v === 'broken' ? 'not valid SVG' : `almost empty (${v.filled} % filled, ${v.colours} colours)`}`)
  return found
}

// ---------------------------------------------------------------- main
staticCheck()
if (!bad.length) {
  try {
    const known = await lines()
    if (has('thumb')) { for (const [v, s] of [['phone', 6], ['tablet', 7], ['phone-portrait', 8]]) await thumbs(v, s) } else if (opt('wild')) { for (let s = Number(opt('seed') ?? 1), n = s + Number(opt('wild')); s < n; s++) await wild(s % 3 ? 'tablet' : 'phone-portrait', s) } else if (opt('view')) { const { t } = await normal(opt('view')); await t.close() } else {
      const { t, r } = await normal('tablet')
      usual = r.moves
      for (const l of new Set(r.said)) if (!known.has(l) && !KIT_LINES.includes(l)) bad.push(`spoken line is not in lines.ts: ${l}`)
      const silent = [...known].filter(l => !r.said.includes(l))
      say(`  spoken: ${r.said.join(' | ')}\n  sounds: ${r.sfx.join(' ')}\n  progress: ${r.progress.join(' ')}`)
      if (silent.length) say(`  lines not heard in this run: ${silent.join(' | ')}`)
      const pic = await pictures(t)
      say(`  pictures: ${Object.entries(pic).map(([k, v]) => `${k} ${v.filled ?? 0} % filled, ${v.colours ?? 0} colours`).join('; ')}`)
      if (r.gameSec < 45) warn.push(`a session lasts only ${r.gameSec.toFixed(0)} s for the robot`)
      if (r.gameSec > 420) warn.push(`a session lasts ${r.gameSec.toFixed(0)} s even for the robot`)
      await t.close()
      if (!has('quick') && !bad.length) {
        const run = async list => { for (const f of list) await f() }
        await Promise.all([
          run([async () => (await normal('phone-portrait')).t.close(), async () => (await normal('desktop')).t.close(), () => clumsy('tablet-portrait', 3), leaving, () => wild('tablet', 11), () => wild('phone-portrait', 12)]),
          run([async () => (await normal('phone')).t.close(), () => clumsy('tablet', 8), () => mash('phone-portrait', 5), turning, () => thumbs('phone', 6), () => wild('tablet', 13), () => wild('tablet', 14)]),
        ])
        const real = await normal('tablet-portrait', { clock: 'real', seed: 6 }); await real.t.close()
      }
    }
  } catch (e) { bad.push('check crashed: ' + (e.stack ?? e)) }
}
await shutdown()
mkdirSync(shots, { recursive: true })
if (warn.length) say('\nWarnings (look at each):\n' + [...new Set(warn)].map(w => '  ! ' + w).join('\n'))
if (bad.length) say('\nFAILED:\n' + [...new Set(bad)].map(b => '  ✗ ' + b).join('\n'))
else say(`\nAll checks passed in ${((Date.now() - started) / 1000).toFixed(0)} s. Now LOOK at .shots/${id}/sheet-*.png and the single pictures beside them.`)
const notes = join(ROOT, 'docs/design/tuning', id + '.md'), open0 = existsSync(notes) ? readFileSync(notes, 'utf8').split('\n').filter(l => l.includes('after the first build')) : []
if (open0.length) say(`\nOpen points from docs/design/tuning/${id}.md, to be settled before the game can pass:\n` + open0.map(l => '  ' + l).join('\n'))
writeFileSync(join(shots, 'report.json'), JSON.stringify({ ok: !bad.length, bad, warn }, null, 1))
process.exit(bad.length ? 1 : 0)
