# Terlik Terlik Simit [Slipper, Slipper, Simit]

`terlik-terlik-simit` · patterns and sequences · 3–4 minutes · tile colour `#CFC8E0`

## 1. Pitch

Plug a slipper, a simit or a fish into an enormous steamroller, push it over wet cement, and it prints them again and again: PAT, PAT, LÖP. When the new road carries on the old one, paint floods down it. Then the pompous mayor leans too close, and his face is printed all down the street.

**Core verb: plug and push.** The child builds the unit; the machine repeats it.

## 2. First 10 seconds

- **0 s** Input is live. A huge orange roller, three slippers on its drum. Left: slipper prints brimming with pink paint behind a board. Right: the same, grey. Between: wet cement, a sleeping cat.
- **0.5 s** *Tuf tuf tuf.* A ghost hand pushes. "Silindiri it bakalım!"
- **2–6 s** The child pushes. PAT! A slipper slaps the cement and peels off. Tiny Dudu Hanım bounces, face unmoved. A folding arm lifts the cat aside.
- **7 s** The board shoots up; paint runs, plinking upwards. "Terlik, terlik, terlik!"

## 3. Core loop and rounds

**Road:** three old cells (painted), six wet, three old (grey). Rolling right, the next slot stamps each cell; rolling left flattens. A barrier on two fat springs closes the right end.

**An empty slot prints too:** cement squeezes into the round hole and stays behind as a matching raised dome, and the machine leaps over it: *HOP!*

**Complete:** the roller reaches the barrier and all six *prints* continue the pattern. The drum is never judged: a push from the left end first clicks it to its best fit (most slots right, then longest correct run).

**Session:** three rounds, own road, finale.

| Step | Slots | Unit |
|---|---|---|
| 1 | 3, full | A (terlik) |
| 2 | 2 | AB |
| 3 | 3 | AAB, ABB |
| 4 | 3 | ABC |
| 5 | 3 | first "terlik, hop, terlik", later A-hop-B |
| 6 | **2** | AAB, later ABB, ABC |

- **Step 6:** the drum is too small for the pattern. The child stops, swaps an object, drives on, planning ahead.
- **Sessions** play steps 1–3, then 2–4, 3–5, 4–6; after that two different steps from 3–5, then 6. After two rounds with a jump-in (below) the same steps come once more, never twice.
- **Units** are random, never a step's previous one.
- **Drum:** one object in when a step is new, otherwise empty. **Tray:** three kinds, from step 4 four, decoys included, endless supply.
- **Cat:** asleep on the fifth wet cell, lifted when the roller is two cells off. From session 4 she covers an old print at the left: read the right end, or tap her.
- **Opening:** old prints hop in turn, 0.4 s apart, each with its noise; any touch cuts in. Between rounds the street slides on in 1.2 s.

**A daft road** is a treat. Neighbours giggle; paint trickles to the first odd print, swells (*gluk?*) and slurps back. BOINGG! The springs shoot the roller back, flattening, to just before that cell (2.5 s in all). Objects that would misprint next hop home, so the empty slot *is* the question: "Şu boş deliğe ne taksak?"

After a round's second daft road the right objects jiggle in the tray; after the third they **jump in**.
- A slot that belongs to a hop shows a shimmering dome, and taps skip it: "Burası hop, boş kalsın!"
- In step 6, after one daft road Dudu brakes before every cell the drum would spoil and the misfit hops home; each stop counts as a try.

**Own road.** Three empty slots, nothing to match. At the barrier the paint always runs and the street slides on to six fresh cells, drum still loaded, endlessly. The tray's four kinds are reshuffled each stretch. At the third print one leaps up, volunteering; tapped, it changes the road from there.

**The way out:** after the second painted stretch a plain rope unrolls from a lamp post and hangs still, never glowing. Only pulling it down 70 units (DÜÜÜT!) starts the finale, never pushing, tapping or waiting.

## 4. Touch → response

| Touch | Response |
|---|---|
| **Drag roller** | Follows at most one cell per 0.3 s, catching up after a swipe |
| **Early release** | Settles on the nearest cell edge; prints stay |
| **Tap roller** (moved under 20) | One cell on |
| **Pull left at the start** | Rocks, coughs steam |
| **Push without plugging** | Domes, BOINGG, the empty slot asks |
| **Push during paint or a daft road** | Paint finishes, or springs fire, at once |
| **Drop object within 200 of the hub** | Nearest empty slot; within 55 of a filled one, or on a full drum, swaps |
| **Drop it elsewhere** | Bounces home, *pıt* |
| **Tap tray object** | Next empty slot; on a full drum, replaces the one that prints next |
| **Tap plugged object; drag it** | Squashes with its noise; after 20 units, steeper than 60° pulls it off, otherwise pushes the roller |
| **Tap rope, or pull under 70** | Swings, tiny *düt* |
| **Tap cat; Dudu; windows; barrier; cement; print** | Lifted aside; salute; a wave; *boing*; squelch; its note |
| **Tap Başkan** | Pompous cough; stuck, he protests |
| **Mashing** | Reactions restart, never queue |

## 5. Layout

| | Landscape 1000×700 | Portrait 700×1000 |
|---|---|---|
| Cell width; prints | 84; 76×126 | 62; same at 0.78 |
| Drum contact travel, x | 252 → 756 | 186 → 558 |
| Road surface; front edge to | y 425–575; 592 | y 705–865; 882 |
| Drum radius; centre y | 120; 315 | 120; 595 |
| Slot centres from hub; hole; zone | 74; ⌀ 76; ⌀ 110 | same |
| Dudu's zone 110×110, top y | 82 | 362 |
| Springs; board | x 835–890; 890–920, y 375–440 | x 637–672; 672–698, y 655–720 |
| Tray objects, zone 130×110 | y 645; x 330, 500, 670, or 245, 415, 585, 755 | y 942; x 170, 350, 530, or 95, 265, 435, 605 |
| Rope handle, zone 120×130 | (930, 205) | (625, 205) |
| Windows | y 130–260 | y 170–320 |
| *Finale:* drum contact, start; runaway | 252; 504 | 186; 372 |
| Başkan 130×220, feet y; x arriving; landing | 440; 470; 760 | 720; 385; 565 |
| Ribbon across road; cat's cell, x | 930; 840–924 | 672; 558–620 |

- The barrier stands low on the far kerb, under the drum's curve, springs in front of the rim; it hides no print.
- On the road the nearest print answers. Cat 96×84, zone 110.
- Overlaps go to: rope, Başkan, plugged object, Dudu, cat, roller. At most ten touchables. Top corners stay empty; scenery bleeds past the edges.

## 6. Art

**Palette.** Wet cement `#B9B2CC`, sheen `#D5CFE3`, print hollow `#8F87A8`, inner shade `#756D92`, dome `#E9E5F3`, dry cement `#DAD5E4`, edge `#9C94B3`. Hi-vis `#FF7A1A`, shade `#D95F0E`, stripe `#FFF3B0`. Drum `#5B5575`, hole `#463F5E`. Sky `#CDE7F2`; houses `#F6D9C6`, `#CFE5DA`, `#F8E7B5`; windows `#4E5F86`.

| Object | Shape | Paint | Noise | Note | Lurch |
|---|---|---|---|---|---|
| Terlik | fat-strapped bathroom slipper | `#E2426D` | *PAT* | marimba | 10 |
| Simit | twisted ring, sesame dots | `#E6A21F` | *LÖP* | bell | 16 |
| Balık | rubber fish | `#2E86C9` | *ŞLAP* | kalimba | 14 |
| El | stuffed glove | `#3FA66B` | *ŞAP* | pluck | 8 |
| Tava | frying pan | `#C8452E` | *DANK* | organ | 24 |
| Tarak | giant seven-toothed comb | `#FFF1CC` | *TIRRRT* | accordion | 6 |
| Başkan | huge moustache, "o" mouth | `#7B4FB0` | *MMF!* | brass | 30 |
| (empty) | dome, lit top left | none; wobbles | *HOP* | wood block | 20 |

**Roller:** a flat disc, side-on, in an orange yoke, over a road seen from above. An engine box, 75 wide (portrait 55), sits behind the drum.

**The slap** joins the two views. The drum turns one slot per cell. At each cell's centre it stops; the bottom object flips off it, full size and colour, lies flat on the cell (down 0.06 s, hold 0.1 s) and peels back up (0.08 s), baring its hollow silhouette. The machine rises by *lurch* and drops.

**Dudu Hanım:** 90 units tall, orange waistcoat, cap too large, straight mouth. **Başkan Bey:** egg-shaped, navy suit, purple sash, top hat, giant scissors; stuck, only face, brim and waggling shoes show. **Kedi Hanım:** a cream loaf, one grey ear, eyes shut, lifted on a velvet cushion; never reacts. **Neighbours:** tea glass; curlers; a gap-toothed boy.

## 7. Sound and spoken lines

**The pattern is audible without any voice:** every stamp and hop plays its noise on the beat; paint plays the objects' instruments up C pentatonic from C4. Chants start freely over the paint; nothing is timed to words.

**Music:** town band, 96 bpm: tuba, brushed snare, glockenspiel; only snare while the roller moves. Flattening is a falling purr.

**Chants** (the boy; sessions 1–2 use only these units)
- "Terlik, terlik, terlik!"
- "Terlik, simit, terlik, simit!" · "Balık, el, balık, el!"
- "Terlik, terlik, simit!" · "Simit, simit, balık!" · "Balık, el, el!"
- "Terlik, simit, balık!" · "El, balık, terlik!"
- "Terlik, hop, terlik!" · "Simit, hop, balık!"
- "Terlik, terlik, Başkan!"

[slipper, sesame ring, fish, hand; hop = skip; Başkan = mayor]

**Tipi**
- "Silindiri it bakalım!" [Push the roller!]
- "Seç birini, tak silindire!" [Pick one, plug it in!]
- "Yol böyle gelmiş, böyle gitsin!" [The road came like this, let it go on like this!]
- "Yollar birleşti, boya geliyor!" [The roads have joined! Here comes the paint!] (no chant)
- "Ay, bu ne komik yol böyle!" [Oh, what a funny road this is!]
- "Bu yolun kafası karışmış!" [This road's all mixed up!] (alternates)
- "Şu boş deliğe ne taksak?" [What shall we plug in that empty hole?]
- "Burası hop, boş kalsın!" [A skip, leave it empty!]
- "Hem sür hem değiştir bakalım!" [Drive and swap as you go!] (step 6)
- "Oh, kaymak gibi oldu!" [Ahh, smooth as cream!] (child flattens)
- "Canın ne isterse onu tak!" [Plug in whatever you fancy!] (own road)
- "İpi çek, Başkan gelsin!" [Pull the rope, fetch the mayor!]
- "Eyvah, Başkan yapıştı!" [Oh no, the mayor's stuck!]
- "Ne bulursan at silindire!" [Chuck anything on!] (runaway)
- "Kedi Hanım da imzasını attı!" [Madam Cat has signed too!]
- "Bak, senin yolun yerinde duruyor!" [Look, your road's still in its place!]

**Dudu Hanım**
- "Müsaadenizle, Kedi Hanım!" [With your permission, Madam Cat!]
- "Silindir küçük geldi, idare edeceğiz artık." [Drum's too small, we'll just have to manage.] (step 6)
- "Ben şaka yapmam, yol yaparım." [I don't make jokes, I make roads.] (tapped)
- "Ömrümde böyle yol görmedim." [Never seen such a road.]
- "Frenler tutmuyor, Başkanım!" [The brakes won't hold, Mr Mayor!]

**Başkan Bey**
- "Vay, ne şahane silindir! Bir yakından bakayım." [Splendid roller! Let me take a closer look.]
- "Bu sefer yaklaşmam, uzaktan bakarım!" [This time I'll keep back!]
- "Yapıştım kaldım ben buraya!" [I'm well and truly stuck here!] (tapped)
- "Aaa! Bu… ben miyim?" [Oh! Is that… me?]
- "Ne yakışıklı yol olmuş bu!" [What a handsome road!]
- "Buyur, kurdeleyi sen kes!" [Here, you cut the ribbon!]
- "Yolumuz açıldı, güle güle kullanın!" [Our road is open, enjoy it!]

**Selector tile:** "Terlik Terlik Simit! Yola ne basalım?" [What shall we print?]

## 8. Hints

The next move: if a slot that needs an object is empty (step 6: or about to misprint), drag the right one there; otherwise push. Own road: plug one if the drum is empty, otherwise push; once the rope hangs, pull it. Finale: push, tap the tray, cut, tap one face.

- **Idle 6.5 s** (2.5 s for the very first plug): ghost hand; the slot and its next cell glow orange together.
- **Second idle:** the object jumps in, or the roller creeps one cell; never on the own road.
- **Tipi tapped:** current line, glow, hand.

## 9. Payoffs

**Round:** barrier up. Paint fills a print every 0.24 s in its own colour, on through the grey old road, the chant over it.

**Session finale**
1. Fresh cement, no barrier, roller at the left with two slippers and one hole. Başkan strolls up to admire it and sticks there within 4 s, or at the first touch: LÖP. "Eyvah, Başkan yapıştı!"
2. The child pushes three cells: PAT, PAT, MMF! An astonished, moustached face. "Terlik, terlik, Başkan!"
3. Now mid-stage, Dudu's lever comes off in her hand. "Frenler tutmuyor, Başkanım!" The street streams underneath, one print per 0.3 s. **The child makes the chaos:** each tray object tapped flies onto the drum and changes the next print that isn't Başkan. Twelve prints, plus three per tap, 27 at most.
4. A ribbon arrives; everything stops. Başkan drops off, *lop*, onto the empty kerb at the right. Silence. "Aaa! Bu… ben miyim?" Longer silence. "Ne yakışıklı yol olmuş bu!"
5. He holds the scissors open: "Buyur, kurdeleyi sen kes!" **The child cuts:** any tap or swipe right of the drum, once he lands; after 6 s he snips it himself. ŞAK! Every face floods purple.
6. The road is an instrument; tap a face and Başkan strikes its pose. Six seconds after the last tap: "Yolumuz açıldı, güle güle kullanın!"
7. The cat is lifted off the last damp cell, leaving one round bottom and one tail. "Kedi Hanım da imzasını attı!" Shared celebration.

**Sticker:** a lilac cement tile with Başkan's astonished face printed in purple.

## 10. Replay, secrets and saving

- **Your street grows.** The next session opens on the last own stretch, painted and playable, plus five finale prints and the cat's. Pulling left slides back through five earlier ones; the first push (or 4 s untouched) slides on to today's roadworks.
- **New objects:** tava arrives in session 5's own road, tarak in session 8's, wearing a gift bow; later patterns use them.
- **Başkan learns.** In session 2 he keeps away, steps round the cat and backs into the hole; later, either.
- **Hand-made roads:** an own stretch no drum could print (some cell differs from the one three later) makes Dudu's mouth finally twitch: "Ömrümde böyle yol görmedim."

**Saved:** last six own stretches (once painted), finale prints, session count ("again" counts), next steps, last unit per step.

## 11. Tile icon

A gigantic orange-framed drum on lilac cement, a pink slipper and a golden simit on its rim, one pink print beside it.

## 12. Edge cases and scope cuts

- **Rotation, resize, finger off stage:** a release; keep slots, prints, roller cell.
- **Finger still down when the street slides on:** wait for a new push.
- **Rope pulled mid-stretch:** what is printed is painted and saved.
- **Object dropped on stuck Başkan:** bounces into the nearest other slot.
- **Leave out:** four-slot drums, more objects, anyone walking along the prints, prints coming alive, timers, scores.
- **Cut first:** Başkan's second entrance, then tarak. Never the slap, dome, springs or live runaway.
