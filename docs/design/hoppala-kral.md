# Hoppala Kral! [Whoopsy-Daisy, King!]

`hoppala-kral`: gentle action and timing, about 3 minutes

## 1. Pitch

King Pofuduk can't be bothered to walk to breakfast. The child lifts the end of his endless carpet and lets go: FIRT! A hump surfs him off on his bottom while everything else hops.

**Core verb: lift the carpet, let go.**

## 2. First 10 seconds

|Time||
|---|---|
|0 s|On the carpet the king's tummy goes *gurul gurul*. Steam curls from the far door; the tassel wobbles. Input is live.|
|0.3 s|"Yürümeye üşendim!"|
|1.6 s|"Tut halının ucunu, kaldır, bırak!" A ghost hand shows it (first session).|
|By 5 s|The child lifts: *gıcırt*, the carpet swells, the king's eyes grow. Release: FIRT!|
|6 s|"Hoppalaaa!" He surfs past the harpist, *tıngırrr*. Butler Rıfkı hops in the doorway, face unmoved: "Hoppala."|

## 3. Core loop and rounds

|Size|Finger travel|Hump height|Carries him|
|---|---|---|---|
|Tap|under 20 px|15|no; every third is a small|
|**Small**|20–100 px|45|1 medallion|
|**Medium**|100–170 px|90|2|
|**Big**|170 px up|135|3|
|**Super**|merged|180|4|

CSS pixels: 220 is 35–40 mm (clamped to 200–420 stage units, bands in proportion). The hump swells at the hand at **true height**, comparable with step and arch, one *gıcırt* per size.

**Release** counts the finger's highest point, so flicks work; if it sank 15 px, the height at release.

The hump scoops him up, sets him down on a gold **medallion**, 0 (start) to 4 (door), and rolls on.

**Merging:** a wave let go within 2 s of the last, while he awaits or rides that one, swallows it, *puf*: sizes add up (to 4) and his ride grows.

Everything rides the curve, tilting 15° at most; all but the king fly 40% higher. Shape cos², half-width 90 plus 40% of height, 220 units/s (portrait: 30% narrower, 155 units/s).

**One rule: a miss is a joke that costs one ride, and the third miss at the same thing gets him through.** Misses count until the room changes, so ten rides always suffice.

|Thing|Lets through|Miss|From the third miss|
|---|---|---|---|
|**Low arch** (**high arch**)|Small (and medium)|DAN! For 1.2 s he hangs in the empty picture frame above, his own portrait, in a new pose each time; then slides down before the arch, *vıjjj*|The frame spins like a revolving door: he slides down the far side|
|**Step**, 90 high|Medium up|*Küt!* He stays before it, the hump stays as a fold|Two folds make a ramp: up he rides|
|**Double step**, 135|Big, super|Same|Same|
|**Stairs**, 180, gap 3|Super, right to the door|Same|Same|
|**Crown**, medallion 1–3|A ride *ending* on it|Ridden over, it hops. The ride done, he scampers back to where that ride began|It flies in a high arc and lands over Rıfkı's unmoved eyes; the king rides on and gets it at the door: "Hoppala."|

Obstacles stand halfway between medallions (gap 1 precedes medallion 1) and test only the hump carrying him. One ride can miss two things. Any stop on the crown counts, even sliding from a frame. Crown rooms open with it boinging off his head to its medallion.

|Session|Round 1|Round 2|Round 3|Round 4|
|---|---|---|---|---|
|1|Hall|Low arch, gap 1|Step, gap 2|Low arch, gap 1; step, gap 3|
|2|Hall|High arch or double step|Stairs|Step, then low arch|
|3|Hall|Any arch or step|Pair|Pair|
|4+|Hall|Any arch or step, crown|Stairs, pairs by turns|Pair, crown|

Row 3 repeats until the child has once passed an arch unaided by the frame.

**Hall:** no obstacles, no crown. At the door the king *runs* back on odd-socked feet for more, at least once and until his fourth ride. A big ending on medallion 3 hangs him from the chandelier; the next wave, even a tap, takes him to the door.

**Pair:** low arch with either step, or high arch with double step; any order, any gaps.

**Shortest way:** breadth-first search over these rules, misses included, without merging (stairs: two bigs). Crown rooms take 2–3 rides in at least two sizes.

**Sugar lumps** (from session 3, rounds 2–4): Rıfkı's tray holds one per lift of the shortest way; each lift drops one into his glass, *cup*. If they last to the door, his bow tie whirls like a propeller, *vınnn*, face unchanged; next his moustache, then the tray.

**Moving on:** the view pans after 1 quiet second, 6 s at most; until then waves bounce him on the doorstep.

**The child's last muddle opens the next session.** Any wave sweeps the king out to round 1.

## 4. Touch → response

|Touch|Response|
|---|---|
|**Tap or sideways pull on tassel**|The king wriggles, tickled|
|**Too big, small or far**|The misses above|
|**Mashing**|Supers: glorious in the hall, elsewhere three jokes, then through|
|**King**|He points at the tassel|
|**Person, prop, frame, crown, door**|Hops, jingles, tilts, steams|
|**Anywhere else**|*Pof*, a dimple; the tassel jiggles|

The newest finger to move 15 px in the lift zone lifts; a resting thumb never blocks. Humps roll on beneath a hanging or running king.

## 5. Layout

||Landscape 1000×700|Portrait 700×1000|
|---|---|---|
|Carpet line|y 580|y 800|
|Tassel; lift zone|x 90; x 0–215, y 330–700|x 70; x 0–140, y 560–1000|
|Medallions|x 290/430/570/710/850|x 205/305/405/505/605|
|King; others|150×175; 120×190|130×150; 110×160|
|Door, Rıfkı in it|x 930, 130×230|x 645, 110×210|
|Arch opening, low; high|240; 285|215; 260|
|Frame, centre 75 above opening|140×140|130×130|
|Chandelier's edge|710, 230|505, 480|
|Stairs, four treads|x 630–830|x 450–600|
|**Finale:** king/guard/table/throne|x 300/460/610/760|x 205/325/435/545|
|King hovers|y 430|y 680|
|Things hover; touch|y 230; 120×120|y 490/340/490/340; 110×110|

Hall: harpist on medallion 1, props on 2 and 3. Elsewhere: guard by the obstacle, one prop. Arches hang from the ceiling; the king passes in front; beyond a step all stands higher.

At most eight touch zones; priority: lift zone, king, nearest. Top corners (130×130) stay empty.

## 6. Art

**Palette:** ruby `#A3162E`, hump hollow `#6E0C1F`, gold `#E9B44C`, ivory `#F7EFDF`, robe `#6FB7D6`, Rıfkı `#3C2A3E`, guard `#2F7F79`.

**Carpet:** 50-deep band, gold border, fat 90-long tassel. All eyes follow the hump.

**Kral Pofuduk:** round powder-blue robe, white fluff, short arms, curly beard, odd socks, springy crown.

**Uşak Rıfkı:** tall, tailcoat, red bow tie, half-closed eyes, ruler-straight moustache, tray with tea glass. *His face never changes.*

**Nöbetçi Dimdik:** a long rectangle, broom-like hat; hops without bending.

**Nağme Hanım:** small, gold harp taller than herself.

**Props:** peacock parachuting on its tail, *pırrr*; armour, *tangır tungur*; goldfish looping, *cumbul cumbul*.

## 7. Sound and spoken lines

**Effects:** *fırt* to FIRRRT, deeper by size; merging, a rising fifth; rides, a rising whistle. **Music:** pompous little court tune, plucks and flute.

|When|Line|
|---|---|
||**Tipi**|
|Start|"Tut halının ucunu, kaldır, bırak!" [Grab the carpet, lift, let go!]|
|Small|"Azıcık kaldır, yeter!" [A teeny lift will do!]|
|Medium|"Ne az ne çok, tam ortası!" [Not little, not lots, between!]|
|Big|"Kaldır kaldır, kocaman olsun!" [Lift, lift, make it huge!]|
|Super|"Bir tane yolla, hemen bir daha!" [Send one, quick, again!]|
|Crown|"Kralı tam tacın üstüne kondur!" [Land him right on the crown!]|
|Lumps|"Her hoppalaya bir şeker! Yetecek mi?" [One lump per hoppala! Enough?]|
|Flight|"Tut uçanı, koy istediğin yere!" [Catch a flyer, put it anywhere!]|
|Exit|"Doyduysan kapıyı kapatıver!" [If you're full, just shut the door!]|
||**Kral Pofuduk** (`man`: a delighted big baby)|
|Start|"Yürümeye üşendim!" [Too lazy to walk!]|
|Return|"Yine acıktım!" [Hungry again!]|
|Rides|"Hoppalaaa!" [Wheee!]|
|Hall|"Bir daha, bir daha!" [Again, again!]|
|Tap|"Gıdıklandım! Biraz daha!" [That tickles! More!]|
|Touched|"Beni değil, halıyı kaldır!" [Not me, the carpet!]|
|Chandelier|"Avize de pek rahatmış!" [Chandelier's comfy too!]|
|Frame|"Resimde ne güzel çıkmışım!" [Don't I look lovely in this!]|
|Step|"Popom basamağa tosladı!" [My bottom bonked the step!]|
|Crownless|"Taçsız kahvaltı mı olur?" [Breakfast without a crown?]|
|Arrivals|"Oh, hiç yorulmadım!" [Ahh, not tired at all!]|
|Table|"Uzanamıyorum ki!" [But I can't reach!]|
|Hovering|"İndir beni, çayım soğuyor!" [Down! My tea's cooling!]|
|Teapot|"Çaydanlık başımın tacı oldu!" [The teapot's my crown and darling!]|
|Egg|"Kafama yumurta kondu!" [Egg on my head!]|
|Simit|"Taktım simidimi, hadi denize!" [Ring on, off to the sea!]|
|Tablecloth|"Dürüm oldum!" [I'm a wrap!]|
|Exit|"Her sabah böyle kahvaltı isterim!" [Breakfast like this every morning!]|
||**Uşak Rıfkı** (`grandpa`, perfectly flat)|
|Hops|"Hoppala." [Here we go again.]|
|Run-back|"Hani yürümeye üşeniyordunuz, kralım?" [Weren't you too lazy, sire?]|
|Tea|"Soğumasın diye ben içiyorum, kralım." [Before it cools, sire.]|
|Reward|"Buyurun efendim, bu çay da size." [Here you are, this tea's yours.]|
||**Tile**|
||"Hoppala Kral! Kralı kahvaltıya uçur!" [Fly the king to breakfast!]|

New lines cut off old ones, but chatter never instructions.

## 8. Hints

**A room opens with the king's pose only.** Arch: he ducks, both hands on his crown (high arch: one). Step: he stretches a foot, gives up. Crown room: bareheaded, he points at it.

1. **First miss:** Tipi's line for the right lift, or the crown's. From now on, while the lift is right, the thing missed shines gold and the king beams.
2. **Second:** a ghost hand shows the lift until any touch.
3. **Third:** through he goes.

**The right lift** starts a shortest way, if possible without a miss; of several, the biggest. Hall: medium; finale: big.

**Idle 5 s:** pose, tassel jump. **Idle 9 s, or Tipi tapped:** line and ghost hand (no hand while a hump travels).

## 9. Payoffs

**Rooms (under 3 s).** The king takes all the credit; the guard salutes and topples over.

**Finale: the breakfast hall**
1. A perfect table: teapot, egg, giant simit, tablecloth. The king's short arm can't reach.
2. Small clinks the cups, medium hops the plates, big (or any third wave) is the BIGGEST. Music stops. The hump grows to 290. Whatever it reaches rises in slow motion and *stays up*: king, guard, table, and Rıfkı, sitting on nothing, catching the teapot's arc in his glass, *şıp*.
3. **The child arranges the muddle**, then **lifts or taps the tassel**: all crashes down, GÜM, *şangır şungur*, *pat pat pat*. Silence. The crown spins, settles on the teapot: *tınnn*.
4. *Hüüüp.* Rıfkı, on the throne, legs crossed, drinks the only perfect glass of tea.
5. Then step 2 works again, **as often as the child likes.** Left alone, nothing ends.

**Arranging.** Four things hover, shuffled at first, over four soft shadows: king, guard's hat, upturned table leg, throne's back. **Drag one** (it floats 40 above the finger), let go anywhere: it glides to the place nearest in x, swapping with what was there. **Tap it:** it somersaults to the next.

**The king wears his at once:** teapot as crown, egg on his head, simit round his middle, tablecloth wrapped tight (his whole body is its handle). He says its line after the tea. Elsewhere they perch or drape.

**Pace:** the tassel ignores the first second. After 2 untouched seconds (first flight) the ghost hand drags one to the king; after 6 he complains and the tassel sways; after 12 all sinks into place.

**The exit** is the hall door, far right, ajar, still, unlit. **Slide it sideways** 100 units: *gıcırt, küt*, the king's last line, celebration. Less only creaks. It works from the first sip, never in flight. After the second tea or 10 quiet seconds Tipi mentions it once, wing pointing.

**Sticker:** a teapot wearing the king's wobbly crown.

## 10. Replay and secrets

18 pair rooms, 55 crown rooms, 24 muddles.

**All three lump rooms exact:** Rıfkı offers the child a second glass. Tap it: *hüüüp*.

**Saved:** session count, first unaided arch, last muddle.

## 11. Tile icon

One huge gold-edged ruby hump on ivory; the king on top, odd socks in the air, crown flying off.

## 12. Edge cases and scope cuts

**Rotation, resize:** humps vanish, the king returns to his last medallion; all else stays.

**Lost pointer, or 4 s aloft:** a release. The home button ignores lifts ending on it.

**No sound:** poses, shine, steam and ghost hand carry every goal.

**The joke** is his laziness, never his shape.

**Leave out:** cloth simulation, meters. **Cut first:** sugar lumps.
