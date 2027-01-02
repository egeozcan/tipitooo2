import type { Cast } from '../../kit'

/** Everybody but Tipi who speaks. The faces outside the window share one squeaky voice, even the uncle. */
export const CAST: Cast = {
  kiz: { voice: 'child', style: 'out of breath and proud, a girl of six in a big scarf' },
  anneanne: { voice: 'granny', style: 'warm, delighted, talks to her darling' },
  amca: { voice: 'grandpa', style: 'sleepy, just woken up, mumbles and is about to fall asleep again' },
  yuz: { voice: 'tiny', style: 'squeaky little cartoon voice, surprised and vain, looks at itself in a mirror' },
  ters: { voice: 'child', style: 'cheeky boy hanging upside down' },
  kisa: { voice: 'child', style: 'small child jumping, a word with every hop, breathless' },
  ikiz: { voice: 'child', style: 'whining playfully, like the little finger in the Turkish finger rhyme' },
  ikizler: { voice: 'child', style: 'giggling, proud, showing off a new moustache to a friend' },
  dev: { voice: 'giant', style: 'huge, gentle, embarrassed about his size' },
  fare: { voice: 'tiny', style: 'very small, very polite, hopeful' },
}

export const L = {
  tipi: {
    draw: 'Parmağınla cama çiz bakalım!',
    taxi: 'Taksi geçti, çizgin sapsarı oldu!',
    ring: 'Bas zile, bakalım kim gelecek!',
    ringEnd: 'Bitince zile bas, e mi?',
    drop: 'Şıp! Damla da çiziyor!',
    girl: 'Atkılı kıza dokun, cama hohlasın!',
    again: 'Bir daha dokun, çizgilerin geri gelsin!',
    hat: 'Şapka mı, gözlük mü, bıyık mı?',
    shadow: 'Gölgeye bak, kim geliyor acaba?',
    four: 'Bir şey çiz, dördüne de yakışsın!',
    melon: 'Bak sen! Karpuza bile yakıştı!',
    noFace: 'Bunun yüzü yok ki! Sen çizsene!',
    lastStop: 'Son durak! Herkes cama baksın!',
    fireworks: 'Cama dokun, havai fişek patlasın!',
  },
  kiz: { opening: 'Ben hohladım, hadi sen çiz!', stop: 'İnecek var!' },
  anneanne: { mitten: 'Al kuzum, eldivenimle kocaman kocaman çiz!', praise: 'Eline sağlık, pek güzel olmuş!' },
  amca: { there: 'Geldik mi? Yok, gelmemişiz…' },
  yuz: {
    hair: 'Yeni saçım nasıl, yakışmış mı?',
    beard: 'Aaa, sakalım çıkmış benim!',
    oh: 'Oh, şimdi gördüm seni!',
    rainbow: 'Ooo, rengârenk olmuşum!',
    who: 'Aaa, bu ben miyim?',
    frame: 'Vay vay, resim gibi oldum!',
    bare: 'Hani benimki? Bir şey çizsene!',
    squash: 'Burnum cama yapıştı!',
    all: 'Hepimize yakıştı!',
  },
  ters: { hello: 'Ben mi ters duruyorum, sen mi?' },
  kisa: { hello: 'Boyum yetmiyor! Hop! Bir daha, hop!' },
  ikiz: { bare: 'Hani bana, hani bana?' },
  ikizler: { both: 'Hangimize daha çok yakıştı?' },
  dev: { hello: 'Sığamadım! Dur, azıcık eğileyim!' },
  fare: { hello: 'Bana minnacık bir şey yeter!' },
} as const
