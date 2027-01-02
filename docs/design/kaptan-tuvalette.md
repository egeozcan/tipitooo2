# Kaptan Tuvalette! [The Captain Is in the Loo!]

id `kaptan-tuvalette`; mazes and path-finding; 5 rounds, 3–4 minutes

## Pitch

The captain is in the loo without paper, so the ferry circles helplessly. The child **shoves** a loo roll; it leaves the finger and trundles into the next room alone. Whatever paper is left becomes his costume, from towering wig to cardboard telescope. Then tea arrives, and back he runs.

## First 10 seconds

- **0 s** A ferry cut open like a doll's house. On top, a hand shakes an empty tube at a toilet door; in the frosted window the captain's shadow sprouts towering hair. A roll plops into a room, *pof*. Input is live.
- **1 s** "Kâğıt yok mu, kâğıt?" Tipi: "Kaptana kâğıt lazım! İt ruloyu, gitsin!" A ghost hand pushes.
- **4–9 s** Three shoves: a neighbour gets draped, the shadow's hair sinks; Bahri's tea glass prints red, *tınn*; hop hop hop up the ladder. Snatch. Slam!

## Core loop and rounds

**Ship.** Six rooms: A1–A3 upper deck, B1–B3 lower; in portrait A is the left column, B the right, 1 on top. Doorways link neighbours sideways, ladders vertically, and A1 to the loo. Yellow exits are open, grey shut. A1 is always the tea kitchen; the rest shuffle each session.

**Paper.** State is `route`, a list of rooms. Lengths left = roll size minus links, at least 0; loo and pipe are free. Shoving into the previous room pops it: paper winds up. Loops are fine.

Lengths left make the costume:
- **3+** Towering wig, trailing cape.
- **2** Bulging side curls, short cape.
- **1** One proud square on his head.
- **0** Bare tube as telescope. It still rolls; Bahri leans in, toots it, *düüüt*.

**The shadow** wears what the present roll would make. Each new costume springs over the roof, 1.5× for 0.6 s, *hooop*.

Round, new idea | Session 1, size 5: start; ship (direct way makes) | Session 2+
---|---|---
1 Straight there | A3; only A3–A2–A1 open (wig) | One link shut
2 Choose | B3; all open (curls) | One cabin occupied
3 Go round | A3; A2 occupied (square) | B2/B3; B1 occupied
4 *Away* is shorter | B1; A1–B1, A2–B2 shut; pipe B3–loo (telescope; pipe: wig) | A3/B2; B1 occupied; pipe
5 Paper for everybody | B3; all open; pipe | Any but A1; one link shut (session 5+: two); pipe

**Later deals**, rounds 1–4: size 4–7, start A3, B2 or B3. Seven links must allow at least two captains, one still missing from the frames (preferably only by a detour); the direct way never repeats the last captain.

**Four captains.** The wheelhouse holds a frame per costume. Each new captain's photo fills his silhouette, *çın*, and stays across sessions. After the fourth all salute, a red ring paints itself round the funnel, and the frames empty. At each shove, an empty frame matching the shadow hops.

**Occupied cabins** have a white front, lit porthole and yellow exits. "Burası dolu!" An arm hands the roll back *wearing a prop* (1.2 s); the captain will wear it too. Further tries cycle: prop upside down; a pat, *pış pış*; foam handprint, *şap*.

**Round 5.** In every room but A1 a hand waves an empty tube round a toilet door. The giant roll (size 8) neither shrinks nor winds back. On arrival (start room at once), *foşşş*: the resident bursts out in a paper wig. The loo hands the roll back into A1; loo and pipe shut. The round ends when all six are served. Each wig is 30 taller (soon through the ceiling), its note higher; entering any room twice (hand-back excepted) restarts from small. Every deal allows an unbroken round; nobody mentions it.

## Touch → response

Tap: under 1 s, under 20 units. A resting palm is ignored.

Touch | Response
---|---
Push the roll (start within 80 units, or slide into it) | Leans after the finger. At 45 units, or on release past 20, takes the yellow exit nearest the push, within 60°. Doorway 0.7 s, ladder 0.9 s, pipe 1.2 s. A held finger shoves again
Push at wall or grey exit | Squashes, bounces, *pat!*
Tap an exit, or what lies beyond | Goes as if shoved
Tap the roll | With one way onward, goes; otherwise hops, yellow exits wiggle
Back / into the pipe | *Fırrr* / *FIŞŞŞ*, a bulge races round, *hop!*
Tap any other room | Resident performs
Tap loo / wheelhouse / funnel | Points at roll / frames hop / feeble *vık*
Moving roll | Giggle-wobble; nothing queued
Tap during a show | Finishes the running beat (once 0.5 s old)

## Layout

Both 130×130 top corners stay clear.

x; y | Landscape 1000×700 | Portrait 700×1000
---|---|---
Rooms | 286×200 | 300×214
Centres | 192, 484, 776; 305, 515 | 176, 482; 369, 593, 817
Loo | 156–378; 20–195 | 142–342; 75–252
Door, window (hand between) | 156–228, 268–372 | 142–210, 240–338
Wheelhouse | 396–656; 25–195 | 350–530; 75–252
Funnel | 690–806; 35–195 | 535–645; 135–252
Pipe (44 wide) runs | (919,545)–(955,545)–(955,176)–(378,176) | (632,850)–(662,850)–(662,232)–(342,232)

Four frames, 120 high, fill the wheelhouse; the pipe passes in front, lidded in rounds 1–3. Sea covers the bottom 70.

**Room** (x from centre): ladder (84 wide) at 0 behind the roll, hatch (150) below; resident 100×150 at −95, furniture at +95 (round 5: toilet door, resident); doorways 150 high; pipe mouth 120 high in B3's outer wall.

**Close-up:** ship scales 2× (portrait 1.7×) in 0.5 s, loo to wheelhouse filling the width, deck at 85% height. The captain, 250 tall without wig, stands before his window.

## Art

Ferry `#FBFAF5`; sea `#16305C`; sky `#BFE3F0`; funnel, pipe, exits, toilet doors `#FFC629`; shut `#9AA7B2`; paper `#FFFFFF`; cardboard `#C49A6C`; window `#FFF1C2`, shadow `#5B6B8C`.

**Roll.** End-on: spiral disc, cardboard ring, dark hole; radius 26 + 6 per length. Props stay upright and, with the hole as mouth, make a face.

**Trail.** Ribbon 28 wide, draped over residents, redrawn from `route` until the paper ends; second passes shift 16. Each piece carries the print of the room it leaves.

**Rooms:** wall; resident, 0.5 s animation; print; prop.
- **Tea kitchen** `#F7D9C4`; long-faced Çaycı Bahri bows; red tea glass.
- **Saloon** `#DDEBD0`; three sleepers topple like dominoes; golden simit; simit crown.
- **Engine room** `#D5DAE3`; fat cat rides a piston; black paws; goggles.
- **Wash-house** `#CDEBF2`; engineer ducks in his bath; blue bubbles; foam beard.
- **Storeroom** `#F3E3B6`; deck boy flicks paint; green hand; life ring.
- **Choir cabin** `#E6D8F0`; three singers, a chord; purple note; bow tie.

**Sefer Kaptan.** Egg-shaped navy coat, white moustache, tiny cap. One wig function (overlapping white circles, tower 60 + 30 per length) makes every wig, shadow and photo. The cape carries the route's prints.

The circling ship tilts 1.5°; a startled lighthouse passes every 9 s.

## Sound and spoken lines

Rooms play C D E G A C on bell, pluck, wood, kalimba, bass, choir. Horn: low brass, **va-PUUU-rrr**. Music: tipsy accordion waltz while circling, then a march.

**One voice at a time.** A line that answers a touch interrupts. The rest need silence: Tipi's round line waits for it after the loo door's slam; others are dropped.

**Tipi**
- Rounds 1–5: "Kaptana kâğıt lazım! İt ruloyu, gitsin!" [Captain needs paper! Give the roll a shove!]; "Bu sefer yolu sen seç!" [You pick the way!]; "Bakalım hangi oda boşmuş?" [Let's see, which room is free?]; "Bu boru nereye çıkıyor acaba?" [Where does this pipe go?]; "Herkes sıkıştı! Hadi, hepsine kâğıt yetiştir!" [Everybody's bursting! Quick, paper for all!]
- First costume change: "Kâğıt azaldı, kaptanın saçı kısaldı!" [Less paper, shorter hair!]
- Wheelhouse tapped: "Dört kaptanı da bulalım mı?" [Shall we find all four captains?]
- Hints: "Geri it de kâğıt sarılsın!" [Push back, wind it up!]; "Bacaya dokun da düdük ötsün!" [Touch the funnel, let the horn toot!]

**Sefer Kaptan**
- Loo: "Kâğıt yok mu, kâğıt?" [Paper! Is there no paper?]
- Costumes, 3+ to 0: "Saçım bulutlara değiyor!" [My hair touches the clouds!]; "Bu saç bana pek yakıştı!" [This hair suits me!]; "Bir yaprak bana yeter de artar!" [One sheet is more than enough for me!]; "Kara göründü!" [Land ahoy!]
- Tea: "Eyvah, yine tuvaletim geldi!" [Oh no, the loo again!] Eyes widen, knees meet.
- Tea: "Yok yok, bu sefer içmem!" [No, not this time!] He turns away; one hand sneaks round for the glass.
- Tea: "Tutuyorum, tutuyorum… Ay, tutamıyorum!" [Holding it… oh, I can't!] He hops in circles, legs crossed.
- Horn: "Tam yol ileri, dosdoğru!" [Full ahead, dead straight!]

**Others**
- Bahri: "Herkese benden çay!" [Tea for everyone, on me!]; after his toot, "Kâğıt bitti efendim, haberiniz olsun." [Paper's finished, sir, just so you know.]; "Buyurun, bu taraftan." [This way, please.]
- Cabin: "Burası dolu!" [It's taken!]
- Lighthouse, once a round: "Aaa, yine mi siz?" [You lot again?]
- Everybody, finally: "Oh, dünya varmış!" [What a relief!]

## Hints

Help never moves the roll. **Hinted way:** the shortest without the pipe, whose mouth puffs and claps. Round 5: the nearest unserved hand.

- **8 s, or three touches, without the roll changing rooms** (then every 15 s): the ghost hand shoves that way; Bahri leans in there, "Buyurun…"
- **Tipi tapped:** round line, ghost hand; if the way is back, "Geri it de…"
- **Flush, tea, first horn:** ghost hand at 3 s; happens alone at 6 s.

## Payoffs

**End of rounds 1–4**
1. **Strip** (2 s; later 1 s, during the close-up). The trail whips across as a picture strip: its last nine prints, up to 180 wide (portrait: two rows), each playing its note.
2. **Flush.** A chain drops before the window (touch 126×180); tap or pull. FOŞŞŞ! Out strides the captain in paper and props, held 1 s. Tilt and waltz stop.
3. **Tea.** Bahri holds out a glass beside the door (150×150); tap. *Lık lık lık.* The captain runs, still talking; his wig hangs in the air. The camera follows, circling resumes; the next roll is live before the door slams. Rounds 1–3 share three tea jokes, shuffled after session 1. In round 4 one tap sends glasses to every room: all gulp, knees meet, six doors slam up a scale.

**End of session**
1. The captain bursts out last. The trail springs up to the funnel as bunting, playing its last 20 prints as a tune (3 s). After an unbroken round his wig swells until the whole ferry wears it, funnel poking out.
2. The child taps the funnel: **va-PUUU-rrr!** The ship jumps and finally sails straight.
3. Every tap is another blast, somebody new leaping; rooms still answer. After 12 untouched seconds a quay slides into the lower right corner (130×150). Tapped, it waves; *dragged* to the ship, or after 20 untouched seconds, it moors her for the celebration.

**Sticker:** the captain's head, towering paper wig, tiny cap.

## Replay, secrets and saving

Each red ring (up to five) adds a note to the horn for good. The tallest wig comes only through the pipe. **Saved:** sessions finished, rings, frames, sticker from the first blast. Leaving restarts at round 1.

## Tile icon

A huge loo roll in a captain's cap, red tea-glass print on its tail; navy sea.

## Edge cases and scope cuts

**Screen turned:** a moving roll finishes its link; rebuild from `route`. **No voice:** toilet, empty tube, yellow exits and shadow say it all. **Leave out:** rolling physics, rude noises. **Cut first:** wheelhouse taps, choir voices.
