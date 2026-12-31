# Yorgan Gitti! [The Quilt Is Gone!]

`yorgan-gitti` · balance, stacking, simple physics · 3 minutes

## 1. Pitch and core verb

Quilt-maker Nuriye Hanım snores on a tower of her own satin quilts. Whip one out: PUF, the tower drops a floor and out flies whatever was squashed inside: a trombone, a cheese, two quarrelling customers. She sleeps on.

**Core verb: whip a quilt out sideways.** The lower the quilt, the bigger the PUF.

## 2. First 10 seconds

- **0 s** Three gleaming quilts, Nuriye Hanım on top. *Hooorr… pişşş*: the tower breathes with her. A trombone's bell and startled eyes poke out of the middle one. Input is live.
- **1 s** "Yorganı tut, hop diye çekiver!" At 2.5 s a ghost hand whips that quilt.
- **By 5 s** The child flicks. *Fışşt!* A blink of hang, PUF, *boyng*. The trombone somersaults out, *vooop*. Apprentice Pamuk's head catches the quilt.
- **7 s** *Hooorr… pişşş.* "Uyanmadı bile!"

## 3. Core loop and rounds

Any quilt, either side. Each hides one **lump**, which flies onto the shelf. Known lumps poke out; new ones only blink. Rounds 1–3 end when the quilts are gone.

|Round|Quilts|Lumps|New idea|
|---|---|---|---|
|1|3|Trombone, two random|Whip|
|2|4|+ customers|Jelly on her tummy|
|3|6|+ last two|Tower through the ceiling|
|4|0–6|all six|Build it, whip it|

**Refill (2.5 s, before rounds 2 and 3).** Blinded by his pile, Pamuk ploughs into the shelf: everything shoots back under her, one floor per 0.12 s.

**Round 2.** Nimet Hanım and Hikmet Bey stick out of either end of one quilt, quarrelling. Whipped, they stare at empty hands, then shake hands. "Yorgan gitti, kavga bitti!"

**Round 3.** Only quilts show; snores shake plaster down. The first whip brings her into view, the second a stork nesting on her.

**Round 4: building,** as long as the child likes. A shelf lump plus a parcel from Pamuk's head makes a floor, always **at the bottom**: the lump dives under, the tower hops up, PUF. Whipped quilts return to him. Six floors reach the ceiling and stork again.

- **First session:** the trombone dives in by itself; at 2.5 s the ghost hand carries the next lump across. "Altına kimi koyalım?"
- **Bare mattress:** pulled, it snaps back, *tınn*, and the jolt bounces lumps in: three, then four, five, always six (latest picks first).

**The way out.** A giant safety pin holds the mattress's right corner to the floor, hidden under a frill. When she first lands on the bare mattress after ten or more round-4 whips, it flops into view, swings twice, *şıngır*, and hangs still. The shelf lumps lean over to look; at the next 1 s pause the ghost hand taps it.

- **A pin in sight always opens,** at any touch, tower or no tower. *Çıt!* The corner flaps loose; after 1 s, then every 3 idle seconds, the ghost hand pulls it. Pulled, the mattress shoots out from under everything: finale.
- While it is shut, each jolt stretches all but that corner; the pin strains and jingles.
- A new lump clicks it shut; play goes on.

**Lumps move everything above them, in every round.** Moves loop once a bar and add up (limits ±45 sideways, 60 up, 6°), pausing while a quilt is held.

|Lump|Everything above…|Sound, note|
|---|---|---|
|Trombone|hops 40 at each *hooorr*|*vooop*, C|
|Teapot, red enamel|floats up 40 for three beats, sinks|*fiiit*, G|
|Rolling pin, handles for arms|glides ±30 sideways|*takır tukur*, D|
|Nimet (earrings), Hikmet (bow tie)|jerks 25 left on beat 1, right on beat 3|two claps, high C|
|Rubber duck|waddles ±5° every beat|*viyk*, A|
|Cheese, slice missing|leans further each beat, up to 6°, flops back|*düm*, E|

**The tower's tune.** Lumps sound as they dive in; 0.6 s after the last, all repeat in that order, 0.28 s apart. Any add or whip cuts it short.

**The dream (round 4, from the second session; optional).** A wall bubble shows a minibus ride in bed on one plain quilt, later up to four. They **take turns**, bottom first, one bar each: a quilt bulges and its hidden lump moves everything above. Who is in there?

- **Answers follow tries,** once the tower rests for a bar. Wanted lumps in the right order show their faces in the dream; out of order, they peep up or down towards their place (strays not counted). A stray sticks its head out like a passenger wanting the door: "Durakta inecek var…"
- Whipping what peeps down and putting it back always sorts it; few moves need a plan.
- **All faces, no strays:** it comes true. *Dat dat!* Hills roll past from now on; later dreams bring sea, clouds, stars. The next dream adds one lump on any floor; at four, it swaps one. Sessions open one quilt below the longest solved.

## 4. Touch → response

d: finger travel; n: layers above, her included; H: quilt height.

|Touch|Response|
|---|---|
|**Flick** a quilt or its lump|Fires *during* movement once d≥30 and speed≥V over 50 ms; on release, d≥15 suffices. V starts at 420 units/s. Direction: sign of dx; if under 15, the side touched.|
|**Whip**|Quilt leaves at 2600 units/s. Layers above hang 0.09 s, fall H in 0.2 s, bounce 12+14n (max 90), settle within 1 s. Next whip accepted after 0.15 s.|
|**Gentle pull**|Quilt slides M×(1−e^(−d/200)). The tower bows after it like an accordion; she slides 1.25× as far, mumbling.|
|**Early release, lost pointer**|*BOYNG*, upright. Each lowers V by 80 (minimum 180); the third in a row spits the quilt out.|
|**Tap a quilt**|Squashes; she hops. The fourth in a row squirts it out.|
|**Whips under 0.7 s apart**|Everything above hangs in mid-air 0.5 s, renewed by each whip, then drops: "Havada kaldı!"|
|**Shelf lump, round 4**|Tap, flick, or drag released within 150 units of tower or mattress: dives in, 0.45 s. Elsewhere it hops home. Tapped lumps queue while she is in mid-air.|
|**Bare mattress**|Tap: *tınn*. Pull: springs back; in round 4, jolt.|
|**Pin**|Any touch opens it, nothing more. Then any pull of d≥60 on corner or bare mattress, however slow: finale. Taps flap the corner.|
|**Nuriye Hanım**|Tap: scratches her nose; in round 4 the tower replays its tune. Drag: slides, springs back.|
|**Elsewhere**|Pamuk's pile sways: "Bende, bende!" Shelf in rounds 1–3: nearest lump sounds. Dream bubble: restarts.|

## 5. Layout

||Landscape 1000×700|Portrait 700×1000|
|---|---|---|
|Ceiling edge, hole 500 wide|y60|y110|
|Tower centre; quilt|x500; 460×110|x320; 400×130|
|Mattress|x250–790, y640–690|x110–540, y770–850|
|Pin/corner, 110×110|centre 780,640|centre 495,825|
|Nuriye Hanım|340×90|310×90|
|Lean limit M|150|90|
|Pamuk|x905, 120×170|x620, 110×160|
|Six lump places, 110×110|x10–240, shelves y460/575/690|x20–680, y880–990|
|Dream bubble|x20–240, y140–340|x540–690, y150–400|

- Zones: a quilt's row plus 30 units each side; hers is 110 high. Pin, Pamuk and shelf win overlaps. A bare mattress also takes pulls on her; under a tower it belongs to the lowest quilt, except a visible pin or open corner.
- At most ten zones: the shelf is one in rounds 1–3; later, lumps plus floors make six.
- Pamuk stands at mattress level, parcels (150×36) on his head. Top corners (130×130) stay empty.

## 6. Art

**Palette:** fuchsia `#D81E78`, saffron `#F7A70A`, emerald `#0E9A67`, gold stitching `#FFE08A`, plum walls `#4A1F4D`, wood `#7B4A2E`, cotton `#FFF9EE`, mattress `#6FA8D6`. The shop (button bowls, cotton clouds) is matt.

- **Quilt:** slab, radius 44, lower third darker, gold piping, one repeated motif: sun, tulip, fish or star. Glints slide with every wobble.
- **Nuriye Hanım:** turquoise smock, henna-red curls, thimble as nightcap. A cotton wisp over her mouth rides each snore.
- **Pamuk:** navy apron, cotton-ball hair.
- **Lumps:** 100×95, in the tower 130×45; each squashing leaves them 10% flatter, down to 60%.
- **Pin:** matt brass, 100 long, the shop's only needle.
- **Dream:** cotton bubble; cream quilts, 90×26; moves at 80%, tilts tripled.

## 7. Sound and spoken lines

**Effects:** *fışşt* of satin; PUF (thump, breath, low *boyng*), deeper with n. Caught quilts sound by motif: *puf*, *gıcır*, *hışır*, *löp*.

**Music:** lazy bass-and-plucks lullaby in C, 75 bpm, one snore per four-beat bar.

**One line per whip at most.** Rank: Tipi, lumps and Pamuk, sleep-talk (every 8 s at most). Only higher ranks interrupt; the rest drop.

|Speaker|Line|
|---|---|
|Tipi|"Yorganı tut, hop diye çekiver!" [Grab it, whip it out!]|
||"Uyanmadı bile!" [Didn't even wake!]|
||"Korkma, uyanmaz! Hızlı çek, hop!" [She won't wake! Fast!] (two misses)|
||"Yorgan gitti, kavga bitti!" [Quilt gone, quarrel over!]|
||"Havada kaldı!" [Stuck in mid-air!]|
||"Aaa, kule tavanı delmiş!" [It's burst the ceiling!]|
||"Altına kimi koyalım?" [Who goes underneath?]|
||"Tanıdın mı? Bu senin kulen!" [Recognise it? Your tower!]|
||"Rüyasına kim girmiş? Bul bakalım!" [Who's got into her dream? Go on, find them!]|
||"Bunlar sırayı karıştırmış, düzeltiver!" [This lot muddled the order, sort them out!]|
||"Yatak da gitsin mi? Çengelli iğneyi aç!" [Shall the mattress go too? Open the safety pin!] (pin appears; pin hints; every third jolt)|
||"Hadi, yatağı da çek gitsin!" [Whip the mattress too!] (pin opens)|
||"Kimin üstüne otursun?" [Who should she sit on?]|
||"Aaa, yine uyuyakaldı!" [She's off again!]|
|Nuriye|"Durakta inecek var…" [Someone's getting off…]|
||"Aman şoför bey, yavaş…" [Goodness, driver, slow down…]|
||"Ne o, geldik mi?" [What, are we there?]|
||"Oh, ne güzel uyumuşum!" [What a lovely sleep!]|
|Pamuk|"Bende, bende!" [Got it!]|
|Lumps|"Oh, dünya varmış!" [What a relief!]|
||"Pide gibi olmuşum!" [Flat as a pide!]|
||"Dayanamadık, girdik!" [Couldn't resist, in we popped!] (jolt)|
|Nimet, Hikmet|"Bu yorgan benim!" "Hayır efendim, benim!" [This quilt's mine! No, madam, mine!]|
|Selector tile|"Yorgan Gitti! Hop diye çek bakalım!" [Go on, whip it out!]|

## 8. Hints

- **Idle 5 s or Tipi tapped:** the ghost hand whips a quilt. In round 4 it carries lumps until four floors stand, then whips until the bed is bare. **Once the pin is out, every second hint of the session taps it instead.**
- **Two misses** (gentle pulls, quilt taps): the hand whips.
- **Dream:** the first time, the hand carries the right lump; later it whips a stray or what peeps down, or missing lumps make their moves on the shelf.

## 9. Payoffs

**Round (1.5 s).** The freed lumps sound a chord. Pamuk bows (1) or slurps the jelly, *hüüüp* (2).

**Session (about 16 s)**
1. The mattress flies. Any tower left hangs for 0.5 s, then its quilts shoot out left and right, lowest first, 0.12 s apart. She lands on the floor: the deepest PUF of all. The snoring stops. "Ne o, geldik mi?"
2. The lumps, flat as pides, line up 110 apart and march on the spot, eight beats at 120 bpm: **the tune of the child's tallest round-4 tower**, then missing lumps, all together on 7 and 8.
3. One eye opens. Everyone freezes. "Oh, ne güzel uyumuşum!" She backs towards them, bottom first. They gulp. "Kimin üstüne otursun?" **The child taps one**; the hand suggests the trombone, her choice after 5 s.
4. *VOOORT!* *Hooorr…* The snore comes out of the trombone; other lumps snore and rock her their own way. "Aaa, yine uyuyakaldı!" Pamuk pulls one huge quilt over everyone. Shared celebration.

**Sticker:** a trombone asleep under a fuchsia quilt.

## 10. Replay and secrets

**The tower remembers.** Later sessions replace rounds 1–3 with one: the child's last tallest tower, order and tune intact, filled up from below to six. Then building.

**Secrets:** a six-quilt mid-air hang, the stars, six snores.

**Saved at once:** the session's tallest round-4 tower (newest on a tie), longest dream.

## 11. Tile icon

On plum: Nuriye Hanım snoring on three quilts, a trombone bursting from the middle one.

## 12. Edge cases and scope cuts

- **Rotation:** anything held springs back; redraw from state.
- **Leave out:** falling, waking, choosing where lumps go in.
