# Hoppala Kral! [Whoopsy-Daisy, King!]

`hoppala-kral` · gentle action and timing · 4 rooms and an open-ended finale, about 3 minutes

## 1. Pitch

King Pofuduk can't be bothered to walk to breakfast. The child lifts the end of his endless carpet and lets go: FIRT! A hump surfs him off on his bottom while everything else hops.

**Core verb: lift the carpet and let go.** The child chooses how big and watches it travel, never moving the king by hand.

## 2. First 10 seconds

- **0 s** The king sits on his ruby carpet, tummy going *gurrr*. Steam curls from the far door; the carpet's tassel wobbles. Input is live.
- **0.3 s** "Yürümeye üşendim!"
- **1.6 s** "Halının ucunu kaldır, bırak!" A ghost hand shows it (session 1 only).
- **By 5 s** The child lifts: *gıcırt*, the carpet swells, the king's eyes grow. Release: FIRT!
- **6 s** "Hoppalaaa!" He surfs past the harpist, *plinggg*. In the doorway Butler Rıfkı hops, face unmoved: "Hoppala."

## 3. Core loop and rounds

### Waves and rides

**Lift → let go → wait → ride.**

| Size | Finger travel | Hump height | Carries him |
|---|---|---|---|
| Tap | under 20 px | 15 | a tickle |
| **Small** | 20–100 px | 45 | 1 medallion |
| **Medium** | 100–170 px | 90 | 2 |
| **Big** | 170 px up | 135 | 3 |
| **Super** (merged) | – | 180 | 4 |

- CSS pixels: the full 220 is 35–40 mm on phone and tablet (clamp to 200–420 stage units, scaling the bands).
- The carpet end follows the finger. The hump swells at the hand in clear gulps, one *gıcırt* per size, at its **true height**, comparable with a step or arch.
- **Release:** the finger's highest point counts, so flicks work; if it came down 15 px or more, the height at release.
- Five gold **medallions** lie on the carpet: 0 is the start, 4 the door. The hump scoops the king up, sets him down on a medallion and rolls on.
- **Merging:** a wave let go within 2 s of the last, while he still awaits or rides that one, races up and swallows it, *puf*. Sizes add up, to 4 at most, and his ride grows to match.
- Everything sits at the wave's height, tilts with it (15° at most) and is tossed 0.4 × height more. Shape cos², half-width 90 + 0.4 × height, 220 units/s (portrait: half-width × 0.7, 155 units/s).

### Obstacles

They stand halfway between medallions: gap 1 between 0 and 1, up to gap 3. Only the hump carrying him is tested, as he gets there.

| Obstacle | Lets through | Otherwise |
|---|---|---|
| **Low arch** | Small | POK! Into the picture frame, then down to the medallion before it |
| **High arch** | Small, medium | Same |
| **Step**, 90 high | Medium and up | *Küt!* He stays before it; the hump stays as a fold |
| **Double step**, 135 | Big, super | Same |
| **Stairs**, 180, gap 3 | Super, right to the door | Same |

Two folds make a ramp for any lifted wave.

**Crown rooms:** the crown lies on medallion 1, 2 or 3 and he must *stop* there. Ridden over, it just hops. At the door without it he scampers back to the start.

### Rounds

| Session | Round 1 | Round 2 | Round 3 | Round 4 |
|---|---|---|---|---|
| 1 | Hall | Low arch, gap 1 | Step, gap 2 | Low arch, gap 1; step, gap 3 |
| 2 | Hall | High arch or double step | Stairs | Step, then low arch |
| 3 | Hall | Any arch or step | A pair | A pair |
| 4+ | Hall with crown | Any arch or step | Stairs, pairs by turns | A pair with crown |

- **Hall:** no obstacles. At the door the king shouts "Bir daha, bir daha!", *runs* back to the start on odd-socked feet and plops down: once at least, and until he has had four rides. In the crown hall, only if the crown is missing.
- **Pairs:** low arch + step, low arch + double step, high arch + double step, any order, any gaps: 18 rooms. The shortest way is 2–3 rides, always in two sizes. Repeating big or super never passes without the guard's help (section 4); repeating small takes six rides.
- **Crown pairs:** the 42 that a breadth-first search solves in 2–4 rides, in at least two sizes, without running back. Last session's rooms are not dealt again.
- **Sugar lumps** (from session 3, rounds 2–4): Rıfkı's tray holds one lump per ride of the shortest way. Each ride, one plops into his glass, *cup*. If the king arrives on the last one, part of Rıfkı spins like a propeller, *vınnn*, face unchanged: bow tie, moustache, then tray. If not, nobody minds. Running back refills the tray.
- **Moving on:** the view pans (0.9 s) once the carpet has lain flat and untouched for 1 s, or after 6 s. Until then waves bounce him on the doorstep.

**From session 2 the game opens on the child's last muddle:** "Yine acıktım!" The first wave, even a tap, sweeps him out to round 1. Rıfkı keeps the throne: "Siz bir tur atın, kralım."

## 4. Touch → response

| Touch | Response |
|---|---|
| **Tap or sideways pull on tassel** | "Gıdıklandım! Biraz daha!" He wriggles on; the third in a row counts as a small ride, but never passes an obstacle. |
| **Too big for an arch** | POK! He is his own portrait, posing anew each time (noble, tongue out, upside down): "Resmim ne güzel çıkmış!" After 1.2 s he slides down, *vıjjj*. |
| **Fourth POK at one arch** | Every second ride from now on, the guard topples like a plank, presses the hump small, and through they go. In between, the frame stays reachable. |
| **Too small for a step** | "Popom basamağa değdi!" and a fold |
| **Big, ending on the hall's medallion 3** | He grabs the chandelier: "Avize de pek rahatmış!" The next wave, even a tap, takes him to the door. (The hall's crown 3 hangs up here.) A super just spins it. |
| **Mashing** | Waves merge into supers: glorious in the hall, POK after POK at an arch |
| **Tap or drag king** | He points at the tassel: "Beni değil, halıyı kaldır!" |
| **Person, prop, frame, door** | Hops, jingles, tilts or puffs steam |
| **Anywhere else** | *Pof*, a dimple in the carpet; the tassel jiggles |

The newest finger to move 15 px in the lift zone lifts; a resting thumb never blocks. The home button ignores lifts ending on it.

## 5. Layout

| | Landscape 1000×700 | Portrait 700×1000 |
|---|---|---|
| Carpet line | y 580 | y 800 |
| Tassel; lift zone | x 90; x 0–215, y 330–700 | x 70; x 0–140, y 560–1000 |
| Medallions 0–4 | x 290, 430, 570, 710, 850 | x 205, 305, 405, 505, 605 |
| King, seated | 150×175 | 130×150 |
| Others: size and touch | 120×190 | 110×160 |
| Door, Rıfkı in it | x 930, 130×230 | x 645, 110×210 |
| Arch opening, low; high | 240; 285 | 215; 260 |
| Frame, centre 75 above opening | 140×140 | 130×130 |
| Chandelier, lower edge | (710, 230) | (505, 480) |
| Stairs, four treads | x 630–830 | x 450–600 |
| **Finale:** king, guard, table, throne | x 300, 460, 610, 760 | x 205, 325, 435, 545 |
| King hovers | centre y 430 | centre y 680 |
| Things hover; touch | y 230; 120×120 | y 490, 340, 490, 340; 110×110 |

- Hall: harpist on medallion 1, props on 2 and 3. Elsewhere: guard under the arch, one prop on a free medallion.
- An arch is a slab of wall hanging from the ceiling. The king passes in front of everyone. Beyond a step all stands higher.
- At most eight touch zones; overlaps go to the lift zone, then the king, then the nearest. Top corners (130×130) stay empty.

## 6. Art

**Palette:** ruby `#A3162E`, light ruby `#C42A42`, hollow under a hump `#6E0C1F`, gold `#E9B44C`, old gold `#B97F1F`, walls `#F7EFDF`, panels `#EBDCC0`, floor `#D9C3A0`, king's robe `#6FB7D6`, fleece `#FFFFFF`, Rıfkı `#3C2A3E`, guard `#2F7F79`, harpist `#6E9B4E`, cheeks `#F29A8E`.

- **Carpet:** a 50-deep ruby band following the curve, gold border and medallions, dark hollow, one fat 90-long tassel. Behind it, calm ivory panels.
- **Kral Pofuduk:** round powder-blue robe, fluffy trim, short arms, curly beard, odd socks, crown on a spring, half a beat late.
- **Uşak Rıfkı:** tall, narrow, tailcoat, red bow tie, half-closed eyes, ruler-straight moustache, tray with slim-waisted tea glass. *His face never changes.*
- **Nöbetçi Dimdik:** a long rectangle, hat like an upturned broom; hops without bending.
- **Nağme Hanım:** small, high bun, gold harp taller than herself.

**Props in the air:** peacock parachuting on its tail, *fırrt* · armour, helmet landing on one foot, *tangır tungur* · goldfish looping, *şlop*.

**Key animations:** scoop (squash 0.1 s, legs up, beard streaming); slide-off (two bottom bounces); run-back (1.2 s, robe hitched up, hopping over humps). All eyes follow the hump.

## 7. Sound and spoken lines

**Effects:** a cloth zip with a thump, *fırt*, FIRT or FIRRRT by size. Humps: brushed noise, deeper when taller; small plucks one harp string, super all. Merging: rising fifth. Rides: rising whistle; "Hoppalaaa!" at most every 5 s.

**Music:** pompous little court tune, plucks and flute, 96 bpm, harp in key.

**Tipi**
- "Halının ucunu kaldır, bırak!" [Lift the carpet's end, let go!]
- "Bekle, dalga yolda!" [Wait, the wave's coming!]
- "Aaa, burası alçacıkmış!" [Ooh, it's low in here!]
- "Aaa, koca bir basamak!" [Ooh, a great big step!]
- "Merdiven! Tek dalga yetmez ki!" [Stairs! One wave won't do!]
- "Bu sefer azıcık kaldır!" [Just a teeny lift this time!]
- "Ne az, ne çok, tam ortası!" [Not little, not lots, right between!]
- "Kocaman kaldır bakalım!" [Go on, a huge lift!]
- "Bir tane yolla, hemen bir tane daha!" [Send one, then another quick!]
- "Tacın tam üstünde dursun!" [Let him stop right on the crown!]
- "Her dalgaya bir şeker. Yeter mi?" [One lump per wave. Will they last?] (first lumps)
- "Şekerler tam yetti!" [Just enough sugar!] (last lump)
- "Kaldır, kaldır, taa tepeye kadar!" [Lift, lift, right to the top!] (finale)
- "Uçanları istediğin yere koy!" [Put the flying things where you like!]
- "Doyduysan kapıyı kapat!" [If you're full, shut the door!] (*doymak*: be full, have had enough)

**Kral Pofuduk** (`man`: a delighted big baby)
- "Yürümeye üşendim!" [Can't be bothered to walk!]
- "Yine acıktım!" [I'm hungry again!]
- "Hoppalaaa!" [Wheee!]
- "Bir daha, bir daha!" [Again, again!]
- "Gıdıklandım! Biraz daha!" [That tickles! A bit more!]
- "Beni değil, halıyı kaldır!" [Not me, lift the carpet!]
- "Avize de pek rahatmış!" [The chandelier's comfy too!]
- "Resmim ne güzel çıkmış!" [What a lovely picture of me!]
- "Popom basamağa değdi!" [My bottom bumped the step!]
- "Tacım orada kalmış!" [My crown's been left over there!] (crown room)
- "Taçsız kahvaltı mı olur?" [Breakfast without a crown?] (runs back)
- "Oh, hiç yorulmadım!" [Ahh, not one bit tired!] (arrivals)
- "Basamağı kendim çıktım!" [I climbed it all by myself!] (after a step)
- "Uzanamıyorum ki!" [But I can't reach!]
- "İndir beni, çayım soğuyor!" [Get me down, my tea's going cold!]
- "Çaydanlık başıma taç oldu!" [The teapot's my crown now!]
- "Kafama yumurta kondu!" [An egg landed on my head!]
- "Simidimi taktım, yüzmeye gidiyorum!" [Ring on, off for a swim!] (*simit*: bread ring, swimming ring)
- "Dürüm oldum!" [I'm a wrap!] (tablecloth)
- "Bunu her sabah yapalım!" [Let's do this every morning!]

**Uşak Rıfkı** (`grandpa`: perfectly flat)
- "Hoppala." [Here we go again.]
- "Hani yürümeye üşeniyordunuz, kralım?" [Weren't you too lazy to walk, sire?] (first run-back)
- "Siz bir tur atın, kralım." [Do take a stroll, sire.]
- "Kahvaltı hazır, kralım." [Breakfast is served, sire.] (finale)
- "Soğumasın diye ben içiyorum, kralım." [Drinking it before it cools, sire.]
- "Bu çay da size, efendim." [And this tea is for you.] (to the child)

**Nöbetçi Dimdik** (`giant`: clipped): "Nöbetteyim, kımıldamam!" [On duty, I never budge!] (mid-air)

**Nağme Hanım** (`woman`: offended artist): "Bunu ben çalmadım!" [I didn't play that!]

*Selector tile:* "Hoppala Kral! Kralı kahvaltıya uçur!" [Fly the king to breakfast!]

New lines cut off old ones; instructions win over chatter.

## 8. Hints

**A room opens with the king's pose only.** Low arch: he ducks, both hands on his crown. High arch: one hand. Step: he cranes up, stretches a foot, gives up. Crown: bareheaded, he points at it. Tipi remarks on an obstacle only the first time ever. No hand, no light: the first try is the child's own.

**Help follows a miss** (a POK, a *küt*, running back crownless), counted per obstacle:
1. **First:** Tipi's line for the size that works. From now on, while the lift is right, the arch rim, step edge or crown shines gold, far from the finger, and the king beams. That size also holds 35 px longer, creaking.
2. **Second, or two taps in a row at an obstacle:** the ghost hand shows the lift. Any touch clears it.

"The size that works": search without merging and take the biggest lift that starts a shortest way; medium in the hall, two quick bigs on the stairs.

- **Idle 5 s:** the king repeats his pose, the tassel jumps. **Idle 9 s, or Tipi tapped:** line and ghost hand.
- **While a hump travels:** no hand; Tipi says "Bekle, dalga yolda!"

## 9. Payoffs

**Rooms (under 3 s).** The king takes all the credit; the guard salutes and tips over.

**Finale: the breakfast hall**
1. A perfect table: teapot, egg, giant simit, tablecloth. The king stretches one short arm: "Uzanamıyorum ki!"
2. Small clinks the cups, medium hops the plates, big (or any third wave) makes the BIGGEST.
3. Music stops. The hump grows to 290 as it rolls (260 units/s). Whatever it reaches rises in slow motion and *stays up*: king, guard, table, and Rıfkı, sitting on nothing, catching the teapot's arc in his glass: *şıp*.
4. **The child arranges the muddle** (below).
5. **Lifting or tapping the tassel** brings it all down in 0.4 s: GÜM, *şangır*, *pat pat pat*. Silence. The crown spins and settles: *tınnn*.
6. *Hüüüp.* Rıfkı, on the throne, legs crossed, drinks the only perfect glass of tea: "Soğumasın diye ben içiyorum, kralım."
7. From the sip on, **every big wave lifts the muddle again, as often as the child likes.** Left alone, nothing ends; the king snoozes.

**Arranging.** Four things hover over four places, each marked by a soft shadow: the king, the guard's hat, the upturned table leg, the throne's back. They lean towards the finger.
- **Drag a thing** (it floats 40 above the finger): let go anywhere and it glides to the place nearest in x; whatever was there swaps over with a harp note. **Tap it:** it somersaults to the next place.
- **The king wears what he gets, at once:** teapot as crown, egg on his head, simit round his middle, tablecloth wrapped tight. He says its line after the tea. Elsewhere they perch, ring or drape, never over Rıfkı's face.
- **The crown** lands on whatever was moved last, or else the teapot.
- **Pace:** the tassel ignores the first second, so mashing cannot spoil the view. Untouched for 2 s (first flight only), the ghost hand drags the teapot; for 6 s, "İndir beni, çayım soğuyor!" and the tassel sways; for 12 s, all sinks gently into place.

**The exit** is the hall door at the far right, ajar, still and unlit. **Slide it sideways** 100 units: *gıcırt, küt*. From behind it, "Bunu her sabah yapalım!", then celebration. Let go early and it swings open; a tap only creaks. It works from the first sip, never in flight. Tipi mentions it once, after the second tea or 10 quiet seconds, without a ghost hand.

**Sticker:** a round teapot wearing the king's wobbly crown.

## 10. Replay and secrets

- 24 muddles, each opening the next session.
- **All three lump rooms exact:** Rıfkı holds out a second glass, to the child. Tap it: *hüüüp*.

**Saved:** session count, muddle and crown (after every crash), last rooms.

## 11. Tile icon

On ivory, one huge gold-edged ruby hump; the king on top, arms and odd socks in the air, crown flying off.

## 12. Edge cases and scope cuts

- **Rotation, resize:** humps vanish, the king returns to his last medallion; folds, lumps, flight and muddle stay.
- **Lost pointer, or held up 4 s:** a release. **No sound:** poses, shine, steam and ghost hand carry every goal.
- **The joke** is his laziness, never his roundness.
- **Leave out:** cloth simulation, in-between ride lengths, collisions, meters, spoken counting, an album.
- **Cut first:** extra poses, sugar lumps. **Never cut:** the visible wait, frame, folds, run-back, Rıfkı's face, slow-motion breakfast.
