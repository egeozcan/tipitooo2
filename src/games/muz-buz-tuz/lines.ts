import type { Cast } from '../../kit'

/** Everybody but Tipi who speaks. The keys are the same as in L. */
export const CAST: Cast = {
  zuhtu: { voice: 'grandpa', style: 'grand, hoarse old stage magician, rolls his words, terribly pleased with himself even when everything goes wrong' },
  misafir: { voice: 'child', style: 'a guest whose wish has just come true: one huge sigh of relief, then beaming' },
}

export const L = {
  tipi: {
    words: {
      muz: 'Muz!', buz: 'Buz!', tuz: 'Tuz!', fil: 'Fil!', zil: 'Zil!', pil: 'Pil!', bal: 'Bal!', sal: 'Sal!', şal: 'Şal!', ay: 'Ay!', çay: 'Çay!', yay: 'Yay!', tay: 'Tay!', taş: 'Taş!', kaş: 'Kaş!',
      fuz: 'Fuz? Fuz da ne?', vil: 'Vil? Vil de ne?', zal: 'Zal? Zal da ne?', day: 'Day? Day da ne?',
    },
    /** When a thing joins a pile. */
    piles: {
      muz: 'Muza bastı, fırıl fırıl dönüyor!', buz: 'Buza bastı, kayıyor da kayıyor!', tuz: 'Tepeden tırnağa tuz oldu!', fil: 'File bindi, düt düt gidiyor!',
      zil: 'Zil taktı, şıkır şıkır oynuyor!', pil: 'Pili taktı, yerinde duramıyor!', ay: 'Ay çıktı, horul horul uyuyor!', tay: 'Taya bindi, dıgıdık dıgıdık!',
      çay: 'Höpür höpür çay içiyor!', yay: 'Altında yay var, zıp zıp!', bal: 'Bala battı, yapış yapış!', sal: 'Sala bindi, sallanıyor!', şal: 'Şala sarındı, sıcacık oldu!', taş: 'Taşın tepesine çıktı!',
    },
    golden: { tuzbuz: 'Tuzla buz oldu!', filzil: 'Fil zil takmış, oynuyor!', şalsal: 'Şal yelken oldu, sal gidiyor!' },
    wishes: {
      muz: 'Maymun acıkmış. Muz lazım!', buz: 'Kardan adam eriyor! Buz lazım!', tuz: 'Çorbanın hiç tadı yok! Tuz lazım!', fil: 'Farenin boyu yetmiyor. Fil lazım!',
      zil: 'Kaplumbağaya yol açın! Zil lazım!', pil: 'Aaa, robot durdu! Pil lazım!', çay: 'Simit var, çay yok! Çay lazım!', yay: 'Kurbağa zıplayamıyor. Yay lazım!',
      ay: 'Farenin uykusu geldi. Ay lazım!', bal: 'Kurbağanın sesi kısılmış. Bal lazım!', sal: 'Ördek yüzmeyi unutmuş. Sal lazım!', şal: 'Kardan adam üşümüş! Şal lazım!',
    },
    guide: {
      start: 'Sihirbazın harfi düşmüş! Tak bakalım!', other: 'Bir de öbürünü dene bakalım!', turned: 'Aaa, kelimenin sonu değişti!', take: 'Harfe dokun, düşüversin!',
      both: 'İkisini birden istiyor!', riddle: 'Buna ne olmuş böyle?', lift: 'Tut kaşı, kaldır yukarı!', ending: 'Kelimenin sonuna dokun, değişsin!',
      cord: 'Gösteri bitsin dersen ipi aşağı çek!', poster: 'Bak, gösterinin afişi çıktı!', sticker: 'Koca kaş artık senin!',
    },
  },
  misafir: { relief: 'Oh be! Tam da bu lazımdı!' },
  zuhtu: {
    pleased: 'Tam da bunu istemiştim!', lump: 'Şey… bu da yeni numaram!', spell: 'Abra… kadabra… neydi yahu?',
    stage: 'Sahne senin! Artık hepsi burada kalıyor!', never: 'İşte bunu hiç istememiştim!',
  },
} as const
