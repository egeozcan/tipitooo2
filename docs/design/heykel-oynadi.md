# Heykel Oynadı! [The Statue Moved! / The Statue Danced!]

## 1. Pitch

Pull the light cord and a marble Paşa dances in the dark; lights on, he is frozen in the wrong pose and the night guard is coming. The child bends his limbs back. Finally the statues dance the poses the child made, wrong ones included.

**Core verb:** bend a heavy stone limb.

## 2. First 10 seconds

- **0 s** Museum hall. Mermer Paşa stands hand on hip, sword raised. Bekçi Rıza checks him against a postcard and shuffles to the archway. A red tassel swings. Tipi: "Paşa'ya iyi bak. Sonra ipi çek!" Already live: a limb bent now creaks and swings back home.
- **~3 s** The child tugs the tassel. *Çıt!* Violet darkness. Paşa's pose glows as a pale **after-image** for 2 beats, then he dances for 6.
- **~8 s** *Çıt!* Lights on. The hip arm is stuck in the air, wobbling. His eyes slide sideways. *Şıpıdık, şıpıdık…* A clean hand-mark shows on his dusty belt.
- **~10 s** The child drags the arm down: *gıcır… TOK.*

## 3. Core loop and rounds

**Look → cord → dark dance → bend back → Rıza checks.** Four rounds and a finale, about 3 minutes. No clock: Rıza hums in the archway as long as needed.

**One rig for all statues and Rıza.** Offsets from the joint at scale 1, x outwards, y down.

| Part | Notches in path order |
|---|---|
| Arm (85 + 85), hand at | on hip (−5, 115) · out (170, 0) · up (55, −160) · on brow (−8, −65) |
| Screen-left leg (190), foot at | knee up (−25, 105) · planted (15, 190) · kicked out (150, 110) |
| Head, slides and tilts | left (−70) · straight (0) · right (+70) |

Dragging projects the finger onto a smooth curve through these points and interpolates the joint angles. The other leg is fixed. The screen-right hand holds the prop.

| Round | Changed in the dark | First session |
|---|---|---|
| 1 | 1 arm, from hip or brow to out or up; hand-mark visible | Paşa |
| 2 | 1 arm + leg or head | Testili Hanım |
| 3 | Prop swapped (true one and a decoy on the floor) + 1 part, not the prop arm | Paşa: his sword is now a **pırasa** (leek) |
| 4 | Two statues traded an item + 1 screen-left arm | Paşa sucks Bebek's **dummy**, Bebek wears Paşa's **moustache** |

**Randomising.** From session 2, statues come from a shuffled bag. Home poses are rolled freely, but the two arms always differ. Props and impostors: Paşa sword / leek, umbrella; Hanım jug / teapot, pumpkin; Diskçi Dayı disc / lahmacun, pan lid; Borazan Bebek trumpet / carrot, funnel. Trades: hand props, headgear, or moustache ↔ dummy (Paşa and Bebek only).

**Ramp for regulars.** After a session with at most one failed check, round 2 changes 3 parts, round 3's true prop may be any of the three, and round 4 changes an arm on both statues.

**Rıza comes in** 0.6 s after release if all is right; 1.2 s after release once every wrong part has been moved since his last check; after 7 quiet seconds if anything has moved; or when tapped. Touching a part sends him back.

- **Right:** he copies the pose, balances proudly, nods. Round complete.
- **Wrong:** he copies it, wobbles, sits down, *küt!* Nothing is undone. Wrong parts tremble and shed dust until touched. Second failure: a pale **dust ghost** shows the home position. Third: the postcard stays up. Fourth: wrong parts snap home from any release.

## 4. Touch → response

Hit areas are at least 120 units across at any scale, centred on hand, foot or head. Parts beat props, props beat scenery.

| Touch | Response |
|---|---|
| Drag a part | Grinding follows speed, dust trickles, a note at each notch; the statue's eyes follow the finger |
| Release, early or not | Snaps to the nearest notch in 0.18 s: TOK. The right notch sounds no different; Rıza judges |
| Tap a part | Steps one notch, back and forth, at most every 0.25 s |
| Wrong bend | Stays. Rıza's copy: arm = windmills; leg = three hops; head = tips like a slow tree; prop = sniffs it cross-eyed. All end *küt* |
| Drag a floor object | On the statue or within 150 of the prop hand: swaps with the held one. Elsewhere: slides back |
| Drag a traded item | Past the midpoint between statues: both items fly home. Before it: floats back. Other round 4 parts only knock |
| Tap an object or item | Hops; a dotted arc shows where it can go |
| Cord: tap, or pull 40+ | Look phase: the dance. Bending phase: 2 dark beats of shimmying, child's pose kept |
| Cord again within 1 s | Tassel jingles, light stays |
| Tap in the dark | Coloured spot, darbuka *tek*; the dancer hops towards it |
| Statue's body, window, plinth | *Tok tok*, puffed chest; pigeon shuffles; thud |
| Mashing, resting hand | First pointer only; Rıza waits for quiet |

## 5. Layout

Top corners (130 × 130) stay empty. At scale 1 a figure is 475 tall and reaches ±235. Positions are centres.

| | Landscape 1000 × 700 | Portrait 700 × 1000 |
|---|---|---|
| One statue | x 500, feet y 560, scale 1 | x 350, feet y 800, scale 1.1 |
| Two statues, scale 0.72 | x 340, 682, feet y 560 | x 180, 520, feet y 720 |
| Plinth | 240 × 80 below feet, scaled | same |
| Tassel, from a wall lamp | (85, 350), hit 130 × 200 | (85, 230), hit 130 × 160 |
| Rıza, archway | (915, 465), 150 × 270 | (610, 865), 150 × 250 |
| Floor objects, 130 × 130 | (230, 615), (690, 615) | (110, 925), (310, 930) |
| Postcard | (860, 290), 240 × 300 | (590, 265), 200 × 250 |
| Card rack, 150 × 110 | (240, 110) | (350, 85) |
| Finale spots, scale 0.5, feet | (260, 480), (450, 390), (640, 490), (830, 400) | (200, 460), (500, 420), (190, 690), (510, 700) |
| Finale cards | row of 8, 110 × 120, y 635 | 2 rows of 4, 150 × 120, y 800, 930 |

At most 9 touchable things at once (round 3).

## 6. Art

**Day:** wall `#DCE4EA`, cream `#FBF3E0`, floor `#F0ECE2` / `#C9D3DC`, marble `#F4F1EA`, shade `#D5DAE0`, joints and plinths `#AEB9C6`, stone cheeks `#EBCFC9`. Accents: tassel and slippers `#D93A4A`, lantern `#FFC84A`, leek `#5FA14A`, uniform `#3D5A80`.

**Dark:** hall `#2A1248`, beams `#6A2BD9` and `#FF2E93`, silhouettes `#1B0B33` rimmed `#FF6FB5`, eyes `#FFF6C9`.

- **All:** capsule limbs, visible ball joints, egg torso, dot eyes.
- **Mermer Paşa:** barrel chest, onion-shaped kavuk, moustache of two fat commas wider than his face, stubby sword.
- **Testili Hanım:** bell skirt with a slit for the moving leg, plait, flower crown, round jug.
- **Diskçi Dayı:** triangle torso, tiny shorts, huge chin, laurel.
- **Borazan Bebek:** stacked circles, fat limbs, bonnet, dummy, trumpet.
- **Bekçi Rıza:** pear shape, peaked cap, sleepy half-lids, bushy brows, lantern, red slippers.
- **Hall:** three tall windows, chequered floor, archway.

**Key animations:** dancers hit a new notch each beat with a hip swing; statues hold their breath while Rıza looks; plinths glide out left, in right between rounds (0.8 s). Lights crossfade in 0.2 s, at most once a second; beams drift, never strobe.

## 7. Sound and spoken lines

**Day:** hush, slow clock, sparse celesta. **Dark:** 104 bpm darbuka (*düm tek, tek düm, tek*), sneaky plucked bass in A hicaz. Arm notches play A, C♯, D, E on a stone marimba. **Effects:** *çıt*, grind, TOK, dust hiss, *şıpıdık*, *küt*, jingle, leek squeak.

**Tipi**

| When | Line |
|---|---|
| Look, Paşa in round 1 | "Paşa'ya iyi bak. Sonra ipi çek!" [Look well at Paşa, then pull the cord!] |
| Look, others | "İyice bak. Sonra ipi çek!" [Look well, then pull!] |
| Look, round 3 | "Eline de iyi bak!" [Look at the hand too!] |
| Look, round 4 | "Bak, şimdi iki heykel var!" [Look, two statues now!] |
| Lights on, 1 | "Aaa, heykel oynamış! Hadi, kolunu düzelt." [It's moved! Fix its arm.] |
| Slippers, first time | "Şşt! Bekçi geliyor. Şıpıdık, şıpıdık…" [Shh! Guard's coming. Flip-flap…] |
| Lights on, 2 | "Bu sefer iki yeri oynamış!" / "Bu sefer üç yeri oynamış!" [Two / three bits moved!] |
| Lights on, 3 | "Aaa! Pırasa mı o?" [Is that a leek?] / other props: "Elindeki bu muydu sahi?" [Was it really holding that?] |
| Lights on, 4 | "Aaa! Bebeğin bıyığı çıkmış!" [The baby's grown a moustache!] / other trades: "Bunlar değiş tokuş yapmış!" [They've done a swap!] |
| Failed check | "Bak, şurası titriyor, toz döküyor." [That bit's trembling, dropping dust.] |
| Done, 1 | "Kolunu tam yerine oturttun!" [You set the arm in place!] |
| Done, 2 | "İkisini de hatırladın!" / "Üçünü de hatırladın!" [You remembered both / all three!] |
| Done, 3 | "Pırasa gitti, kılıç geldi!" [Leek gone, sword back!] / "Eline doğrusunu verdin!" [You gave it the right one!] |
| Done, 4 | "Oh, herkes kendininkini aldı!" [Phew, everyone's got their own!] |
| Finale | "Bekçi uyudu. Çek ipi, oynasınlar!" [Guard's asleep. Pull, let them dance!] |
| Everyone pass | "Bu hareketlerin hepsini sen yaptın!" [You made all these moves!] |
| Free dance | "Karta bas, hepsi öyle yapsın!" [Press a card, all do it!] |
| Last lights-on | "Aaa, bekçi de oynamış!" [Oh, the guard danced too!] |
| Sticker | "Bıyıklı Bebek artık senin!" [Moustache Baby is yours now!] |
| Secret poses | "Zeybek!" · "Göbek havası!" [Belly dance!] · "Eyvah, eyvah!" [Oh dear!] |
| Hints | "İpi çek, bak ne olacak!" [Pull, see what happens!] · "Tut şuradan, çevir bakalım!" [Grab here and turn!] · "Öncekini bul, eline ver." [Find the earlier one, hand it over.] · "Herkes kendininkini geri alsın." [Everyone take yours back.] · "Bak, kartta böyle duruyor." [It stands like this on the card.] |

**Bekçi Rıza** (lower, slower): "Böyle miydi bu? Dur bakayım…" [Was it like this? Let me see…] · after a bump "Ay, popom!" [Ow, my bottom!] or "Oy oy oy, belim!" [Oh, my back!] · right "Hımm, tıpkı karttaki gibi." [Hmm, just like the card.] · leaving "Heykel mi oynadı? Yok canım…" [Did the statue move? Nah…]

**Tile:** "Heykel Oynadı! Işık sönünce kim oynuyor?" [Who dances when the light goes out?]

## 8. Hints

- **Idle 4 s, look phase or finale:** ghost hand tugs the tassel.
- **Idle 5 s, nothing moved:** a wrong part wobbles and a ghost hand grips it, without showing where it goes. After a move, Rıza's visit is the hint.
- **Tipi tapped while bending:** the postcard shows the home pose for 4 s or until a touch, as often as wanted. Otherwise Tipi repeats the current line and ghost hand.

## 9. Payoffs

**Round (3 s).** Behind Rıza's back the statue throws a hip, *düm!* He whirls round: frozen. Again, *düm tek!* Frozen, but still swaying. "Heykel mi oynadı? Yok canım…"

**Session (about 25 s).** Rıza nods off on a bench; the child pulls the cord.

1. **Cards.** Every snap stored the touched statue's whole pose, no duplicates. The dance takes up to 8: those Rıza fell over (at most 4), the 4 right ones, then others, in the order made. Cards line the floor and light up on their beat.
2. **Solo pass,** 2 beats a pose: its own statue in one big spot, alternately zeybek-style (slow sweep, knee dip, GÜM) and göbek-style (belly shimmy).
3. **Everyone pass,** 1 beat a pose, each statue in its own scattered spot.
4. **Free dance:** press a card and all four strike it on the next beat. Ends on a cord pull or 12 s without a touch.
5. **Lights on.** Four statues stand in place, and on a fifth plinth, front centre, Rıza is frozen in the last pose he fell over (or else the last one danced), one slipper off. His eyes slide to the child.

**Sticker:** marble Bebek wearing Paşa's enormous moustache.

## 10. Replay and secrets

- **Three secret poses** (rounds 1–3, any head): *Zeybek*, both arms out, knee up; *Göbek havası*, both arms up, leg kicked out; *Eyvah*, both hands on brow, leg planted. The statue performs it for 2 beats and its card stays in Rıza's rack. Empty slots show outlines; tapped, found cards dance.
- Bending wrong on purpose pays: new tumbles, a sillier dance.
- **Saved:** sessions finished, last session's failed checks, secret poses found.

## 11. Tile icon

Paşa mid-göbek, hip out, moustache flying, leek raised like a sword, in a pale spot on magenta `#FF2E93`.

## 12. Edge cases and scope cuts

- **Rotation:** state is notch numbers; snap any dragged part, then redraw.
- **Pointer cancel, app hidden:** counts as release; dance and timers pause.
- **No sound:** beats pulse as rings on the floor, lantern glow announces Rıza.
- **Leave out:** free elbows, second moving leg, paintings, visitors, sneezes, giggling, dancers in a line, timers, scores, saved dances.
