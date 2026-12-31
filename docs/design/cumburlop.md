# Cumburlop! [Kersplash!]

`cumburlop` · first coding: plan the steps, watch them run · three dives and a show, about 4 minutes

## 1. Pitch

The child hangs pictures of poses on a preposterous diving tower and pokes Şimşek Nine off the board; gravity reads the plan top to bottom through holes in paper sheets: fıt, fıt, CUMBURLOP! A wrong pose never stops her: she bursts through, leaves a Nine-shaped hole and bows in a torn-paper tutu.

**Core verb:** hang the plan, then poke.

## 2. First 10 seconds

- **0 s** Nine rocks on her toes. One sheet with a star hole, a bare hook swaying beside it, faces in the pool. Two pictures wait: star, ball. Input is live.
- **1 s** "Resmi as, sonra Nine'yi dürt!" A ghost hand carries the star to the hook.
- **3 s** *Çıt*, it hangs. Nine strikes a star, *tınn*.
- **5 s** Poke! *Fiiiyuuu…* Crowd: "Aaaa…" *Fıt!* Silence. **CUMBURLOP!**

Any plan can be poked, even an empty one: a falling pencil jams in the star hole, looks at us, CIRRRT.

## 3. Core loop and rounds

**The rule.** Her state is `pose` + `upside-down?`, starting pencil, upright. At each sheet she reads its hook: a pose changes the pose, Takla [somersault] turns her over, a bare hook changes nothing.

**The tower shows the plan.** Each row pictures her state there, beside its hole; comparing them is the child's job. Behind bare hooks a **streamer** unrolls, printed with the pose she is holding. Below a Takla everything **hangs upside down** until the next one. Takla's own picture: two figures joined by a curved arrow, pale before, solid after.

**A session** is three dives, then the show. One saved number, `step`, picks each puzzle:

| Step | Sheets | New thought | Holes (↓ = upside down) | Rack |
|---|---|---|---|---|
| 1 | 1 | hang, poke | star | star, ball |
| 2 | 2 | top to bottom | two different | + pencil |
| 3 | 3 | longer plan | three different, one teapot | + teapot |
| 4 | 2 | Takla | teapot, teapot↓; the first already hangs | teapot, pencil, Takla |
| 5 | 3 | bare hook = carry on | A B B | exact |
| 6 | 3 | she *stays* upside down | A, A↓, B↓; A is star or teapot | star, teapot, pencil, Takla |
| 7 | 3 | *which* hook stays bare? | one bare, above a picture: A A B; pencil A B | exact |
| 8 | 4 | longer | 1–2 bare, one above a picture | exact |
| 9 | 4 | everything | as 8, plus 1–2 Taklas; no ball | exact |

*Exact:* single pictures, just those needed. Other racks are bottomless; their first hole is never an upright pencil.

**Generator (5, 7–9):** draw random hooks in which every picture changes her state; `simulate()` turns them into holes. Each puzzle has one solution; from step 7, filling from the top always fails. Step 8 has 126 puzzles, step 9 has 79. **At step 9 the last dive arrives already hung, two hooks swapped:** find the muddle.

**Moving on.** Session 1 starts at step 1. Passing with `help` below 2 (section 8) adds a step at once; two helped passes running take one off, never below 2. From session 2, dive 1 is a warm-up at `step − 1` that changes nothing.

**Divers:** Nine, Nine, Halit; later Nine first, then shuffled. Holes and pictures have the diver's shape.

**Complete:** every sheet passed cleanly. Changeover 1.5 s.

### The run

Gaps between sheets spring from 200 to 340 in 0.4 s; the camera closes in. A sheet takes 1.1 / 1.0 / 0.9 / 0.8 s in dives of one / two / three / four. Her row flashes, *tık*, she poses in front of the paper, then:

- **Fits:** fills the hole for 0.3 s, *fıt*, one note higher each time, and slips out below.
- **Doesn't fit:** jams, both shapes in view, slides 155 sideways, CIRRRT, leaves her shape beside the hole and falls on (0.6 s extra).

**A miss** ends in one *şıp*, on a bather's nose. She climbs out in her tutu, one layer per burst, bows (1.5 s, repeats 0.7) and takes the lift up, *ding*. The plan still hangs, changeable at once. The next poke patches the paper and rushes the sheets above the first tear at 0.5 s each.

### The show: as often as you like

Three blank sheets, all five pictures, bare hooks. Nothing can miss: every pose punches out clean, and each cut-out flies up as a paper doll, joining hands on the **garland**. The splash slaps straight back down, fresh sheets roll in, *fırrr*, the next diver (Nine, Halit, Topaç) is up: 5 s from poke to poke. The pictures stay, to repeat or change. No limit.

Three dives fill the garland. Then the bathers line up behind a **rope** on the deck, dripping and quite still. Only pulling it ends the show.

## 4. Touch → response

| Touch | Response |
|---|---|
| Drag a picture to a row | Snaps from 40 left of the tower to 40 past the pole; nearest row. *Çıt*; the diver acts it out, 1 s |
| Drop on a full hook | They swap; from the rack, the old one goes home |
| Early release, or off the tower | Glides to the rack, *vın* |
| Tap a rack picture | The diver tries it, with its sound. If only one hook is bare (or exists) it flies there; otherwise it stands up, bare hooks sway, and the next row tapped gets it |
| Tap a row or sheet, nothing standing up | The diver acts out that row |
| Drop a picture on the diver | She strikes it; it glides home |
| Poke or drag the diver | Off she goes; ignored for 0.4 s after the *ding* |
| Last step learned too well: second teapot in step 4, filling from the top in step 7 | The comedy hole, at that very row |
| Bathers / scenery | Squeak and duck / creak, puff, twirl |
| During the run / bow | "Aaaa" swells, she winks / skips to the lift |
| Tap the rope, or let go within 90 | *Dınn*, it springs back |
| Drag the rope 90 or more | Unhooks, *şak*: finale |
| Mashing | Every tap answers, one sound per 0.1 s, nothing queues |

## 5. Layout

One **world column**, scaled as a group. World units, fall line x 0, board y 0: tower x −390…−240, hooks −315, pole +250; diver 160 tall; sheets 480 × 180, centred at y 100, 300, 500, 700; pool surface at 200 × sheets, basin 200 deep.

| | Landscape 1000 × 700 | Portrait 700 × 1000 |
|---|---|---|
| Fall line x | 400 | 415 |
| Scale, 1 / 2 / 3 / 4 sheets | 1 / .91 / .71 / .585 | 1 / 1 / .83 / .68 |
| Board y | 370 / 218 / 182 / 156 | 520 / 320 / 244 / 218 |
| Show: scale, board y | .66, 190 | .68, 330 |
| Rope and bathers | x 10–235, y 590–700 | x 10–250, y 745–855 |
| Rack | 2 × 3 cells of 125 × 180, x 735–985, y 150–690 | 5 cells of 130 × 130, x 25–675, y 860–990 |

- **Touch zones:** pictures 120 in the rack, 113–130 on hooks; rows at least 116 high; diver 120 × 120; bathers one zone 110 high. Corners stay clear.
- **Run camera:** scale 1.15 (portrait 1.1), diver at 45% of stage height, rack slid away; still in the show.
- **Garland:** small, pale and untouchable across the sky; full size in the finale.

## 6. Art

**Palette:** aqua `#3CC9CF`, deep water `#0E7F99`, sky `#CFF3F2`, coral `#FF6F5E`, cream `#FFF6E6`, sun `#FFD23F`, navy `#23395B`, magenta `#D9437F`.

**One jointed rig** (circle head, round torso, capsule limbs, big flat feet) draws divers, bathers, pictures, streamers, dolls and holes. Poses are joint angles within 150 × 160, plainly top- or bottom-heavy:

- **star:** short arms in a narrow V, long legs flung wide
- **ball:** knees hugged
- **pencil:** hands in a point overhead, feet turned out, 90 wide
- **teapot:** one hand on hip, the other arm a spout
- **sitting:** for puddles

| Diver | Head r | Torso | Limb width | Arm / leg | Look |
|---|---|---|---|---|---|
| Şimşek Nine | 24 | 46 × 56 | 18 | 42 / 60 | Navy suit, scalloped yellow flowery cap, huge goggles |
| Leylek Halit | 18 | 30 × 38 | 12 | 50 / 86 | Orange trunks up to his armpits, pointed cap |
| Topaç Teyze | 22 | circle, r 48 | 20 | 36 / 34 | Magenta suit, cream spiral, bobble cap; spins as she falls |

- **Holes:** the same drawing, cap included, strokes 8 wider, one SVG mask per sheet. On the dark card behind, **pale goggles and a grin** show where the face goes: upside down reads at once.
- **Pictures:** round boards, one colour per pose, streamers to match.
- **Setting:** striped coral-and-cream tower, cut-open basin, parasols.
- **Bathers** (rig at 80%): Gazeteli Amca with newspaper, small Defne with ice lolly, a lady in a straw hat.
- **Splash:** three wavy paper columns, 40 drops, 0.3 s stage shake.

## 7. Sound and spoken lines

**Music:** sunny plucks and shaker; the poke stops it, leaving one falling slide whistle.

**Effects:** each picture has its sound, hung and performed: star *tınn*, ball *boing*, pencil *fiyt*, teapot *fısss*, Takla *vırrr*; a bare hook repeats the last. Every plan is a tune. The splash says its own name: deep thud (*cum*), rolling gurgle (*bur*), fat pop (*lop*).

**Tipi** (step in brackets)
- "Resmi as, sonra Nine'yi dürt!" [1: Hang the picture, then poke Nine!]
- "İki delik var, iki resim as!" [2: Two holes, hang two pictures!]
- "Bu sefer üç tane! Yukarıdan başla!" [3: Three this time! Start at the top!]
- "Bu delik tepetaklak! Takla resmini as!" [4: Topsy-turvy hole! Hang the somersault!]
- "Resim az, delik çok! Ne yapsak?" [5, 8, 9: Few pictures, many holes! Now what?]
- "Resim yoksa hep öyle kalır!" [5, once both hang: No picture? She stays like that!]
- "Bir takla attı, tepetaklak kaldı!" [6, once Takla hangs: One somersault, and topsy-turvy she stayed!]
- "Bir yer boş kalacak. Neresi acaba?" [7: One spot stays empty. Which, I wonder?]
- "Halit astı bunları, biraz karıştırmış!" [9, already hung: Halit hung these, a bit muddled!]
- "Bak, burası yırtıldı! Düzelt, yine dürt!" [First miss: Look, it tore here! Fix it, poke again!]
- "Ne astıysan onu yaptı!" [She did just what you hung!]
- "Koca damla asılı kaldı! Dürt, düşsün!" [The big drop's stuck! Poke it down!]
- "Kâğıtlar bomboş! Ne istersen onu as!" [Blank papers! Hang what you like!]
- "Oynamaya doyunca ipi çek, herkes atlasın!" [Played your fill? Pull the rope, everyone jumps!]
- "Herkes sırada! Hadi, hepsini dürt!" [Everyone's queuing! Poke them all!]

**Şimşek Nine** (granny, brisk, fearless)
- "Tepetaklak dünya daha güzel!" [The world's nicer upside down!]
- "Bale eteğim nasıl olmuş?" [How's my ballet skirt?]
- "Kim bu dondurmayı kafama koydu?" [Who put this lolly on my head?]
- "Buna cumburlop derler işte!" [Now *that's* a cumburlop!]

**Leylek Halit** (man, slow, courtly)
- "Dizlerimi nereye koysam ki?" [Ball: Where do my knees go?]
- "Ayaklarım geldi, ben hâlâ yoldayım!" [My feet are here, I'm still coming!]

**Topaç Teyze** (woman, breathless, jolly)
- "Top mu? O benim işim!" [A ball? My speciality!]

**Gazeteli Amca** (man, grumbling)
- "Gazetem çorba oldu yahu!" [My paper's turned to soup!]
- "Yağmadı işte, kapatın!" [See, no rain! Close them!]
- "Zaten sırılsıklamız! Biz de atlayalım!" [We're sopping anyway! Let's jump too!]
- "Gazetemi kim aldı? Bari haberleri söyle!" [Who took my paper? At least tell us the news!]

**Defne** (small child)
- "Şey… o dondurma benimdi." [Um… that lolly was mine.]

**Tile:** "Cumburlop! Kim atlıyor, kim ıslanıyor?" [Who's jumping, who's getting wet?]

Nobody speaks between poke and splash. One line per splash; the session's first adds Defne's, during the changeover.

## 8. Hints

One counter, `help`, rises with each miss (up to 2) and resets every dive. It decides what the ghost hand shows after 6.5 s idle, or when Tipi is tapped (and repeats the line):

| `help` | On stage | Ghost hand |
|---|---|---|
| 0 | Steps 1–4: topmost bare hook sways. 5–9: diver bounces | Steps 1–2: carries the picture, then pokes. **From 3: only pokes the diver:** "try it", never the answer |
| 1 | First torn sheet flutters: *where*, not *what* | Pats that row, then the diver |
| 2 | The needed picture leans out; tapped, it flies to its hook | Carries it there |

- **Needed picture:** the first hook, from the top, that differs from the solution wants its picture. If it should be bare, its picture belongs on the next hook lacking it.
- Count misses in the game, not with `g.miss()`: its automatic hand would give the answer away.
- **Show:** the hand hangs a picture (first a Takla, so everyone meets the flip), then pokes. Once the garland is full it mimes pulling the rope.

## 9. Payoffs

**A clean dive**
1. Not a ripple. Silence, 0.5 s.
2. CUMBURLOP! The whole pool leaves by the top of the stage.
3. The diver sits blinking in a puddle in the empty basin. *Löp*: Defne's lolly lands on her cap.
4. The water hangs overhead as one giant trembling drop (240 wide, touch radius 130), pokeable 0.8 s after the splash. The bathers slowly look up. **The child pokes it:** FOŞŞŞ, pool full, bathers drenched. (By itself after 3.5 s.)

**The bathers get wise,** one gag per dive; shuffled from session 3:

1. Suspect nothing. The newspaper melts.
2. Umbrellas! Two dry and smug; the third has a hole in the shape of the last pose.
3. Umbrellas again. "Yağmadı işte, kapatın!" They close, *then* it falls. (Poked early, half falls; the rest waits until they close.)

**The finale,** once the rope is pulled
1. Three bathers and three divers ride the lift, one on the board at a time.
2. **Every touch anywhere pokes off the next** (or one every 2.5 s). Each falls 1.2 s doing *the child's plan* at their own pitch, up to three at once, in columns at −150, 0, +150: a musical round that turns the sheets to lace.
3. Silence. The biggest CUMBURLOP of all. All six sit in the empty pool, wearing each other's hats, newspaper and lolly, under the garland. *Şıp.* They laugh.
4. Tapping the garland plays it as a tune, again and again. Poking the drop (or 8 s without a touch) brings water, confetti and the shared celebration.

**Sticker:** Nine's head in flowery cap and goggles, an ice lolly stuck on top.

## 10. Replay and secrets

- **Garland:** the last nine cut-outs, kept between visits; older ones drop off, *şıp*. The rope counts this visit's dives.
- **Three bursts in one dive:** the bow becomes a pirouette.
- **Show, no pictures at all:** the diver reads Amca's newspaper, a page per sheet.

**Saved:** `step`, helped passes running, sessions finished, garland (diver + state).

## 11. Tile icon

Şimşek Nine as a star, bursting straight at us through torn coral paper, enormous grin; aqua behind.

## 12. Edge cases and scope cuts

- **Screen turned:** rebuild from dive, holes, hooks and run position; a held picture goes home.
- **Rope pulled mid-fall:** the diver finishes first. **Bare hooks at the finale:** six pencils, still funny.

**Build in this order; stop when time runs out:** (1) Nine: tower, run, miss, splash, drop; (2) show, garland, rope, finale; (3) steps 4–9; (4) Halit; (5) umbrellas; (6) Topaç; (7) swapped hats, secrets.

**Leave out:** scores, steering in the air, loops, spare pictures in exact racks, collision physics (tween it), more bathers, jokes about size.

**Never cut:** the silence, the Nine-shaped hole, the tutu, the lolly, the rope that waits.
