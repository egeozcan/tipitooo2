# Hohla Çiz [Breathe on It and Draw]

id `hohla-ciz` · selector voice: **"Hohla Çiz! Cam buğulandı, gel çizelim!"** [The glass has steamed up, come and draw!]

## 1. Pitch

On a rainy evening bus the child draws on the steamed-up window. The lines are clear glass, so the passing city colours them in, and whoever waits at the stop ends up *wearing* the drawing: the same moustache on an uncle, an auntie and finally a watermelon.

**Core verb:** rub a finger on foggy glass.

## 2. First 10 seconds

- **0 s** A fogged window fills the stage, city lights dim behind it. Rain, engine hum, wipers. Touch works at once, even during speech.
- **1 s** A ghost finger draws one curve and fades. "Cam buğulanmış! Parmağınla çiz bakalım."
- **2–5 s** The child rubs: *gıcırrr*, a fat, glowing clear line.
- **1.2 s after the first mark** A huge taxi overtakes, *vınnn*, and the whole line sweeps yellow.

## 3. Core loop and rounds

One ride is five windows, about 4 minutes. Each: fresh fog → draw freely → **ring the bell when finished** → payoff → the picture becomes a postcard pegged to the pole → all passengers "Hoooh!". The bell always means "next". It lights after 120 units of line (a dot counts as 30).

| Window | New idea | Behind the glass | After the bell |
|---|---|---|---|
| 1 | Finger only | District, taxi first | One face leans in |
| 2 | Drips; the girl's breath | District | One face leans in |
| 3 | Anneanne's fluffy cuff | District | One face leans in |
| 4 | Drawing on faces | Stop, queue of three | Next in queue |
| 5 | Neon lines | Dark tunnel | Last stop, fireworks |

**Windows 1–3, the stop.** The bus brakes and a head slides up behind the drawing, centred on its bounding box (clamped to glass x 200–520, y 190–370), so any scribble lands as hair, beard or glasses. The face studies the drawing and speaks once; the child may draw on it. It leaves on the bell, or after 4 s once no finger has been down for 3 s.

**Window 2.** After the first drip, or 8 s of drawing, the girl holds a huge breath, cheeks puffed, for 6 s. Tapped, she fogs the window; otherwise she puffs sideways. Only a tap or the bell ever fogs a drawing.

**Window 4.** The first person waits behind fresh fog, head centre (360, 290). The bell slides them out left (0.5 s); the drawing hangs alone; the next slides in from the right (0.6 s) wearing it. The child may add more; the bell stays lit. The third guest is never human; the bell after that makes the postcard.

**Window 5.** The bell drives the bus out of the tunnel with the drawing still on the glass.

**Randomised:** three of five districts; a vehicle every 7–9 s from a shuffled bag (taxi, fire engine, tram, ribboned wedding car); two of four people; umbrellas; the third guest (first ride: watermelon, then unseen ones first). From the third ride, drips and cuff are there from window 1.

## 4. Touch → response

Distances use glass space, 720 × 560 units in both orientations.

| Touch | Response |
|---|---|
| Drag on glass | Clear line 38 wide, stamped every 8 units, no snapping. |
| Tap on glass | Clear dot 44 across, *cik!* |
| Early release | The line ends in a bead of water. |
| Sliding off the glass | Line stops at the frame, resumes on re-entry. |
| Rubbing one place (600 units of path within a 90 radius) | A fat drop swells for 0.5 s, then wriggles down 90–260 units, leaving a line 26 wide. One per 1.5 s at most. |
| Touching a moving drop | It splits in two, *cip!* |
| Dragging the cuff (grab radius 75) | Wipes 130 wide, *vıjjt*. Released, it hops back to the sill in 0.4 s. Tapped, it fluffs up. |
| Girl | "Hoooh!": the whole window fogs in 1.1 s. |
| Dozing man | Snores, hat lifts, his half of the window fogs. |
| Baby | Enormous breath, tiny *hıh*: a fog circle, radius 50, on the end of the last line. More taps step back along it by 60: a secret undo. |
| Anneanne | Pats her cheeks and praises the picture, or chuckles. |
| Lit bell | *Din-don!* Next. |
| Unlit bell | Soft *dınk*, ghost finger on the glass. |
| Drawing on a face | Eyes follow the finger. Within 60 of the nose it wrinkles and giggles. |
| Postcard | Grows to 2.2×, flips to an older picture, returns after 2 s. |
| Bus wall, seats | *Tok tok*, hanging straps swing. |
| Mashing | Glass: dots, each a new note. Bell: accepted once per 1.6 s. Passengers finish one breath before the next. |

No action is wrong. Fog spreads as a ring 60 wide, so lines drawn behind its edge survive.

## 5. Layout

**Landscape 1000 × 700**
- Glass x 140–860, y 14–574.
- Passengers, centre y 635, hit 130 × 130: girl x 215, man 380, baby 545, Anneanne 715.
- Bell (930, 330), radius 65.
- Postcards on the left pole, x 70, y 200 / 325 / 450, hit 116 × 116.

**Portrait 700 × 1000**
- Glass scaled 0.889: x 30–670, y 150–648.
- Passengers, y 745, x 110 / 270 / 430 / 590, hit 150 × 150.
- Bell (350, 912), radius 72.
- Postcards on the top rail, y 72, x 225 / 350 / 475.

The cuff (130 × 110) rests at glass (645, 500). Both 130 × 130 top corners stay empty. Ten touchable things at most.

## 6. Art

**Palette:** fog `#93A8BA`, breath edge `#C9D5DE`, night `#1E2A52`, bus wall `#E9DCC3`, seats `#2F7F86`, poles `#F2B33D`, bell `#E8402C`, taxi `#FFC21A`, neon `#FF4FA0` `#35E0D0` `#FFD23F` `#8C5CFF`.

**Layers, back to front**
1. *Street canvas*: vivid collage scrolling left at 90 units/s.
2. *Glass canvas*, redrawn each frame: fog at 84% opacity plus the face at a stop, with the **line mask** cut out of both. The mask is the only drawing state: finger, cuff and drips add to it, breath removes from it.
3. Raindrops, bus interior, passengers, cuff.

Lines cut through the face and show the **umbrella pattern** filling the window behind: a moustache is bold red polka dots on a pale misty face. Each guest brings another umbrella (red dots, yellow stripes, green checks), so the drawing changes colour.

**Districts:** 1600-unit looping strips of about 12 big shapes, bright over 70% of their height, no greys near the fog.
- Pazar [market]: red-cream awnings, orange fruit.
- İtfaiye [fire station]: red doors, yellow ladder.
- Köprü [bridge]: violet cables, cream lamps.
- Liman [harbour]: teal sea, white ferry.
- Lunapark [funfair]: pink wheel, yellow bulbs.
- Tunnel: near-black, two neon arches per second.

Vehicles are 620 × 330, enough to colour a whole drawing. Small umbrella people on the pavement wave when a line is finished.

**Passengers:** girl, round face, mustard scarf of stacked ovals; man, long face, shut eyes, tall plum hat; baby, big circle, one curl, yellow sling; Anneanne, white bun, round glasses, lilac cardigan, loose pink pompom cuff. To breathe they rise 60, swell to 1.2, blow and sink.

**Queue:** all heads have radius 165, eyes (±62, −20), nose (0, 30), mouth (0, 85), so one drawing fits everybody. People: bald uncle, auntie with a bun, freckled girl, child in a yellow rain hood. Third guests, held up by two mittens: watermelon, cat, cabbage, simit. Only the cat has eyes; the others get whatever was drawn.

## 7. Sound and spoken lines

**Effects:** squeak (soft sine chirp plus noise, tuned to the chord, higher towards the top, quieter after 15 s), drip, woolly wipe, breath, snore, bell, brakes *fısss*, vehicle whoosh, peg *çıt*, firework *fiyuu–pat*, sung "Oooo!".

**Music:** slow vibraphone and double bass, 84 bpm, wipers as brushes; muffled and echoing in the tunnel, bells for the fireworks.

**Spoken lines** (each at most once per window):

*Tipi*
- "Cam buğulanmış! Parmağınla çiz bakalım." [The window's steamed up! Draw with your finger.]
- "Taksi geçti, çizgin sapsarı oldu!" [A taxi passed, your line went bright yellow!]
- "Bitince zile bas, duralım." [Ring when you're done, we'll stop.]
- "Şıp! Damla da çiziyor!" [Drip! The drop is drawing too!]
- "Atkılı kıza dokun, cama hohlasın!" [Tap the girl in the scarf, she'll breathe on the glass!]
- "Şapka mı, gözlük mü, bıyık mı?" [Hat, glasses or moustache?]
- "Zile bas, sıradaki gelsin!" [Ring the bell, next one please!]
- "Aaa, ona da yakıştı!" [Oh, it suits them too!]
- "Karpuza bak, karpuza da yakıştı!" [Look, it even suits the watermelon!]
- "Kediye de yakıştı, miyav dedi!" [It suits the cat too, it said miaow!]
- "Lahana bile pek şık oldu!" [Even the cabbage looks smart!]
- "Bu simit kime bakıyor böyle?" [Who is this simit looking at?]
- "Tünele giriyoruz, sıkı tutunun!" [Into the tunnel, hold tight!]
- "Son durak! Herkes cama baksın!" [Last stop! Everybody look at the window!]
- "Cama dokun, havai fişek patlasın!" [Touch the glass, set off a firework!]
- "Parmağını cama sür, gıcır gıcır!" [Rub the glass, squeak squeak!]

*Others*
- Girl, first bell: "İnecek var!" [Somebody's getting off!]
- Anneanne, window 3: "Al kolluğumu, camı bir güzel sil!" [Take my cuff, give the glass a good wipe!]
- Anneanne, tapped: "Eline sağlık, pek güzel olmuş!" [Bless your hands, it's turned out lovely!]
- Man, woken: "Geldik mi? Gelmedik. Horrr…" [Are we there? We're not. Zzz…]
- Faces: "Aaa, bu ben miyim?" [Oh, is that me?] · "Kim çizmiş bunu? Bayıldım!" [Who drew this? I love it!]
- Nose: "Hih hih, burnum gıdıklandı!" [Hee hee, my nose tickles!]

## 8. Hints

| State | Hint after 6 s idle, or when Tipi is tapped |
|---|---|
| Nothing drawn | Ghost finger draws a curve; "Parmağını cama sür…" |
| Over 60% clear | Girl puffs her cheeks; "Atkılı kıza dokun…" |
| Window 3, cuff unused | Ghost hand drags the cuff; "Al kolluğumu…" |
| Bell lit | Bell pulses; "Bitince zile bas…" |
| Queue, nothing drawn | Ghost finger circles the head; "Şapka mı…" |
| Queue, something drawn | Next umbrella peeks in; "Zile bas, sıradaki…" |
| Fireworks | Ghost tap; "Cama dokun…" |

Idle speech plays twice per window at most. If the lit bell gets no touch for 25 s, it rings itself.

## 9. Payoffs

**Round:** a real face wears the child's drawing and reacts; the picture joins the pole.

**Session:** the bus stops above the harbour. Fireworks fill the child's lines with colour rings growing to 500 units in 1.6 s; all passengers pop up: "Oooo!" Ten bursts play over 12 s, and every touch draws *and* launches one behind the finger. It ends on the bell, after 12 s once untouched for 4 s, or at 35 s. The window, captured mid-burst, becomes a scalloped postcard, stamped *pat!*; then the shared celebration.

**Sticker:** a watermelon wearing finger-drawn yellow glasses and a curly moustache.

## 10. Replay and secrets

- Tap the man three times in 4 s: he wakes, lifts his hat (a smaller hat underneath) and dozes off.
- Tap all four passengers in 4 s: a "Hoooh" choir and pink fog.
- Every fourth ride it snows.
- Older children plan one drawing to suit auntie *and* cat.

**Saved:** ride count, third guests seen, and pictures from windows 4 and 5 as 360 × 280 JPEGs (newest eight). The pole opens with the newest three.

## 11. Tile icon

One foggy, round-cornered window on `#93A8BA`, filled by a pale round face; across it huge finger-drawn glasses and a curly moustache glowing yellow and red, a chubby fingertip finishing the last curl.

## 12. Edge cases and scope cuts

- **Rotation:** the mask is rescaled; the drawing survives.
- **Second finger, resting palm:** only the first pointer draws.
- **Flash safety:** at most two window-wide colour changes per second, each fading over 0.25 s or more, fireworks included.
- **No voice:** ghost finger, puffed cheeks and pulsing bell suffice.
- **Storage full:** postcards last this session only.
- **Leave out:** colour picker, stamps, shape recognition, gallery, driver, hot drinks, moving drawings.
- **Cut first if short of time:** snow, pink fog, wedding car. **Never cut:** tuned squeaks, colour sweeps, the queue, the fireworks.
