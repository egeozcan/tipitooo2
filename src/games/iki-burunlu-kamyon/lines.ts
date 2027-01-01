import type { Cast } from '../../kit'

/** Everybody but Tipi who speaks. The keys are the same as in L. */
export const CAST: Cast = {
  gulbahar: { voice: 'woman', style: 'middle-aged master mechanic, bone-dry, unhurried, never raises her voice, secretly kind' },
  rustem: { voice: 'man', style: 'delighted moustache-less lorry driver, loud, warm, always a little surprised' },
}

export const L = {
  tipi: {
    push: 'Aynayı it, bak neler oluyor!',
    bell: 'Zile bas, gerçek olsun!',
    favourite: 'Bak, seni beklemiş!',
    crank: 'Mavi kolu çevir, öbür yarısı gelsin!',
    tyres: 'Lastiklere dokun, başka araba gelsin!',
    customer: 'Müşteri uyuyakalmış, dokun da gelsin!',
    again: 'Uyandı! Bir daha dokun!',
    noses: 'İki burnu var, göbeği yok!',
    bottoms: 'Önü de popo, arkası da popo!',
    door: 'Kapı sıkıştı, merdivensiz geçelim!',
    twoCats: 'İki kediye iki merdiven lazım!',
    oneCat: 'Tek kediye tek merdiven yeter!',
    nap: 'Rüstem\'in uykusu gelmiş, insin de uyusun!',
    gap: 'Şu araya tam sığdır bakalım!',
    many: 'Bunun derdi çok, bak bakalım!',
    sheet: 'Örtünün altında ne var, bil bakalım!',
    drum: 'Davula vur, şenlik başlasın!',
    parade: 'Hepsini sen yaptın! Hangisi bizde kalsın?',
    shutter: 'Dükkânı kapatalım mı? İndir kepengi!',
  },
  gulbahar: {
    done: 'Olur, gider.',
    okay: 'Olur.',
    goes: 'Gider.',
    reverse: 'Gel gel gel! Topla, topla!',
    fits: 'Milimi milimine sığdı!',
    hush: 'Ses etmeyin, şoför uyuyor!',
    pushAll: 'Şoför yok! Hadi, hep beraber itelim!',
    howMany: 'Kaç tane Rüstem oldu böyle?',
  },
  rustem: {
    twin: 'Aaa! İkizim varmış!',
    thisWay: 'Bu yana!',
    thatWay: 'O yana!',
    sideways: 'Yan yan!',
    awake: 'Uyumuyorum, uyumuyorum!',
  },
} as const
