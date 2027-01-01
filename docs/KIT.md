# The game kit

TypeScript, SVG, canvas and WebAudio. No framework, no runtime dependencies, no asset files. A game is one folder:

```
src/games/<id>/
  meta.ts      menu entry: title, tile picture, sticker        (default export: GameMeta)
  index.ts     export default defineGame(async g => { … })
  lines.ts     export const L = { tipi: {…}, <character>: {…} }  every Turkish line, whole sentences;  export const CAST  who speaks them
  sounds.json  up to 10 recorded sound effects this game wants (may be {})
  art.ts, …    more modules if useful
```

Folders are found automatically; there is nothing to register. **A game touches only its own folder.** `src/kit`,
`src/shell.ts`, `scripts` … are shared and read-only for games. `src/games/_ornek` is a tiny complete example.
Import everything from `'../../kit'`.

## Shape of a game

`defineGame(async g => …)` reads like a story. `g` is one session. When the child leaves, the clock stops: pending
`await g.wait()` / `await sprite.to()` simply never resume, so there is **no cleanup to write**.

```ts
export default defineGame(async g => {
  g.background(g => scenery(g))          // redrawn when the screen turns
  g.music('bouncy')
  g.nextMove(() => …)                    // required, see below
  for (let round = 0; round < 4; round++) {
    g.progress(round, 4)
    await playRound(g, round)
    await g.cheer()                      // jingle + short praise, about 1.1 s
  }
  g.progress(4, 4)
  await finale(g)                        // the game's own big moment
  g.finish()                             // confetti, sticker, "again" and "home"
})
```

If the end is open-ended play that a child may leave through the home button, call `g.earn()` when the sticker is deserved; `finish()` does that by itself.

`"again"` starts a fresh session with `g.session` 1, 2, 3 …; use it (and `g.save/load`) to vary replays.

## Stage

You work in **stage units**, never pixels. The design area is `0…1000 × 0…700` in landscape and `0…700 × 0…1000` in portrait
(`g.W`, `g.H`, `g.portrait`). It is always fully visible and centred; the screen shows more around it
(`g.view = {x, y, w, h}`, e.g. x −260…1260 on a phone held sideways), so **scenery must bleed**: draw backgrounds at least over
x −700…1700, y −700…1700, or use `g.view`. Everything the child needs stays inside the design area and out of the top corners
(130 × 130: home button left, Tipi right; captions appear left of Tipi, along the top 90 units). The progress beads hang in the middle of the top edge:
keep the top 40 units free of anything that matters between x 350 and 650 (portrait: 200 and 500). On a phone lying down they look biggest.
On a phone 110 units are about 8 mm: that is the minimum size of anything touchable.

- `g.onLayout(fn)` runs `fn` now and after every change of size or orientation. **Reposition from state; never reset progress.**
  A sprite that you place there with `at()` while it is moving or leaping stays at the new place; its movement ends and its promise resolves.
  Skip a sprite with `sprite.held`. A sprite that is mid-tween gets `stop()`ped or re-targeted by you.
- `g.pos(landscape, portrait)` picks a value for the current orientation.
- `g.background(markup | g => markup)`, `g.defs(markup)` (gradients, clip paths; ids start with the game id).
- `g.add(markup, { x, y, rot, scale, alpha, layer: 'back'|'main'|'front', parent, hit, hitRect, inert, back })` → `Sprite`.
  Draw art centred on 0,0. `hit` = radius of an invisible touch circle (≥ 55). `inert: true` for decoration, so it never blocks touches.
- `setMarkup()` and `sprite.draw()` always build everything anew. For something that changes in every frame, set a transform or attribute on a part of it, or at least skip the call while the markup is the same.
- `g.slow` is true while the device shows fewer than 24 frames a second: then paint big canvases only in every second frame. On a device that was slow before, `g.paper` is made coarser by itself (`g.paperShare`; multiply the resolution of canvases of your own by it).
- `g.paper(w, h, { x, y, scale, res })` → a canvas between `back` and `main` for painting: `paper.c` (2D context, 0…w × 0…h),
  `paper.place(x, y, scale)`, `paper.local(point)`, `paper.clear()`, `paper.remove()`. It survives screen turns; re-`place` it in `onLayout`.

### Sprite

`x y rot scale sx sy alpha` can be set or tweened. `sprite.data` is yours. `sprite.el` / `sprite.art` are the SVG groups, `sprite.$('.eye')` finds a part.

| | |
|---|---|
| `at(x, y)` | jump there |
| `to({x, y, rot, scale, sx, sy, alpha}, { d: 0.35, ease: 'out', delay })` | tween (seconds). Promise. A newer tween on the same property wins; one with a `delay` lets the running one go on until it starts itself. Eases: `linear in out inOut back inBack elastic bounce` or a function |
| `leap(x, y, { d, height })` | jump there in an arc and squash; `rot` and `scale` tweens go on, a newer movement or a grab ends it |
| `pop() squash() wobble(deg) shake() hop(height)` | reactions layered over any movement; safe to spam |
| `idle('breathe' \| 'bob' \| 'sway' \| 'pulse', amount, period)`, `calm()` | endless idle motion |
| `draw(markup)` | replace the art, keep position and handlers. Child sprites inside it are thrown away too: give a part that is redrawn its own sprite beside them |
| `toFront() toBack() moveTo(parent) stop() remove()` | |
| `center()` | position in stage units, also when nested |
| `touchable = false`, `visible = false` | |
| `setHit(radius \| [x, y, w, h] \| null)` | change the invisible touch area |

`g.tween(anyObject, { value: 1 }, { d, ease, onUpdate })` tweens anything.

## Touch

All of these return `{ enabled, off() }`.

- `g.tap(sprite, fn)`: fires on touch-down, for every finger that lands (the same sprite at most every 0.12 s). If the sprite also has a `drag`, the tap fires
  when the finger lifts, because only then it is clear that it was a tap: for something rhythmic use `onGrab` of the drag, or `hold`'s `onStart`.
- `g.drag(sprite, { targets, onDrop, onGrab, onMove, onMiss, onEnd, home, limit, lift, keep, quiet, front })`:
  `targets: () => [{ x, y, r, …yours }]` in stage units, generous `r` (≥ 90). `onDrop(target)` returns `true` to accept: you place the sprite,
  and the drag switches off unless `keep`. Anything else glides it home. `home`: where it returns to (default: where it was grabbed; update
  `ctl.home` in `onLayout`; `false` = it stays where dropped). `limit(p)` constrains the movement (rails, sliders: `limit: p => ({ x: p.x, y: 300 })`).
  A held sprite comes to the front of its siblings; `front: false` leaves the order alone. A touch without movement is a tap, not a drop.
- `g.hold(sprite, { onStart, onTick(dt, sec), onEnd(sec, cancelled) })`: press and hold. `onEnd` and `onMiss` of a drag and `up` of a surface also say `cancelled`:
  true when the system took the touch away (palm, swipe, phone call) and the child did not let go.
- `g.surface({ down(p), move(p, prev), up(p), yields })`: raw finger wherever no sprite takes the touch (painting, steering, scrubbing). Points between
  frames are delivered too, so lines are smooth. A surface also takes near misses beside small sprites; with `yields: true` a touch within 12 pixels of one goes to the sprite.
- `g.trace({ path | points, tolerance: 75, onProgress(t, p), onDone })`: follow a line. Draws nothing. Lifting keeps the progress. `trace.rest()` → points for `nextMove`.
- `g.freeze()` / `g.thaw()`: ignore touches. Only for moments under 1.5 s. Never while someone is just talking.

- A drop that `onDrop` refuses gets no `onMiss`. It glides home, but with `home: false` it stays where it was let go: move it yourself. `onDrop(target, cancelled)` also runs when the system took the touch away.
- `enabled = false` and `off()` only keep the *next* finger away. Whoever is holding the thing goes on, and `onMove` and `onEnd` still come. When a round ends or its things are swapped, call `g.input.release()` first: the hold then ends at once, with `cancelled`.
- Tap and drag on one sprite work together. After a mere tap it glides back to its home, and a movement (`to`, `leap`) that your tap handler starts wins over that glide.

Kit behaviour you get for free: only one finger acts at a time, a resting palm gives way, near misses (a few mm) go to the closest touchable thing,
every other touch draws a small ring and a soft tick, held things drop safely when the screen turns or the window loses focus.
One finger plays at a time, and it is the one that moves first: a thumb or palm that merely lies there gives way at once (its `up` comes with `cancelled`).
`g.input.busy` says that a finger is at work. A thumb that has lain still on a surface or trace for 3 s is not (the hint hand may come, and leaves as soon as the thumb moves); whoever holds a thing always is. Use it, not your own flag, for "the child is doing nothing" timers.

Pitfalls: something drawn on top blocks what is below unless it is `inert`. A handler can fire while your animation is still running or twice in a
row, so **guard state changes with a flag that you set synchronously, before the first `await`**. Disable a control before its sprite flies off.

## `g.nextMove(fn)`: required

`fn` returns the best thing the child can do *right now*, or `null` during an animation. No side effects; it is asked every frame.

`{ tap: thing }` · `{ drag: [thing, …, thing] }` · `{ path: [point, …] }` · `{ hold: thing, sec }`, where a thing is a sprite or `{x, y}`.

It drives the **ghost hand** (after 6.5 s without a touch, after two `g.miss()` in a row, or when Tipi is tapped) and the **test robot**, which plays your
game with exactly these moves. For open-ended play return a sensible move until the round can end.
While `fn` returns `null` the hand disappears and the waiting time starts again. Never leave the child without something to do for more than about 3 s.

- `g.miss(sprite?)`: a try that did not work. Soft sound, small shake, counts towards the ghost hand. Add the funny reaction yourself. `g.hit()` resets the count.
- `g.showHint()` shows the hand now; a hand that still shows an outdated move is replaced, one that shows the same move goes on. `g.hintAfter = 12` changes how long the kit waits (seconds, default 6.5; `Infinity` = never).
- `g.onHelp(times => …)`: your own answer when Tipi is tapped, e.g. a different hint the second time. Return `true` if you handled it completely; otherwise the kit repeats
  the last `instruct` line and shows the hand as usual.

## Voice and sound

- `g.instruct(L.tipi.x)`: say it and make it what Tipi repeats when tapped. Call it whenever the task changes. `g.say(L.dede.x)`: just say it.
  Both cut off the previous line, and drop everything queued behind it, unless `{ queue: true }`. They show a caption and return a promise. **Never make the child wait for a voice.**
  One voice at a time: decide per moment which single line matters, and leave out small reactions while `g.isTalking`.
  After `await g.cheer()` use `{ queue: true }`, or the praise is cut. A queued line may come seconds later: with `{ queue: true, still: () => this.round === n }` it is left out if it is no longer true by then.
- `lines.ts` groups lines by speaker. Lines under `L.tipi` are Tipi's; every other key of `L` is a character and needs an entry in
  `export const CAST: Cast = { dede: { voice: 'grandpa', style: 'slow, deadpan, a bit deaf' } }`. Voices: `child woman man granny grandpa tiny giant` (and `tipi`).
  `style` is an English acting note. A line may stand in the file only once. Arrays are fine for variants (`g.rnd.pick(L.dede.oh)`).
- Lines are recorded later from `lines.ts` by native Turkish voices, so say only constants from `L`, never a string glued together. The voices can't sing or
  make pure noises well: noises are sounds, not lines. About 20–45 lines per game.
- `g.sfx(name, { pitch, vol })`. Kit sounds: `tap pop grab drop snap click whoosh swish boing slideUp slideDown squish squeak splash drip bubble crunch munch thud knock
  bell ding sparkle good yay hmm giggle chirp toot zip rustle creak drumroll magic toy`. Vary `pitch` for repeated sounds.
- `sounds.json`: `{ "horlama": { "prompt": "funny gentle old lady snore, cartoon, single", "sec": 1.4, "like": "slideDown" } }`. English prompt for a sound generator, length up to 4 s,
  and the kit sound that stands in until it is recorded. Use it for what synthesis can't do: laughter, animals, crowds, engines, snores. `g.sfx('horlama')` plays it.
- `g.note('marimba', 'C4' | midi, { dur, vol, delay, music })`: `marimba bell kalimba pluck bass flute organ brass choir accordion` and drums `kick snare hat shaker clap tom wood darbuka`.
- `g.tone({ wave, from, to, dur, vol, delay, vib: [rate, depth], lp })`, `g.noise({ type, from, to, q, dur, vol, delay })`: build your own noises. Keep `vol` ≤ 0.35.
- `const s = g.steady({ wave: 'triangle' | 'wind' | …, pitch, vol })`, `s.set({ pitch, vol })`, `s.stop()`: a sound that follows a finger. Always stop it when the finger lifts.
- `g.music('calm' | 'bouncy' | 'silly' | 'sneaky' | 'dreamy' | 'sea' | 'market' | 'kitchen' | 'parade' | 'night' | Song | null)`: quiet, generated, ducks under the voice.
  A `Song` has 8 steps per bar; `steps: 9` makes a 9/8 dance. If the game itself makes music, stop it or use a drums-only `Song`. A background tune that you play yourself with `g.note` needs `music: true`: then the
  music switch silences it and it ducks under the voice. Notes that answer the child's touch don't, because they are the game.
  `track: 'hamam'` in a song plays the recorded loop of that name instead (`scripts/music.config.json`, composed by `node scripts/build-music.mjs`); `bouncy night parade dreamy market` have one already.
  The music is about 12 dB below the voices. `node scripts/record-sound.mjs <id> out.wav` writes down what a game sounds like.
- `g.musicLevel(0.3, sec?)`: make the music quieter for a while (listening, careful steering, a tense moment), `1` brings it back.

## Effects, time, chance, memory

- `g.burst(x, y, { n, colors, shape: 'paper'|'dot'|'star'|'heart'|'drop'|'bubble'|'leaf'|'note', power, gravity, life, size, angle, spread })`, `g.confetti()`, `g.fx.ring(x, y, r, color)`.
- `g.wait(sec)`, `g.until(() => condition)`, `g.after(sec, fn)`, `g.every(sec, fn)`, `g.tick((dt, now) => …)`; the last three return a cancel function. **Seconds everywhere.** Scale all movement by `dt`.
- `g.rnd.int(a, b)` (inclusive) `.float(a, b) .pick(list) .shuffle(list) .sample(list, n) .chance(p)`. Seeded in tests: never use `Math.random`.
- `g.save(key, value)` / `g.load(key, fallback)`.

## Drawing

Paper-cut look: flat shapes, soft offset shadow, no outlines, no gradients except big skies, no SVG filters, no emoji.
All helpers return markup strings; compose them in template strings.

- `C`: `ink snow tomato coral marigold lemon grass lime mint teal sky ocean navy grape lilac pink rose cocoa sand cloud`; `darken(c, .15) lighten(c, .2) mix(a, b, t)`.
- `cut.path(d, fill, { sh, attrs })`, `cut.circle(cx, cy, r, fill)`, `cut.ellipse`, `cut.rect(x, y, w, h, r, fill)`, `cut.poly(points, fill, round)`, `cut.line(points, colour, width)`,
  `cut.stroke(d, colour, width)`: shapes with a paper shadow (`sh: 0` for none; use 0 for details that lie on another shape).
- Path data: `blob(rx, ry, bumps, wobble, seed)`, `smooth(points, closed)`, `roundPoly(points, r)`, `star(r, points, inner)`, `heart(r)`.
- `face(mood, size, { gap, look: [x, y], cheeks, ink })`: the house face, 80 × 45 at size 1. Moods: `smile happy joy wow sad sleepy cheeky grumpy yum`.
  **Every character uses it** (or its proportions). Change expression by redrawing the face group.
- `cloud(w) sun(r) tree(h, leaf) flower(h, petal) hills(x, w, y, amp, waves, depth, fill) shadow(rx) heartArt(r) starArt(r)`.

What makes it look good: few big confident shapes; three values per object (base, one darker area, one lighter patch); two or three depth layers behind the action,
paler with distance; the background calmer than what can be touched; characters large (at least 180 units high when they matter), each with one odd detail;
everything alive breathes; things squash before and overshoot after they move. If a shape needs explaining, redraw it.

`meta.ts`: `icon` is full-bleed (fill the whole 300 × 300 with a background) with **one huge hero** and no text. `sticker` (200 × 200) is one bold object, no background.

## Checking a game

```
node scripts/check-game.mjs <id> --quick     # rules + robot plays once on a tablet, a few seconds
node scripts/check-game.mjs <id>             # everything: 5 screen shapes, clumsy child, mashing, turning, leaving, playing again
node scripts/check-game.mjs <id> --view phone --seed 7
node scripts/check-game.mjs <id> --thumb      # a thumb rests on the edge of the glass while scenes run: nothing may wait for it to lift
node scripts/check-game.mjs <id> --wild 16    # only random and impatient play, with 16 seeds (add --seed 100 for others)
                                              # the impatient child (odd seeds) also pushes, grabs and holds on while scenes run, up to the finale
```

The random runs are the strictest part: a child grabs anything, repeats the last gesture while the game is still busy, turns the tablet and comes back for a second session. Wherever that leads, `nextMove()` must still find the way to the end.

It prints what was said, waits without anything to do, tiny targets, errors, and writes pictures to `.shots/<id>/` with one contact sheet per screen shape.
**Look at them** (Read the png): the robot can't tell whether a goat looks like a goat.

For anything else write a script *outside the repository* and use the harness (see the top of `scripts/lib/harness.mjs`):

```js
import { open, shutdown } from '/home/user/tipitooo2/scripts/lib/harness.mjs'
const t = await open('my-game', { view: 'phone', seed: 2 })   // game clock stands still between calls
await t.advance(1200); await t.do(await t.move()); await t.drag([{ x: 200, y: 300 }, { x: 640, y: 420 }])
await t.shot('mid-drag'); console.log((await t.state()).said, t.errors); await shutdown(); process.exit(0)
```
