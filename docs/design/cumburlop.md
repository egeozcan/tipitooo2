# Cumburlop! [Kersplash!]

`cumburlop` · first coding: plan the steps, watch them run · 3–5 minutes

## 1. Pitch

The child hangs pictures of poses on a preposterous diving tower, then pokes Şimşek Nine [Granny Lightning] off. Gravity reads the plan top to bottom through holes in paper sheets: fıt, fıt, CUMBURLOP! A wrong pose never stops her: she bursts through, leaves a Nine-shaped hole and bows in a torn-paper tutu.

**Verb:** hang, then poke.

## 2. First 10 seconds

- **0 s** A star hole in a sheet, a bare hook swaying beside it. Two pictures wait: star, ball. Input is live.
- **1 s** "Resmi as, sonra dürt Nine'yi!" A ghost hand carries the star over.
- **3 s** *Çıt!* Nine strikes a star, *tınn*.
- **5 s** Poke! *Fiiiyuuu…* "Aaaa…" *Fıt!* Silence. **CUMBURLOP!**

Even an empty plan can be poked: a pencil jams in the star hole, CIRRRT!

## 3. Core loop and rounds

**The rule.** The diver starts as an upright pencil. At each sheet she reads its hook: a pose picture changes her pose, Takla [somersault] turns her over, a bare hook changes nothing. Every hung picture shows her exactly as she will be in that row: **upside down** from a Takla until the next one. Nine, Halit and Topaç take turns, one puzzle each.

**A session** is three puzzles, then the show. Saved `step` picks each puzzle:

|Step|Sheets|New thought|Holes (↓ upside down)|Rack|
|---|---|---|---|---|
|1|1|hang, poke|star|star, ball|
|2|2|top to bottom|two different|+ pencil|
|3|3|longer plan|three different|+ teapot|
|4|2|Takla|teapot (already hung), teapot↓|teapot, pencil, Takla|
|5|3|bare hook: carry on|A B B|exact|
|6|3|she *stays* upside down|A, A↓, B↓|star, teapot, pencil, Takla|
|7|3|*which* hook stays bare?|A A B, or pencil A B|exact|
|8|4|everything|1–2 bare hooks, one above a picture; 1–2 Taklas|exact|
|9|4|find the muddle|as 8, already hung, two hooks wrongly swapped|–|
|10|4|**look ahead**|one sheet blank|exact|

*Exact:* only the pictures needed; other racks are bottomless. No pencil hole first in 1–6; no ball in 6, 8–10.

**Step 10.** Anything punches cleanly through the blank, but the hole below differs from her state above in pose *and* way up: two pictures, and a hook holds one. The change must start at the blank! At most one bare hook, above a picture.

**Generator (7–10):** random hooks, each picture changing her state, run through `simulate()`: 79 puzzles at step 8, 78 at 10. Whatever fits is right.

**Moving on.** A clean dive adds a step, unless `help` (section 8) reached 2. At 10, puzzles come from 8–10.

**The child's own puzzle.** After any earlier show, puzzle 1 is the three holes last punched there, pictures back in the rack; `step` stays. "Again" is this puzzle, then the show.

**The run.** Gaps between sheets spring from 200 to 340. Each sheet takes 1 s (0.8 s when there are four). Her row flashes, she poses. **Fits:** *fıt*, one note higher each time. **Doesn't:** jams 0.6 s, both shapes in view, looks at us, slides 155 sideways, CIRRRT, leaves her own hole beside it and falls on.

A miss ends in one *şıp*. She bows in her tutu, one layer per burst (1.5 s), and rides the lift up, *çın*. The plan still hangs, changeable at once; poking patches the paper.

**The show: as often as you like.** Three blank sheets, all five pictures, bare hooks. Every pose punches out a paper doll for the **garland** overhead. Splash and drop follow, under 6 s from poke to poke. The plan stays, to repeat or change.

Each dive sends one drenched bather to queue at the lift. After the third comes the **everybody-dive** (section 9); then the show goes on, unlimited.

**The way out** is a parasol, standing still and apart, its ring stuck until the first everybody-dive. Slide it down: the canopy folds, evening falls. Let go before 140 and it springs open, *pof*, daylight. At 140 the pool closes.

## 4. Touch → response

|Touch|Response|
|---|---|
|Drag a picture anywhere between tower and pole (±40)|Snaps to the nearest row, *çıt*; a full hook swaps. The diver acts it out|
|Drop it elsewhere|Glides to the rack, *vın*|
|Tap a rack picture|Flies to the only (bare) hook; otherwise stands up, hooks sway, the next row tapped gets it|
|Tap a row, sheet or tear|The diver acts out that row; its hook wobbles|
|Poke or drag the diver|Off she goes; ignored for 0.4 s after the *çın*|
|Last trick repeated: teapot in 4, second Takla in 6, filling from the top in 7, blank ignored in 10|Comedy hole at that very row|
|Bathers; scenery; ring|Duck, squeaking; creak; canopy shivers|
|During run; bow|She winks; skips to the lift|
|Mashing|One sound per 0.1 s, no queue|

## 5. Layout

One **world column**, scaled as a group. Fall line x 0, board y 0: tower x −390…−240, hooks −315, pole +250; diver 160 tall; sheets 480×180, centred at y 100, 300, 500, 700; water at 200 per sheet, basin 200 deep.

||Landscape 1000×700|Portrait 700×1000|
|---|---|---|
|Fall line x|400|415|
|Scale, 1–4 sheets|1, .91, .71, .585|1, 1, .83, .68|
|Board y|370, 218, 182, 156|520, 320, 244, 218|
|Show: fall line, scale, board|450, .66, 190|380, .68, 330|
|Parasol ring, 110×110|(65,330) to y 470|(640,400) to y 540|
|Bathers on deck|x 10–235, y 590–700|x 10–250, y 745–855|
|Rack|2×3 cells, 125×180, from (735,150)|5 cells, 130×130, from (25,860)|

**Touch zones:** pictures 120 in the rack, 113–130 on hooks; rows 116 high; diver 120×120. The ring lies 65 clear of all pictures and hooks; only a pull starting on it counts. Top corners stay clear.

**Run camera:** scale 1.15 (portrait 1.1), diver at 45% height, rack slid away (not in the show).

## 6. Art

**Palette:** aqua `#3CC9CF`, deep `#0E7F99`, sky `#CFF3F2`, coral `#FF6F5E`, cream `#FFF6E6`, sun `#FFD23F`, navy `#23395B`, magenta `#D9437F`.

**One jointed rig** (circle head, round torso, capsule limbs, big flat feet) draws everybody, pictures, dolls, holes. Poses fit 150×160: **star**, arms in a narrow V, legs flung wide; **ball**, knees hugged; **pencil**, hands pointed overhead, feet out; **teapot**, hand on hip, other arm a spout.

|Diver|Head r|Torso|Limb width|Arm, leg|Look|
|---|---|---|---|---|---|
|Şimşek Nine|24|46×56|18|42, 60|Navy suit, flowery yellow cap, goggles|
|Leylek Halit|18|30×38|12|50, 86|Orange trunks up to his armpits, pointed cap|
|Topaç Teyze|22|96×96|20|36, 34|Magenta suit and cap, cream spiral; spins falling|

**Pictures:** round boards, one figure, one colour per pose. **Takla** has an arrow round its rim; in the rack its figure slowly somersaults.

**Holes:** the diver's own shape, 8 wider. On the dark card behind, **pale goggles and a grin** show the face.

**Bathers** (80%): Gazeteli Amca with newspaper, small Defne with lolly, a lady in a straw hat.

## 7. Sound and spoken lines

**Music:** sunny plucks; the poke leaves only a falling slide whistle.

**Effects:** star *tınn*, ball *zıp*, pencil *fiyt*, teapot *fısss*, Takla *fırrr*, hung and performed; a bare hook repeats the last. Every plan is a tune. The splash says its own name: thud (*cum*), gurgle (*bur*), fat pop (*lop*).

|Who, when|Line|Meaning|
|---|---|---|
|**Tipi**, step 1|"Resmi as, sonra dürt Nine'yi!"|[Hang the picture, then poke Nine!]|
|2, 3|"Her deliğe bir resim, hadi bakalım!"|[A picture for every hole, off you go!]|
|4, 6|"Bu delik tepetaklak! As bakalım bir takla!"|[Topsy-turvy hole! Go on, hang a somersault!]|
|5, 8|"Resim az, delik çok! Ne yapsak?"|[Few pictures, many holes! Now what?]|
|5, both hung, pose held|"Bak, resim yoksa öylece kalıyor!"|[Look, no picture, and she stays like that!]|
|7|"Bir kanca boş kalacak ama hangisi?"|[One hook stays empty, but which?]|
|9|"Bunları Halit asmış, azıcık karıştırmış!"|[Halit hung these, and muddled them a teeny bit!]|
|10|"Bu kâğıt bomboş! Ne işe yarar acaba?"|[This sheet's all blank! What's it good for?]|
|own puzzle|"Bu delikleri sen açmıştın, hatırladın mı?"|[You made these holes, remember?]|
|first miss|"Aaa, sığmadı! Değiştir resmi, bir daha dürt!"|[Oh, didn't fit! Change the picture, poke again!]|
|first drop|"Koca damla havada kaldı! Dürt de düşsün!"|[The big drop's stuck in mid-air! Poke it down!]|
|show|"Kâğıtlar bomboş! Canın ne isterse onu as!"|[Blank papers! Hang whatever you fancy!]|
|**Şimşek Nine** (granny, brisk): lolly|"Kim koydu bu dondurmayı kafama?"|[Who put this lolly on my head?]|
|bow|"Nasıl, bale eteğim yakışmış mı?"|[Well, does my ballet skirt suit me?]|
|**Leylek Halit** (man, slow)|"Ayaklarım geldi, ben hâlâ yoldayım!"|[My feet are here, I'm still coming!]|
|**Topaç Teyze** (woman, jolly)|"Ben dönmüyorum ki, siz dönüyorsunuz!"|[I'm not spinning, you are!]|
|**Gazeteli Amca** (man, grumbling): drenched|"Gazetem çorbaya döndü yahu!"|[My paper's turned to soup!]|
|gag 3|"Yağmur mağmur yok, kapatın şunları!"|[Rain, schmain! Close those things!]|
|queue full|"Zaten sırılsıklam olduk, biz de atlayalım bari!"|[We're sopping anyway, we might as well jump too!]|
|after the first everybody-dive|"Şemsiyeyi kapatırsan havuz da kapanır!"|[Close the parasol and the pool closes too!]|
|tea|"Havuz çay olmuş! Hani bunun şekeri?"|[The pool's turned to tea! So where's the sugar?]|
|**Defne** (child)|"Şey… o dondurma benimdi."|[Um… that lolly was mine.]|
|**Tile**|"Cumburlop! Kim atlıyor, kim ıslanıyor?"|[Who's jumping, who's getting wet?]|

Nobody speaks between poke and splash; then one line, plus Defne's.

## 8. Hints

`help` counts misses per puzzle, up to 2. Its signal shows at once, the ghost hand after 6.5 s idle or when Tipi is tapped:

|`help`|Signal|Ghost hand|
|---|---|---|
|0|Steps 1–4: top bare hook sways. Later: diver bounces|Steps 1–2: carries the picture, then pokes. **From 3: only pokes**|
|1|First torn sheet, its hook and picture wobble together|Pats that hook, then the diver|
|2|The needed picture leans out; tapped, it flies to its hook|Carries it there|

**Needed picture:** take the fitting plan closest to what hangs; the topmost hook lacking its picture wants it. Avoid `g.miss()`: its hand gives the answer away.

**Show:** the hand hangs a different picture (first a Takla), then pokes. It pulls the freed parasol only on every third hint without a touch between, or after four everybody-dives (test robot).

## 9. Payoffs

**A clean dive**
1. Silence, 0.5 s.
2. CUMBURLOP! The whole pool leaves in three wavy paper columns.
3. She sits blinking in a puddle. *Löp*: Defne's lolly lands on her cap.
4. The water hangs overhead as one giant trembling drop (240 wide, centred at y 250; in the show 150 below the board), pokeable at once. Bathers, washed onto the deck, slowly look up. **The child pokes it:** FOŞŞŞ, everyone drenched. By itself after 3.5 s, in the show 1.2 s.

**The bathers get wise,** one gag per puzzle, later shuffled: (1) The newspaper melts. (2) Umbrellas! One has a hole shaped like the last pose. (3) "Yağmur mağmur yok, kapatın şunları!" They close, *then* it falls. In the show they give up, arms out.

**The everybody-dive.** The three bathers and three divers ride the lift. **Every touch anywhere pokes off the next** (or one every 2.5 s). Each falls 1.2 s doing *the child's plan* at their own pitch, three abreast at x −150, 0, +150: a musical round. Silence. The biggest CUMBURLOP of all. They sit in the empty pool in each other's hats. *Şıp.* They laugh.

The garland drops down, full size; tapped, it plays as a tune. Poking the drop (or 8 s untouched) refills the pool; next diver.

**Closing time.** Amca, dry at last, opens his paper; water slides off the canopy: CUMBURLOP! Shared celebration.

**Sticker:** Nine's head in cap and goggles, a lolly on top.

## 10. Replay and secrets

**Garland:** the last nine cut-outs, kept between visits.

**Three alike in the show.** Teapots: the pool turns to tea, bathers hold out glasses. Balls: she bounces back up. No pictures: she reads Amca's newspaper on the way.

**Saved:** `step`, garland, last show plan.

## 11. Tile icon

Şimşek Nine as a star, bursting through coral paper.

## 12. Edge cases and scope cuts

**Screen turned:** rebuild from state; a held picture goes home. **Parasol pulled mid-fall:** the diver finishes first.

**Build last:** Halit, umbrellas, Topaç, secrets. **Leave out:** scores, steering mid-air, size jokes.
