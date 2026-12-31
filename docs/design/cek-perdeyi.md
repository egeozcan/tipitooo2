# Çek Perdeyi! [Pull the Blind!]

`cek-perdeyi` · colour mixing · tile colour `#141A45`

## 1. Pitch

A night train waits, see-through coloured blinds over each lit window. The room obeys the light: blue fills it with sea; blue slid over yellow grows a jungle under your finger. Then the whole train crosses a bridge, glowing and singing as you left it.

**Core verb:** pull a blind down (and send it flying up again).

## 2. First 10 seconds

- **0 s** One huge lit window, crickets. Nuri Bey, in pyjamas and slippers, stands beside a drooping pot plant. A yellow and a blue tassel sway above.
- **1 s** The yellow blind dips 60 units and springs back, *boing*. "Perdeyi tut, aşağı çek!" A ghost hand drags down.
- **3 s** The child pulls; cloth follows, *tırtırtır*. Behind its edge Nuri Bey grows feelers, wings, a stripy bottom. Sliding that edge up and down is the toy.
- **6 s** Beehive, *vızzz*. The blue tassel jiggles.
- **9 s** Blue slides over yellow. Green appears under the finger, with a yellow strip left and a blue strip right. A monkey drops in; the plant shoots up.

## 3. Core loop and rounds

Four windows, then the bridge: about three minutes. A **wish prop**, never tinted, shows the colour it wants.

| Round | Opens with | Wish |
|---|---|---|
| 1 | only the two needed blinds, up | mix P1 (pulling everything is right) |
| 2 | three blinds, up | mix P2 |
| 3A | mix P3 already down | one colour of P3: send the other up |
| 3B | the blind *not* in P3 down | mix P3, via the dark |
| 3C (twins) | three blinds, up | lower bunk one colour of P3, upper bunk P3 |
| 4 | three blinds, up | none; the child decides |

P1–P3 are green, purple and orange, shuffled. Four of the five passengers appear, shuffled, never starting with last session's first. Session one is fixed: Nuri Bey first; green, purple, 3A. From session 2, round 3 is 3A or 3B at random; from session 3 the twins, if drawn, always take it as 3C.

**Wish granted:** no finger down, blinds settled 0.4 s, and the *fully lowered* blinds are exactly the wished set. Half-lowered blinds don't reach the prop. (3C's upper prop counts blinds at half or full.) Granted stays granted.

**Moving on:** a granted wish raises Mübeccel Hanım's flag. So do four different rooms without it, either twin's wish, or any settled blind in round 4. Play never advances until the child taps Mübeccel; the window is stored as left.

## 4. Touch → response

A blind rests **up**, **half** (at the passenger's belt) or **full**. Pull is a fraction of glass height.

| Touch | Response |
|---|---|
| Drag a tassel, or >30 units vertically on the glass | That column's (or the nearest) blind follows, keeping the finger offset |
| Release below 0.20 | Rolls up; tassel boings |
| Release 0.20–0.62 | Settles at half, *tık*: two rooms at once |
| Release above 0.62, or faster than 900 units/s downward | Falls to full, *tok* |
| Round 1 | No half stop: above 0.25 falls to full |
| Tap a lowered tassel (<14 units' movement), or tug a full blind further down | FIRRR! Up in 0.35 s, tassel whirling |
| First pull runs past the bottom | Stretches 45 units, springs back, stays down |
| Tap a raised tassel | Dips 120 units, bounces back; the third tap in 4 s brings it fully down |
| Unwished colour | That room's full party; prop stays hopeful |
| All blinds up again | Passenger blinks, puzzled, the last guest sitting tiny on their head for 1.5 s; *pıt*, gone |
| Tap passenger | Their own noise plus the room's big trick |
| Tap wish prop | Hops; its blinds jiggle; wish spoken |
| Tap Mübeccel, flag down | Tiny *fıt*; she points at the prop |
| Tap Mübeccel, flag up | Whistle; the train rolls on one window in 1.4 s, *tıkıdık* |
| Tap clock / wagon | Hands spin, *tik tak* / *dong* |
| Mashing / extra fingers / lost pointer | Reactions restart / ignored / counts as release |

A finger can always catch a moving blind.

## 5. Layout

The window is one group, 600 × 450 local units, origin at the glass's top left.

| Local item | Position |
|---|---|
| Roller box | y −44 to 0 |
| Blinds, 540 wide | red x 0–540, yellow 30–570, blue 60–600 (leaving pure-colour edge strips) |
| Tassels, hit 130 × 130 | x 110 red, 300 yellow, 490 blue; hang 95 below the hem |
| Belt line / half stop | y 215 |
| Passenger, hit 170 × 330 | centre x 350, y 75–425 |
| Rack / table | x 40–190, y 195 / y 330 |
| Wish prop, 110 × 110 | on the table; 3C's upper prop on the rack |
| Seat, suitcase | x 450–590, y 300–430 |

| Stage item | Landscape 1000 × 700 | Portrait 700 × 1000 |
|---|---|---|
| Window | scale 1, origin (200, 80) | scale 1.1, origin (20, 190) |
| Platform | y 645–700 | y 810–1000 |
| Mübeccel | (900, 565), hit 160 × 260 | (570, 900), hit 170 × 180 |
| Clock, r 58 | (95, 300) | (350, 72) |
| Bridge: locomotive | x 20–210 | x 10–130 |
| Bridge: windows | x 300, 480, 660, 840; y 260; scale 0.25; hit 170 × 150 | x 200, 335, 470, 605; y 430; scale 0.21; hit 132 × 150 |
| River | y 480–700 | y 650–1000 |

Both top corners (130 × 130) stay empty.

## 6. Art

Muted outside: sky `#0B1030`, wagon `#1B2350`, cream stripe `#F6E7C4`, platform `#2A2F5E`, brass `#E0B15A`. Window light spills onto the platform at 35%.

| Blinds | Light / silhouette | Room | Above belt · below belt | Guest | Big trick |
|---|---|---|---|---|---|
| none | `#FFF1CF` / full colour | lamplit compartment | own clothes | – | shrug |
| red | `#E9282D` / `#6E0A1C` | floor is lava | fire helmet · steaming feet | flame | three hot hops |
| yellow | `#FFD21F` / `#7A4E00` | beehive | feelers, wings · stripes | bee | loop-the-loop |
| blue | `#2A78F0` / `#0A2A75` | underwater | snorkel · flippers | fish | swims past the rack |
| red + yellow | `#FF7F1E` / `#7C2D00` | desert | knotted hanky · bare feet | camel in the corridor | wilts, pops up |
| yellow + blue | `#22A94E` / `#06472A` | jungle | leaf crown · leaf skirt | monkey | swings on a vine |
| red + blue | `#8A35CC` / `#2F0E57` | disco | star glasses · huge shoes | mirror ball with a face | spin and pose |
| all | `#1D1B40` / `#0D0C22` | dark | asleep upright | cat: two blinking eyes on the rack | snore bubble pops |

**Rendering.** Draw eight room groups (none, singles, pairs, all, in that order), each clipped to the *intersection rectangle* of its blinds (height of the shortest). Use these colours, **not** multiply blending, which makes red + yellow red and red + blue mud. Hems are 10-unit pure-colour bars. Decor stays within x 70–530, keeping edge strips clean.

**Passengers** share one jointed paper doll (round head, bean body, four limbs) plus a signature object. Each room outfit is drawn once and attaches at head, back, hips and feet. In coloured light the doll becomes a silhouette with pale dot eyes and mid-tone cheeks. Idle motion stays within ±14 units so half-and-half bodies join at the belt; there, big tricks become a squash.

- **Nuri Bey:** striped pyjamas, moustache; slippers go *şap şap*.
- **Fikret Abi:** enormous tuba; it blows out tiny guests.
- **Müjgân Teyze:** bun, never smiles; irons the room's guest flat.
- **Ece and Efe:** half-size, one bunk above the belt line, one below.
- **Defne:** baby in a cot, rattle; Dede asleep under a newspaper. In the dark she giggles.

**Mübeccel Hanım:** tall navy bell shape, brass buttons, whistle, cream flag. **Tassels** differ in shape: red ball, yellow bell, blue drop.

**Wish props:** green plant droops → flowers; purple shoes twitch → dance; orange toy camel shivers → trots; blue paper boat on its side → floats; red teapot frosted → whistles; yellow honey jar empty → fills.

## 7. Sound and spoken lines

**Effects:** ratcheting pull (falling pitch), FIRRR (rising flutter), *boing* (one pitch per blind), *çıt* for the dark, whistle, brakes.

**Music:** one 16-step loop, 100 BPM, C pentatonic. Each room plays one part, crossfading in 0.2 s; half rooms alternate parts by bar. Lamplight: soft vibraphone. Lava: low drum, bubble pops. Hive: buzzy reed. Sea: rising marimba. Desert: lazy plucked string. Jungle: woodblocks, chirps. Disco: octave bass, hi-hat. Dark: snore in, whistle out. The bridge adds *tı-kı-dık* wheels.

**Lines** play singly, 3 s apart; clashes drop the less important (order: success, instruction, wish, room, passenger). A mix line plays when a mix first appears or is granted; its room line waits for the next appearance.

*Selector*
- "Çek Perdeyi! İçeride neler oluyor?" [What's going on in there?]

*Instructions*
- "Perdeyi tut, aşağı çek!" [Grab the blind, pull down!]
- "Bir perde daha çek bakalım!" [Pull one more, let's see!]
- "Püsküle dokun, perde fırlasın!" [Tap the tassel, let it fly!]
- "Bu pencere senin, istediğini yap!" [Your window, do as you like!]
- "Hazırsan Mübeccel Hanım'a dokun!" [Ready? Tap Mübeccel Hanım!]

*Wishes*
- "Çiçeğin boynu bükük, yeşil ışık istiyor!" [The flower's drooping: green light!]
- "Pabuçlar kıpır kıpır, mor ışık istiyor!" [The shoes are fidgety: purple!]
- "Deve üşümüş, turuncu ışık istiyor!" [The camel's cold: orange!]
- "Gemi karaya oturmuş, mavi ışık istiyor!" [The boat's aground: blue!]
- "Çay soğumuş, kırmızı ışık istiyor!" [The tea's gone cold: red!]
- "Bal bitmiş, sarı ışık istiyor!" [The honey's run out: yellow!]
- "Ece'yle Efe iki ayrı ışık istiyor!" [They want two different lights!]

*Success*
- "Sarıyla mavi karıştı, yeşil oldu!" [Yellow and blue mixed: green!]
- "Kırmızıyla sarı karıştı, turuncu oldu!" [Red and yellow: orange!]
- "Kırmızıyla mavi karıştı, mor oldu!" [Red and blue: purple!]
- "Tam istediği ışık buydu!" [Exactly the light it wanted!]

*Rooms*
- "Eyvah, yerler lav oldu!" [Uh-oh, the floor's lava!]
- "Vızır vızır, her yer arı!" [Buzz buzz, bees everywhere!]
- "Aaa, vagona deniz dolmuş!" [The carriage is full of sea!]
- "Koridorda deve var, deve!" [Camel in the corridor!]
- "Orman olmuş burası, maymuna bak!" [It's a jungle, see the monkey!]
- "Işıklar mor, haydi dansa!" [Purple lights, let's dance!]
- "Şşt, karanlıkta kim göz kırptı?" [Shh, who winked in the dark?]
- "Üstü başka, altı başka!" [One thing on top, another below!]
- "Ne oldu şimdi, rüya mıydı?" [Was that a dream?] (all blinds up)

*Passengers, first tap*
- "Nuri Bey terliksiz yola çıkmaz!" [Never travels without slippers!]
- "Fikret Abi tubasız adım atmaz!" [Not a step without his tuba!]
- "Müjgân Teyze gece gündüz ütü yapar!" [She irons day and night!]
- "Ece'yle Efe yine yatak değiştirmiş!" [They've swapped beds again!]
- "Defne bebeğin hiç uykusu yok!" [Baby Defne isn't sleepy!]

*Bridge*
- "Tren kalkıyor, sıkı tutunun!" [Train's leaving, hold tight!]
- "Bak, bütün ışıkları sen yaktın!" [You lit all those lights!]
- "Pencerelere dokun, şarkı söylesinler!" [Touch the windows, they'll sing!]
- "Bak, geçen seferki trenin de geliyor!" [Your last train's coming too!]
- "Kaçak yolcu bulundu: bir kedi!" [Stowaway found: a cat!]
- "İyi yolculuklar!" [Have a good journey!]

## 8. Hints

The next useful move: (1) flag up → tap Mübeccel; (2) unwanted full blind → tap its tassel; (3) wanted blind not full → drag it down (3C's second colour: to the belt); (4) round 4 → drag any blind.

- **6 s idle:** the target jiggles and its line plays (twice per window at most).
- **12 s idle:** ghost hand, every 12 s.
- **Tipi tapped:** both at once.

## 9. Payoffs

**Round:** the prop turns happy, the passenger does the big trick, the flag snaps up. Two seconds, blinds never locked. Both twins at once: encore.

**Session:** at round 4's whistle the camera pulls back and the train rolls left onto a high moonlit bridge. Windows light up one by one, each adding its part until the train is one tune. Guests lean out: camel chewing, monkey dangling, fish leaping to the river and back. Reflections are swaying blocks of light; smoke takes each window's colour in turn. Tap a window: big trick and solo. Locomotive: *düüüt*. River: *cup*. It ends 6 s after the last tap (20–45 s in all), the train curving away into coloured dots, then the shared celebration.

**Sticker:** the camel looking out of an orange train window.

## 10. Replay, secrets, saving

- **Half-and-half rooms:** 19 combinations, like a disco head on flippers.
- **The stowaway** cat shows only in the dark. Leave a window dark and she rides the roof, purring in time.
- **Your last train** passes on a far viaduct, lit as you left it (from session 2).

**Saved:** session count, first passenger, last train (four passengers, three blind positions each).

## 11. Tile icon

A big train window on midnight blue: yellow cloth left, blue right, green where they cross, a monkey silhouette swinging in it. Two fat tassels below.

## 12. Edge cases and scope cuts

- Rotating the device moves the window group, keeps state, releases a held blind.
- No voice: prop colour, jiggles and ghost hand suffice.
- Disco dots glide; no strobing. The dark is comic, never silent.
- Hide empty room groups; cap particles at 40; reuse the renderer on the bridge.
- Repeated rooms on the bridge play two steps apart, as a round.
- **Leave out:** extra colours or shades, per-passenger outfits, quizzes, score, discovery album, drawing on glass, a bedtime ending.
- **If time is short, cut in order:** last train, 3C, tuba guests.
