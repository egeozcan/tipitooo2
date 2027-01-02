# Tipitooo 2

Twenty minigames in Turkish for children from four years on, in one small web app. Tap a picture, play for a few minutes, get a sticker. There is
nothing to read, no advertising, no score, no way to lose, and nothing leaves the device. It works on tablets, phones and computers, in both orientations,
and without a network once it has been opened.

## Run it

```bash
npm install
npm run dev
```

`npm run build` writes the finished app to `dist/`. It is a folder of static files that runs from any web server, also from a sub-folder.

Everything that is merged into `main` is built and published at <https://egeozcan.github.io/tipitooo2/> by `.github/workflows/pages.yml`.

## The games

| Game | What it practises |
|---|---|
| Zıpla Pehlivan | Neden ve sonuç, önceden düşünme |
| Patates Hamamı | Ortak özelliği bulma, gruplama |
| Kaçtı Dondurma! | Çizgi takibi ve yazıya hazırlık |
| Fokur Fokur | Sıralama ve tarif uydurma |
| Sakalda Ne Var? | Parçadan bütünü tanıma |
| Çek Perdeyi! | Renk karıştırma |
| Hoppala Kral! | Kuvvet ayarı ve planlama |
| Kaptan Tuvalette! | Yol bulma |
| Hohla Çiz | Serbest çizim ve hayal gücü |
| Bacaklarım Nerede? | Parçaları eşleştirme |
| Heykel Oynadı! | Görsel hafıza ve dikkat |
| Cumburlop! | İlk kodlama: adımları sıralama ve plan yapma |
| Kay Biraz! | Ona kadar sayma |
| Tık Tık, Kim O? | Ritim |
| Yuvarlan Lokma | Zihinde döndürme, tahmin |
| Gülmekten Çatladık | Duygular ve neden-sonuç |
| Terlik Terlik Simit | Örüntü kurma |
| Yorgan Gitti! | Denge ve neden-sonuç |
| İki Burunlu Kamyon | Simetri ve uzamsal düşünme |
| Muz Buz Tuz | İlk harfler ve uyaklar |

Every game has its own folder in `src/games/`. Whatever has a `meta.ts` there appears in the menu; `src/games/order.json` only sets the sequence.

## How it is made

- TypeScript and Vite, without a framework. All pictures are drawn in code as SVG. Voices, special noises and most of
  the music are recorded (see below); notes and small noises are synthesised, and so is everything whose recording is missing.
- `src/kit/` is the small game kit that all games share: touch, movement, voice, sounds, drawing and help. [docs/KIT.md](docs/KIT.md) explains it.
- [docs/DESIGN_BRIEF.md](docs/DESIGN_BRIEF.md) says what makes a game good for this age, and `docs/design/` has the plan of each game.
- `src/games/_ornek/` is a small example game. It only shows up in development, at `/?dev#_ornek`.

## Check it

```bash
npm run check -- kay-biraz
```

plays a game in a real browser on every screen size: as a robot that does everything right, as a clumsy child, with wild tapping, with the screen being
turned, and a second time. Pictures of it land in `.shots/`. `npm test` does this for all games. Both need Playwright with Chromium.

## Voices and sounds

What the characters say stands in `lines.ts` of each game, and the recorded noises in `sounds.json`.

```bash
node scripts/build-audio.mjs --dry
```

lists what would be recorded, without doing it. Without `--dry`, the script records everything new through fal.ai, listens to each clip again to check that the right words were
said, and packs them into `public/audio/`. This needs access to `fal.run` and costs money. Lines without a recording are spoken by the device's own Turkish voice.

The background music is made with `scripts/build-music.mjs` from the descriptions in `scripts/music.config.json`: instrumental loops in `public/audio/music/`, in the
key of the game that uses them.

The font is Fredoka. It lacks the letters ğ, ş and İ, so `scripts/make-font.py` builds them from its own parts.
