# Patates Hamamı [The Potato Bathhouse]

id: `patates-hamami` · sorting and categorising · 5 rounds, about 3 minutes

## 1. Pitch

Potatoes, some muddy, some clean in towels, stand on trapdoors above a foamy pool. Pull the hat rope and **every** potato in a hat gulps, looks down and drops, LÖP LÖP LÖP. To wash the muddy ones, the child finds what they have in common.

**Core verb:** pull a picture rope; the whole group obeys. The one rule: `rope.needs ⊆ potato.wears`. The golden rope needs nothing, so it takes everybody.

## 2. First 10 seconds

- **0 s** – Input is live. Two muddy potatoes in hats, two clean in glasses. *Şıp… şıp…* "Çamurlu patatesleri yıkayalım!"
- **2.5 s** – A ghost hand tugs the hat rope; both hats bob. "Hadi, çek ipi!"
- **4 s** – The child pulls. *Çat!* Both hats look down, *gluk*, wiggle. "Şapkalılar, hop!"
- **5 s** – LÖP LÖP. Mud bursts into bubbles; two gleaming potatoes bob up, *tınn*.
- **8 s** – The clean pair exchange a look: "Biz de geliyoruz!" LÖP LÖP.

## 3. Core loop and rounds

Pull → latch → **1.0 s gulp and wiggle** → doors open left to right, 140 ms apart → 0.55 s fall → 0.5 s under → surface.

- **Muddy** potatoes surface gleaming and stay in.
- **Clean** ones surface with a foam beard, shout "Bir daha!" and climb a rope ladder (2.2 s) back to their own trapdoor.
- **Round complete:** no muddy potato left above.

Accessories, one per body slot, shape and colour fixed: **şapka** (hat), **gözlük** (glasses), **bıyık** (moustache), **papyon** (bow tie), **çiçek** (flower, side of head). At most two each at the start. Towels are identical.

| Round | On the plank | Ropes | New idea |
|---|---|---|---|
| 1 | 4 (slots 2–5): 2 muddy wear P, 2 clean wear Q | P, Q | Rope moves a group |
| 2 | 6: 3 muddy wear P, one also Q, another also R; 3 clean wear Q or R (both used) | P, Q, R | Decoys |
| 3 | 6: 4 muddy (2 wear P, 2 wear Q, one of these also R); 2 clean wear R | P, Q, R | Two pulls |
| 4 | 5 (slots 1–5): 3 muddy (2 wear P, 1 bare); 2 clean wear Q | P, Q, plus tray of spare P and Q | Help someone belong |
| 5 | 6 muddy: five different accessories, one bare | Golden | "Everybody" is a group |

**Generator.** Randomise P, Q, R, positions and rope order; P changes every round and the best rope never hangs in one place twice running. The table guarantees a solution: P in rounds 1, 2 and 4 (bare potato dressed), P and Q in 3. The first session opens with P = şapka, Q = gözlük.

**Round 4.** The bare potato pats his head: "Ya ben? Bende hiçbir şey yok!" The child gives him P or Q, before or after pulling; that gang cheers "Artık sen de bizdensin!" The tray refills forever and any potato accepts a spare.

**Round 5.** No ropes for 1.5 s; everyone looks up. The fat golden rope descends with all their faces on it.

**From the third session,** round 2 has a **two-picture rope**: 3 muddy wear P and Q, 3 clean wear only P or only Q (both used); ropes P, Q, P+Q.

## 4. Touch → response

| Touch | Response |
|---|---|
| Finger down on rope | Creak; its members wobble (free preview) |
| Pull down | Medallion follows, maximum 100 units. **Commits at 80, or on release at 45+** |
| Tap under 400 ms | Counts as a full pull |
| Early release (under 45, held longer), sideways swing | Rope springs back; members sigh "Oh be!" |
| Right rope | Muddy ones land as a chord and leap together |
| Rope with clean members | They drop too, happily |
| Rope with members in the pool or climbing | They duck, *gluk* / let go, LÖP |
| Mashing ropes | One pull runs, one waits; the rest jingle |
| Tap potato | Giggles, accessory bobs, **every rope with that picture sways** |
| Drag potato | Leans 25 units, springs back; its rope sways: "Beni değil, ipi çek!" |
| Tap spare | Hops onto the bare potato, or just bounces |
| Drag spare | Snaps to nearest standing potato within 140 units, else floats back; duplicates are tossed back |
| Tap Tellak | *Şap şap*. Third tap: a bubble pops on his nose; he does not blink |
| Pool potato / foam / skylight | Ducks / *fıs* / twinkles, *tınn* |

## 5. Layout

Ropes hang midway between trapdoors, in front of falling potatoes. Potatoes: 100 × 118, touch area 114 × 150; hats add 40.

| Element | Landscape 1000 × 700 | Portrait 700 × 1000 |
|---|---|---|
| Plank top | y 290, x 20–990 | y 350, full width |
| Trapdoors 1–6 | x 200, 320, 440, 560, 680, 800 | x 65, 179, 293, 407, 521, 635 |
| Two ropes | x 380, 620 | x 236, 464 |
| Three ropes | x 260, 500, 740 | x 122, 350, 578 |
| Medallion (130 across) | centre y 410 | centre y 520 |
| Rope touch area | 150 wide, y 320–490 | 150 wide, y 380–600 |
| Golden medallion (190) | (500, 420) | (350, 530) |
| Tellak on stool (touch 112 × 145) | (930, 215) on plank | (190, 90) on shelf, y 165, x 130–565 |
| Spares (touch 120 × 120) | (815, 430), (940, 430) on ledge | (345, 100), (480, 100) on shelf |
| Foam line / pool potatoes | y 540 / centre y 615 | y 760 / centre y 855 |

At most nine targets matter at once. Both top 130 × 130 corners stay empty. Rotation keeps all state.

## 6. Art

**Palette.** Marble `#DDF3E8` `#B5E0CF` `#7CC0AB`; dome `#2F7F79`; skylight `#FFE9A8`; foam `#FFFFFF` `#DCEEF2`; mud `#6F4526` `#8C5C36`; potato `#EBC37E` `#D6A45C`; cheeks `#F59A9A`; brass `#D9A441`; carrot `#F28A3A`, leaves `#5FA653`; towel `#3A8FA0` `#FFF6E6`.

**Accessories.** Bobble hat `#E0453A`; glasses `#2F5FD0`, two thick rings; moustache `#4B2447`, two commas; bow tie `#1F9D63`; flower `#F7669E`, five petals. All have a 4-unit cream edge. Medallions reuse them at 1.6× on brass-rimmed cream discs; two pictures sit side by side.

**Room.** Dome arc, three star skylights with light beams, marble slabs, wooden plank, brass bowls.

**Potatoes.** Five lumpy outlines, stub arms and feet. Mud: one dripping shape, five splats, face clear. Clean: towel, white shine mark. Foam beard: seven circles.

**Tellak Havuç,** the carrot attendant. Long rounded triangle, three leaves, heavy eyelids, towel, oversized mitt. His face barely moves.

**Animations.** Gulp: squash to 0.9, eyes 1.5×, pupils down, three wiggles. Fall: stretch to 1.15, arms up, accessory lagging above. Landing: low ring of foam blobs. Between rounds: steam crosses in 0.8 s.

## 7. Sound and spoken lines

**Effects,** softly echoing: drips, creak, *çat*, *gluk*, *löp*, *fıs*, *şap*, *tınn*. Trapdoors 1–6 land on C D E G A C: every group plays its own tune.

**Music.** Sleepy 84 bpm marimba and plucks in C pentatonic; bass alone during gulps. Finale: bouncy 9/8 with claps and brass bowls.

**Spoken lines** (complete). One at a time; rope calls interrupt.

*Tipi*
- "Çamurlu patatesleri yıkayalım!" [Let's wash the muddy potatoes!]
- "Hadi, çek ipi!" [Go on, pull the rope!]
- "Eski hamam, yeni patates!" [Old bathhouse, new potatoes! Opens later sessions]
- "Çamurluların hepsinde ne var?" [What do all the muddy ones have? Round 2]
- "Bu sefer tek ip yetmez!" [One rope won't do this time! Round 3]
- "Ona da bir şey takalım!" [Let's put something on him too! Round 4]
- "Aaa, bu ipte herkes var!" [Ooh, everybody's on this rope! Round 5]
- "Bu ipte iki resim var!" [This rope has two pictures!]
- "Tek iple hepsi indi!" [One rope got them all down!]
- "İkisi de tertemiz!", "Üçü de tertemiz!", "Dördü de tertemiz!" [Both / three / four squeaky clean!]
- "Bak, çamurluların hepsi şapkalı!" [Look, all the muddy ones have hats!]; four more whole sentences end "gözlüklü!", "bıyıklı!", "papyonlu!", "çiçekli!"
- "Köpüğü sil bakalım, kimler çıkacak?" [Wipe the foam, who'll pop out?]

*Tellak Havuç*
- "Şapkalılar, hop!", "Gözlüklüler, hop!", "Bıyıklılar, hop!", "Papyonlular, hop!", "Çiçekliler, hop!" [Hats, hop!…]
- "İkisi de olanlar, hop!" [Those with both, hop!]
- "Hepiniz, hop!" [All of you, hop!]
- "Sıhhatler olsun!" [said to anyone fresh from a bath]
- "Bana da sıhhatler olsun!" [And the same to me!]

*Potatoes*
- "Bir daha!" [Again!]
- "Biz de geliyoruz!" [We're coming too!]
- "Oh be!" [Phew!]
- "Çok kaşınıyorum!" [So itchy! Muddy, tapped]
- "Ben zaten temizim!" [I'm already clean! Clean, tapped]
- "Beni değil, ipi çek!" [Not me, pull the rope!]
- "Ya ben? Bende hiçbir şey yok!" [And me? I've got nothing!]
- "Artık sen de bizdensin!" [You're one of us now!]
- "Herkes aynı takımda!" [Everyone's on the same team!]
- "Oh, mis gibi olduk!" [Ahh, we smell lovely!]

## 8. Hints

The **best rope** takes the most remaining muddy potatoes, then the fewest clean.

- **6 s idle:** muddy potatoes scratch; the best rope's accessory bobs on them.
- **12 s idle, repeating:** a ghost hand half-pulls the best rope; the round's opening line repeats.
- **Tipi, first tap:** opening line plus the 6 s hint. **Later taps:** ghost hand plus "Bak, çamurluların hepsi…" if true, the two-picture line if that rope is best, else the opening line.
- **Round 4, potato still bare:** the ghost hand carries spare P to him.

## 9. Payoffs

**End of round (4 s).** Tipi counts ("Üçü de tertemiz!") or, if one pull did it in rounds 2 or 4, says "Tek iple hepsi indi!" The clean ones jump in and all do one swimming move: spin, leap, wave; in round 4 the once-bare potato rides on their heads. Tellak, gravely: "Sıhhatler olsun!"

**End of session**
1. "Hepiniz, hop!" The gulp passes along the row; all six drop.
2. Tellak is still there. Silence. One *şıp*. He looks at his stool, at the child. *Gluk.* A hatch opens under him (in portrait, above open trapdoor 2) and he drops, stool and all. Deep LÖP.
3. Foam swells quietly up (1.4 s) over everything but the home button and Tipi.
4. The child wipes. Foam is 70 puffs (radius 100, spacing 110); any centred within 85 units of the finger slides off, *fıs*. Once 60% of the puffs within 120 units of a character are gone, it is revealed, *tınn*.
5. Seven wait at 1.3× size: Tellak centre back between two potatoes, four in front. Landscape rows y 340 and 570, spacing 270 and 240; portrait y 410 and 710, spacing 200 and 170.
6. The last foam slides away for a synchronised pose, one of three: pyramid, arms-up fan, or upside down with only feet showing. "Oh, mis gibi olduk!" Tellak, in an absurd foam hairdo: "Bana da sıhhatler olsun!"

Idle: ghost hand at 5 s; from 12 s a character appears every 3 s.

**Sticker:** a smiling potato in a red hat with a big foam beard.

## 10. Replay, secrets and saving

- **Foam fashion:** drop one clean potato repeatedly: beard, curly wig, then a foam ball with two eyes.
- **Make your own golden rope:** in round 4, give everyone the same spare: "Herkes aynı takımda!"
- **Tellak's hairdos:** beard, curls, moustache, swan, heart, tower; a new one each session, kept as picture tiles on the pool's edge.

**Saved:** sessions finished, hairdos seen. Leaving mid-session restarts at round 1.

## 11. Tile icon

A muddy potato in a red hat, mid-fall, eyes huge, arms up, above white foam on mint green.

## 12. Edge cases and scope cuts

- Pointer cancelled or off stage: release.
- On round completion, pulls only jingle, climbers let go, a held spare floats home.
- A potato dressed during a gulp joins the next pull.
- No voice: medallion and matching accessories pulse together at every pull.

**Leave out:** removing accessories; dragging potatoes into the pool; sorting by towel, colour or size; plug, taps, water level; tall splashes, water simulation; scores.
