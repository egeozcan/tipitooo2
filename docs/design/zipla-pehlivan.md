# Zıpla Pehlivan [Bounce, Wrestler!]

`zipla-pehlivan` · cause-and-effect contraptions · 5 short rounds, about 3 minutes, then open play

## 1. Pitch

At a sunset funfair, enormous, solemn wrestlers ride a turning wheel of soft dough. Pull out a bump, let go, and everybody waits… HOPPAAA! Up he goes, squealing like a toddler.

**Core verb:** pull the dough and let go.

## 2. First 10 seconds

- **0 s** Pehlivan Hüsmen sits bolt upright. The wheel creeps, a red button wobbles. Input is live.
- **1 s** "Hamuru çek, sonra bırak!" A ghost hand pulls the left-hand button outwards.
- **3 s** The child pulls, *gıııcır*, and releases, *löp*. Hüsmen eyes the bump. Drum roll. *Gluk.* His moustache trembles.
- **5–6 s** BOING! "Hoppaaa! Daha yüksek!" DAN! A bulb lights; a rolling pin presses the bump smooth. Again!

## 3. Core loop and rounds

**Pull → release → wait → ride → pressed smooth.**

### The machine

- **Outline:** 0° is the top, clockwise; radius R plus eight independent offsets `d` (−80 to +120), one per red button, 45° apart, cosine-eased between.
- **Rolling pin**, where the wheel leaves on the right: presses ridden shapes smooth, *pırrr*, and hops over unridden ones. So each success needs a fresh pull, and *where* you pull decides who rides: left of everyone, all fly; between two, only the later.
- **Kick** `p`: only a button standing out at least 15, and below neither neighbour, kicks. p = its height above the lower valley beside it (walk downhill each way until the dough stops falling). The pin pressing a neighbour never weakens a kick still on its way.
- **Seats** move vertically, resting on the outline at their x (0.08 s lag). A ride fires when a button's x passes the seat's, or on release directly beneath it.
- **Speed:** 22°/s (12°/s before the first touch). If nothing shaped is within 45° before a rider, the next unridden shape whizzes there within 1 s, round the back if necessary; if the last ride was over 3 s ago, right up to him.
- **Busy hands never postpone a ride** (rounds 1–3; round 4 allows time to build). Grabbing other dough while an unridden shape is on its way first whizzes that shape under its rider (0.5 s at most); then the button nearest the finger jumps to it, stretched by the pull so far.

| Passing | Ride (flat: he yawns) |
|---|---|
| **Hill**, p 15–54 | Rocked like a baby: eyes droop, thumb creeps to mouth |
| **Bump**, p 55–99 | Tossed: his gap to the low bell + 0.75 × (p − 55), gravity 990 |
| **Spike**, p ≥ 100 | Rings any bell, leaves the screen. 0.8 s silence. *Pıt!* Floats back in 3 s under a tiny pink umbrella |
| **Dip**, d ≤ −35 | Sinks until only eyes and moustache show, then "Ce-eee!" |

**Faces are the gauge.** While dough is held, riders ahead show what is coming: drowsy smile (hill), gulp (bump), huge eyes, clinging on (spike), hands over head (dip).

### Goals

Each goal is an object at a seat, one bulb per success. Lit bulbs stay lit.

| Object | Success | Funny miss |
|---|---|---|
| Low bell | Bump or spike | Falls asleep below it |
| High bell, half off-screen | Spike | Bump: "Ay, az daha değiyordum!" |
| Tea tray, one big sugar per glass | Hill or dip: a sugar hops in, *cup*; the glass glows amber and clinks | Bump: tea flies into everyone's open mouths; glasses refill |
| Gull eyeing Dursun's ice lolly | Dip: its beak snaps on air | Bump: it steals a lick |

**Help:** after one miss the ghost hand shows the move. After every second miss Şaziye visibly fixes the next shape (0.4 s, before it rides) for the next unlit goal ahead: her long oven paddle pats it to 35 or presses a −50 dip; a flung pinch of yeast puffs it to 80 or 120.

### Session 1

| | Left, centre, right | Goal | New idea |
|---|---|---|---|
| 1 | –, Hüsmen, – | Low bell, twice | Out = up |
| 2 | –, Hüsmen, Dursun | Two low bells, once each; then the gull lands by Dursun | A bump travels; in = down |
| 3 | Dursun, Hüsmen, tray | Three sugars | Gentle |
| 4 | Dursun, Hüsmen, Minik | Three high bells | Huge: one spike = wave |
| 5 | Any | None | Yours |

- **Rounds 1–2:** outward pulls grow to at least 65. Until round 4, d stops at 95 and p at 99, saving the umbrella.
- **Gull:** until the lolly is safe, every button wears a floury thumbprint; a tap, or any push over 15 units, sinks it to at least −50.
- **Round 3** is a slow reveal. Sugar one: eyes blink from under the tray. Two: an enormous moustache unrolls on both sides. Three: up comes Minik. Meanwhile the giants are rocked fast asleep.

### Later sessions

**Session 2:** as above, with one bulb in round 1; low bell centre and high bell right in round 2; tray centre and Hüsmen's low bell right in round 3; **stale dough** in round 4, which stretches only to 70, so the child must push a dip, then pull the next button from the same spot (70 above −50 = 120).

**From session 3:** skip round 1 and deal rounds 2–4, one success per goal, never the same deal twice running.

- Shuffle the seats; spare ones stay empty. Dursun gets a low bell, high bell or gull; Hüsmen a low or high bell; Minik a low bell, high bell or one-glass tray.
- Round 2: two riders, different goals. Round 3: the tray plus one other goal. Round 4: all three, at least two kinds of goal, fresh or stale dough: 192 deals.

**The tea stays until the round ends**, so a bump meant for somebody else can spill it. Nothing is lost, but there are cleverer ways: pull *beyond* the tray, or push the bump flat once its bell has rung.

**Şaziye never laughs.** Each success lifts her mouth corner; a spill or stolen lick drops it. Finish a tray or gull round without either and she snorts, her bun springing open in a puff of flour; 1.5 s later the poker face is back.

### Round 5: open play

Night. The pin swings up: now every shape stays.

1. **Shape.** The wheel stands still under busy hands. After 2 s without a touch it creeps on, tossing whoever meets a bump and bringing smooth dough round; a touch stops it.
2. **Ride.** Once any two buttons differ by 15, the organ handle glows. It starts the 12-second ride.
3. **Bir daha!** The wheel stops, shape intact. Change a bump and ride again, as often as the child likes.
4. **Hang it.** After the second ride Şaziye lays her paddle on the counter, not glowing. Only *dragging* it onto the wheel ends the session; no tap or timer does.

**Between rounds** (4 s at most): payoff, fresh dough, next goals. **Also random:** starting angle, squeals, lolly colour.

## 4. Touch → response

A touch on the dough, or within 60 of its edge, grabs the nearest button; the wheel rolls up to 22° in 0.15 s to bring it under the finger, then follows the finger's angle. `d` changes by 120 × radial movement ÷ **reach**: 200, or the room left to 20 units inside the stage edge if shorter (never below 130). At 200, hills need 25–91 units, bumps 92–166, spikes 167+.

| Touch | Response |
|---|---|
| Pull out, release | *Gıcır, löp*; the wheel turns on within 0.15 s |
| Push in | *Fısss*, a floury dimple |
| Slide along the edge | Turns the wheel |
| Early release | The shape works; within 15 of zero it snaps flat |
| Tap (under 0.3 s and 15 units) | *Böp!* Steps to +40, +80, +120, flat; in session 1, rounds 1–2 start at +80, never flat. Never stops the wheel |
| Finger still for 2 s | Dough slips free; palms block nothing |
| Repeating the last round's trick | Out for the gull: stolen lick. Huge in round 3: tea everywhere. Tiny in round 4: asleep. Then the ghost hand |
| Tap wrestler | A tiny squeal escapes; he covers his mouth |
| Drag wrestler | Bucket lifts 40, springs back: "Pehlivan çekilmez…" |
| Tap bell, tray, gull | Soft *dın*, "Ama onu ben…"; tinkle; shuffle |
| Tap Şaziye | Stamps a ticket, *şak*: "Ben hiç gülmem…" |
| Organ | Coughs a chord. Round 5: drag the handle down 60, or tap; on a smooth wheel it pops back up |
| Baked wheel | Spins and toots. Round 5: hook and axle swap wheels; tap again to swap back |
| Paddle | Tap: *tak tak*, "Tekerini pişirip…" Drag: accepted within 150 of the dough, else slides home |
| Touch during the ride | Pokes a new bump |
| Mashing | Every tap answers; one sound per 0.1 s |

Wrestlers win touches above their bucket's bottom edge, dough below. The pin passes touches to the dough.

## 5. Layout

Positions are centres. In portrait a striped base covers the wheel below y 730.

| | Landscape 1000×700 | Portrait 700×1000 |
|---|---|---|
| Wheel hub, R | (500, 840), 320 | (350, 870), 260 |
| Visible rim | ±64° | ±57° |
| Resting rim, centre/side | y 520/583 | y 610/669 |
| Seats | x 310, 500, 690 | x 185, 350, 515 |
| Buckets, bottom 24 above rim | 130×80 | 120×80 |
| Low bells 90×90, touch 120 | centre (500, 60), sides y 112 | centre (350, 150), sides y 200 |
| High bells, lower rim | y 40 | y 90 |
| Gull 110×90, touch 120 | Dursun's seat, low-bell height | same |
| Rolling pin 110×40 | (790, 660) | (564, 690) |
| Şaziye | (90, 300), 130×140 | (105, 870), 140×190 |
| Hook, baked wheel | (90, 470), 130×130 | (250, 870), 130×130 |
| Paddle, round 5 | (85, 610), 150×120 | (405, 870), 120×190 |
| Organ with handle | (905, 470), 150×260 | (585, 870), 190×200 |

The booth stands behind Şaziye, hook and paddle. Two or three buttons show, 64 across, each owning over 200 units of rim. Top corners stay empty.

## 6. Art

**Palette:** stripe red `#E23B3B`, cream `#FFF4E0`, dough `#F6DDB0`, stale dough `#E3B97A`, crust `#C98A4B`, bulb `#FFD45C`, umbrella `#FF6FB1`, trousers `#3B3340`. Sky by round: `#FFC79E`, `#FFAE8A`, `#F58A7A`, `#8E5A86`, `#33265A`.

- **Wheel:** dough disc, red bun swirl so turning shows, eight red buttons. Stale: dark, crackly.
- **Buckets:** striped tubs on springs; the front hides the legs.
- **Wrestlers, one rig:** rounded torso, circle head, short arms, two moustache leaves hinged at the nose, sash, knee-length trousers, bare feet.
  - *Hüsmen:* 170 wide, 140 above the bucket, green sash `#2F8F6B`.
  - *Dursun:* 150×150, drooping moustache, blue sash `#3A6FB5`, lolly held high.
  - *Minik:* 100×100, mustard sash `#E0A030`, moustache wider than himself.
- **Biletçi Şaziye:** towering orange bun, ticket necklace, long wooden paddle.
- **Around them:** striped rolling pin on a springy arm, booth, bunting, tent tops, unlit bulbs.

**Key animations:** waiting (eyes follow, gulp, tremble); toss (squash, stretch, two bounces); landing (tidies moustache, checks nobody saw).

## 7. Sound and spoken lines

**Music:** a wheezy barrel-organ waltz *driven by the wheel*, one step per 7.5°; a whizz is one rushing scale. A drum roll fills the last 45° before a seat. In the ride, and on the baked wheel, the organ reads the dough like a punched card: hill *tüt*, bump *TÜÜT*, spike a whistle, dip a rude *böö*.

**Effects:** dough *gıcır, löp, fıs, böp*, stale *kıtır*; BOING; yeast *pof*; bells and glasses G4, C5, E5; umbrella *pıt* and slide whistle. Huge Hüsmen squeals highest; Minik's is a deep "hooo".

**Tipi**
- "Hamuru çek, sonra bırak!" [Pull the dough, then let go!]
- "Hadi, iki çan da çalsın!" [Let's ring both bells!]
- "Hamuru içeri it, Dursun saklansın!" [Push it in, hide Dursun!]
- "Küçücük çek, şekerler erisin!" [Pull a teeny bit, melt the sugar!]
- "Çan taa yukarıda! Kocaman çek!" [The bell's waaay up! Pull it huge!]
- "Önce çukur yap, yanından çek!" [Make a dip first, pull beside it!]
- "Çayı dökmeden çanı çalabilir misin?" [Can you ring it without spilling tea? (tray plus bell)]
- "Bak bakalım, kim ne istiyor?" [Let's see who wants what! (other deals)]
- "Üçünü de uçurdun!" [You made all three fly!]
- "Bu teker senin, istediğin gibi yap!" [This wheel's yours, make it your way!]
- "Hazır mısın? Çek kolu, dönelim!" [Ready? Pull the handle!]
- "Aaa! Nereye gitti bu?" [Where did he go?]

**Şaziye**
- "Geliyor… geliyor… geliyooor!" [Here it comes…]
- "Taze hamur geldi!" [Fresh dough!]
- "Bu hamur bayat, pek uzamıyor!" [Stale dough, it hardly stretches!]
- "Pat pat! Oldu sana tepecik!" [Pat pat! There's your little hill!]
- "Azıcık maya, bak nasıl kabarır!" [A pinch of yeast, watch it puff!]
- "Ben hiç gülmem, boşuna bekleme!" [I never laugh, don't wait for it!]
- "Tekerini pişirip asalım mı?" [Shall we bake your wheel and hang it?]
- "Tekerin burada asılı, yine gel!" [Your wheel's hanging here, come again!]

**Hüsmen**
- "Hoppaaa! Daha yüksek!" [Wheee! Higher!]
- "Öhöm! Pehlivan dediğin ciddi olur!" [Ahem! A real wrestler is serious!]

**Dursun**
- "Martı dondurmama bakıyor, saklayın beni!" [The gull's eyeing my lolly, hide me!]
- "Hey, yalama! O benim dondurmam!" [No licking! That's mine!]

**Minik**
- "Ce-eee! Ben hep buradaydım!" [Peekaboo! I was here all along!]
- "Sıkı tutunun, şemsiye bende!" [Hold tight, I've got the umbrella!]

**Any wrestler**
- "Ce-eee!" [Peekaboo!]
- "Ay, az daha değiyordum!" [Nearly touched it!]
- "Ama onu ben çalacaktım!" [But I was going to ring that!]
- "Pehlivan çekilmez, hamur çekilir!" [Pull dough, not wrestlers! ("çekilmez": also "unbearable")]
- "Korkmayın, şemsiyem var!" [Don't worry, I've an umbrella!]
- "Bir daha! Bir daha!" [Again! Again!]

**Tile:** "Zıpla Pehlivan! Kim en yükseğe uçacak?" [Who'll fly highest?]

One voice at a time; no line repeats within 6 s.

## 8. Hints

- **6.5 s idle:** the ghost hand makes the right pull or push for the first unlit goal, just before that seat, beyond a tray if possible; never while a useful shape is coming.
- **Round 5:** pull, push, slide; once shaped, the handle. With the paddle out, 20 s without a touch shows it being dragged.
- **Tipi tapped:** the round's line and ghost hand at once.

## 9. Payoffs

- **Round 1:** Hüsmen tidies his moustache: "Öhöm!…" A giggle leaks out.
- **Round 2:** the baffled gull checks under its own wing and leaves. A solemn handshake, then both squeal.
- **Round 3:** the tray rises. Pehlivan Minik was under it all along: "Ce-eee!…" The sleepers jump awake and hide their thumbs. He drains the tea; his moustache curls up, *tınn*.
- **Round 4:** the last bulb also launches everyone still seated. Three empty buckets. Three pink umbrellas sway down.
- **The ride:** every bulb lights. Three laps at 72, 90 and 120°/s. Every kick tosses, hills included; flights shorten to fit the next; spike riders drop straight back in.
- **First ride's end:** brake! All three fly off the top. Silence. Empty buckets squeak. *Pıt.* **One** tiny umbrella: Minik holds it, huge Hüsmen hangs from Minik's foot, Dursun from Hüsmen's. "Sıkı tutunun…" After 3 s (the dough stays live), KÜT: all in one bucket, moustaches stacked. "Bir daha!…" Later rides: a 2 s tumble into the wrong buckets.
- **Session:** Şaziye bakes the wheel golden and hangs it on the hook, tooting. The wrestlers salute solemnly. One squeal escapes.
- **Sticker:** Hüsmen in his bucket under the tiny pink umbrella.

## 10. Replay and secrets

- **Baked wheel:** the hook holds the latest one, ready to ride next session.
- **How high?** A spike beside a dip kicks harder. What he brings back shows how high he went: p 130+ a cloud as a wig, 160+ a star stuck in his moustache, 190+ the moon's nightcap.

**Saved:** session count, last deals, the baked wheel.

## 11. Tile icon

On peach, Hüsmen bursts squealing from a striped bucket, moustache flapping; one fat dough bump below.

## 12. Edge cases and scope cuts

- **Rotation:** keep shape and progress; airborne riders land.
- **Lost pointer:** a release. **App hidden:** pause. **Leaving early:** the last ridden wheel is on the hook next time.
- **Bump under an airborne rider:** he bounces again on landing. Rounds end after landings.
- **All eight pulled out equally:** round again, no kick; the riders shrug.
- **No voice:** faces, bulbs, thumbprints, sugar and handle carry every goal.
- **Light safety:** at most two bulb changes per second.
- **Leave out:** scores, crowds, wrestling, jokes about size.
- **Cut first:** what he brings back. **Never cut:** the wait, the squeal, "Ce-eee!", the rolling pin, Minik under the tray, the shared umbrella, riding again.
