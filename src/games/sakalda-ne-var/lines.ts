import type { Cast } from '../../kit'

/** Everybody but Tipi who speaks. The keys are the same as in L. */
export const CAST: Cast = {
  dede: { voice: 'grandpa', style: 'enormous kind old man, slow and deep, easily amused, chuckles into his beard' },
  tarik: { voice: 'man', style: 'young, breathless, always in a hurry, cheerful even when things go wrong' },
  hamdi: { voice: 'man', style: 'round jolly baker, warm and a little sing-song, as if he were kneading while he talks' },
  teyze: { voice: 'granny', style: 'tiny old lady with a dry sense of humour, speaks of heavy things as if they were nothing' },
  melahat: { voice: 'woman', style: 'grand amateur musician, dramatic and proud, big vowels' },
  sofor: { voice: 'man', style: 'dolmuş driver shouting into a bad phone line, more amused than worried' },
  yolcu: { voice: 'woman', style: 'passenger calling politely but loudly from the back seat' },
  fare: { voice: 'tiny', style: 'indignant little mouse who was having tea in peace' },
}

export const L = {
  tipi: {
    hello: 'Şükrü Dede kırk yıldır tarak görmemiş!',
    comb: 'Tara bakalım sakalı, içinden ne çıkacak?',
    pull: 'Bak, ucu göründü! Tut, çek!',
    search: 'Resme bak! Ara, tara, bul!',
    yours: 'Bunu sen saklamıştın! Neredeydi bakalım?',
    mice: 'Resmi fareler kemirmiş! Bil bakalım, neymiş?',
    shelf: 'Onu çoktan buldun! Bak, orada bekliyor!',
    ringing: 'Aaa, sakal çalıyor! Titreyen yeri tara!',
    light: 'Işık kaçıyor! Tarakla yakala!',
    ahead: 'Kaçıyor! Önünü tara!',
    huge: 'Ooo, bu kocamanmış! Çek, çek, çek!',
    free: 'Al, sakal senin! Tara, şekil ver, sakla!',
    frame: 'İşin bitince altın çerçeveye dokun.',
  },
  dede: {
    hedgehog: 'Kirpiye dönmüşüm!',
    handsome: 'Vay, kimmiş bu yakışıklı?',
  },
  tarik: {
    wish: 'Eve bununla gidecektim, sakal yuttu!',
    wrong: 'Güzelmiş ama benimki bu değil!',
    right: 'Oh be, yürümekten kurtuldum!',
  },
  hamdi: {
    wish: 'Bununla hamur açacaktım, sakala kaçmış!',
    wrong: 'Hamur bunu pek sevmedi galiba.',
    right: 'Ellerine sağlık, hamur hazır!',
  },
  teyze: {
    wish: 'Bunu düşürmüşüm evladım, ufacık bir şey.',
    wrong: 'Aman evladım, bu tüy gibiymiş!',
    right: 'Hah, tam bana göre!',
  },
  melahat: {
    wish: 'Akşama konserde bunu çalacağım! Nereye girdi?',
    wrong: 'Ay, sesi bir tuhaf çıktı!',
    right: 'Kırk yıldır ıslıkla idare ediyordum!',
  },
  sofor: { lost: 'Alo? Git git bitmiyor bu sakal!' },
  yolcu: { stop: 'Müsait bir yerde inecek var!' },
  fare: { draught: 'Kapat şurayı, cereyan yapıyor!' },
} as const
