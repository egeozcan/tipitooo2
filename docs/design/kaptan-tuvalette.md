# Kaptan Tuvalette! [The Captain Is in the Loo!]

id `kaptan-tuvalette` · mazes and path-finding · 5 rounds, 3–4 minutes

## 1. Pitch

The ferry circles helplessly: the captain is in the loo without paper. The child shoves a loo roll from room to room; whatever is left becomes his costume, from towering wig to cardboard telescope. Then tea arrives, and back he runs.

**Core verb:** shove the roll. It leaves the finger and trundles into the next room alone.

## 2. First 10 seconds

- **0 s** A ferry cut open like a doll's house, sea sliding past. On top, a yellow door: painted toilet, captain's shadow in the frosted window. A hand shakes an empty tube and points at a huge roll plopping into a room, *löp*. The shadow's hair springs up, *boing*. Input is live.
- **1 s** "Kâğıt yok mu?" Tipi: "Kaptana kâğıt lazım! Ruloyu it!" A ghost hand pushes.
- **4 s** First shove: the roll trundles next door, draping the resident. The shadow's hair sinks a little.
- **7 s** Second shove: Bahri's tea glass, *tınn*, leaves a red print.
- **9 s** Third: hop hop hop up the ladder. Snatch. Slam!

## 3. Core loop and rounds

**The ship:** six rooms, the loo above A1. Landscape: A1–A3 upper deck, B1–B3 lower. Portrait: A left column, B right, 1 at the top. Neighbours are linked, sideways by doorways, vertically by ladders; a ladder joins A1 to the loo. The roll rests mid-room, exits exactly left, right, above and below: yellow is open, grey is shut. A1 is always the tea kitchen; each session shuffles the other rooms and may mirror the ship.

**Paper.** State is `route`, a list of rooms. Lengths left = max(0, roll size − links between rooms). Size is 7 unless stated; the last hop into the loo is free. Shoving into the previous room pops it: paper winds up. Loops are fine.

**The shadow** always wears what the present roll would make, changing with every shove, *boing* at each new costume.

| Left | Roll | Costume and shadow |
|---|---|---|
| 4+ | Fat white disc | Towering wig, trailing cape |
| 2–3 | Thin white band, wide cardboard ring | Curls bulging sideways, short cape |
| 1 | Tube, one flapping square | One proud square on his head |
| 0 | Bare tube, still shovable, no trail; Bahri toots it, *düüüt* | Tube as telescope |

| Round | Sessions 1–2 | From session 3 | New idea |
|---|---|---|---|
| 1 | Only A3–A2–A1 open | Start A3 or B2; A1–B1 or B1–B2 shut | Straight there; later a loop |
| 2 | Start B2, all open | Start A3, B3 occupied; or B2, B1 occupied | Choose the way |
| 3 | Start B3; A2 or B2 occupied | Start A3, A2 occupied; or B2, B1 occupied, A2–B2 shut | Backing out |
| 4 | Start A3; A2 occupied; pipe B3–loo opens | Start A3 or B2; B1 occupied; pipe | Going *away* is shortest |
| 5 | Start B3, all open, pipe | Start anywhere but A1; one random link shut; pipe | Everybody needs paper |

Rounds 1–4 end at the loo, and each deals a fresh roll. **From session 5** its size is 5, 7 or 9: yesterday's route makes a different captain.

**Four captains.** The wheelhouse has a frame per costume, navy silhouettes at first. Each captain's photo fills his frame in colour; next session it hangs in sepia, to be won again. An uncoloured frame that matches the shadow glows and hops. From session 3 all four are always possible, never demanded.

**Occupied cabins** have a white front, lit porthole and yellow exits. "Burası dolu!" An arm hands the roll back *wearing something* (1.2 s), at no cost; the captain will wear it too. Further tries cycle: prop turned upside down; roll patted, *pıt pıt*; foam handprint, *şlap*.

**Round 5.** In every room but A1 a hand shakes an empty tube round a toilet door. The giant roll never runs out. On arrival (start room at once): *cırt*, *foşşş*, the resident bursts out in a paper wig; the roll stays live. The loo takes its share and hands the roll back into A1; loo and pipe shut. Any order; nothing winds back. Complete when five rooms and loo are served; the captain comes out last.

## 4. Touch → response

A tap is released within 1 s, having moved under 20 units.

| Touch | Response |
|---|---|
| Push the roll (start within 80 units of its centre, or slide into it) | Leans after the finger, up to 45 units |
| Push ≥ 45 units, or flick > 20 units faster than 500 units/s | Takes the open exit nearest the push, within 60°. Doorway 0.7 s, ladder 0.9 s, pipe 1.2 s |
| Same, round 1 of sessions 1–2 | Any push goes the right way, unless aimed back (within 45°) |
| Tap an open exit (within 55 units), or the room, loo or pipe beyond it | The roll hops that way and goes, as if shoved |
| Early release / wall or shut exit | Rocks back, *fış* / squashes and bounces, *pat!* |
| Finger still down within 110 units when the roll settles | Re-arms; the next 45 units shove again |
| Back / into the pipe | *Zzzıp* rising / *FŞŞŞ*, a bulge races round the ship, *pop!* |
| Tap the roll | Hops, open exits wiggle, *tık* (also whenever it settles) |
| Tap its own or an unlinked room | Resident reacts |
| Tap loo / wheelhouse / funnel | Hand points at the roll / uncoloured frames hop / feeble *vıp* |
| **Third touch running that moves nothing** | Ghost hand shoves the hinted way; if the touch was on the roll, it goes too |
| Mashing, moving roll | Giggle-wobble; nothing is queued |
| Tap during a show | Finishes the running beat (once 0.5 s old) |

## 5. Layout

Unmirrored. Both 130 × 130 top corners stay clear.

| Element | Landscape 1000 × 700 | Portrait 700 × 1000 |
|---|---|---|
| Room size | 286 × 200 | 300 × 214 |
| Room centres | x 192, 484, 776; y 305, 515 | x 176, 482; y 369, 593, 817 |
| Loo | x 138–282, y 20–195 | x 134–262, y 75–252 |
| Ship's wheel | x 327 | x 301 |
| Wheelhouse | x 372–632, y 25–195 | x 340–530, y 75–252 |
| Four frames | 56 × 118, y 30–148 | 42 × 120, y 82–202 |
| Funnel | x 690–806, y 35–195 | x 535–645, y 135–252 |
| Pipe centre line | (919, 545) → x 955 → up to y 176 → left to (282, 176) | (632, 850) → x 662 → up to y 232 → left to (262, 232) |
| Sea in front | y 625 down | y 930 down |

**Loo door:** 104 × 165, centre x 196; window 88 × 92 above, toilet 70 × 60 below, hand on the right. **Pipe:** 44 wide (bulge 60), in front of funnel and wheelhouse; grey lid on in rounds 1–3.

**Inside a room** (x from its centre): roll at 0, ladder (84 wide) behind it, hatch (108) under it; resident 100 × 150 at −95; furniture at +95; doorways 150 high; pipe mouth 120 high in B3's outer wall. Round 5: toilet door (90 × 150) at −95; the resident lands at +95.

Ten targets: six rooms, roll, loo, wheelhouse, funnel.

**Close-up:** the ship scales 2× (portrait 1.7×) in 0.5 s, loo to wheelhouse filling the width, deck at 85% of stage height. The captain, 250 tall without wig, stands at the wheel.

## 6. Art

**Palette.** Ferry `#FBFAF5` `#DCE4E8`; sea `#16305C` `#0E2146`; sky `#BFE3F0`; funnel, pipe, exits, toilet doors `#FFC629` with `#1D1D24`; shut `#9AA7B2`; paper `#FFFFFF`, edge `#C9D3DC`; cardboard `#C49A6C`; lit window `#FFF1C2`, shadow `#5B6B8C`.

**Roll.** Seen end-on: disc, turning spiral, cardboard ring, dark hole. Radius 26 + 5 × lengths (giant 75, losing 5 per person). Props stay upright; with the hole as mouth, they make a face.

**Trail.** Perforated ribbon 28 wide over furniture and residents, redrawn from `route`; second passes shift 16 units. Each piece is printed by the room it leaves.

**Residents** have one 0.5 s animation each, for taps and, with paper on top, for draping.

| Room, wall | Resident, animation | Print | Prop |
|---|---|---|---|
| Tea kitchen `#F7D9C4` | Çaycı Bahri: long face, waistcoat, tray; bows | Red tulip glass `#C8372D` | – |
| Saloon `#DDEBD0` | Three big-nosed sleepers; heads topple like dominoes | Golden simit `#D9932F` | Simit crown |
| Engine room `#D5DAE3` | Fat cat; rides a piston | Black paws `#2B2B33` | Goggles |
| Wash-house `#CDEBF2` | Engineer Rıza in the bath, oily cap on; ducks, resurfaces | Blue bubbles `#2E9BD6` | Foam beard |
| Storeroom `#F3E3B6` | Deck boy painting; flicks a dot | Green hand `#3FA65A` | Life ring |
| Choir cabin `#E6D8F0` | Three singers, one shape, three heights; a chord | Purple note `#7A4FB5` | Red bow tie |

**Kaptan Kemal.** Egg-shaped navy coat, white moustache, far too small cap on top. One wig function (9–24 overlapping white circles; tower 150 high, plus 30 per length above 4) also makes the shadow (hair 5 units per length), the photos (captain at 0.3 scale) and round 5's wigs. The cape carries the route's prints.

**Outside.** Ship tilted 1.5° while circling, sea sliding at 60 units/s. Every 9 s a startled lighthouse passes, peeping between the roofs. Three dizzy gulls circle the funnel.

## 7. Sound and spoken lines

**Effects.** Rumble, higher as the roll thins. Ladder: five marimba notes. One note per room, C D E G A C: bell, pluck, wood, kalimba, bass, choir. Flush, snore, toot, gulps, cat. Horn: two low brass tones, **va-PUUU-rrr**. **Music.** Tipsy accordion waltz while circling; march when straight.

**Spoken lines** (complete)

*Tipi*
- "Kaptana kâğıt lazım! Ruloyu it!" [The captain needs paper! Push the roll! Round 1]
- "Dört resmi de doldurabilir misin?" [Can you fill all four pictures? From session 3: round 1, wheelhouse tapped]
- "Bu sefer yolu sen seç!" [You pick the way! Round 2]
- "Aaa, kaptanın saçı küçüldü!" [Oh, his hair shrank! Session's first costume change]
- "Çok kâğıt kalırsa kaptanın saçı kocaman olur!" [Lots left, enormous hair! Rounds 2–4, Tipi tapped]
- "Bakalım hangi oda boşmuş?" [Which room is free? Round 3]
- "Bu boru nereye çıkıyor acaba?" [Where does this pipe go? Round 4]
- "Herkes sıkıştı! Hepsine kâğıt yetiştir!" [Everybody's bursting! Paper for all! Round 5]
- "Geri it, kâğıt sarılsın!" [Push it back, wind it up!]
- "Hadi, sifonu çek!" [Go on, flush!]
- "Vay, kısa yolu buldun!" [Wow, you found the short way! Pipe]
- "Dört kaptan da tamam!" [All four captains!]
- "Bacaya dokun, düdük çalsın!" [Touch the funnel, sound the horn!]

*Kaptan Kemal*
- "Kâğıt yok mu?" [Is there no paper?]
- "Saçım bulutlara değiyor!" [My hair touches the clouds! 4+]
- "Bu saç bana pek yakıştı!" [This hair really suits me! 2–3]
- "Bir yaprak bana yeter!" [One sheet will do me! 1]
- "Kara göründü!" [Land ahoy! 0]
- Tea 1: "Eyvah, yine tuvaletim geldi!" [Oh no, I need the loo again!]
- Tea 2: "Yok yok, bu sefer içmem!" [No, no, not this time!]
- Tea 3: "Tutuyorum, tutuyorum… Ay, tutamıyorum!" [Holding it, holding it… oh, I can't!]
- Tea 4: "Sadece bir yudum!" [Just one sip!]
- Tea 5: "Benim tuvaletim gelmez ki!" [Me? I never need to go!]
- Tea 6: "Ben bir denize bakayım…" [I'll just go and look at the sea…]
- "Tam yol ileri, dosdoğru!" [Full ahead, dead straight!]

*Çaycı Bahri*
- "Kaptanım, taze çay!" [Captain, fresh tea!]
- "Herkese benden çay!" [Tea for everyone, on me!]
- "Kâğıt bitti efendim, arz ederim." [The paper is finished, I respectfully report.]
- "Buyurun, bu taraftan." [This way, if you please.]

*Others*
- "Burası dolu!" [It's taken!] Later tries: "Hâlâ dolu!" [Still taken!]
- Lighthouse, once a round: "Aaa, yine mi siz?" [Oh, you lot again?]
- Everybody: "Oh, dünya varmış!" [idiom: what a relief!]

## 8. Hints

**Hinted way:** the shortest without the pipe, whose mouth only puffs and claps, *tak tak*. Round 5: the nearest unserved hand.

- **Roll unmoved for 6.5 s, whatever else is touched, or three touches that moved nothing:** the ghost hand shoves that way. Bahri leans in there, arm out: "Buyurun, bu taraftan."
- **Tipi tapped:** the round's line and the ghost hand; "Geri it, kâğıt sarılsın!" if the way is back.
- **Flush, tea, funnel:** the ghost hand taps.
- **Always:** the loo hand shakes its tube, "Kâğıt yok mu?" at most every 15 s.

## 9. Payoffs

**End of rounds 1–4:** about 9 s in round 1, 6 s in round 2, then 5 s. Untouched, flush and tea happen alone after 6 s (later 4 s).
1. **Strip** (2 s; from round 2, 1 s during the close-up). The trail whips across as a picture strip: the child's prints in order, each playing its note. Squares up to 180 wide, shrinking to fit nine (portrait: two rows). The loo sucks it in.
2. **Flush.** A chain hangs beside the door from the strip's first moment (touch 126 × 180); tap or pull. FOŞŞŞ! Out strides the captain in paper and props, held at least 1 s. He grabs the wheel; tilt and waltz stop. His photo fills in, *çın*. A fourth makes all four salute: "Dört kaptan da tamam!"
3. **Tea.** "Kaptanım, taze çay!" The child taps the glass. *Lık lık lık.* He runs, still talking; the wig hangs in the air. The camera pulls back with him; the next roll is live before the door slams.

**Tea jokes** (session 1: 1–3; session 2: 4–6; then any three): **1** eyes widen, knees meet; **2** he turns away, one hand sneaks round for the glass; **3** he hops round the wheel, legs crossed; **4** one drop, *şıp*, and he freezes; **5** he salutes while his legs run off with him; **6** he whistles, sidles loo-wards, bolts.

**Round 4, always:** "Herkese benden çay!" One tap sends glasses to every room. All gulp, knees meet, six doors slam up a scale.

**End of session**
1. Out comes the captain in every prop of the session. The trail springs up to the funnel as bunting, playing the child's route as a tune (last 20 prints, 3 s).
2. If all four photos are in colour, a red ring paints itself round the funnel. Bahri toots the last tube, very small. Silence. "Bacaya dokun, düdük çalsın!"
3. The child taps: **va-PUUU-rrr!** The ship jumps and at last sails straight. "Tam yol ileri, dosdoğru!" "Oh, dünya varmış!"
4. Every tap is another blast; everyone leaps. It ends after four, or 5 s untouched (first horn alone after 8 s).

**Sticker:** the captain's head in a towering paper wig, tiny cap on top.

## 10. Replay, secrets and saving

**The horn grows:** each session with all four captains paints a red ring on the funnel (up to five) and adds a note to the horn for good. **Secrets:** the tallest wig comes only through the pipe; backing out is free, so props *and* a big wig are possible.

**Saved:** sessions finished; rings; the four photos (lengths left, props, prints), as each fills. Leaving restarts at round 1.

## 11. Tile icon

A huge loo roll in a captain's cap, one red tea-glass print on its tail; navy sea, yellow funnel.

## 12. Edge cases and scope cuts

- **Screen turned:** a moving roll finishes its link at once; everything is rebuilt from `route`.
- **Resting palm:** a touch held still over 1 s outside the roll is dropped; the next finger counts.
- **No voice:** toilet, empty tube, yellow exits and shadow say it all.

**Leave out:** rolling physics, cloth simulation, paper counters, captains to order, the inside of the loo, rude noises. **Cut in this order:** gulls; ship mirroring; wheelhouse and funnel taps; the choir's extra voices; tea jokes 5 and 6. **Never cut:** shove, shadow, costumes, occupied arm, strip, tea, horn.
