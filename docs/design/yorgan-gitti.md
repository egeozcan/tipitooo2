# Yorgan Gitti! [The Quilt Is Gone!]

`yorgan-gitti` · balance, stacking, simple physics · about 3 minutes

## 1. Pitch and core verb

Quilt-maker Nuriye Hanım snores on a tower of her own satin quilts. Whip one out: PUF, the tower drops a floor and whoever was squashed inside flies out: a trombone, a cheese, two quarrelling customers. She sleeps on.

**Core verb: whip a quilt out sideways.** The lower the quilt, the bigger the PUF. No line ever asks for quiet.

## 2. First 10 seconds

- **0 s** Three gleaming quilts, Nuriye Hanım on top. *Hooorr… piiiş*: the tower breathes with her. A trombone's bell and startled eyes poke out of the middle one. Input is live.
- **1 s** "Yorganı tut, hop diye çekiver!"
- **2.5 s** A ghost hand whips at that quilt.
- **By 5 s** The child flicks. *Fışşt!* A blink of hang, then PUF, boing. The trombone somersaults out, *bvooop*. Apprentice Pamuk's head catches the quilt.
- **7 s** *Hooorr… piiiş.* "Uyanmadı bile!"

## 3. Core loop and rounds

Any quilt, either side. Each hides one **lump**, which flies out onto the shelf. Known lumps poke out; new ones show only blinking eyes. Rounds 1–3 end when the quilts are gone.

|Round|Quilts|Lumps|New idea|
|---|---|---|---|
|1|3|Trombone, two random|Whip|
|2|4|+ customers|A jelly balances on her tummy|
|3|6|+ last two|Tower through the ceiling|
|4|0–6|all six|Build it, whip it|

**Refill (2.5 s, before rounds 2 and 3).** Blinded by his pile, Pamuk ploughs into the shelf: everything shoots back under her, one floor per 0.12 s, notes rising.

**Round 2.** Nimet Hanım and Hikmet Bey stick out of opposite ends of one quilt, quarrelling. Whipped, they stare at their empty hands, then shake hands. "Yorgan gitti, kavga bitti!"

**Round 3.** Only quilts show; each muffled snore shakes plaster down. The first whip brings her into view, the second a stork nesting on her.

**Round 4: building.** A shelf lump plus a parcel from Pamuk's head makes a floor, always **at the bottom**: the lump dives under, the whole tower hops up, PUF. Whipped quilts return to his head, so every shelf lump has a parcel waiting.

- **First session:** the trombone cannot wait and dives in at 0 s; at 2.5 s the ghost hand carries the next lump across. "Altına kimi koyalım?"
- Add and whip as long as you like. At six floors she is through the ceiling and returns with the stork.
- **Bare mattress.** Keen whippers whip this next. It stretches, *tınn*, the safety pin holding it strains and jingles, it snaps back, and the jolt bounces lumps in: three, then four, five, always six (the child's latest picks in order, then the longest-waiting). Whipping alone also builds ever taller towers.
- **The pin is the way out.** It never glows or stirs by itself. Each round-4 whip, jolts included, loosens it a notch: flat and tight at first, hanging straight down after six. Hanging over a bare mattress, it opens at a tap, *çıt*. The mattress corner flops loose and flaps; after 1 s, then every 3 s, the ghost hand whips it. Now any pull takes the mattress: finale. Only a new lump clicks the pin shut.

**Lumps move everything above them, in every round.** Moves loop once a bar and add up (limits ±45 sideways, 60 up, 6°); they pause while a quilt is held.

|Lump|Everything above…|Sound, note|
|---|---|---|
|Trombone, long-faced|hops 40, sharply, at each *hooorr*|*bvooop*, C|
|Teapot, red enamel|floats up 40 on steam for three beats, sinks|*fiiit*, G|
|Rolling pin, handles for arms|glides ±30 sideways, once a bar|*takır tukur*, D|
|Nimet (earrings), Hikmet (bow tie)|is jerked 25 left on beat 1, right on beat 3|two claps, high C|
|Rubber duck|waddles ±5° on every beat|*viyk*, A|
|Cheese, slice missing|leans further each beat, up to 6°, flops back|*dom*, E|

**The tower's tune.** Each lump sounds as it dives in; 0.6 s after the last, all sound in the order they went in, 0.28 s apart, eyes popping. Any add or whip cuts it short.

**The dream (round 4, from the second session).** A wall bubble shows her dream: a minibus ride in bed, on one to three plain quilts. They **take turns**, bottom first, one bar each: a quilt bulges and its hidden lump moves everything above. Who is in there? The real bed starts bare.

- **Answers follow tries.** Once the tower has stood unchanged for one bar, each lump the dream wants shows its face in its dream quilt; other quilts stay plain. A stray sticks its head out like a passenger looking for the door: "Durakta inecek var…" Whip it out!
- **All found, no strays:** it comes true. *Dat dat!* Hills roll past behind her; play never stops. A jolt alone never completes a dream; the next add or whip can.
- **The next dream** swaps or adds one lump. Until the mattress is bared the landscape rolls on: hills, sea, clouds, stars.
- **Steps:** one quilt, two, three, then three **in order** (until then the bubble shuffles to match the bed). Each success moves up one; each session opens one below the highest solved.
- **In order** (120 dreams): a wanted lump on the wrong floor peeps up or down towards its place. Floors go in only at the bottom, so getting a newcomer to the top without baring the mattress takes a plan.
- The bubble can be ignored.

## 4. Touch → response

d: finger travel; n: layers above the quilt, her included; H: quilt height.

|Touch|Response|
|---|---|
|**Flick** a quilt or its lump|Fires *during* movement once d≥30 and speed≥V over 50 ms; on release, d≥15 suffices. V starts at 420 units/s. Direction: sign of dx; if under 15, the side touched.|
|**Whip**|Quilt leaves at 2600 units/s. Layers above hang 0.09 s, fall H in 0.2 s, bounce 12+14n (max 90), settle within 1 s. The next pull is never blocked.|
|**Gentle pull**|Quilt slides out M×(1−e^(−d/200)). The tower bows after it like an accordion; she slides 1.25× as far, mumbling.|
|**Early release, lost pointer**|BOING, upright. Each lowers V by 80 (minimum 180); the third in a row spits the quilt out.|
|**Tap a quilt**|Squashes; she hops. The fourth in a row squirts it out.|
|**Whips under 0.7 s apart**|Everything above hangs in mid-air 0.5 s, renewed by each whip, then drops at once: "Havada kaldı!"|
|**Shelf lump, round 4**|Tap, flick, or drag: released within 150 units of tower or mattress it goes in, in 0.45 s; elsewhere it hops home. Tapped lumps queue in order, waiting while she is in mid-air.|
|**Bare mattress**|Rounds 1–3: *tınn*, springs back. Round 4: jolt. Pin open: any pull of d≥30, however slow, or a second tap, takes it.|
|**Pin**|Tap: opens if hanging over a bare mattress, else jingles. A flick begun on it counts as a flick on the mattress.|
|**Dream bubble**|Restarts from its bottom quilt, *dat dat!*|
|**Nuriye Hanım**|Tap: scratches her nose; in round 4 the tower replays its tune. Drag: slides and springs back.|
|**Elsewhere**|Pamuk's pile sways: "Bende, bende!" Shelf in rounds 1–3: nearest lump sounds. Needle *tınn*, cotton *pof*.|
|**Mashing**|One whip per touch, at most every 0.15 s; reactions restart.|

Nobody ever falls off.

## 5. Layout

||Landscape 1000×700|Portrait 700×1000|
|---|---|---|
|Ceiling edge, hole 500 wide|y 60|y 110|
|Tower centre; quilt|x 500; 460×110|x 320; 400×130|
|Mattress|x 250–750, y 640–690|x 110–530, y 770–850|
|Pin zone, 110×110|centre 700, 640|centre 480, 800|
|Nuriye Hanım|340×90|310×90|
|Lean limit M|150|90|
|Pamuk|x 870, 120×170|x 620, 110×160|
|Six lump places, 110×110|planks at y 460, 575, 690; x 10–240|one row, y 880–990; x 20–680|
|Dream bubble|x 20–240, y 140–340|x 540–690, y 150–400|

- Zones: a quilt's row plus 30 units each side; hers is 110 high. Pamuk and shelf win overlaps; the pin wins taps only. A bare mattress also takes flicks on her. Under a tower, both belong to the lowest quilt.
- At most ten zones: in rounds 1–3 the shelf is one; in round 4 shelf lumps and floors total six.
- Pamuk stands at mattress level, parcels (150×36) on his head. Quilts whipped left loop back behind the tower.
- Top corners (130×130) stay empty.

## 6. Art

**Palette:** fuchsia `#D81E78`, saffron `#F7A70A`, emerald `#0E9A67`, their shadows `#A3125A`, `#CF7F00`, `#08704B`, gold stitching `#FFE08A`, plum walls `#4A1F4D`, wood `#7B4A2E`, cotton `#FFF9EE`, mattress `#6FA8D6`. The shop (giant needle, button bowls, cotton clouds) is matt; satin shines.

- **Quilt:** slab, radius 44, darker lower third, gold piping, one repeated motif: sun, tulip, fish or star. Neighbours never match. Two glints slide with every wobble.
- **Nuriye Hanım:** turquoise smock, henna-red curls, silver thimble as a nightcap, tape measure round her neck. A cotton wisp over her mouth rides each snore.
- **Pamuk:** navy apron, cotton-ball hair.
- **Lumps:** 100×95, squashed to 130×45 in the tower; each squashing leaves them 10% flatter, down to 60%.
- **Pin:** matt brass, 90 long; seven angles, plus open.
- **Teapot gag:** whipped out, it whistles madly for 1.2 s. All stare at her. *Hooorr…* All exhale.
- **Dream:** cotton bubble; cream quilts, 90×26, but moves at 80% of real travel and tilts tripled.

## 7. Sound and spoken lines

**Effects:** *fışşt* of satin; PUF (thump, breath, low boing), deeper with n. Caught quilts sound by motif: *puf*, *gıcır*, *hışır*, *löp*.

**Music:** lazy bass-and-plucks lullaby in C, 75 bpm, one snore per four-beat bar.

**At most one line per whip.** Rank: instructions, Tipi's jokes, lumps and Pamuk, sleep-talk. Only higher ranks interrupt; the rest drop.

**Tipi**
- "Yorganı tut, hop diye çekiver!" [Grab it, whip it out!]
- "Bak, bu senin kulen!" [Look, your tower!]
- "Uyanmadı bile!" [Didn't even wake!] (first whip)
- "Korkma, uyanmaz! Hızlıca çek, hop!" [She won't wake! Fast!]
- "Yorgan gitti, kavga bitti!" [Quilt gone, quarrel over!]
- "Havada kaldı!" [Stuck in mid-air!]
- "Aaa, kule tavanı delmiş!" [It's burst the ceiling!]
- "Yanında leylek de getirmiş!" [And a stork too!]
- "Altına kimi koyalım?" [Who goes underneath?]
- "Rüyasında altında kim varmış? Bulsana!" [Who's under her in the dream? Find out!]
- "Tıpkı rüyasındaki gibi!" [Just like her dream!]
- "Sırayı karıştırmışlar, düzeltsene!" [They've muddled the order, fix it!]
- "İğneyi açarsan yatak da gider!" [Open the pin: mattress goes too!] (or first jolt with it hanging)
- "Hadi, yatağı da çek gitsin!" [Whip the mattress too!] (pin opens)
- "Kimin üstüne otursun?" [Who should she sit on?]
- "Aaa, yine uyudu!" [She's off again!]

**Nuriye Hanım,** at most every 8 s
- "Durakta inecek var…" [Someone's getting off…] (always for strays)
- "Şoför bey, biraz yavaş…" [Slower, driver…]
- "Geldik mi…" [Are we there…]
- "Ne rahat uyudum!" [What a lovely sleep!]

**Pamuk**
- "Bende, bende!" [Got it!]
- "Ay, önümü göremiyorum!" [I can't see!] (refill)
- "Bu sefer kuleyi sen kur!" [You build it!]

**Lumps**
- "Oh, dünya varmış!" [What a relief!]
- "Pide gibi olmuşum!" [Flat as a pide!]
- "Bekleyemedik, girdik!" [Couldn't wait!] (jolt)
- "Bu yorgan benim!" [It's mine!] (Nimet)
- "Hayır, benim!" [No, mine!] (Hikmet)

*Selector tile:* "Yorgan Gitti! Hop diye çeksene!" [Whip it out!]

## 8. Hints

- **Idle 4 s:** a quilt's corner quivers; in round 4 the shelf hops.
- **Idle 6.5 s, Tipi tapped, or two misses** (gentle pulls, quilt taps): the ghost hand whips a quilt, after gentle pulls showing the slow lean first.
- **Round 4:** the hand carries lumps until four floors stand, then whips quilts. If the pin hangs over a bare mattress, it carries a lump first and taps the pin only at the next hint.
- **Dream:** the shelf lumps lean over to look. In the very first dream the hand carries the right lump; later it whips out a stray, or the missing lumps make their moves on the shelf.

## 9. Payoffs

**Round (1.5 s, running into the refill).** The freed lumps sound a chord. Pamuk bows (1) or slurps the jelly, *hüüüp* (2); the stork stares up at the hole (3).

**Session (about 16 s)**
1. The mattress flies, the deepest PUF of all. The snoring stops. "Geldik mi…"
2. The lumps, flat as pides, line up 110 apart and march on the spot, eight beats at 120 bpm: **the tune of the child's tallest round-4 tower**, then any missing lumps, all together on 7 and 8. Taps add toots.
3. One eye opens. Everyone freezes. "Ne rahat uyudum!" She stretches and backs towards the row, bottom first. The lumps gulp. "Kimin üstüne otursun?" **The child taps one**; the hand suggests the trombone, her choice after 5 s.
4. *BVAAAP!* *Hooorr…* The snore comes out of the trombone, slide shooting out. Any other lump snores in its own sound and rocks her its own way. "Aaa, yine uyudu!" Pamuk pulls one huge quilt over everyone. Shared celebration.

**Sticker:** a trombone asleep under a fuchsia quilt.

## 10. Replay and secrets

- **The tower remembers.** Later sessions replace rounds 1–3 with one: the child's last tallest tower, order and tune intact, filled up from below to six. Stork and jelly take turns as passenger. Then building, with dreams.
- **Secrets:** a six-quilt mid-air hang, the stars, six different snores.

**Saved at once:** the session's tallest round-4 tower (newest on a tie), highest dream step solved.

## 11. Tile icon

On plum: Nuriye Hanım snoring on three quilts, a trombone bursting from the middle one.

## 12. Edge cases and scope cuts

- **Rotation:** anything held springs back; redraw from state.
- **No sound:** poses, faces and ghost hand carry everything.
- **Leave out:** falling, waking; choosing where a lump goes in; more lumps or passengers.
- **Build order:** (1) whip, lean, rounds 1–4, finale; (2) remembered tower, dreams; (3) mid-air hang, landscapes.
