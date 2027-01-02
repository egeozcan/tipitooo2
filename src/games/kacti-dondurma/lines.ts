import type { Cast } from '../../kit'

export const CAST: Cast = {
  kamil: { voice: 'grandpa', style: 'warm, booming, teasing old ice-cream seller who plays it up for his audience, always about to laugh' },
  alev: { voice: 'woman', style: 'breathless, energetic firefighter; sure she has it, then she has not' },
  nezaket: { voice: 'granny', style: 'prim schoolteacher, nose in the air, terribly dignified while her glasses slip' },
  necati: { voice: 'giant', style: 'huge gentle strongman, slowly surprised, then pleased with his own hug' },
  karpuz: { voice: 'man', style: 'jolly uncle with his mouth full, delighted by the taste' },
  damat: { voice: 'man', style: 'polite young groom, pinched nose, talks through it, loving but squeaky' },
  gelin: { voice: 'woman', style: 'giggly, dizzy, astonished young bride' },
}

export const L = {
  tipi: {
    under: 'Hadi, kaçır dondurmayı, doğru çana!',
    own: 'Bak, bunu sen uydurmuştun!',
    nose: 'Burnunun dibine uzat… Hop, kaçır!',
    arch: 'Hop! Kafalarının üstünden uçur!',
    over: 'Bir onun üstünden, bir bunun üstünden!',
    pair: 'İki kişiye iki ayrı numara!',
    zigzag: 'Bir yukarı, bir aşağı, zikzak!',
    round: 'Çevir çevir, başı dönsün!',
    still: 'Şşş, kıpırdama… Uyusun da büyüsün!',
    tease: 'Şimdi istediğin gibi kaçır!',
    share: 'Herkese dondurma! Hadi, dağıt!',
  },
  kamil: {
    both: 'Vay, ikisini de kandırdın!',
    zigzag: 'Sağ el boş, sol el bomboş!',
    master: 'Hadi, ustanı da kandır bakalım!',
    caught: 'Yakaladım! Aman, kendi bıyığımmış!',
    eaten: 'Tüh, kaptırdık! Afiyet olsun!',
    rainbow: 'Ooo, bu senin numaran!',
    stand: 'Bitsin istersen külahı buraya koy.',
    hats: 'Eyvah, külahlar karıştı!',
    copies: 'Aaa, senin numaranı yapıyor!',
    end: 'Dondurma piş, ağzıma düş!',
  },
  alev: { miss: 'Tuttum, tuttum… Tutamadım!' },
  nezaket: { miss: 'Öhöm! Ben zaten istemiyordum ki!' },
  necati: { miss: 'Aaa, kendime sarılmışım!' },
  karpuz: { miss: 'Hımm! Dondurma karpuzluymuş!' },
  damat: { miss: 'Canım, o benim burnum!' },
  gelin: { dizzy: 'Dünya mı dönüyor, biz mi?', baby: 'Ama Ponçik hiç uzanmadı ki!' },
} as const
