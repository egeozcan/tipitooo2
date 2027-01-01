import type { Cast } from '../../kit'

/** Everybody but Tipi who speaks. The keys are the same as in L. */
export const CAST: Cast = {
  leblebi: { voice: 'tiny', style: 'tiny chickpea, breathless from giggling, words tumble out between two laughs' },
  fistik: { voice: 'child', style: 'cheeky little pistachio, lips pressed together, trying hard to stay serious' },
  ceviz: { voice: 'man', style: 'gruff stubborn walnut, deadpan, secretly amused' },
  badem: { voice: 'woman', style: 'drowsy almond in a blanket, slow, half asleep, mumbling' },
  kestane: { voice: 'child', style: 'shy chestnut who has just stopped crying, soft and wobbly, relieved' },
  dede: { voice: 'grandpa', style: 'huge old walnut, thunderous and terribly dignified, but his voice is about to crack with laughter' },
}

export const L = {
  tipi: {
    first: "Leblebi'yi fıstığın yanına koy bakalım!",
    cracked: 'Gülmekten çatladı!',
    join: 'Onu da yanlarına getir, beraber gülsünler!',
    newcomer: 'Aaa, yeni bir fıstık gelmiş! Güldürsene!',
    ceviz: 'Ceviz inatçı! Yanında iki kişi gülsün!',
    asleep: "Badem herkesi uyuttu! Leblebi'yi yanlarına koysana!",
    moveBadem: "Uykucu Badem'i şöyle bir kenara alalım.",
    kestane: 'Kestane üzülmüş. Fındık gelsin, atkısına sarsın!',
    nowLaugh: 'Biraz rahatladı. Hadi, şimdi güldürelim onu!',
    dealt: 'Bu tepsiyi nasıl güldürsek acaba?',
    night: 'Gece oldu. Bu sefer herkes uyusun!',
    twoSleepers: "Leblebi'nin yanına iki uykucu lazım!",
    last: 'Herkesi oturt, en son Leblebi gelsin!',
    yours: 'Bu tepsi senin! Kimi istersen oturt.',
    swap: 'Birini ötekinin üstüne bırak, yer değiştirsinler!',
    chain: 'Oyuna doyunca zinciri aşağı çekiver.',
    jars: 'Kavanozlara dokun, kahkahalar fırlasın!',
    dede: "Ceviz Dede'yi de güldürelim! İki kişi lazım!",
  },
  leblebi: {
    why: 'Neye güldüğümü ben de bilmiyorum!',
    crying: 'Ay, ağlıyor mu o?',
    notTired: 'Uykum yok ki! Hiç yok ki…',
    meLast: 'Siz geçin, oturun! Ben en son!',
  },
  fistik: {
    closed: 'Kapalıyız! Yarın gel!',
    missed: 'Neye gülüyorsunuz? Ben duymadım ki!',
    fiveMore: 'Beş dakika daha…',
  },
  ceviz: {
    itch: 'Gülmüyorum, kaşım kaşındı!',
    youFirst: 'Önce sen gül!',
    noYou: 'Hayır, önce sen!',
    dontSulk: 'Asıl sen asma suratını!',
    maybe: 'Tamam, azıcık gülmüş olabilirim.',
  },
  badem: {
    resting: 'Uyumuyorum, gözlerimi dinlendiriyorum.',
    whoSlammed: 'Kapıyı kim çarptı?',
  },
  kestane: {
    warm: 'Oh… Burası sıcacıkmış.',
  },
  dede: {
    notFunny: 'Bunda gülecek ne var?',
    lastTime: 'Geçen seferki sayılmaz!',
    wind: 'Dudağım titremiyor, rüzgâr esti!',
    snore: 'Horlayan ben değildim!',
    tooth: 'Dişim ağrıyor, ondan sırıtıyorum!',
    wont: 'Gülmem… Gülmem de gülmem… Gülme…',
    relief: 'Oh be! Yüz yıldır kendimi tutuyordum!',
  },
} as const
