import type { Cast } from '../../kit'

/** Everybody but Tipi who speaks. The keys are the same as in L. */
export const CAST: Cast = {
  nuri: { voice: 'grandpa', style: 'dignified old gentleman in pyjamas, warm, very serious about his slippers' },
  fikret: { voice: 'man', style: 'jolly, booming, a little breathless, talks from inside a tuba' },
  mujgan: { voice: 'granny', style: 'deadpan, strict, never smiles, secretly enjoying herself' },
  lale: { voice: 'child', style: 'bouncy little girl, always about to jump' },
  mubeccel: { voice: 'woman', style: 'proud train conductor, crisp and friendly, calling along the platform' },
}

export const L = {
  tipi: {
    // What to do
    pull: 'Tut perdeyi, çek aşağı!',
    tassel: 'Püsküle bir dokun, perde fırlasın!',
    half: 'Yarıya kadar çek, bırak bakalım!',
    halfAndFull: 'Bazısı yarıya, bazısı ta aşağıya!',
    free: 'Bu pencere senin, canın nasıl isterse!',
    push: 'Treni it bakalım, öbür pencere gelsin!',
    // Wishes
    green: 'Çiçeğin boynu bükülmüş, yeşil ışık istiyor!',
    purple: 'Pabuçlar kıpır kıpır, mor ışık istiyor!',
    orange: 'Devecik üşümüş, turuncu ışık istiyor!',
    blue: 'Gemi susuz kalmış, mavi ışık istiyor!',
    red: 'Çay soğumuş, kırmızı ışık istiyor!',
    yellow: 'Bal kavanozu boşalmış, sarı ışık istiyor!',
    twins: 'Lale başka ışık istiyor, Jale başka!',
    guest: ['Misafir gelmiş! Hangi ışığı sever acaba?', 'Bu da kim? Hangi ışıkta oturur acaba?', 'Gölgesinden tanıdın mı? Işığını yak, gelsin!'],
    guests: ['İki misafir birden! Hangi perde nereye?', 'Biri yukarıya, biri aşağıya! Hadi bakalım!', 'İkisi de kendi ışığını bekliyor, haydi perdelere!'],
    // Success and mixing
    madeGreen: 'Sarıyla mavi karıştı, yeşil oldu!',
    madeOrange: 'Kırmızıyla sarı karıştı, turuncu oldu!',
    madePurple: 'Kırmızıyla mavi karıştı, mor oldu!',
    madeDark: 'Üç perde birden indi, kapkaranlık oldu!',
    thatsIt: 'İşte bu! Tam istediği ışık!',
    twoRooms: 'Yukarısı başka, aşağısı başka!',
    // Rooms
    lava: 'Eyvah, yerler lav oldu!',
    hive: 'Vızır vızır, her yer arı!',
    sea: 'Aaa, vagona deniz dolmuş!',
    desert: 'Koridorda deve var, deve!',
    jungle: 'Orman olmuş burası, maymuna bak!',
    disco: 'Işıklar mosmor, hadi dansa!',
    dark: 'Şşt, karanlıkta kim göz kırptı?',
    dream: 'Ne oldu şimdi, rüya mıydı?',
    // On the bridge
    allLit: 'Bak, bütün ışıkları sen yaktın!',
    shuffle: 'Treni kaydır, misafirler komşuya kaysın!',
    tapWindow: 'Pencereye bir dokun, bak ne olacak!',
    giant: 'Amanın, koskocaman oldu! Tren sallanıyor!',
  },
  nuri: { hello: 'Terliksiz yola çıkmam ben!' },
  fikret: { hello: 'Tubam nereye, ben oraya!' },
  mujgan: { hello: 'Kırışık mırışık sevmem ben!' },
  lale: { hello: 'Ben alta, sen üste, hop!' },
  mubeccel: { lastWagon: 'Son vagonu it bakalım, yola çıkalım!', bye: 'İyi yolculuklar!' },
} as const
