import type { Cast } from '../../kit'

/** Everybody but Tipi who speaks. The keys are the same as in L. */
export const CAST: Cast = {
  kral: { voice: 'man', style: 'a delighted big baby of a king: round, spoilt, giggly, every ride is the best thing that ever happened to him; never mean' },
  rifki: { voice: 'grandpa', style: 'old palace butler, perfectly flat and slow, polite, no emotion whatever happens; the deadpan is the joke' },
}

export const L = {
  tipi: {
    start: 'Tut halının ucunu, kaldır, bırak!',
    /** What the next lift should be like, by size. */
    lift: {
      1: 'Azıcık kaldır, yeter!',
      2: 'Ne az ne çok, tam ortası!',
      3: 'Kaldır kaldır, kocaman olsun!',
      4: 'Bir tane yolla, hemen bir daha!',
    },
    crown: 'Kralı tam tacın üstüne kondur!',
    lumps: 'Her hoppalaya bir şeker! Yetecek mi?',
    flight: 'Tut uçanı, koy istediğin yere!',
    exit: 'Doyduysan kapıyı kapatıver!',
  },
  kral: {
    lazy: 'Yürümeye üşendim!',
    back: 'Yine acıktım!',
    ride: 'Hoppalaaa!',
    again: 'Bir daha, bir daha!',
    tickled: 'Gıdıklandım! Biraz daha!',
    notMe: 'Beni değil, halıyı kaldır!',
    chandelier: 'Avize de pek rahatmış!',
    frame: 'Resimde ne güzel çıkmışım!',
    step: 'Popom basamağa tosladı!',
    crownless: 'Taçsız kahvaltı mı olur?',
    arrived: 'Oh, hiç yorulmadım!',
    table: 'Uzanamıyorum ki!',
    hovering: 'İndir beni, çayım soğuyor!',
    /** What he wears after the crash. */
    wears: {
      teapot: 'Çaydanlık başımın tacı oldu!',
      egg: 'Kafama yumurta kondu!',
      simit: 'Taktım simidimi, hadi denize!',
      cloth: 'Dürüm oldum!',
    },
    exit: 'Her sabah böyle kahvaltı isterim!',
  },
  rifki: {
    hop: 'Hoppala.',
    runBack: 'Hani yürümeye üşeniyordunuz, kralım?',
    tea: 'Soğumasın diye ben içiyorum, kralım.',
    reward: 'Buyurun efendim, bu çay da size.',
  },
} as const
