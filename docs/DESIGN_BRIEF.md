# Tipitooo – design brief

Tipitooo is a web app holding 20 minigames for children **aged 4 and up**. It opens on
an illustrated game selector; each tile launches one game. This brief is what every game
designer works from and what every reviewer judges against.

## Who is playing

Picture a real 4½-year-old on a parent's tablet, an older sibling of 6–7 leaning in, and a
parent half-listening from the next room.

- **Cannot read.** Nothing needed to play may depend on text. Instructions are shown (a ghost
  hand, a wobbling object) and spoken aloud. One spoken line is at most ~10 words.
- **Imprecise hands.** Whole-hand rests, fat taps, double taps, drags that let go early. Targets
  are huge, snapping is generous, a dropped drag costs nothing. No double-tap, long-press,
  pinch, right-click, hover, or two-finger gesture is ever required.
- **Short working memory** (about 2–4 items) and an attention span of 2–4 minutes per game.
- **No tolerance for failure screens.** No lives, no game over, no countdown clocks, no score
  loss, no harsh buzzers. A wrong try is funny or informative and the child simply goes on.
- **Loves:** cause and effect, silly surprises, big sounds, being the helper, being asked to choose,
  making something that is *theirs*, repeating a favourite thing 20 times.
- The 6–7 year-old must still find something: a gentle ramp, a secret, an open-ended layer.

## What makes a Tipitooo game good

1. **One clear verb.** The child is doing the core action within 5 seconds of the game opening,
   with no menu, story or tutorial to sit through first.
2. **Every touch answers.** Anything that looks touchable reacts with sound and motion, including
   things that are not the answer.
3. **Mistakes are part of the fun.** What happens on a wrong try is designed, not an afterthought.
4. **A ramp the child does not notice.** About 3–5 short rounds per session, each adding one small
   idea. The first round is almost impossible to get wrong.
5. **A payoff worth showing a parent.** The end of a round and the end of a session each have a
   specific, funny or beautiful moment that comes out of *this* game (never just "stars").
6. **Different next time.** Content is randomised or child-authored so the tenth play is still fresh.
7. **Learning is inside the verb**, not a quiz wrapped around it.
8. **A toy at its core.** The basic action would be fun with no goal at all: it squishes, sings, wobbles, splashes.
9. **A dinner-table surprise.** One moment the child will retell to somebody who was not there.

## The world

- Look: **cut-paper collage**. Big simple shapes in flat gouache colours, layered with soft offset
  shadows, no black outlines, rounded corners, friendly faces with dot eyes and pink cheeks.
- **Tipi** the toucan ("Tukan Tipi") is the host. Tipi sits in the top-right corner of
  every game, speaks the instructions, and repeats them (with a visible hint) when tapped. Tipi is
  a helper, not the star: each game has its own cast and setting.
- Every game should have its own place, cast, palette and sound world, so that a child can
  say "the one with the …".

## Language: Turkish only

The app exists **only in Turkish**. The child is a native speaker of Turkish.

- Titles, spoken lines, character names, noises and jokes are *conceived* in Turkish, never translated.
  A pun, rhyme or sound joke must work in Turkish or it does not exist. Read every line aloud: would a warm, slightly
  cheeky aunt say this to a four-year-old? Use "sen", short spoken sentences, everyday words
  ("Hadi, çek bakalım!", "Aaa, düştü!", "Bir tane daha!"), not textbook or dubbed-cartoon Turkish.
- At most about 7 words per line (Turkish words are long). Correct spelling, including ı/i, ğ, ş, ç, ö, ü and suffix harmony.
- Use Turkish onomatopoeia: hop, cup, löp, zıp, pat, küt, güm, vın, foş, şıp, çat, gıdı gıdı, hart, fıs, tık tık.
- Praise what the child did ("Üçünü de buldun!"), never the child ("Aferin sana, çok akıllısın"). Never say "yanlış" or "olmadı".
- Counting uses "bir, iki, üç…". Letters are the 29 of the Turkish alphabet (no Q, W, X) with Turkish letter
  sounds; the device voice cannot say a bare consonant well, so let a word, a noise or a character carry the sound.
- Everyday life may feel like home in Turkey (simit, karpuz, vapur, bakkal, anneanne, pazar, dolmuş) where it comes
  naturally. No clichés and no religion.
- Design documents are written in English; every child-facing Turkish line is quoted verbatim with a short English gloss.

## Not the first Tipitooo

There is an older sibling app with 24 games. `docs/TAKEN_IDEAS.md` lists them. **None of their core actions, jokes,
heroes or situations may be repeated here.**

## What the platform can do

Web app, running full screen in a mobile/tablet/desktop browser, by touch or mouse.
Works offline. Desktop, tablet and phone, **both landscape and portrait**.

Available to every game:
- 2D vector art (SVG) and canvas drawing, tweens, springs, particles, simple custom 2D physics.
- Synthesised sound effects and pitched instruments (bells, plucks, marimba, bass, drums, whistles, pops,
  squelches, animal-ish chirps) and gentle generated background music. No recorded audio files.
- Spoken Turkish lines (from a fixed list of whole sentences per game; no sentence is glued together from parts), with a
  caption. The voice may be missing on some devices, so the picture must always carry the meaning by itself.
- Drag, tap, trace/scrub with one pointer. (Extra fingers are ignored.)
- Saving small things on the device (a creation, which things were discovered).
- An idle hint: when the child has done nothing for some seconds, or taps Tipi, the game shows
  what to do next.
- A shared celebration at the end of a session, which awards that game's **sticker** and offers
  "again" and "home".

Not available: camera, microphone, tilt/shake, network, multiplayer, recorded voices, photos,
3D models, ads, purchases, accounts.

Layout budget: imagine a stage about 1000 × 700 units in landscape and 700 × 1000 in portrait.
Anything the child must touch is at least ~110 × 110 units, so **no more than about 8–10 touchable
things at a time**. The top-left 130 × 130 corner belongs to the home button and the top-right
130 × 130 corner to Tipi.

One skilled developer builds each game in a day or so, drawing all art in code. Plans must be buildable at a high
finish within that: a small idea executed with charm beats a big idea executed thinly.

## Traps that plans keep falling into

- **The exit glows.** To this age, whatever glows, pulses or wiggles means "touch me". If open play ends with a shining button, a friendly character or "one more push",
  most children end it by accident within seconds. Give the exit its own calm place, make it a different gesture from the play, and never let looking away for five seconds end the fun.
- **Free play is rationed.** This age wants the favourite thing twenty times. Don't cap the toy at three goes; let the child decide when it is over.
- **Growth stops at session three.** A six-year-old on the tenth visit needs something that still asks for a thought: combinations drawn from a larger space, a chance to plan ahead or to beat
  the obvious way, a rule that turns around. New pictures on the same puzzle don't count, and neither do four collectables that are full after a week.
- **The puzzle solves itself.** Check that a child who sweeps, mashes or repeats round 1's trick does not pass round 4 by accident, and that the help comes after a try, not during it.
- **The best trick is hidden.** If the core joke or the open-ended part depends on a gesture nobody is shown, most children never meet it. The first or second round must make it happen.
- **A row is missing.** For each round, ask what a child does who has just learned the previous round too well, and what happens when they touch the biggest thing on the screen first. Say it in the touch table.
- **Two things at once.** Add up the seconds of speech, applause and leaving. If they are longer than the moment they belong to, cut. No passive stretch over about four seconds.
- **It only works with sound.** Right and wrong, whose turn it is and what is wanted must all be visible in posture, props or light, too.
- **Too many props.** One developer builds this at a high finish. Fewer things with better reactions beat a long list.
