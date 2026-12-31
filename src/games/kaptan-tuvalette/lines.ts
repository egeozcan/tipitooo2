import type { Cast } from '../../kit'

/** Everybody but Tipi who speaks. The keys are the same as in L. */
export const CAST: Cast = {
  kaptan: { voice: 'grandpa', style: 'pompous old ferry captain with a big moustache and a very full bladder: grand and booming, but always about to burst' },
  bahri: { voice: 'man', style: 'long-faced tea waiter, utterly deadpan, slow, formal and polite whatever happens' },
  kamara: { voice: 'woman', style: 'sing-song, muffled, from behind a cabin door; cheerful, not annoyed' },
  fener: { voice: 'giant', style: 'very big, slow, startled lighthouse; mildly disappointed in everybody' },
  herkes: { voice: 'woman', style: 'laughing out loud with enormous relief, as if the whole ship sighed at once' },
}

export const L = {
  tipi: {
    round: [
      'Kaptana kâğıt lazım! İt ruloyu, gitsin!',
      'Bu sefer yolu sen seç!',
      'Bakalım hangi oda boşmuş?',
      'Bu boru nereye çıkıyor acaba?',
      'Herkes sıkıştı! Hadi, hepsine kâğıt yetiştir!',
    ],
    shorter: 'Kâğıt azaldı, kaptanın saçı kısaldı!',
    four: 'Dört kaptanı da bulalım mı?',
    back: 'Geri it de kâğıt sarılsın!',
    horn: 'Bacaya dokun da düdük ötsün!',
  },
  kaptan: {
    loo: 'Kâğıt yok mu, kâğıt?',
    wig: 'Saçım bulutlara değiyor!',
    curls: 'Bu saç bana pek yakıştı!',
    square: 'Bir yaprak bana yeter de artar!',
    tube: 'Kara göründü!',
    tea: [
      'Eyvah, yine tuvaletim geldi!',
      'Yok yok, bu sefer içmem!',
      'Tutuyorum, tutuyorum… Ay, tutamıyorum!',
    ],
    ahead: 'Tam yol ileri, dosdoğru!',
  },
  bahri: {
    tea: 'Herkese benden çay!',
    empty: 'Kâğıt bitti efendim, haberiniz olsun.',
    thisWay: 'Buyurun, bu taraftan.',
  },
  kamara: { taken: 'Burası dolu!' },
  fener: { again: 'Aaa, yine mi siz?' },
  herkes: { relief: 'Oh, dünya varmış!' },
} as const
