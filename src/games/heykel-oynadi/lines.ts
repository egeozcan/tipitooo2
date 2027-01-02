import type { Cast } from '../../kit'

export const CAST: Cast = { riza: { voice: 'grandpa', style: 'sleepy old night watchman, low, slow, deadpan, never quite awake' } }

export const L = {
  tipi: {
    look: ['Şu heykele iyice bak! Sonra çek ipi!', 'Heykelin kolunu bacağını sen oynat!', 'Bak bakalım, heykelin elinde ne var?', 'Ooo, iki heykel! İkisine de iyice bak!'],
    ownPose: 'Ne poz ama! İyice bak, çek ipi!',
    moved: 'Aaa, heykel oynamış! Eskisi gibi yap bakalım!',
    movedTwo: 'Bu sefer iki yeri birden oynamış!',
    movedThree: 'Bu sefer üç yeri birden oynamış!',
    leek: 'Aaa! Pırasa mı o?',
    otherThing: 'Aaa! Elindeki bu değildi ki!',
    babyMoustache: 'Aaa! Bebeğin bıyığı çıkmış!',
    traded: 'Aaa! Bunlar değiş tokuş yapmış!',
    trembles: 'Bak, şurası tir tir titriyor!',
    hung: 'Aaa, senin pozunu müzeye asmışlar!',
    inPlace: 'Oh, tam yerine oturttun!',
    leekGone: 'Pırasa gitti, kılıç geldi!',
    rememberedTwo: 'Vay, ikisini de hatırladın!',
    rememberedThree: 'Vay, üçünü de hatırladın!',
    bothBack: 'Oh, ikisi de kendine geldi!',
    finale: 'Bekçi uyudu. Çek ipi, oynasınlar!',
    press: 'Bir resme bas, hepsi öyle dursun!',
    yourDance: 'Bu dansı baştan sona sen uydurdun!',
    copyMe: 'Birini oynat, hepsi aynısını yapsın!',
    shutter: 'Sabah olsun dersen, aç pencereyi!',
    morning: 'Aaa, bekçi de oynamış!',
    sticker: 'Bıyıklı Bebek artık senin!',
    pull: 'Çek şu ipi, bak neler oluyor!',
    grab: 'Tut şuradan, oynat bakalım!',
    giveBack: 'Heykelin elinde ne vardı? Onu geri ver!',
    whoseMoustache: 'Bu bıyık kimindi? Hadi, geri ver!',
    whoseThings: 'Bunlar kimindi? Hadi, geri ver!',
    card: 'Karta bak, işte böyle duruyordu!',
    /** Both arms alike: arms on the hips, out, up × knee up, planted, kicked out. */
    secret: [['Flamingo!', 'Vazo!', 'Futbolcu!'], ['Zeybek!', 'Korkuluk!', 'Uçak!'], ['Balerin!', 'Göbek havası!', 'Kaleci!']],
  },
  riza: {
    noPose: 'E, hani bunun pozu?',
    bump: ['Ay, popom!', 'Oy oy oy, belim!'],
    leaving: 'Heykel mi oynadı? Yok canım…',
  },
} as const
