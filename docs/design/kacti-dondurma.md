# Kaçtı Dondurma! [The Ice Cream Got Away!]

`kacti-dondurma` · tracing and pre-writing hand control · about 2½ minutes

## 1. Pitch

The child is the teasing ice-cream seller. Steer the cone along a ribbon sewn with bells; the customer chases it, always a moment late, and pinches their own nose. Every trick is a pre-writing stroke; every customer gets their ice cream.

**Core verb:** steer (one drag along a path).

## 2. First 10 seconds

- **0 s** Paddle knocks: tak tak. A customer already stands at the counter. A cone wobbles at the left; a straight ribbon runs right, under the customer's nose, to a big brass bell. Input is live.
- **1 s** Tipi: "Dondurmayı kaçır bakalım!" A ghost hand slides along the ribbon and vanishes at any touch.
- **2–6 s** The child drags. Bells ting; the customer grabs air: "aaa!"
- **7 s** Big bell: DANNN. The customer pinches their own nose: bip! The next ribbon unrolls.

## 3. Core loop and rounds

Ribbon unrolls → steer → big bell → nose pinch → customer gets the cone → next customer. Never more than 3 s without something to steer.

Paths use a unit box (u left–right, v top–bottom) mapped onto the path area in section 5. All run left to right; loops turn anticlockwise, as in handwriting. Bells sit evenly from start to end, so zigzag corners always ring.

| Round | New idea | Path | Bells |
|---|---|---|---|
| 1 | swoosh, two tricks | (0,.75)→(1,.75); then a slant, (0,1)→(1,.25) or (0,.25)→(1,1) | 4, 3 |
| 2 | over the head, two tricks | arch (0,1)–(.5,0)–(1,1); then two humps, peaks (.25,.2) and (.75,.2), valley (.5,1) | 7, 7 |
| 3 | zigzag past both hands | easy: (0,1)(.33,0)(.67,1)(1,0). Hard: six strokes | 7 |
| 4 | the dizzy one | loop: along v=.9, once round a circle of radius 130 resting on that line at u=.5, on to (1,.9). Hard: two loops, radius 90, u=.3 and .7. Spiral: 1¾ turns inward from (0,.6), outer radii half the box × 170, ending on the nose (.5,.6) instead of a big bell. Or the child's saved trick | 7 |
| 5 | no path: invent one | whole stage | 7, hanging from the awning |

**A trick completes** when the cone is within 60 units of the path's end; it glides the rest. Rounds 1–4 end when the customer has the cone. A loop's exit ribbon stays rolled up until half the loop is done, so it cannot be skipped.

**Round 5.** The five named customers squeeze together behind Bebek Ponçik's pram. All heads follow the cone, each 80 ms after its neighbour, so movement ripples through the queue. Ponçik only watches, sucking her dummy. Every 260 units of travel (at most once per 1.3 s) the nearest bell swings and rings the next note. After the sixth note, or 25 s without touch, comes the finale (section 9).

**The tune.** Six seven-note phrases run through the session: phrase 1 is split over round 1, phrases 2–3 fill round 2, then one per round. A careful hand plays the tune; a swipe smears it. The last note is withheld for the finale. One tune per session (dot above = octave up, mid-dot = withheld note):
- "Daha dün annemizin": CCGGAAG FFEEDDC GGFFEED GGFFEED CCGGAAG FFEEDD·C
- Lemon tune: EGGAGED DEEGEDC GAAĊAGE GAAĊAGD EGGAGED DEEGED·C
- Dizzy tune: AĊBAG♯AE AĊBAG♯BA ĊĊḊĖḊĊB ĊĊḊĖḊĊB AĊBAG♯AE AĊBAG♯B·A

**Randomised:** customer order (couple never first), slant direction, tune, three of five flavours, pram side, finale bounce route.

**Hidden level (saved, starts at 0):** 0 easy paths; 1 adds the spiral and saved trick; 2 adds hard paths. A session with at most one catch raises it by one; four or more lower it by one.

## 4. Touch → response

Fast drags are processed in steps of at most 20 units. The nearest path point is searched only from 200 units behind to 140 ahead of the cone, measured along the path, so crossings never confuse it and corners can be rounded, not skipped.

| Touch | Response |
|---|---|
| Finger lands within 110 of the cone, or slides within 90 | Picked up without a jump; offset eases out in 0.2 s. Finger sits on the paddle head, scoop visible above it |
| Drag within 60 of the path | Cone runs exactly on the ribbon, bells ting, customer's hand stays at least 90 units away |
| 60–120 off | Cone leans up to 36 units towards the finger, bells rattle softly, customer's eyes widen: almost! |
| Over 120 off for 0.15 s | **Catch.** Customer leaps, plucks the cone, takes one enormous lick (şlap!) and beams. Next customer, fresh cone, same stroke |
| Second catch on the same stroke | Next ribbon is 110 wide (not 70), tolerance 170, ghost hand repeats |
| Third catch | On to the next stroke, equally cheerful |
| Dragging backwards | Allowed: customer whips round, bells ring in reverse |
| Stopping or lifting off | Cone waits, wobbling. Customer tiptoes closer and after 2 s snaps at air: stop-and-go *is* teasing |
| Tap on cone | Jumps 30 units (cup!) and lands back; customer snatches air |
| Tap on ribbon | Ripple runs towards the cone; nearest bell tings |
| Tap on customer | Nose goes bip, giggle |
| Kâmil Usta / churn / big bell | Moustache wiggle / küt küt / DANNN |
| Flavour tub | Löp! The cone changes to that flavour, spoken aloud |
| Awning, street | Bells shiver |
| Mashing | Every tap answers; at most one sound per 0.12 s, no queued speech |

The cone wins overlapping touches. A touch beginning on scenery is released after its reaction, so a resting palm never blocks steering.

## 5. Layout

Seen from behind the counter; positions are centres. The awning passes behind the two reserved 130×130 corners.

| | Landscape 1000×700 | Portrait 700×1000 |
|---|---|---|
| Awning | y 0–70 | y 0–100 |
| Path area | x 230–770, y 190–480 | x 120–580, y 230–640 |
| Customer | x 500, head y 350, radius 72, body 210 wide | x 350, head y 465, radius 85, body 240 wide |
| Big bell, 120×130 | path end | path end |
| Kâmil Usta | (95, 420), 170×330 | (95, 830), 170×260 |
| Churn | (905, 500), 150×180 | (610, 740), 150×130 |
| Counter | y 590–700 | y 800–1000 |
| Three tubs, 130×110 | x 330, 500, 670, y 645 | x 290, 435, 580, y 905 |
| Round 5 heads, radius 55 | x 270–730, every 115, y 330/390 | y 400: x 200, 350, 500; y 530: x 275, 425 |
| Round 5 bells; cone start | x 200–800, y 130–200; (500, 250) | x 110–590, y 180–260; (350, 320) |
| Pram, 200×170 | (370 or 630, 510) | (230 or 470, 700) |

## 6. Art

**Palette:** lemon `#FFE14A`, vanilla `#FFF6DC`, hot white `#FFFDF4`, pavement `#F3DDA8`, warm shade `#E0B85C`, cherry `#D7263D`, brass `#C9962E`, brass shine `#F0C75A`. Customers: navy `#3F4A7A`, orange `#E4572E`, turquoise `#2AA6A1`, charcoal `#3B3A40`; varied skin tones.

- **Background:** white-hot street, vanilla housefronts, short noon shadows.
- **Cone (90×130):** waffle triangle, one round scoop with a drip. It tilts with the path and goes upside down in loops; sticky, it never falls.
- **Paddle:** long wooden rod sliding up from below the frame, flat round end.
- **Ribbon:** vanilla, cherry edges, cherry dashes pointing forwards; dashes behind the cone fade. It rolls up after the trick; nothing stays in the air.
- **Customer rig (shared):** rounded-trapezoid body, circle head, moving pupils, round nose, arms of **fixed length** (105+95), mitten hands. To reach, the body moves ±150, leans ±18°, hops up to 60. Delays behind the cone: eyes 0, head 0.15 s, hand 0.35 s, body 0.5 s.
- **Kâmil Usta:** round belly, cherry waistcoat, small cap, huge moustache of two tapered curves. It starts drooping and curls one more turn per round: the progress display.
- **Bebek Ponçik:** big round head, one curl, dummy, lemon pram.

| Customer | How they miss |
|---|---|
| Nezaket Öğretmen (navy, bun, glasses) | Pretends not to care; two dainty fingers, glasses slip |
| İtfaiyeci Alev Abla ("Alev" means flame) | Springs up; helmet drops over her eyes |
| Gelin ile Damat (white, charcoal) | Grab each other: bow tie, veil, finally each other's nose |
| Pazu Necati (turquoise vest, tiny head) | Biceps bounce; hugs himself |
| Spares after catches: Şükran Teyze (sun hat), Karpuzlu Amca (watermelon under one arm) | Nose pinch only |

If the queue runs out, a served customer returns for more.

**Key animations:** nose pinch (squash, crossed eyes, 0.6 s); one spin per loop, then a 2 s stagger; a dab of ice cream on the nose after the spiral.

## 7. Sound and spoken lines

**Effects:** tuned brass bells, big bell DANNN, paddle tak tak, ribbon fırrr, nose bip, falling vowel-like "aaa" at each customer's own pitch, lick şlap, churn küt küt, spinning whistle.

**Music:** churn beat and a sleepy plucked string on tonic and fifth, 92 bpm, ducking while the cone moves: the child's bells are the melody.

One voice at a time; reaction lines drop out first.

**Tipi**
- "Dondurmayı kaçır bakalım!" [Make the ice cream get away!]
- "Şimdi başının üstünden geçir!" [Now over the head!]
- "Hop hop, iki kere zıplat!" [Bounce it twice!]
- "Bir yukarı, bir aşağı, zikzak!" [Up, down, zigzag!]
- "Çevir çevir, başı dönsün!" [Round and round, make them dizzy!]
- "Dolandır, dolandır, burnuna kondur!" [Wind it round, onto the nose! ("dolandırmak" also means to trick)]
- "Bu numarayı sen uydurmuştun!" [You invented this trick!]
- "Şimdi numarayı sen uydur!" [Now you invent one!]
- "Külahı tut, kurdeleyi takip et." [Hold the cone, follow the ribbon.]
- "Külahı tut, istediğin yere götür." [Hold the cone, take it anywhere.]

**Kâmil Usta**
- "Kaptırma çırağım, kaptırma!" [Don't let them snatch it, apprentice!]
- "Tam burnunun dibinden geçirdin!" [Right under their nose!]
- "Başının üstünden uçurdun!" [You flew it over their head!]
- "Sağ el boş, sol el boş!" [Right hand empty, left hand empty!]
- "Fırıl fırıl döndürdün!" [You set them spinning!]
- "Bak, çanlara şarkı söylettin!" [You made the bells sing!]
- "Afiyet olsun!" [Enjoy!]
- "Dondurma bitmez, sıradaki gelsin!" [Plenty left, next please!]
- "Eyvah, külahlar karıştı!" [The külahs got mixed up! (both cone and pointy hat)]
- "Aman! Kendi bıyığımı yakaladım!" [I caught my own moustache!]
- "Dondurma, hop, ağzıma düş!" [Ice cream, fall into my mouth! (after the saying "armut piş, ağzıma düş")]
- "Herkese dondurma, herkese!" [Ice cream for everyone!]

**Customers**
- "Tuttum, tuttum… Tutamadım!" [Got it, got it… didn't!]
- "Öhöm! Ben zaten istemiyordum." [Ahem! I didn't want it anyway.]
- "Aaa, demin buradaydı!" [It was just here!]
- "Canım, o benim burnum!" [Darling, that's my nose!]
- "Aa, kendime sarılmışım!" [Oh, I've hugged myself!]
- "Dünya mı dönüyor, ben mi?" [Is the world spinning, or me?]
- "Bir tane daha alabilir miyim?" [May I have another?]
- "Ama Ponçik hiç uzanmadı ki!" [But Ponçik never even reached!]

**Flavours:** "Limonlu!" [Lemon] "Kaymaklı!" [Clotted cream] "Vişneli!" [Sour cherry] "Fıstıklı!" [Pistachio] "Çikolatalı!" [Chocolate]

**Tile:** "Kaçtı Dondurma! Hadi, kaptırma!" [The ice cream got away! Don't let them grab it!]

## 8. Hints

- **5 s idle:** cone hops, customer tiptoes, ribbon dashes light up in sequence.
- **10 s idle, then every 10 s:** ghost hand moves from the cone along the next 300 units (round 5: a random curl), with the matching "Külahı tut…" line.
- **Tipi tapped:** ghost hand at once, with the round's instruction. Hints never move the cone.

## 9. Payoffs

**Trick:** bell, nose pinch, praise naming the stroke. If all bell gaps were 0.18–1.5 s, the awning bells echo the phrase and the customer sways.

**Round:** the moustache curls with a rising squeak; the paddle swings the cone into the customer's free hand and they stroll off licking.

**Finale (dinner-table moment):** After the sixth note everything freezes. Ponçik's dummy drops: pıt. She opens her mouth. The cone leaves the paddle by itself (even mid-drag; the finger keeps an empty paddle), hop!, bounces off one to three heads (the helmet goes tınn) and lands in her hands, at her mouth, exactly on the missing last note. Half a second of silence, then all five grown-ups and Kâmil Usta pinch their own noses: bip-bip-bip! Ponçik's face is one big smear of ice cream. "Dondurma, hop, ağzıma düş!" Everyone gets a cone and licks in time while the bells play the last two phrases (4 s). Then the shared celebration.

**Sticker:** an ice-cream cone wearing Kâmil Usta's curled moustache.

## 10. Replay and secrets

- **The child's trick returns.** Round 5's longest drag (first 1400 units, smoothed, scaled to the path box) is saved if over 500 units. From level 1 it is round 4's ribbon every second session.
- **Mixed-up hats:** two full circles within 3 s in round 5 send every hat flying onto the wrong head, veil on Pazu Necati, until the end.
- **Tease the master:** in round 5, bring the cone within 150 of Kâmil Usta and he grabs his own moustache.

**Saved:** level, session count, last flavour, one trick (up to 60 points).

## 11. Tile icon

On lemon yellow, one huge cross-eyed face pinching its own nose, an upside-down cherry cone on a paddle swooping just above.

## 12. Edge cases and scope cuts

- Rotation: keep the progress fraction, rebuild the path, end the drag; the cone waits.
- Lost pointer: same as lifting. App hidden: pause everything.
- No voice: ghost hand, dashes and faces carry every instruction.
- **Leave out:** accuracy ratings, timers, money, orders, scoop stacking, stretching arms, lasting trails, letter shapes, legs (the counter hides them).
- **Cut first:** spare customers (use returners), two-loop path. **Never cut:** the delayed chase, stop-and-go teasing, the baby finale.
